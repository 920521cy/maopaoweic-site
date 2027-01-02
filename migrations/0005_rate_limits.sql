-- 认证接口的按 IP 固定窗口限流（第 12 批）
-- 每行一个 bucket（<ip>|<路径>），窗口切换时由 UPSERT 把计数重置为 1。
-- 只记录计数，不存原始 IP 之外的任何请求内容；表异常时中间件 fail-open 放行。

CREATE TABLE IF NOT EXISTS rate_limits (
  bucket TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  count INTEGER NOT NULL DEFAULT 0
);
