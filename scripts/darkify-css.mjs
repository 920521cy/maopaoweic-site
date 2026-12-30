// 把样式表里写死的白底/深色底收敛成令牌，便于整体切换明暗
// 只做一次性的机械替换，幂等：已经替换过的不会再命中
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const files = ["assets/v2/css/base.css", "assets/v2/css/components.css", "assets/v2/css/pages.css"];

const RULES = [
  [/background:\s*#fff;/gi, "background: var(--surface);"],
  [/background:\s*#ffffff;/gi, "background: var(--surface);"],
  [/background:\s*#FCFDFE;/g, "background: var(--surface-2);"],
  [/background:\s*#FAFBFC;/g, "background: var(--surface-2);"],
  [/background:\s*var\(--ink\);/g, "background: var(--ink-solid);"],
  [/border-color:\s*var\(--ink\);/g, "border-color: var(--ink-solid);"],
  [/background:\s*#16233B;/g, "background: var(--ink-solid-hover);"],
  [/border-color:\s*#D8DEE8;/g, "border-color: var(--line-strong);"],
  [/border-bottom:\s*1px dashed #E2E7EF;/g, "border-bottom: 1px dashed var(--line-strong);"],
  [/border-color:\s*#CBD3E0;/g, "border-color: var(--line-strong);"],
  [/border-color:\s*#C6CEDB;/g, "border-color: var(--line-strong);"],
  [/border-color:\s*#C9D3E8;/g, "border-color: var(--line-strong);"],
  [/color:\s*#B6BDC9;/g, "color: var(--muted-2);"],
  [/color:\s*#8A93A2;/g, "color: var(--muted-2);"],
  [/color:\s*#9AA3B2;/g, "color: var(--muted-2);"],
  [/background:\s*#FCFDFE 10px,/g, "var(--surface-2) 10px,"],
  [/background:\s*#FAFBFC 10px,/g, "var(--surface-2) 10px,"],
  [/background:\s*#FAFBFC 20px/g, "var(--surface-2) 20px"]
];

let total = 0;
for (const rel of files) {
  const abs = join(process.cwd(), rel);
  let src = readFileSync(abs, "utf8");
  let hits = 0;
  for (const [pattern, replacement] of RULES) {
    src = src.replace(pattern, () => {
      hits += 1;
      return replacement;
    });
  }
  writeFileSync(abs, src, "utf8");
  console.log(rel, "替换", hits, "处");
  total += hits;
}
console.log("合计", total, "处");
