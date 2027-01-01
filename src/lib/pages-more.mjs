// 内容页：教程 / 排行榜 / 专题 / 案例 / 在线工具
import { renderPage, pageJsonLd } from "./layout.mjs";
import { coverSrc } from "./covers.mjs";
import { SITE, esc, cnDate, totalScore, compareTools, scoreBar, WEIGHTS, WEIGHT_LABEL, PRICING_LABEL, baseOf, TYPE_LABEL } from "./config.mjs";
import {
  toolCard,
  articleRow,
  hcard,
  phero,
  ocard,
  covByText,
  bigCatCard,
  typeLabel,
  rankRow,
  rankBoard,
  sectionHead,
  crumbs,
  pager,
  faqList,
  summaryCard,
  regionBadge,
  priceTag
} from "./ui.mjs";

const page = (ctx, relPath, opts) =>
  renderPage({ ...opts, path: relPath, base: ctx.baseOf(relPath), cats: ctx.cats });

const PAGE_SIZE = 12;

const TYPE_ORDER = ["basics", "guide", "playbook"];
const TYPE_META = {
  basics: {
    name: "基础入门",
    sub: "先把方法学会：怎么提问、怎么选工具、哪些坑别踩。零基础从这里开始。",
    title: "基础入门：提问方法、工具选择与避坑"
  },
  guide: {
    name: "上手教程",
    sub: "每个工具从注册到出第一份成果的完整步骤，含免费额度与替代方案。",
    title: "上手教程：每个工具的第一步怎么走"
  },
  playbook: {
    name: "玩法清单",
    sub: "同一个工具能拿来干什么，5 个可以直接照做的玩法与产出物。",
    title: "玩法清单：能直接照做的具体玩法"
  }
};

/* ------------------------------------------------------------- 教程列表 */
export const articlesIndex = (ctx) => {
  const all = [...ctx.articles].sort((a, b) => (a.date < b.date ? 1 : -1));
  const result = [];

  const chips = (base, activeType) => `<div class="chips">
      <a class="chip${activeType ? "" : " is-active"}" href="${base}articles/">全部</a>
      ${TYPE_ORDER.map(
        (t) => `<a class="chip${activeType === t ? " is-active" : ""}" href="${base}articles/type/${t}/">${TYPE_META[t].name}</a>`
      ).join("\n      ")}
    </div>`;

  const addList = (list, typeKey) => {
    const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    for (let p = 1; p <= pages; p += 1) {
      const rel = typeKey
        ? p === 1
          ? `articles/type/${typeKey}/index.html`
          : `articles/type/${typeKey}/page/${p}/index.html`
        : p === 1
          ? "articles/index.html"
          : `articles/page/${p}/index.html`;
      const b = baseOf(rel);
      const items = list.slice((p - 1) * PAGE_SIZE, p * PAGE_SIZE);
      const meta = typeKey ? TYPE_META[typeKey] : null;
      const listDescription = meta
        ? `${meta.sub} 共 ${list.length} 篇，覆盖国内与海外主流 AI 工具。`
        : `冒泡维C 的 AI 上手教程共 ${list.length} 篇：提示词写法、工具选择、豆包与 DeepSeek 实操、绘图与视频、Excel 与会议纪要，每篇都给出可直接照做的步骤。`;
      const dirHref = typeKey ? `${b}articles/type/${typeKey}/` : `${b}articles/`;
      const body = `
${phero({
  crumbItems: [
    { label: "首页", href: b },
    { label: "上手教程", href: `${b}articles/` },
    ...(meta ? [{ label: meta.name }] : [])
  ],
  title: meta ? meta.name : "上手教程",
  sub: meta
    ? meta.sub
    : "一篇讲透一件事：怎么提问、怎么选工具、每个工具的第一步怎么走。围绕可复核的操作路径整理，不写空话。",
  chips: [chips(b, typeKey || "")],
  stats: [
    { value: list.length, label: "篇教程" },
    { value: "8", label: "类用途全覆盖" }
  ],
  pageno: p > 1 ? `第 ${p} 页 / 共 ${pages} 页` : ""
})}

<section class="section section--tight">
  <div class="wrap-wide">
    <div class="hlist">
      ${items
        .map((a, idx) => {
          const first = (a.relatedTools || []).map((s) => ctx.toolMap[s]).filter(Boolean)[0];
          return hcard({
            href: `${b}articles/${a.slug}/`,
            coverClass: covByText(a.slug),
            glyph: first ? first.name.slice(0, 1) : a.title.replace(/^普通人用/, "").slice(0, 1),
            tag: typeLabel(a.type),
            title: a.title,
            desc: a.description,
            meta: [cnDate(a.date), a.category, `${a.minutes} 分钟读完`],
            thumb: first ? coverSrc(first.slug, b) : "",
            lead: p === 1 && idx === 0
          });
        })
        .join("\n      ")}
    </div>
    ${pager(p, pages, (n) => (n === 1 ? dirHref : `${dirHref}page/${n}/`))}
  </div>
</section>`;

      result.push({
        path: rel,
        html: page(ctx, rel, {
          title:
            p === 1
              ? meta
                ? meta.title
                : "AI 上手教程：从提示词到具体工具"
              : `${meta ? meta.name : "AI 上手教程"}（第 ${p} 页）`,
          description: p === 1 ? listDescription : `${listDescription} 当前为第 ${p} 页。`,
          active: "articles",
          body,
          noindex: p > 1,
          jsonLd:
            p > 1
              ? null
              : pageJsonLd({
                  path: rel,
                  name: meta ? meta.title : "AI 上手教程：从提示词到具体工具",
                  description: listDescription,
                  crumbs: meta
                    ? [["首页", "/"], ["教程", "/articles/"], [meta.name, `/articles/type/${typeKey}/`]]
                    : [["首页", "/"], ["教程", "/articles/"]]
                })
        })
      });
    }
  };

  addList(all, "");
  for (const t of TYPE_ORDER) {
    const list = all.filter((a) => a.type === t);
    if (list.length) addList(list, t);
  }
  return result;
};

/* ------------------------------------------------------------- 教程详情 */
export const articleDetail = (ctx, article) => {
  const related = ctx.articles
    .filter((a) => a.slug !== article.slug)
    .map((a) => {
      const sharedTools = (a.relatedTools || []).filter((s) => (article.relatedTools || []).includes(s)).length;
      const genericTags = new Set(["基础入门", "上手教程", "玩法清单"]);
      const sharedTags = a.tags.filter((t) => !genericTags.has(t) && article.tags.includes(t)).length;
      return { article: a, score: sharedTools * 100 + sharedTags * 10 + (a.category === article.category ? 1 : 0) };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || (a.article.date < b.article.date ? 1 : -1))
    .slice(0, 3)
    .map((x) => x.article);
  const tools = (article.relatedTools || []).map((s) => ctx.toolMap[s]).filter(Boolean);
  const ordered = [...ctx.articles].sort((a, b) => (a.date < b.date ? -1 : 1));
  const idx = ordered.findIndex((a) => a.slug === article.slug);
  const prev = ordered[idx - 1];
  const next = ordered[idx + 1];

  const body = `
<div class="phero">
  <div class="phero__in">
    ${crumbs([{ label: "首页", href: "../../" }, { label: "上手教程", href: "../../articles/" }, { label: article.category }])}
    <h1>${esc(article.title)}</h1>
    <p class="phero__sub">${esc(article.description)}</p>
    <div class="row-article__meta article-meta">
      <a class="tag-type" href="../../articles/type/${esc(article.type)}/">${esc(TYPE_LABEL[article.type] || "教程")}</a>
      <span>${cnDate(article.date)}</span><span class="sep">·</span><span>${esc(article.category)}</span><span class="sep">·</span><span>${article.minutes} 分钟读完</span>
    </div>
  </div>
</div>

<section class="section section--tight">
  <div class="wrap-wide wrap-read">
    <article class="prose">
      ${article.html}
    </article>

    ${
      tools.length
        ? `<div class="article-tools">
      <p class="article-tools__t">这篇提到的工具</p>
      <div class="wall">
        ${tools.map((t, i) => toolCard(t, "../../", ctx.catMap[t.category].name, i)).join("\n        ")}
      </div>
    </div>`
        : ""
    }

    <nav class="prev-next" aria-label="上一篇下一篇">
      ${prev ? `<a href="../../articles/${prev.slug}/"><span>上一篇</span>${esc(prev.title)}</a>` : "<span></span>"}
      ${next ? `<a href="../../articles/${next.slug}/"><span>下一篇</span>${esc(next.title)}</a>` : "<span></span>"}
    </nav>

    ${
      related.length
        ? `<div class="article-related">
      <p class="article-tools__t">相关教程</p>
      <div class="article-list">
        ${related.map((a) => articleRow(a, "../../")).join("\n        ")}
      </div>
    </div>`
        : ""
    }
  </div>
</section>`;

  return page(ctx, `articles/${article.slug}/index.html`, {
    title: article.title,
    description: article.description,
    active: "articles",
    ogType: "article",
    body,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: article.title,
      description: article.description,
      datePublished: article.date,
      dateModified: article.date,
      inLanguage: "zh-CN",
      author: { "@type": "Organization", name: "冒泡维C" },
      publisher: { "@type": "Organization", name: "冒泡维C" },
      mainEntityOfPage: `${SITE.domain}/articles/${article.slug}/`
    }
  });
};

/* ----------------------------------------------------------- 标签聚合 */
const tagCount = (ctx, slug) => ctx.tools.filter((t) => (t.tags || []).includes(slug)).length;

export const tagsIndex = (ctx) => {
  const groups = [...new Set(ctx.tags.map((t) => t.group))];
  const body = `
${phero({
  crumbItems: [{ label: "首页", href: "../" }, { label: "标签" }],
  title: "按标签找工具",
  sub: "分类回答「做什么」，标签回答「什么条件、什么形态」。想找国内直连的、能本地部署的、带引用搜索的，从这里进。",
  stats: [{ value: ctx.tags.length, label: "个标签" }, { value: groups.length, label: "组条件" }]
})}

${groups
  .map(
    (g) => `<section class="section section--tight">
  <div class="wrap-wide">
    ${sectionHead(g, "", "", "")}
    <div class="tag-cloud">
      ${ctx.tags
        .filter((t) => t.group === g)
        .map(
          (t) => `<a class="tag-card" href="../tags/${t.slug}/">
        <span class="tag-card__t">${esc(t.name)}<b>${tagCount(ctx, t.slug)}</b></span>
        <span class="tag-card__d">${esc(t.intro)}</span>
      </a>`
        )
        .join("\n      ")}
    </div>
  </div>
</section>`
  )
  .join("\n")}`;

  const desc = "冒泡维C 的标签索引：中文优先、免费可用、开源、可本地部署、带引用搜索、多模态、Agent 等，按条件筛出适合你的 AI 工具。";
  return page(ctx, "tags/index.html", {
    title: "标签：按使用条件与能力找 AI 工具",
    description: desc,
    active: "tools",
    body,
    jsonLd: pageJsonLd({
      path: "tags/index.html",
      name: "AI 工具标签索引",
      description: desc,
      crumbs: [["首页", "/"], ["AI 工具库", "/tools/"], ["标签", "/tags/"]]
    })
  });
};

export const tagDetail = (ctx, tag) => {
  const list = ctx.tools.filter((t) => (t.tags || []).includes(tag.slug));
  const related = ctx.articles.filter((a) => (a.relatedTools || []).some((s) => list.some((t) => t.slug === s))).slice(0, 4);
  const siblings = ctx.tags.filter((t) => t.group === tag.group && t.slug !== tag.slug);

  const body = `
${phero({
  crumbItems: [{ label: "首页", href: "../../" }, { label: "标签", href: "../../tags/" }, { label: tag.name }],
  title: tag.name,
  sub: tag.intro,
  chips: siblings.map((t) => `<a class="chip" href="../../tags/${t.slug}/">${esc(t.name)}</a>`),
  stats: [{ value: list.length, label: "个工具符合" }]
})}

<section class="section section--tight">
  <div class="wrap-wide">
    <div class="wall">
      ${list.map((t, i) => toolCard(t, "../../", ctx.catMap[t.category].name, i)).join("\n      ")}
    </div>
  </div>
</section>

${
  related.length
    ? `<section class="section section--soft">
  <div class="wrap-wide">
    ${sectionHead("相关教程", "这些工具在教程里出现过，跟着做一遍比看介绍快。", "../../articles/", "全部教程")}
    <div class="hlist">
      ${related
        .map((a) =>
          hcard({
            href: `../../articles/${a.slug}/`,
            coverClass: covByText(a.category),
            glyph: a.title.slice(0, 1),
            tag: typeLabel(a.type),
            title: a.title,
            desc: a.description,
            meta: [cnDate(a.date), `${a.minutes} 分钟读完`]
          })
        )
        .join("\n      ")}
    </div>
  </div>
</section>`
    : ""
}`;

  const tagDesc = `${tag.intro} 收录 ${list.length} 个符合「${tag.name}」的 AI 工具，含定位、免费额度与上手步骤。`;
  return page(ctx, `tags/${tag.slug}/index.html`, {
    title: `${tag.name}的 AI 工具（${list.length} 个）`,
    description: tagDesc,
    active: "tools",
    body,
    jsonLd: pageJsonLd({
      path: `tags/${tag.slug}/index.html`,
      name: `${tag.name}的 AI 工具`,
      description: tagDesc,
      crumbs: [["首页", "/"], ["AI 工具库", "/tools/"], ["标签", "/tags/"], [tag.name, `/tags/${tag.slug}/`]]
    })
  });
};

/* ------------------------------------------------------------- 排行榜 */
const rankTools = (ctx, categorySlug) =>
  ctx.byCat[categorySlug].slice().sort(compareTools);

/** 榜单工具列表：分类榜取整类，细分场景榜取指定工具集合 */
const rankingTools = (ctx, ranking) => {
  const list = ranking.tools
    ? ranking.tools.map((s) => ctx.toolMap[s]).filter(Boolean)
    : ctx.byCat[ranking.category] || [];
  return list.slice().sort(compareTools);
};

const rankingLabel = (ctx, ranking) =>
  ranking.catLabel || (ranking.category && ctx.catMap[ranking.category] ? ctx.catMap[ranking.category].name : "全部工具");

export const rankingsIndex = (ctx) => {
  const catRanks = ctx.rankings.filter((r) => !r.tools);
  const sceneRanks = ctx.rankings.filter((r) => r.tools);
  const card = (r) => {
    const top = rankingTools(ctx, r)[0];
    return `<a class="card-sum" href="../rankings/${r.slug}/">
        <span class="badge badge--brand">${esc(rankingLabel(ctx, r))}</span>
        <span class="card-sum__t">${esc(r.name)}</span>
        <span class="card-sum__d">${esc(r.intro)}</span>
        <span class="card-sum__m">榜首：${esc(top.name)}（${totalScore(top.score).toFixed(1)}）· 复核 ${r.verifiedAt}</span>
      </a>`;
  };
  const body = `
${phero({
  crumbItems: [{ label: "首页", href: "../" }, { label: "排行榜" }],
  title: "AI 工具排行榜",
  sub: "榜单不是投票，是按固定权重加权算出来的：能力 30% · 中文可用性 25% · 免费额度 20% · 上手难度 15% · 生态与稳定 10%。每个榜单都标明核验日期，打分理由逐条写出，可自行复算。",
  chips: [
    `<a class="chip is-active" href="../rankings/">全部榜单</a>`,
    `<a class="chip" href="../rankings/method/">评分方法</a>`
  ],
  stats: [
    { value: catRanks.length, label: "个分类榜" },
    { value: sceneRanks.length, label: "个细分场景榜" }
  ]
})}

<section class="section section--tight">
  <div class="wrap-wide">
    ${sectionHead("八个用途分类榜", "先按大类定范围，再进细分场景榜挑具体工具。", "", "")}
    <div class="rank-cards">
      ${catRanks.map(card).join("\n      ")}
    </div>
  </div>
</section>

<section class="section section--soft">
  <div class="wrap-wide">
    ${sectionHead("细分场景榜", "按具体任务找：做简历、写论文、配音、剪片、写小说，这里直接给对应的一小撮。", "../tools/", "全部工具")}
    <div class="rank-cards">
      ${sceneRanks.map(card).join("\n      ")}
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap-wide">
    ${sectionHead("怎么读这份榜单", "分数只解决「先试哪个」，不解决「一定适合你」。", "../rankings/method/", "完整评分方法")}
    <div class="method-grid">
      ${WEIGHT_LABEL.map(
        (w) => `<div class="method-cell">
        <p class="method-cell__t">${w.name} <b>${w.w}%</b></p>
        <p class="method-cell__d">${esc(w.desc)}</p>
      </div>`
      ).join("\n      ")}
    </div>
  </div>
</section>`;

  return page(ctx, "rankings/index.html", {
    jsonLd: pageJsonLd({
      path: "rankings/index.html",
      name: "AI 工具排行榜",
      description: `按能力、中文可用性、免费额度、上手难度、生态五项加权计算的 AI 工具排行榜，含 ${catRanks.length} 类分类榜与 ${sceneRanks.length} 个细分场景榜。`,
      crumbs: [["首页", "/"], ["排行榜", "/rankings/"]]
    }),
    title: `AI 工具排行榜：${catRanks.length} 类分类榜 + ${sceneRanks.length} 个细分场景榜`,
    description: `按能力、中文可用性、免费额度、上手难度、生态五项加权计算的 AI 工具排行榜，含对话、搜索、绘图、视频、音频、办公、编程、自动化 ${catRanks.length} 类分类榜，以及简历、论文、PPT、配音、剪辑、小说等 ${sceneRanks.length} 个细分场景榜，评分口径与核验日期全部公开。`,
    active: "rankings",
    body
  });
};

export const rankingMethod = (ctx) => {
  const body = `
${phero({
  crumbItems: [{ label: "首页", href: "../../" }, { label: "排行榜", href: "../../rankings/" }, { label: "评分方法" }],
  title: "榜单评分方法",
  sub: "这一页解释分数是怎么来的、谁能复算、以及为什么有的工具明明很火却排在后面。"
})}

<section class="section section--tight">
  <div class="wrap-wide wrap-read">
    <div class="prose">
      <h2>五个维度与权重</h2>
      <p>每个工具在五个维度上打 1–5 分，按权重加权求和并保留一位小数，得到 1–5 的总分。权重不在单次打分里调整，避免「为了让某个工具进前三而改权重」。</p>
      <div class="table-wrap">
        <table>
          <thead><tr><th>维度</th><th>权重</th><th>看什么</th></tr></thead>
          <tbody>
            ${WEIGHT_LABEL.map((w) => `<tr><td>${w.name}</td><td>${w.w}%</td><td>${esc(w.desc)}</td></tr>`).join("")}
          </tbody>
        </table>
      </div>

      <h2>打分口径</h2>
      <ul>
        <li><b>能力上限</b>：不看功能数量，看它在同类任务里的成品质量。同分档内允许并列。</li>
        <li><b>中文可用性</b>：直接决定国内用户能不能用。需要额外网络条件的工具，此项最高只能给 2 分。</li>
        <li><b>免费额度</b>：以「个人日常使用是否要马上付费」为标准，不看企业版。</li>
        <li><b>上手难度</b>：从打开页面到拿到第一个可用结果需要几步。需要本地部署的直接扣分。</li>
        <li><b>生态与稳定</b>：是否有开放 API、插件、社区，以及过去一年是否稳定可用。</li>
      </ul>

      <h2>核验与更新</h2>
      <ul>
        <li>定期核对价格、免费额度与可用性，实际核验日期写在榜单头部</li>
        <li>官方调价或功能下线后，先更新工具详情页，再调整分数</li>
        <li>连续两次核验无法访问的工具，从榜单移除并在此页记录原因</li>
      </ul>

      <h2>你不该把榜单当结论</h2>
      <p>
        榜单衡量的是「综合体验」，不是「你的具体任务」。做电商图、写代码、做会议纪要，最优解往往不在榜首。
        更靠谱的做法是：先用<a href="../../online/tool-finder/">工具选择器</a>按任务缩范围，再回榜单看这几个候选的分数与理由。
      </p>

      <h2>复算示例</h2>
      <p>以榜首工具为例：能力 5、中文 5、免费 5、上手 5、生态 4，则总分为
        (5×0.30 + 5×0.25 + 5×0.20 + 5×0.15 + 4×0.10) = 4.9。榜单显示值保留一位小数。</p>
      <p>总分相同时，依次比较中文可用性、免费额度、上手难度；仍相同时按工具名称排序，保证各页面名次一致。</p>
    </div>
  </div>
</section>`;

  return page(ctx, "rankings/method/index.html", {
    jsonLd: pageJsonLd({
      path: "rankings/method/index.html",
      name: "榜单评分方法",
      description: "冒泡维C 榜单的完整评分方法：能力 30%、中文 25%、免费额度 20%、上手 15%、生态 10%，含打分口径、核验更新规则与复算示例。",
      crumbs: [["首页", "/"], ["排行榜", "/rankings/"], ["评分方法", "/rankings/method/"]]
    }),
    title: "榜单评分方法：权重、打分口径与核验规则",
    description: "冒泡维C 榜单的完整评分方法：能力 30%、中文 25%、免费额度 20%、上手 15%、生态 10%，含打分口径、核验更新规则与复算示例。",
    active: "rankings",
    body
  });
};

export const rankingDetail = (ctx, ranking) => {
  const list = rankingTools(ctx, ranking);
  const label = rankingLabel(ctx, ranking);
  const cat = ranking.category && ctx.catMap[ranking.category] ? ctx.catMap[ranking.category] : null;
  const freeCount = list.filter((t) => t.pricing !== "paid").length;
  const top = list[0];
  const rankingFaq = [
    {
      q: `${label}里哪些工具可以免费用？`,
      a: `本榜 ${list.length} 款工具中有 ${freeCount} 款标出了免费额度（完全免费或免费+付费双档）。每款的具体额度、次数限制与付费价格写在各工具详情页，付费前请以官网为准。`
    },
    {
      q: `${ranking.name}是怎么排的，多久更新一次？`,
      a: `按能力 30%、中文可用性 25%、免费额度 20%、上手难度 15%、生态完整度 10% 加权算总分，只依据公开信息，不接收付费排名。本页最近一次复核是 ${ranking.verifiedAt}，后续复核日期以页面更新为准。`
    },
    {
      q: `新手应该直接从第一名开始用吗？`,
      a: `不一定。榜单衡量的是综合体验，不是你的具体任务。${top ? `${top.name}（${top.tagline}）` : "榜首工具"}适合大多数人的日常场景；如果你的需求是特定任务，建议先用工具选择器按用途缩范围，再看这几个候选的分数与理由。`
    }
  ];
  const body = `
${phero({
  crumbItems: [{ label: "首页", href: "../../" }, { label: "排行榜", href: "../../rankings/" }, { label: ranking.name }],
  title: ranking.name,
  sub: ranking.intro,
  stats: [
    { value: list.length, label: "款工具" },
    { value: freeCount, label: "款有免费额度" },
    { value: ranking.verifiedAt, label: "复核日期" }
  ]
})}

<section class="section section--tight">
  <div class="wrap-wide">
    ${rankBoard(
      `${label} · 共 ${list.length} 款`,
      `评分口径：能力 30% · 中文 25% · 免费 20% · 上手 15% · 生态 10%　｜　复核：${ranking.verifiedAt}`,
      list.map((t, i) => rankRow(t, "../../", i + 1, t.tagline)).join("\n")
    )}
    <p class="page-note">
      名次由加权总分决定，同分时按「中文可用性 → 免费额度 → 上手难度」依次比较。
      口径与复算方式见<a href="../../rankings/method/">评分方法</a>；工具信息核验于 ${ranking.verifiedAt}，价格与额度以官网为准。
    </p>
  </div>
</section>

<section class="section section--soft">
  <div class="wrap-wide">
    ${sectionHead(
      cat ? "本类全部工具" : "本榜全部工具",
      cat ? "榜单之外的同类工具也值得看一眼。" : "按细分任务挑出来的这几款，排名不代表适合所有人。",
      cat ? `../../categories/${cat.slug}/` : "../../tools/",
      cat ? "进入分类页" : "进入工具库"
    )}
    <div class="wall">
      ${list.map((t, i) => toolCard(t, "../../", label, i)).join("\n      ")}
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap-read">
    <h2>这份榜单怎么来的</h2>
    <p class="prose-p">
      本榜只依据公开信息排序，<strong>不接收付费排名</strong>。名次由加权总分决定，权重固定为能力 30%、中文可用性 25%、免费额度 20%、上手难度 15%、生态完整度 10%，
      完整口径与复算方式见<a href="../../rankings/method/">评分方法</a>。工具的价格与额度会变，本页信息核验于 ${ranking.verifiedAt}，使用前请以官网为准。
    </p>
    <h2>常见问题</h2>
    ${faqList(rankingFaq)}
  </div>
</section>`;

  return page(ctx, `rankings/${ranking.slug}/index.html`, {
    title: `${ranking.name}（${ranking.verifiedAt} 复核）`,
    description: `${ranking.intro} 评分口径：能力 30%、中文 25%、免费额度 20%、上手 15%、生态 10%，共 ${list.length} 款，复核日期 ${ranking.verifiedAt}。`,
    active: "rankings",
    body,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "ItemList",
          name: ranking.name,
          url: `${SITE.domain}/rankings/${ranking.slug}/`,
          itemListElement: list.map((t, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: t.name,
            url: `${SITE.domain}/tools/${t.slug}/`
          }))
        },
        {
          "@type": "FAQPage",
          mainEntity: rankingFaq.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a }
          }))
        }
      ]
    }
  });
};

/* --------------------------------------------------------------- 专题 */
export const topicsIndex = (ctx) => {
  const body = `
${phero({
  crumbItems: [{ label: "首页", href: "../" }, { label: "AI 专题" }],
  title: "AI 专题：把一个产品讲透",
  sub: "把一个产品讲透：它到底强在哪、适合谁、和同类怎么选、有哪些可以直接照做的玩法。",
  stats: [{ value: ctx.topics.length, label: "个专题" }]
})}

<section class="section section--tight">
  <div class="wrap-wide">
    <div class="card-grid">
      ${ctx.topics
        .map((t) =>
          summaryCard(
            `../topics/${t.slug}/`,
            t.kicker,
            t.name,
            t.intro,
            `${t.toolSlugs.length} 个相关工具 · ${t.guideSlugs.length} 篇教程 · ${t.playbook.length} 个玩法`,
            "进入专题 →"
          )
        )
        .join("\n      ")}
    </div>
  </div>
</section>`;

  return page(ctx, "topics/index.html", {
    jsonLd: pageJsonLd({
      path: "topics/index.html",
      name: "AI 专题",
      description: "按产品做专题：豆包、DeepSeek、ChatGPT、即梦 AI。每个专题聚合工具介绍、上手教程、可直接照做的玩法、同类对比与常见问题。",
      crumbs: [["首页", "/"], ["专题", "/topics/"]]
    }),
    title: "AI 专题：豆包、DeepSeek、ChatGPT、即梦逐个讲透",
    description: "按产品做专题：豆包、DeepSeek、ChatGPT、即梦 AI。每个专题聚合工具介绍、上手教程、可直接照做的玩法、同类对比与常见问题。",
    active: "topics",
    body
  });
};

export const topicDetail = (ctx, topic) => {
  const tools = topic.toolSlugs.map((s) => ctx.toolMap[s]).filter(Boolean);
  const guides = topic.guideSlugs.map((s) => ctx.articles.find((a) => a.slug === s)).filter(Boolean);

  const body = `
${phero({
  crumbItems: [{ label: "首页", href: "../../" }, { label: "AI 专题", href: "../../topics/" }, { label: topic.product }],
  title: topic.name,
  sub: topic.intro,
  chips: [
    `<span class="chip">${esc(topic.vendor)}</span>`,
    `<span class="chip">相关工具 ${tools.length}</span>`,
    `<span class="chip">教程 ${guides.length} 篇</span>`
  ],
  stats: [{ value: topic.playbook.length, label: "个可直接照做的玩法" }]
})}

<section class="section section--tight">
  <div class="wrap-wide topic-grid">
    <div class="topic-main">
      <h2>为什么值得单独开一个专题</h2>
      <ul class="tick-list">
        ${topic.why.map((w) => `<li>${esc(w)}</li>`).join("\n        ")}
      </ul>

      <h2>可以直接照做的玩法</h2>
      <div class="play-list">
        ${topic.playbook
          .map(
            (p, i) => `<div class="play-item">
          <span class="play-item__no">${String(i + 1).padStart(2, "0")}</span>
          <div>
            <p class="play-item__t">${esc(p.title)}</p>
            <p class="play-item__d">${esc(p.desc)}</p>
          </div>
        </div>`
          )
          .join("\n        ")}
      </div>

      <h2>和同类怎么选</h2>
      <div class="compare-list">
        ${topic.compare
          .map(
            (c) => `<div class="compare-row">
          <span class="compare-row__k">${esc(c.target)}</span>
          <span class="compare-row__v">${esc(c.verdict)}</span>
        </div>`
          )
          .join("\n        ")}
      </div>

      <h2>常见问题</h2>
      ${faqList(topic.faq)}
    </div>

    <aside class="detail-aside">
      <div class="aside-card">
        <p class="aside-card__t">相关工具</p>
        <ul class="aside-list">
          ${tools.map((t) => `<li><a href="../../tools/${t.slug}/">${esc(t.name)}</a><span>${esc(t.tagline)}</span></li>`).join("")}
        </ul>
      </div>
      ${
        guides.length
          ? `<div class="aside-card">
        <p class="aside-card__t">配套教程</p>
        <ul class="aside-list">
          ${guides.map((a) => `<li><a href="../../articles/${a.slug}/">${esc(a.title)}</a><span>${a.minutes} 分钟读完</span></li>`).join("")}
        </ul>
      </div>`
          : ""
      }
      <div class="aside-card">
        <p class="aside-card__t">其他专题</p>
        <ul class="aside-list">
          ${ctx.topics
            .filter((t) => t.slug !== topic.slug)
            .map((t) => `<li><a href="../../topics/${t.slug}/">${esc(t.name)}</a></li>`)
            .join("")}
        </ul>
      </div>
    </aside>
  </div>
</section>

<section class="section section--soft">
  <div class="wrap-wide">
    ${sectionHead("相关工具卡片", "把专题里提到的工具直接看一遍。", "../../tools/", "全部工具")}
    <div class="wall">
      ${tools.map((t, i) => toolCard(t, "../../", ctx.catMap[t.category].name, i)).join("\n      ")}
    </div>
  </div>
</section>`;

  return page(ctx, `topics/${topic.slug}/index.html`, {
    jsonLd: pageJsonLd({
      path: `topics/${topic.slug}/index.html`,
      name: `${topic.name}：${topic.kicker}`,
      description: `${topic.intro.slice(0, 90)}。含相关工具、上手教程、${topic.playbook.length} 个可直接照做的玩法与同类对比。`,
      crumbs: [["首页", "/"], ["专题", "/topics/"], [topic.name, `/topics/${topic.slug}/`]]
    }),
    title: `${topic.name}：${topic.kicker}`,
    description: `${topic.intro.slice(0, 90)}。含相关工具、上手教程、${topic.playbook.length} 个可直接照做的玩法与同类对比。`,
    active: "topics",
    body
  });
};

/* --------------------------------------------------------------- 案例 */
export const casesIndex = (ctx) => {
  const scenes = [...new Set(ctx.cases.map((c) => c.scene))];
  const body = `
${phero({
  crumbItems: [{ label: "首页", href: "../" }, { label: "实操案例" }],
  title: "AI 工作流案例",
  sub: "每个案例都写四件事：传统流程、AI 怎么接进来、具体几步、预期产出。以下均为流程示例，耗时与效果需用你的真实任务验证。",
  chips: [
    `<span class="chip is-active">全部 ${ctx.cases.length}</span>`,
    ...scenes.map((s) => `<span class="chip">${esc(s)}</span>`)
  ],
  stats: [{ value: ctx.cases.length, label: "个可迁移的工作流" }, { value: scenes.length, label: "类任务场景" }]
})}

<section class="section section--tight">
  <div class="wrap-wide">
    <div class="hlist">
      ${ctx.cases
        .map((c, idx) => {
          const pool = (c.tools || []).map((s) => ctx.toolMap[s]).filter(Boolean);
          const pick = pool.length ? pool[idx % pool.length] : null;
          return hcard({
            href: `../cases/${c.slug}/`,
            coverClass: covByText(c.slug),
            glyph: c.scene.slice(0, 1),
            tag: c.scene,
            title: c.title,
            desc: c.summary,
            meta: [c.timeSaved],
            thumb: pick ? coverSrc(pick.slug, "../") : "",
            lead: idx === 0
          });
        })
        .join("\n      ")}
    </div>
  </div>
</section>`;

  return page(ctx, "cases/index.html", {
    jsonLd: pageJsonLd({
      path: "cases/index.html",
      name: "AI 工作流案例",
      description: "六类典型任务的 AI 工作流示例：朋友圈文案、文章封面、30 秒短片、周报汇总、客服问答库、访谈资料整理。写清传统流程、接入步骤、预期产出与避坑提示。",
      crumbs: [["首页", "/"], ["案例", "/cases/"]]
    }),
    title: "AI 工作流案例：文案、封面、短片、报表、客服与资料整理",
    description: "六类典型任务的 AI 工作流示例：朋友圈文案、文章封面、30 秒短片、周报汇总、客服问答库、访谈资料整理。写清传统流程、接入步骤、预期产出与避坑提示。",
    active: "cases",
    body
  });
};

export const caseDetail = (ctx, item) => {
  const tools = item.tools.map((s) => ctx.toolMap[s]).filter(Boolean);
  const others = ctx.cases.filter((c) => c.slug !== item.slug).slice(0, 3);

  const body = `
${phero({
  crumbItems: [{ label: "首页", href: "../../" }, { label: "实操案例", href: "../../cases/" }, { label: item.scene }],
  title: item.title,
  sub: item.summary,
  chips: [
    `<span class="chip">${esc(item.timeSaved)}</span>`,
    ...tools.map((t) => `<a class="chip" href="../../tools/${t.slug}/">${esc(t.name)}</a>`)
  ],
  stats: [{ value: item.workflow.length, label: "步工作流" }]
})}

<section class="section section--tight">
  <div class="wrap-wide wrap-read">
    <p class="page-note">本页为流程示例，不是实测报告；预期产出与效率目标不构成效果承诺。</p>
    <div class="case-block">
      <p class="case-block__k">目标</p>
      <p class="case-block__v">${esc(item.goal)}</p>
    </div>
    <div class="case-block case-block--before">
      <p class="case-block__k">传统方式（示例）</p>
      <p class="case-block__v">${esc(item.before)}</p>
    </div>

    <h2>AI 工作流</h2>
    <ol class="steps">
      ${item.workflow
        .map((w) => `<li><strong>${esc(w.title)} <span class="badge">${esc(w.tool)}</span></strong><p>${esc(w.detail)}</p></li>`)
        .join("\n        ")}
    </ol>

    <div class="case-block case-block--result">
      <p class="case-block__k">预期产出</p>
      <p class="case-block__v">${esc(item.result)}</p>
      <p class="case-block__meta">${esc(item.timeSaved)}</p>
    </div>

    <h2>容易踩的坑</h2>
    <ul class="tick-list">
      ${item.tips.map((t) => `<li>${esc(t)}</li>`).join("\n      ")}
    </ul>

    <h2>用到的工具</h2>
    <div class="wall">
      ${tools.map((t, i) => toolCard(t, "../../", ctx.catMap[t.category].name, i)).join("\n      ")}
    </div>
  </div>
</section>

<section class="section section--soft">
  <div class="wrap-wide">
    ${sectionHead("其他案例", "同一个思路可以迁移到别的任务上。", "../../cases/", "全部案例")}
    <div class="hlist">
      ${others
        .map((c) => {
          const first = (c.tools || []).map((s) => ctx.toolMap[s]).filter(Boolean)[0];
          return hcard({
            href: `../../cases/${c.slug}/`,
            coverClass: covByText(c.slug),
            glyph: c.scene.slice(0, 1),
            tag: c.scene,
            title: c.title,
            desc: c.summary,
            meta: [c.timeSaved],
            thumb: first ? coverSrc(first.slug, "../../") : ""
          });
        })
        .join("\n      ")}
    </div>
  </div>
</section>`;

  return page(ctx, `cases/${item.slug}/index.html`, {
    title: item.title,
    description: item.summary,
    active: "cases",
    ogType: "article",
    body,
    jsonLd: pageJsonLd({
      path: `cases/${item.slug}/index.html`,
      name: item.title,
      description: item.summary,
      crumbs: [["首页", "/"], ["案例", "/cases/"], [item.title, `/cases/${item.slug}/`]]
    })
  });
};

/* ----------------------------------------------------------- 在线工具 */
export const onlineIndex = (ctx) => {
  const body = `
${phero({
  crumbItems: [{ label: "首页", href: "../" }, { label: "在线工具" }],
  title: "在线工具",
  sub: "不用登录、不用安装，打开就能用。所有计算都在你的浏览器里完成，输入内容不上传服务器。",
  stats: [{ value: ctx.onlineTools.length, label: "个工具" }, { value: "0", label: "次上传请求" }]
})}

<section class="section section--tight">
  <div class="wrap-wide">
    ${sectionHead("全部工具", "全部在浏览器里跑，断网也能用。", "", "")}
    <div class="ogrid">
      ${ctx.onlineTools
        .map((t) => ocard(t, "../", "office"))
        .join("\n      ")}
    </div>

    <div class="tool-howto">
      <h2>这些工具怎么用</h2>
      <ol class="steps">
        <li><strong>挑一个工具</strong><p>不知道用什么就先开「AI 工具选择器」，回答四个问题，它会把全库工具缩到 3 个。</p></li>
        <li><strong>填表，点生成结果</strong><p>提示词类工具不需要注册，左边填完点按钮，右边出可复制的整段提示词。</p></li>
        <li><strong>复制到模型里跑</strong><p>结果框右上角有「复制结果」，粘到豆包、即梦、可灵或任意 AI 里执行；效果不理想就回来改一个变量再生成。</p></li>
      </ol>
      <p class="page-note">所有输入只存在当前页面，刷新即清空，不上传服务器、不写 Cookie、不需要登录。工具规则固定在页面代码里，输出来自固定模板，不调用任何模型接口。</p>
    </div>
  </div>
</section>`;

  return page(ctx, "online/index.html", {
    jsonLd: pageJsonLd({
      path: "online/index.html",
      name: "在线 AI 小工具",
      description: "5 个可直接用的在线 AI 小工具：AI 工具选择器、绘画提示词生成器、视频提示词生成器、短剧分镜生成器、Excel 公式提示词生成器。纯前端本地运行，无需登录。",
      crumbs: [["首页", "/"], ["在线工具", "/online/"]]
    }),
    title: "在线 AI 小工具：选择器、提示词生成器、分镜与公式",
    description: "5 个可直接用的在线 AI 小工具：AI 工具选择器、绘画提示词生成器、视频提示词生成器、短剧分镜生成器、Excel 公式提示词生成器。纯前端本地运行，无需登录。",
    active: "online",
    body
  });
};

export const onlineDetail = (ctx, tool) => {
  const body = `
${phero({
  crumbItems: [{ label: "首页", href: "../../" }, { label: "在线工具", href: "../../online/" }, { label: tool.name }],
  title: tool.name,
  sub: tool.tagline,
  chips: [
    `<span class="chip">纯前端 · 本地计算</span>`,
    `<span class="chip">无需登录</span>`,
    `<span class="chip">${esc(tool.kind)}</span>`
  ]
})}

<section class="section section--tight">
  <div class="wrap-wide">
    ${tool.form}
    ${tool.note ? `<div class="callout callout--gray online-note">${tool.note}</div>` : ""}
  </div>
</section>`;

  return page(ctx, `online/${tool.slug}/index.html`, {
    title: `${tool.name}：${tool.kind}`,
    description: `${tool.tagline} 纯前端本地运行，无需登录，输入内容不上传。`,
    active: "online",
    body,
    script: `assets/v2/js/online/${tool.slug}.js`,
    jsonLd: pageJsonLd({
      path: `online/${tool.slug}/index.html`,
      name: `${tool.name}：${tool.kind}`,
      description: `${tool.tagline} 纯前端本地运行，无需登录，输入内容不上传。`,
      crumbs: [["首页", "/"], ["在线工具", "/online/"], [tool.name, `/online/${tool.slug}/`]]
    })
  });
};
