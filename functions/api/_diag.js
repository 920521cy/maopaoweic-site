// 临时诊断端点，用于定位登录 500（用完即删）
export async function onRequest(context) {
  const out = { ok: true, steps: [] };
  const enc = new TextEncoder();
  const t = (label, start) => out.steps.push({ label, ms: Date.now() - start });

  let start = Date.now();
  try {
    out.hasSubtle = !!(globalThis.crypto && crypto.subtle);
    t("subtle-check", start);

    for (const iterations of [1000, 10000, 210000]) {
      start = Date.now();
      try {
        const key = await crypto.subtle.importKey("raw", enc.encode("abcd1234"), "PBKDF2", false, ["deriveBits"]);
        const bits = await crypto.subtle.deriveBits(
          { name: "PBKDF2", hash: "SHA-256", salt: enc.encode("somesalt"), iterations }, key, 256
        );
        out.steps.push({ label: `pbkdf2-${iterations}`, ms: Date.now() - start, bytes: new Uint8Array(bits).length });
      } catch (error) {
        out.steps.push({ label: `pbkdf2-${iterations}`, error: String(error && error.message || error) });
      }
    }

    start = Date.now();
    out.btoaOk = btoa("abc");
    t("btoa", start);

    start = Date.now();
    const r = await context.env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all();
    out.tables = (r.results || []).map((row) => row.name);
    t("d1", start);
  } catch (error) {
    out.ok = false;
    out.error = String(error && error.stack || error);
  }

  return new Response(JSON.stringify(out, null, 2), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}
