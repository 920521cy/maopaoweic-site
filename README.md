# maopaoweic-site

「冒泡维C · AI 工具导航与实践平台」的生产站点。纯静态 HTML / CSS / JavaScript，零依赖 Node 脚本负责生成页面，GitHub → Cloudflare Pages 自动部署。

- 正式域名：`https://maopaoweic.top`
- 技术栈：HTML + CSS + 原生 JS；构建脚本只做字符串拼接，不引入任何依赖
- 部署：GitHub → Cloudflare Pages
- 联系微信：`Lg101369`

## 站点结构

| 路径 | 页面 | 数量 |
| --- | --- | --- |
| `/` | 首页（Hero、搜索、分类、在线工具、推荐工具、榜单、教程、入门、案例、服务入口） | 1 |
| `/tools/` | 工具库（搜索 + 分类 + 国内外 + 免费筛选） | 1 |
| `/tools/<slug>/` | 工具详情（介绍、适合谁、功能、上手步骤、优缺点、免费额度判断、替代工具、FAQ、评分明细） | 170 |
| `/categories/<slug>/` | 分类页 | 8 |
| `/online/`、`/online/<slug>/` | 在线工具（选择器、绘画提示词、视频提示词、分镜、Excel 提示词） | 6 |
| `/articles/`、`/articles/type/<type>/`、`/articles/page/<n>/`、`/articles/<slug>/` | 教程中心（全部 / 三种类型 / 分页 + 详情 + 相关文章） | 438 |
| `/rankings/`、`/rankings/method/`、`/rankings/<slug>/` | 排行榜（8 类 + 11 个场景榜）+ 评分方法 | 21 |
| `/topics/`、`/topics/<slug>/` | AI 专题（豆包 / DeepSeek / ChatGPT / 即梦） | 5 |
| `/cases/`、`/cases/<slug>/` | 实操案例 | 7 |
| `/tags/`、`/tags/<slug>/` | 标签中心（24 个标签：使用条件 / 部署形态 / 能力 / 使用方式） | 25 |
| `/about/` | 关于本站（内容来源、更新规则、评分、吉祥物、免责、隐私） | 1 |
| `/submit/` | 提交收录（收录标准、提交方式、审核与排序规则） | 1 |
| `/search/` | 全站搜索 | 1 |
| `/service/` | 原 AI 服务落地页（业务入口，保留原路径内容） | 1 |
| `/404.html` | 404 | 1 |

共 761 个生成页面（另有 `styleguide/` 组件演示页与根目录历史页面）。

## 内容与数据

内容全部来自 `src/`，页面是生成产物，**不要手改生成的 HTML**：

- `src/data/categories.json`：8 个分类
- `src/data/tools.json`：252 个工具（含评分、免费额度、上手步骤、替代工具、核验日期、支持平台、标签）
- `src/data/tags.json`：24 个标签（`slug` / `name` / `group` / `intro`）
- `src/data/topics.json`：4 个专题
- `src/data/cases.json`：6 个案例
- `src/data/rankings.json`：19 个榜单（8 个用途分类榜 + 11 个场景榜，场景榜用 `kind: "scene"` + `tools` 指定工具集合）
- `src/content/articles/*.md`：438 篇教程（front-matter 含 `category`、`type`、`tags`、`relatedTools`）

新增一个工具：在 `tools.json` 追加对象（`tags` 里的每个值必须已在 `tags.json` 定义，构建会校验）→ 跑构建，工具库、分类页、榜单、标签页、搜索索引、sitemap 会自动更新。新增教程：在 `src/content/articles/` 放一个 `.md`，`type` 取 `basics` / `guide` / `playbook`，`category` 会自动成为教程中心的筛选项。

## 本地构建与预览

```bash
node src/build.mjs          # 生成全部页面 + search-index.json + sitemap.xml + CSP 哈希
python -m http.server 5173  # 然后访问 http://127.0.0.1:5173/
```

构建会顺带做三件事：校验数据引用是否闭合（分类、替代工具、专题与教程引用）、重写 `_headers` 里首页 JSON-LD 的 CSP 哈希、按模板生成 `/service/`。

搜索与工具筛选依赖 `fetch`，用 `file://` 直接打开页面时浏览器会拦截，请走本地 http 服务。

## 无依赖检查

```bash
node scripts/audit-site.mjs      # 生产前静态审计（HTML/JS/SEO/CSP/业务约束）
node scripts/test-functions.mjs  # Pages Functions 运行测试（内存 D1 mock）
node --check script.js
git diff --check
```

审计覆盖：本地资源是否缺失、锚点是否存在、重复 id、`img` 的 alt、`target=_blank` 的 `noopener noreferrer`、是否出现内联 `<style>` / `style=` / `on*=`（CSP `style-src 'self'`）、非 JSON-LD 内联脚本、首页业务信息（微信、自动发货链接、canonical、og:image）、JSON-LD 的 CSP 哈希、robots 与 sitemap 规则、明文密钥模式。

## 设计系统

- `assets/v2/css/tokens.css`：颜色、字号、间距、圆角、阴影、断点
- `assets/v2/css/base.css`：排版、容器（1120 / 760 / 960）、区块
- `assets/v2/css/components.css`：Header、抽屉、按钮、Hero、搜索、分类卡、工具卡、教程行、排行榜、Footer、面包屑、步骤、FAQ
- `assets/v2/css/pages.css`：工具详情、筛选条、在线工具、专题、案例、搜索、关于等页面级样式
- `assets/v2/js/site.js`：抽屉、搜索联想、复制、年份
- `src/lib/mascot.mjs`：吉祥物「VC 泡」内联 SVG（首页 Hero、404、关于页引用）
- `styleguide/index.html`：组件与令牌演示页（`noindex`）

品牌橙 `#F97316`、墨黑 `#0B1220`；主按钮用墨黑，橙色只做强调，深色只出现在 Hero 与 Footer。

## 旧版业务页面

`style.css`、`script.js`、`site-data.js`、`login/register/dashboard/order/payment/product/products/admin/privacy/terms` 等页面保留原样，用于兼容历史链接：

- 本站不创建订单、不处理付款、不自动发货
- 商品、价格、发货与售后以外部自动发货平台为准
- 首页不再直接暴露后台入口，历史页面仍在

## Cloudflare Pages

- Framework preset：`None`
- Build command：留空（页面已提交，无需云端构建）
- Build output directory：`/`
- D1 binding：`DB`
- Production secret：`ADMIN_API_KEY`

推送前先完成本地检查。推送到 `main` 后自动部署；功能分支只用于预览，不要改动正式域名或远端历史。

## 关键文件

- `src/build.mjs`：站点生成入口
- `src/lib/`：布局、组件、页面模板、Markdown 渲染、在线工具
- `src/data/`、`src/content/`：内容源
- `assets/v2/`：新站样式与交互脚本
- `index.html` 与各目录 `index.html`：生成产物
- `_headers` / `_redirects` / `robots.txt` / `sitemap.xml`：部署与 SEO 配置
- `scripts/audit-site.mjs`：生产前静态审计
- `src/legacy-home.snapshot`：旧首页快照，用于生成 `/service/`

