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

  return context.next();
}
