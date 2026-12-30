import { json } from "../../shared/api-response.js";
import { getSession, userDto } from "../../shared/auth.js";

export async function onRequest(context) {
  const { request, env } = context;

  if (request.method !== "GET") {
    return json({ ok: false, message: "Method not allowed" }, { status: 405, headers: { Allow: "GET" } });
  }

  if (!env?.DB) {
    return json({ ok: false, message: "账号服务未配置" }, { status: 503 });
  }

  const found = await getSession(context);

  // 未登录不是错误：首页、工作台都要能对匿名访客安静地拿一个 null
  return json({
    ok: true,
    user: found ? userDto(found.user) : null
  });
}
