// 站内链接完整性：扫描所有 HTML 的 href/src，验证本地目标文件真实存在
// 用法：node scripts/check-links.mjs
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, posix, dirname, relative } from "node:path";

const ROOT = process.cwd();
const SKIP = new Set([".git", "node_modules", "functions", "docs", "scripts", "src", "migrations", ".wrangler"]);
const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      if (dir === ROOT && SKIP.has(name)) continue;
      if (name.startsWith(".")) continue;
      walk(p);
    } else if (name.endsWith(".html")) files.push(p);
  }
})(ROOT);

const broken = [];
const ext = new Map();
let links = 0;
const uniqBad = new Set();

for (const f of files) {
  const html = readFileSync(f, "utf8");
  const baseDir = dirname(relative(ROOT, f));
  const refs = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
  for (const raw of refs) {
    if (/^(https?:|mailto:|tel:|javascript:|data:|#$)/i.test(raw)) continue;
    if (raw.startsWith("#")) continue;
    links += 1;
    const clean = raw.split("#")[0].split("?")[0];
    if (!clean) continue;
    let target;
    if (clean.startsWith("/")) target = join(ROOT, clean.slice(1));
    else target = join(ROOT, baseDir, clean);
    let ok = existsSync(target);
    if (!ok && !clean.endsWith("/") && !/\/[^/]+\.[a-z0-9]+$/i.test(clean)) {
      ok = existsSync(join(target, "index.html"));
    }
    if (!ok) {
      const key = `${raw}`;
      broken.push({ page: relative(ROOT, f), ref: raw });
      uniqBad.add(key);
    }
    if (/^https?:/i.test(raw)) {
      const host = new URL(raw).host;
      ext.set(host, (ext.get(host) || 0) + 1);
    }
  }
}

console.log(`html_files=${files.length} local_refs=${links} broken=${broken.length} distinct=${uniqBad.size}`);
const byRef = new Map();
for (const b of broken) byRef.set(b.ref, (byRef.get(b.ref) || 0) + 1);
[...byRef.entries()].sort((a, b) => b[1] - a[1]).slice(0, 30).forEach(([ref, n]) => console.log(`${n}× ${ref}`));
if (broken.length) console.log("示例页面：", [...new Set(broken.map((b) => b.page))].slice(0, 5).join(", "));
