(function () {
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
      var done = function () { copyBtn.textContent = "已复制"; setTimeout(function () { copyBtn.textContent = "复制结果"; }, 1500); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done);
      } else {
        var ta = document.createElement("textarea");
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); done(); } catch (e) {}
        document.body.removeChild(ta);
      }
    });
  }

  form.addEventListener("reset", function () {
    setTimeout(function () { setOut(""); if (copyBtn) copyBtn.disabled = true; }, 0);
  });

  var DATA = [{"s":"doubao","n":"豆包","c":"chat","r":"cn","p":"freemium","e":5,"q":"免费使用，额度与模型切换以官网为准","g":"中文日常问答与写作的默认入口","v":4.6},{"s":"deepseek","n":"DeepSeek","c":"chat","r":"cn","p":"freemium","e":4,"q":"网页与 App 免费对话，API 按量计费","g":"推理与代码最强的一档中文模型","v":4.8},{"s":"kimi","n":"Kimi","c":"chat","r":"cn","p":"freemium","e":5,"q":"免费使用，长文本与联网额度以官网为准","g":"长文档阅读与资料整理的老手","v":4.3},{"s":"chatgpt","n":"ChatGPT","c":"chat","r":"global","p":"freemium","e":4,"q":"免费档可用基础模型，高级模型有次数限制","g":"全球通用性最好的对话助手","v":3.9},{"s":"claude","n":"Claude","c":"chat","r":"global","p":"freemium","e":4,"q":"免费档有每日消息上限，具体以官网为准","g":"长文写作与代码审阅的细节控","v":3.6},{"s":"metaso","n":"秘塔 AI 搜索","c":"search","r":"cn","p":"freemium","e":5,"q":"基础搜索免费，深度研究等功能按官网额度","g":"给结论也给来源的中文 AI 搜索","v":4.5},{"s":"tiangong","n":"天工 AI","c":"search","r":"cn","p":"freemium","e":4,"q":"搜索与对话免费，高级功能按官网额度","g":"搜索 + 写作 + 文档一条龙","v":4.4},{"s":"nami","n":"纳米 AI 搜索","c":"search","r":"cn","p":"freemium","e":4,"q":"基础搜索免费，智能体与高级模型按官网额度","g":"搜索里塞了一堆现成智能体","v":3.9},{"s":"yuanbao","n":"腾讯元宝","c":"search","r":"cn","p":"freemium","e":5,"q":"免费使用，深度思考与文档解析按官网额度","g":"能读公众号的 AI 助手","v":4.6},{"s":"perplexity","n":"Perplexity","c":"search","r":"global","p":"freemium","e":4,"q":"免费档有每日高级检索次数限制","g":"英文资料检索的事实标准","v":3.8},{"s":"jimeng","n":"即梦 AI","c":"image","r":"cn","p":"freemium","e":5,"q":"每日赠送积分，生成消耗积分，额度以官网为准","g":"中文提示词直接可用的出图工具","v":4.4},{"s":"wanxiang","n":"通义万相","c":"image","r":"cn","p":"freemium","e":4,"q":"每日免费额度，超出按官网计费","g":"中文海报与电商图的老牌选手","v":4.1},{"s":"midjourney","n":"Midjourney","c":"image","r":"global","p":"paid","e":4,"q":"无长期免费额度，需订阅后使用","g":"审美天花板，出图最像作品","v":3.2},{"s":"stable-diffusion","n":"Stable Diffusion","c":"image","r":"global","p":"free","e":2,"q":"开源模型，本地部署不产生调用费用","g":"可控性最强，但要自己折腾","v":4.1},{"s":"dalle","n":"DALL·E 3","c":"image","r":"global","p":"freemium","e":5,"q":"随 ChatGPT 免费档提供有限次数","g":"最听话的提示词执行者","v":3.5},{"s":"kling","n":"可灵 AI","c":"video","r":"cn","p":"freemium","e":4,"q":"每日赠送灵感值，生成按点数扣减","g":"国产视频生成的第一梯队","v":4.3},{"s":"vidu","n":"Vidu","c":"video","r":"cn","p":"freemium","e":4,"q":"注册赠送点数，每日/活动额度以官网为准","g":"参考一致性与多主体控制见长","v":3.9},{"s":"hailuo","n":"海螺 AI","c":"video","r":"cn","p":"freemium","e":4,"q":"每日赠送额度，超出按官网计费","g":"画面质感细腻，擅长氛围镜头","v":3.9},{"s":"runway","n":"Runway","c":"video","r":"global","p":"freemium","e":3,"q":"免费档赠送一次性点数，之后需订阅","g":"影视级工具链，不只是文生视频","v":3.2},{"s":"pika","n":"Pika","c":"video","r":"global","p":"freemium","e":4,"q":"免费档每月赠送点数，分辨率与时长受限","g":"轻量、好玩、适合做特效短视频","v":2.9},{"s":"jianying","n":"剪映","c":"audio","r":"cn","p":"freemium","e":5,"q":"基础功能免费，部分音色与素材需会员","g":"配音、字幕、剪辑一站解决","v":4.6},{"s":"moyin","n":"魔音工坊","c":"audio","r":"cn","p":"freemium","e":5,"q":"部分音色免费试听，导出时长有限制","g":"中文配音音色库最全的一档","v":4.1},{"s":"elevenlabs","n":"ElevenLabs","c":"audio","r":"global","p":"freemium","e":4,"q":"免费档每月字符数有限，商用需付费","g":"英文配音的自然度标杆","v":3.6},{"s":"suno","n":"Suno","c":"audio","r":"global","p":"freemium","e":4,"q":"免费档每日有限次数，商用需订阅","g":"一句话生成完整歌曲","v":3.3},{"s":"fish-audio","n":"Fish Audio","c":"audio","r":"global","p":"freemium","e":3,"q":"提供免费额度，具体以官网为准","g":"开源系 TTS，中文表现不错","v":3.5},{"s":"wps-ai","n":"WPS AI","c":"office","r":"cn","p":"freemium","e":5,"q":"会员内含 AI 次数，具体额度以官网为准","g":"在文档里直接改，不用来回复制","v":4.4},{"s":"feishu-ai","n":"飞书智能伙伴","c":"office","r":"cn","p":"freemium","e":4,"q":"基础版含有限 AI 额度，企业版另议","g":"会议、文档、群聊里的 AI 助手","v":4.3},{"s":"gamma","n":"Gamma","c":"office","r":"global","p":"freemium","e":4,"q":"免费档赠送额度，导出可能带标识","g":"一句话生成能看的 PPT","v":3.4},{"s":"notion-ai","n":"Notion AI","c":"office","r":"global","p":"paid","e":4,"q":"无独立免费档，需随工作区订阅","g":"把笔记库变成可问答的知识库","v":3.1},{"s":"tingwu","n":"通义听悟","c":"office","r":"cn","p":"freemium","e":4,"q":"注册赠送转写时长，超出按官网计费","g":"录音转文字与会议纪要专用","v":4.2},{"s":"lingma","n":"通义灵码","c":"code","r":"cn","p":"freemium","e":5,"q":"个人版免费，企业版另议","g":"国内网络下最省心的代码助手","v":4.5},{"s":"cursor","n":"Cursor","c":"code","r":"global","p":"freemium","e":4,"q":"免费档每月有限高级请求次数","g":"把整个项目交给 AI 改","v":3.9},{"s":"copilot","n":"GitHub Copilot","c":"code","r":"global","p":"freemium","e":4,"q":"提供有限免费额度，学生与开源维护者可申请免费","g":"最成熟的代码补全方案","v":4},{"s":"trae","n":"Trae","c":"code","r":"cn","p":"freemium","e":5,"q":"基础功能免费，高级模型按官网额度","g":"中文友好的 AI IDE，上手快","v":4.3},{"s":"windsurf","n":"Windsurf","c":"code","r":"global","p":"freemium","e":4,"q":"免费档有每月请求限制","g":"Agent 式改代码，自动跑流程","v":3.2},{"s":"coze","n":"扣子 Coze","c":"agent","r":"cn","p":"freemium","e":4,"q":"基础额度免费，模型调用超出按官网计费","g":"零代码搭一个能干活的机器人","v":4.6},{"s":"dify","n":"Dify","c":"agent","r":"cn","p":"freemium","e":3,"q":"开源版免费自部署，云端版有免费额度","g":"能私有化的 LLM 应用平台","v":4.6},{"s":"n8n","n":"n8n","c":"agent","r":"global","p":"freemium","e":3,"q":"开源版自部署免费，云端版按执行次数计费","g":"把 API 和服务串成自动流水线","v":4.2},{"s":"zapier","n":"Zapier","c":"agent","r":"global","p":"freemium","e":5,"q":"免费档每月任务数有限","g":"最省心的跨应用自动化","v":3.6},{"s":"yingdao","n":"影刀 RPA","c":"agent","r":"cn","p":"freemium","e":3,"q":"提供免费版，功能与并发有限","g":"模拟人操作软件，专治没有 API 的系统","v":3.8}];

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

    picked.sort(function (a, b) { return b.v - a.v; });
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
