// 站点常量与通用工具函数（零依赖）
export const SITE = {
  name: "冒泡维C",
  tagline: "AI 工具导航与实践平台",
  domain: "https://maopaoweic.top",
  desc: "收录国内外主流 AI 工具，每个都写清定位、上手步骤、免费额度与替代方案，附教程、榜单与可直接用的在线小工具。",
  wechat: "Lg101369",
  payUrl: "https://pay.ldxp.cn/shop/TYZ9LG9R",
  since: 2026
};

export const WEIGHTS = {
  capability: 0.3,
  chinese: 0.25,
  free: 0.2,
  ease: 0.15,
  ecosystem: 0.1
};

export const WEIGHT_LABEL = [
  { key: "capability", name: "能力上限", w: 30, desc: "同类里能做到什么程度：1 只做一件事，3 覆盖主流场景，5 属于第一梯队" },
  { key: "chinese", name: "中文可用性", w: 25, desc: "1 需要额外网络条件且无中文，3 有中文界面，5 中文原生、表达自然" },
  { key: "free", name: "免费额度", w: 20, desc: "1 没有免费档，3 有额度但很紧，5 长期免费足够日常使用" },
  { key: "ease", name: "上手难度", w: 15, desc: "1 需要部署或配置，3 注册即用但有门槛，5 打开就能用" },
  { key: "ecosystem", name: "生态与稳定", w: 10, desc: "1 小众易停服，3 有社区，5 大厂或开放 API、插件生态完善" }
];

/** HTML 转义 */
export const esc = (s = "") =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** 文本截断（按字符） */
export const cut = (s = "", n = 60) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

/** 日期 2026-12-18 → 2026 年 12 月 18 日 */
export const cnDate = (iso) => {
  const [y, m, d] = String(iso).split("-");
  return `${y} 年 ${Number(m)} 月 ${Number(d)} 日`;
};

/** 加权总分，保留 1 位 */
export const totalScore = (score) =>
  Math.round(
    Object.keys(WEIGHTS).reduce((sum, key) => sum + (score[key] || 0) * WEIGHTS[key], 0) * 10
  ) / 10;

// 全站统一榜单次序：总分 → 中文可用性 → 免费额度 → 上手难度 → 名称。
// 名称只用于保证完全同分时构建稳定，不改变评分口径。
export const compareTools = (a, b) =>
  totalScore(b.score) - totalScore(a.score) ||
  b.score.chinese - a.score.chinese ||
  b.score.free - a.score.free ||
  b.score.ease - a.score.ease ||
  a.name.localeCompare(b.name, "zh");

/** 评分条宽度百分比 */
export const scoreBar = (score) => Math.max(4, Math.round((totalScore(score) / 5) * 100));

/** 阅读时长（中文按 350 字/分钟） */
export const readingTime = (text) => Math.max(1, Math.round(text.replace(/\s/g, "").length / 350));

/** 由输出文件路径算相对前缀 */
export const baseOf = (relPath) => "../".repeat(relPath.split("/").length - 1);

export const PRICING_LABEL = {
  free: "免费",
  freemium: "免费 + 付费",
  paid: "付费"
};

export const REGION_LABEL = { cn: "国内", global: "国外" };

/** 教程类型 */
export const TYPE_LABEL = {
  basics: "基础入门",
  guide: "上手教程",
  playbook: "玩法清单"
};

export const PLATFORM_LABEL = {
  web: "网页",
  desktop: "桌面客户端",
  mobile: "手机 App",
  api: "API",
  extension: "浏览器插件",
  ide: "IDE 插件",
  "self-host": "自部署"
};

export const priceBadge = (pricing) =>
  pricing === "paid"
    ? { cls: "badge--paid", text: "付费" }
    : { cls: "badge--free", text: pricing === "free" ? "免费" : "免费可用" };
