// node render.mjs frames <outDir> [t1,t2,...]   Draws stills, or every frame if no times are given.
// PAGE=other.html draws a different page.
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const FPS = 60, WORKERS = 6;
const here = dirname(fileURLToPath(import.meta.url)), [, , , dir, times] = process.argv;
const chrome = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const sleep = ms => new Promise(r => setTimeout(r, ms));
mkdirSync(dir, { recursive: true });
async function worker(n, count) {
  const profile = mkdtempSync(join(tmpdir(), "childsafe-video-"));
  const proc = spawn(chrome, ["--headless", "--hide-scrollbars", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--window-size=1920,1080", "about:blank"], { stdio: "ignore" });
  try {
    const f = join(profile, "DevToolsActivePort");
    for (let i = 0; i < 150 && !existsSync(f); i++) await sleep(100);
    await sleep(200);
    const port = readFileSync(f, "utf8").split("\n")[0];
    const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === "page");
    const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => (ws.onopen = r));
    let id = 0; const wait = new Map();
    ws.onmessage = e => { const m = JSON.parse(e.data); wait.get(m.id)?.(m); wait.delete(m.id); };
    const send = (method, params = {}) => new Promise((res, rej) => { wait.set(++id, m => m.error ? rej(new Error(m.error.message)) : res(m.result)); ws.send(JSON.stringify({ id, method, params })); });
    const js = async expression => { const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
    await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
    await send("Page.navigate", { url: pathToFileURL(join(here, process.env.PAGE || "beat.html")).href }); 
    for (let i = 0; i < 200 && !(await js("typeof ready !== 'undefined'")); i++) await sleep(50);
    await js("ready.then(() => 1)");
    if (n === 0) writeFileSync(join(dir, "cues.json"), JSON.stringify({ duration: await js("DURATION"), cues: await js("CUES") }));
    const total = Math.round(await js("DURATION") * FPS);
    const list = times ? times.split(",").map(Number) : Array.from({ length: total }, (_, i) => i / FPS);
    for (let i = n; i < list.length; i += count) {
      await js(`render(${list[i]})`);
      const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 96 });
      writeFileSync(join(dir, `f${String(i).padStart(5, "0")}.jpg`), Buffer.from(data, "base64"));
    }
    ws.close();
  } finally { const gone = new Promise(r => proc.once("exit", r)); proc.kill(); await gone; try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {} }
}
await Promise.all(Array.from({ length: WORKERS }, (_, n) => worker(n, WORKERS)));
