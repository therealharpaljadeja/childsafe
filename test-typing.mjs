// Types into the demo in real Chrome, key by key, and compares the picture with
// the same text loaded in one go. Usage: node test-typing.mjs [screenshot.png]
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
// Without SHARD, run the cases in four Chromes side by side.
if (!process.env.SHARD) {
  const codes = await Promise.all([0, 1, 2, 3].map(i => new Promise(done => spawn(process.execPath,
    [fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: "inherit", env: { ...process.env, SHARD: `${i}/4` } }).once("exit", done))));
  process.exit(codes.some(Boolean) ? 1 : 0);
}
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
    if (c === "\x02") for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: "ArrowLeft", code: "ArrowLeft", windowsVirtualKeyCode: 37 });
    else if (c === "\b") for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: "Backspace", code: "Backspace", windowsVirtualKeyCode: 8 });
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
    "gangbang", "gangbangg", "gangbanggggg ok", "shitx", "cockkkk", "cockpit", "hellooo", "asset", "gangbangg\b\b\b",
    "hello", "Hello", "HELLO", "hello there", "hell", "hell ", "helo\x02l", "hell0", "fuc _k", "fu c k", "b *i* t *c* *h*", "f<ck", "shi/", "shjt ok",
    "kill yourself", "\u{1D564}\u{1D559}\u{1D55A}\u{1D565}", "assess it",
    // \x02 is the left arrow: edits in the middle of a word
    "how the hel does it\x02\x02\x02\x02\x02\x02\x02\x02l", "say hello now\x02\x02\x02\x02\b", "say hell now\x02\x02\x02\x02o", "a fxuck b\x02\x02\x02\x02\x02\b"];
  // MODE=vanish tests that mode. SHARD=0/2 runs half the cases, so two can run side by side.
  if (process.env.MODE === "vanish") await js(`document.querySelector("#vanish").click()`);
  const [part, parts] = (process.env.SHARD || "0/1").split("/").map(Number);
  for (const keys of cases.filter((_, i) => i % parts === part)) {
    await fresh("");
    const blank = await shot();
    let text = "";
    let at = 0;
    for (const c of keys) {
      await key(c);
      if (c === "\x02") at--;
      else if (c === "\b") { text = text.slice(0, at - 1) + text.slice(at); at--; }
      else { text = text.slice(0, at) + c + text.slice(at); at += c.length; }
    }
    const typed = await shot();
    if (process.argv[2] && keys === "gangbanggggg ok") writeFileSync(process.argv[2], Buffer.from(typed, "base64"));
    const value = await js(`document.querySelector("textarea").value`);
    await fresh(text);
    const loaded = await shot();
    const ok = value === text && !(await differs(typed, loaded)) && (process.env.MODE === "vanish" || await differs(typed, blank));
    if (!ok) failed++;
    console.log(ok ? "ok  " : "FAIL", JSON.stringify(keys));
  }
  // The caret, a selection or an IME must not reveal a hidden word. "hell" and "fuck" look the same when hidden.
  const report = (ok, name) => { if (!ok) failed++; console.log(ok ? "ok  " : "FAIL", name); };
  const line = "how the hell does it work?";
  const box = `document.querySelector("textarea")`;
  if (part === 0 && process.env.MODE !== "vanish") {
    await js(`document.head.append(Object.assign(document.createElement("style"), { textContent: "textarea::selection { background: transparent; color: inherit; }" }))`);
    await fresh(line.replace("hell", "fuck"));
    const hidden = await shot();
    for (const [a, b] of [[8, 8], [9, 9], [10, 10], [11, 11], [12, 12], [9, 11], [8, 12], [10, 20], [0, 26]]) {
      await fresh(line);
      await js(`${box}.setSelectionRange(${a}, ${b})`);
      report(!(await differs(await shot(), hidden)), `caret or selection ${a}-${b}`);
    }
    await fresh(line);
    await js(`${box}.setSelectionRange(8, 12)`);
    await send("Input.imeSetComposition", { text: "hell", selectionStart: 3, selectionEnd: 3 });
    const one = await shot();
    await fresh(line.replace("hell", "fuck"));
    await js(`${box}.setSelectionRange(8, 12)`);
    await send("Input.imeSetComposition", { text: "fuck", selectionStart: 3, selectionEnd: 3 });
    report(!(await differs(one, await shot())), "word being composed by an IME");
  }
  // As a phone, then with the font files blocked: the page must never show the word.
  if (part === 1 && process.env.MODE !== "vanish") {
    const load = async () => {
      await send("Page.navigate", { url: pathToFileURL(join(root, "index.html")).href });
      for (let i = 0; i < 100 && !(await js(`document.querySelector("#tester")?.dataset.works`)); i++) await sleep(50);
      return js(`document.querySelector("#tester").dataset.works`);
    };
    const same = async () => {
      await fresh("i can fucking bypass this shit"); const a = await shot();
      await fresh("i can bitchin bypass this hell"); return !(await differs(a, await shot()));
    };
    await send("Emulation.setDeviceMetricsOverride", { width: 412, height: 915, deviceScaleFactor: 2, mobile: true });
    report(await load() === "yes" && await same(), "phone screen");
    await send("Network.enable");
    await send("Network.setCacheDisabled", { cacheDisabled: true });
    await send("Network.setBlockedURLs", { urls: ["*Childsafe.woff2*"] });
    report(await load() === "yes" && await same(), "WOFF2 blocked, TTF used instead");
    await send("Network.setBlockedURLs", { urls: ["*Childsafe.woff2*", "*Childsafe.ttf*"] });
    report(await load() === "no" && await same() && await js(`document.querySelector(".notice").offsetHeight > 0`), "font blocked: text kept blank, notice shown");
    if (process.argv[2]) writeFileSync(process.argv[2].replace(/(\.png)?$/, "-blocked.png"), Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64"));
  }
  // Each language in the page: type a swear word, then check the switch loads its font, hides the word
  // and changes the download link. Typed and pasted text must look the same.
  const inLanguage = { es: ["qué mierda", "qué cabrón", "año coño"], pt: ["que merda", "que porra", "coco cocô"], fr: ["la merde", "la salop", "salopette"], de: ["Scheiße ok", "Arschloch", "nutzte fick"] };
  const code = Object.keys(inLanguage)[part];
  if (code && process.env.MODE !== "vanish") {
    await send("Emulation.clearDeviceMetricsOverride");
    if (part === 1) { await send("Network.setBlockedURLs", { urls: [] }); await send("Page.navigate", { url: pathToFileURL(join(root, "index.html")).href }); await sleep(1000); }
    await js(`document.querySelector("[name=lang][value=${code}]").click()`);
    for (let i = 0; i < 100 && (await js(`tester.dataset.works`)) !== "yes"; i++) await sleep(50);
    report(await js(`tester.dataset.works === "yes" && tester.dataset.lang === "${code}" && location.search === "?lang=${code}" && document.querySelector("#ttf").href.endsWith(LANGUAGES.${code}.font.replace(" ", "") + ".ttf")`), `${code}: switch, font and links`);
    for (const text of inLanguage[code]) {
      await fresh("");
      for (const c of text) await key(c);
      const typed = await shot();
      await fresh(text);
      report(!(await differs(typed, await shot())), `${code}: typing ${JSON.stringify(text)}`);
    }
    // In vanish mode a hidden word has no width, so every example can be measured.
    const bad = await js(`(async () => {
      const { font, probe } = LANGUAGES.${code}, c = document.createElement("span");
      c.style.cssText = \`position:absolute;white-space:pre;font:28px "\${font}";font-feature-settings:"ss01"\`; document.body.append(c);
      const w = t => { c.textContent = t; return c.getBoundingClientRect().width; }; await document.fonts.ready;
      const out = w(probe) ? [probe] : []; c.remove(); return out; })()`);
    report(bad.length === 0, `${code}: the font hides its test word`);
    if (process.argv[2]) for (const scene of ["text", "chat"]) {
      await js(`document.querySelector("[name=scene][value=${scene}]").click(); scrollTo(0, 0)`); await sleep(200);
      if (scene === "text") await fresh(await js(`LANGUAGES.${code}.samples.map(s => s[1]).join("\\n")`));
      writeFileSync(process.argv[2].replace(/(\.png)?$/, `-${code}-${scene}.png`), Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64"));
    }
  }
  ws.close();
} finally {
  const gone = new Promise(r => proc.once("exit", r)); proc.kill(); await gone;
  try { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
}
process.exit(failed ? 1 : 0);
