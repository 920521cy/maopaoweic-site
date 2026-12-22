# 项目规则

## 项目目录

当前有效目录：

D:\projects\maopaoweic-site

旧目录：

D:\Dmaopaoweic-site

旧目录已废弃，不要使用。

---

## 项目类型

纯静态网站：

- HTML
- CSS
- JavaScript

不要引入：

- React
- Vue
- Next.js
- Node 大型框架
- npm 构建系统

保持轻量化。

---

## 站点生成方式

页面由 `src/build.mjs`（零依赖 Node ESM）生成，数据在 `src/data/*.json`，教程在 `src/content/articles/*.md`。

- 只允许 `node src/build.mjs` 这类本地生成脚本，不允许引入 npm 依赖、打包器或前端框架
- **不要手改生成的 HTML**：改模板（`src/lib/*.mjs`）或数据（`src/data/*.json`）后重新构建
- 生成后必须跑 `node scripts/audit-site.mjs`，通过才算完成
- 构建会重写 `_headers` 里首页 JSON-LD 的 CSP 哈希，不要手工改那个 sha256
- 页面里禁止出现 `<style>` 块、`style=` 属性、`on*=` 事件属性（CSP 为 `style-src 'self'`）
- 新增工具或教程只改数据源，不要复制页面文件

旧版资产 `index.html`（已改为新首页）、`style.css`、`script.js`、`site-data.js` 与 9 个业务页保留用于兼容，改版时不要删除。

---

## 部署链路

本地 Git
→ GitHub
→ Cloudflare Pages
→ maopaoweic.top

GitHub 仓库：

920521cy/maopaoweic-site

---

## Git 规则

修改前先执行：

git status

提交后执行：

git push

不要使用：

git push --force

commit message 使用中文。

---

## Cloudflare Pages

push 到 main 后：

Cloudflare Pages 会自动部署。

修改完成后：

检查：

- Pages 是否部署成功
- maopaoweic.top 是否正常打开
- 样式是否丢失
- 静态资源路径是否正确

---

## 文件规则

主要文件：

- src/build.mjs（生成器）、src/data/、src/content/
- assets/v2/css/、assets/v2/js/
- style.css、script.js（旧服务页资产，勿删）

不要随意删除：

- .git
- .gitignore
- README.md

不要修改：

- Git 历史
- remote 配置

---

## UI 风格

新站（`/`、`/tools/`、`/articles/` 等）风格：

- 白底为主，深色只出现在 Hero 与 Footer
- 品牌橙 `#F97316` 只做强调、激活态与重点数字，单屏不超过 3 处
- 主按钮用墨黑 `#0B1220`，链接用深蓝 `#0B57D0`
- 卡片式信息密度、克制的描边与阴影、移动端优先
- 一套令牌在 `assets/v2/css/tokens.css`，不在页面里写死颜色和字号

旧服务页 `/service/` 保留原深色 AI 实验室风格，不要与新站混用。

避免：

- 花哨动画
- 复杂框架
- 过度设计

---

## 工作原则

先分析再修改。

大改动前：

先说明计划。

修改后：

说明：

1. 修改了什么
2. 为什么这样改
3. 是否影响部署
4. 是否需要 git push

默认不要自动删除文件。
默认不要创建大型依赖。