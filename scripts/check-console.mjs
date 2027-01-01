// 页面运行时体检：收集控制台报错、未捕获异常、请求失败
// 用法：node scripts/check-console.mjs <jobs.json>（jobs 只需 name/url/width/mobile）
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = process.env.CHROME_PATH || (process.platform === "win32"
  ? "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"
  : "/usr/local/bin/chromium");
const PORT = 9355;
const jobs = JSON.parse(readFileSync(process.argv[2], "utf8"));
const profile = mkdtempSync(join(tmpdir(), "con-"));
spawn(CHROME, ["--headless", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "--disable-gpu", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 40; i += 1) {
  try { if ((await fetch(`http://127.0.0.1:${PORT}/json/version`)).ok) break; } catch {}
  await sleep(300);
}

let problems = 0;
for (const job of jobs) {
  const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(job.url)}`, { method: "PUT" })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  let seq = 0;
  const pending = new Map();
  const logs = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
    if (m.method === "Runtime.exceptionThrown") logs.push(`异常 ${m.params.exceptionDetails.text} ${m.params.exceptionDetails.exception?.description || ""}`);
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") logs.push(`console.error ${m.params.args.map((a) => a.value ?? a.description).join(" ")}`);
    if (m.method === "Log.entryAdded" && m.params.entry.level === "error") logs.push(`log ${m.params.entry.text} ${m.params.entry.url || ""}`);
    if (m.method === "Network.loadingFailed") logs.push(`请求失败 ${m.params.errorText} ${m.params.type}`);
  };
  const send = (method, params = {}) => new Promise((res) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params })); pending.set(id, res); });
  await send("Runtime.enable");
  await send("Log.enable");
  await send("Network.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: job.width, height: job.height || 900, deviceScaleFactor: 1, mobile: !!job.mobile });
  await sleep(job.wait || 1600);
  const clean = logs.filter((l) => !/favicon|ERR_ABORTED/.test(l));
  console.log(`${job.name}\t${clean.length ? clean.length + " 条" : "干净"}`);
  clean.slice(0, 6).forEach((l) => console.log(`   ${l.slice(0, 160)}`));
  problems += clean.length;
  await fetch(`http://127.0.0.1:${PORT}/json/close/${t.id}`);
  ws.close();
}
console.log(`\n合计问题 ${problems} 条`);
process.exit(0);
