import { json } from "../shared/api-response.js";

export async function onRequest(context) {
  const { request, env } = context;

  if (request.method !== "GET") {
    return json({
      ok: false,
      error: "Method not allowed"
    }, { status: 405, headers: { Allow: "GET" } });
  }

  if (!env?.DB) {
    return json({
      ok: false,
      message: "D1 binding DB is not configured"
    }, { status: 503 });
  }

  try {
    await env.DB.prepare("SELECT 1 AS alive").first();

    // 边缘缓存 60 秒：这个接口无鉴权且每次都会打一次 D1，
    // 被脚本高频轮询时会消耗 D1 读配额。健康状态允许 1 分钟延迟。
    return json({
      ok: true,
      alive: true,
      timestamp: new Date().toISOString()
    }, { headers: { "Cache-Control": "public, max-age=30, s-maxage=60" } });
  } catch {
    return json({
      ok: false,
      message: "D1 health check failed"
    }, { status: 500 });
  }
}
