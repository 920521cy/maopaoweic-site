// 创作工作台（对标 koko.quantv.com 的工作台外壳）
// 只做界面与提示词整理：不调用任何模型，不承诺生成能力。
import { renderPage, pageJsonLd } from "./layout.mjs";
import { esc, cut } from "./config.mjs";
import { coverSrc } from "./covers.mjs";

// 侧栏：真实可去的入口才给链接，未开放的用 span 标注「第二批」
const SIDE_ITEMS = [
  { icon: "⌂", label: "工作台", href: "./", active: true },
  { icon: "▤", label: "工具库", href: "../tools/" },
  { icon: "图", label: "图像生成", href: "../categories/image/" },
  { icon: "视", label: "视频生成", href: "../categories/video/" },
  { icon: "⚙", label: "在线工具", href: "../online/" },
  { icon: "✎", label: "上手教程", href: "../articles/" },
  { icon: "★", label: "排行榜", href: "../rankings/" },
  { icon: "▦", label: "实操案例", href: "../cases/" },
  { icon: "◎", label: "我的资产", locked: true, tag: "待开放" },
  { icon: "◫", label: "我的作品", locked: true, tag: "待开放" },
  { icon: "✉", label: "意见反馈", href: "../about/#contact" }
];

// 应用卡：全部指向已存在的工具详情页，标题写场景，副标题用真实 tagline
const APP_CARDS = [
  { scene: "视频创作", slug: "kling" },
  { scene: "图片生成", slug: "jimeng" },
  { scene: "图片编辑", slug: "meitu-design" },
  { scene: "电商套图", slug: "liblibai" },
  { scene: "海报设计", slug: "gaoding" },
  { scene: "商品详情", slug: "canva" },
  { scene: "风格参考", slug: "midjourney" },
  { scene: "配音配乐", slug: "fish-audio" }
];

const side = () => `<aside class="app-side" id="app-side">
      <div class="app-side__head">
        <a class="app-brand" href="../" aria-label="冒泡维C 首页">
          <span class="app-brand__mark" aria-hidden="true">VC</span>
          <span class="app-brand__text">冒泡维C<em>创作工作台</em></span>
        </a>
        <button class="app-side__toggle" type="button" data-side-toggle aria-expanded="true" aria-controls="app-side" aria-label="折叠侧栏">
          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M12 4 6 10l6 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
      </div>
      <nav class="app-nav" aria-label="工作台导航">
${SIDE_ITEMS.map((item) =>
  item.locked
    ? `        <span class="app-nav__item is-locked" aria-disabled="true"><i aria-hidden="true">${item.icon}</i><span>${esc(item.label)}</span><span class="app-nav__tag">${esc(item.tag)}</span></span>`
    : `        <a class="app-nav__item${item.active ? " is-active" : ""}" href="${item.href}"${item.active ? ' aria-current="page"' : ""}><i aria-hidden="true">${item.icon}</i><span>${esc(item.label)}</span>${item.active ? "" : '<span class="app-nav__arrow" aria-hidden="true">›</span>'}</a>`
).join("\n")}
      </nav>
      <div class="app-side__foot">
        <a href="../about/">使用手册</a>
        <span class="is-locked" aria-disabled="true">主题</span>
        <span class="is-locked" aria-disabled="true">通知</span>
      </div>
    </aside>`;

const topbar = () => `<header class="app-top">
        <button class="app-top__menu" type="button" data-side-toggle aria-expanded="false" aria-controls="app-side" aria-label="打开菜单">
          <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
        </button>
        <div class="app-top__right">
          <a class="app-points" href="../account/" data-app-account aria-label="账号与积分"><b data-app-points>0</b><span data-app-points-unit> 积分</span></a>
          <button class="app-top__btn" type="button" data-locked="积分商城">积分商城</button>
          <button class="app-top__btn" type="button" data-locked="会员">会员</button>
          <button class="app-top__btn" type="button" data-locked="通知">通知</button>
          <button class="app-top__btn" type="button" data-locked="设置">设置</button>
        </div>
      </header>`;

const promptCard = () => `<section class="app-prompt" aria-labelledby="prompt-title">
        <p id="prompt-title" class="app-prompt__lead">写下要做什么，工作台帮你把它整理成可直接粘贴的提示词</p>
        <div class="app-tabs">
          <div class="app-seg" role="tablist" aria-label="创作类型">
            <button class="app-seg__btn" type="button" role="tab" aria-selected="true" data-kind="video">视频创作</button>
            <button class="app-seg__btn" type="button" role="tab" aria-selected="false" data-kind="image">图片创作</button>
          </div>
          <div class="app-mini-tabs" role="tablist" aria-label="视频模式" data-frame-tabs>
            <button type="button" role="tab" aria-selected="true" data-mode="ref">参考</button>
            <button type="button" role="tab" aria-selected="false" data-mode="frame">首尾帧</button>
          </div>
        </div>

        <div class="app-slots" data-slots>
          <button class="app-slot" type="button" data-slot="image" aria-label="添加参考图">
            <span class="app-slot__plus" aria-hidden="true">＋</span>
            <span>参考图</span>
            <span class="app-slot__hint">只记文件名，不上传</span>
          </button>
          <button class="app-slot" type="button" data-slot="video" aria-label="添加参考视频">
            <span class="app-slot__plus" aria-hidden="true">＋</span>
            <span>参考视频</span>
            <span class="app-slot__hint">只记文件名，不上传</span>
          </button>
          <button class="app-slot" type="button" data-slot="audio" aria-label="添加参考音乐">
            <span class="app-slot__plus" aria-hidden="true">＋</span>
            <span>参考音乐</span>
            <span class="app-slot__hint">只记文件名，不上传</span>
          </button>
        </div>

        <div class="app-textarea-wrap">
          <textarea class="app-textarea" id="prompt" maxlength="8000" placeholder="描述画面：主体 + 动作 + 镜头 + 光线 + 风格。例如：一瓶橙汁放在木桌上，逆光，微距，镜头缓慢推近，写实质感"></textarea>
          <span class="app-count" data-count>0/8000</span>
        </div>

        <div class="app-prompt__bar">
          <button class="app-chip" type="button" data-cycle="ratio" aria-label="切换画面比例">画面比例 16:9</button>
          <button class="app-chip" type="button" data-cycle="duration" aria-label="切换时长">时长 4s</button>
          <span class="app-chip app-chip--ghost">参数会写进提示词</span>
          <span class="app-note">本站不代跑模型，复制后到工具官网粘贴</span>
          <button class="app-send" type="button" data-send aria-label="复制提示词">
            <svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4 10h10m0 0-3.6-3.6M14 10l-3.6 3.6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
        </div>
      </section>`;

const appGrid = (toolMap) => `<div class="app-sec">
        <h2>创作应用</h2>
        <a class="app-sec__more" href="../tools/">全部 ${Object.keys(toolMap).length} 个工具 →</a>
      </div>
      <div class="app-grid">
${APP_CARDS.filter((card) => toolMap[card.slug])
  .map((card) => {
    const tool = toolMap[card.slug];
    const src = coverSrc(tool.slug, "../");
    return `        <a class="app-card" href="../tools/${tool.slug}/">
          <span class="app-card__cover cov--${tool.category}" aria-hidden="true">${
      src
        ? `<img class="app-card__img" src="${src}" alt="" width="768" height="1024" loading="lazy" decoding="async">`
        : `<span class="app-card__glyph">${esc(tool.name.slice(0, 1))}</span>`
    }</span>
          <span class="app-card__body">
            <span class="app-card__title">${esc(card.scene)}</span>
            <span class="app-card__desc">${esc(tool.name)} · ${esc(cut(tool.tagline, 38))}</span>
            <span class="app-card__cta">开始创作</span>
          </span>
        </a>`;
  })
  .join("\n")}
      </div>`;

const caseStrip = (cases) => `<div class="app-sec">
        <h2>精选案例</h2>
        <a class="app-sec__more" href="../cases/">查看全部 →</a>
      </div>
      <div class="app-cases">
${cases
  .slice(0, 6)
  .map(
    (item) => `        <a class="app-case" href="../cases/${item.slug}/">
          <span class="app-case__kicker">${esc(item.scene)}</span>
          <span class="app-case__title">${esc(item.title)}</span>
          <span class="app-case__desc">${esc(cut(item.summary, 44))}</span>
        </a>`
  )
  .join("\n")}
      </div>
      <p class="app-tip"><b>先说清楚一件事：</b>这个工作台负责把想法整理成提示词、把参考素材列成清单，生成仍然在工具官网完成。账号与积分已可用——用邮箱注册，凭卡密兑换积分，积分暂时没有消耗入口；模型能力要接入 API 才会真的出图出视频。</p>`;

const tabbar = () => `<nav class="app-tabbar" aria-label="移动端导航">
        <a href="./" aria-current="page"><i aria-hidden="true">⌂</i>工作台</a>
        <a href="../tools/"><i aria-hidden="true">▤</i>工具</a>
        <a href="../online/"><i aria-hidden="true">⚙</i>在线</a>
        <a href="../articles/"><i aria-hidden="true">✎</i>教程</a>
        <span class="is-locked" aria-disabled="true"><i aria-hidden="true">◎</i>我的</span>
      </nav>`;

export function workspace(ctx) {
  const { toolMap, cases } = ctx;
  const body = `<div class="app-shell" data-app-shell>
    ${side()}
    <div class="app-main-wrap">
      ${topbar()}
      <main id="main" class="app-main">
        <div class="app-wrap">
          <h1 class="app-h1">把想做的事说清楚，<em>剩下的交给工具</em></h1>
          <p class="app-sub">冒泡维C 创作工作台 · 先整理提示词与素材，再挑一个工具去生成</p>
          ${promptCard()}
          ${appGrid(toolMap)}
          ${caseStrip(cases)}
        </div>
      </main>
      ${tabbar()}
    </div>
  </div>
  <div class="app-toast" data-toast role="status" aria-live="polite"></div>`;

  return renderPage({
    base: "../",
    path: "workspace/index.html",
    title: "创作工作台 · 提示词与素材清单",
    description:
      "冒泡维C 创作工作台：把想法整理成可直接粘贴的提示词，列出参考素材清单，再挑一个合适的 AI 工具去生成。不代跑模型，不收取费用。",
    active: "workspace",
    shell: "app",
    body,
    script: "assets/v2/js/app-shell.js",
    scripts: ["assets/v2/js/app-account.js"],
    jsonLd: pageJsonLd({
      path: "workspace/index.html",
      name: "创作工作台",
      description: "把想法整理成可直接粘贴的提示词，列出参考素材清单，再挑一个合适的 AI 工具去生成。不代跑模型，不收取费用。",
      crumbs: [["首页", "/"], ["创作工作台", "/workspace/"]]
    })
  });
}
