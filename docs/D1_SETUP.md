# Cloudflare D1 Setup

本文件记录 v0.3.1 阶段的 D1 人工配置步骤。当前项目只做 D1 连接检测，不做真实商品入库、支付、注册登录或卡密发放。

## 1. 创建 D1 数据库

在 Cloudflare 控制台创建一个新的 D1 数据库，用于后续保存商品、订单、卡密库存和后台操作日志。

## 2. 添加 Pages Binding

进入 Cloudflare Pages 项目：

1. 打开 `Settings`。
2. 找到 `Bindings`。
3. 添加 D1 database binding。
4. Binding name 必须填写：`DB`。
5. 选择刚创建的 D1 数据库。

`functions/api/db-health.js` 会读取 `context.env.DB`，所以 binding 名称必须保持一致。

## 3. 应用初始迁移

将项目中的 SQL 文件应用到 D1：

```text
migrations/0001_initial.sql
```

该迁移会创建以下表：

- `products`
- `orders`
- `card_keys`
- `admin_logs`

迁移文件不包含真实数据，也不包含密钥。

## 4. 部署后检查

部署完成并绑定 D1 后，访问：

```text
https://maopaoweic.top/api/db-health
```

预期返回：

```json
{
  "ok": true,
  "service": "maopaoweic-site-db",
  "version": "v0.3.1",
  "message": "D1 is connected"
}
```

如果尚未绑定 D1，接口会返回 `503` 和 `D1 binding DB is not configured`。

## 5. 配置后台管理密钥

v0.6.0 开始，所有 `/api/admin/*` 后台接口都需要请求头 `x-admin-key`。服务端会读取 Cloudflare Pages 环境变量 `ADMIN_API_KEY` 进行校验。

在 Cloudflare Pages 项目中配置：

1. 打开 `Settings`。
2. 进入 `Environment variables`。
3. 新增变量：

```text
ADMIN_API_KEY=change-me-in-cloudflare
```

这里的值只是示例，不要提交或公开真实后台口令。配置完成后需要重新部署 Pages，新的环境变量才会在 Functions 中生效。

## 6. 账号与积分模块（2026-12-30 起）

第 7 批新增 4 张表，迁移文件为 `migrations/0004_users_points.sql`：

- `users`：邮箱、PBKDF2 派生后的密码、积分余额、登录失败计数与锁定时间
- `sessions`：会话（只存 token 的 SHA-256，不存明文 token）
- `points_ledger`：积分流水，每次变动一条，含变动后余额
- `points_codes`：积分卡密，只存 SHA-256 与后 6 位掩码

**不需要手工执行 SQL**：`functions/shared/auth.js` 里有惰性建表（`CREATE TABLE IF NOT EXISTS`），
每个 Functions 实例首次调用时会自动补齐。也可以显式触发一次：

```text
GET https://maopaoweic.top/api/account-status
```

预期返回 `{"ok":true,"ready":true,"missing":[]}`；`missing` 非空说明建表失败，需要到 D1 控制台手工执行迁移文件。

### 生成卡密（后台接口，需要 ADMIN_API_KEY）

```bash
curl -X POST https://maopaoweic.top/api/admin/points-codes \
  -H "content-type: application/json" \
  -H "x-admin-key: <你的 ADMIN_API_KEY>" \
  -d '{"count":10,"points":100,"batch":"2026-12-30"}'
```

返回体里的 `codes` 是**唯一一次**能看到明文的地方，服务端只留哈希，丢了只能作废重发。

查库存：

```text
GET https://maopaoweic.top/api/admin/points-codes
```

### 账号接口一览

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/api/auth/register` | 邮箱 + 密码注册，成功后直接下发会话 Cookie |
| POST | `/api/auth/login` | 登录，连续失败 8 次锁 15 分钟 |
| POST | `/api/auth/logout` | 退出并清 Cookie |
| GET | `/api/auth/me` | 当前用户；未登录返回 `user: null` |
| GET | `/api/points/ledger` | 最近 20 条积分流水（需登录） |
| POST | `/api/redeem` | 卡密兑换积分（需登录） |

### 账号模块的约束

- 只接受 `Content-Type: application/json`，并要求同源 `Origin`，跨站表单拿不到接口；
- 会话 Cookie 为 `HttpOnly; Secure; SameSite=Lax`，有效期 30 天；
- 密码不入库明文，PBKDF2-HMAC-SHA256 100000 轮（Cloudflare Workers 的 WebCrypto 对 PBKDF2 轮数有 100000 硬上限，超过会直接抛 `Pbkdf2 failed`，因此取平台允许的最大值）；
- 积分**暂无可消耗入口**（本站不代跑模型），页面上明确写了这一点，不虚构「生成额度」。
