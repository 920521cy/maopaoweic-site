import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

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

const termsPage = readFileSync(join(root, "terms.html"), "utf8");
const privacyPage = readFileSync(join(root, "privacy.html"), "utf8");
const sitemap = readFileSync(join(root, "sitemap.xml"), "utf8");
const robots = readFileSync(join(root, "robots.txt"), "utf8");
const headersConfig = readFileSync(join(root, "_headers"), "utf8");
const jsonLd = homepage.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] || "";
const jsonLdHash = createHash("sha256").update(jsonLd).digest("base64");

if (!termsPage.includes('href="https://maopaoweic.top/terms"')) fail("terms.html: canonical 应使用无扩展名 URL");
if (!privacyPage.includes('href="https://maopaoweic.top/privacy"')) fail("privacy.html: canonical 应使用无扩展名 URL");
if (/maopaoweic\.top\/(?:terms|privacy)\.html/.test(sitemap)) fail("sitemap.xml: 不应收录会 308 的 .html URL");
for (const path of ["admin", "login", "register", "dashboard", "payment", "order"]) {
  const extensionlessRule = new RegExp(`^/${path}\\r?$`, "m");
  const htmlRule = new RegExp(`^/${path}\\.html\\r?$`, "m");
  if (!extensionlessRule.test(headersConfig) || !htmlRule.test(headersConfig)) {
    fail(`_headers: 缺少 ${path} 的无扩展名或 .html 兼容规则`);
  }
}
for (const path of ["/admin", "/login", "/register", "/dashboard", "/payment", "/order"]) {
  if (!robots.includes(`Disallow: ${path}`)) fail(`robots.txt: 缺少 ${path} 禁止收录规则`);
}
if (!jsonLd || !headersConfig.includes(`sha256-${jsonLdHash}`)) fail("_headers: JSON-LD CSP hash 缺失或已过期");
pass("首页定位、联系方式与 SEO 基线已检查");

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
