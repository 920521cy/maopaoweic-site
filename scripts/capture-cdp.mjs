// 用 CDP 精确截图（视口与像素一一对应，移动端按 device metrics 模拟）
// 用法：node scripts/capture-cdp.mjs <jobs.json>
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const EDGE =
  process.env.CHROME_PATH ||
  (process.platform === "win32"
    ? "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"
    : "/usr/local/bin/chromium");
const PORT = 9344;
const jobs = JSON.parse(readFileSync(process.argv[2], "utf8"));
const profile = mkdtempSync(join(tmpdir(), "cap-"));
const proc = spawn(EDGE, ["--headless", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "--disable-gpu", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 40; i += 1) {
  try { if ((await fetch(`http://127.0.0.1:${PORT}/json/version`)).ok) break; } catch {}
  await sleep(300);
}

for (const job of jobs) {
  const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(job.url)}`, { method: "PUT" })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  let seq = 0;
  const pending = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); const cb = pending.get(m.id); if (cb) { pending.delete(m.id); cb(m); } };
  const send = (method, params = {}) => new Promise((res) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params })); pending.set(id, res); });
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width: job.width, height: job.height, deviceScaleFactor: 1, mobile: !!job.mobile
  });
  await sleep(800);
  const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  const data = shot.result?.data;
  if (data) writeFileSync(join(job.out, `${job.name}.png`), Buffer.from(data, "base64"));
  console.log(job.name, data ? "ok" : "fail");
  await fetch(`http://127.0.0.1:${PORT}/json/close/${t.id}`);
  ws.close();
}
proc.kill();
process.exit(0);
