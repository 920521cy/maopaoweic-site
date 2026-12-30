import { json } from "../../shared/api-response.js";
import { requireUser } from "../../shared/auth.js";

export async function onRequest(context) {
  if (context.request.method !== "GET") {
    return json({ ok: false, message: "Method not allowed" }, { status: 405, headers: { Allow: "GET" } });
  }

  const auth = await requireUser(context);
  if (auth.error) return auth.error;

  const rows = await context.env.DB.prepare(
    "SELECT delta, balance_after, reason, ref, created_at FROM points_ledger WHERE user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 20"
  ).bind(auth.user.id).all();

  return json({
    ok: true,
    balance: Number(auth.user.points) || 0,
    items: (rows?.results || []).map((row) => ({
      delta: Number(row.delta) || 0,
      balanceAfter: Number(row.balance_after) || 0,
      reason: row.reason,
      ref: row.ref || null,
      createdAt: row.created_at
    }))
  });
}
