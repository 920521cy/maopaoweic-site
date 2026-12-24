// 生成「A 还是 B？怎么选」对比文章：每个分类取评分前 5 的工具两两配对
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const tools = JSON.parse(readFileSync(join(root, "src/data/tools.json"), "utf8"));
const cats = JSON.parse(readFileSync(join(root, "src/data/categories.json"), "utf8"));
const rankings = JSON.parse(readFileSync(join(root, "src/data/rankings.json"), "utf8"));
const catMap = Object.fromEntries(cats.map((c) => [c.slug, c]));
const total = (s) => s.capability + s.chinese + s.free + s.ease + s.ecosystem;

const axis = [
  ["capability", "能力上限"],
  ["chinese", "中文可用"],
  ["free", "免费额度"],
  ["ease", "上手难度"],
  ["ecosystem", "生态与稳定"],
];
const tail = (s) => (/[A-Za-z0-9]$/.test(s) ? s + " " : s);
const head = (s) => (/^[A-Za-z0-9]/.test(s) ? " " + s : s);
const cmp = (a, b, k) => (a.score[k] === b.score[k] ? "持平" : a.score[k] > b.score[k] ? `${tail(a.name)}略强` : `${tail(b.name)}略强`);
const pick = (a, b, k) => (a.score[k] >= b.score[k] ? a : b);
const drop = (a, b, k) => (a.score[k] >= b.score[k] ? b : a);

const pairs = [];
for (const cat of cats) {
  const list = tools
    .filter((t) => t.category === cat.slug)
    .sort((x, y) => total(y.score) - total(x.score))
    .slice(0, 5);
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) pairs.push([list[i], list[j], cat]);
  }
}

const startDate = new Date("2026-12-20T00:00:00+08:00");
const dateOf = (i) => new Date(startDate.getTime() - Math.floor(i / 8) * 86400000 + 8 * 3600000).toISOString().slice(0, 10);

let n = 0;
pairs.forEach(([a, b, cat], index) => {
  const best = a.score.capability >= b.score.capability ? a : b;
  const cheap = a.score.free >= b.score.free ? a : b;
  const easy = a.score.ease >= b.score.ease ? a : b;

  const body = `\n${tail(a.name)}和${head(b.name)}都在${cat.name}这个方向的前几名，但解决的问题不一样。这篇不做「谁更强」的排名，只回答一件事：你的任务该交给谁。

## 一句话区别

- **${a.name}**：${a.tagline}
- **${b.name}**：${b.tagline}

## 五项分数对照

| 维度 | ${a.name} | ${b.name} |
| --- | --- | --- |
| 能力 | ${a.score.capability} | ${b.score.capability} |
| 中文 | ${a.score.chinese} | ${b.score.chinese} |
| 免费额度 | ${a.score.free} | ${b.score.free} |
| 上手 | ${a.score.ease} | ${b.score.ease} |
| 生态 | ${a.score.ecosystem} | ${b.score.ecosystem} |

分数是同一套口径下的相对值，不是绝对能力。完整算法见[评分方法](../../rankings/method/)。

## 三个最实际的差异

**能力上限**：${cmp(a, b, "capability")}。要处理更复杂的任务，优先 ${best.name}。

**免费额度**：${cmp(a, b, "free")}。${cheap.freeQuota}

**上手成本**：${cmp(a, b, "ease")}。想今天就出结果，先用 ${easy.name}。

## 什么情况选 ${a.name}

${a.fitFor.map((x) => `- ${x}`).join("\n")}

反过来，它的短板也要认：${a.cons.join("；")}。

## 什么情况选 ${b.name}

${b.fitFor.map((x) => `- ${x}`).join("\n")}

它的短板：${b.cons.join("；")}。

## 两个一起用怎么分工

不用二选一。常见做法是：需要稳定产出的正式任务用 ${pick(a, b, "capability").name}，临时试想法、试提示词用 ${pick(a, b, "free").name}（免费额度更宽松），中文表达吃不准时拿另一家的回答对照一遍——两个模型同时答错同一件事的概率，比一个低不少。

## 收费与额度

- ${a.name}：${a.price}；免费额度：${a.freeQuota}
- ${b.name}：${b.price}；免费额度：${b.freeQuota}

价格与额度核验于 ${a.verifiedAt}，以官网为准。

## 相关

- [${a.name} 工具页](../../tools/${a.slug}/) · [5 个玩法](../../articles/use-${a.slug}/)
- [${b.name} 工具页](../../tools/${b.slug}/) · [5 个玩法](../../articles/use-${b.slug}/)
- [${cat.name}排行榜](../../rankings/${cat.slug}/)
`;

  const front = `---
title: ${tail(a.name)}还是${head(b.name)}？按场景给结论
description: ${a.name} 与 ${b.name} 的五项分数对照、三个最实际的差异，以及什么情况选哪个、两个一起怎么分工。
date: ${dateOf(index)}
category: 对比选型
type: guide
tags: ${cat.name},对比选型,选型方法
relatedTools: ${a.slug},${b.slug}
---
`;

  writeFileSync(join(root, "src/content/articles", `vs-${a.slug}-${b.slug}.md`), front + body, "utf8");
  n += 1;
});

console.log(`已生成 ${n} 篇对比文章`);
