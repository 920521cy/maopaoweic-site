# maopaoweic-site 当前状态

项目定位已从「AI 服务落地页」升级为「冒泡维C · AI 工具导航与实践平台」：导航 + 教程 + 排行榜 + 专题 + 案例 + 在线工具，服务页保留为业务入口。

- 正式域名：`https://maopaoweic.top`
- 技术栈：纯 HTML / CSS / 原生 JavaScript；`src/build.mjs` 零依赖生成页面
- 页面规模：93 个页面（40 个工具详情、8 个分类、10 篇教程、5 个在线工具、8 个榜单、4 个专题、6 个案例）
- 设计系统：`assets/v2/css/{tokens,base,components,pages}.css`，品牌橙 `#F97316` + 墨黑 `#0B1220`
- 微信：`Lg101369`
- 交易：由外部自动发货平台处理

## 当前完成度

- 已生成：首页、工具库、工具详情、分类页、教程中心（含分页）、排行榜与评分方法、AI 专题、实操案例、在线工具 5 个（纯前端可用）、关于、全站搜索、404、`/service/`
- 已通过：`node scripts/audit-site.mjs`（HTML 资源与 CSP、SEO 基线、JSON-LD 哈希、robots/sitemap、敏感模式）
- 数据源：`src/data/*.json` + `src/content/articles/*.md`
- 视觉核验：1440 桌面 + 390 移动，关键页面均已截图检查

## 边界

本站不创建订单、不处理付款、不自动发货、不显示真实卡密。商品、价格、库存、发货与售后以外部自动发货平台为准。历史商品与订单数据保留以兼容已有链接。

详细说明见 `README.md`。
