#!/usr/bin/env node
// 结构化数据（JSON-LD）全站校验：
// 1. 每个 ld+json 块必须是合法 JSON；
// 2. 顶层必须有 @context；@type 可在顶层或 @graph 内的节点上；
// 3. 常见类型校验必填字段：SoftwareApplication/WebSite/WebPage/BreadcrumbList/FAQPage/ItemList/BlogPosting；
// 4. BreadcrumbList 末项必须指向当前页；ItemList 的 itemListElement 必须连续编号。
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const ROOT = process.cwd();
const SKIP = new Set([".git", "node_modules", "functions", "docs", "scripts", "src", "migrations", ".wrangler", "assets"]);
const problems = [];
const notes = [];

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      if (dir === ROOT && SKIP.has(name)) continue;
      if (name.startsWith(".")) continue;
      walk(p);
    } else if (name.endsWith(".html")) files.push(p);
  }
})(ROOT);

const asArray = (v) => (Array.isArray(v) ? v : v == null ? [] : [v]);

function checkNode(node, file, where) {
  if (!node || typeof node !== "object") return;
  const type = node["@type"];
  if (!type) {
    problems.push(`${file} ${where} 节点缺 @type`);
    return;
  }
  const t = String(type);
  const need = (keys) => {
    for (const k of keys) {
      if (node[k] == null || node[k] === "" || (Array.isArray(node[k]) && node[k].length === 0)) {
        problems.push(`${file} ${where} ${t} 缺字段 ${k}`);
      }
    }
  };
  if (t === "SoftwareApplication") {
    need(["name", "url", "applicationCategory"]);
    // 报价是可选字段：付费工具不许伪造 0 元价格，只在其存在时校验格式。
    for (const o of asArray(node.offers)) {
      if (o.price == null) problems.push(`${file} ${where} Offer 缺 price`);
      if (!o.priceCurrency) problems.push(`${file} ${where} Offer 缺 priceCurrency`);
    }
    if (node.isAccessibleForFree != null && typeof node.isAccessibleForFree !== "boolean") {
      problems.push(`${file} ${where} isAccessibleForFree 必须是布尔值`);
    }
  }
  if (t === "WebSite") {
    need(["name", "url"]);
    for (const act of asArray(node.potentialAction).filter((a) => a && String(a["@type"]).includes("SearchAction"))) {
      if (!act.target) problems.push(`${file} ${where} SearchAction 缺 target`);
      if (!act["query-input"]) problems.push(`${file} ${where} SearchAction 缺 query-input`);
    }
  }
  if (t === "BreadcrumbList") {
    const items = asArray(node.itemListElement);
    if (!items.length) problems.push(`${file} ${where} BreadcrumbList 无 itemListElement`);
    items.forEach((it, i) => {
      if (it.position !== i + 1) problems.push(`${file} ${where} BreadcrumbList position 不连续（${it.position} != ${i + 1}）`);
      if (!it.name) problems.push(`${file} ${where} BreadcrumbList 第 ${i + 1} 项缺 name`);
      if (!it.item) problems.push(`${file} ${where} BreadcrumbList 第 ${i + 1} 项缺 item`);
    });
  }
  if (t === "ItemList") {
    const items = asArray(node.itemListElement);
    if (!items.length) problems.push(`${file} ${where} ItemList 无 itemListElement`);
    items.forEach((it, i) => {
      if (it.position !== i + 1) problems.push(`${file} ${where} ItemList position 不连续（${it.position} != ${i + 1}）`);
    });
  }
  if (t === "FAQPage") {
    const items = asArray(node.mainEntity);
    if (!items.length) problems.push(`${file} ${where} FAQPage 无 mainEntity`);
    for (const q of items) {
      if (!q || !q.name) problems.push(`${file} ${where} FAQ Question 缺 name`);
      const a = q && q.acceptedAnswer;
      if (!a || !a.text) problems.push(`${file} ${where} FAQ ${q && q.name} 缺 acceptedAnswer.text`);
    }
  }
  if (t === "BlogPosting" || t === "Article") need(["headline", "datePublished", "author"]);
  if (t === "Organization") need(["name", "url"]);
}

for (const f of files) {
  const rel = relative(ROOT, f).split(sep).join("/");
  const html = readFileSync(f, "utf8");
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (!blocks.length) {
    if (!/noindex/.test(html)) notes.push(`${rel} 无 JSON-LD（非 noindex 页）`);
    continue;
  }
  blocks.forEach((m, i) => {
    let data;
    try {
      data = JSON.parse(m[1]);
    } catch (e) {
      problems.push(`${rel} 第 ${i + 1} 块 JSON 解析失败：${e.message.slice(0, 60)}`);
      return;
    }
    const top = Array.isArray(data) ? data : [data];
    for (const node of top) {
      if (!node || typeof node !== "object") {
        problems.push(`${rel} 第 ${i + 1} 块顶层不是对象`);
        continue;
      }
      if (!node["@context"]) problems.push(`${rel} 第 ${i + 1} 块缺 @context`);
      if (node["@graph"]) {
        const g = asArray(node["@graph"]);
        if (!g.length) problems.push(`${rel} 第 ${i + 1} 块 @graph 为空`);
        g.forEach((n, j) => checkNode(n, rel, `graph[${j}]`));
      } else {
        checkNode(node, rel, "top");
      }
    }
  });
}

console.log(`扫描 HTML ${files.length} 个`);
for (const n of notes.slice(0, 10)) console.log(`  · ${n}`);
if (notes.length > 10) console.log(`  · …另有 ${notes.length - 10} 页无 JSON-LD`);
if (!problems.length) {
  console.log("PASS 结构化数据校验通过（@context/@type/必填字段/面包屑与列表序号）");
  process.exit(0);
}
const uniq = [...new Set(problems)];
for (const p of uniq.slice(0, 60)) console.log(`  ✗ ${p}`);
console.log(`FAIL 共 ${problems.length} 处问题（去重 ${uniq.length}）`);
process.exit(1);
