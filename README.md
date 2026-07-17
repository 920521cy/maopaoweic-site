# maopaoweic-site

冒泡维C AI Lab 的生产站点，面向中国用户介绍 AI 工具服务、自动化项目和数字服务，并引导用户前往外部自动发货平台下单。

- 正式域名：`https://maopaoweic.top`
- 技术栈：纯 HTML / CSS / JavaScript
- 部署：GitHub -> Cloudflare Pages
- 联系微信：`Lg101369`

## 当前业务边界

本站负责服务介绍、选择建议和咨询入口。商品、价格、库存、付款、发货与售后规则以外部自动发货平台页面为准。

当前保留：

- AI 服务引流首页和微信复制功能
- D1 已发布商品的历史展示接口
- 受管理员口令保护的商品草稿维护及历史数据只读查看
- 历史订单状态只读查询

已经停用：

- 本站创建订单
- 人工收款页和收款码付款
- 后台标记已支付、预留卡密、演示发货
- 用户注册、登录和用户中心

兼容页面仍保留原路径，避免历史链接直接 404，但会明确引导用户返回首页或自动发货平台。

## D1 当前用途

D1 继续保存历史商品、订单、脱敏卡密占位和后台日志表。当前生产路径只公开读取 `published` 商品；历史订单按高熵订单号只读查询；后台数据必须通过 `x-admin-key` 授权后读取。

不要在仓库中写入真实卡密、支付密钥、Token 或 `ADMIN_API_KEY`。数据库迁移仅用于保留现有结构，本次定位调整不要求修改表结构。

## 本地预览

```bash
python -m http.server 5173
```

然后访问 `http://127.0.0.1:5173/`。

## 无依赖检查

```bash
node tools/audit-site.mjs
node tools/test-functions.mjs
node --check script.js
node --check site-data.js
git diff --check
```

审计脚本会验证 HTML 本地资源、锚点、重复 ID、图片 alt、新窗口外链安全属性、关键业务链接、后台鉴权、JavaScript 语法和 Pages Functions 运行时行为。Functions 测试使用内存 D1 mock，不连接或修改真实数据库。

## Cloudflare Pages

- Framework preset：`None`
- Build command：留空
- Build output directory：`/`
- D1 binding：`DB`
- Production secret：`ADMIN_API_KEY`

Cloudflare Pages 的 Preview 环境不会自动继承 Production 的 D1 binding 和密钥。需要在分支预览中验证 `/api/products` 或后台 API 时，应为 Preview 单独配置 `DB` 和 `ADMIN_API_KEY`；未配置时 API 返回 `503` 属于预期行为，静态页面仍可使用本地展示数据。

推送前先完成本地检查。推送到 `main` 后 Cloudflare Pages 自动部署；功能分支只用于审查和预览，不应擅自改动正式域名或远端 Git 历史。

## 关键文件

- `index.html`：AI 服务引流落地页
- `style.css`：全站设计系统和响应式样式
- `script.js`：Canvas 背景、页面渲染与交互
- `functions/api/`：Cloudflare Pages Functions
- `migrations/`：D1 现有结构和演示种子
- `_headers`：安全响应头
- `_redirects`：历史路径重定向
- `tools/audit-site.mjs`：生产前静态审计
