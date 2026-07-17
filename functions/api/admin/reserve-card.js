import { validateAdminRequest } from "../../shared/admin-auth.js";
import { json } from "../../shared/api-response.js";

export async function onRequest(context) {
  const { request } = context;

  if (request.method !== "POST") {
    return json({
      ok: false,
      error: "Method not allowed"
    }, { status: 405, headers: { Allow: "POST" } });
  }

  const authResponse = validateAdminRequest(context);

  if (authResponse) {
    return authResponse;
  }

  return json({
    ok: false,
    message: "旧卡密预留流程已停用，历史库存保持只读。"
  }, { status: 410 });
}
