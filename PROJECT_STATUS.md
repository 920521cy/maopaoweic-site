# maopaoweic-site 当前状态

项目定位已从「AI 服务落地页」升级为「冒泡维C · AI 工具导航与实践平台」：导航 + 教程 + 排行榜 + 专题 + 案例 + 在线工具，服务页保留为业务入口。

- 正式域名：`https://maopaoweic.top`
- 技术栈：纯 HTML / CSS / 原生 JavaScript；`src/build.mjs` 零依赖生成页面
- 页面规模：219 个生成页面（64 个工具详情、8 个分类、74 篇教程、5 个在线工具、8 个榜单 + 评分方法、4 个专题、6 个案例、24 个标签页）
- 设计系统：`assets/v2/css/{tokens,base,components,pages}.css`，品牌橙 `#F97316` + 墨黑 `#0B1220`
- 吉祥物：「VC 泡」（`src/lib/mascot.mjs`，内联 SVG，无外部图片依赖）
- 微信：`Lg101369`
- 交易：由外部自动发货平台处理

## 当前完成度

- 已生成：首页、工具库、工具详情、分类页、教程中心（全部 / 按类型 / 分页）、标签中心与 24 个标签页、排行榜与评分方法、AI 专题、实操案例、在线工具 5 个（纯前端可用）、关于、全站搜索、404、`/service/`
- 内容规模：64 个工具（每个含平台与标签字段 + 一篇上手教程）、74 篇教程（基础入门 5 / 上手教程 66 / 玩法清单 3）、24 个标签
- 已通过：`node scripts/audit-site.mjs`（HTML 资源与 CSP、SEO 基线、JSON-LD 哈希、robots/sitemap、敏感模式）、`node scripts/test-functions.mjs`
- 数据源：`src/data/*.json` + `src/content/articles/*.md`
- 视觉核验：1440 桌面 + 390 移动，关键页面均已截图检查；移动端适配 360 / 375 / 390 / 430 四档

## 内容维护脚本

- `scripts/gen-tool-guides.mjs`：按 `tools.json` 批量生成/刷新每个工具的上手教程（会覆盖 `tool-*.md`）
- `scripts/normalize-articles.mjs`：规范全部教程 front-matter（`category` / `type`）
- `scripts/fill-tool-meta.mjs`：补齐工具的 `platforms` / `tags` 字段

## 已知边界

- 未接入联盟推广位（对标站在工具页与榜单挂第二 CTA），属变现决策，等确认后再做
- 未做「近 7 天更新」动态计数，更新时间以页面核验日期为准
- 根目录遗留的旧站点页面（`login.html`、`order.html`、`products.html` 等）保留以兼容历史链接，不在新导航中露出

本站不创建订单、不处理付款、不自动发货、不显示真实卡密。商品、价格、库存、发货与售后以外部自动发货平台为准。历史商品与订单数据保留以兼容已有链接。

详细说明见 `README.md`。


