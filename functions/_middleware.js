/**
 * 敏感路径守卫
 *
 * Cloudflare Pages 在没有配置构建命令时，会把仓库根目录整体当作静态输出目录，
 * 于是 migrations/、docs/、scripts/、src/ 等内部资料也能被直接下载。
 * 这里在 Functions 层对已知的内部路径统一返回 404，避免：
 *   1. 被搜索引擎或自动化扫描器收录；
 *   2. 暴露后台接口路径、鉴权头名称、数据库表结构等攻击情报；
 *   3. 未来误提交的临时文件被立刻公开。
 *
 * 配合仓库根的 _routes.json 使用：只有被列入 include 的路径才会进入 Functions，
 * 其余静态资源仍走 CDN 直出，不影响访问速度。
 */

const BLOCKED_PREFIXES = [
  "/migrations/",
  "/docs/",
  "/scripts/",
  "/src/",
  "/backend/",
  "/frontend/",
  "/playground/",
  "/archive/",
  "/functions/",
  "/tests/",
  "/.github/"
];

const BLOCKED_FILES = [
  "/agents.md",
  "/readme.md",
  "/project_status.md",
  "/check-site.bat",
  "/.gitignore",
  "/package.json",
  "/package-lock.json",
  "/wrangler.toml",
  "/.baidu-push-state.json"
];

const notFound = () =>
  new Response("Not Found", {
    status: 404,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow"
    }
  });

/**
 * 认证类接口的按 IP 固定窗口限流。
 *
 * 只在 Cloudflare 前面（有 cf-connecting-ip）且 D1 可用时生效；
 * 表不存在或数据库异常一律放行（fail-open），不能因为限流把登录挡死。
 */
const RATE_RULES = [
  ["/api/auth/login", 30, 10 * 60 * 1000],
  ["/api/auth/register", 5, 10 * 60 * 1000],
  ["/api/redeem", 20, 10 * 60 * 1000]
];

const tooMany = (retryAfter) =>
  new Response(JSON.stringify({ ok: false, message: "请求过于频繁，请稍后再试" }), {
    status: 429,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Retry-After": String(retryAfter),
      "X-Content-Type-Options": "nosniff"
    }
  });

const checkRateLimit = async (context, pathname) => {
  const rule = RATE_RULES.find(([path]) => path === pathname);

  if (!rule || context.request.method !== "POST") return null;

  const [, limit, windowMs] = rule;
  const ip = context.request.headers.get("cf-connecting-ip") || "";

  if (!ip || !context.env?.DB) return null;

  const windowStart = Math.floor(Date.now() / windowMs) * windowMs;
  const bucket = `${ip}|${pathname}`;

  try {
    // 同一 bucket 只留一行：窗口换了就把计数重置为 1
    await context.env.DB.prepare(
      "INSERT INTO rate_limits (bucket, window_start, count) VALUES (?, ?, 1) " +
      "ON CONFLICT(bucket) DO UPDATE SET " +
      "count = CASE WHEN rate_limits.window_start = ? THEN rate_limits.count + 1 ELSE 1 END, " +
      "window_start = CASE WHEN rate_limits.window_start = ? THEN rate_limits.window_start ELSE ? END"
    ).bind(bucket, windowStart, windowStart, windowStart, windowStart).run();

    const row = await context.env.DB.prepare(
      "SELECT count FROM rate_limits WHERE bucket = ?"
    ).bind(bucket).first();

    if (row && Number(row.count) > limit) {
      return tooMany(Math.max(1, Math.ceil((windowStart + windowMs - Date.now()) / 1000)));
    }
  } catch {
    // 表还没建（首次请求）或 D1 异常：放行
  }

  return null;
};

export async function onRequest(context) {
  const url = new URL(context.request.url);

  let raw = url.pathname;
  try {
    raw = decodeURIComponent(raw);
  } catch {
    // 非法编码保留原样，交给下面的归一化处理
  }

  // 折叠重复斜杠、. 与 ..，再做小写比较，避免 %2e%2e、//docs// 之类的绕过写法
  const segments = [];
  for (const part of raw.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") {
      segments.pop();
      continue;
    }
    segments.push(part);
  }
  const normalized = "/" + segments.join("/");
  const lower = normalized.toLowerCase();

  const isBlockedDir = BLOCKED_PREFIXES.some(
    (prefix) => lower.startsWith(prefix) || lower === prefix.slice(0, -1)
  );
  const isBlockedFile = BLOCKED_FILES.includes(lower);

  if (isBlockedDir || isBlockedFile) {
    return notFound();
  }

  const limited = await checkRateLimit(context, normalized.toLowerCase());
  if (limited) return limited;

  return context.next();
}
