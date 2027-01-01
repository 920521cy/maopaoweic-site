// 工具封面图索引：构建时扫描 assets/v2/img/covers，有图就用真图，没有就回落渐变
import { existsSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const dir = join(root, "assets", "v2", "img", "covers");

let cache = null;

const load = () => {
  if (cache) return cache;
  const map = new Map();
  if (existsSync(dir)) {
    for (const file of readdirSync(dir)) {
      const m = file.match(/^(.+)\.(webp|jpg|png)$/i);
      if (!m) continue;
      // webp 优先
      if (!map.has(m[1]) || m[2].toLowerCase() === "webp") map.set(m[1], file);
    }
  }
  cache = map;
  return cache;
};

/** 返回封面图的站内路径；没有则返回 null。base 用于支持相对路径页面 */
export const coverSrc = (slug, base = "/") => {
  const file = load().get(slug);
  return file ? `${base}assets/v2/img/covers/${file}` : null;
};

export const coverCount = () => load().size;
