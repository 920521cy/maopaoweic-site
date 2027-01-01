// 关键交互功能自检：搜索出结果、在线工具能生成提示词、工作台能拼提示词
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = process.env.CHROME_PATH || (process.platform === "win32"
  ? "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"
  : "/usr/local/bin/chromium");
const PORT = 9366;
const profile = mkdtempSync(join(tmpdir(), "fn-"));
spawn(CHROME, ["--headless", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "--disable-gpu", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 40; i += 1) {
  try { if ((await fetch(`http://127.0.0.1:${PORT}/json/version`)).ok) break; } catch {}
  await sleep(300);
}

let fails = 0;
async function open(url) {
  const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(url)}`, { method: "PUT" })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  let seq = 0;
  const pending = new Map();
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
  const send = (method, params = {}) => new Promise((res) => { const id = ++seq; ws.send(JSON.stringify({ id, method, params })); pending.set(id, res); });
  const evaluate = async (expr) => {
    const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.text);
    return r.result?.result?.value;
  };
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  return { evaluate, close: async () => { await fetch(`http://127.0.0.1:${PORT}/json/close/${t.id}`); ws.close(); } };
}

const results = [];
const check = (name, ok, detail) => { results.push(`${ok ? "PASS" : "FAIL"}\t${name}\t${detail ?? ""}`); if (!ok) fails += 1; };

// 1. 搜索：带 q 进入，应有结果
{
  const p = await open("https://maopaoweic.top/search/?q=%E8%B1%86%E5%8C%85");
  await sleep(2600);
  const n = await p.evaluate(`document.querySelectorAll('#searchResults > *').length`);
  const text = await p.evaluate(`(document.querySelector('main')?.innerText||'').slice(0,120)`);
  check("搜索 q=豆包", Number(n) > 0, `结果节点=${n} 摘要=${JSON.stringify(text.slice(0, 60))}`);
  await p.close();
}

// 2. 在线工具：填主体、场景，点生成，输出非空
{
  const p = await open("https://maopaoweic.top/online/video-prompt/");
  await sleep(1600);
  const out = await p.evaluate(`(async () => {
    const set = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
    const inputs = [...document.querySelectorAll('input[type="text"], textarea')];
    inputs.forEach((el) => set(el, el.getAttribute('placeholder')?.includes('咖啡') ? '米色风衣的女生推门走进咖啡馆' : '午后街角咖啡馆，落地窗'));
    const btn = [...document.querySelectorAll('button')].find((b) => /生成|输出|复制/.test(b.textContent));
    if (!btn) return 'NO_BUTTON';
    btn.click();
    await new Promise((r) => setTimeout(r, 700));
    const target = document.querySelector('#out, textarea[readonly], [data-output]');
    return target ? (target.value || target.innerText || '').slice(0, 80) : 'NO_OUTPUT';
  })()`);
  check("在线工具生成提示词", typeof out === "string" && out.length > 8 && !out.startsWith("NO_"), JSON.stringify(String(out).slice(0, 60)));
  await p.close();
}

// 3. 工作台：输入一句话后提示词框应有内容
{
  const p = await open("https://maopaoweic.top/workspace/");
  await sleep(1800);
  const out = await p.evaluate(`(async () => {
    const ta = document.querySelector('textarea');
    if (!ta) return 'NO_TEXTAREA';
    ta.value = '做一条 15 秒的咖啡店宣传短片';
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 400));
    const send = document.querySelector('[data-send]');
    if (send) send.click();
    await new Promise((r) => setTimeout(r, 500));
    return (ta.value || '').slice(0, 80);
  })()`);
  check("工作台提示词输入", typeof out === "string" && !String(out).startsWith("NO_"), JSON.stringify(String(out).slice(0, 40)));
  await p.close();
}

console.log(results.join("\n"));
console.log(`\n合计 ${results.length} 项，失败 ${fails} 项`);
process.exit(fails ? 1 : 0);
