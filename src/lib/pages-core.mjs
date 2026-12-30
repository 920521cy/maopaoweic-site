// 核心页面：首页 / 工具库 / 工具详情 / 分类 / 搜索 / 关于 / 404 / 服务
import { renderPage } from "./layout.mjs";
import { mascotSvg, mascotSmall } from "./mascot.mjs";
import { SITE, esc, cnDate, totalScore, compareTools, scoreBar, WEIGHTS, WEIGHT_LABEL } from "./config.mjs";
import {
  toolCard,
  catCard,
  articleRow,
  rankRow,
  rankBoard,
  sectionHead,
  crumbs,
  pager,
  faqList,
  empty,
  summaryCard,
  regionBadge,
  priceTag,
  platformText
} from "./ui.mjs";

/* 免费额度是否够用：只基于本站已记录的 freeQuota / price / pricing 做判断，不新增数据 */
const quotaVerdict = (tool) => {
  const q = tool.freeQuota || "";
  const limits = [];
  if (/水印/.test(q)) limits.push("导出带水印");
  if (/时长|秒|分钟/.test(q)) limits.push("单次时长有限");
  if (/次数|条数|张数|次\/|额度有限|限额/.test(q)) limits.push("按次数给额度");
  if (/字/.test(q)) limits.push("按字数计");
  if (/并发|同时/.test(q)) limits.push("并发受限");
  if (/分辨率|清晰度|1080|720/.test(q)) limits.push("分辨率受限");
  if (/不可商用|非商用|仅个人/.test(q)) limits.push("免费档不可商用");

  const head = `本站记录：${q}。`;
  const detail = limits.length ? `换句话说，免费档主要卡在${limits.join("、")}这几处。` : "";

  let judge = "";
  if (tool.pricing === "free") {
    judge = `它是免费产品，不存在额度到期的问题，代价通常落在功能深度或导出限制上（收费说明：${tool.price}）。`;
  } else if (tool.pricing === "paid") {
    judge = `它没有能长期用的免费档，试用结束就要付费（${tool.price}），先按一个月的真实用量算成本再决定。`;
  } else {
    judge = `每周用一两次、任务也不赶时间：免费档够。每天都要用，或者成品要交给客户和领导：不够，${tool.price}。`;
  }

  return `${head}${detail}${judge}建议先别急着付费——用免费档把真实任务完整做完 3 次，再判断卡你的是额度还是能力。`;
};

// 404 页会被 Cloudflare 在**任意**未匹配路径上返回，此时若用相对前缀，
// 嵌套路径（如 /tools/xyz/）下样式和导航会全部二次 404。所以 404 强制用根前缀。
const page = (ctx, relPath, opts) =>
  renderPage({ ...opts, path: relPath, base: opts.base ?? ctx.baseOf(relPath), cats: ctx.cats });

/* ------------------------------------------------------------------ 首页 */
export const home = (ctx) => {
  const pick = ["doubao", "deepseek", "kimi", "metaso", "jimeng", "kling", "coze", "feishu-ai"]
    .map((s) => ctx.toolMap[s])
    .filter(Boolean);
  const chatRank = ctx.tools
    .filter((t) => t.category === "chat")
    .sort(compareTools);
  const latest = [...ctx.articles].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 5);
  const online = ctx.onlineTools.slice(0, 3);

  const body = `
<section class="hero" id="home">
  <div class="wrap-wide hero__inner">
    <div class="hero__copy">
    <p class="eyebrow">AI 工具导航 · 2026</p>
    <h1>国内外 <span class="nowrap">AI 工具</span>，<em>讲清楚怎么用</em><br>普通人也能上手</h1>
    <p class="hero__sub">
      收录 ${ctx.tools.length} 个主流 AI 工具，每个都写清定位、上手步骤、免费额度和真实适用场景。
      不堆链接，只回答四个问题：它是什么、适合谁、第一步怎么走、免费额度够不够。
    </p>

    <form class="searchbox searchbox--hero" action="search/" method="get" role="search">
      <div class="searchbox__field">
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <circle cx="9" cy="9" r="6" stroke="currentColor" stroke-width="1.7"/>
          <path d="M13.5 13.5 17 17" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
        </svg>
        <input class="searchbox__input" type="search" name="q" placeholder="搜索工具、教程或问题" aria-label="站内搜索">
        <button class="searchbox__btn" type="submit">搜索</button>
      </div>
    </form>

    <div class="hero__stats">
      <div class="stat"><b>${ctx.tools.length}</b><span>收录工具</span></div>
      <div class="stat"><b>${ctx.cats.length}</b><span>工具分类</span></div>
      <div class="stat"><b>${ctx.articles.length}</b><span>上手教程</span></div>
      <div class="stat"><b data-fresh-count>${ctx.freshCount}</b><span>近 7 天发布</span></div>
    </div>

    <div class="hero__actions">
      <a class="btn btn--brand" href="tools/">浏览工具库</a>
      <a class="btn btn--on-dark" href="rankings/">查看排行榜</a>
    </div>
    <p class="hero__meta">所有价格与免费额度均标注核验日期，以官网为准。</p>
    </div>
    <div class="hero__art">
      ${mascotSvg()}
      <p class="hero__art-tip">VC 泡 · 本站吉祥物</p>
    </div>
  </div>
</section>

<section class="section section--tight">
  <div class="wrap-wide">
    ${sectionHead("按用途找工具", "八个分类覆盖日常最常用的场景，不知道从哪开始就按你的任务挑。", "tools/", "全部工具")}
    <div class="cat-grid">
      ${ctx.cats.map((c) => catCard(c, "", ctx.byCat[c.slug].length)).join("\n      ")}
    </div>
  </div>
</section>

<section class="section section--soft">
  <div class="wrap-wide">
    ${sectionHead("在线小工具", "不用登录、不用安装，打开就能用，全部在本地计算。", "online/", "全部在线工具")}
    <div class="card-grid card-grid--tight">
      ${online
        .map(
          (t) => `<a class="card-line" href="online/${t.slug}/">
        <span class="card-line__icon" aria-hidden="true">${t.icon}</span>
        <span class="card-line__body">
          <span class="card-line__t">${esc(t.name)}</span>
          <span class="card-line__d">${esc(t.tagline)}</span>
        </span>
        <span class="card-line__arrow" aria-hidden="true">→</span>
      </a>`
        )
        .join("\n      ")}
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap-wide">
    ${sectionHead("推荐 AI 工具", "每个都写了适合谁、免费额度、上手第一步和替代方案。", "tools/", `查看全部 ${ctx.tools.length} 个`)}
    <div class="card-grid card-grid--tools">
      ${pick.map((t, i) => toolCard(t, "", ctx.catMap[t.category].name, i)).join("\n      ")}
    </div>
  </div>
</section>

<section class="section section--soft">
  <div class="wrap-wide">
    ${sectionHead("AI 工具排行榜", "评分口径公开：能力 30% · 中文 25% · 免费额度 20% · 上手 15% · 生态 10%。", "rankings/", "全部榜单")}
    ${rankBoard(
      "对话助手排行榜 · 前 5",
      `评分口径：能力 30% · 中文 25% · 免费 20% · 上手 15% · 生态 10%　｜　复核：${ctx.rankings[0].verifiedAt}`,
      chatRank
        .slice(0, 5)
        .map((t, i) => rankRow(t, "", i + 1, t.tagline))
        .join("\n")
    )}
  </div>
</section>

<section class="section">
  <div class="wrap-wide">
    ${sectionHead("最新教程", "从提示词到具体工具，一篇讲透一件事。", "articles/", "全部教程")}
    <div class="article-list">
      ${latest.map((a) => articleRow(a, "")).join("\n      ")}
    </div>
  </div>
</section>

<section class="section section--soft" id="guide">
  <div class="wrap-wide">
    ${sectionHead("新手入门", "三步走完：先知道怎么提问，再挑对工具，最后别为不需要的功能付费。", "articles/", "更多教程")}
    <div class="card-grid card-grid--tight">
      ${summaryCard(
        "articles/prompt-basics/",
        "第 1 步",
        "提示词怎么写才有用",
        "记住「角色 + 任务 + 约束 + 格式」四段式，80% 的日常需求一次就能说清。",
        "3 分钟读完"
      )}
      ${summaryCard(
        "articles/ai-tool-choose/",
        "第 2 步",
        "怎么判断一个 AI 工具值不值得用",
        "看四件事：能不能解决你的具体问题、中文是否可用、免费额度够不够、数据往哪儿走。",
        "4 分钟读完"
      )}
      ${summaryCard(
        "articles/free-ai-tools/",
        "第 3 步",
        "不花钱能用哪些 AI 工具",
        "把免费额度用在刀刃上：日常问答、读文件、出图、配音各有不花钱的选择。",
        "5 分钟读完"
      )}
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap-wide">
    ${sectionHead("实操案例", "用典型任务拆清 AI 工作流：原始流程、接入方式、操作步骤和预期产出。", "cases/", "全部案例")}
    <div class="card-grid">
      ${ctx.cases
        .slice(0, 3)
        .map((c) => summaryCard(`cases/${c.slug}/`, c.scene, c.title, c.summary, c.timeSaved))
        .join("\n      ")}
    </div>
  </div>
</section>

<section class="section section--soft" id="services">
  <div class="wrap-wide">
    <div class="intro-band">
      <div class="intro-band__text">
        <p class="eyebrow">关于本站</p>
        <h2>一个普通人整理的 AI 工具说明书</h2>
        <p>
          冒泡维C 不做工具聚合器，只做「能不能用、怎么开始、花不花钱」这三件事。
          所有工具信息标注核验日期，价格与额度以官网为准；看不准的地方直接写「以官网为准」，不编数字。
        </p>
        <div class="btn-row">
          <a class="btn btn--primary" href="about/">关于本站</a>
          <a class="btn btn--ghost" href="rankings/method/">评分方法</a>
        </div>
      </div>
      <div class="intro-band__side">
        <div class="service-card">
          <p class="service-card__t">需要人工帮忙？</p>
          <p class="service-card__d">工具选型、上手陪跑、定制小工具，可以直接找我。</p>
          <p class="service-card__k" id="contact">微信：<b>${SITE.wechat}</b>
            <button class="btn btn--sm btn--ghost" type="button" data-copy-wechat data-copy="${SITE.wechat}">复制</button>
          </p>
          <div class="btn-row" id="order">
            <a class="btn btn--sm btn--ghost" href="service/">服务说明</a>
            <a class="btn btn--sm btn--ghost" href="${SITE.payUrl}" target="_blank" rel="noopener noreferrer">自助下单</a>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE.domain}/#website`,
        url: `${SITE.domain}/`,
        name: "冒泡维C · AI 工具导航与实践平台",
        description: SITE.desc,
        inLanguage: "zh-CN",
        potentialAction: {
          "@type": "SearchAction",
          target: `${SITE.domain}/search/?q={search_term_string}`,
          "query-input": "required name=search_term_string"
        }
      },
      {
        "@type": "Organization",
        "@id": `${SITE.domain}/#org`,
        name: "冒泡维C",
        url: `${SITE.domain}/`,
        logo: `${SITE.domain}/favicon-192x192.png`,
        contactPoint: [{ "@type": "ContactPoint", contactType: "customer service", identifier: SITE.wechat }]
      }
    ]
  };

  return page(ctx, "index.html", {
    title: "冒泡维C · AI 工具导航与实践平台",
    description: SITE.desc,
    active: "home",
    body,
    jsonLd
  });
};

/* --------------------------------------------------------------- 工具库 */
const filterBar = (ctx, current = {}) => {
  const hrefOf = (overrides = {}) => {
    const state = { q: "", region: "", free: "", ...current, ...overrides };
    const params = new URLSearchParams();
    for (const key of ["q", "region", "free"]) {
      if (state[key]) params.set(key, state[key]);
    }
    const query = params.toString();
    return query ? `?${query}` : "./";
  };
  return `<form class="filterbar" action="../tools/" method="get" data-tool-filter>
  <div class="filterbar__row">
    <label class="filterbar__search">
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <circle cx="9" cy="9" r="6" stroke="currentColor" stroke-width="1.6"/>
        <path d="M13.5 13.5 17 17" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
      </svg>
      <input type="search" name="q" value="${esc(current.q || "")}" placeholder="搜索工具名、用途或关键词" aria-label="搜索工具">
    </label>
    <div class="filterbar__chips">
      <a class="chip${!current.cat ? " is-active" : ""}" href="./">全部</a>
      ${ctx.cats
        .map((c) => `<a class="chip${current.cat === c.slug ? " is-active" : ""}" href="${ctx.baseOf("tools/index.html")}categories/${c.slug}/">${esc(c.name)}</a>`)
        .join("\n        ")}
    </div>
  </div>
  <div class="filterbar__row filterbar__row--sub">
    <div class="filterbar__chips">
      <a class="chip chip--solid${current.region === "cn" ? " is-active" : ""}" data-filter-param="region" data-filter-value="cn" href="${esc(hrefOf({ region: current.region === "cn" ? "" : "cn" }))}">国内</a>
      <a class="chip chip--solid${current.region === "global" ? " is-active" : ""}" data-filter-param="region" data-filter-value="global" href="${esc(hrefOf({ region: current.region === "global" ? "" : "global" }))}">国外</a>
      <a class="chip chip--solid${current.free === "1" ? " is-active" : ""}" data-filter-param="free" data-filter-value="1" href="${esc(hrefOf({ free: current.free === "1" ? "" : "1" }))}">免费 / 免费+付费</a>
    </div>
    <span class="filterbar__hint" data-filter-count>共 ${ctx.tools.length} 个工具 · 信息标注核验日期</span>
  </div>
</form>`;
};

export const toolsIndex = (ctx) => {
  const body = `
<div class="page-head">
  <div class="wrap-wide">
    ${crumbs([{ label: "首页", href: "../" }, { label: "AI 工具库" }])}
    <h1>AI 工具库</h1>
    <p class="page-head__sub">
      ${ctx.tools.length} 个工具，按用途分成 8 类。每个工具都写清定位、适合人群、免费额度、上手步骤和替代方案。
      价格与额度以官网为准，核验日期标在详情页。
    </p>
  </div>
</div>

<section class="section section--tight">
  <div class="wrap-wide">
    ${filterBar(ctx)}
    <div class="card-grid card-grid--tools" data-tool-grid>
      ${ctx.tools.map((t, i) => toolCard(t, "../", ctx.catMap[t.category].name, i)).join("\n      ")}
    </div>
    <div class="empty" data-filter-empty hidden>
      <div class="empty__t">没有匹配的工具</div>
      <div class="empty__d">换个关键词，或者用 AI 工具选择器按需求挑。</div>
      <a class="btn btn--primary" href="../online/tool-finder/">打开 AI 工具选择器</a>
    </div>
  </div>
</section>`;

  return page(ctx, "tools/index.html", {
    title: `AI 工具库：${ctx.tools.length} 个主流工具按用途分类`,
    description: `按对话写作、AI 搜索、图像、视频、音频、办公、编程、Agent 自动化 8 类整理的 ${ctx.tools.length} 个 AI 工具，每个工具都标注国内外、免费额度、上手难度与替代方案。`,
    active: "tools",
    body,
    script: "assets/v2/js/filter.js",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "AI 工具库",
      url: `${SITE.domain}/tools/`,
      description: `${ctx.tools.length} 个主流 AI 工具，按 8 类用途整理。`,
      mainEntity: {
        "@type": "ItemList",
        itemListElement: ctx.tools.map((t, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: t.name,
          url: `${SITE.domain}/tools/${t.slug}/`
        }))
      }
    }
  });
};

/* ----------------------------------------------------------- 工具详情页 */
export const toolDetail = (ctx, tool) => {
  const cat = ctx.catMap[tool.category];
  const score = totalScore(tool.score);
  const alts = (tool.alternatives || []).map((s) => ctx.toolMap[s]).filter(Boolean);
  const related = ctx.articles.filter((a) => (a.relatedTools || []).includes(tool.slug)).slice(0, 4);
  const sameCat = ctx.byCat[tool.category].filter((t) => t.slug !== tool.slug).slice(0, 3);
  // 同类工具座次：按综合评分排序，给工具页与榜单页之间建立交叉链接
  const ranked = [...ctx.byCat[tool.category]].sort(compareTools);
  const pos = ranked.findIndex((t) => t.slug === tool.slug) + 1;
  const board = ranked.slice(0, 5);

  const body = `
<div class="page-head">
  <div class="wrap-wide">
    ${crumbs([
      { label: "首页", href: "../../" },
      { label: "AI 工具库", href: "../../tools/" },
      { label: cat.name, href: `../../categories/${cat.slug}/` },
      { label: tool.name }
    ])}
    <div class="detail-head">
      <span class="tile tile--1 detail-head__tile" aria-hidden="true">${esc(tool.name.slice(0, 1))}</span>
      <div class="detail-head__main">
        <h1>${esc(tool.name)} <span class="detail-head__en">${esc(tool.en)}</span></h1>
        <p class="detail-head__tag">${esc(tool.tagline)}</p>
        <div class="detail-head__badges">
          ${regionBadge(tool.region)}
          ${priceTag(tool.pricing)}
          <span class="badge badge--brand">${esc(cat.name)}</span>
          <span class="badge">综合 ${score.toFixed(1)} / 5</span>
        </div>
        <div class="detail-head__tags">
          ${(tool.tags || [])
            .map((slug) => ctx.tagMap[slug])
            .filter(Boolean)
            .filter((tg) => tg.slug !== "free")
            .map((tg) => `<a class="chip chip--sm" href="../../tags/${tg.slug}/">${esc(tg.name)}</a>`)
            .join("")}
        </div>
      </div>
      <div class="detail-head__cta">
        <a class="btn btn--brand" href="${tool.url}" target="_blank" rel="noopener noreferrer">访问官网</a>
        <span class="meta">${esc(tool.vendor)} · 核验 ${tool.verifiedAt}</span>
      </div>
    </div>
  </div>
</div>

<section class="section section--tight">
  <div class="wrap-wide detail-grid">
    <div class="detail-main">
      <h2>这是什么工具</h2>
      <p class="prose-p">${esc(tool.intro)}</p>

      <h2>适合谁用</h2>
      <ul class="tick-list">
        ${tool.fitFor.map((x) => `<li>${esc(x)}</li>`).join("\n        ")}
      </ul>

      <h2>功能特点</h2>
      <ul class="tick-list">
        ${tool.features.map((x) => `<li>${esc(x)}</li>`).join("\n        ")}
      </ul>

      <h2>怎么开始用</h2>
      <ol class="steps">
        ${tool.steps.map((s, i) => `<li><strong>第 ${i + 1} 步</strong><p>${esc(s)}</p></li>`).join("\n        ")}
      </ol>

      <h2>优点与不足</h2>
      <div class="pros-cons">
        <div class="pros-cons__col pros-cons__col--pro">
          <h3>值得用</h3>
          <ul>${tool.pros.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
        </div>
        <div class="pros-cons__col pros-cons__col--con">
          <h3>要注意</h3>
          <ul>${tool.cons.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
        </div>
      </div>

      <h2>免费额度够不够用</h2>
      <p class="prose-p">${esc(quotaVerdict(tool))}</p>

      <h2>常见问题</h2>
      ${faqList(tool.faq)}

      ${
        alts.length
          ? `<h2>可以考虑的替代工具</h2>
      <div class="alt-list">
        ${alts
          .map(
            (a) => `<a class="card-line" href="../${a.slug}/">
          <span class="card-line__icon" aria-hidden="true">${esc(a.name.slice(0, 1))}</span>
          <span class="card-line__body">
            <span class="card-line__t">${esc(a.name)}</span>
            <span class="card-line__d">${esc(a.tagline)}</span>
          </span>
          <span class="card-line__arrow" aria-hidden="true">→</span>
        </a>`
          )
          .join("\n        ")}
      </div>`
          : ""
      }

      <h2>同类工具已排好座次</h2>
      <p class="prose-p">${esc(cat.name)}类共 ${ranked.length} 个工具按综合评分排序，${esc(tool.name)} 当前第 ${pos} 位。评分口径与核验日期见 <a href="../../rankings/method/">评分方法</a>，榜单不接收付费排名。</p>
      <div class="alt-list">
        ${board
          .map(
            (t, i) => `<a class="card-line" href="../${t.slug}/">
          <span class="card-line__icon" aria-hidden="true">${i + 1}</span>
          <span class="card-line__body">
            <span class="card-line__t">${esc(t.name)}${t.slug === tool.slug ? ' <span class="chip chip--sm">当前</span>' : ""}</span>
            <span class="card-line__d">综合 ${totalScore(t.score).toFixed(1)} · ${esc(t.tagline)}</span>
          </span>
          <span class="card-line__arrow" aria-hidden="true">→</span>
        </a>`
          )
          .join("\n        ")}
      </div>
      <p class="meta">第 ${pos} / ${ranked.length} 位 · <a href="../../rankings/${cat.slug}/">看完整的 ${esc(cat.name)} 榜单 →</a></p>
    </div>

    <aside class="detail-aside">
      <div class="aside-card">
        <p class="aside-card__t">关键信息</p>
        <dl class="kv">
          <dt>分类</dt><dd><a href="../../categories/${cat.slug}/">${esc(cat.name)}</a></dd>
          <dt>平台</dt><dd>${platformText(tool.platforms)}</dd>
          <dt>地区</dt><dd>${tool.region === "cn" ? "国内，直接可用" : "国外，需自备网络条件"}</dd>
          <dt>收费</dt><dd>${esc(tool.price)}</dd>
          <dt>免费额度</dt><dd>${esc(tool.freeQuota)}</dd>
          <dt>核验日期</dt><dd>${tool.verifiedAt}</dd>
        </dl>
        <a class="btn btn--primary btn--block" href="${tool.url}" target="_blank" rel="noopener noreferrer">打开官网</a>
      </div>

      <div class="aside-card">
        <p class="aside-card__t">评分明细</p>
        ${WEIGHT_LABEL.map(
          (w) => `<div class="score-line">
          <span class="score-line__k">${w.name} <em>${w.w}%</em></span>
          <span class="score-bar"><span class="score-${tool.score[w.key] * 20}"></span></span>
          <span class="score-line__v">${tool.score[w.key]}</span>
        </div>`
        ).join("\n        ")}
        <p class="aside-card__foot">总分 ${score.toFixed(1)} / 5 ·
          <a href="../../rankings/method/">评分方法</a>
        </p>
      </div>

      ${
        related.length
          ? `<div class="aside-card">
        <p class="aside-card__t">相关教程</p>
        <ul class="aside-list">
          ${related.map((a) => `<li><a href="../../articles/${a.slug}/">${esc(a.title)}</a></li>`).join("")}
        </ul>
      </div>`
          : `<div class="aside-card">
        <p class="aside-card__t">先看这几篇</p>
        <ul class="aside-list">
          ${ctx.articles.slice(0, 3).map((a) => `<li><a href="../../articles/${a.slug}/">${esc(a.title)}</a></li>`).join("")}
        </ul>
        <p class="aside-card__foot">${esc(tool.name)} 的专门教程还在写，先看通用的上手方法。</p>
      </div>`
      }

      ${
        sameCat.length
          ? `<div class="aside-card">
        <p class="aside-card__t">同类工具</p>
        <ul class="aside-list">
          ${sameCat.map((t) => `<li><a href="../${t.slug}/">${esc(t.name)}</a><span>${esc(t.tagline)}</span></li>`).join("")}
        </ul>
      </div>`
          : ""
      }

      <div class="aside-card aside-card--note">
        <p class="aside-card__t">内容说明</p>
        <p class="small muted">价格为公开渠道整理，可能随官方调整变化；请以官网结算页为准。信息核验于 ${tool.verifiedAt}。</p>
        <p class="small"><a href="../../about/#disclaimer">免责声明</a></p>
      </div>
    </aside>
  </div>
</section>`;

  return page(ctx, `tools/${tool.slug}/index.html`, {
    title: `${tool.name} 怎么用：定位、免费额度、上手步骤与替代方案`,
    description: `${tool.name}（${tool.en}）：${tool.tagline}。${tool.freeQuota}。本文整理适合人群、功能特点、上手步骤、优缺点与替代工具，核验于 ${tool.verifiedAt}。`,
    active: "tools",
    body,
    ogType: "article",
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "SoftwareApplication",
          name: tool.name,
          alternateName: tool.en,
          applicationCategory: cat.name,
          operatingSystem: "Web",
          url: tool.url,
          description: tool.tagline,
          // 只有确实存在免费入口时才声明 0 元 Offer；付费工具不写虚假价格。
          ...(tool.pricing === "paid"
            ? {}
            : { offers: { "@type": "Offer", price: "0", priceCurrency: "CNY", description: tool.freeQuota } }),
          // 页面展示的是站方编辑评分，不是用户聚合评价，不输出 AggregateRating。
          publisher: { "@type": "Organization", name: "冒泡维C" }
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "首页", item: `${SITE.domain}/` },
            { "@type": "ListItem", position: 2, name: "AI 工具库", item: `${SITE.domain}/tools/` },
            { "@type": "ListItem", position: 3, name: cat.name, item: `${SITE.domain}/categories/${cat.slug}/` },
            { "@type": "ListItem", position: 4, name: tool.name, item: `${SITE.domain}/tools/${tool.slug}/` }
          ]
        },
        {
          "@type": "FAQPage",
          mainEntity: (tool.faq || []).map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a }
          }))
        }
      ]
    }
  });
};

/* --------------------------------------------------------------- 分类页 */
export const categoryPage = (ctx, cat) => {
  const list = ctx.byCat[cat.slug];
  const body = `
<div class="page-head">
  <div class="wrap-wide">
    ${crumbs([{ label: "首页", href: "../../" }, { label: "AI 工具库", href: "../../tools/" }, { label: cat.name }])}
    <h1>${esc(cat.name)}</h1>
    <p class="page-head__sub">${esc(cat.intro)}</p>
    <div class="chips">
      ${cat.keywords.map((k) => `<span class="chip">${esc(k)}</span>`).join("")}
    </div>
  </div>
</div>

<section class="section section--tight">
  <div class="wrap-wide">
    ${sectionHead(`本类 ${list.length} 个工具`, "按综合评分排序，评分口径与权重公开。", "../../rankings/" + cat.slug + "/", "看本类排行榜")}
    <div class="card-grid">
      ${list.map((t, i) => toolCard(t, "../../", cat.name, i)).join("\n      ")}
    </div>
  </div>
</section>

<section class="section section--soft">
  <div class="wrap-wide">
    ${sectionHead("相关分类", "换个场景看看，或者直接回到工具库筛选。", "../../tools/", "全部工具")}
    <div class="cat-grid">
      ${ctx.cats
        .filter((c) => c.slug !== cat.slug)
        .map((c) => catCard(c, "../../", ctx.byCat[c.slug].length))
        .join("\n      ")}
    </div>
  </div>
</section>`;

  return page(ctx, `categories/${cat.slug}/index.html`, {
    title: `${cat.name} AI 工具推荐（${list.length} 个）`,
    description: `${cat.name}类 AI 工具推荐：${cat.intro} 共收录 ${list.length} 个，标注国内外、免费额度、上手难度与替代方案。`,
    active: "tools",
    body,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `${cat.name} AI 工具`,
      url: `${SITE.domain}/categories/${cat.slug}/`,
      mainEntity: {
        "@type": "ItemList",
        itemListElement: list.map((t, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: t.name,
          url: `${SITE.domain}/tools/${t.slug}/`
        }))
      }
    }
  });
};

/* ------------------------------------------------------------- 分类总览 */
export const categoriesIndex = (ctx) => {
  const total = ctx.tools.length;
  const blocks = ctx.cats
    .map((cat, idx) => {
      const list = ctx.byCat[cat.slug];
      const top = [...list].sort((a, b) => totalScore(b.score) - totalScore(a.score)).slice(0, 3);
      const rows = top.map((t, i) => rankRow(t, "../", i + 1, t.tagline)).join("\n");
      return `
<section class="section ${idx % 2 ? "section--soft" : "section--tight"}">
  <div class="wrap-wide">
    ${sectionHead(`${cat.name}（${list.length} 个）`, cat.intro, `../categories/${cat.slug}/`, `查看本类全部 ${list.length} 个`)}
    <div class="chips">
      ${cat.keywords.map((k) => `<span class="chip">${esc(k)}</span>`).join("")}
    </div>
    ${rankBoard("本类评分前 3", "综合评分按 5 项加权，权重与核验日期在排行榜方法页公开", rows)}
  </div>
</section>`;
    })
    .join("\n");

  const body = `
<div class="page-head">
  <div class="wrap-wide">
    ${crumbs([{ label: "首页", href: "../" }, { label: "AI 工具库", href: "../tools/" }, { label: "分类总览" }])}
    <h1>AI 工具分类总览</h1>
    <p class="page-head__sub">
      ${total} 个工具按 8 类用途归好：对话写作、AI 搜索、图像、视频、音频、办公、编程、Agent 自动化。
      先确定你要解决的是哪件事，再进对应的分类，比在几百个工具里翻链接快得多。
    </p>
  </div>
</div>

<section class="section section--tight">
  <div class="wrap-wide">
    ${sectionHead("先看哪一类", "每类都写了这类工具解决什么问题、普通人用得上哪几个。", "../tools/", "打开完整工具库")}
    <div class="cat-grid">
      ${ctx.cats.map((c) => catCard(c, "../", ctx.byCat[c.slug].length)).join("\n      ")}
    </div>
  </div>
</section>
${blocks}`;

  return page(ctx, "categories/index.html", {
    title: `AI 工具分类总览：8 类用途怎么选（${total} 个工具）`,
    description: `把 ${total} 个 AI 工具按对话写作、AI 搜索、图像生成、视频生成、音频配音、办公效率、编程开发、Agent 自动化 8 类用途整理，每类给出代表工具、评分与完整清单。`,
    active: "tools",
    body,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "AI 工具分类总览",
      url: `${SITE.domain}/categories/`,
      description: `${total} 个 AI 工具，按 8 类用途分类整理。`,
      mainEntity: {
        "@type": "ItemList",
        itemListElement: ctx.cats.map((c, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: `${c.name}（${ctx.byCat[c.slug].length} 个工具）`,
          url: `${SITE.domain}/categories/${c.slug}/`
        }))
      }
    }
  });
};

/* --------------------------------------------------------------- 关于 */
export const aboutPage = (ctx) => {
  const body = `
<div class="page-head">
  <div class="wrap-wide">
    ${crumbs([{ label: "首页", href: "../" }, { label: "关于本站" }])}
    <h1>关于冒泡维C</h1>
    <p class="page-head__sub">一个普通人整理的 AI 工具说明书：能用的留下，不能用的写清为什么。</p>
  </div>
</div>

<section class="section section--tight">
  <div class="wrap-wide about-grid">
    <div class="prose">
      <h2 id="what">这是什么站</h2>
      <p>
        冒泡维C 是一个 AI 工具导航与实践平台。它不追求收录数量，追求的是「看完知道下一步做什么」。
        每个工具页面只回答四个问题：它是什么、适合谁、第一步怎么走、免费额度够不够。
      </p>
      <p>
        除了导航，这里还有可以直接用的在线小工具（工具选择器、提示词生成器、分镜生成器、Excel 公式生成器），
        以及教程、排行榜、品牌专题和实操案例。所有在线工具都在浏览器里本地运行，不上传你的输入内容。
      </p>

      <h2 id="sources">内容来源</h2>
      <p>本站信息按以下顺序取证，并在每个工具页标注核验日期：</p>
      <ul>
        <li>官方站点、官方定价页与官方文档（价格、免费额度、功能边界以此为准）</li>
        <li>官方更新日志与应用商店说明（版本变化、地区可用性）</li>
        <li>可复核的操作路径与界面说明（用于整理上手步骤和常见卡点）</li>
        <li>公开评测与社区反馈（仅作为体验参考，不作为价格依据）</li>
      </ul>
      <p>凡是无法确认的数字，页面里会直接写「以官网为准」，不做估算。</p>

      <h2 id="update">信息更新规则</h2>
      <ul>
        <li>全站工具信息定期核对，核验日期显示在工具详情页的「关键信息」里</li>
        <li>价格、免费额度发生变化时，先改详情页，再改排行榜分数</li>
        <li>连续两次核验发现功能下线或站点无法访问，工具会被移出榜单并标注原因</li>
        <li>教程类内容随产品版本更新，正文会写清适用的版本或时间范围</li>
      </ul>

      <h2 id="ranking">评分与榜单</h2>
      <p>
        榜单不是投票，是按固定权重加权算出来的：能力上限 30%、中文可用性 25%、免费额度 20%、上手难度 15%、生态与稳定 10%。
        评分细则、打分口径和复核流程写在<a href="../rankings/method/">评分方法</a>页，任何人都可以按同一套规则复算。
      </p>

      <h2 id="mascot">关于吉祥物「VC 泡」</h2>
      <p>
        页面右下角那只橙色小机器人叫 VC 泡：圆脑袋、护目镜、头顶不断冒气泡，对应站名里的「冒泡」与「维C」。
        它的作用是替我做两件事——在你迷路（404）时指路，在你不知道该用哪个工具时提醒一句「先想清楚要做什么」。
      </p>
      <p>
        它没有语音能力，也不会记录你的输入；页面里的所有交互仍然是纯前端完成。如果你喜欢它，截图随便用。
      </p>

      <h2 id="contact">联系方式</h2>
      <p>
        合作、纠错、工具推荐都可以直接找我。微信：<b>${SITE.wechat}</b>
        <button class="btn btn--sm btn--ghost" type="button" data-copy="${SITE.wechat}">复制微信号</button>
      </p>
      <p>需要人工选型、陪跑或定制小工具，见<a href="../service/">服务说明</a>。纠错请附上页面地址与依据链接，我会在下次核验时更新。</p>

      <h2 id="disclaimer">免责声明</h2>
      <p>
        本站为个人整理，与任何 AI 产品官方无关，不代表其立场。工具的价格、免费额度、功能与可用性均由第三方决定，
        可能随时变化，本站不构成购买建议。使用第三方工具产生的数据、费用与合规责任由使用者自行承担。
        站内教程为个人整理，案例为流程示例；实际耗时与效果因任务、素材和熟练度而异。
      </p>

      <h2 id="privacy">隐私说明</h2>
      <p>
        浏览本站不需要注册，也不收集访客的个人身份信息。在线工具全部在浏览器本地计算，输入内容不会上传服务器。
        页面统计仅使用匿名访问计数。唯一的例外是你主动注册的账号：只保存邮箱、口令派生值、会话令牌哈希与积分流水，不收集手机号、位置与支付信息，完整的收集范围与删除方式写在<a href="../terms/">使用条款与隐私政策</a>里；通过微信联系时，信息仅用于回复你的问题。
      </p>
    </div>

    <aside class="detail-aside">
      <div class="aside-card">
        <p class="aside-card__t">快速导航</p>
        <ul class="aside-list">
          <li><a href="#what">这是什么站</a></li>
          <li><a href="#sources">内容来源</a></li>
          <li><a href="#update">信息更新规则</a></li>
          <li><a href="#ranking">评分与榜单</a></li>
          <li><a href="#mascot">吉祥物</a></li>
          <li><a href="#contact">联系方式</a></li>
          <li><a href="#disclaimer">免责声明</a></li>
          <li><a href="#privacy">隐私说明</a></li>
        </ul>
      </div>
      <div class="aside-card">
        <p class="aside-card__t">站点数据</p>
        <dl class="kv">
          <dt>收录工具</dt><dd>${ctx.tools.length} 个</dd>
          <dt>工具分类</dt><dd>${ctx.cats.length} 类</dd>
          <dt>上手教程</dt><dd>${ctx.articles.length} 篇</dd>
          <dt>实操案例</dt><dd>${ctx.cases.length} 个</dd>
          <dt>上线时间</dt><dd>${SITE.since} 年</dd>
        </dl>
      </div>
    </aside>
  </div>
</section>`;

  return page(ctx, "about/index.html", {
    title: "关于本站：内容来源、更新规则与免责声明",
    description: "冒泡维C 是个人整理的 AI 工具导航与实践平台。这里说明内容来源、信息核验与更新规则、榜单评分方法、联系方式、免责声明与隐私说明。",
    active: "about",
    body
  });
};

/* ------------------------------------------------------------- 提交收录 */
export const submitPage = (ctx) => {
  const faq = [
    {
      q: "提交收录要收费吗？",
      a: "不收费。审核与收录完全免费，也不存在快速通道。本站不接收付费排名，付费不会影响收录结果和榜单名次。"
    },
    {
      q: "多久能收到结果？",
      a: "一般 5 个工作日内评估。收录成功会出现在工具库、对应分类页和榜单里，并配一篇独立整理的上手指南；不收录的不会单独通知。"
    },
    {
      q: "什么样的工具不会被收录？",
      a: "官网长期无法打开、只是导航跳板或镜像站、价格与免费范围完全不透明、功能违反中国大陆法律法规，以及纯套壳没有实际能力的页面，都不收录。"
    }
  ];
  const body = `
<div class="page-head">
  <div class="wrap-wide">
    ${crumbs([{ label: "首页", href: "../" }, { label: "提交收录" }])}
    <h1>提交收录</h1>
    <p class="page-head__sub">本站收录面向普通人的 AI 工具。符合下面标准的产品欢迎提交，审核免费，不收取任何费用。</p>
  </div>
</div>

<section class="section section--tight">
  <div class="wrap-wide about-grid">
    <div class="prose">
      <h2 id="standard">收录标准</h2>
      <ul>
        <li>产品真实可用，官网能正常访问，不是镜像站或导航跳板</li>
        <li>收费方式与免费范围在官网公开可查；无长期免费档的需明确标注</li>
        <li>面向普通用户或创作者，功能不违反中国大陆法律法规</li>
        <li>能说清「它解决什么问题」，而不是又一个通用对话框</li>
      </ul>

      <h2 id="how">提交方式</h2>
      <p>把下面四项信息整理成一条消息，发到微信 <b>${esc(SITE.wechat)}</b> 即可：</p>
      <ol>
        <li>工具名称（中英文名都给更准）</li>
        <li>官网地址</li>
        <li>一句话介绍（30 字以内，说清解决什么问题）</li>
        <li>免费额度说明（免费能用多少、超出后怎么收费）</li>
      </ol>
      <p>
        收到后会按统一口径核验：官网能否打开、免费额度是否属实、中文能不能直接用。
        通过的工具会补一篇上手指南，然后进入工具库、对应分类页与榜单。
      </p>
      <div class="btn-row">
        <a class="btn btn--brand" href="https://maopaoweic.top/about/#contact">看联系方式</a>
        <a class="btn btn--ghost" href="../tools/">先看已收录的工具</a>
      </div>

      <h2 id="rule">收录与排序规则</h2>
      <ul>
        <li>收录与排序只依据公开信息评估，<b>不接收付费排名</b></li>
        <li>付费合作不会改变收录结果，也不会改变榜单名次</li>
        <li>已收录工具的信息（价格、额度、功能）如有变化，可用同一渠道反馈更正</li>
        <li>连续两次核验无法访问的工具会被下架，并在页面标注原因</li>
      </ul>

      <h2 id="faq">常见问题</h2>
      ${faqList(faq)}
    </div>

    <aside class="detail-aside">
      <div class="aside-card">
        <p class="aside-card__t">提交前自查</p>
        <ul class="aside-list">
          <li>官网能直接打开吗</li>
          <li>免费额度写清楚了吗</li>
          <li>一句话介绍在 30 字内吗</li>
          <li>中文用户能直接用吗</li>
        </ul>
      </div>
      <div class="aside-card">
        <p class="aside-card__t">当前收录</p>
        <dl class="kv">
          <dt>工具</dt><dd>${ctx.tools.length} 个</dd>
          <dt>分类</dt><dd>${ctx.cats.length} 类</dd>
          <dt>榜单</dt><dd>${ctx.rankings.length} 份</dd>
        </dl>
      </div>
    </aside>
  </div>
</section>`;

  return page(ctx, "submit/index.html", {
    title: "提交 AI 工具收录：标准、方式与排序规则",
    description: "冒泡维C 收录面向普通人的 AI 工具。这里写清收录标准、提交方式（需要哪四项信息）、审核周期，以及收录与排序不接收付费排名的规则。",
    active: "submit",
    body,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faq.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a }
      }))
    }
  });
};

/* --------------------------------------------------------------- 搜索页 */
export const searchPage = (ctx) => {
  const body = `
<div class="page-head">
  <div class="wrap-wide">
    ${crumbs([{ label: "首页", href: "../" }, { label: "搜索" }])}
    <h1>全站搜索</h1>
    <p class="page-head__sub">搜工具、教程、专题、案例。输入关键词即时匹配，不需要回车。</p>
    <form class="searchbox" action="./" method="get" role="search">
      <div class="searchbox__field">
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <circle cx="9" cy="9" r="6" stroke="currentColor" stroke-width="1.7"/>
          <path d="M13.5 13.5 17 17" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
        </svg>
        <input class="searchbox__input" type="search" name="q" id="q" placeholder="例如：免费、豆包、封面图、Excel" aria-label="站内搜索" autocomplete="off">
        <button class="searchbox__btn" type="submit">搜索</button>
      </div>
    </form>
  </div>
</div>

<section class="section section--tight">
  <div class="wrap-wide">
    <p class="meta" id="searchStatus">输入关键词开始搜索。</p>
    <div class="search-results" id="searchResults"></div>
    <div class="chips" id="searchHot">
      <span class="chips__label">试试：</span>
      <a class="chip" href="?q=豆包">豆包</a>
      <a class="chip" href="?q=免费">免费</a>
      <a class="chip" href="?q=封面">封面图</a>
      <a class="chip" href="?q=Excel">Excel</a>
      <a class="chip" href="?q=提示词">提示词</a>
      <a class="chip" href="?q=Agent">Agent</a>
    </div>

    <div class="search-browse">
      <p class="search-browse__t">也可以按分类逛逛</p>
      <div class="chips">
        ${ctx.cats.map((c) => `<a class="chip" href="../categories/${c.slug}/">${esc(c.name)}</a>`).join("\n        ")}
      </div>
    </div>
  </div>
</section>`;

  return page(ctx, "search/index.html", {
    title: "全站搜索：工具、教程、专题与案例",
    description: "在冒泡维C 全站搜索 AI 工具、上手教程、品牌专题与实操案例，输入关键词即时匹配结果。",
    active: "",
    body,
    noindex: true,
    script: "assets/v2/js/search.js"
  });
};

/* --------------------------------------------------------------- 404 */
export const notFound = (ctx) => {
  const body = `
<section class="section">
  <div class="wrap-wide">
    ${crumbs([{ label: "首页", href: "/" }, { label: "页面不存在" }])}
    <div class="mascot--empty">${mascotSmall()}</div>
    <h1>页面不存在</h1>
    <p class="page-head__sub">链接可能已经调整。可以回到首页，或者直接用搜索找你要的工具和教程。</p>
    <form class="searchbox searchbox--narrow" action="/search/" method="get" role="search">
      <div class="searchbox__field">
        <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <circle cx="9" cy="9" r="6" stroke="currentColor" stroke-width="1.7"/>
          <path d="M13.5 13.5 17 17" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
        </svg>
        <input class="searchbox__input" type="search" name="q" placeholder="搜索工具或教程" aria-label="站内搜索">
        <button class="searchbox__btn" type="submit">搜索</button>
      </div>
    </form>
    <div class="btn-row">
      <a class="btn btn--brand" href="/">回到首页</a>
      <a class="btn btn--ghost" href="/tools/">浏览工具库</a>
    </div>
  </div>
</section>

<section class="section section--soft section--tight">
  <div class="wrap-wide">
    ${sectionHead("热门入口", "从这几个地方开始，基本都能找到你要的东西。", "", "")}
    <div class="card-grid card-grid--tight card-grid--four">
      <a class="card-sum" href="/tools/">
        <span class="card-sum__t">全部 AI 工具</span>
        <span class="card-sum__d">${ctx.tools.length} 个工具按 8 个用途分类，可按国内 / 国外、免费 / 付费筛。</span>
        <span class="card-sum__cta">进工具库 →</span>
      </a>
      <a class="card-sum" href="/online/">
        <span class="card-sum__t">在线小工具</span>
        <span class="card-sum__d">工具选择器、绘画与视频提示词、分镜、Excel 公式，打开就能用。</span>
        <span class="card-sum__cta">打开工具 →</span>
      </a>
      <a class="card-sum" href="/articles/">
        <span class="card-sum__t">上手教程</span>
        <span class="card-sum__d">提示词怎么写、豆包第一周怎么用、Excel 与会议纪要怎么交给 AI。</span>
        <span class="card-sum__cta">看教程 →</span>
      </a>
      <a class="card-sum" href="/rankings/">
        <span class="card-sum__t">工具排行榜</span>
        <span class="card-sum__d">按能力、中文可用性、免费额度等五项加权，评分口径公开。</span>
        <span class="card-sum__cta">看榜单 →</span>
      </a>
    </div>
  </div>
</section>`;
  return page(ctx, "404.html", {
    title: "页面不存在",
    description: "该页面不存在，可从首页或工具库继续浏览。",
    active: "",
    body,
    base: "/",
    noindex: true
  });
};
