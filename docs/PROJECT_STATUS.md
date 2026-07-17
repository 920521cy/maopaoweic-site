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
