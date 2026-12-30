import { json } from "../../shared/api-response.js";
import { validateAdminRequest } from "../../shared/admin-auth.js";
import { sha256Hex, newId, readJsonBody } from "../../shared/auth.js";

// 32 个字符，去掉 0/1/I/O 这类易混字符，正好整除 256，不用做取模修正
const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

const randomCode = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  const chars = Array.from(bytes, (byte) => ALPHABET[byte % ALPHABET.length]);
  return `MPVC-${chars.slice(0, 4).join("")}-${chars.slice(4, 8).join("")}-${chars.slice(8, 12).join("")}`;
};

const normalize = (code) => code.replace(/[^A-Z0-9]/g, "").toUpperCase();

export async function onRequest(context) {
  const denied = validateAdminRequest(context);
  if (denied) return denied;

  const { request, env } = context;

  if (!env?.DB) {
    return json({ ok: false, message: "D1 binding DB is not configured" }, { status: 503 });
  }

  if (request.method === "GET") {
    const row = await env.DB.prepare(
      "SELECT " +
      "SUM(CASE WHEN status = 'available' THEN 1 ELSE 0 END) AS available, " +
      "SUM(CASE WHEN status = 'used' THEN 1 ELSE 0 END) AS used, " +
      "COUNT(*) AS total FROM points_codes"
    ).first();

    return json({
      ok: true,
      available: Number(row?.available) || 0,
      used: Number(row?.used) || 0,
      total: Number(row?.total) || 0
    });
  }

  if (request.method !== "POST") {
    return json({ ok: false, message: "Method not allowed" }, { status: 405, headers: { Allow: "GET, POST" } });
  }

  const parsed = await readJsonBody(request);
  if (parsed.error) return parsed.error;

  const count = Number(parsed.data.count);
  const points = Number(parsed.data.points);
  const batch = String(parsed.data.batch || "").trim().slice(0, 24) || new Date().toISOString().slice(0, 10);

  if (!Number.isInteger(count) || count < 1 || count > 200) {
    return json({ ok: false, message: "count 需为 1-200 的整数" }, { status: 400 });
  }

  if (!Number.isInteger(points) || points < 1 || points > 10000) {
    return json({ ok: false, message: "points 需为 1-10000 的整数" }, { status: 400 });
  }

  const now = new Date().toISOString();
  const codes = [];
  const statements = [];

  for (let index = 0; index < count; index += 1) {
    const code = randomCode();
    const normalized = normalize(code);
    codes.push(code);
    statements.push(
      env.DB.prepare(
        "INSERT INTO points_codes (id, code_hash, code_mask, points, status, batch, created_at) VALUES (?, ?, ?, ?, 'available', ?, ?)"
      ).bind(newId("pc"), await sha256Hex(normalized), normalized.slice(-6), points, batch, now)
    );
  }

  await env.DB.batch(statements);

  return json({
    ok: true,
    batch,
    points,
    count: codes.length,
    // 明文只在这一次返回，服务端只留哈希
    codes
  });
}
