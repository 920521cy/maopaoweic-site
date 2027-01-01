// 静态站点构建器：node src/build.mjs
// 只读写仓库内的 HTML/CSS/JS，无第三方依赖，无网络请求。
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

import { SITE, baseOf, readingTime } from "./lib/config.mjs";
import { parseArticle, renderMarkdown } from "./lib/md.mjs";
import * as core from "./lib/pages-core.mjs";
import * as more from "./lib/pages-more.mjs";
import * as app from "./lib/pages-app.mjs";
import * as account from "./lib/pages-account.mjs";
import * as legal from "./lib/pages-legal.mjs";
import { ONLINE, finderJs, TOOL_JS } from "./lib/online.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (p) => JSON.parse(readFileSync(join(root, p), "utf8"));
// 模板里缩进产生的行尾空格统一清掉，保证 `git diff --check` 干净
const tidy = (text) => text.replace(/[ \t]+$/gm, "");
const write = (relPath, content) => {
  const target = join(root, relPath);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, typeof content === "string" ? tidy(content) : content, "utf8");
};

/* ---------------------------------------------------------------- 数据层 */
const cats = readJson("src/data/categories.json");
const tools = readJson("src/data/tools.json");
const topics = readJson("src/data/topics.json");
const cases = readJson("src/data/cases.json");
const rankings = readJson("src/data/rankings.json");
const tags = readJson("src/data/tags.json");

const articleDir = join(root, "src/content/articles");
const articles = readdirSync(articleDir)
  .filter((f) => f.endsWith(".md"))
  .map((file) => {
    const raw = readFileSync(join(articleDir, file), "utf8");
    const { meta, body } = parseArticle(raw);
    return {
      slug: file.replace(/\.md$/, ""),
      title: meta.title,
      description: meta.description,
      date: meta.date,
      category: meta.category,
      type: (meta.type || "guide").trim(),
      tags: Array.isArray(meta.tags) ? meta.tags : [meta.tags],
      relatedTools: Array.isArray(meta.relatedTools) ? meta.relatedTools : [meta.relatedTools],
      minutes: readingTime(body),
      html: renderMarkdown(body)
    };
  })
  .sort((a, b) => (a.date < b.date ? 1 : -1));

const catMap = Object.fromEntries(cats.map((c) => [c.slug, c]));
const toolMap = Object.fromEntries(tools.map((t) => [t.slug, t]));
const byCat = Object.fromEntries(cats.map((c) => [c.slug, tools.filter((t) => t.category === c.slug)]));

// 数据完整性校验：分类、替代工具、专题引用必须闭合，避免生成死链
const problems = [];
for (const t of tools) {
  if (!catMap[t.category]) problems.push(`工具 ${t.slug} 的分类不存在：${t.category}`);
  for (const alt of t.alternatives || []) if (!toolMap[alt]) problems.push(`${t.slug} 的替代工具不存在：${alt}`);
  if (!["cn", "global"].includes(t.region)) problems.push(`工具 ${t.slug} 的 region 只能是 cn 或 global：${t.region}`);
  if (!["free", "freemium", "paid"].includes(t.pricing)) problems.push(`工具 ${t.slug} 的 pricing 只能是 free / freemium / paid：${t.pricing}`);
  if (!Array.isArray(t.steps) || t.steps.length < 3) problems.push(`工具 ${t.slug} 缺少上手步骤（至少 3 步）`);
  if (!Array.isArray(t.faq) || !t.faq.length) problems.push(`工具 ${t.slug} 缺少 FAQ`);
  if (!Array.isArray(t.platforms) || !t.platforms.length) problems.push(`工具 ${t.slug} 缺少 platforms`);
}
for (const t of topics) {
  for (const s of t.toolSlugs) if (!toolMap[s]) problems.push(`专题 ${t.slug} 引用不存在的工具：${s}`);
  for (const s of t.guideSlugs) if (!articles.find((a) => a.slug === s)) problems.push(`专题 ${t.slug} 引用不存在的教程：${s}`);
}
for (const c of cases) for (const s of c.tools) if (!toolMap[s]) problems.push(`案例 ${c.slug} 引用不存在的工具：${s}`);
for (const a of articles) for (const s of a.relatedTools || []) if (!toolMap[s]) problems.push(`教程 ${a.slug} 引用不存在的工具：${s}`);
const tagSlugs = new Set(tags.map((t) => t.slug));
for (const t of tools) for (const tag of t.tags || []) if (!tagSlugs.has(tag)) problems.push(`工具 ${t.slug} 引用了未定义的标签：${tag}`);
if (problems.length) {
  console.error("数据校验失败：\n" + problems.map((p) => `  - ${p}`).join("\n"));
  process.exit(1);
}

const ctx = {
  cats,
  tools,
  topics,
  cases,
  rankings,
  articles,
  tags,
  catMap,
  toolMap,
  tagMap: Object.fromEntries(tags.map((t) => [t.slug, t])),
  byCat,
  onlineTools: ONLINE,
  freshCount: (() => {
    const d = new Date();
    const today = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    return articles.filter((a) => {
      const t = new Date(a.date + "T00:00:00+08:00").getTime();
      return t <= today && today - t < 7 * 86400000;
    }).length;
  })(),
  baseOf
};

/* ---------------------------------------------- 旧首页快照（必须在写页面之前） */
const legacyCopy = join(root, "src/legacy-home.snapshot");
if (!existsSync(legacyCopy)) {
  const current = readFileSync(join(root, "index.html"), "utf8");
  if (!/冒泡维C AI Lab/.test(current)) {
    console.error("未找到旧首页快照，且当前 index.html 已不是旧版，无法生成 /service/。");
    process.exit(1);
  }
  write("src/legacy-home.html", current);
}

/* ---------------------------------------------------------------- 页面 */
const outputs = [];
const add = (path, html) => outputs.push({ path, html });

add("index.html", core.home(ctx));
add("tools/index.html", core.toolsIndex(ctx));
for (const tool of tools) add(`tools/${tool.slug}/index.html`, core.toolDetail(ctx, tool));
add("categories/index.html", core.categoriesIndex(ctx));
for (const cat of cats) add(`categories/${cat.slug}/index.html`, core.categoryPage(ctx, cat));

add("rankings/index.html", more.rankingsIndex(ctx));
add("rankings/method/index.html", more.rankingMethod(ctx));
for (const r of rankings) add(`rankings/${r.slug}/index.html`, more.rankingDetail(ctx, r));

for (const item of more.articlesIndex(ctx)) add(item.path, item.html);
for (const a of articles) add(`articles/${a.slug}/index.html`, more.articleDetail(ctx, a));

add("tags/index.html", more.tagsIndex(ctx));
for (const t of tags) add(`tags/${t.slug}/index.html`, more.tagDetail(ctx, t));

add("topics/index.html", more.topicsIndex(ctx));
for (const t of topics) add(`topics/${t.slug}/index.html`, more.topicDetail(ctx, t));

add("cases/index.html", more.casesIndex(ctx));
for (const c of cases) add(`cases/${c.slug}/index.html`, more.caseDetail(ctx, c));

add("online/index.html", more.onlineIndex(ctx));
for (const t of ONLINE) add(`online/${t.slug}/index.html`, more.onlineDetail(ctx, t));

add("about/index.html", core.aboutPage(ctx));
add("workspace/index.html", app.workspace(ctx));
add("account/index.html", account.account(ctx));
add("terms/index.html", legal.termsPage(ctx));
add("submit/index.html", core.submitPage(ctx));
add("search/index.html", core.searchPage(ctx));
add("404.html", core.notFound(ctx));

for (const { path, html } of outputs) write(path, html);

/* ------------------------------------------------- 在线工具的脚本文件 */
write("assets/v2/js/online/tool-finder.js", finderJs(tools));
for (const [slug, code] of Object.entries(TOOL_JS)) {
  write(`assets/v2/js/online/${slug}.js`, code);
}

/* ------------------------------------------------------------ 搜索索引 */
const searchIndex = [
  ...tools.map((t) => ({
    t: "工具",
    n: t.name,
    d: `${t.tagline} · ${catMap[t.category].name}`,
    u: `tools/${t.slug}/`,
    k: [t.en, t.vendor, catMap[t.category].name, ...(t.fitFor || []), ...(t.features || [])].join(" ")
  })),
  ...articles.map((a) => ({
    t: "教程",
    n: a.title,
    d: a.description,
    u: `articles/${a.slug}/`,
    k: [a.category, ...(a.tags || [])].join(" ")
  })),
  ...topics.map((t) => ({
    t: "专题",
    n: t.name,
    d: t.kicker,
    u: `topics/${t.slug}/`,
    k: [t.product, t.vendor, ...(t.why || [])].join(" ")
  })),
  ...cases.map((c) => ({
    t: "案例",
    n: c.title,
    d: c.summary,
    u: `cases/${c.slug}/`,
    k: [c.scene, ...(c.tips || [])].join(" ")
  })),
  ...rankings.map((r) => ({
    t: "榜单",
    n: r.name,
    d: r.intro,
    u: `rankings/${r.slug}/`,
    k: r.catLabel || (catMap[r.category] ? catMap[r.category].name : "工具")
  }))
];
write("assets/v2/data/search-index.json", JSON.stringify(searchIndex));

/* 文章日期表：供前端在运行时计算「近 7 天更新」，不依赖构建时间 */
write(
  "assets/v2/data/article-dates.json",
  JSON.stringify({ dates: articles.map((a) => a.date).sort() })
);

/* --------------------------------------------------------------- 站点地图 */
const today = new Date().toISOString().slice(0, 10);
const urls = [
  "",
  "tools/",
  ...tools.map((t) => `tools/${t.slug}/`),
  "categories/",
  ...cats.map((c) => `categories/${c.slug}/`),
  "rankings/",
  "rankings/method/",
  ...rankings.map((r) => `rankings/${r.slug}/`),
  "articles/",
  ...["basics", "guide", "playbook"].map((t) => `articles/type/${t}/`),
  ...articles.map((a) => `articles/${a.slug}/`),
  "tags/",
  ...tags.map((t) => `tags/${t.slug}/`),
  "online/",
  ...ONLINE.map((t) => `online/${t.slug}/`),
  "topics/",
  ...topics.map((t) => `topics/${t.slug}/`),
  "cases/",
  ...cases.map((c) => `cases/${c.slug}/`),
  "workspace/",
  "about/",
  "terms/",
  "submit/",
  "service/"
];
const priority = (u) => (u === "" ? "1.0" : u.split("/").length <= 2 ? "0.9" : "0.7");

// lastmod 用页面真实内容的日期，而不是构建日期。
// Google 明确说明：如果 lastmod 每次都变，会整体忽略它；真实日期才能换来更快的重抓。
const toolBySlug = new Map(tools.map((t) => [t.slug, t]));
const articleBySlug = new Map(articles.map((a) => [a.slug, a]));
const rankingBySlug = new Map(rankings.map((r) => [r.slug, r]));
const latest = (dates) => dates.filter(Boolean).sort().at(-1) || "";
const latestToolDate = latest(tools.map((t) => t.verifiedAt));
const latestArticleDate = latest(articles.map((a) => a.date));
const latestRankingDate = latest(rankings.map((r) => r.verifiedAt));
const lastmodOf = (u) => {
  const parts = u.replace(/\/$/, "").split("/");
  if (parts[0] === "tools" && toolBySlug.has(parts[1])) return toolBySlug.get(parts[1]).verifiedAt;
  if (parts[0] === "articles" && articleBySlug.has(parts[1])) return articleBySlug.get(parts[1]).date;
  if (parts[0] === "rankings" && rankingBySlug.has(parts[1])) return rankingBySlug.get(parts[1]).verifiedAt;
  if (parts[0] === "categories" && parts[1]) {
    return latest(tools.filter((t) => t.category === parts[1]).map((t) => t.verifiedAt));
  }
  if (parts[0] === "tags" && parts[1]) {
    return latest(tools.filter((t) => (t.tags || []).includes(parts[1])).map((t) => t.verifiedAt));
  }
  if (u === "") return latest([latestToolDate, latestArticleDate, latestRankingDate]);
  if (["tools/", "categories/", "tags/"].includes(u)) return latestToolDate;
  if (u === "articles/") return latestArticleDate;
  if (u === "rankings/") return latestRankingDate;
  // 没有可验证内容日期的页面不伪造 lastmod。
  return "";
};

write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map((u) => {
    const lastmod = lastmodOf(u);
    return `  <url>
    <loc>${SITE.domain}/${u}</loc>
    ${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}
    <changefreq>${u === "" ? "daily" : "weekly"}</changefreq>
    <priority>${priority(u)}</priority>
  </url>`;
  })
  .join("\n")}
</urlset>
`
);

/* --------------------------------------------------- RSS（订阅与抓取信号） */
const xmlEsc = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
// 纯 RFC 822 时间；统一按东八区发布日 08:00 生成，避免时区漂移
const rfc822 = (d) => new Date(`${d}T08:00:00+08:00`).toUTCString();
const feedItems = articles.slice(0, 50);
write(
  "feed.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>冒泡维C · 最新教程</title>
    <link>${SITE.domain}/articles/</link>
    <description>AI 工具上手教程、玩法清单与选型对比，每篇都写清步骤、免费额度与容易踩的坑。</description>
    <language>zh-CN</language>
    <lastBuildDate>${rfc822(feedItems[0]?.date || today)}</lastBuildDate>
    <atom:link href="${SITE.domain}/feed.xml" rel="self" type="application/rss+xml" />
${feedItems
  .map(
    (a) => `    <item>
      <title>${xmlEsc(a.title)}</title>
      <link>${SITE.domain}/articles/${a.slug}/</link>
      <guid isPermaLink="true">${SITE.domain}/articles/${a.slug}/</guid>
      <description>${xmlEsc(a.description)}</description>
      <pubDate>${rfc822(a.date)}</pubDate>
    </item>`
  )
  .join("\n")}
  </channel>
</rss>
`
);

/* ------------------------------------------------ llms.txt（给 AI 搜索读） */
const priceNote = (t) =>
  t.pricing === "free" ? "免费" : t.pricing === "paid" ? `${t.price}` : `有免费额度：${t.freeQuota}`;
write(
  "llms.txt",
  `# 冒泡维C · AI 工具导航与实践平台

> 收录 ${tools.length} 个国内外主流 AI 工具，每个都写清定位、适合谁、上手步骤、免费额度、优点与局限、替代方案。配套 ${articles.length} 篇上手教程、${rankings.length} 个分类榜单、${topics.length} 个产品专题与 ${ONLINE.length} 个可用的在线小工具。
> 本站为静态 HTML，正文不依赖 JavaScript 即可完整读取；价格与额度均标注核验日期，以官网为准。

## 核心入口
- [首页](${SITE.domain}/)：平台介绍、最新教程与推荐工具
- [AI 工具库](${SITE.domain}/tools/)：${tools.length} 个工具，按 ${cats.length} 个用途分类，支持搜索与筛选
- [在线工具](${SITE.domain}/online/)：${ONLINE.length} 个浏览器本地运行的小工具，无需登录
- [上手教程](${SITE.domain}/articles/)：${articles.length} 篇，从提示词到具体工具的操作步骤
- [排行榜](${SITE.domain}/rankings/)：${rankings.length} 类榜单，权重与核验日期公开
- [实操案例](${SITE.domain}/cases/)：${cases.length} 个从原始流程到 AI 工作流的完整案例
- [关于本站](${SITE.domain}/about/)：内容来源、更新规则与免责声明

## 分类
${cats.map((c) => `- [${c.name}](${SITE.domain}/categories/${c.slug}/)：${c.intro}`).join("\n")}

## 工具（按分类）
${cats
  .map(
    (c) =>
      `### ${c.name}\n${tools
        .filter((t) => t.category === c.slug)
        .map((t) => `- [${t.name}](${SITE.domain}/tools/${t.slug}/)：${t.tagline}（${t.region === "cn" ? "国内" : "国外"}，${priceNote(t)}）`)
        .join("\n")}`
  )
  .join("\n\n")}

## 教程
${articles.map((a) => `- [${a.title}](${SITE.domain}/articles/${a.slug}/)：${a.description}`).join("\n")}

## 标签（按使用条件与能力检索）
${tags.map((t) => `- [${t.name}](${SITE.domain}/tags/${t.slug}/)：${t.intro}`).join("\n")}

## 榜单
- [评分方法与权重](${SITE.domain}/rankings/method/)
${rankings.map((r) => `- [${r.name}](${SITE.domain}/rankings/${r.slug}/)：${r.intro}（复核 ${r.verifiedAt}）`).join("\n")}

## 专题
${topics.map((t) => `- [${t.name}](${SITE.domain}/topics/${t.slug}/)：${t.intro}`).join("\n")}

## 在线工具
${ONLINE.map((t) => `- [${t.name}](${SITE.domain}/online/${t.slug}/)：${t.desc}`).join("\n")}

## 实操案例
${cases.map((c) => `- [${c.title}](${SITE.domain}/cases/${c.slug}/)：${c.intro}`).join("\n")}

## 使用说明
- 引用本站内容时请保留来源链接；价格、免费额度与功能以各工具官网为准。
- 榜单只依据公开信息排序，不接收付费排名，复核日期写在每个榜单页。
`
);

/* ------------------------------------------------- 服务页（旧单页迁入） */
let legacy = readFileSync(legacyCopy, "utf8");
legacy = legacy.replace(/\b(href|src)="(?![a-z]+:|\/|#|mailto:|tel:|data:)([^"]+)"/gi, '$1="../$2"');
legacy = legacy.replaceAll('https://maopaoweic.top/"', 'https://maopaoweic.top/service/"');
write("service/index.html", legacy);

/* --------------------------------------------- 首页 JSON-LD 与 CSP 同步 */
const homeHtml = readFileSync(join(root, "index.html"), "utf8");
const jsonLd = homeHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] || "";
if (!jsonLd) {
  console.error("首页缺少 JSON-LD，无法同步 CSP 哈希。");
  process.exit(1);
}
const hash = createHash("sha256").update(jsonLd).digest("base64");
const headersPath = join(root, "_headers");
const headers = readFileSync(headersPath, "utf8").replace(/'sha256-[A-Za-z0-9+/=]+'/, `'sha256-${hash}'`);
writeFileSync(headersPath, headers, "utf8");

/* --------------------------------------------- 孤儿目录清理（数据删减之后） */
// 从数据里删掉工具、标签、专题后，旧目录仍留在磁盘上被继续访问，
// 会形成重复内容、死链和 sitemap 之外的入口。
// 只清理「目录里只有一个 index.html」的生成物，人工维护的目录原样保留。
const prune = (dir) => {
  const abs = join(root, dir);
  if (!existsSync(abs)) return 0;
  // 以本轮真正生成过的路径为准，避免误删 rankings/method 这类非数据驱动的页面
  const keep = new Set(
    outputs
      .filter((o) => o.path.startsWith(`${dir}/`))
      .map((o) => o.path.slice(dir.length + 1).split("/")[0])
  );
  let removed = 0;
  for (const entry of readdirSync(abs, { withFileTypes: true })) {
    if (!entry.isDirectory() || keep.has(entry.name)) continue;
    const sub = join(abs, entry.name);
    const files = readdirSync(sub, { withFileTypes: true });
    if (!files.length) continue;
    if (files.some((f) => !f.isFile() || f.name !== "index.html")) continue;
    rmSync(sub, { recursive: true, force: true });
    removed += 1;
    console.log(`  - 清理孤儿页面：${dir}/${entry.name}/`);
  }
  return removed;
};

const pruned = ["tools", "tags", "topics", "cases", "articles", "rankings", "online"]
  .map(prune)
  .reduce((sum, n) => sum + n, 0);

console.log(`构建完成：${outputs.length} 个页面 · ${articles.length} 篇教程 · ${tools.length} 个工具${pruned ? ` · 清理孤儿目录 ${pruned} 个` : ""}`);
console.log(`CSP JSON-LD 哈希：sha256-${hash}`);
