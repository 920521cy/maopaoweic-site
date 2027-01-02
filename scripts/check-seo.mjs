// 全站 SEO 一致性巡检：标题/描述长度、canonical 对齐、h1 数量、重复标题、noindex 与 sitemap 矛盾
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();
const SITE = "https://maopaoweic.top";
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

const sitemapPath = join(ROOT, "sitemap.xml");
const inSitemap = new Set();
if (existsSync(sitemapPath)) {
  for (const m of readFileSync(sitemapPath, "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)) inSitemap.add(m[1].trim());
}

const expectPath = (rel) => {
  const r = rel.split("\\").join("/");
  if (r === "index.html") return "/";
  if (r.endsWith("/index.html")) return "/" + r.slice(0, -10);
  return "/" + r;
};

const titles = new Map();
const descs = new Map();
const issues = [];
const stats = { pages: 0, noindex: 0 };

for (const f of files) {
  const rel = relative(ROOT, f);
  if (rel.startsWith("styleguide")) continue;
  const html = readFileSync(f, "utf8");
  stats.pages += 1;
  const isNoindex = /<meta[^>]+name="robots"[^>]+content="[^"]*noindex/i.test(html);
  if (isNoindex) stats.noindex += 1;

  const title = (html.match(/<title>([^<]*)<\/title>/i) || [])[1] || "";
  const desc = (html.match(/<meta[^>]+name="description"[^>]+content="([^"]*)"/i) || [])[1] || "";
  const canonical = (html.match(/<link[^>]+rel="canonical"[^>]+href="([^"]*)"/i) || [])[1] || "";
  const h1s = (html.match(/<h1[\s>]/g) || []).length;
  const lang = (html.match(/<html[^>]+lang="([^"]*)"/i) || [])[1] || "";
  const url = SITE + expectPath(rel);

  if (!title) issues.push(["无标题", rel]);
  else {
    if (title.length > 70) issues.push([`标题过长(${title.length})`, rel]);
    titles.set(title, (titles.get(title) || 0) + 1);
  }
  if (!desc) issues.push(["无描述", rel]);
  else {
    if (desc.length < 40) issues.push([`描述过短(${desc.length})`, rel]);
    if (desc.length > 170) issues.push([`描述过长(${desc.length})`, rel]);
    descs.set(desc, (descs.get(desc) || 0) + 1);
  }
  if (h1s !== 1) issues.push([`h1 数量=${h1s}`, rel]);
  if (lang !== "zh-CN") issues.push([`lang=${lang}`, rel]);
  if (!canonical && !isNoindex) issues.push(["缺 canonical", rel]);
  if (canonical && canonical !== url) issues.push([`canonical 不符 ${canonical}`, rel]);
  if (isNoindex && inSitemap.has(url)) issues.push(["noindex 页却在 sitemap", rel]);
  if (!isNoindex && !inSitemap.has(url) && !rel.startsWith("404")) issues.push(["可索引页不在 sitemap", rel]);
}

const dupT = [...titles.entries()].filter(([, n]) => n > 1);
const dupD = [...descs.entries()].filter(([, n]) => n > 1);
console.log(`pages=${stats.pages} noindex=${stats.noindex} issues=${issues.length} dup_title=${dupT.length} dup_desc=${dupD.length}`);
const groups = new Map();
for (const [k, page] of issues) groups.set(k, (groups.get(k) || 0) + 1);
[...groups.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).forEach(([k, n]) => console.log(`${n}\t${k}`));
// 直接列出问题页，避免只看到聚合数字还得再翻一遍
for (const [k, page] of issues.slice(0, 30)) console.log(`  - ${k}: ${page}`);
if (dupT.length) console.log("重复标题示例:", dupT.slice(0, 5).map(([t, n]) => `${n}× ${t}`).join(" | "));
