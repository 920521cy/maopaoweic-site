import { json } from "../../shared/api-response.js";
import {
  guardWrite,
  verifyPassword,
  hashPassword,
  sessionCookie,
  createSession,
  readJsonBody,
  ensureSchema,
  MAX_AUTH_FAILED,
  AUTH_LOCK_MS
} from "../../shared/auth.js";

export async function onRequest(context) {
  const guard = guardWrite(context);
  if (guard) return guard;

  const { env } = context;

  if (!env?.DB) {
    return json({ ok: false, message: "账号服务未配置" }, { status: 503 });
  }

  const parsed = await readJsonBody(context.request);
  if (parsed.error) return parsed.error;

  if (!(await ensureSchema(env))) {
    return json({ ok: false, message: "账号表还没建好，请稍后再试" }, { status: 503 });
  }

  const email = String(parsed.data.email || "").trim().toLowerCase();
  const password = String(parsed.data.password || "");

  if (!email || !password || password.length > 72) {
    return json({ ok: false, message: "邮箱或密码不对" }, { status: 401 });
  }

  const row = await env.DB.prepare(
    "SELECT id, email, nickname, password_hash, points, status, failed_count, locked_until FROM users WHERE email = ?"
  ).bind(email).first();

  if (!row) {
    // 账号不存在也走一次派生，避免响应时间泄露「邮箱是否注册」
    await hashPassword(password);
    return json({ ok: false, message: "邮箱或密码不对" }, { status: 401 });
  }

  if (row.status !== "active") {
    return json({ ok: false, message: "账号已被停用，请联系站长" }, { status: 403 });
  }

  const nowIso = new Date().toISOString();

  if (row.locked_until && row.locked_until > nowIso) {
    return json({ ok: false, message: "尝试次数过多，请 15 分钟后再试" }, { status: 429 });
  }

  const passed = await verifyPassword(password, row.password_hash);

  if (!passed) {
    const failed = (Number(row.failed_count) || 0) + 1;
    const lockedUntil = failed >= MAX_AUTH_FAILED
      ? new Date(Date.now() + AUTH_LOCK_MS).toISOString()
      : null;

    await env.DB.prepare(
      "UPDATE users SET failed_count = ?, locked_until = ? WHERE id = ?"
    ).bind(failed, lockedUntil, row.id).run();

    return json({ ok: false, message: "邮箱或密码不对" }, { status: 401 });
  }

  await env.DB.prepare(
    "UPDATE users SET failed_count = 0, locked_until = NULL, last_login_at = ? WHERE id = ?"
  ).bind(nowIso, row.id).run();

  // 过期会话不会自己消失，每次登录顺手清掉这个账号的旧会话，避免表无限增长
  await env.DB.prepare(
    "DELETE FROM sessions WHERE user_id = ? AND expires_at < ?"
  ).bind(row.id, nowIso).run();

  const { token, expiresAt } = await createSession(env, context.request, row.id);

  return json({
    ok: true,
    user: {
      id: row.id,
      email: row.email,
      nickname: row.nickname || null,
      points: Number(row.points) || 0
    },
    expiresAt
  }, { headers: { "Set-Cookie": sessionCookie(token) } });
}
