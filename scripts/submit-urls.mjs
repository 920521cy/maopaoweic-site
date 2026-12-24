#!/usr/bin/env node
/**
 * 主动推送 URL 给搜索引擎
 *
 * 用法：
 *   node scripts/submit-urls.mjs --indexnow              推送 sitemap 全部 URL 给 Bing / Yandex
 *   node scripts/submit-urls.mjs --indexnow --recent 30  只推送最新 30 篇教程
 *   node scripts/submit-urls.mjs --baidu <TOKEN>         推送给百度（token 来自百度搜索资源平台）
 *   node scripts/submit-urls.mjs --dry                   只打印将要推送的 URL，不发请求
 *
 * 说明：
 * - IndexNow 不需要注册账号，只要根目录存在 {key}.txt 且内容与 key 一致即可。
 * - 百度需要先在 ziyuan.baidu.com 完成站点验证并取得 token。
 * - Google 不支持这两种接口，只能在 Search Console 里手动请求编入索引。
 */

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = "D:/projects/maopaoweic-site";
const HOST = "maopaoweic.top";

const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const valueOf = (f) => {
  const i = args.indexOf(f);
  return i >= 0 ? args[i + 1] : undefined;
};

/* 找到根目录里的 IndexNow key 文件（32 位 hex 的 .txt） */
const keyFile = readdirSync(root).find((n) => /^[0-9a-f]{32}\.txt$/.test(n));
const KEY = keyFile ? readFileSync(join(root, keyFile), "utf8").trim() : null;

/* 待推送的 URL */
let urls = [];
if (has("--recent")) {
  const n = Number(valueOf("--recent") || 30);
  const feed = readFileSync(join(root, "feed.xml"), "utf8");
  urls = [...feed.matchAll(/<loc>([^<]+)<\/loc>|<link>([^<]+)<\/link>/g)]
    .map((m) => m[1] || m[2])
    .filter((u) => u && /\/articles\/[^/]+\/$/.test(u))
    .slice(0, n);
} else {
  const sitemap = readFileSync(join(root, "sitemap.xml"), "utf8");
  urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
}

if (!urls.length) {
  console.error("没有可推送的 URL");
  process.exit(1);
}

console.log(`待推送 ${urls.length} 个 URL`);

if (has("--dry")) {
  urls.slice(0, 10).forEach((u) => console.log("  " + u));
  if (urls.length > 10) console.log(`  …其余 ${urls.length - 10} 个`);
  process.exit(0);
}

const post = async (endpoint, body, label) => {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(body)
  });
  const text = await res.text();
  console.log(`${label} → HTTP ${res.status} ${text.slice(0, 200)}`);
  return res.status;
};

if (has("--indexnow")) {
  if (!KEY) {
    console.error("根目录没有 32 位 hex 的 IndexNow key 文件，先创建再推送");
    process.exit(1);
  }
  // IndexNow 单次上限 10000 条
  for (let i = 0; i < urls.length; i += 10000) {
    const chunk = urls.slice(i, i + 10000);
    await post(
      "https://api.indexnow.org/indexnow",
      { host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList: chunk },
      `IndexNow 第 ${i / 10000 + 1} 批（${chunk.length} 条）`
    );
  }
}

const baidu = valueOf("--baidu");
if (baidu) {
  // 百度普通收录接口，单次上限 2000 条
  for (let i = 0; i < urls.length; i += 2000) {
    const chunk = urls.slice(i, i + 2000);
    const endpoint = `http://data.zz.baidu.com/urls?site=https://${HOST}&token=${encodeURIComponent(baidu)}`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: chunk.join("\n")
    });
    console.log(`百度第 ${i / 2000 + 1} 批（${chunk.length} 条）→ HTTP ${res.status} ${(await res.text()).slice(0, 200)}`);
  }
}

if (!has("--indexnow") && !baidu) {
  console.log("没有指定推送目标。加 --indexnow 或 --baidu <TOKEN>");
}
