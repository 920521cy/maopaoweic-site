// 一次性工具：把 styleguide 里的内联样式抽取为独立样式表，满足 CSP（style-src 'self'）
// 用法：node scripts/extract-inline-styles.mjs styleguide/index.html
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

for (const rel of process.argv.slice(2)) {
  const file = join(root, rel);
  let source = readFileSync(file, "utf8");
  const cssName = rel.replace(/\.html$/, "") + ".css";
  const cssRel = cssName.split("/").pop();
  const rules = [];
  const classOf = new Map();

  const nameFor = (decl) => {
    if (!classOf.has(decl)) classOf.set(decl, `sg-${createHash("sha1").update(decl).digest("hex").slice(0, 6)}`);
    return classOf.get(decl);
  };

  // 1. <style> 块 → 独立样式表
  source = source.replace(/<style[^>]*>([\s\S]*?)<\/style>/gi, (_, css) => {
    rules.push(css.trim());
    return "";
  });

  // 2. style="..." → class
  source = source.replace(/<([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)\sstyle="([^"]*)"((?:[^>"']|"[^"]*"|'[^']*')*)>/g, (match, tag, before, decl, after) => {
    const cls = nameFor(decl.trim());
    const attrs = `${before}${after}`;
    if (/\sclass="/.test(attrs)) {
      return `<${tag}${attrs.replace(/\sclass="([^"]*)"/, (_, list) => ` class="${list} ${cls}"`)}>`;
    }
    return `<${tag}${attrs} class="${cls}">`;
  });

  for (const [decl, cls] of classOf) rules.push(`.${cls} { ${decl} }`);

  // 3. 引用样式表（放在最后，保证覆盖组件的同名属性）
  const linkTag = `<link rel="stylesheet" href="${cssRel}">`;
  if (!source.includes(linkTag)) {
    source = source.replace(/<\/head>/i, `${linkTag}\n</head>`);
  }

  writeFileSync(join(dirname(file), cssRel), `/* 由 scripts/extract-inline-styles.mjs 从 ${rel.split("/").pop()} 抽取，勿手改 */\n${rules.join("\n")}\n`, "utf8");
  writeFileSync(file, source, "utf8");
  console.log(`${rel} → ${cssRel}（${classOf.size} 个类，${rules.length - classOf.size} 个样式块）`);
}
