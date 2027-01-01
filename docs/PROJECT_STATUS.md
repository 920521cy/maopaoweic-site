# Project Status

## 项目概览

- 名称：冒泡维C AI Lab
- 正式域名：`https://maopaoweic.top`
- 定位：面向中国用户的 AI 服务展示、自动化项目介绍和外部平台引流落地页
- 技术栈：纯 HTML / CSS / JavaScript + Cloudflare Pages Functions + D1

## 生产业务

- 首页展示 AI 会员、自动化项目、网站工具和数字服务方向。
- 用户通过微信 `Lg101369` 咨询，或前往外部自动发货平台下单。
- 本站不处理新订单、付款、自动发货或真实卡密。

## 历史兼容

- `products.html` / `product.html`：保留历史商品目录，CTA 指向外部平台。
- `order.html`：仅保留历史订单状态查询。
- `payment.html` / `login.html` / `register.html` / `dashboard.html`：保留路径但功能已停用。
- D1：保留历史商品、订单、脱敏卡密占位和后台日志，不修改现有表结构。
- 后台：商品草稿仍可维护；订单和卡密相关能力只读。

## 安全约束

- `/api/admin/*` 必须通过 `x-admin-key` 授权。
- 管理员口令仅保存在 `sessionStorage`。
- 仓库不得保存真实卡密、Token、API Key、支付密钥或 `ADMIN_API_KEY`。

## 设计系统与站点结构（2027-01-01 起）

- 形态：对标 `boostmax.cn` 的浅色 AI 工具导航 —— 左侧图标导航 + 顶栏搜索 + 首页图墙首屏 + 封面卡片瀑布流（旧的暗色 + 金色工作台皮肤已整体弃用）。
- 样式真源：令牌 `assets/v2/css/tokens.css`，外壳与组件 `assets/v2/css/shell.css`，工作台独立皮肤 `assets/v2/css/app.css`。
- 首页组装：`src/lib/home-hero.mjs`（hero + 发现墙）；外壳：`src/lib/layout.mjs`；卡片与首屏横带：`src/lib/ui.mjs`；封面索引：`src/lib/covers.mjs`。
- 规模：1043 个静态页面（252 工具 / 606 教程 / 19 榜单 / 8 分类 / 24 标签 / 4 专题 / 6 案例 / 5 在线工具），全部页面带独立 SEO 与结构化数据。
- 封面：`assets/v2/img/covers/<slug>.webp`（768×1024，252 张齐全），无图自动回落分类色块；首屏拼贴 `assets/v2/img/hero-wall.webp`。
- 质量闸门：`node src/build.mjs` + `node scripts/audit-site.mjs`（9 项 PASS）+ `node scripts/test-functions.mjs`；禁止内联样式与内联脚本（CSP `style-src 'self'`）。
