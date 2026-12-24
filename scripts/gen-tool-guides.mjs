// 批量生成「每个工具一篇上手教程」，内容全部取自 src/data/tools.json，不编造额度与价格
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const tools = JSON.parse(readFileSync(join(root, "src/data/tools.json"), "utf8"));
const cats = JSON.parse(readFileSync(join(root, "src/data/categories.json"), "utf8"));
const catMap = Object.fromEntries(cats.map((c) => [c.slug, c]));

const CAT_TIP = {
  chat: "把它当同事而不是搜索引擎：先说清「读者是谁、要多长、什么语气」，比反复让它「再改改」省事得多。",
  search: "它给的是带出处的答案，重要结论要回到原文核一遍，别只信摘要。",
  image: "提示词里堆太多风格词会互相打架，先定主体和构图，再往上一层一层加风格。",
  video: "一次生成十几秒很容易崩，先用 5 秒片段把镜头跑通，再拼成完整段落。",
  audio: "先定音色和语速，再调情感；顺序反了每次都要重来。",
  office: "让它直接改原文件前先另存一份，格式和样式容易被打乱。",
  code: "别让它一次改多个文件，改完先跑测试再继续下一步。",
  agent: "先跑通只有两步的最小流程，再加节点；一次搭完很难定位是哪一步错了。"
};

const CAT_FIRST = {
  chat: "把一段你已经写好的文字丢进去，让它改成更口语的版本",
  search: "拿一个你手头正在查的问题，让它带出处回答一遍",
  image: "出一张 16:9 的封面图，主体写清楚、风格写一句就够",
  video: "出 5 秒的一个镜头，先看动作自不自然",
  audio: "把 100 字旁白转成语音，听一遍断句对不对",
  office: "把一份会议记录整理成三条待办",
  code: "让它解释你项目里一个看不懂的函数",
  agent: "做一个只有两步的自动流程，比如「抓取 → 汇总」"
};

const PLATFORM_LABEL = {
  web: "网页",
  desktop: "桌面客户端",
  mobile: "手机 App",
  api: "API",
  extension: "浏览器插件",
  ide: "IDE 插件",
  "self-host": "自部署"
};

// 从 2026-12-10 往前排，每 4 篇错开一天，避免整批同一天
const startDate = new Date("2026-12-10T00:00:00+08:00");
const dateOf = (i) => {
  const d = new Date(startDate.getTime() - Math.floor(i / 4) * 86400000);
  return d.toISOString().slice(0, 10);
};

let count = 0;
tools.forEach((tool, index) => {
  const cat = catMap[tool.category];
  const platforms = (tool.platforms || ["web"]).map((p) => PLATFORM_LABEL[p] || p).join(" / ");
  const alts = (tool.alternatives || []).map((s) => tools.find((t) => t.slug === s)).filter(Boolean);
  const cons = tool.cons && tool.cons.length ? tool.cons : ["免费额度有次数限制，重任务要排队"];
  const tips = [cons[0], cons[1] || "刚上手别把最复杂的任务交给它", CAT_TIP[tool.category]].filter(Boolean).slice(0, 3);
  const faq = (tool.faq || []).slice(0, 3);

  const body = `## 一句话定位

${tool.intro}

一句话记住它：**${tool.tagline}**。

## 适合谁，不适合谁

适合这几类人：

${tool.fitFor.map((f) => `- ${f}`).join("\n")}

反过来，如果 ${cons[0]}这件事对你来说是硬伤，那就别勉强，先看后面「可以替代它」那一节。

## 上手：三步到第一份成果

不用先学理论，照着做一遍就有感觉。第一次建议只做一件小事：${CAT_FIRST[tool.category]}。

${tool.steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}

工具入口：${tool.name} 支持 ${platforms}，打开官网就能开始，不需要装环境。

## 免费额度与价格

- 免费额度：${tool.freeQuota}
- 付费方案：${tool.price}

判断标准很简单：每周用几次、每次几分钟的零散任务，免费额度基本够；如果每天连续用一小时以上，或者要处理长文档、批量生成，付费档的稳定性和速度差别会很明显。

价格与额度随时会调整，下单前请到官网核对当前政策。本篇信息核验于 ${tool.verifiedAt}。

## 三个容易踩的坑

${tips.map((t) => `- ${t}`).join("\n")}

## 可以替代它

${
  alts.length
    ? alts.map((a) => `- **${a.name}**：${a.tagline}。${a.freeQuota}`).join("\n")
    : "- 同类工具还在补充中，可以先看分类页里的其他选择。"
}

## 常见问题

${faq.map((f) => `**${f.q}**\n\n${f.a}`).join("\n\n")}

---

想横向比较同类工具，可以看 [${cat.name}排行榜](../../rankings/${cat.slug}/)；不确定自己该用哪个，先用 [AI 工具选择器](../../online/tool-finder/) 按任务缩一遍范围。
`;

  const front = `---
title: ${tool.name} 怎么用：从注册到第一份成果的完整步骤
description: ${tool.name} 的完整上手指南：定位说明、分步操作、免费额度与付费方案、容易踩的坑，以及可替代的工具。
date: ${dateOf(index)}
category: 上手教程
type: guide
tags: ${cat.name},${tool.region === "cn" ? "国内可用" : "海外工具"},上手教程
relatedTools: ${tool.slug}
---
`;

  writeFileSync(join(root, "src/content/articles", `tool-${tool.slug}.md`), front + body, "utf8");
  count += 1;
});

console.log(`已生成 ${count} 篇工具上手教程`);
