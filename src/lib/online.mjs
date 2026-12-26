// 五个在线工具的页面结构与前端逻辑（逻辑在构建时写成独立 JS 文件，保持零内联脚本）
import { esc } from "./config.mjs";

const outPanel = (hint) => `<div class="tool-out">
    <div class="tool-out__head">
      <span class="tool-out__t">结果</span>
      <button class="btn btn--sm btn--ghost" type="button" data-copy-result disabled>复制结果</button>
    </div>
    <div class="tool-out__body" id="out" aria-live="polite">${esc(hint)}</div>
  </div>`;

const shell = (form, hint) => `<div class="tool-layout">
  <form class="tool-form" data-tool>
${form}
    <div class="btn-row">
      <button class="btn btn--brand" type="submit">生成结果</button>
      <button class="btn btn--ghost" type="reset">清空</button>
    </div>
  </form>
  ${outPanel(hint)}
</div>`;

const field = (label, id, control, hint) => `<div class="field">
      <label for="${id}">${label}</label>
      ${control}
      ${hint ? `<p class="field__hint">${hint}</p>` : ""}
    </div>`;

/* ---------------------------------------------------------- 1 工具选择器 */
const finderForm = `<div class="field-grid">
${field(
  "你想做什么",
  "f-task",
  `<select id="f-task" name="task">
        <option value="chat">写东西 / 问答 / 改稿</option>
        <option value="search">查资料 / 做调研</option>
        <option value="image">出图 / 做封面海报</option>
        <option value="video">做视频</option>
        <option value="audio">配音 / 做音乐</option>
        <option value="office">文档 / 表格 / 会议</option>
        <option value="code">写代码 / 查报错</option>
        <option value="agent">做自动化 / 智能体</option>
      </select>`
)}
${field(
  "你的熟练度",
  "f-level",
  `<select id="f-level" name="level">
        <option value="new">刚上手，越简单越好</option>
        <option value="mid">会用一些</option>
        <option value="dev">愿意折腾配置和部署</option>
      </select>`
)}
${field(
  "网络条件",
  "f-net",
  `<select id="f-net" name="net">
        <option value="cn">只能国内直连</option>
        <option value="any">有办法访问国外服务</option>
      </select>`
)}
${field(
  "预算",
  "f-budget",
  `<select id="f-budget" name="budget">
        <option value="free">只用免费额度</option>
        <option value="paid">可以小额付费</option>
      </select>`
)}
</div>`;

/* ------------------------------------------------------ 2 绘画提示词 */
const imageForm = `<div class="field-grid">
${field("画面主体", "f-subject", `<input id="f-subject" type="text" placeholder="例如：一杯加冰的柠檬气泡水，杯壁有水珠">`, "写具体物件、数量、材质，别写「好看的东西」")}
${field("风格", "f-style", `<select id="f-style">
        <option>真实摄影</option><option>3D 渲染</option><option>扁平插画</option>
        <option>水彩手绘</option><option>赛博朋克</option><option>国潮插画</option>
        <option>极简线稿</option><option>粘土定格</option>
      </select>`)}
${field("场景 / 背景", "f-scene", `<input id="f-scene" type="text" placeholder="例如：浅木色台面，虚化的绿植背景">`)}
${field("光线", "f-light", `<select id="f-light">
        <option>自然侧光</option><option>柔和棚拍光</option><option>逆光轮廓光</option>
        <option>冷暖对比光</option><option>夜景霓虹光</option><option>低照度氛围光</option>
      </select>`)}
${field("画幅", "f-ratio", `<select id="f-ratio">
        <option value="16:9 横图">16:9 横图（文章封面、Banner）</option>
        <option value="9:16 竖图">9:16 竖图（短视频封面、手机海报）</option>
        <option value="1:1 方图">1:1 方图（头像、商品主图）</option>
        <option value="4:5 竖版">4:5 竖版（小红书、种草图）</option>
      </select>`)}
${field("用途", "f-use", `<select id="f-use">
        <option>文章 / 公众号封面</option><option>电商商品主图</option>
        <option>社交平台配图</option><option>海报主视觉</option><option>头像 / IP 形象</option>
      </select>`)}
${field("留白位置", "f-space", `<select id="f-space">
        <option>不需要留白</option><option>右侧留白放标题</option>
        <option>上方留白放标题</option><option>下方留白放说明</option>
      </select>`)}
${field("不要出现的内容", "f-neg", `<input id="f-neg" type="text" placeholder="例如：文字、水印、多手指">`)}
</div>`;

/* ------------------------------------------------------ 3 视频提示词 */
const videoForm = `<div class="field-grid">
${field("主体与动作", "f-subject", `<input id="f-subject" type="text" placeholder="例如：穿米色风衣的女生推门走进咖啡馆">`, "一句话说清谁在做什么")}
${field("场景", "f-scene", `<input id="f-scene" type="text" placeholder="例如：午后街角咖啡馆，落地窗，窗外有行人">`)}
${field("镜头运动", "f-move", `<select id="f-move">
        <option>固定机位</option><option>缓慢推近</option><option>缓慢拉远</option>
        <option>横向摇镜</option><option>跟随移动</option><option>环绕主体</option><option>手持轻晃</option>
      </select>`)}
${field("景别", "f-shot", `<select id="f-shot">
        <option>特写</option><option>近景</option><option>中景</option><option>全景</option><option>远景</option>
      </select>`)}
${field("时长", "f-dur", `<select id="f-dur"><option>5 秒</option><option>10 秒</option></select>`)}
${field("影像风格", "f-style", `<select id="f-style">
        <option>电影感写实</option><option>胶片颗粒</option><option>日系清透</option>
        <option>广告质感</option><option>动画 / 二次元</option><option>复古 DV</option>
      </select>`)}
${field("画幅", "f-ratio", `<select id="f-ratio"><option>9:16 竖屏</option><option>16:9 横屏</option><option>1:1 方形</option></select>`)}
${field("节奏", "f-pace", `<select id="f-pace"><option>慢节奏，动作舒缓</option><option>正常节奏</option><option>快节奏，动作利落</option></select>`)}
</div>`;

/* ------------------------------------------------------ 4 短剧分镜 */
const storyboardForm = `<div class="field-grid">
${field(
  "一句话剧情",
  "f-plot",
  `<textarea id="f-plot" rows="3" placeholder="例如：外卖员冒雨送餐，发现客户是自己多年未见的同学，两人愣在原地。"></textarea>`,
  "写清「谁 + 遇到什么 + 结果」，越具体分镜越准"
)}
${field("主角", "f-hero", `<input id="f-hero" type="text" placeholder="例如：28 岁外卖员，蓝色雨衣">`)}
${field("时长", "f-dur", `<select id="f-dur"><option value="30">30 秒</option><option value="60">60 秒</option><option value="90">90 秒</option></select>`)}
${field("镜头数", "f-shots", `<select id="f-shots"><option value="6">6 个镜头</option><option value="8">8 个镜头</option><option value="10">10 个镜头</option></select>`)}
${field("风格", "f-style", `<select id="f-style"><option>写实短剧</option><option>日系治愈</option><option>悬疑冷调</option><option>喜剧夸张</option><option>国风古装</option></select>`)}
${field("画幅", "f-ratio", `<select id="f-ratio"><option>9:16 竖屏</option><option>16:9 横屏</option></select>`)}
</div>`;

/* ------------------------------------------------------ 5 Excel 提示词 */
const excelForm = `<div class="field-grid">
${field(
  "你要算什么",
  "f-need",
  `<textarea id="f-need" rows="3" placeholder="例如：按部门统计本月销售额，并标出超过 10 万的部门"></textarea>`,
  "说清「按什么分组、算什么、条件是什么」"
)}
${field("表格结构", "f-cols", `<textarea id="f-cols" rows="3" placeholder="例如：A 列 日期，B 列 部门，C 列 姓名，D 列 金额"></textarea>`, "列出列字母和含义，越具体越准")}
${field("Excel 版本", "f-ver", `<select id="f-ver"><option>Microsoft 365 / Excel 2021</option><option>Excel 2016 / 2019</option><option>WPS 表格</option><option>Google Sheets</option></select>`)}
${field("输出方式", "f-out", `<select id="f-out"><option>一个公式搞定</option><option>分步公式 + 说明</option><option>数据透视表步骤</option></select>`)}
</div>`;

export const ONLINE = [
  {
    slug: "tool-finder",
    name: "AI 工具选择器",
    en: "AI Tool Finder",
    icon: "选",
    kind: "选型工具",
    tagline: "回答四个问题，从全库工具里挑出最适合你的三个。",
    note: "推荐逻辑基于本站工具库的分类、地区、收费与上手难度四项目标条件，不做广告排序；结果只是缩小范围，具体仍建议看工具详情页。",
    form: shell(finderForm, "选好四项条件，点「生成结果」。"),
    js: "finder"
  },
  {
    slug: "image-prompt",
    name: "AI 绘画提示词生成器",
    en: "Image Prompt Builder",
    icon: "绘",
    kind: "提示词工具",
    tagline: "把「我想要一张好看的图」拆成模型能听懂的分段提示词。",
    note: "生成的提示词按「主体—场景—风格—光线—构图—画幅」分段。不同模型对自然语言和关键词的偏好不同，可先整段试，再按结果删减。",
    form: shell(imageForm, "填完左边，点「生成结果」。"),
    js: "image-prompt"
  },
  {
    slug: "video-prompt",
    name: "AI 视频提示词生成器",
    en: "Video Prompt Builder",
    icon: "影",
    kind: "提示词工具",
    tagline: "把镜头语言写进提示词，避免生成结果乱晃、主体乱变。",
    note: "视频模型对「一个镜头一件事」最稳定。多镜头请分段生成再剪辑，不要在一个提示词里塞三个动作。",
    form: shell(videoForm, "填完左边，点「生成结果」。"),
    js: "video-prompt"
  },
  {
    slug: "storyboard",
    name: "短剧分镜生成器",
    en: "Storyboard Builder",
    icon: "镜",
    kind: "分镜工具",
    tagline: "一句话剧情，拆成带景别、时长和台词的镜头表。",
    note: "分镜按「交代—冲突—细节—转折—收尾」的节奏自动分配镜头与时长，得到的是可拍可生成的骨架，台词与细节需要你自己补。",
    form: shell(storyboardForm, "写好剧情，点「生成结果」。"),
    js: "storyboard"
  },
  {
    slug: "excel-formula",
    name: "Excel 公式提示词生成器",
    en: "Excel Prompt Builder",
    icon: "表",
    kind: "办公工具",
    tagline: "把「我要算什么」翻译成 AI 能一次写对的公式请求。",
    note: "AI 写公式最容易错在列结构和版本差异。这个工具会强制你把列字母、版本和输出方式写进提示词，减少来回返工。",
    form: shell(excelForm, "描述需求，点「生成结果」。"),
    js: "excel-formula"
  }
];

/* ------------------------------------------------------------- JS 源码 */
const COMMON = `(function () {
  "use strict";
  var form = document.querySelector("[data-tool]");
  var out = document.getElementById("out");
  var copyBtn = document.querySelector("[data-copy-result]");
  if (!form || !out) return;

  function setOut(text) {
    out.textContent = text;
    if (copyBtn) copyBtn.disabled = !text.trim();
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", function () {
      var text = out.innerText;
      var reset = function () { setTimeout(function () { copyBtn.textContent = "复制结果"; }, 1800); };
      var done = function () { copyBtn.textContent = "已复制"; reset(); };
      var fail = function () { copyBtn.textContent = "复制失败，请手动选择"; reset(); };
      var fallback = function () {
        var ta = document.createElement("textarea");
        var ok = false;
        ta.value = text;
        ta.setAttribute("readonly", "");
        document.body.appendChild(ta);
        ta.select();
        try { ok = document.execCommand("copy"); } catch (e) {}
        document.body.removeChild(ta);
        if (ok) done(); else fail();
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(fallback);
      } else {
        fallback();
      }
    });
  }

  form.addEventListener("reset", function () {
    setTimeout(function () { setOut(""); if (copyBtn) copyBtn.disabled = true; }, 0);
  });
`;

export const finderJs = (tools) => {
  const data = tools.map((t) => ({
    s: t.slug,
    n: t.name,
    c: t.category,
    r: t.region,
    p: t.pricing,
    e: t.score.ease,
    h: t.score.chinese,
    f: t.score.free,
    q: t.freeQuota,
    g: t.tagline,
    v: Math.round((t.score.capability * 0.3 + t.score.chinese * 0.25 + t.score.free * 0.2 + t.score.ease * 0.15 + t.score.ecosystem * 0.1) * 10) / 10
  }));
  return `${COMMON}
  var DATA = ${JSON.stringify(data)};

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var task = document.getElementById("f-task").value;
    var level = document.getElementById("f-level").value;
    var net = document.getElementById("f-net").value;
    var budget = document.getElementById("f-budget").value;

    var pool = DATA.filter(function (t) { return t.c === task; });
    var picked = pool.filter(function (t) {
      if (net === "cn" && t.r !== "cn") return false;
      if (budget === "free" && t.p === "paid") return false;
      if (level === "new" && t.e < 4) return false;
      if (level === "mid" && t.e < 3) return false;
      return true;
    });
    if (!picked.length) picked = pool.filter(function (t) { return !(net === "cn" && t.r !== "cn"); });
    if (!picked.length) picked = pool;

    picked.sort(function (a, b) {
      return b.v - a.v || b.h - a.h || b.f - a.f || b.e - a.e || a.n.localeCompare(b.n, "zh");
    });
    var top = picked.slice(0, 3);

    out.innerHTML = "";
    var head = document.createElement("p");
    head.className = "rec-head";
    head.textContent = "按你的条件（" + (level === "new" ? "新手" : level === "mid" ? "会用一些" : "愿意折腾") + " · " + (net === "cn" ? "仅国内" : "可访问国外") + " · " + (budget === "free" ? "只用免费" : "可付费") + "），优先试这三个：";
    out.appendChild(head);

    var list = document.createElement("ol");
    list.className = "rec-list";
    top.forEach(function (t) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.className = "rec-item";
      a.href = "../../tools/" + t.s + "/";
      var name = document.createElement("span");
      name.className = "rec-item__n";
      name.textContent = t.n;
      var score = document.createElement("span");
      score.className = "rec-item__s";
      score.textContent = t.v.toFixed(1) + " 分";
      var desc = document.createElement("span");
      desc.className = "rec-item__d";
      desc.textContent = t.g + "（" + (t.r === "cn" ? "国内直连" : "需网络条件") + " · " + (t.p === "paid" ? "付费" : "有免费额度") + "）";
      var free = document.createElement("span");
      free.className = "rec-item__f";
      free.textContent = "免费额度：" + t.q;
      a.appendChild(name); a.appendChild(score); a.appendChild(desc); a.appendChild(free);
      li.appendChild(a);
      list.appendChild(li);
    });
    out.appendChild(list);

    var tip = document.createElement("p");
    tip.className = "rec-tip";
    tip.textContent = "结果只用来缩小范围。点进详情页看免费额度、上手步骤和替代方案，再决定先试哪个。";
    out.appendChild(tip);
    if (copyBtn) copyBtn.disabled = false;
  });
})();
`;
};

export const TOOL_JS = {
  "image-prompt": `${COMMON}
  function getVal(id) { var el = document.getElementById(id); return el ? el.value : ""; }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var subject = getVal("f-subject").trim();
    var scene = getVal("f-scene").trim();
    var neg = getVal("f-neg").trim();
    var style = getVal("f-style");
    var light = getVal("f-light");
    var ratio = getVal("f-ratio");
    var use = getVal("f-use");
    var space = getVal("f-space");
    if (!subject) { setOut("先写清画面主体，例如「一杯加冰的柠檬气泡水，杯壁有水珠」。"); return; }
    var lines = [];
    lines.push("【主体】" + subject);
    if (scene) lines.push("【场景】" + scene);
    lines.push("【风格】" + style);
    lines.push("【光线】" + light);
    lines.push("【构图】" + (space === "不需要留白" ? "居中构图，主体占画面主要面积" : space + "，主体偏向另一侧，构图留出干净区域"));
    lines.push("【画幅】" + ratio + "，用途：" + use);
    lines.push("【画质】细节清晰，材质真实，无多余肢体与文字");
    if (neg) lines.push("【负面】不要出现：" + neg);

    var tip = "使用建议：\\n1. 先只改【主体】跑 4 张，挑构图最稳的一张；\\n2. 选中后再加【风格】【光线】迭代，不要一次改三个变量；\\n3. 中文不生效时，把【主体】换成具体名词 + 材质 + 颜色，减少形容词。";
    setOut(lines.join("\\n") + "\\n\\n" + tip);
  });
})();
`,
  "video-prompt": `${COMMON}
  function getVal(id) { var el = document.getElementById(id); return el ? el.value : ""; }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var subject = getVal("f-subject").trim();
    var scene = getVal("f-scene").trim();
    var move = getVal("f-move");
    var shot = getVal("f-shot");
    var dur = getVal("f-dur");
    var style = getVal("f-style");
    var ratio = getVal("f-ratio");
    var pace = getVal("f-pace");
    if (!subject) { setOut("先写清「谁在做什么」，例如「穿米色风衣的女生推门走进咖啡馆」。"); return; }
    var lines = [];
    lines.push("【镜头】" + shot + "，" + move + "，时长 " + dur);
    lines.push("【主体动作】" + subject);
    if (scene) lines.push("【场景】" + scene);
    lines.push("【风格】" + style + "，" + pace);
    lines.push("【画面要求】主体保持一致，不突然变形；背景不闪烁；光线稳定；" + ratio);
    lines.push("【负面】不要出现：画面跳动、主体换人、多余肢体、文字水印");

    var tip = "使用建议：\\n1. 一个提示词只写一个动作，多镜头请分开生成再剪；\\n2. 先生成 5 秒试镜头运动，稳定后再上 10 秒；\\n3. 图生视频时，首帧图要和【场景】一致，否则模型会硬转场。";
    setOut(lines.join("\\n") + "\\n\\n" + tip);
  });
})();
`,
  storyboard: `${COMMON}
  function getVal(id) { var el = document.getElementById(id); return el ? el.value : ""; }

  function beats(text) {
    var parts = text.split(/[。！？；\\n]/).map(function (s) { return s.trim(); }).filter(Boolean);
    return parts.length ? parts : [text];
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var plot = getVal("f-plot").trim();
    var hero = getVal("f-hero").trim();
    var scene = "";
    var dur = parseInt(getVal("f-dur"), 10) || 30;
    var shotCount = parseInt(getVal("f-shots"), 10) || 6;
    var style = getVal("f-style");
    var ratio = getVal("f-ratio");
    if (!plot) { setOut("先写一句剧情：谁 + 遇到什么 + 结果。"); return; }
    var shots = [];
    var baseDuration = Math.floor(dur / shotCount);
    var extraSeconds = dur % shotCount;
    var units = beats(plot);
    var pattern = [
      ["全景", "交代环境与时间，让观众知道在哪"],
      ["中景", "主角进入画面，露出状态"],
      ["近景", "把冲突或需求摆出来"],
      ["特写", "抓住一个具体细节（手、眼神、物品）"],
      ["中景", "转折发生的一刻"],
      ["近景", "情绪落点"],
      ["特写", "关键道具或信息"],
      ["全景", "结果与关系定格"],
      ["中景", "补充一个动作，避免收得太快"],
      ["空镜", "留白收尾，带一句字幕"]
    ];

    for (var i = 0; i < shotCount; i += 1) {
      var p = pattern[i % pattern.length];
      var beat = units[Math.min(i, units.length - 1)];
      shots.push({
        no: i + 1,
        duration: baseDuration + (i < extraSeconds ? 1 : 0),
        size: p[0],
        desc: (i === 0 ? "场景：" + (scene || "按剧情设定") + "。" : "") + p[1] + "。" + (beat ? "对应剧情：" + beat + "。" : ""),
        line: i === 0 ? "字幕：故事开始" : i === shotCount - 1 ? "字幕：收尾一句态度" : ""
      });
    }

    var lines = [];
    lines.push("分镜表 · " + style + " · " + ratio + " · 计划 " + shotCount + " 镜 / 合计 " + dur + " 秒");
    lines.push("主角设定：" + (hero || "按剧情补写年龄、穿着、状态"));
    lines.push("");
    shots.forEach(function (s) {
      lines.push("镜 " + s.no + "｜" + s.size + "｜" + s.duration + " 秒");
      lines.push("画面：" + s.desc);
      lines.push("台词/字幕：" + (s.line || "（无，靠画面推进）"));
      lines.push("");
    });
    lines.push("拍摄/生成建议：");
    lines.push("1. 同一场景的镜头连续生成，保持服装、光线一致；");
    lines.push("2. 每镜只写一个动作，超过 3 秒的动作拆成两镜；");
    lines.push("3. 情绪镜头优先用特写，环境信息交给全景；");
    lines.push("4. 台词先写字幕再配音，避免口型对不上。");
    setOut(lines.join("\\n"));
  });
})();
`,
  "excel-formula": `${COMMON}
  function getVal(id) { var el = document.getElementById(id); return el ? el.value : ""; }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var need = getVal("f-need").trim();
    var cols = getVal("f-cols").trim();
    var ver = getVal("f-ver");
    var outType = getVal("f-out");
    if (!need) { setOut("先写清你要算什么，例如「按部门统计本月销售额」。"); return; }
    var lines = [];
    lines.push("你是一名 Excel 公式专家。请按下面的信息给我可用结果。");
    lines.push("");
    lines.push("【表格结构】");
    lines.push(cols || "（未填写，请先按我的描述假设列结构，并在回答开头列出你的假设）");
    lines.push("");
    lines.push("【我要实现】");
    lines.push(need);
    lines.push("");
    lines.push("【环境与要求】");
    lines.push("- 软件版本：" + ver);
    lines.push("- 输出方式：" + outType);
    lines.push("- 只能用该版本支持的函数，不要用我需要额外插件才能用的方案");
    lines.push("- 公式必须可以直接粘贴使用，引用区域写成具体单元格范围");
    lines.push("");
    lines.push("【回答格式】");
    lines.push("1. 一句话说明思路；");
    lines.push("2. 给出完整公式（放在代码块里）；");
    lines.push("3. 逐段解释公式在做什么；");
    lines.push("4. 列出 2 个常见报错及原因（如 #VALUE!、#N/A）。");
    lines.push("");
    lines.push("如果我的描述有歧义，先问一个问题再给公式。");
    setOut(lines.join("\\n") + "\\n\\n—— 把上面整段发给你常用的 AI（豆包 / DeepSeek / ChatGPT）即可。");
  });
})();
`
};
