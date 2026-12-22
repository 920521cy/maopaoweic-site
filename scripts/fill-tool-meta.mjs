// 一次性数据补强：为 40 个工具补 platforms / tags 字段（不覆盖已有字段）
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const path = join(root, "src/data/tools.json");
const tools = JSON.parse(readFileSync(path, "utf8"));

// slug: [platforms, tags]
const META = {
  doubao: [["web", "mobile", "desktop", "extension"], ["cn-first", "multimodal", "free"]],
  deepseek: [["web", "mobile", "api"], ["reasoning", "free", "cn-first"]],
  kimi: [["web", "desktop", "mobile", "extension"], ["long-context", "cn-first", "free"]],
  chatgpt: [["web", "desktop", "mobile", "api"], ["multimodal", "code", "network"]],
  claude: [["web", "desktop", "mobile", "api"], ["long-context", "code", "network"]],
  metaso: [["web", "mobile", "extension"], ["search-cite", "cn-first", "free"]],
  tiangong: [["web", "mobile"], ["search-cite", "cn-first", "multimodal"]],
  nami: [["web", "mobile", "extension"], ["search-cite", "cn-first", "free"]],
  yuanbao: [["web", "mobile", "desktop"], ["cn-first", "multimodal", "free"]],
  perplexity: [["web", "mobile", "api"], ["search-cite", "network"]],
  jimeng: [["web", "mobile"], ["image-gen", "video-gen", "cn-first"]],
  wanxiang: [["web", "api"], ["image-gen", "cn-first"]],
  midjourney: [["web"], ["image-gen", "paid", "network"]],
  "stable-diffusion": [["desktop", "self-host"], ["image-gen", "open-source", "self-host"]],
  dalle: [["web", "api"], ["image-gen", "network"]],
  kling: [["web", "mobile"], ["video-gen", "cn-first", "free"]],
  vidu: [["web", "mobile"], ["video-gen", "cn-first"]],
  hailuo: [["web", "mobile"], ["video-gen", "cn-first"]],
  runway: [["web", "mobile", "api"], ["video-gen", "network", "paid"]],
  pika: [["web"], ["video-gen", "network"]],
  jianying: [["desktop", "mobile"], ["video-edit", "free", "cn-first"]],
  moyin: [["web", "mobile"], ["tts", "cn-first"]],
  elevenlabs: [["web", "api"], ["tts", "voice-clone", "network"]],
  suno: [["web", "mobile"], ["music", "network"]],
  "fish-audio": [["web", "api", "self-host"], ["tts", "open-source", "self-host"]],
  "wps-ai": [["desktop", "web", "mobile"], ["office", "cn-first", "team", "ppt"]],
  "feishu-ai": [["desktop", "web", "mobile"], ["office", "team", "cn-first", "asr"]],
  gamma: [["web"], ["ppt", "network"]],
  "notion-ai": [["web", "desktop", "mobile"], ["office", "team", "network"]],
  tingwu: [["web", "mobile"], ["asr", "cn-first", "free"]],
  lingma: [["ide"], ["code", "cn-first", "free"]],
  cursor: [["desktop"], ["code", "paid", "network"]],
  copilot: [["ide"], ["code", "network"]],
  trae: [["desktop"], ["code", "cn-first", "free"]],
  windsurf: [["desktop"], ["code", "agent", "network"]],
  coze: [["web", "api"], ["agent", "no-code", "cn-first"]],
  dify: [["web", "self-host", "api"], ["agent", "open-source", "self-host"]],
  n8n: [["self-host", "web"], ["automation", "open-source", "self-host"]],
  zapier: [["web", "api"], ["automation", "network", "paid"]],
  yingdao: [["desktop"], ["automation", "no-code", "cn-first"]]
};

let changed = 0;
for (const tool of tools) {
  const meta = META[tool.slug];
  if (!meta) {
    console.error("缺少映射：", tool.slug);
    continue;
  }
  if (!Array.isArray(tool.platforms) || tool.platforms.join() !== meta[0].join()) {
    tool.platforms = meta[0];
    changed += 1;
  }
  if (!Array.isArray(tool.tags) || tool.tags.join() !== meta[1].join()) tool.tags = meta[1];
}

writeFileSync(path, `${JSON.stringify(tools, null, 2)}\n`, "utf8");
console.log(`已更新 ${changed} 个工具的平台字段，标签字段全部写入`);
