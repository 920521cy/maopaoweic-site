import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 9388;
const profile = mkdtempSync(join(tmpdir(), "ref3-"));
const proc = spawn(EDGE, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "--disable-gpu", "--hide-scrollbars", "--window-size=1440,1600", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 50; i += 1) { try { if ((await fetch(`http://127.0.0.1:${PORT}/json/version`)).ok) break; } catch {} await sleep(300); }
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent("https://boostmax.cn/")}`, { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl);
await new Promise((r) => { ws.onopen = r; });
let seq = 0; const pending = new Map(); const failed = []; const errors = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.method === "Network.loadingFailed") failed.push(m.params.errorText + " " + (m.params.blockedReason||""));
  if (m.method === "Network.responseReceived" && m.params.response.status >= 400) errors.push(m.params.response.status + " " + m.params.response.url.slice(0,110));
  const cb = pending.get(m.id); if (cb) { pending.delete(m.id); cb(m); }
};
const send = (method, params = {}) => new Promise((res) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params })); pending.set(id, res); });
await send("Page.enable"); await send("Network.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1600, deviceScaleFactor: 1, mobile: false });
await sleep(15000);
const info = await send("Runtime.evaluate", { returnByValue: true, expression: `(() => { const h = document.querySelector('header'); const r = h ? h.getBoundingClientRect() : null; return JSON.stringify({ text: (document.body.innerText||'').replace(/\\s+/g,' ').slice(0,1500), headerBox: r ? {w:r.width,h:r.height} : null, headerBg: h ? getComputedStyle(h).backgroundColor : null, imgs: document.querySelectorAll('img').length, bodyH: document.body.scrollHeight }); })()` });
console.log(info.result?.result?.value);
console.log("FAILED:", [...new Set(failed)].slice(0,8));
console.log("HTTP>=400:", [...new Set(errors)].slice(0,8));
const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
if (shot.result?.data) writeFileSync("C:/Users/Administrator/Doubao/chats/2026-12-22/new-chat/shots/ref/boost-new-1440.png", Buffer.from(shot.result.data, "base64"));
proc.kill(); process.exit(0);
