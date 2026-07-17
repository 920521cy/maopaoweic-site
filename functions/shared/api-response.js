export const json = (data, init = {}) => {
  const { headers: initialHeaders = {}, ...responseInit } = init;
  const headers = new Headers(initialHeaders);

  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json; charset=utf-8");
  }

  if (!headers.has("Cache-Control")) {
    headers.set("Cache-Control", "no-store");
  }

  headers.set("X-Content-Type-Options", "nosniff");

  return new Response(JSON.stringify(data), {
    ...responseInit,
    headers
  });
};
