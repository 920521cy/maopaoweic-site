// 服务说明页：把原来那张深色旧落地页（冒泡维C AI Lab）改写为新外壳下的浅色内容页，
// 文案事实全部照原页保留：不直接收款、订单由第三方自动发货平台处理、微信 Lg101369。
import { renderPage, pageJsonLd } from "./layout.mjs";
import { SITE, esc } from "./config.mjs";
import { phero, sectionHead, stepsList, faqList } from "./ui.mjs";

const DIRECTIONS = [
  {
    name: "AI 工具教程",
    kicker: "把常用 AI 工具用起来",
    who: "刚接触 AI，想把 ChatGPT、Claude、Gemini 等工具用于学习、办公和内容整理的人",
    pain: "不知道怎么提问、怎么整理资料、怎么把 AI 接入日常工作",
    deliver: "教程资料、使用路径、场景示例和注意事项"
  },
  {
    name: "AI 自动化方案",
    kicker: "把重复流程变成可执行步骤",
    who: "内容创作者、个体商家、独立开发者和需要处理重复信息流的人",
    pain: "资料收集、摘要归档、提醒通知、表格整理和跨工具同步太耗时间",
    deliver: "流程说明、节点建议、部署思路或轻量方案资料"
  },
  {
    name: "AI 绘图 / 文案辅助",
    kicker: "从想法到可用素材",
    who: "需要海报、封面、标题、详情页文案、短内容草稿的个人和小团队",
    pain: "想法零散、不会写提示词、产出不稳定、素材风格不统一",
    deliver: "提示词模板、文案框架、风格参考和操作说明"
  },
  {
    name: "视频图片处理工具",
    kicker: "轻量处理图片和视频素材",
    who: "做图文、短视频、电商素材或社媒内容，需要快速处理素材的人",
    pain: "抠图、压缩、转格式、尺寸适配、批量整理和基础增强太分散",
    deliver: "工具入口说明、使用流程、参数建议和常见限制提醒"
  },
  {
    name: "问一问选题工具",
    kicker: "把热点转成可执行选题",
    who: "做公众号、视频号、小红书、知乎问答和内容选题的人",
    pain: "热点很多但不知道怎么筛选、怎么延展标题和内容角度",
    deliver: "选题雷达思路、筛选方法、标题方向和内容结构建议"
  },
  {
    name: "闲鱼相关工具研究",
    kicker: "围绕闲鱼运营做工具探索",
    who: "研究闲鱼回复、商品信息整理、素材归档和运营辅助工具的人",
    pain: "回复重复、信息分散、商品描述难整理、手动维护成本高",
    deliver: "本地部署研究记录、工具方案说明、可行性边界和使用提醒"
  }
];

const PROJECTS = [
  {
    no: "01",
    tag: "选题雷达",
    title: "问一问热点选题雷达",
    desc: "帮助内容创作者从热点问题里筛出更适合展开的选题，减少盲目追热点和临时想标题的时间。"
  },
  {
    no: "02",
    tag: "本地研究",
    title: "闲鱼自动回复本地部署研究",
    desc: "探索如何在本地环境整理闲鱼回复话术和商品信息，让重复咨询更容易归类和复用。"
  },
  {
    no: "03",
    tag: "服务入口",
    title: "冒泡维C 网站",
    desc: "把工具导航、教程、榜单、在线小工具和这本服务说明放在同一个站里，先看清再决定要不要咨询。"
  },
  {
    no: "04",
    tag: "互动实验",
    title: "微信小游戏实验",
    desc: "用轻量页面验证互动玩法、动效体验和移动端点击手感，为后续小工具积累体验方案。"
  },
  {
    no: "05",
    tag: "工具箱",
    title: "本地 AI 工具箱方向",
    desc: "把图片处理、文案生成、资料整理和自动化脚本逐步整理成本地可用的小工具集合。"
  }
];

const STEPS = [
  { t: "第一步：选方向", d: "先看下面六类服务方向，判断你要的是教程资料、工具方案、自动化研究还是咨询判断。" },
  { t: "第二步：跳转第三方自动发货平台", d: "点「前往第三方自动发货平台」，在平台查看实际商品、价格、库存和规则。本站不创建订单。" },
  { t: "第三步：在平台下单付款", d: "按平台页面提示完成下单和付款。本站不保存你的付款信息，也不处理平台订单。" },
  { t: "第四步：取资料或加微信", d: `按平台说明获取资料；如果说明里要求沟通，或下单前拿不准，加微信 ${SITE.wechat}。` }
];

const FAQ = [
  {
    q: "这个网站是做什么的？",
    a: "这是冒泡维C 的服务说明页，用来说明 AI 服务方向、在做的东西、咨询方式和第三方自动发货平台入口。"
  },
  {
    q: "可以直接在本站下单吗？",
    a: "不可以。本站不直接收款，不创建订单。请通过页面中的第三方自动发货平台完成下单、付款和发货。"
  },
  {
    q: "不确定服务适不适合怎么办？",
    a: `先复制微信 ${SITE.wechat}，说明用途、预算、使用频率和设备环境，再判断是否需要购买。`
  },
  { q: "交付内容在哪里看？", a: "每个商品的具体交付内容以第三方自动发货平台页面为准。本站只做方向说明和咨询引导。" },
  {
    q: "是否为 OpenAI 或其它 AI 官方站点？",
    a: "不是。本站不是 OpenAI、Anthropic、Google、xAI 等官方站点，也不代表这些平台提供官方售后。"
  },
  { q: "是否承诺收益或长期有效？", a: "不承诺。AI 服务、工具能力和平台规则会变化，购买前请阅读平台商品说明并按自己的场景判断。" },
  {
    q: "本站在哪里更新内容？",
    a: "工具、教程与榜单在本站更新，核验日期写在每个工具详情页上；服务与项目方向的变化会同步更新这一页。"
  }
];

const kv = (k, v) => `<div class="svc-kv__row"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`;

export const servicePage = (ctx) => {
  const body = `
${phero({
  crumbItems: [{ label: "首页", href: "../" }, { label: "服务说明" }],
  title: "AI 服务、工具资料与自动化方案",
  sub: "本站只做介绍和引导：不直接收款，订单、付款和发货由第三方自动发货平台处理。",
  stats: [
    { value: DIRECTIONS.length, label: "个服务方向" },
    { value: PROJECTS.length, label: "个在做方向" },
    { value: SITE.wechat, label: "咨询微信" }
  ]
})}

<section class="section section--tight">
  <div class="wrap-wide">
    ${sectionHead("服务方向", "先看自己属于哪类需求，再决定直接去平台还是先加微信确认。具体商品、价格和发货规则以第三方平台页面为准。")}
    <div class="svc-grid">
      ${DIRECTIONS.map(
        (d) => `<article class="svc-card">
        <h3>${esc(d.name)}</h3>
        <p class="svc-card__kicker">${esc(d.kicker)}</p>
        <dl class="svc-kv">
          ${kv("适合谁", d.who)}
          ${kv("解决什么", d.pain)}
          ${kv("交付什么", d.deliver)}
        </dl>
        <div class="btn-row">
          <button class="btn btn--sm btn--ghost" type="button" data-copy="${SITE.wechat}">复制微信号</button>
          <a class="btn btn--sm btn--brand" href="${SITE.payUrl}" target="_blank" rel="noopener noreferrer">去平台看看</a>
        </div>
      </article>`
      ).join("\n      ")}
    </div>
  </div>
</section>

<section class="section section--tight">
  <div class="wrap-wide">
    ${sectionHead("在做的东西", "下面是有在推进的方向，不是已完成的承诺。想了解某一个，加微信说明用途再细聊。")}
    <div class="svc-grid">
      ${PROJECTS.map(
        (p) => `<article class="svc-project">
        <span class="svc-project__tag">${esc(p.no)} · ${esc(p.tag)}</span>
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.desc)}</p>
      </article>`
      ).join("\n      ")}
    </div>
  </div>
</section>

<section class="section section--tight">
  <div class="wrap-wide">
    ${sectionHead("下单流程", "网站只做介绍和引导，不直接收款。订单、付款和发货都由第三方自动发货平台处理。")}
    ${stepsList(STEPS)}
    <div class="callout">
      <p>明确要买什么之后，再进平台；具体商品名称、价格、库存、发货内容、发货时效和售后说明以平台页面为准。</p>
      <div class="btn-row">
        <a class="btn btn--brand" href="${SITE.payUrl}" target="_blank" rel="noopener noreferrer">前往第三方自动发货平台</a>
        <button class="btn btn--ghost" type="button" data-copy="${SITE.wechat}">复制微信 ${esc(SITE.wechat)}</button>
      </div>
    </div>
  </div>
</section>

<section class="section section--tight">
  <div class="wrap-wide">
    ${sectionHead("交付、售后与风险说明", "把边界写清楚，避免把本站误认为官方平台或直接收款页面。")}
    <div class="svc-grid">
      <article class="svc-project"><h3>交付说明</h3><p>资料、教程、工具说明或研究记录的具体内容，以第三方自动发货平台对应商品详情为准。</p></article>
      <article class="svc-project"><h3>售后说明</h3><p>不同服务规则不同。遇到资料获取、说明理解或适配问题，按平台说明或微信沟通处理。</p></article>
      <article class="svc-project"><h3>联系方式</h3><p>微信 ${esc(SITE.wechat)}。下单前拿不准，可以先说明用途、预算、设备环境和期望结果。</p></article>
      <article class="svc-project"><h3>风险提示</h3><p>不夸大结果，不承诺官方身份。AI 工具和第三方平台规则可能变化，本站不承诺收益，也不承诺长期不变。</p></article>
    </div>
  </div>
</section>

<section class="section section--tight">
  <div class="wrap-wide">
    ${sectionHead("常见问题", "")}
    ${faqList(FAQ)}
    <div class="callout callout--gray">
      <p>
        本站为个人 AI 服务与项目介绍页，非 OpenAI、Anthropic、Google、xAI、Claude、ChatGPT、Gemini、Grok 等官方站点。
        商品名称、价格、库存、开通规则、售后说明与发货结果以第三方自动发货平台页面为准。本站不直接收款，不保存付款信息。
      </p>
      <div class="btn-row">
        <button class="btn btn--brand" type="button" data-copy="${SITE.wechat}">复制微信 ${esc(SITE.wechat)}</button>
        <a class="btn btn--ghost" href="../about/">先看关于本站</a>
      </div>
    </div>
  </div>
</section>`;

  const jsonLd = pageJsonLd({
    path: "service/index.html",
    name: "AI 服务、工具资料与自动化方案",
    description:
      "冒泡维C 的服务说明：AI 工具教程、自动化方案、绘图与文案辅助、视频图片处理、选题工具与闲鱼工具研究六类方向，微信咨询，订单与发货由第三方自动发货平台处理。",
    crumbs: [["首页", "/"], ["服务说明", "/service/"]]
  });
  jsonLd["@graph"].push({
    "@type": "FAQPage",
    mainEntity: FAQ.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a }
    }))
  });

  return renderPage({
    base: "../",
    path: "service/index.html",
    title: "服务说明：AI 工具教程、自动化方案与咨询方式",
    description:
      "冒泡维C 的服务说明：六类 AI 服务方向、五个在做方向、下单流程与风险提示。本站不直接收款，订单与发货由第三方自动发货平台处理。",
    active: "about",
    body,
    cats: ctx.cats,
    jsonLd
  });
};
