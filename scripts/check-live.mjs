// 线上健康度巡检：按 sitemap 全量 URL 取状态码与耗时，汇总非 200 与慢页
// 用法：node scripts/check-live.mjs [并发数]
const SITE = "https://maopaoweic.top";
const CONC = Number(process.argv[2] || 12);

const xml = await (await fetch(`${SITE}/sitemap.xml`)).text();
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
const uniq = [...new Set(urls)];
console.log(`sitemap_urls=${uniq.length}`);

const bad = [];
const slow = [];
let done = 0;
let idx = 0;
const t0 = Date.now();

async function worker() {
  while (idx < uniq.length) {
    const url = uniq[idx++];
    const s = Date.now();
    let code = 0;
    let note = "";
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        const res = await fetch(url, { redirect: "follow", headers: { "user-agent": "mpvc-health/1.0" } });
        code = res.status;
        if (code >= 500) { res.body?.cancel?.(); await new Promise((r) => setTimeout(r, 400)); continue; }
        await res.arrayBuffer();
        break;
      } catch (e) {
        code = 0;
        note = String(e?.message || e).slice(0, 60);
        await new Promise((r) => setTimeout(r, 400));
      }
    }
    const ms = Date.now() - s;
    if (code !== 200) bad.push({ url, code, note });
    if (ms > 2500) slow.push({ url, ms });
    done += 1;
    if (done % 200 === 0) console.log(`checked=${done}/${uniq.length} bad=${bad.length}`);
  }
}

await Promise.all(Array.from({ length: CONC }, worker));
const secs = ((Date.now() - t0) / 1000).toFixed(1);
console.log(`\nfinish in ${secs}s  checked=${uniq.length}  bad=${bad.length}  slow=${slow.length}`);
if (bad.length) { console.log("--- 非 200 ---"); bad.slice(0, 40).forEach((b) => console.log(`${b.code}\t${b.url}\t${b.note}`)); }
if (slow.length) { console.log("--- 慢页 >2.5s ---"); slow.sort((a, b) => b.ms - a.ms).slice(0, 20).forEach((s) => console.log(`${s.ms}ms\t${s.url}`)); }
