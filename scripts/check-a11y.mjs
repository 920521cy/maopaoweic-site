// 基础可访问性巡检：图片 alt、控件可读名称、空链接/空按钮、同页重复 id
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const SKIP = new Set([".git", "node_modules", "functions", "docs", "scripts", "src", "migrations", ".wrangler"]);
const files = [];
(function walk(dir) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    const st = statSync(p);
    if (st.isDirectory()) {
      if (dir === ROOT && SKIP.has(n)) continue;
      if (n.startsWith(".")) continue;
      walk(p);
    } else if (n.endsWith(".html")) files.push(p);
  }
})(ROOT);

const problems = new Map();
const add = (kind, page, detail) => {
  const key = `${kind}\t${detail}`;
  const cur = problems.get(key) || { n: 0, page };
  cur.n += 1;
  problems.set(key, cur);
};
let pagesWithIssue = 0;

for (const f of files) {
  const rel = relative(ROOT, f);
  if (rel.startsWith("styleguide")) continue;
  const html = readFileSync(f, "utf8");
  let bad = 0;
  for (const m of html.matchAll(/<img\b[^>]*>/g)) {
    const tag = m[0];
    if (!/\balt=/.test(tag)) { add("img 无 alt", rel, tag.slice(0, 60)); bad += 1; }
  }
  for (const m of html.matchAll(/<(input|select|textarea)\b[^>]*>/g)) {
    const tag = m[0];
    const type = (tag.match(/type="([^"]+)"/) || [])[1] || "text";
    if (["hidden", "submit", "button", "reset"].includes(type)) continue;
    if (/aria-label=|aria-labelledby=|id="/.test(tag)) continue;
    // 被 <label> 包裹也算有可读名称：往回找最近的 label 开闭标签
    const before = html.slice(Math.max(0, m.index - 400), m.index);
    const open = before.lastIndexOf("<label");
    const close = before.lastIndexOf("</label>");
    if (open > close && open !== -1) continue;
    add("表单控件无可读名称", rel, tag.slice(0, 60)); bad += 1;
  }
  for (const m of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)) {
    const attrs = m[1];
    const inner = m[2].replace(/<[^>]+>/g, "").replace(/&nbsp;/g, "").trim();
    if (!inner && !/aria-label=/.test(attrs) && !/<svg|<img/.test(m[2])) { add("空链接无名称", rel, attrs.slice(0, 60)); bad += 1; }
  }
  for (const m of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) {
    const attrs = m[1];
    const inner = m[2].replace(/<[^>]+>/g, "").trim();
    if (!inner && !/aria-label=/.test(attrs)) { add("空按钮无名称", rel, attrs.slice(0, 60)); bad += 1; }
  }
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m2) => m2[1]);
  const dup = ids.filter((v, i) => ids.indexOf(v) !== i);
  if (dup.length) { add("重复 id", rel, [...new Set(dup)].slice(0, 3).join(",")); bad += 1; }
  if (bad) pagesWithIssue += 1;
}

console.log(`pages=${files.length} 有问题的页面=${pagesWithIssue} 问题种类=${problems.size}`);
[...problems.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 15).forEach(([k, v]) => {
  const [kind, detail] = k.split("\t");
  console.log(`${v.n}×\t${kind}\t例：${v.page}\t${detail}`);
});
