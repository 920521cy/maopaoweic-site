// 把 2x2 四宫格封面图切成 4 张 768x1024 webp
// 用法：node scripts/crop-grid.mjs <grid.png> <slugTL> <slugTR> <slugBL> <slugBR>
import { execFileSync } from "node:child_process";
import { mkdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "assets", "v2", "img", "covers");
const FFMPEG = "C:/Users/Administrator/AppData/Local/Microsoft/WinGet/Links/ffmpeg.exe";

const [grid, ...slugs] = process.argv.slice(2);
if (!grid || slugs.length !== 4) {
  console.error("需要 1 张四宫格图 + 4 个 slug");
  process.exit(1);
}
if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });
if (!existsSync(grid)) {
  console.error("找不到图片：" + grid);
  process.exit(1);
}

const probe = execFileSync(FFMPEG.replace("ffmpeg.exe", "ffprobe.exe"), [
  "-v", "error", "-select_streams", "v:0",
  "-show_entries", "stream=width,height", "-of", "csv=p=0", grid
], { encoding: "utf8" }).trim();
const [W, H] = probe.split(",").map(Number);
const cw = Math.floor(W / 2);
const ch = Math.floor(H / 2);

const offsets = [[0, 0], [cw, 0], [0, ch], [cw, ch]];
slugs.forEach((slug, i) => {
  const [x, y] = offsets[i];
  const out = join(outDir, `${slug}.webp`);
  execFileSync(FFMPEG, [
    "-y", "-loglevel", "error", "-i", grid,
    "-vf", `crop=${cw}:${ch}:${x}:${y},scale=768:1024:force_original_aspect_ratio=increase,crop=768:1024`,
    "-q:v", "80", out
  ]);
  console.log(`ok ${slug} <- ${x},${y} (${cw}x${ch})`);
});
