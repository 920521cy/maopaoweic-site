#!/usr/bin/env node
/**
 * 主动推送 URL 给搜索引擎
 *
 * 用法：
 *   node scripts/submit-urls.mjs --indexnow                推送 sitemap 全部 URL 给 Bing / Yandex
 *   node scripts/submit-urls.mjs --indexnow --recent 30    只推送最新 30 篇教程
 *   node scripts/submit-urls.mjs --baidu <TOKEN>           推送给百度（全量，受当日配额限制）
 *   node scripts/submit-urls.mjs --baidu-daily <TOKEN>     每日轮转推送（默认 10 条，自动跳过已推过的）
 *   node scripts/submit-urls.mjs --baidu-daily <TOKEN> --dry  只打印今天的队列，不发请求
 *   node scripts/submit-urls.mjs --dry                     只打印将要推送的 URL，不发请求
 *
 * 说明：
 * - IndexNow 不需要注册账号，只要根目录存在 {key}.txt 且内容与 key 一致即可。
 * - 百度需要先在 ziyuan.baidu.com 完成站点验证并取得 token。
 * - 百度普通收录接口每日配额很小（新站通常 10 条/天），因此用 --baidu-daily 每天推几条，
 *   优先推首页与栏目页，再推教程，进度记录在 .baidu-push-state.json。
 * - Google 不支持这两种接口，只能在 Search Console 里手动请求编入索引。
 */

import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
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

/* 每日轮转：优先栏目页，再教程；已推过的跳过。
   状态文件放在 scripts/ 下：该目录被 _routes.json + 中间件整体挡掉，不会被当静态资源公开。 */
const STATE_PATH = join(root, "scripts", ".baidu-push-state.json");
const daily = has("--baidu-daily") ? Number(valueOf("--daily-count") || 10) : 0;

let queue = urls;
if (daily > 0) {
  let state = { pushed: [] };
  if (existsSync(STATE_PATH)) {
    try {
      state = JSON.parse(readFileSync(STATE_PATH, "utf8"));
    } catch {
      state = { pushed: [] };
    }
  }
  const done = new Set(state.pushed || []);
  /* 首页与核心栏目页优先，其次分类页，再工具页，最后才是教程长尾。
     注意：这里只能放真实存在的栏目索引页。教程区是 /articles/，没有 /guide/。 */
  const CORE = [
    "/",
    "/tools/",
    "/articles/",
    "/rankings/",
    "/categories/",
    "/online/",
    "/cases/",
    "/topics/",
    "/tags/",
    "/about/",
    "/submit/",
    "/service/"
  ];
  const rank = (u) => {
    const p = new URL(u).pathname;
    const ci = CORE.indexOf(p);
    if (ci >= 0) return ci;
    if (p.startsWith("/tools/")) return 100;
    if (p.startsWith("/categories/") || p.startsWith("/tags/") || p.startsWith("/rankings/"))
      return 200;
    if (p.startsWith("/articles/")) return 1000;
    return 300;
  };
  queue = urls
    .filter((u) => !done.has(u))
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, daily);
  console.log(`今日轮转队列 ${queue.length} 条（已推过 ${done.size} 条）`);
}

if (has("--dry")) {
  queue.slice(0, 20).forEach((u) => console.log("  " + u));
  if (queue.length > 20) console.log(`  …其余 ${queue.length - 20} 个`);
  process.exit(0);
}

const post = async (endpoint, body, label, headers) => {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: headers || { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(body)
  });
  const text = await res.text();
  console.log(`${label} → HTTP ${res.status} ${text.slice(0, 200)}`);
  return { status: res.status, text };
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

/* 百度：全量或每日轮转 */
const baidu = valueOf("--baidu") || valueOf("--baidu-daily");
if (baidu) {
  const batch = daily > 0 ? queue : urls;
  if (!batch.length) {
    console.log("本轮没有需要推送的 URL（可能已全部推过）");
  }
  for (let i = 0; i < batch.length; i += 2000) {
    const chunk = batch.slice(i, i + 2000);
    const endpoint = `http://data.zz.baidu.com/urls?site=https://${HOST}&token=${encodeURIComponent(baidu)}`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: chunk.join("\n")
    });
    const text = await res.text();
    console.log(`百度第 ${i / 2000 + 1} 批（${chunk.length} 条）→ HTTP ${res.status} ${text.slice(0, 200)}`);
    /* 记录已成功推送的 URL */
    if (daily > 0 && res.status === 200) {
      try {
        const data = JSON.parse(text);
        if (typeof data.success === "number" && data.success > 0) {
          let state = { pushed: [] };
          if (existsSync(STATE_PATH)) {
            try {
              state = JSON.parse(readFileSync(STATE_PATH, "utf8"));
            } catch {
              state = { pushed: [] };
            }
          }
          const set = new Set(state.pushed || []);
          chunk.slice(0, data.success).forEach((u) => set.add(u));
          state.pushed = [...set];
          state.updatedAt = new Date().toISOString();
          writeFileSync(STATE_PATH, JSON.stringify(state, null, 2), "utf8");
          console.log(`已记录进度：累计 ${state.pushed.length} 条`);
        }
      } catch {
        console.log("返回不是 JSON，跳过进度记录");
      }
    }
  }
}

if (!has("--indexnow") && !baidu) {
  console.log("没有指定推送目标。加 --indexnow 或 --baidu <TOKEN>");
}
