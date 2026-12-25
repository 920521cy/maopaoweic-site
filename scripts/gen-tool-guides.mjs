// 批量生成「每个工具一篇上手教程」v2
// 规格对齐对标站：11 节、2000 字上下。内容全部由 src/data/tools.json 的字段推导，
// 不抄任何外部文章，也不编造额度、价格与实测数据。
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const tools = JSON.parse(readFileSync(join(root, "src/data/tools.json"), "utf8"));
const cats = JSON.parse(readFileSync(join(root, "src/data/categories.json"), "utf8"));
const catMap = Object.fromEntries(cats.map((c) => [c.slug, c]));

const W = { capability: 0.3, chinese: 0.25, free: 0.2, ease: 0.15, ecosystem: 0.1 };
const scoreOf = (t) => Object.entries(W).reduce((s, [k, w]) => s + (t.score?.[k] || 0) * w, 0);

const PLATFORM_LABEL = {
  web: "网页",
  desktop: "桌面客户端",
  mobile: "手机 App",
  api: "API",
  extension: "浏览器插件",
  ide: "IDE 插件",
  "self-host": "自部署"
};

// 按分类准备的差异化措辞，避免 252 篇用同一套句子
const CAT = {
  chat: {
    first: "把一段你已经写好的文字丢进去，让它改成更口语的版本",
    prep: "多数对话工具注册即可用，但要先想清楚这次是「写东西」还是「查东西」——两种用法提问方式完全不同。",
    tip: [
      "对话类工具最常见的问题是「越改越虚」：让它一次只改一个维度（删冗余、换语气、加例子），比笼统说「优化一下」有效得多。",
      "长对话会失忆：重要前提（读者是谁、禁用什么词）建议每轮复述一次，或固定写在系统提示里。",
      "它不会主动承认不知道，涉及数字、法规、人名时要求它指出依据，拿不准的必须自己核。",
      "同一需求先看它第一版的结构对不对，结构错了继续打磨只是把错误写得更长。"
    ],
    compare: "对话类工具同质化最严重，差别主要在三处：中文语感、上下文长度、能不能联网查资料。"
  },
  search: {
    first: "拿一个你手头正在查的问题，让它带出处回答一遍",
    prep: "搜索类工具的价值在「出处」两个字，用之前先确认它给出的是可点开的原文链接，而不是把摘要当结论。",
    tip: [
      "看到答案先点引用：如果三条来源都指向同一篇通稿，这个结论的可信度要打折。",
      "时效性问题必须看来源日期，旧文被摘要成新事实是最常见的坑。",
      "问得越具体越好：带上时间、地点、行业限定，泛泛的提问只会得到泛泛的答案。",
      "把它当「找线索」而不是「下判断」：判决、政策、医疗结论一律回到原始发布机构核。"
    ],
    compare: "搜索类工具要比的不是回答漂不漂亮，而是引用能不能点开、是不是原文、有没有时间戳。"
  },
  image: {
    first: "出一张 16:9 的封面图，主体写清楚、风格写一句就够",
    prep: "先准备主体素材（产品图、人物照或明确的主体描述），再想清楚出图用途——封面、详情图、海报的构图要求彼此冲突。",
    tip: [
      "提示词堆太多风格词会互相打架：先定主体和构图，再一层一层加风格。",
      "手、字、细密纹理是最容易崩的三处，重要图留出重绘预算。",
      "同一提示词连出四张再挑，比反复微调同一张更省时间。",
      "商用前确认授权范围：免费档通常带水印或禁止商用，别等到投放才发现。"
    ],
    compare: "图像类工具的分水岭是「可控性」：能不能局部重绘、能不能锁构图、能不能批量出一致风格。"
  },
  video: {
    first: "出 5 秒的一个镜头，先看动作自不自然",
    prep: "准备一段 15 秒以内的镜头思路（谁、在哪、做什么），确认素材版权，并留出反复生成的时间预算。",
    tip: [
      "一次生成十几秒很容易崩，先用 5 秒把镜头跑通，再拼成完整段落。",
      "人物一致性靠「锁角色参考图」，光靠文字描述换镜头就会换脸。",
      "口型和字幕一定要在导出前逐段看，事后返工比重生成更贵。",
      "积分制平台要算清每秒消耗，长片先做分镜预算再动手。"
    ],
    compare: "视频类工具看三件事：单镜头稳定性、角色一致性、有没有首尾帧控制。"
  },
  audio: {
    first: "把 100 字旁白转成语音，听一遍断句对不对",
    prep: "准备好要读的文本并先改一遍断句（长句拆短），商用配音还要确认音色授权。",
    tip: [
      "先定音色和语速，再调情感；顺序反了每次都要重来。",
      "多音字和英文缩写是中文 TTS 的高频错点，导出前逐句听一遍。",
      "克隆音色必须拿到本人授权，商用尤其注意，平台条款也要看。",
      "长文本分段生成再拼，整段一次性跑容易在中间断句处出错。"
    ],
    compare: "音频类工具的差别在自然度、情绪可控性和授权条款，不在音色数量。"
  },
  office: {
    first: "把一份会议记录整理成三条待办",
    prep: "准备好原始文件（Word、表格、PDF 或大纲），并想清楚交付格式：要 PPTX、文档还是只要文字。",
    tip: [
      "让它直接改原文件前先另存一份，格式和样式容易被打乱。",
      "表格里的公式和引用最容易出错，生成后逐格核对关键单元格。",
      "模板好看不等于内容对：结构生成完，数据必须换成自己的真实数字。",
      "下载次数常按次计费，定稿前别反复导出试效果。"
    ],
    compare: "办公类工具比的是「能不能保住原格式」，以及模板是否符合国内汇报习惯。"
  },
  code: {
    first: "让它解释你项目里一个看不懂的函数",
    prep: "先准备好能复现的最小环境和一个具体问题，别把整个项目丢进去让它自由发挥。",
    tip: [
      "别让它一次改多个文件，改完先跑测试再继续下一步。",
      "它给的接口和参数名会「看起来很对」，装包前先查官方文档确认存在。",
      "让它先出改动计划再执行，比直接改代码更容易发现跑偏。",
      "看不懂的代码不要直接合并，先要求它逐行解释意图。"
    ],
    compare: "代码类工具的分水岭是上下文能读多少、能不能跑测试、改动是否可控。"
  },
  agent: {
    first: "做一个只有两步的自动流程，比如「抓取 → 汇总」",
    prep: "先把要自动化的流程写成三到五步的文字版，明确每一步的输入输出，再决定接哪些系统。",
    tip: [
      "先跑通只有两步的最小流程，再加节点；一次搭完很难定位是哪一步错了。",
      "给 Agent 的权限要收窄：只授权需要的目录和接口，别图省事给全权限。",
      "自动化最怕「静默失败」，每一步都要有日志或通知，否则错了很久才发现。",
      "涉及对外发送（邮件、消息、下单）的节点，先加人工确认再放开。"
    ],
    compare: "Agent 类工具比的是可控性与可观测性：能不能看到每一步在做什么、出错能不能回滚。"
  }
};

const PLAT_PREP = {
  web: "打开浏览器就能用，不用装环境",
  desktop: "需要下载客户端，注意系统版本与显卡要求",
  mobile: "手机 App 为主，第一次用建议在手机上完成登录与授权",
  api: "要先拿到 API Key，并把调用放进自己的程序里",
  extension: "装浏览器插件后跟随网页使用，注意只在可信站点启用",
  ide: "在编辑器里装插件并登录账号",
  "self-host": "需要自己准备机器与运行环境，部署和升级都归你管"
};

const prepOf = (tool) => {
  const list = [];
  const plats = tool.platforms || ["web"];
  list.push(`**账号与入口**：${plats.map((p) => PLAT_PREP[p] || p).join("；")}。`);
  if (tool.region === "global") list.push("**网络**：海外服务，国内访问可能需要稳定的国际网络，登录与支付环节最容易卡住。");
  else list.push("**网络**：国内服务，一般可直接访问，遇到维护公告避开高峰即可。");
  if (tool.pricing === "paid") list.push(`**预算**：这是付费型工具（${tool.price}），先确认能用试用额度验证效果，再决定是否投入。`);
  else if (tool.pricing === "freemium") list.push(`**预算**：免费额度为「${tool.freeQuota}」，先用免费档验证能不能解决你的问题，再考虑付费。`);
  else list.push("**预算**：免费使用，暂时不需要付费预算。");
  const needsMaterial = /上传|导入|素材|图片|文档|音频|视频|文件/.test(tool.steps.join(""));
  if (needsMaterial) list.push("**素材**：先把要处理的文件或图片准备好，放在一个固定目录里，省得每次翻找。");
  return list;
};

const START = ["先", "建议先", "第一次用，先"];
const CLOSE = [
  "上手这件事不需要一次学完，先把一个真实任务跑通，剩下的细节都是在用的过程中补上的。",
  "别把工具当考核：先让它替你干一件已经会干的事，确认省时间了，再扩大使用范围。",
  "真正决定好不好用的是你自己那类任务，所以第一周尽量多换两个场景试，而不是在同一种任务上反复调参。",
  "工具的上限是练出来的：同一个功能，做第三遍时的结果一定比第一遍稳，这中间差的只是熟练度。",
  "如果一周之后你还在频繁返工，问题多半不在工具，而在需求描述和输入素材，先把这两样理顺。",
  "把常用的那套参数或提示词存成模板，下次直接改主体，能省掉大半重复劳动。"
];

// 同义变体池：同一层意思写 4–6 种说法，按篇序轮换，避免 252 篇共用一句话
const P = {
  boundary: [
    "${at(P.boundary, index)}",
    "能力边界就在这几块之内，越界的需求交给更专的工具更省事。",
    "换句话说，这几项之外它并不擅长，别指望一个工具吃下所有环节。",
    "它的长处集中在这几项，其余环节要么做不深，要么干脆没有。",
    "把这几项当成它的主战场，跑题的需求换工具比硬调更快。"
  ],
  scoreNote: [
    "${at(P.scoreNote, index)}",
    "这个分数来自公开资料，没有做大规模实测，只适合横向比较，不适合当成绝对评价。",
    "评分口径见榜单方法页：按公开信息折算，用于同类对比，不代表真实使用体验。",
    "分数的作用是排序，不是结论；具体好不好用，还得看你那类任务能不能跑通。",
    "这是我们按公开信息折算的分，供同类横向参考，不构成对工具能力的定论。"
  ],
  altHigh: [
    "${at(P.altHigh, index)}",
    "分数更高的工具一般更全能，但也往往更重、更贵，先看它的复杂度能不能接受。",
    "它排得更前，优点是覆盖更全，缺点常常是学习成本更高。",
    "评分优势通常体现在稳定性和功能完整度上，代价是要花更多时间上手。",
    "它整体更强，但如果你的需求很窄，这份强可能用不上。"
  ],
  altLow: [
    "${at(P.altLow, index)}",
    "分数低一点不代表不好用，它往往在某个细分场景上更轻、更快。",
    "它整体弱一些，但胜在轻量和专注，简单任务反而更省事。",
    "评分略逊，适合当成第二方案：主工具额度用尽或出问题时顶上来。",
    "它排在后面，更多是因为功能面窄，而不是做得差。"
  ],
  baseline: [
    "${at(P.baseline, index)}",
    "这一遍的目标不是出成品，而是拿到一个可对比的基线。有了基线，后面每次调整都能看出是变好还是变差。",
    "第一份结果先留着别删，它是你后面判断「改动有没有用」的唯一参照。",
    "流程跑通之后再看效果：方向不对就换思路，细节不好才值得反复调。",
    "把这次的操作记下来（用什么输入、改了什么参数），下次复现能省一半时间。"
  ],
  priceNote: [
    "${at(P.priceNote, index)}",
    "额度和价格经常变，付款前回官网确认一遍再用。",
    "以上是核验时的政策，正式下单前建议再看一眼官网的最新说明。",
    "别照抄这里的数字做预算，实际以官网当时显示的为准。",
    "这类工具的价格调整很频繁，做长期预算时多留一点余量。"
  ],
  judge: [
    "${at(P.judge, index)}",
    "怎么判断值不值得长期用？看你每周会不会主动打开它一次。会，就值得固定入口；不会，收藏夹就够了。",
    "一个实用的标准：它能不能稳定解决你重复出现的那类任务。能，就留着；只是偶尔好奇，别投入学习成本。",
    "先别问「它强不强」，先问「我一个月会用几次」。次数决定要不要付费，也决定要不要花时间学。",
    "适合与否不看功能表，而看你的任务频率：高频就深耕，低频就当成应急备选。"
  ],
  choose: [
    "${at(P.choose, index)}",
    "挑工具的顺序建议反过来：先锁定你最高频的那类任务，再验证免费额度够不够跑完一次，评分放最后。",
    "按需求筛，不按评分筛：能解决你手上这件事的，才是对的那个。分数只用来在同分候选里做加法。",
    "三个筛子依次过：任务对不对口、额度够不够用、团队能不能上手。三关都过再看分数。",
    "如果两个工具都够用，选上手更快的那个；工具的价值在于你多快能拿到结果。"
  ]
};
const at = (arr, i) => arr[i % arr.length];

// 从 2026-12-10 往前排，每 4 篇错开一天
const startDate = new Date("2026-12-10T00:00:00+08:00");
const dateOf = (i) => new Date(startDate.getTime() - Math.floor(i / 4) * 86400000).toISOString().slice(0, 10);

let count = 0;
tools.forEach((tool, index) => {
  const cat = catMap[tool.category];
  const C = CAT[tool.category] || CAT.chat;
  const platforms = (tool.platforms || ["web"]).map((p) => PLATFORM_LABEL[p] || p).join(" / ");
  const alts = (tool.alternatives || []).map((s) => tools.find((t) => t.slug === s)).filter(Boolean);
  const cons = tool.cons && tool.cons.length ? tool.cons : ["免费额度有次数限制，重任务要排队"];
  const faq = (tool.faq || []).slice(0, 3);
  const sc = scoreOf(tool);
  const rankList = [...tools.filter((t) => t.category === tool.category)].sort(
    (a, b) => scoreOf(b) - scoreOf(a) || a.name.localeCompare(b.name, "zh")
  );
  const pos = rankList.findIndex((t) => t.slug === tool.slug) + 1;
  const usesCases = `../../articles/use-${tool.slug}/`;

  const derived = [
    {
      q: `${tool.name}免费就能一直用吗？`,
      a: `当前免费政策是「${tool.freeQuota}」，付费档为「${tool.price}」。额度和价格会调整，下单前以官网为准，本篇核验于 ${tool.verifiedAt}。`
    },
    {
      q: `${tool.name}支持哪些平台？`,
      a: `支持 ${platforms}。如果你要在团队里推广，先确认每位成员的设备和账号都能满足这个组合，再统一安排。`
    }
  ];
  const allFaq = [...faq, ...derived].slice(0, 5);

  const body = `## 要点速览

- **定位**：${tool.tagline}
- **归属**：${cat.name} · ${tool.region === "cn" ? "国内工具" : "海外工具"} · ${tool.pricing === "free" ? "免费" : tool.pricing === "freemium" ? "免费 + 付费" : "付费"}
- **免费额度**：${tool.freeQuota}
- **付费方案**：${tool.price}
- **支持平台**：${platforms}
- **本站评分**：综合 ${sc.toFixed(1)} / 5，在 ${cat.name}类 ${rankList.length} 个工具里排第 ${pos} 位（[评分方法](../../rankings/method/)）

## ${tool.name} 是什么

${tool.intro}

一句话记住它：**${tool.tagline}**。

它属于${cat.name}这条线，背后是 ${tool.vendor}。从能力上看，主要是这几块：${tool.features.join("；")}。${at(P.boundary, index)}

本站给的综合分是 ${sc.toFixed(1)} / 5，五个维度分别是：能力 ${tool.score.capability}、中文 ${tool.score.chinese}、免费额度 ${tool.score.free}、上手难度 ${tool.score.ease}、生态 ${tool.score.ecosystem}。${at(P.scoreNote, index)}

## 这个工具适合什么人用

适合这几类人：

${tool.fitFor.map((f) => `- ${f}`).join("\n")}

不太适合的情况也要说清楚：${cons[0]}。如果这一点正好卡在你的核心需求上，先别硬上，往下看「和同类工具比」那一节，换个更对症的。

${at(P.judge, index)}

## 上手前要准备什么

${prepOf(tool)
  .map((x) => `- ${x}`)
  .join("\n")}

${C.prep}

## ${tool.name} 怎么用：完整操作步骤

${START[index % START.length]}只做一件小事，把流程跑通：${C.first}。下面按顺序走一遍。

${tool.steps
  .map(
    (s, i) => `**第 ${i + 1} 步：${s}**

这一步是整个流程里最容易被跳过的一环，做完再往下走。${
      i === 0
        ? "第一次不要追求效果，先确认能跑通、能看到结果。"
        : i === tool.steps.length - 1
          ? "拿到第一份结果后先别急着优化，判断「方向对不对」比「细节好不好」更重要。"
          : "如果这一步的结果明显不对，先回头看上一步的输入，而不是在这里反复试。"
    }`
  )
  .join("\n\n")}

${at(P.baseline, index)}

## 免费额度和付费方案怎么选

当前政策：免费额度是「${tool.freeQuota}」，付费方案是「${tool.price}」。

按使用强度分三种情况看：

- **偶尔用**（每周几次、每次几分钟）：免费额度基本够用，先别付费。这类工具真正的成本不是钱，是你重新熟悉界面的时间。
- **稳定用**（每天都会打开、单次处理内容较长）：免费档的速度、排队和导出限制会开始硌人，这时候付费买的是稳定性和时间。
- **团队或商用**：重点不在额度，而在授权范围、成员席位和数据归属，这三项要提前问清楚，别等做完图、发完稿才发现不能商用。

${at(P.priceNote, index)}本篇信息核验于 ${tool.verifiedAt}。

## 用这个工具容易踩哪些坑

${[...cons, ...C.tip]
  .slice(0, 5)
  .map((t) => `- ${t}`)
  .join("\n")}

${C.compare}

## 和同类工具比，它处在什么位置

在${cat.name}这条线上，${tool.name}的综合分 ${sc.toFixed(1)} 排在 ${rankList.length} 个工具的第 ${pos} 位。分数接近不代表可以互换，真正决定选择的是下面这几处差异。

${
  alts.length
    ? alts
        .map(
          (a) =>
            `- **${a.name}**（综合 ${scoreOf(a).toFixed(1)}）：${a.tagline}。免费额度：${a.freeQuota}。${
              scoreOf(a) > sc
                ? "${at(P.altHigh, index)}"
                : "${at(P.altLow, index)}"
            }`
        )
        .join("\n")
    : "- 同类替代还在补充中，可以先看分类页里的其他选择。"
}

${at(P.choose, index)}

## 常见问题

${allFaq.map((f) => `**${f.q}**\n\n${f.a}`).join("\n\n")}

## 本文涉及的工具

- [${tool.name} 工具页](../../tools/${tool.slug}/)
- [${tool.name} 的 5 个玩法](${usesCases})
${alts.map((a) => `- [${a.name}](../../tools/${a.slug}/)：${a.tagline}`).join("\n")}

## 接着读这几篇

- [${cat.name}排行榜](../../rankings/${cat.slug}/)：同类工具的完整座次与评分明细
- [评分方法与权重](../../rankings/method/)：分数怎么算，核验日期怎么看
- [AI 工具选择器](../../online/tool-finder/)：不确定用哪个，按任务缩一遍范围
- [全部上手教程](../../articles/)：按分类和类型筛

---

${CLOSE[index % CLOSE.length]}
`;

  const front = `---
title: ${tool.name} 怎么用：从注册到第一份成果的完整步骤
description: ${tool.name}（${tool.en}）完整上手指南：定位与能力边界、适合人群、上手前准备、分步操作、免费额度与付费方案、常见坑、同类工具对比与常见问题。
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

console.log(`已生成 ${count} 篇工具上手教程（11 节版）`);
