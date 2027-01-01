import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 9366;
const profile = mkdtempSync(join(tmpdir(), "ref-"));
const proc = spawn(EDGE, ["--headless", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "--disable-gpu", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 40; i += 1) { try { if ((await fetch(`http://127.0.0.1:${PORT}/json/version`)).ok) break; } catch {} await sleep(300); }
const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent("https://boostmax.cn/")}`, { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl);
await new Promise((r) => { ws.onopen = r; });
let seq = 0; const pending = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); const cb = pending.get(m.id); if (cb) { pending.delete(m.id); cb(m); } };
const send = (method, params = {}) => new Promise((res) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params })); pending.set(id, res); });
await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });
await sleep(6000);
const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
if (shot.result?.data) writeFileSync("C:/Users/Administrator/Doubao/chats/2026-12-22/new-chat/shots/ref/boost-late-1440.png", Buffer.from(shot.result.data, "base64"));
const info = await send("Runtime.evaluate", { returnByValue: true, expression: `JSON.stringify({
  title: document.title,
  bodyBg: getComputedStyle(document.body).backgroundColor,
  font: getComputedStyle(document.body).fontFamily,
  headNodes: [...document.querySelectorAll('header, nav')].slice(0,3).map(n => n.tagName + ':' + (n.textContent||'').trim().slice(0,120)),
  h1: [...document.querySelectorAll('h1,h2')].slice(0,10).map(n => n.tagName + '|' + (n.textContent||'').trim().slice(0,60)),
  cards: document.querySelectorAll('[class*=card]').length,
  links: [...document.querySelectorAll('a[href]')].slice(0,40).map(a => (a.textContent||'').trim().slice(0,20) + '->' + a.getAttribute('href')),
  imgs: [...document.querySelectorAll('img')].slice(0,10).map(i => i.currentSrc || i.src),
  scripts: [...document.querySelectorAll('script[src]')].slice(0,10).map(s => s.src)
}, null, 1)` });
console.log(info.result?.result?.value || JSON.stringify(info));
proc.kill(); process.exit(0);
