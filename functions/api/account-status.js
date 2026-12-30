import { json } from "../shared/api-response.js";
import { ensureSchema, ACCOUNT_TABLES } from "../shared/auth.js";

/**
 * 账号模块自检：只回答「表在不在」，不返回任何用户数据。
 * 第一次调用会顺手跑一遍 CREATE TABLE IF NOT EXISTS（惰性建表），
 * 让站点不必等人工在 D1 控制台粘 SQL 才能用账号功能。
 */
export async function onRequest(context) {
  const { request, env } = context;

  if (request.method !== "GET") {
    return json({ ok: false, message: "Method not allowed" }, { status: 405, headers: { Allow: "GET" } });
  }

  if (!env?.DB) {
    return json({ ok: false, ready: false, message: "D1 binding DB is not configured" }, { status: 503 });
  }

  await ensureSchema(env);

  try {
    const rows = await env.DB.prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('users', 'sessions', 'points_ledger', 'points_codes')"
    ).all();

    const present = new Set((rows?.results || []).map((row) => row.name));
    const missing = ACCOUNT_TABLES.filter((name) => !present.has(name));

    return json({
      ok: true,
      ready: missing.length === 0,
      missing
    }, { headers: { "Cache-Control": "public, max-age=30, s-maxage=60" } });
  } catch {
    return json({ ok: false, ready: false, message: "账号表检查失败" }, { status: 500 });
  }
}
