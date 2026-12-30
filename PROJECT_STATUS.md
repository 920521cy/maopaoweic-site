# maopaoweic-site 当前状态

项目定位已从「AI 服务落地页」升级为「冒泡维C · AI 工具导航与实践平台」：导航 + 教程 + 排行榜 + 专题 + 案例 + 在线工具，服务页保留为业务入口。

- 正式域名：`https://maopaoweic.top`
- 技术栈：纯 HTML / CSS / 原生 JavaScript；`src/build.mjs` 零依赖生成页面
- 页面规模：1043 个生成页面（252 个工具详情、分类总览 + 8 个分类、606 篇教程、5 个在线工具、19 个榜单 + 评分方法、4 个专题、6 个案例、24 个标签页、提交收录页）
- 覆盖对标站：`myaizhinan.com` 的 170 个工具已 100% 覆盖（153 个同名 + 17 个别名映射到本站既有页），sitemap 937 条
- 设计系统：`assets/v2/css/{tokens,base,components,pages}.css`，令牌层可整体定明暗，**默认暗色**
- 全局暗色：`assets/v2/css/theme-dark.css`（底 `#15171d` / 面 `#1a1a1a` / 描边 `#2a2f38` / 强调金 `#f5af38`），1042 个设计系统页面全部接入；13 个旧壳页面（登录、支付、后台、旧 `style.css` 页）自带配色，不受影响
- 可切换令牌：`--surface`、`--surface-2`、`--ink-solid`、`--ink-solid-hover`、`--on-brand`、`--line-strong`、`--muted-2`；样式表不再写死白底/深底（审计会查）
- 工作台皮肤：`assets/v2/css/app.css`，只在 `body.app-body` 生效，交互在 `assets/v2/js/app-shell.js`；改版计划与进度见 `docs/REBRAND-PLAN.md`
- 账号与积分：\/account/\（noindex），邮箱+密码登录、卡密兑换积分、流水查询；接口见 \docs/D1_SETUP.md\ 第 6 节<br>- 吉祥物：「VC 泡」（`src/lib/mascot.mjs`，内联 SVG，无外部图片依赖）
- 微信：`Lg101369`
- 交易：由外部自动发货平台处理

## 当前完成度

- 已生成：首页、工具库、工具详情、分类总览与 8 个分类页、教程中心（全部 / 按类型 / 分页）、标签中心与 24 个标签页、排行榜（8 个用途分类榜 + 11 个场景榜）与评分方法、AI 专题、实操案例、在线工具 5 个（纯前端可用）、关于、提交收录、全站搜索、404、`/service/`、`/workspace/`（创作工作台）
- 内容规模：252 个工具（对标站 170 个全覆盖 + 本站独有 85 个，每个含平台与标签字段 + 一篇上手教程 + 一篇玩法清单）、606 篇教程（上手教程 252 / 玩法清单 252 / 对比选型 84 / 年度盘点 8 / 基础入门 10）
- 工具详情页含「免费额度够不够用」独立判断段（由 `freeQuota` / `price` / `pricing` 字段推导，不额外编造数据）
- 对标站根目录短路径（`/doubao/`、`/ai-tool-finder/`、`/ai-video-prompt/`、`/duanju-prompt/`、`/excel-prompt/`、`/midjourney-prompt/`）在 `_redirects` 里 301 到本站规范路径，不产生重复内容
- `src/build.mjs` 增加了孤儿目录清理：从数据里删掉工具/标签/专题后，旧目录会被自动删除，避免残留重复页面与死链（只删「目录内仅一个 index.html」的生成物）
- 首页统计：收录工具、工具分类、上手教程、近 7 天更新。**近 7 天更新为运行时计算**：`assets/v2/data/article-dates.json` 提供全部教程日期，`assets/v2/js/site.js` 在页面加载时按访问当天算，构建时间不参与
- 已通过：`node scripts/audit-site.mjs`（HTML 资源与 CSP、SEO 基线、JSON-LD 哈希、robots/sitemap、敏感模式）、`node scripts/test-functions.mjs`、`check-site.bat`
- 数据源：`src/data/*.json` + `src/content/articles/*.md`
- 视觉核验：1440 桌面 + 390 移动，关键页面均已截图检查；移动端适配 360 / 375 / 390 / 430 四档，本轮 10 个页面 × 4 档横向溢出全部为 0

## 内容维护脚本

- `scripts/gen-tool-guides.mjs`：按 `tools.json` 批量生成/刷新每个工具的上手教程（会覆盖 `tool-*.md`）
- `scripts/gen-tool-playbooks.mjs`：按分类玩法池生成每个工具的「5 个可以直接照做的玩法」（会覆盖 `use-*.md`）
- `scripts/gen-versus.mjs`：每个分类取评分前 5 的工具两两配对，生成「A 还是 B」对比文章（会覆盖 `vs-*.md`）
- `scripts/gen-cat-roundups.mjs`：按分类榜单生成 8 篇「2026 年值得用的 N 个 X 工具」（会覆盖 `roundup-*.md`）
- `scripts/normalize-articles.mjs`：规范全部教程 front-matter（`category` / `type`）
- `scripts/fill-tool-meta.mjs`：补齐工具的 `platforms` / `tags` 字段

## 已知边界

- 未接入联盟推广位（对标站在工具页与榜单挂第二 CTA），属变现决策，等确认后再做
- 工具价格与免费额度按核验日期记录，均标注「以官网为准」；部分海外工具的额度只做定性描述，不写具体数字以避免失真
- 根目录遗留的旧站点页面（`login.html`、`order.html`、`products.html` 等）保留以兼容历史链接，不在新导航中露出

本站不创建订单、不处理付款、不自动发货、不显示真实卡密。商品、价格、库存、发货与售后以外部自动发货平台为准。历史商品与订单数据保留以兼容已有链接。

详细说明见 `README.md`。
