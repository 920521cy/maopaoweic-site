// 页面外壳：head / header / drawer / footer —— 所有页面共用
import { SITE, esc } from "./config.mjs";

const NAV = [
  { key: "home", label: "首页", href: "" },
  { key: "workspace", label: "工作台", href: "workspace/" },
  { key: "tools", label: "工具库", href: "tools/" },
  { key: "online", label: "在线工具", href: "online/" },
  { key: "articles", label: "教程", href: "articles/" },
  { key: "rankings", label: "排行榜", href: "rankings/" },
  { key: "topics", label: "专题", href: "topics/" },
  { key: "cases", label: "案例", href: "cases/" },
  { key: "about", label: "关于", href: "about/" }
];

export const navHtml = (base, active, cls) =>
  NAV.map(
    (item) =>
      `<a href="${base}${item.href}"${item.key === active ? ' class="is-active" aria-current="page"' : ""}>${item.label}${
        cls ? ' <span class="arrow">›</span>' : ""
      }</a>`
  ).join("\n      ");

const header = (base, active) => `<header class="site-header">
  <div class="header-inner">
    <a class="brand" href="${base}" aria-label="冒泡维C 首页">
      <span class="brand__mark" aria-hidden="true">VC</span>
      <span>冒泡维C
        <span class="brand__sub">AI 工具导航与实践平台</span>
      </span>
    </a>

    <nav class="nav" aria-label="主导航">
      ${navHtml(base, active)}
    </nav>

    <div class="header-tools">
      <form class="header-search" action="${base}search/" method="get" role="search">
        <svg class="header-search__icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <circle cx="9" cy="9" r="6" stroke="currentColor" stroke-width="1.6"/>
          <path d="M13.5 13.5 17 17" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
        </svg>
        <input class="header-search__input" type="search" name="q" placeholder="搜索工具 / 教程" aria-label="站内搜索">
      </form>
      <button class="icon-btn menu-btn" type="button" aria-label="打开菜单" aria-expanded="false" data-drawer-open>
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
        </svg>
      </button>
    </div>
  </div>
</header>`;

const drawer = (base, active, cats) => `<div class="drawer-backdrop" data-drawer-backdrop></div>
<aside class="drawer" data-drawer aria-hidden="true" aria-label="移动端菜单" role="dialog" aria-modal="true" inert>
  <div class="drawer__head">
    <span class="drawer__title">菜单</span>
    <button class="icon-btn drawer__close" type="button" aria-label="关闭菜单" data-drawer-close>
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
      </svg>
    </button>
  </div>
  <form class="drawer__search" action="${base}search/" method="get" role="search">
    <input type="search" name="q" placeholder="搜索工具 / 教程" aria-label="站内搜索">
  </form>
  <nav class="drawer__nav">
      ${navHtml(base, active, true)}
  </nav>
  <div class="drawer__cats">
    ${cats
      .map((cat) => `<a href="${base}categories/${cat.slug}/">${esc(cat.name)}</a>`)
      .join("")}
  </div>
  <div class="drawer__foot">服务咨询：微信 ${SITE.wechat}</div>
</aside>`;

const footer = (base, cats) => `<footer class="site-footer">
  <div class="wrap-wide">
    <div class="footer-grid">
      <div class="footer-brand">
        <a class="brand" href="${base}">
          <span class="brand__mark" aria-hidden="true">VC</span>
          <span>冒泡维C</span>
        </a>
        <p class="footer-desc">AI 工具导航与实践平台。收录国内外主流 AI 工具，每个都写清定位、上手步骤、免费额度与替代方案。</p>
        <p class="footer-desc footer-desc--last">工具信息标注核验日期，价格与额度以官网为准。</p>
      </div>

      <div class="footer-col">
        <h4>找工具</h4>
        <a href="${base}tools/">全部工具</a>
        <a href="${base}tags/">按标签找</a>
        ${cats
          .slice(0, 4)
          .map((c) => `<a href="${base}categories/${c.slug}/">${esc(c.name)}</a>`)
          .join("\n        ")}
      </div>

      <div class="footer-col">
        <h4>学 AI</h4>
        <a href="${base}articles/">上手教程</a>
        <a href="${base}rankings/">排行榜</a>
        <a href="${base}topics/">AI 专题</a>
        <a href="${base}cases/">实操案例</a>
        <a href="${base}online/">在线工具</a>
      </div>

      <div class="footer-col">
        <h4>关于</h4>
        <a href="${base}about/">关于本站</a>
        <a href="${base}submit/">提交收录</a>
        <a href="${base}account/">账号与积分</a>
        <a href="${base}terms/">使用条款</a>
        <a href="${base}rankings/method/">评分方法</a>
        <a href="${base}about/#sources">内容来源</a>
        <a href="${base}about/#disclaimer">免责声明</a>
        <a href="${base}about/#contact">联系我</a>
      </div>
    </div>

    <div class="footer-bottom">
      <span>© <span data-year>2026</span> maopaoweic.top　·　冒泡维C · AI 工具导航与实践平台</span>
      <span>本站为个人整理，非任何 AI 产品官方站点　·　<a href="${base}service/">服务说明</a>　·　<a href="${base}about/#privacy">隐私说明</a></span>
    </div>
  </div>
</footer>`;

/**
 * 生成整页 HTML
 */
export function renderPage({
  base = "",
  path = "index.html",
  title,
  description,
  active = "",
  body = "",
  jsonLd = null,
  ogType = "website",
  noindex = false,
  cats = [],
  bodyClass = "",
  script = "",
  scripts = [],
  extraCss = [],
  shell = "site"
}) {
  // 工作台外壳：暗色 + 独立侧栏，不套站点导航与页脚
  const isApp = shell === "app";
  const url = path === "index.html" ? "" : path.replace(/index\.html$/, "");
  const canonicalUrl = `${SITE.domain}/${url}`;
  const fullTitle = title.includes("冒泡维C") ? title : `${title} · 冒泡维C`;

  // 按栏目分配分享封面，分享到微信/群聊/X 时不再是全站同一张图
  const OG_BY_SECTION = {
    tools: "tools",
    categories: "tools",
    tags: "tools",
    articles: "guide",
    rankings: "rankings",
    online: "online",
    cases: "cases"
  };
  const section = path.split("/")[0];
  const ogKey = OG_BY_SECTION[section] || "home";
  const ogImage = `${SITE.domain}/assets/og/${ogKey}.jpg`;
  const ogAlt = section === "home" ? "冒泡维C · AI 工具导航与实践平台" : fullTitle;

  return `<!DOCTYPE html>
<html lang="zh-CN" data-theme="dark">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#15171d">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex,follow">' : '<meta name="robots" content="index,follow">'}
${path === "index.html" ? '<meta name="baidu-site-verification" content="codeva-jTptPpK87U" />\n<meta name="msvalidate.01" content="FDF1789219B54B91C2D3BD694DBBF989" />' : ""}
<link rel="canonical" href="${canonicalUrl}">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="冒泡维C">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonicalUrl}">
<meta property="og:image" content="${ogImage}">
<meta property="og:image:secure_url" content="${ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(ogAlt)}">
<meta property="og:locale" content="zh_CN">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(fullTitle)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${ogImage}">
<meta name="twitter:image:alt" content="${esc(ogAlt)}">
<link rel="alternate" type="application/rss+xml" title="冒泡维C · 最新教程" href="${SITE.domain}/feed.xml">
<link rel="icon" href="${base}favicon-32x32.png" type="image/png">
<link rel="apple-touch-icon" href="${base}apple-touch-icon.png">
<link rel="stylesheet" href="${base}assets/v2/css/tokens.css">
<link rel="stylesheet" href="${base}assets/v2/css/base.css">
<link rel="stylesheet" href="${base}assets/v2/css/components.css">
<link rel="stylesheet" href="${base}assets/v2/css/pages.css">
<link rel="stylesheet" href="${base}assets/v2/css/theme-dark.css">
${extraCss.map((item) => `<link rel="stylesheet" href="${base}${item}">`).join("\n")}${extraCss.length ? "\n" : ""}${isApp ? `<link rel="stylesheet" href="${base}assets/v2/css/app.css">\n` : ""}${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` : ""}
</head>
<body id="top"${isApp ? ' class="app-body"' : bodyClass ? ` class="${bodyClass}"` : ""}>

<a class="skip-link" href="#main">跳到主要内容</a>

${isApp ? body : `${header(base, active)}

<main id="main">
${body}
</main>

${footer(base, cats)}

${drawer(base, active, cats)}`}

${isApp ? "" : `<script src="${base}assets/v2/js/site.js" defer></script>`}${[script, ...scripts].filter(Boolean).map((item) => `\n<script src="${base}${item}" defer></script>`).join("")}
</body>
</html>
`;
}
