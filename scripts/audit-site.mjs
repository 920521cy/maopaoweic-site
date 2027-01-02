import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { compareTools } from "../src/lib/config.mjs";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const failures = [];
const warnings = [];
const checked = [];

const normalizePath = (value) => relative(root, value).split(sep).join("/");
const fail = (message) => failures.push(message);
const warn = (message) => warnings.push(message);
const pass = (message) => checked.push(message);

const walk = (directory) => readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
  if (entry.name === ".git" || entry.name === "node_modules") {
    return [];
  }

  const target = join(directory, entry.name);
  return entry.isDirectory() ? walk(target) : [target];
});

const files = walk(root);
const tools = JSON.parse(readFileSync(join(root, "src", "data", "tools.json"), "utf8"));
const rankings = JSON.parse(readFileSync(join(root, "src", "data", "rankings.json"), "utf8"));
const toolMap = new Map(tools.map((tool) => [tool.slug, tool]));
const htmlFiles = files.filter((file) => extname(file).toLowerCase() === ".html");
const jsFiles = files.filter((file) => [".js", ".mjs"].includes(extname(file).toLowerCase()));
const textFiles = files.filter((file) => [".html", ".css", ".js", ".mjs", ".md", ".txt", ".sql", ".xml"].includes(extname(file).toLowerCase()));

const resolveLocalReference = (htmlFile, reference) => {
  const cleanReference = reference.split("#")[0].split("?")[0];

  if (!cleanReference || /^(?:https?:|mailto:|tel:|data:|blob:|javascript:)/i.test(cleanReference)) {
    return null;
  }

  if (cleanReference === "/") {
    return join(root, "index.html");
  }

  const target = cleanReference.startsWith("/")
    ? join(root, cleanReference.slice(1))
    : resolve(dirname(htmlFile), cleanReference);

  if (existsSync(target) && statSync(target).isDirectory()) {
    return join(target, "index.html");
  }

  if (!existsSync(target) && !extname(target) && existsSync(`${target}.html`)) {
    return `${target}.html`;
  }

  return target;
};

for (const file of htmlFiles) {
  const source = readFileSync(file, "utf8");
  const fileLabel = normalizePath(file);
  const ids = [...source.matchAll(/\bid\s*=\s*["']([^"']+)["']/gi)].map((match) => match[1]);
  const duplicateIds = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];

  if (duplicateIds.length) {
    fail(`${fileLabel}: 重复 id ${duplicateIds.join(", ")}`);
  }

  const crumbs = source.match(/<nav class="crumbs"[\s\S]*?<\/nav>/)?.[0] || "";
  const homeCrumb = crumbs.match(/<a href="([^"]+)">首页<\/a>/);
  if (homeCrumb && new URL(homeCrumb[1], `https://maopaoweic.top/${fileLabel}`).pathname !== "/") {
    fail(`${fileLabel}: 面包屑「首页」实际指向 ${homeCrumb[1]}，不是站点首页`);
  }

  for (const match of source.matchAll(/<(?:a|link|script|img)\b[^>]*?\b(?:href|src)\s*=\s*["']([^"']+)["'][^>]*>/gi)) {
    const target = resolveLocalReference(file, match[1]);

    if (target && !existsSync(target)) {
      fail(`${fileLabel}: 缺失本地资源 ${match[1]}`);
    }
  }

  const hasExternalScript = [...source.matchAll(/<script\b[^>]*>/gi)]
    .some((match) => /\bsrc\s*=\s*["']https?:/i.test(match[0]));
  const hasExternalStylesheet = [...source.matchAll(/<link\b[^>]*>/gi)]
    .some((match) => /\brel\s*=\s*["'][^"']*stylesheet/i.test(match[0])
      && /\bhref\s*=\s*["']https?:/i.test(match[0]));

  if (hasExternalScript || hasExternalStylesheet) {
    fail(`${fileLabel}: 不应依赖外部脚本或样式 CDN`);
  }

  for (const match of source.matchAll(/<a\b[^>]*?\bhref\s*=\s*["'](#[^"']+|\/#(?:[^"']+))["'][^>]*>/gi)) {
    const reference = match[1];
    const hash = reference.slice(reference.indexOf("#") + 1);
    const targetSource = reference.startsWith("/#")
      ? readFileSync(join(root, "index.html"), "utf8")
      : source;

    if (hash && !new RegExp(`\\bid\\s*=\\s*["']${hash.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["']`, "i").test(targetSource)) {
      fail(`${fileLabel}: 锚点目标不存在 ${reference}`);
    }
  }

  for (const match of source.matchAll(/<img\b[^>]*>/gi)) {
    if (!/\balt\s*=\s*["'][^"']*["']/i.test(match[0])) {
      fail(`${fileLabel}: img 缺少 alt`);
    }
  }

  for (const match of source.matchAll(/<a\b[^>]*\btarget\s*=\s*["']_blank["'][^>]*>/gi)) {
    const rel = match[0].match(/\brel\s*=\s*["']([^"']+)["']/i)?.[1] || "";
    if (!rel.includes("noopener") || !rel.includes("noreferrer")) {
      fail(`${fileLabel}: target=_blank 缺少 noopener noreferrer`);
    }
  }

  if (/<style\b/i.test(source)) {
    fail(`${fileLabel}: 存在内联 style 块，不兼容当前 CSP`);
  }

  if (/\sstyle\s*=/i.test(source) || /\son[a-z]+\s*=/i.test(source)) {
    fail(`${fileLabel}: 存在内联样式或事件处理器，不兼容当前 CSP`);
  }

  const inlineScripts = [...source.matchAll(/<script\b(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/gi)];
  for (const match of inlineScripts) {
    if (!/type\s*=\s*["']application\/ld\+json["']/i.test(match[1])) {
      fail(`${fileLabel}: 存在非 JSON-LD 内联脚本`);
      continue;
    }
    try {
      const data = JSON.parse(match[2]);
      const nodes = data["@graph"] || [data];
      const software = nodes.find((node) => node["@type"] === "SoftwareApplication");
      if (software?.aggregateRating) {
        fail(`${fileLabel}: 站方编辑评分不得伪装成用户 AggregateRating`);
      }
      const tool = fileLabel.startsWith("tools/") ? toolMap.get(fileLabel.split(/[\\/]/)[1]) : null;
      if (tool?.pricing === "paid" && software?.offers?.price === "0") {
        fail(`${fileLabel}: 纯付费工具不得声明 0 元 Offer`);
      }
    } catch {
      fail(`${fileLabel}: JSON-LD 不是合法 JSON`);
    }
  }
}
pass(`HTML 文件检查通过（${htmlFiles.length} 个）`);

for (const file of jsFiles) {
  const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  if (result.status !== 0) {
    fail(`${normalizePath(file)}: JavaScript 语法错误\n${result.stderr.trim()}`);
  }
}
pass(`JavaScript 语法检查完成（${jsFiles.length} 个）`);

const functionsTest = spawnSync(process.execPath, [join(root, "scripts", "test-functions.mjs")], {
  encoding: "utf8"
});

if (functionsTest.status !== 0) {
  fail(`Pages Functions 运行测试失败\n${functionsTest.stderr.trim() || functionsTest.stdout.trim()}`);
} else {
  pass("Pages Functions 运行测试通过");
}

const homepage = readFileSync(join(root, "index.html"), "utf8");
const expectedPayUrl = "https://pay.ldxp.cn/shop/TYZ9LG9R";

if (!homepage.includes(expectedPayUrl)) fail("index.html: 缺少自动发货平台链接");
if (!homepage.includes("Lg101369")) fail("index.html: 微信号不正确或缺失");
if (!homepage.includes('data-copy-wechat')) fail("index.html: 缺少复制微信按钮");
if (/href=["']\/(?:admin|payment|order|login)(?:\.html)?(?:[?"'])/i.test(homepage)) fail("index.html: 暴露历史业务或后台主入口");
if (!homepage.includes('rel="canonical"')) fail("index.html: 缺少 canonical");
if (!homepage.includes('property="og:image"')) fail("index.html: 缺少 Open Graph 图片");
if (!existsSync(join(root, "sitemap.xml"))) fail("缺少 sitemap.xml");

// 条款与隐私已合并到生成的 /terms/ 页，旧的 .html 历史页由 _redirects 301 兜底
const termsPage = readFileSync(join(root, "terms", "index.html"), "utf8");
const redirects = readFileSync(join(root, "_redirects"), "utf8");
const sitemap = readFileSync(join(root, "sitemap.xml"), "utf8");
const robots = readFileSync(join(root, "robots.txt"), "utf8");
const headersConfig = readFileSync(join(root, "_headers"), "utf8");
const jsonLd = homepage.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] || "";
const jsonLdHash = createHash("sha256").update(jsonLd).digest("base64");

if (!termsPage.includes('href="https://maopaoweic.top/terms/"')) fail("terms/: canonical 应指向 https://maopaoweic.top/terms/");
if (!/\/privacy \.?\.?\/?\s*\S*\s*301|\/privacy \/terms\/ 301/.test(redirects)) fail("_redirects: 缺少 /privacy → /terms/ 的 301");
for (const legacy of ["/privacy", "/privacy.html", "/terms.html"]) {
  const rule = new RegExp(`^${legacy.replace(/\./g, "\\.")} \\S+ 301$`, "m");
  if (!rule.test(redirects)) fail(`_redirects: 缺少历史地址 ${legacy} 的 301 规则`);
}
// 旧账号 / 下单 / 商品页已并入 /account/ 与 /service/，禁止再出现旧深色占位页
for (const [from, to] of [["/login", "/account/"], ["/register", "/account/"], ["/dashboard", "/account/"], ["/order", "/service/"], ["/payment", "/service/"], ["/product", "/service/"], ["/products", "/service/"]]) {
  for (const suffix of ["", ".html"]) {
    if (!redirects.includes(`${from}${suffix} ${to} 301`)) fail(`_redirects: 缺少 ${from}${suffix} → ${to} 的 301`);
    if (existsSync(join(root, `${from.slice(1)}${suffix}.html`))) fail(`${from}${suffix}.html: 旧占位页应已删除，只保留 301`);
  }
}
if (/maopaoweic\.top\/(?:terms|privacy)\.html/.test(sitemap)) fail("sitemap.xml: 不应收录会跳转的 .html URL");
for (const path of ["/admin", "/login", "/register", "/dashboard", "/payment", "/order"]) {
  if (!robots.includes(`Disallow: ${path}`)) fail(`robots.txt: 缺少 ${path} 禁止收录规则`);
}
if (!jsonLd || !headersConfig.includes(`sha256-${jsonLdHash}`)) fail("_headers: JSON-LD CSP hash 缺失或已过期");
if (!/\/assets\/\*[\s\S]*?Cache-Control: public, max-age=3600, must-revalidate/.test(headersConfig)) {
  fail("_headers: 静态资源缓存规则缺失");
}
if (!/\/assets\/v2\/data\/\*[\s\S]*?Cache-Control: public, max-age=300, must-revalidate/.test(headersConfig)) {
  fail("_headers: 搜索与日期数据短缓存规则缺失");
}
// _routes.json 里只要还把已下架的目录列进 include，那批 URL 就会被 Functions 抢走，
// _redirects 的 301 永远不会生效（历史 bug：/playground/cloth-test 一直返回 404）。
// 防御性条目（防未来误提交的构建清单/示例）本来就不在仓库里，单独放行。
const DEFENSIVE_ROUTES = new Set([
  "/api/*",
  "/tests/*",
  "/.github/*",
  "/package.json",
  "/package-lock.json",
  "/wrangler.toml",
  "/.baidu-push-state.json"
]);
const routesConfig = JSON.parse(readFileSync(join(root, "_routes.json"), "utf8"));
for (const entry of routesConfig.include || []) {
  if (DEFENSIVE_ROUTES.has(entry)) continue;
  const base = entry.replace(/^\//, "").replace(/\/?\*$/, "");
  if (!existsSync(join(root, base))) {
    fail(`_routes.json: include 里的 ${entry} 在仓库中已不存在，会让静态 301 失效`);
  }
}
pass("首页定位、联系方式与 SEO 基线已检查");

for (const ranking of rankings) {
  const expected = (ranking.tools
    ? ranking.tools.map((slug) => toolMap.get(slug)).filter(Boolean)
    : tools.filter((tool) => tool.category === ranking.category)
  ).slice().sort(compareTools).map((tool) => tool.slug);
  const pagePath = join(root, "rankings", ranking.slug, "index.html");
  const pageSource = readFileSync(pagePath, "utf8");
  const actual = [...pageSource.matchAll(/<a class="rank-row[^"]*" href="[^"]*tools\/([^/]+)\//g)].map((match) => match[1]);
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    fail(`rankings/${ranking.slug}/: 榜单顺序不符合公开的总分与同分规则`);
  }
}

const sitemapUrls = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((match) => ({
  loc: match[1].match(/<loc>([^<]+)/)?.[1] || "",
  lastmod: match[1].match(/<lastmod>([^<]+)/)?.[1] || ""
}));
if (new Set(sitemapUrls.map((url) => url.loc)).size !== sitemapUrls.length) fail("sitemap.xml: 存在重复 URL");
for (const path of ["online/", "cases/", "about/", "service/"]) {
  const entry = sitemapUrls.find((url) => url.loc === `https://maopaoweic.top/${path}`);
  if (entry?.lastmod) fail(`sitemap.xml: ${path} 缺少真实内容日期时不应伪造 lastmod`);
}
pass(`扩展语义、结构化数据与榜单顺序已检查（${rankings.length} 个榜单）`);

const scriptSource = readFileSync(join(root, "script.js"), "utf8");
const styleSource = readFileSync(join(root, "style.css"), "utf8");

if (/\blocalStorage\b/.test(scriptSource)) fail("script.js: 管理员口令不得使用 localStorage");
if (!/sessionStorage/.test(scriptSource)) fail("script.js: 缺少 sessionStorage 管理员口令逻辑");
if (/apiProducts\?\.length\s*\?/.test(scriptSource)) fail("script.js: API 成功返回空商品时不得回退到静态商品");
if (!scriptSource.includes("apiDetail?.notFound")) fail("script.js: 商品详情必须区分 API 404 与网络不可用");
for (const deadMarker of ["renderDemoOrderCard", "renderFeaturedProducts", "data-copy-order-id", "clothLabRoot"]) {
  if (scriptSource.includes(deadMarker)) fail(`script.js: 仍包含已废弃代码 ${deadMarker}`);
}
if (!/#cosmic-bg[\s\S]*?pointer-events:\s*none/.test(styleSource)) fail("style.css: cosmic canvas 缺少 pointer-events:none");
if (!/prefers-reduced-motion/.test(styleSource) || !/prefers-reduced-motion/.test(scriptSource)) fail("动态背景缺少 prefers-reduced-motion 支持");
pass("Canvas 交互隔离与减少动态支持已检查");

const adminFiles = files.filter((file) => normalizePath(file).startsWith("functions/api/admin/") && extname(file) === ".js");
for (const file of adminFiles) {
  const source = readFileSync(file, "utf8");
  if (!source.includes("validateAdminRequest(context)")) {
    fail(`${normalizePath(file)}: 缺少管理员请求校验`);
  }
}

for (const route of ["mark-paid.js", "reserve-card.js", "ship-order.js"]) {
  const file = join(root, "functions", "api", "admin", route);
  const source = readFileSync(file, "utf8");
  if (!/status:\s*410/.test(source) || /\.prepare\s*\(/.test(source)) {
    fail(`${normalizePath(file)}: 旧写接口必须返回 410 且不得访问 D1`);
  }
}

for (const file of [join(root, "functions/api/orders.js"), join(root, "functions/api/manual-checkout.js")]) {
  const source = readFileSync(file, "utf8");
  if (!/status:\s*410/.test(source) || /\.prepare\s*\(/.test(source)) {
    fail(`${normalizePath(file)}: 公开旧下单接口必须返回 410 且不得访问 D1`);
  }
}
pass(`后台鉴权与旧写接口降级已检查（${adminFiles.length} 个后台路由）`);

for (const file of textFiles) {
  const source = readFileSync(file, "utf8");
  const fileLabel = normalizePath(file);
  const secretPatterns = [
    /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
    /\bsk-[A-Za-z0-9_-]{20,}\b/,
    /\bBearer\s+[A-Za-z0-9._-]{20,}\b/i,
    /ADMIN_API_KEY\s*=\s*(?!change-me-in-cloudflare)[^\s`"']{8,}/
  ];

  if (secretPatterns.some((pattern) => pattern.test(source))) {
    fail(`${fileLabel}: 发现疑似明文密钥模式`);
  }
}

for (const forbidden of ["messages.html", "functions/api/messages.js", "changelog.html"]) {
  if (existsSync(join(root, forbidden))) fail(`不应存在 ${forbidden}`);
}

for (const required of ["AGENTS.md", "assets/og-cover.jpg", "_headers", "robots.txt"]) {
  if (!existsSync(join(root, required))) fail(`缺少必要文件 ${required}`);
}

const gitignore = readFileSync(join(root, ".gitignore"), "utf8");
for (const ignoredPath of [".env.*", ".dev.vars", ".wrangler/", "*.log", "*.dump"]) {
  if (!gitignore.split(/\r?\n/).includes(ignoredPath)) {
    fail(`.gitignore: 缺少 ${ignoredPath} 忽略规则`);
  }
}

const allowedPaymentAssets = new Set([".gitkeep", "wechat-qr.jpg", "alipay-qr.jpg"]);
for (const paymentAsset of readdirSync(join(root, "assets", "payment"))) {
  if (!allowedPaymentAssets.has(paymentAsset)) {
    fail(`assets/payment: 发现未允许的文件 ${paymentAsset}`);
  }
}
pass("敏感模式与关键文件检查完成");

// ---- 浅色主题一致性：旧暗色皮肤已弃用，每页必须挂新外壳样式 ----
const themeDarkCss = join(root, "assets", "v2", "css", "theme-dark.css");
if (existsSync(themeDarkCss)) {
  fail("assets/v2/css/theme-dark.css: 旧暗色皮肤应已删除，禁止残留");
}

const shellCss = join(root, "assets", "v2", "css", "shell.css");
if (!existsSync(shellCss)) fail("assets/v2/css/shell.css: 文件缺失");

const tokensSource = readFileSync(join(root, "assets", "v2", "css", "tokens.css"), "utf8");
for (const token of ["--brand: #4C5BF2", "--bg: #F5F6F8", "--surface: #FFFFFF", "--rail-w:", "--hot:"]) {
  if (!tokensSource.includes(token)) fail(`tokens.css: 缺少浅色主题令牌 ${token}`);
}

for (const cssName of ["base.css", "components.css", "pages.css", "shell.css"]) {
  const cssSource = readFileSync(join(root, "assets", "v2", "css", cssName), "utf8");
  const stale = cssSource.match(/background:\s*#(?:15171d|1a1a1a|0e1116|0b1220)\b/gi);
  if (stale) fail(`${cssName}: 仍有 ${stale.length} 处旧暗色底，应改用令牌`);
}

let lightPages = 0;
const legacyPages = [];
for (const file of htmlFiles) {
  const source = readFileSync(file, "utf8");
  const label = normalizePath(file);
  if (!/assets\/v2\/css\/tokens\.css/.test(source)) {
    legacyPages.push(label);
    continue;
  }
  if (/data-theme="dark"/.test(source)) fail(`${label}: 仍带旧暗色 data-theme`);
  if (/theme-dark\.css/.test(source)) fail(`${label}: 仍引入已删除的 theme-dark.css`);
  if (!/assets\/v2\/css\/shell\.css/.test(source)) fail(`${label}: 未引入 shell.css`);
  if (!/<meta name="theme-color" content="#F5F6F8">/.test(source)) fail(`${label}: theme-color 未同步为 #F5F6F8`);
  lightPages += 1;
}
pass(`浅色外壳一致性已检查（${lightPages} 个设计系统页面 · 令牌与 shell.css 同步；${legacyPages.length} 个旧壳页面自带配色）`);

if (!failures.length) {
  console.log("Production audit passed.");
  checked.forEach((message) => console.log(`  PASS ${message}`));
  warnings.forEach((message) => console.warn(`  WARN ${message}`));
  process.exit(0);
}

console.error(`Production audit failed with ${failures.length} issue(s):`);
failures.forEach((message) => console.error(`  FAIL ${message}`));
warnings.forEach((message) => console.warn(`  WARN ${message}`));
process.exit(1);
