// 自起无头 Edge，逐个页面测：横向溢出、body 底色、残留白色大面积块
// 用法：node scripts/measure-dark.mjs <json-jobs-file>
import { spawn } from "node:child_process";
import { readFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 9341;
const jobs = JSON.parse(readFileSync(process.argv[2], "utf8"));
const profile = mkdtempSync(join(tmpdir(), "dark-m-"));
const proc = spawn(EDGE, [
  "--headless",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`,
  "--disable-gpu",
  "--hide-scrollbars",
  "--no-first-run",
  "--no-default-browser-check",
  "about:blank"
], { stdio: "ignore" });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitBrowser() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (r.ok) return await r.json();
    } catch {}
    await sleep(300);
  }
  throw new Error("browser_not_ready");
}

function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  const pending = new Map();
  let seq = 0;
  const ready = new Promise((res, rej) => {
    ws.onopen = () => res();
    ws.onerror = (e) => rej(new Error("ws_error"));
  });
  ws.onmessage = (e) => {
    let m;
    try { m = JSON.parse(e.data); } catch { return; }
    const cb = pending.get(m.id);
    if (cb) { pending.delete(m.id); cb(m); }
  };
  const send = (method, params = {}) => {
    const id = ++seq;
    ws.send(JSON.stringify({ id, method, params }));
    return new Promise((res, rej) => {
      const t = setTimeout(() => { pending.delete(id); rej(new Error("timeout " + method)); }, 20000);
      pending.set(id, (m) => { clearTimeout(t); res(m); });
    });
  };
  return { ready, send, ws };
}

const PROBE = `(() => {
  const de = document.documentElement;
  const overflow = de.scrollWidth - window.innerWidth;
  const bodyBg = getComputedStyle(document.body).backgroundColor;
  const light = [];
  const all = document.querySelectorAll("body *");
  for (const el of all) {
    const cs = getComputedStyle(el);
    if (cs.backgroundColor !== "rgb(255, 255, 255)") continue;
    const r = el.getBoundingClientRect();
    if (r.width * r.height > 15000) {
      light.push(el.tagName.toLowerCase() + "." + (el.className || "").toString().split(" ").slice(0, 2).join(".") + " " + Math.round(r.width) + "x" + Math.round(r.height));
    }
  }
  const h1 = document.querySelector("h1");
  return JSON.stringify({
    overflow,
    bodyBg,
    lightCount: light.length,
    light: light.slice(0, 6),
    h1Color: h1 ? getComputedStyle(h1).color : null,
    title: document.title.slice(0, 40)
  });
})()`;

let version;
try { version = await waitBrowser(); } catch (e) { console.log("ERR", e.message); proc.kill(); process.exit(1); }

const { ready, send, ws } = connect(version.webSocketDebuggerUrl);
await ready;
await send("Target.setDiscoverTargets", { discover: false });

for (const job of jobs) {
  try {
    const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(job.url)}`, { method: "PUT" })).json();
    const page = connect(t.webSocketDebuggerUrl);
    await page.ready;
    await page.send("Page.enable");
    await page.send("Runtime.enable");
    await page.send("Emulation.setDeviceMetricsOverride", {
      width: job.width, height: job.height, deviceScaleFactor: 1, mobile: !!job.mobile
    });
    await sleep(600);
    const r = await page.send("Runtime.evaluate", { expression: PROBE, returnByValue: true });
    const val = r.result?.result?.value;
    console.log(job.name, val || JSON.stringify(r.result?.exceptionDetails || r));
    await fetch(`http://127.0.0.1:${PORT}/json/close/${t.id}`);
    page.ws.close();
  } catch (e) {
    console.log(job.name, "ERR", e.message);
  }
}

ws.close();
proc.kill();
await sleep(300);
process.exit(0);
