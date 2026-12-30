import { json } from "../../shared/api-response.js";
import { guardWrite, getSession, clearSessionCookie } from "../../shared/auth.js";

export async function onRequest(context) {
  const guard = guardWrite(context);
  if (guard) return guard;

  const found = await getSession(context);

  if (found?.sessionId) {
    try {
      await context.env.DB.prepare("DELETE FROM sessions WHERE id = ?").bind(found.sessionId).run();
    } catch {
      // 删除失败也要清 Cookie，避免客户端继续保持一个已失效的会话
    }
  }

  return json({ ok: true }, { headers: { "Set-Cookie": clearSessionCookie() } });
}
