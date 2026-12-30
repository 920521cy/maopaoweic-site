import { json } from "../../shared/api-response.js";
import {
  guardWrite,
  hashPassword,
  newId,
  sessionCookie,
  createSession,
  readJsonBody,
  ensureSchema
} from "../../shared/auth.js";

// RFC 允许的字符集做个保守子集：不接中文域名、不接带引号的地址
const EMAIL_RE = /^[a-z0-9._%+-]{1,64}@(?:[a-z0-9-]{1,63}\.){1,4}[a-z]{2,20}$/;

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
  const nickname = String(parsed.data.nickname || "").trim().slice(0, 20);

  if (!EMAIL_RE.test(email)) {
    return json({ ok: false, message: "邮箱格式不对" }, { status: 400 });
  }

  if (password.length < 8 || password.length > 72) {
    return json({ ok: false, message: "密码长度需 8-72 位" }, { status: 400 });
  }

  if (!/[a-z]/i.test(password) || !/\d/.test(password)) {
    return json({ ok: false, message: "密码要同时包含字母和数字" }, { status: 400 });
  }

  const exists = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();

  if (exists) {
    return json({ ok: false, message: "这个邮箱已经注册过，直接登录即可" }, { status: 409 });
  }

  const now = new Date().toISOString();
  const userId = newId("u");
  const passwordHash = await hashPassword(password);

  try {
    await env.DB.prepare(
      "INSERT INTO users (id, email, nickname, password_hash, points, status, created_at) VALUES (?, ?, ?, ?, 0, 'active', ?)"
    ).bind(userId, email, nickname || null, passwordHash, now).run();
  } catch (error) {
    // 并发注册时唯一索引会抛错，给同一句提示，不区分内部原因
    if (/UNIQUE/i.test(String(error?.message || ""))) {
      return json({ ok: false, message: "这个邮箱已经注册过，直接登录即可" }, { status: 409 });
    }
    return json({ ok: false, message: "注册失败，请稍后再试" }, { status: 500 });
  }

  const { token, expiresAt } = await createSession(env, context.request, userId);

  return json({
    ok: true,
    user: { id: userId, email, nickname: nickname || null, points: 0 },
    expiresAt
  }, { headers: { "Set-Cookie": sessionCookie(token) } });
}
