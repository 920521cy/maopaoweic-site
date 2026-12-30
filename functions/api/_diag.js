// 临时诊断端点，用于验证账号链路（用完即删）
import { hashPassword, verifyPassword, ensureSchema, createSession, sha256Hex, newId } from "../shared/auth.js";

export async function onRequest(context) {
  const out = { ok: true, steps: [] };
  const { env } = context;
  const stamp = Date.now();

  const run = async (label, fn) => {
    const start = Date.now();
    try {
      const value = await fn();
      out.steps.push({ label, ms: Date.now() - start, value: value === undefined ? null : value });
      return { ok: true, value };
    } catch (error) {
      out.steps.push({ label, ms: Date.now() - start, error: String((error && error.message) || error) });
      return { ok: false };
    }
  };

  await run("ensureSchema", () => ensureSchema(env));

  const hashed = await run("hashPassword", async () => {
    const hash = await hashPassword("probe-pass-123");
    return hash.split("$").slice(0, 2).join("$");
  });

  if (hashed.ok) {
    const hash = await hashPassword("probe-pass-123");
    await run("verifyPassword", () => verifyPassword("probe-pass-123", hash));
    await run("verifyPassword-wrong", async () => (await verifyPassword("wrong-pass", hash)) === false);
  }

  const userId = newId("u_probe");
  await run("insert-probe-user", () =>
    env.DB.prepare(
      "INSERT INTO users (id, email, password_hash, points, created_at) VALUES (?, ?, ?, 0, ?)"
    ).bind(userId, `probe-${stamp}@example.invalid`, "pbkdf2$100000$x$y", new Date().toISOString()).run()
  );

  await run("create-session", async () => {
    const fakeRequest = new Request("https://maopaoweic.top/api/auth/login", {
      headers: { "user-agent": "diag" }
    });
    const { token, expiresAt } = await createSession(env, fakeRequest, userId);
    return { tokenLength: token.length, expiresAt, tokenHash: await sha256Hex(token) };
  });

  await run("ledger-insert", () =>
    env.DB.prepare(
      "INSERT INTO points_ledger (id, user_id, delta, balance_after, reason, created_at) VALUES (?, ?, ?, ?, ?, ?)"
    ).bind(newId("l_probe"), userId, 100, 100, "diag", new Date().toISOString()).run()
  );

  await run("code-insert", async () =>
    env.DB.prepare(
      "INSERT INTO points_codes (id, code_hash, code_mask, points, status, batch, created_at) VALUES (?, ?, ?, ?, 'available', 'diag', ?)"
    ).bind(newId("c_probe"), await sha256Hex(`MPVC-PROB-${stamp}`), "PROBE", 10, new Date().toISOString()).run()
  );

  await run("cleanup", () =>
    env.DB.batch([
      env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(userId),
      env.DB.prepare("DELETE FROM points_ledger WHERE user_id = ?").bind(userId),
      env.DB.prepare("DELETE FROM points_codes WHERE batch = 'diag'"),
      env.DB.prepare("DELETE FROM users WHERE id = ?").bind(userId)
    ])
  );

  return new Response(JSON.stringify(out, null, 2), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}
