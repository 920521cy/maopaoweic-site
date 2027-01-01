// 可复用组件片段（严格复用 styleguide 中的 class 结构）
import {
  esc,
  cut,
  cnDate,
  totalScore,
  scoreBar,
  PRICING_LABEL,
  REGION_LABEL,
  TYPE_LABEL,
  PLATFORM_LABEL,
  priceBadge
} from "./config.mjs";
import { coverSrc } from "./covers.mjs";

export const typeLabel = (type) => TYPE_LABEL[type] || "教程";
export const platformText = (list = []) => list.map((p) => PLATFORM_LABEL[p] || p).join(" / ");

const TILE = ["1", "2", "3", "4", "5", "6"];

export const tileClass = (index) => `tile--${TILE[index % TILE.length]}`;

export const regionBadge = (region) =>
  `<span class="badge ${region === "cn" ? "badge--cn" : "badge--intl"}">${REGION_LABEL[region]}</span>`;

export const priceTag = (pricing) => {
  const b = priceBadge(pricing);
  return `<span class="badge ${b.cls}">${b.text}</span>`;
};

/** 封面色系：按分类取主色，按 slug 哈希取同色系深浅，保证整墙不重复 */
const hashOf = (text) => {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) % 9973;
  return h;
};

export const coverClass = (category, slug) => {
  const variant = ["", " cov--v2", " cov--v3", " cov--v4"][hashOf(slug) % 4];
  return `cov--${category}${variant}`;
};

/** 按任意文本稳定映射到 8 套分类色板之一（教程 / 案例 / 专题的封面块用） */
const COV_KEYS = ["chat", "search", "image", "video", "audio", "office", "code", "agent"];
export const covByText = (text = "") => `cov--${COV_KEYS[hashOf(String(text)) % COV_KEYS.length]}`;

/** 工具卡片：封面 + 名称 + 定位，站内所有工具列表共用这一种形态 */
export const toolCard = (tool, base, catName, index = 0) => {
  const img = coverSrc(tool.slug, base);
  const art = img
    ? `<img class="cover-card__img" src="${img}" alt="${esc(tool.name)} 封面插画" width="768" height="1024" loading="lazy" decoding="async">`
    : `<span class="cover-card__glyph" aria-hidden="true">${esc(tool.name.slice(0, 1))}</span>`;
  return `<a class="cover-card ${coverClass(tool.category, tool.slug)}" href="${base}tools/${tool.slug}/" data-tool data-cat="${tool.category}" data-region="${tool.region}" data-price="${tool.pricing}" data-name="${esc(tool.name)} ${esc(tool.en)} ${esc(tool.tagline)}" data-cat-name="${esc(catName)}">
  <span class="cover-card__art">
    ${art}
    <span class="cover-card__cat">${esc(catName)}</span>
    <span class="cover-card__score">${totalScore(tool.score).toFixed(1)}</span>
    <span class="cover-card__name">${esc(tool.name)}</span>
  </span>
  <span class="cover-card__body">
    <span class="cover-card__desc">${esc(tool.tagline)}</span>
    <span class="cover-card__meta"><b>${PRICING_LABEL[tool.pricing]}</b> · ${REGION_LABEL[tool.region]}</span>
  </span>
</a>`;
};

/** 分类卡片 */
export const catCard = (cat, base, count) => `<a class="cat-card" href="${base}categories/${cat.slug}/">
  <span class="cat-card__icon" aria-hidden="true">${cat.icon}</span>
  <span class="cat-card__text">
    <span class="cat-card__name">${esc(cat.name)}</span>
    <span class="cat-card__count">${count} 个工具</span>
  </span>
</a>`;

/** 二级页首屏横带：面包屑 + 大标题 + 一句话 + 标签 + 统计 */
export const phero = ({ crumbItems, title, sub, chips = [], stats = [], pageno = "" }) => `<div class="phero">
  <div class="phero__in">
    ${crumbItems ? crumbs(crumbItems) : ""}
    <h1>${esc(title)}</h1>
    ${sub ? `<p class="phero__sub">${esc(sub)}</p>` : ""}
    ${chips.length ? `<div class="chips phero__chips">${chips.join("")}</div>` : ""}
    ${pageno ? `<p class="phero__pageno">${esc(pageno)}</p>` : ""}
    ${
      stats.length
        ? `<div class="phero__foot">${stats
            .map((s) => `<span class="phero__stat"><b>${esc(String(s.value))}</b>${esc(s.label)}</span>`)
            .join("")}</div>`
        : ""
    }
  </div>
</div>`;

/** 大分类卡：左侧渐变色块 + 名称 + 简介 + 关键词 */
export const bigCatCard = (cat, base, count, keywords = []) => `<a class="bigcat" href="${base}categories/${cat.slug}/">
  <span class="bigcat__cover cov--${cat.slug}">
    <span class="bigcat__glyph" aria-hidden="true">${cat.icon}</span>
    <span class="bigcat__count">${count} 个工具</span>
  </span>
  <span class="bigcat__body">
    <span class="bigcat__name">${esc(cat.name)}</span>
    <span class="bigcat__desc">${esc(cat.intro)}</span>
    ${
      keywords.length
        ? `<span class="bigcat__tags">${keywords
            .slice(0, 3)
            .map((k) => `<span>${esc(k)}</span>`)
            .join("")}</span>`
        : ""
    }
  </span>
</a>`;

/** 横排卡：封面块（分类色 + 可选工具封面图）+ 标题 + 摘要 + 元信息，教程 / 案例 / 专题共用 */
export const hcard = ({
  href,
  coverClass: cc = "cov--chat",
  glyph,
  tag,
  title,
  desc,
  meta = [],
  lead = false,
  thumb = ""
}) => `<a class="hcard${lead ? " hcard--lead" : ""}" href="${href}">
  <span class="hcard__thumb ${cc}">
    ${thumb ? `<img class="hcard__img" src="${thumb}" alt="" width="768" height="1024" loading="lazy" decoding="async">` : ""}
    ${tag ? `<span class="hcard__tag">${esc(tag)}</span>` : ""}
    ${thumb ? "" : `<span class="hcard__glyph" aria-hidden="true">${esc(glyph)}</span>`}
  </span>
  <span class="hcard__body">
    <span class="hcard__t">${esc(title)}</span>
    ${desc ? `<span class="hcard__d">${esc(desc)}</span>` : ""}
    ${
      meta.length
        ? `<span class="hcard__meta">${meta
            .map((m, i) => (i ? '<span class="sep">·</span>' : "") + `<span>${esc(m)}</span>`)
            .join("")}</span>`
        : ""
    }
  </span>
  <span class="hcard__arrow" aria-hidden="true">→</span>
</a>`;

/** 在线工具卡 */
export const ocard = (tool, base, catSlug = "office") => `<a class="ocard" href="${base}online/${tool.slug}/">
  <span class="ocard__top">
    <span class="ocard__badge cov--${catSlug}" aria-hidden="true">${esc(tool.icon || tool.name.slice(0, 1))}</span>
    <span class="ocard__t">${esc(tool.name)}</span>
  </span>
  <span class="ocard__d">${esc(tool.tagline || tool.intro || "")}</span>
  <span class="ocard__cta">直接打开 →</span>
</a>`;

/** 教程行 */
export const articleRow = (article, base) => `<a class="row-article" href="${base}articles/${article.slug}/">
  <div class="row-article__t">${esc(article.title)}</div>
  <div class="row-article__d">${esc(article.description)}</div>
  <div class="row-article__meta">
    <span class="tag-type">${esc(typeLabel(article.type))}</span>
    <span>${cnDate(article.date)}</span><span class="sep">·</span><span>${esc(article.category)}</span><span class="sep">·</span><span>${article.minutes} 分钟读完</span>
  </div>
</a>`;

/** 榜单单行 */
export const rankRow = (tool, base, rank, why) => `<a class="rank-row${rank <= 3 ? " rank-row--top" : ""}" href="${base}tools/${tool.slug}/">
  <span class="rank-no">${String(rank).padStart(2, "0")}</span>
  <span class="rank-cell">
    <span class="rank-name">${esc(tool.name)} ${regionBadge(tool.region)}</span>
    <span class="rank-why">${esc(why)}</span>
  </span>
  <span class="rank-score"><b>${totalScore(tool.score).toFixed(1)}</b><span class="score-bar"><span class="score-${Math.round(scoreBar(tool.score) / 5) * 5}"></span></span></span>
  <span class="rank-free">${esc(shortQuota(tool.freeQuota))}</span>
</a>`;

/** 榜单里的免费额度只保留第一小句，完整说明放在工具详情页 */
const shortQuota = (text = "") => {
  const first = text.split(/[，,。；;]/)[0].trim();
  return first.length > 16 ? `${first.slice(0, 15)}…` : first;
};

/** 榜单容器 */
export const rankBoard = (title, meta, rows) => `<div class="rank-board">
  <div class="rank-board__head">
    <span><b>${esc(title)}</b></span>
    <span>${esc(meta)}</span>
  </div>
${rows}
</div>`;

/** 区块标题 */
export const sectionHead = (title, sub, moreHref, moreText) => `<div class="sec-head">
  <div>
    <h2>${esc(title)}</h2>
    ${sub ? `<p class="sec-sub">${esc(sub)}</p>` : ""}
  </div>
  ${moreHref ? `<a class="more" href="${moreHref}">${esc(moreText || "查看全部")} →</a>` : ""}
</div>`;

/** 面包屑 */
export const crumbs = (items) =>
  `<nav class="crumbs" aria-label="面包屑">${items
    .map((item, i) =>
      item.href
        ? `<a href="${item.href}">${esc(item.label)}</a>${i < items.length - 1 ? '<span class="sep">/</span>' : ""}`
        : `<span>${esc(item.label)}</span>`
    )
    .join("")}</nav>`;

/** 分页 */
export const pager = (current, total, hrefOf) => {
  if (total <= 1) return "";
  const items = [];
  items.push(
    current > 1
      ? `<a href="${hrefOf(current - 1)}" rel="prev">上一页</a>`
      : `<span class="is-disabled">上一页</span>`
  );
  for (let i = 1; i <= total; i += 1) {
    items.push(i === current ? `<span class="is-current">${i}</span>` : `<a href="${hrefOf(i)}">${i}</a>`);
  }
  items.push(
    current < total ? `<a href="${hrefOf(current + 1)}" rel="next">下一页</a>` : `<span class="is-disabled">下一页</span>`
  );
  return `<nav class="pager" aria-label="翻页">${items.join("")}</nav>`;
};

/** FAQ */
export const faqList = (faq) => `<div class="faq">
${faq.map((item) => `  <details>
    <summary>${esc(item.q)}</summary>
    <p>${esc(item.a)}</p>
  </details>`).join("\n")}
</div>`;

/** 步骤 */
export const stepsList = (steps) => `<ol class="steps">
${steps.map((s) => `  <li><strong>${esc(s.t)}</strong><p>${esc(s.d)}</p></li>`).join("\n")}
</ol>`;

/** 空态 */
export const empty = (title, desc, href, text) => `<div class="empty">
  <div class="empty__t">${esc(title)}</div>
  <div class="empty__d">${esc(desc)}</div>
  ${href ? `<a class="btn btn--primary" href="${href}">${esc(text)}</a>` : ""}
</div>`;

/** 摘要卡片（专题/案例通用） */
export const summaryCard = (href, kicker, title, desc, meta, cta) => `<a class="card-sum" href="${href}">
  ${kicker ? `<span class="badge badge--brand">${esc(kicker)}</span>` : ""}
  <span class="card-sum__t">${esc(title)}</span>
  <span class="card-sum__d">${esc(desc)}</span>
  ${meta ? `<span class="card-sum__m">${esc(meta)}</span>` : ""}
  ${cta ? `<span class="card-sum__cta">${esc(cta)}</span>` : ""}
</a>`;

export { esc, cut, cnDate, totalScore, scoreBar };
