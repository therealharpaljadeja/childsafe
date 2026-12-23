// Types into the demo in real Chrome, key by key, and compares the picture with
// the same text loaded in one go. Usage: node test-typing.mjs [screenshot.png]
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const chrome = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const dir = mkdtempSync(join(tmpdir(), "childsafe-"));
const proc = spawn(chrome, ["--headless", "--disable-gpu", "--remote-debugging-port=0",
  `--user-data-dir=${dir}`, "--window-size=1280,900", "about:blank"], { stdio: "ignore" });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let failed = 0;
try {
  const portFile = join(dir, "DevToolsActivePort");
  for (let i = 0; i < 100 && !existsSync(portFile); i++) await sleep(100);
  await sleep(200);
  const port = readFileSync(portFile, "utf8").split("\n")[0];
  const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === "page");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(r => (ws.onopen = r));
  let id = 0; const wait = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); wait.get(m.id)?.(m); wait.delete(m.id); };
  const send = (method, params = {}) => new Promise((res, rej) => {
    wait.set(++id, m => m.error ? rej(new Error(m.error.message)) : res(m.result));
    ws.send(JSON.stringify({ id, method, params }));
  });
  const js = async expression => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result.value;
  await send("Page.navigate", { url: pathToFileURL(join(root, "index.html")).href });
  await sleep(1000);
  await js(`document.fonts.ready.then(() => { document.querySelector("textarea").style.caretColor = "transparent"; })`);
  const fresh = text => js(`(() => { const o = document.querySelector("textarea"), n = o.cloneNode(); n.value = ${JSON.stringify(text)}; n.style.caretColor = "transparent"; o.replaceWith(n); n.scrollIntoView({ block: "center" }); n.focus({ preventScroll: true }); n.setSelectionRange(n.value.length, n.value.length); })()`);
  const shot = async () => { await sleep(80); 
    const clip = await js(`(() => { const r = document.querySelector("textarea").getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height, scale: 1 }; })()`);
    return (await send("Page.captureScreenshot", { format: "png", clip })).data; };
  const key = async c => {
    if (c === "\b") for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 });
    else { await send("Input.dispatchKeyEvent", { type: "keyDown", key: c, text: c }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: c }); }
    await sleep(25); // let Chrome lay out between keys, as with real typing
  };
  // True if any pixel is visibly different. Ignores rendering noise of a few levels out of 255.
  const differs = (a, b) => a !== b && js(`(async () => {
    const [x, y] = await Promise.all(${JSON.stringify([a, b])}.map(async s => {
      const img = new Image(); img.src = "data:image/png;base64," + s; await img.decode();
      const c = new OffscreenCanvas(img.width, img.height).getContext("2d"); c.drawImage(img, 0, 0);
      return c.getImageData(0, 0, img.width, img.height).data;
    }));
    return x.length !== y.length || x.some((v, i) => Math.abs(v - y[i]) > 8);
  })()`);
  const cases = ["fuck you ", "fuck", "oh shit!", "class", "you asshole", "shit\b\b\b\bfuck", "ass\bs ok", "fuckk\b", "asst\b", "f u c k", "shiiit", "s.h.i.t ok", "as.s", "fuuuck you", "hell\b\bllo", "the class sat. fuck",
    "gangbang", "gangbangg", "gangbanggggg ok", "shitx", "cockkkk", "cockpit", "hellooo", "asset", "gangbangg\b\b\b"];
  // MODE=vanish tests that mode. SHARD=0/2 runs half the cases, so two can run side by side.
  if (process.env.MODE === "vanish") await js(`document.querySelector("#vanish").click()`);
  const [part, parts] = (process.env.SHARD || "0/1").split("/").map(Number);
  for (const keys of cases.filter((_, i) => i % parts === part)) {
    await fresh("");
    const blank = await shot();
    let text = "";
    for (const c of keys) { await key(c); text = c === "\b" ? text.slice(0, -1) : text + c; }
    const typed = await shot();
    if (process.argv[2] && keys === "gangbanggggg ok") writeFileSync(process.argv[2], Buffer.from(typed, "base64"));
    const value = await js(`document.querySelector("textarea").value`);
    await fresh(text);
    const loaded = await shot();
    const ok = value === text && !(await differs(typed, loaded)) && (process.env.MODE === "vanish" || await differs(typed, blank));
    if (!ok) failed++;
    console.log(ok ? "ok  " : "FAIL", JSON.stringify(keys));
  }
  ws.close();
} finally {
  const gone = new Promise(r => proc.once("exit", r)); proc.kill(); await gone;
  try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
}
process.exit(failed ? 1 : 0);
