// 按分类榜单生成 8 篇「2026 年 N 个值得用的 X 工具」年度盘点
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const tools = JSON.parse(readFileSync(join(root, "src/data/tools.json"), "utf8"));
const cats = JSON.parse(readFileSync(join(root, "src/data/categories.json"), "utf8"));
const rankings = JSON.parse(readFileSync(join(root, "src/data/rankings.json"), "utf8"));

const total = (s) => (s.capability + s.chinese + s.free + s.ease + s.ecosystem);

let n = 0;
cats.forEach((cat, ci) => {
  const rank = rankings.find((r) => r.kind !== "scene" && r.category === cat.slug);
  const list = tools
    .filter((t) => t.category === cat.slug)
    .sort((a, b) => total(b.score) - total(a.score))
    .slice(0, 6);
  if (list.length < 3) return;

  const date = `2026-12-${String(21 - ci).padStart(2, "0")}`;
  const body = `\n${cat.name}是本站收录最多的方向之一，目前共 ${tools.filter((t) => t.category === cat.slug).length} 个。下面这 ${list.length} 个是按统一评分口径排出来的前几名，每个都写清它解决什么问题、适合谁、免费额度什么水平，以及什么情况下别选它。

评分口径固定：能力 30%、中文可用性 25%、免费额度 20%、上手难度 15%、生态与稳定 10%，同分按中文可用性 → 免费额度 → 上手难度依次比较。完整名次见[${cat.name}排行榜](../../rankings/${cat.slug}/)。

${list
  .map(
    (t, i) => `## ${i + 1}. ${t.name}：${t.tagline}

${t.intro}

- **适合谁**：${t.fitFor.slice(0, 2).join("；")}
- **免费额度**：${t.freeQuota}
- **收费**：${t.price}
- **注意**：${t.cons[0] || "以官网为准"}

想直接上手：[${t.name} 工具页](../../tools/${t.slug}/) · [怎么用](../../articles/tool-${t.slug}/) · [5 个玩法](../../articles/use-${t.slug}/)
`
  )
  .join("\n")}
## 怎么在这 ${list.length} 个里挑一个

先看你的任务类型：${cat.desc || cat.name}这件事上，前两名能力差距通常不大，真正拉开体验的是中文表达和免费额度。如果你只用一两次，选免费额度最宽松的那个；如果每天都要用，先按上面的价格算一个月成本，再决定要不要换。

## 一个提醒

名次会变。价格、免费额度、模型版本都在动，本站每次复核都会更新核验日期。买之前回官网确认一遍，别直接照榜单下单。
`;

  const front = `---
title: 2026 年值得用的 ${list.length} 个${cat.name}工具
description: 按统一评分口径挑出的 ${list.length} 个${cat.name}工具，每个写清解决什么问题、适合谁、免费额度，以及什么情况下别选它。
date: ${date}
category: 年度盘点
type: guide
tags: ${cat.name},年度盘点,选型方法
relatedTools: ${list.map((t) => t.slug).join(",")}
---
`;

  writeFileSync(join(root, "src/content/articles", `roundup-${cat.slug}.md`), front + body, "utf8");
  n += 1;
});

console.log(`已生成 ${n} 篇分类年度盘点`);
