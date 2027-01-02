# 改版计划：视觉外壳 + 账号积分 + 全站浅色形态

> **方案变更（2027-01-01，当前有效）**：用户要求「之前的网站设计全部弃用，全站改成 `https://boostmax.cn/` 这个类型」。因此本文件第 1 批起的「暗色 + 金色 / koko 形态」已作废，`theme-dark.css` 已删除，全站改为**浅色 + 品牌蓝 + 左侧图标导航 + 图墙首屏 + 封面卡片瀑布流**的 boostmax 形态，并给 252 个工具逐个配了专属 AI 封面。下方「施工进度」中的第 1–6 批文字保留为历史归档，最新施工见文末「第 9 批 · 全站改用 boostmax 浅色形态」。
>
> 目标：`maopaoweic.top` 从「亮色 AI 工具导航站」改为「浅色 AI 工具导航与实践平台」，版式与交互尽量接近 `boostmax.cn`；账号/积分/卡密只做第二层，**不接生成模型（第三层暂不做）**。
> 依据：`D:\projects\koko-ref-study` 的实测采集（营销页 1440/390、工作台 1440/390、模型注册表 30 个模型、32 个接口）。
> 约束：CSP 为 `style-src 'self'`（禁止内联样式与内联脚本）、`font-src 'self'`（字体必须本地）；`node scripts/audit-site.mjs` 必须 8 项 PASS；不编造价格、额度与能力。

## 与旧约束的关系

此前「不新增页面类型、不改样式、不加广告位」的冻结规则**已由用户授权解除**。本计划新增页面类型（工作台）并改动设计令牌。

## 设计令牌（实测值，落到 app.css）

| 令牌 | 值 | 用途 |
|---|---|---|
| `--app-bg` | `#15171d` | 工作台主背景 |
| `--app-bg-2` | `#1c1c1c` / `#121212` | 侧栏、深色底 |
| `--app-surface` | `#1a1a1a` | 卡片底 |
| `--app-surface-2` | `#27272a` | 悬浮层、激活项 |
| `--app-line` | `#2a2f38` | 分隔线、描边 |
| `--app-text` | `#e5e7eb` | 主文字 |
| `--app-text-2` | `#a1a1aa` | 次级文字 |
| `--app-gold` | `#f5af38` | 强调色（工作台是金色，不是营销页的青色 `#12d8f1`） |
| `--app-gold-2` | `#f59e0b` | 渐变副色 |
| `--app-ink` | `#111111` | 金色/白色胶囊上的深字 |
| 圆角 | `999px` 胶囊为主，卡片 `22px`，控件 `12px` | |
| 侧栏宽 | `252px`（折叠后 `72px`） | |
| 内容列 | `1152px` | |

## 批次

### 第 1 批 · 令牌层与工作台外壳（本轮）
- 新增 `assets/v2/css/app.css`：暗色 + 金色的独立皮肤，只在 `body.app-body` 作用域内生效，**不污染现有亮色内页**
- 新增 `src/lib/pages-app.mjs`：生成 `/workspace/`（工作台：左侧栏 + 顶部条 + 提示词创作卡 + 应用卡网格 + 案例条 + 移动端底部 tab 栏）
- 新增 `assets/v2/js/app-shell.js`：侧栏折叠、字数计数、视频/图片切换、参考/首尾帧切换、素材位只读文件名、复制提示词、未开放项提示
- `layout.mjs` 增加 `shell: "app"` 分支；`build.mjs` 增加路由与 sitemap 条目；主导航加入「工作台」
- 验收：`node src/build.mjs` 通过、`node scripts/audit-site.mjs` 8 项 PASS、1440/390 两档截图无横向溢出、提示词复制可用

### 第 2 批 · 首页英雄区
- 首页首屏改为暗色大标题 + 提示词入口 + 胶囊 CTA，向下仍是亮色内容区的过渡带（或整页暗色，按第 3 批一起评估）
- 必须保留审计要求的元素：自动发货平台链接、微信号 `Lg101369`、复制微信按钮、canonical、og:image、JSON-LD（哈希自动重算）
- 验收：审计通过 + 首屏在 390px 下标题不溢出

### 第 3 批 · 全站暗色化（内页）
- `tokens.css` 增加 `[data-theme="dark"]` 一层变量，先覆盖分类 / 工具详情 / 教程 / 榜单 / 在线工具 / 案例 / 专题 / 标签 / 搜索 / 404
- 每一类页面单独核对 WCAG AA：正文 ≥4.5:1，次级文字 ≥4.5:1，大字 ≥3:1；金色 `#f5af38` 只能用于大字、图标、描边，不能压小字
- 底部保留主题开关（`localStorage` 记忆），默认暗色
- 验收：8 类页面 × 1440/390 抽查 + 对比度脚本自检

### 第 4 批 · 在线工具工作区化
- 5 个在线工具（提示词生成器、工具查找器、视频提示词、短剧提示词、Excel 公式）套进 `.app-shell`，保留原有纯前端逻辑
- 验收：功能回归（各工具输出与改造前一致）

### 第 5 批 · 审计脚本扩展
- `scripts/audit-site.mjs` 增加：工作台页面必须有 `app-body` 与 `app.css`、禁止在 app 页引用亮色组件类、对比度阈值检查、`/workspace/` 不被 robots 禁止
- 验收：新增检查项与原有 8 项同时 PASS

### 第 6 批 · 四档移动端实测
- 360 / 375 / 390 / 430 四档 × 首页、工作台、工具详情、教程、榜单、在线工具，横向溢出必须为 0
- 验收：截图留档，溢出为 0

### 第 7 批 · 第二层：账号与积分（D1）
- `migrations/` 新增 `users` / `sessions` / `points_ledger` / `card_keys` 表
- `functions/api/auth/{register,login,logout,me}.js`：邮箱 + 密码（`crypto.subtle` PBKDF2），HttpOnly Cookie 会话
- `functions/api/points/{balance,ledger}.js`、`functions/api/redeem.js`（卡密兑换积分）
- `/workspace/` 顶部积分改为真实余额；未登录显示「登录领积分」
- 验收：`scripts/test-functions.mjs` 覆盖注册/登录/兑换/越权，全部通过

### 第 8 批 · 支付与合规
- 先做卡密（人工发卡，无需支付通道），再接支付：微信/支付宝需商户号，未拿到前只做「卡密 + 人工审核」
- 隐私政策与用户协议补充：账号、积分、日志留存说明；不承诺生成能力
- 验收：下单 → 发卡 → 兑换 → 积分到账全链路演练通过

## 明确不做（本计划外）
- 真出图/出视频（缺模型 API key、预算、备案与安全评估）
- 无限画布的真渲染、学院课程内容
- 照抄对标站的图片、文案与课程

## 风险与回滚
- 每次改动只动 `src/` 与 `assets/v2/`，构建产物由 `build.mjs` 重新生成；出问题 `git checkout -- .` 即可回到 `ac9876e3`
- 全站暗色化不一次性铺开：先 `data-theme` 单点验证，再批量

## 施工进度（2026-12-30）

已完成批次：**1 / 2 / 3 / 5 / 6**，全部通过构建与审计，已推送到 `main` 并部署。

### 第 1 批 · 令牌层 + 工作台外壳 ✅
- `assets/v2/css/app.css`、`src/lib/pages-app.mjs`、`assets/v2/js/app-shell.js`、`/workspace/`
- `layout.mjs` 增加 `shell: "app"` 分支；主导航插入「工作台」

### 第 2 批 · 首页 ✅
- 首页英雄区沿用既有暗底，色温对齐工作台（金色径向光 `rgba(245,175,56,.16)`），CTA 改金色胶囊
- 内容区随全局令牌一起变暗，不再出现「上暗下亮」的拼贴

### 第 3 批 · 全站暗色 ✅（改为令牌切换，而不是逐页改样式）
- `tokens.css` 新增可切换令牌：`--surface`、`--surface-2`、`--ink-solid`、`--ink-solid-hover`、`--on-brand`、`--line-strong`、`--muted-2`
- `scripts/darkify-css.mjs` 一次性把 `base/components/pages.css` 里 64 处写死底色收敛成令牌（幂等）
- 新增 `theme-dark.css`：只覆盖令牌 + 少量组件（头部半透明、白胶囊主按钮、金底深字、代码块、进度条、页脚）
- `layout.mjs`：`<html data-theme="dark">`、引入 `theme-dark.css`、`theme-color` 统一 `#15171d`
- 亮色令牌保留，移除 `data-theme` 即可回退，不需要改任何页面

### 第 4 批 · 在线工具「工作区化」→ 决策为不做外壳迁移
- 5 个在线工具已随全局暗色统一，表单/结果面板配色与工作台一致
- 不迁到 `app` 外壳：这些页面依赖站点外壳做 SEO 与面包屑，表单脚本按 `pages.css` 结构写，迁移只换壳不提功能，收益低、回归面大

### 第 5 批 · 审计扩展 ✅
- 新增检查：`theme-dark.css` 存在与关键覆盖、7 个可切换令牌齐全、三张样式表不得再出现写死白底/深底、每个设计系统页面必须有 `data-theme="dark"` + `theme-dark.css` + `theme-color #15171d`
- 结果：9 项全部 PASS（1042 个设计系统页面接入，13 个旧壳页面单列）

### 第 6 批 · 四档实测 ✅
- `scripts/measure-dark.mjs`（自起无头 Edge，CDP 量 `scrollWidth`、`body` 底色、残留白色大块）
- 30 组页面 × 视口：横向溢出 **全部为 0**，`body` 底色 **全部 rgb(21,23,29)**，白色大块 **全部 0**
- 宽度档：360 / 375 / 390 / 430 各测首页、工具库、工具详情、教程详情、工作台
- 截图脚本改用 `scripts/capture-cdp.mjs`：`--window-size` 截图会把布局视口渲染宽约 16px 再裁切，看起来像文字被切，实际是截图方式问题（CDP 实测 padding 16px/16px，无裁切）

### 第 7、8 批 · 待你补 4 个信息再开工
账号与积分（第 7 批）已选好技术路线：D1 + 邮箱密码（PBKDF2）+ HttpOnly Cookie 会话 + 卡密兑换。开工前需要你定：

1. 登录方式：邮箱+密码（无需短信/邮件服务，能立刻做）／手机号+验证码（需要短信服务商）
2. 卡密来源：你自己生成并发（先做后台批量生成 + 手动发卡）／已有第三方卡密平台
3. 是否已有支付宝/微信商户号（没有就先只做卡密，不接支付）
4. `maopaoweic.top` 备案状态（涉及生成式 AI 相关表述能否上线）

默认方案（你不回就按这个做）：邮箱+密码 + 后台批量生成卡密 + 只做卡密不接支付。

### 第 7 批 · 账号与积分 ✅（2026-12-30）
- 迁移 `migrations/0004_users_points.sql`：`users` / `sessions` / `points_ledger` / `points_codes`，配惰性建表兜底
- 接口：`/api/auth/{register,login,logout,me}`、`/api/points/ledger`、`/api/redeem`、`/api/admin/points-codes`、`/api/account-status`
- 安全：PBKDF2-HMAC-SHA256 210k、会话只存 token 的 SHA-256、`HttpOnly; Secure; SameSite=Lax` Cookie、写请求只收 JSON + 同源 Origin、登录失败 8 次锁 15 分钟、卡密抢占带 `status='available'` 条件、加积分与写流水同 batch
- 页面：`/account/`（登录/注册/兑换/流水，noindex + no-store，不进 sitemap）与 robots 屏蔽
- 工作台顶栏改为真实余额，未登录显示「登录 / 注册」
- 测试：`scripts/test-functions.mjs` 覆盖跨站拒绝、弱密码、重复注册、锁定、过期会话、越权、卡密抢占失败、后台生成卡密，全部通过

### 第 8 批 · 合规条款 ✅ / 在线支付 ⏸（2026-12-30）
- 新增 `/terms/` 使用条款与隐私政策：账号范围、Cookie、积分与卡密规则、收集清单、删除方式、免责与适用法律；进 sitemap，页脚与关于页均加入口
- 修正关于页旧表述「本站不要求注册、不收集账号信息」——现在有可选账号，改为「浏览不需要注册；唯一例外是你主动注册的账号」
- 在线支付未做：没有微信/支付宝商户号，无法接真实收款。当前发卡链路为「站长人工收款 → 后台批量生成卡密 → 用户自助兑换」
- 上线后发现并修复一个真 bug：`PBKDF2 210000 轮` 在 Cloudflare Workers 上直接抛 `Pbkdf2 failed: iteration counts above 100000 are not supported`，导致 `/api/auth/login`、`/api/auth/register` 全 500；改为平台上限 100000 轮，并加临时诊断端点实测 hash/verify/insert/session/ledger/兑换全链路通过后删除该端点

## 第 9 批 · 全站改用 boostmax 浅色形态 ✅（2027-01-01）

用户决策：旧设计全部弃用，全站改成 `boostmax.cn` 类型；全站统一，不做「只改工具页」；252 个工具逐个配专属封面；第三层（真出图出视频）仍不做。

### 设计基座
- `tokens.css` 全量重写为浅色：品牌蓝 `#4C5BF2`、底色 `#F5F6F8`、卡片白 `#FFFFFF`、正文墨 `#0B0F19`、描边 `#E6E9EF`、热标 `#FF4D4F`、暖标 `#FF6B3D`、左导航 224px、栅格 28px、卡片圆角 14px、面板圆角 18px
- 新增 `shell.css`：左图标导航（`.rail`）+ 顶栏（`.topbar`）+ 抽屉 + 首屏图墙（`.hero-wall`）+ 搜索卡 + 胶囊行 + 封面卡（`.cover-card`）+ 横排卡（`.hcard`）+ 大分类卡（`.bigcat`）+ 二级页首屏横带（`.phero`）+ 在线工具卡（`.ocard`）+ 8 套分类色板（`cov--<cat>`）+ 各档响应式
- `layout.mjs` 重写：九项导航 + 内联 18×18 描边图标 + `rail()` / `topbar()` / `drawer()` / `footer()`；`renderPage` 去掉 `data-theme="dark"`，改引 `shell.css`，`theme-color` 改 `#F5F6F8`，正文包进 `.shell > .shell__main`
- 删除 `assets/v2/css/theme-dark.css`；审计里的「暗色主题一致性」整块替换为「浅色外壳一致性」（断言 theme-dark 不存在、shell.css 存在、五个关键令牌、不得残留旧暗色底、必须引 shell.css、theme-color 必须 `#F5F6F8`）

### 封面体系（252/252）
- 新增 `covers.mjs`：构建时扫描 `assets/v2/img/covers`，`coverSrc(slug, base)` 解析相对路径（webp 优先），无图回落分类色块 + 首字图标
- `scripts/gen-cover-jobs.mjs` 生成 252 条浅色封面提示词（分类极浅色→奶油白渐变、明亮日光、半透明亚克力 + 磨砂塑料 + 少量哑光金属、45° 等距、明确无文字/字母/数字/标志/水印/人脸），`PROPS` 按 slug hash 取 3 件道具，`LAYOUTS` 四种构图变体
- 生成：单张 `image_gen`（每次最多 6 个 request）→ `ffmpeg` 转 768×1024 webp（30–50KB）；加速路径为 2×2 四宫格一次出四张，用 `scripts/crop-grid.mjs` 四象限裁切
- 首页首屏图墙不用 84 个 DOM 色块，改为把 42 张封面用 `ffmpeg` 拼成 `assets/v2/img/hero-wall.webp`（7×6、215KB）后作 CSS 背景，并叠加白雾 + 底部渐隐

### 页面结构
- 首页：图墙首屏（logo + 副文 + 大搜索卡 + 快捷胶囊 + 分类胶囊）→ 按用途找工具（8 张大分类卡）→ 在线小工具（4 张）→ 推荐 AI 工具（10 张封面卡）→ 发现（分段控件 + 封面瀑布流）
- 二级页统一「首屏横带 + 封面瀑布流 / 横排封面卡」：工具库、工具详情、分类页、分类总览、标签、教程列表与详情、榜单三页、专题、案例、在线工具、关于、提交、搜索、404
- 页脚由深色改浅色（白底 + 上边线 + 墨色标题 + 灰链接 + hover 品牌蓝）
- 工作台 `/workspace/` 皮肤由暗色金色改浅色品牌蓝，创作应用卡接入真实工具封面
- 审计 9 项全 PASS（含新「浅色外壳一致性 · 1044 页」）

### 修掉的真实缺陷
- 瀑布流卡片描述文字溢出卡片：`.wall > * { display: block }` 特异性覆盖了 `.cover-card{display:flex}`，删掉该声明后恢复正常
- 首条强调卡在窄屏塌陷（文字被挤成竖排单字）：`.hcard--lead` 的三列规则写在媒体查询之后，覆盖了 900px 断点；补一条末尾媒体查询改为上下堆叠
- 移动端顶栏溢出（「教程」竖排、主按钮压字）：720px 以下隐藏次要胶囊、主按钮 `nowrap`
- 首页「发现」条旧文案「本周更新 222 个」与实际含义不符，改为「往下还有 222 个」

## 第 10 批 · 上线后整站巡检与修复 ✅（2027-01-02）

新增三个巡检脚本，之后每次改版都能复跑：`node scripts/check-live.mjs 14`（按 sitemap 全量取状态码与耗时）、`node scripts/check-links.mjs`（扫描全部 HTML 的本地 href/src 是否真实存在）、`node scripts/check-seo.mjs`（标题与描述长度、canonical 对齐、h1 数量、重复标题、noindex 与 sitemap 矛盾）。

巡检结果与修复：
- 线上 939 条 sitemap URL 全量 200，无死链；首页压缩后 9.2KB、工具库 27KB、`shell.css` 7.4KB，TTFB 约 1s
- 站内链接：95,572 条本地引用里 2 条指向不存在的 `/privacy`（`service/index.html`、旧 `terms.html`），改指 `/terms/#privacy`，并在 `_redirects` 补 `/privacy /terms/ 301`、`/privacy.html /terms/ 301`、`/terms.html /terms/ 301`
- **首页缺 h1**（首屏品牌名原本是 span）：改为 `<h1 class="hero-logo__name">`，视觉零变化
- 教程类型落地页 `articles/type/{basics,guide,playbook}/` 可索引却不在 sitemap：补进 sitemap（深分页保持 noindex,follow）
- 10 篇早期教程描述只有 31–44 字，重写为 55–75 字，不改事实、不加承诺
- 旧根页 `privacy.html` / `terms.html` 与 `/terms/` 重复：加 `noindex,follow`，配合上面的 301

补充工具（同日）：`node scripts/check-console.mjs scripts/console-jobs.json` 收集控制台报错与请求失败（线上 8 个关键页 0 报错）、`node scripts/check-a11y.mjs` 查图片 alt / 控件名称 / 空链接 / 重复 id（1057 页 0 问题）、`node scripts/check-functional.mjs` 跑搜索、在线工具、工作台三条主链路（3 项全 PASS）。线上响应头核对：HSTS、CSP、COOP、Permissions-Policy、nosniff、X-Frame-Options 均已到位；`/tools` 走 308 补斜杠，未知路径 404。

## 第 11 批 · 结构化数据与首屏资源 ✅（2027-01-02，云端完成未推送）

- 新增 `node scripts/check-jsonld.mjs`：全站扫 1057 个 HTML，校验 JSON 是否合法、顶层 `@context`、`@type`（允许放在 `@graph` 内）、常见类型的必填字段、`BreadcrumbList`/`ItemList` 序号连续、`FAQPage` 问答成对。结果：890 个 ld+json 块 0 解析失败，问题清零
- 新增 `pageJsonLd()` 助手（`src/lib/layout.mjs`），为原先**没有任何结构化数据**的 52 个页面补 `WebPage` + `BreadcrumbList`：关于、教程列表与三类落地页、标签索引与 25 个标签页、榜单索引与评分方法页、专题索引与 4 个专题、案例索引与 6 个案例、在线工具索引与 5 个工具、条款、工作台
- 工具详情补 `isAccessibleForFree`（按 `tools.json` 的 `pricing` 判定）；付费工具仍**不伪造 0 元价格**，只在确实有免费入口时输出 `offers`
- 首页加 `<link rel="preload" as="image" href="assets/v2/img/hero-wall.webp" fetchpriority="high">`，`renderPage` 支持 `preload` 参数
- 修校验自身两处误判：`@graph` 内节点被当成缺 `@type`、`query-input` 被当成缺 `query`
- 回归：`build` 1043 页通过，`audit-site` 9 项全 PASS，`check-jsonld` PASS

## 第 12 批 · 一致性与安全复查 ✅（2027-01-02，云端完成未推送）

### 找到并修掉的不一致
- **`/service/` 其实是旧深色首页的快照**：`src/build.mjs` 一直在把 `src/legacy-home.snapshot`（老「冒泡维C AI Lab」暗色首页）路径改写后写到 `/service/`，而这一页被 606 篇文章、关于页、404 页、账号页链接。现在改成真正的模板页 `src/lib/pages-service.mjs`：六类服务方向、五个在做方向、四步下单流程、四条边界说明、七条 FAQ 全部保留原事实，外壳换成浅色设计系统，品牌统一为「冒泡维C」，顺手补 `WebPage + BreadcrumbList + FAQPage` 结构化数据
- 服务卡第一版用 `.facts` 两列键值组件，桌面四列时中文被挤成竖排、窄屏标签折成两行；新增 `.svc-grid / .svc-card / .svc-kv` 一套样式（桌面两列、900px 以下单列且标签在上），两张实测截图复核
- 旧账号与商品占位页（`login/register/dashboard/order/payment/product/products.html`）仍写着「本站不提供用户登录」，与已经上线的 `/account/` 账号系统**直接矛盾**：全部删除并 301 到 `/account/` 或 `/service/`；`privacy.html`、`terms.html` 删掉（早已 301 到 `/terms/`）
- 实验残留页 `random-canvas.html`、`playground/cloth-test/` 删除并在 `_redirects` 补 301
- `admin.html` 是唯一保留的旧壳页面（内部只读后台，noindex + robots 禁止），把品牌名从「冒泡维C AI Lab」改回「冒泡维C」
- 短描述：404、账号页、案例 `short-video` 三处补到 40 字以上；`check-seo.mjs` 现在会直接列出问题页路径，不再只给聚合数字

### 安全复查（先审代码再改）
- 已确认做对的：PBKDF2 100000 轮 + 每次随机盐；会话表只存 token 的 SHA-256；Cookie `HttpOnly; Secure; SameSite=Lax`；`guardWrite` 要求 POST + `application/json` + 同源 Origin/Sec-Fetch-Site；管理员口令常量时间比较；兑换码先 `UPDATE ... WHERE status='available'` 抢占再批量加积分，失败回滚卡密；`_middleware` 对内部目录做解码 + 折叠 `..` 后 404
- 补上的缺口：
  - **认证接口没有按 IP 限流**（注册可被批量刷、登录可被撞库、兑换码可被高频尝试）：`_middleware` 新增固定窗口限流，登录 30 次/10 分钟、注册 5 次/10 分钟、兑换 20 次/10 分钟，超限 429 带 `Retry-After`；拿不到 `cf-connecting-ip` 或 D1 异常时 fail-open，不会把正常登录挡死
  - 过期会话从不清理，表会无限增长：登录成功时顺手 `DELETE FROM sessions WHERE user_id = ? AND expires_at < ?`
  - 新增 `migrations/0005_rate_limits.sql`，并把这 4 类限流行为写进 `scripts/test-functions.mjs`（内部路径 404、编码绕过、未超限放行、超限 429、无 IP 放行、D1 故障 fail-open）
- 保留的判断：注册接口对已存在邮箱返回 409（存在邮箱枚举），这是为了可用性做的取舍，已确认登录侧不泄露邮箱是否存在；管理员口令仍无独立限流，依赖口令长度与环境变量保管

### 回归
`build` 1044 页 · `audit-site` 9 项全 PASS · `check-jsonld` PASS · `check-seo` 0 问题（1045 页，103 个 noindex）· `check-links` 95,530 条本地引用 0 死链 · `check-a11y` 0 问题 · `test-functions` PASS

## 第 13 批：上线后实测发现 `/playground/*` 的 301 根本没生效

线上逐条取状态码时发现：`/login`、`/register`、`/dashboard`、`/order`、`/payment`、`/product(s)`、`/privacy`、`/privacy.html`、`/terms.html`、`/random-canvas` 全部 301 正确，唯独 `/playground/cloth-test` 和 `/playground/cloth-test/` 返回 404。

- 原因不是 `_redirects` 写错，而是 `_routes.json` 的 `include` 里还留着 `/playground/*`：这批 URL 被 Pages Functions 接管，`_middleware` 把它当内部路径直接 404，静态 301 规则永远轮不到执行
- 修法：从 `_routes.json` 删掉 `/playground/*`（该目录已在第 12 批删除，没有任何东西需要保护），请求重新走静态资源层，`_redirects` 的两条 301 生效
- 顺手补审计：`audit-site.mjs` 新增「`_routes.json` 的 `include` 里不允许出现仓库中已不存在的目录」检查，防止同类问题再犯；防御性条目（`/api/*`、`/tests/*`、`/.github/*`、`package.json`、`package-lock.json`、`wrangler.toml`、`.baidu-push-state.json`）本来就查不到，单独放行
- 其余线上核验结论：`/service/` 已是新模板页（22KB、无旧暗色标记）· `/terms/`、`/account/`、`/tools/` 200 · 首页 h1=`冒泡维C`、`hero-wall.webp` 带 `preload` + `fetchpriority=high` · sitemap 163KB，含 `articles/type/*` 3 条、`/service/`、`/terms/`
- 已知小差异（不修）：`/login/`、`/privacy/` 这类**带尾斜杠**的旧地址返回 404，因为 `_redirects` 静态规则的源路径必须精确匹配；历史链接里不存在这些写法，404 对 SEO 也无害
