import { json } from "../shared/api-response.js";

const PAY_PLATFORM_URL = "https://pay.ldxp.cn/shop/TYZ9LG9R";

export async function onRequest(context) {
  const { request } = context;

  if (request.method !== "POST") {
    return json({
      ok: false,
      error: "Method not allowed"
    }, { status: 405, headers: { Allow: "POST" } });
  }

  return json({
    ok: false,
    message: "当前已切换为自动发货平台下单，本站不再创建自建人工付款订单。",
    payUrl: PAY_PLATFORM_URL
  }, { status: 410 });
}
