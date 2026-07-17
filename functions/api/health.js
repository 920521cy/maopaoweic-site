import { json } from "../shared/api-response.js";

export async function onRequest({ request }) {
  if (request.method !== "GET") {
    return json({
      ok: false,
      error: "Method not allowed"
    }, { status: 405, headers: { Allow: "GET" } });
  }

  return json({
    ok: true,
    service: "maopaoweic-site-api",
    version: "v0.3.0",
    message: "API is running",
    timestamp: new Date().toISOString()
  });
}
