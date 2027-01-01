// 首页顶部图墙 + 「发现」卡片墙 —— 独立成模块，避免把 pages-core 撑爆
import { esc, totalScore } from "./config.mjs";
import { coverClass, toolCard } from "./ui.mjs";

const CAT_ORDER = ["chat", "search", "image", "video", "audio", "office", "code", "agent"];

/** 背景图墙：分类色块拼贴，比铺真实封面更干净，也不会抢首屏文字 */
const tiles = (cats) => {
  const list = [];
  for (let i = 0; i < 45; i += 1) {
    const cat = cats[i % cats.length];
    list.push(`<span class="${coverClass(cat.slug, `${cat.slug}-${i}`)}" aria-hidden="true"></span>`);
  }
  return list.join("\n      ");
};

const TAG_OF = { 0: "推荐", 3: "热门", 6: "上新" };

export const homeHero = (ctx) => `<section class="hero-wall" id="home">
  <div class="hero-wall__bg" aria-hidden="true">
      ${tiles(ctx.cats)}
  </div>
  <div class="hero-wall__veil" aria-hidden="true"></div>

  <div class="hero-inner">
    <div class="hero-logo">
      <span class="hero-logo__mark" aria-hidden="true">VC</span>
      <span class="hero-logo__name">冒泡维C<span class="hero-logo__tag">AI 工具导航与实践平台</span></span>
    </div>

    <p class="hero-line">
      收录 <b>${ctx.tools.length} 个</b> 主流 AI 工具，每个都写清<b>怎么开始、免费额度够不够、值不值得付费</b>。
      不堆链接，只回答你真要问的那几个问题。
    </p>

    <form class="hero-search" action="search/" method="get" role="search">
      <div class="hero-search__row">
        <input type="search" name="q" placeholder="想做什么？试试「写公众号开头」「商品图换背景」" aria-label="站内搜索">
        <button class="hero-search__submit" type="submit">搜一下 ↑</button>
      </div>
      <div class="hero-search__opts">
        <a class="opt opt--solid" href="tools/">全部工具</a>
        <a class="opt" href="rankings/">排行榜</a>
        <a class="opt" href="online/">在线工具</a>
        <a class="opt" href="articles/">上手教程</a>
        <a class="opt" href="tools/?price=free">免费能用</a>
      </div>
    </form>

    <div class="quick-row">
      ${ctx.cats
        .map(
          (cat, i) => `<a class="quick ${coverClass(cat.slug, `${cat.slug}-q`)}" href="categories/${cat.slug}/">
        <span class="quick__dot" aria-hidden="true">${cat.icon}</span>${esc(cat.name)}
        ${TAG_OF[i] ? `<span class="quick__tag${TAG_OF[i] === "热门" ? " quick__tag--hot" : ""}">${TAG_OF[i]}</span>` : ""}
      </a>`
        )
        .join("\n      ")}
    </div>
  </div>
</section>`;

/** 首页「发现」墙：8 个分类轮流取，保证一屏里不出现同类堆叠 */
const wallPick = (ctx, count) => {
  const buckets = {};
  for (const tool of ctx.tools) (buckets[tool.category] = buckets[tool.category] || []).push(tool);
  const order = CAT_ORDER.filter((c) => buckets[c]);
  for (const cat of order) buckets[cat].sort((a, b) => totalScore(b.score) - totalScore(a.score));

  const picked = [];
  let round = 0;
  while (picked.length < count && round < 12) {
    for (const cat of order) {
      if (picked.length >= count) break;
      const item = buckets[cat][round];
      if (item) picked.push(item);
    }
    round += 1;
  }
  return picked;
};

export const homeWall = (ctx) => `<section class="band band--flush" id="discover">
  <div class="band__head">
    <h2 class="band__title">发现</h2>
    <span class="band__flag">本周更新 ${ctx.freshCount} 个</span>
    <a class="band__more" href="tools/">全部 ${ctx.tools.length} 个 →</a>
  </div>

  <div class="filter-bar">
    <div class="chips">
      <a class="chip is-active" href="tools/">全部</a>
      ${ctx.cats.map((cat) => `<a class="chip" href="categories/${cat.slug}/">${esc(cat.name)}</a>`).join("\n      ")}
    </div>
    <div class="filter-bar__right">
      <a class="sort-link is-on" href="tools/">推荐</a>
      <a class="sort-link" href="tools/?sort=new">最新</a>
    </div>
  </div>

  <div class="wall">
      ${wallPick(ctx, 12)
        .map((t, i) => toolCard(t, "", ctx.catMap[t.category].name, i))
        .join("\n      ")}
  </div>
</section>`;
