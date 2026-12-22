// 规范化全部教程 front-matter：补齐 category / type，清掉历史残留的坏行
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dir = join(root, "src/content/articles");
const tools = JSON.parse(readFileSync(join(root, "src/data/tools.json"), "utf8"));
const cats = JSON.parse(readFileSync(join(root, "src/data/categories.json"), "utf8"));
const catMap = Object.fromEntries(cats.map((c) => [c.slug, c.name]));
const toolMap = Object.fromEntries(tools.map((t) => [t.slug, t]));

const FIX = {
  "prompt-basics": { category: "提示词", type: "basics" },
  "deepseek-thinking": { category: "DeepSeek", type: "basics" },
  "ai-tool-choose": { category: "选型方法", type: "basics" },
  "free-ai-tools": { category: "免费工具", type: "basics" },
  "doubao-first-week": { category: "豆包", type: "guide" },
  "chatgpt-workflow": { category: "ChatGPT", type: "guide" },
  "image-to-video": { category: "视频生成", type: "guide" },
  "jimeng-prompt": { category: "即梦", type: "playbook" },
  "excel-formula": { category: "Excel", type: "playbook" },
  "meeting-to-notes": { category: "会议纪要", type: "playbook" }
};

let fixed = 0;
for (const file of readdirSync(dir).filter((f) => f.endsWith(".md"))) {
  const slug = file.replace(/\.md$/, "");
  const raw = readFileSync(join(dir, file), "utf8");
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) {
    console.error("跳过（缺少 front-matter）：", file);
    continue;
  }
  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const m = line.match(/^\\?n?([a-zA-Z]+):\s*(.*)$/);
    if (m) meta[m[1]] = m[2].trim();
  }
  const body = match[2];

  let category = meta.category;
  let type = meta.type;
  if (FIX[slug]) {
    category = FIX[slug].category;
    type = FIX[slug].type;
  } else if (slug.startsWith("tool-")) {
    const tool = toolMap[slug.slice(5)];
    category = tool ? catMap[tool.category] : "上手教程";
    type = "guide";
  }
  if (!category) category = "上手教程";
  if (!type) type = "guide";

  const front = [
    "---",
    `title: ${meta.title}`,
    `description: ${meta.description}`,
    `date: ${meta.date}`,
    `category: ${category}`,
    `type: ${type}`,
    `tags: ${meta.tags || category}`,
    meta.relatedTools ? `relatedTools: ${meta.relatedTools}` : "",
    "---",
    ""
  ].filter((line) => line !== "").join("\n");

  const next = `${front}\n${body}`;
  if (next !== raw) {
    writeFileSync(join(dir, file), next, "utf8");
    fixed += 1;
  }
}
console.log(`规范化 ${fixed} 篇教程的 front-matter`);
