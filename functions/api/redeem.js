import { json } from "../shared/api-response.js";
import { guardWrite, requireUser, sha256Hex, newId, readJsonBody, ensureSchema } from "../shared/auth.js";

export async function onRequest(context) {
  const guard = guardWrite(context);
  if (guard) return guard;

  if (!(await ensureSchema(context.env))) {
    return json({ ok: false, message: "账号表还没建好，请稍后再试" }, { status: 503 });
  }

  const auth = await requireUser(context);
  if (auth.error) return auth.error;

  const parsed = await readJsonBody(context.request);
  if (parsed.error) return parsed.error;

  const normalized = String(parsed.data.code || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase();

  if (!/^[A-Z0-9]{16}$/.test(normalized)) {
    return json({ ok: false, message: "兑换码格式不对" }, { status: 400 });
  }

  const { env } = context;
  const codeHash = await sha256Hex(normalized);

  const row = await env.DB.prepare(
    "SELECT id, points, status FROM points_codes WHERE code_hash = ?"
  ).bind(codeHash).first();

  if (!row || row.status !== "available") {
    return json({ ok: false, message: "兑换码无效或已被使用" }, { status: 409 });
  }

  const points = Number(row.points) || 0;

  if (points <= 0) {
    return json({ ok: false, message: "兑换码配置异常，请联系站长" }, { status: 409 });
  }

  const now = new Date().toISOString();

  // 先抢占：WHERE status='available' 保证同一张卡只能被一个请求用掉
  const claim = await env.DB.prepare(
    "UPDATE points_codes SET status = 'used', used_by = ?, used_at = ? WHERE id = ? AND status = 'available'"
  ).bind(auth.user.id, now, row.id).run();

  const changes = claim?.meta?.changes ?? claim?.meta?.changes_count ?? 0;

  if (changes !== 1) {
    return json({ ok: false, message: "兑换码无效或已被使用" }, { status: 409 });
  }

  try {
    // 加积分与写流水放在同一个 batch 里，要么都成，要么都不成
    await env.DB.batch([
      env.DB.prepare("UPDATE users SET points = points + ? WHERE id = ?").bind(points, auth.user.id),
      env.DB.prepare(
        "INSERT INTO points_ledger (id, user_id, delta, balance_after, reason, ref, created_at) " +
        "SELECT ?, id, ?, points, 'redeem', ?, ? FROM users WHERE id = ?"
      ).bind(newId("pl"), points, row.id, now, auth.user.id)
    ]);
  } catch {
    // 回滚卡密，别让用户既没拿到积分又丢了码
    await env.DB.prepare(
      "UPDATE points_codes SET status = 'available', used_by = NULL, used_at = NULL WHERE id = ?"
    ).bind(row.id).run();
    return json({ ok: false, message: "兑换失败，请稍后再试" }, { status: 500 });
  }

  const after = await env.DB.prepare("SELECT points FROM users WHERE id = ?").bind(auth.user.id).first();

  return json({
    ok: true,
    added: points,
    balance: Number(after?.points) || 0
  });
}
