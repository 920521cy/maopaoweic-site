// 页面外壳：左侧导航 / 顶栏 / 抽屉 / 页脚 —— 所有页面共用
import { SITE, esc } from "./config.mjs";

const NAV = [
  { key: "home", label: "首页", href: "" },
  { key: "workspace", label: "工作台", href: "workspace/" },
  { key: "tools", label: "工具库", href: "tools/" },
  { key: "categories", label: "分类", href: "categories/" },
  { key: "articles", label: "教程", href: "articles/" },
  { key: "rankings", label: "排行榜", href: "rankings/" },
  { key: "online", label: "在线工具", href: "online/" },
  { key: "cases", label: "案例", href: "cases/" },
  { key: "topics", label: "专题", href: "topics/" }
];

// 线性图标，统一 18×18、1.6 描边；不引外部图标库
const ICONS = {
  home: '<path d="M3 9.5 10 3l7 6.5V17a1 1 0 0 1-1 1h-4v-5H8v5H4a1 1 0 0 1-1-1z"/>',
  workspace: '<rect x="3" y="3.5" width="6" height="6" rx="1.4"/><rect x="11" y="3.5" width="6" height="6" rx="1.4"/><rect x="3" y="11.5" width="6" height="5" rx="1.4"/><rect x="11" y="11.5" width="6" height="5" rx="1.4"/>',
  tools: '<path d="M3 7.5 10 4l7 3.5v5L10 16l-7-3.5z"/><path d="M3 7.5 10 11l7-3.5M10 11v5"/>',
  categories: '<path d="M3.5 5.5h13M3.5 10h13M3.5 14.5h8"/>',
  articles: '<path d="M4 3.5h8l4 4v13H4z"/><path d="M12 3.5v4h4"/><path d="M7 12h6M7 15.5h4"/>',
  rankings: '<path d="M4 17V9M10 17V4M16 17v-5"/><path d="M3 17h14"/>',
  online: '<path d="M11 3 5 11h4l-1 6 7-8h-4z"/>',
  cases: '<rect x="3" y="4" width="14" height="12" rx="2"/><path d="M3 9h14M7 4v5"/>',
  topics: '<path d="M4 4h6l7 7-6 6-7-7z"/><circle cx="8.5" cy="8.5" r="1.2"/>',
  account: '<circle cx="10" cy="7" r="3"/><path d="M3.5 17c1.2-3 3.6-4.5 6.5-4.5s5.3 1.5 6.5 4.5"/>'
};

const ico = (key) =>
  `<svg class="rail__ico" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[key] || ICONS.home}</svg>`;

export const navHtml = (base, active, cls) =>
  NAV.map(
    (item) =>
      `<a href="${base}${item.href}"${item.key === active ? ' class="is-active" aria-current="page"' : ""}>${item.label}${
        cls ? ' <span class="arrow">›</span>' : ""
      }</a>`
  ).join("\n      ");

const rail = (base, active) => `<aside class="rail">
  <a class="rail__brand" href="${base}" aria-label="冒泡维C 首页">
    <span class="rail__mark" aria-hidden="true">VC</span>
    <span class="rail__name">冒泡维C<span class="rail__sub">AI 工具导航与实践</span></span>
  </a>

  <nav class="rail__nav" aria-label="主导航">
    ${NAV.map(
      (item) =>
        `<a href="${base}${item.href}"${item.key === active ? ' class="is-active" aria-current="page"' : ""}>${ico(item.key)}<span>${item.label}</span></a>`
    ).join("\n    ")}
    <a href="${base}about/"${active === "about" ? ' class="is-active" aria-current="page"' : ""}>${ico("home")}<span>关于本站</span></a>
  </nav>

  <div class="rail__foot">
    <a class="rail__acct" href="${base}account/">
      <span class="rail__acct-ico" aria-hidden="true">${ico("account")}</span>
      <span>
        <span class="rail__acct-t">登录 / 注册</span>
        <span class="rail__acct-d">积分与流水都在账户里</span>
      </span>
    </a>
    <div class="rail__fine">
      <a href="${base}submit/">提交收录</a>
      <a href="${base}terms/">使用条款</a>
      <a href="${base}about/#contact">微信 ${esc(SITE.wechat)}</a>
    </div>
  </div>
</aside>`;

const topbar = (base) => `<div class="topbar">
  <button class="icon-btn topbar__menu" type="button" aria-label="打开菜单" aria-expanded="false" data-drawer-open>
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
    </svg>
  </button>

  <form class="topbar__search" action="${base}search/" method="get" role="search">
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="9" cy="9" r="6" stroke="currentColor" stroke-width="1.6"/>
      <path d="M13.5 13.5 17 17" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
    </svg>
    <input type="search" name="q" placeholder="搜索工具、教程或问题" aria-label="站内搜索">
  </form>

  <div class="topbar__act">
    <a class="pill" href="${base}articles/">教程</a>
    <a class="pill pill--dark" href="${base}tools/">浏览工具库</a>
  </div>
</div>`;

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
      <a href="${base}account/">账号与积分 <span class="arrow">›</span></a>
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
      <span>© <span data-year>2027</span> maopaoweic.top　·　冒泡维C · AI 工具导航与实践平台</span>
      <span>本站为个人整理，非任何 AI 产品官方站点　·　<a href="${base}service/">服务说明</a>　·　<a href="${base}terms/">使用条款</a></span>
    </div>
  </div>
</footer>`;

/**
 * 生成整页 HTML
 */
/**
 * 二级页通用结构化数据：WebPage + 面包屑。
 * 只输出页面上真实存在的信息（标题、描述、层级），不编造评分与价格。
 * @param {{path: string, name: string, description: string, crumbs?: Array<[string, string]>}} o
 */
export function pageJsonLd({ path, name, description, crumbs = [] }) {
  const rel = path === "index.html" ? "" : path.replace(/index\.html$/, "");
  const url = `${SITE.domain}/${rel}`;
  const graph = [
    {
      "@type": "WebPage",
      "@id": `${url}#webpage`,
      url,
      name,
      description,
      inLanguage: "zh-CN",
      isPartOf: { "@id": `${SITE.domain}/#website` }
    }
  ];
  if (crumbs.length) {
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map(([label, href], i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: label,
        item: `${SITE.domain}${href}`
      }))
    });
  }
  return { "@context": "https://schema.org", "@graph": graph };
}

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
  preload = [],
  shell = "site"
}) {
  // 工作台外壳：独立侧栏，不套站点导航与页脚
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
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#F5F6F8">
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
${preload.map((u) => `<link rel="preload" as="image" href="${base}${u}" fetchpriority="high">`).join("\n")}${preload.length ? "\n" : ""}<link rel="stylesheet" href="${base}assets/v2/css/tokens.css">
<link rel="stylesheet" href="${base}assets/v2/css/base.css">
<link rel="stylesheet" href="${base}assets/v2/css/components.css">
<link rel="stylesheet" href="${base}assets/v2/css/pages.css">
<link rel="stylesheet" href="${base}assets/v2/css/shell.css">
${extraCss.map((item) => `<link rel="stylesheet" href="${base}${item}">`).join("\n")}${extraCss.length ? "\n" : ""}${isApp ? `<link rel="stylesheet" href="${base}assets/v2/css/app.css">\n` : ""}${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>` : ""}
</head>
<body id="top"${isApp ? ' class="app-body"' : bodyClass ? ` class="${bodyClass}"` : ""}>

<a class="skip-link" href="#main">跳到主要内容</a>

${isApp ? body : `<div class="shell">
${rail(base, active)}
<div class="shell__main">
${topbar(base)}

<main id="main">
${body}
</main>

${footer(base, cats)}
</div>
</div>

${drawer(base, active, cats)}`}

${isApp ? "" : `<script src="${base}assets/v2/js/site.js" defer></script>`}${[script, ...scripts].filter(Boolean).map((item) => `\n<script src="${base}${item}" defer></script>`).join("")}
</body>
</html>
`;
}
