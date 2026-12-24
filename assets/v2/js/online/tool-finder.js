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

  var DATA = [{"s":"doubao","n":"豆包","c":"chat","r":"cn","p":"freemium","e":5,"q":"免费使用，额度与模型切换以官网为准","g":"中文日常问答与写作的默认入口","v":4.6},{"s":"deepseek","n":"DeepSeek","c":"chat","r":"cn","p":"freemium","e":4,"q":"网页与 App 免费对话，API 按量计费","g":"推理与代码最强的一档中文模型","v":4.8},{"s":"kimi","n":"Kimi","c":"chat","r":"cn","p":"freemium","e":5,"q":"免费使用，长文本与联网额度以官网为准","g":"长文档阅读与资料整理的老手","v":4.3},{"s":"chatgpt","n":"ChatGPT","c":"chat","r":"global","p":"freemium","e":4,"q":"免费档可用基础模型，高级模型有次数限制","g":"全球通用性最好的对话助手","v":3.9},{"s":"claude","n":"Claude","c":"chat","r":"global","p":"freemium","e":4,"q":"免费档有每日消息上限，具体以官网为准","g":"长文写作与代码审阅的细节控","v":3.6},{"s":"metaso","n":"秘塔 AI 搜索","c":"search","r":"cn","p":"freemium","e":5,"q":"基础搜索免费，深度研究等功能按官网额度","g":"给结论也给来源的中文 AI 搜索","v":4.5},{"s":"tiangong","n":"天工 AI","c":"search","r":"cn","p":"freemium","e":4,"q":"搜索与对话免费，高级功能按官网额度","g":"搜索 + 写作 + 文档一条龙","v":4.4},{"s":"nami","n":"纳米 AI 搜索","c":"search","r":"cn","p":"freemium","e":4,"q":"基础搜索免费，智能体与高级模型按官网额度","g":"搜索里塞了一堆现成智能体","v":3.9},{"s":"yuanbao","n":"腾讯元宝","c":"search","r":"cn","p":"freemium","e":5,"q":"免费使用，深度思考与文档解析按官网额度","g":"能读公众号的 AI 助手","v":4.6},{"s":"perplexity","n":"Perplexity","c":"search","r":"global","p":"freemium","e":4,"q":"免费档有每日高级检索次数限制","g":"英文资料检索的事实标准","v":3.8},{"s":"jimeng","n":"即梦 AI","c":"image","r":"cn","p":"freemium","e":5,"q":"每日赠送积分，生成消耗积分，额度以官网为准","g":"中文提示词直接可用的出图工具","v":4.4},{"s":"wanxiang","n":"通义万相","c":"image","r":"cn","p":"freemium","e":4,"q":"每日免费额度，超出按官网计费","g":"中文海报与电商图的老牌选手","v":4.1},{"s":"midjourney","n":"Midjourney","c":"image","r":"global","p":"paid","e":4,"q":"无长期免费额度，需订阅后使用","g":"审美天花板，出图最像作品","v":3.2},{"s":"stable-diffusion","n":"Stable Diffusion","c":"image","r":"global","p":"free","e":2,"q":"开源模型，本地部署不产生调用费用","g":"可控性最强，但要自己折腾","v":4.1},{"s":"dalle","n":"DALL·E 3","c":"image","r":"global","p":"freemium","e":5,"q":"随 ChatGPT 免费档提供有限次数","g":"最听话的提示词执行者","v":3.5},{"s":"kling","n":"可灵 AI","c":"video","r":"cn","p":"freemium","e":4,"q":"每日赠送灵感值，生成按点数扣减","g":"国产视频生成的第一梯队","v":4.3},{"s":"vidu","n":"Vidu","c":"video","r":"cn","p":"freemium","e":4,"q":"注册赠送点数，每日/活动额度以官网为准","g":"参考一致性与多主体控制见长","v":3.9},{"s":"hailuo","n":"海螺 AI","c":"video","r":"cn","p":"freemium","e":4,"q":"每日赠送额度，超出按官网计费","g":"画面质感细腻，擅长氛围镜头","v":3.9},{"s":"runway","n":"Runway","c":"video","r":"global","p":"freemium","e":3,"q":"免费档赠送一次性点数，之后需订阅","g":"影视级工具链，不只是文生视频","v":3.2},{"s":"pika","n":"Pika","c":"video","r":"global","p":"freemium","e":4,"q":"免费档每月赠送点数，分辨率与时长受限","g":"轻量、好玩、适合做特效短视频","v":2.9},{"s":"jianying","n":"剪映","c":"audio","r":"cn","p":"freemium","e":5,"q":"基础功能免费，部分音色与素材需会员","g":"配音、字幕、剪辑一站解决","v":4.6},{"s":"moyin","n":"魔音工坊","c":"audio","r":"cn","p":"freemium","e":5,"q":"部分音色免费试听，导出时长有限制","g":"中文配音音色库最全的一档","v":4.1},{"s":"elevenlabs","n":"ElevenLabs","c":"audio","r":"global","p":"freemium","e":4,"q":"免费档每月字符数有限，商用需付费","g":"英文配音的自然度标杆","v":3.6},{"s":"suno","n":"Suno","c":"audio","r":"global","p":"freemium","e":4,"q":"免费档每日有限次数，商用需订阅","g":"一句话生成完整歌曲","v":3.3},{"s":"fish-audio","n":"Fish Audio","c":"audio","r":"global","p":"freemium","e":3,"q":"提供免费额度，具体以官网为准","g":"开源系 TTS，中文表现不错","v":3.5},{"s":"wps-ai","n":"WPS AI","c":"office","r":"cn","p":"freemium","e":5,"q":"会员内含 AI 次数，具体额度以官网为准","g":"在文档里直接改，不用来回复制","v":4.4},{"s":"feishu-ai","n":"飞书智能伙伴","c":"office","r":"cn","p":"freemium","e":4,"q":"基础版含有限 AI 额度，企业版另议","g":"会议、文档、群聊里的 AI 助手","v":4.3},{"s":"gamma","n":"Gamma","c":"office","r":"global","p":"freemium","e":4,"q":"免费档赠送额度，导出可能带标识","g":"一句话生成能看的 PPT","v":3.4},{"s":"notion-ai","n":"Notion AI","c":"office","r":"global","p":"paid","e":4,"q":"无独立免费档，需随工作区订阅","g":"把笔记库变成可问答的知识库","v":3.1},{"s":"tingwu","n":"通义听悟","c":"office","r":"cn","p":"freemium","e":4,"q":"注册赠送转写时长，超出按官网计费","g":"录音转文字与会议纪要专用","v":4.2},{"s":"lingma","n":"通义灵码","c":"code","r":"cn","p":"freemium","e":5,"q":"个人版免费，企业版另议","g":"国内网络下最省心的代码助手","v":4.5},{"s":"cursor","n":"Cursor","c":"code","r":"global","p":"freemium","e":4,"q":"免费档每月有限高级请求次数","g":"把整个项目交给 AI 改","v":3.9},{"s":"copilot","n":"GitHub Copilot","c":"code","r":"global","p":"freemium","e":4,"q":"提供有限免费额度，学生与开源维护者可申请免费","g":"最成熟的代码补全方案","v":4},{"s":"trae","n":"Trae","c":"code","r":"cn","p":"freemium","e":5,"q":"基础功能免费，高级模型按官网额度","g":"中文友好的 AI IDE，上手快","v":4.3},{"s":"windsurf","n":"Windsurf","c":"code","r":"global","p":"freemium","e":4,"q":"免费档有每月请求限制","g":"Agent 式改代码，自动跑流程","v":3.2},{"s":"coze","n":"扣子 Coze","c":"agent","r":"cn","p":"freemium","e":4,"q":"基础额度免费，模型调用超出按官网计费","g":"零代码搭一个能干活的机器人","v":4.6},{"s":"dify","n":"Dify","c":"agent","r":"cn","p":"freemium","e":3,"q":"开源版免费自部署，云端版有免费额度","g":"能私有化的 LLM 应用平台","v":4.6},{"s":"n8n","n":"n8n","c":"agent","r":"global","p":"freemium","e":3,"q":"开源版自部署免费，云端版按执行次数计费","g":"把 API 和服务串成自动流水线","v":4.2},{"s":"zapier","n":"Zapier","c":"agent","r":"global","p":"freemium","e":5,"q":"免费档每月任务数有限","g":"最省心的跨应用自动化","v":3.6},{"s":"yingdao","n":"影刀 RPA","c":"agent","r":"cn","p":"freemium","e":3,"q":"提供免费版，功能与并发有限","g":"模拟人操作软件，专治没有 API 的系统","v":3.8},{"s":"gemini","n":"Gemini","c":"chat","r":"global","p":"freemium","e":4,"q":"免费版可日常使用，额度与模型档位以官网为准","g":"谷歌全家桶里的多模态助手","v":4.2},{"s":"wenxin","n":"文心一言","c":"chat","r":"cn","p":"freemium","e":5,"q":"免费使用，高级模型与插件额度以官网为准","g":"百度生态里的中文助手","v":4.4},{"s":"glm","n":"智谱清言","c":"chat","r":"cn","p":"freemium","e":4,"q":"免费使用，长文档与高级模型额度以官网为准","g":"能自己部署的中文模型助手","v":4.3},{"s":"quark-ai","n":"夸克","c":"search","r":"cn","p":"freemium","e":5,"q":"搜索与 AI 问答免费，部分工具需会员","g":"手机上的 AI 搜索入口","v":4.4},{"s":"genspark","n":"Genspark","c":"search","r":"global","p":"freemium","e":4,"q":"免费额度按日/按月发放，以官网为准","g":"会自己开网页干活的搜索代理","v":3.9},{"s":"bing-copilot","n":"Microsoft Copilot","c":"search","r":"global","p":"freemium","e":5,"q":"免费版可用，Copilot Pro 提升额度","g":"必应搜索 + GPT 的组合","v":4},{"s":"flux","n":"FLUX","c":"image","r":"global","p":"freemium","e":2,"q":"开源权重可本地跑，在线服务按次或订阅","g":"开源画质天花板","v":3.8},{"s":"ideogram","n":"Ideogram","c":"image","r":"global","p":"freemium","e":5,"q":"每日免费额度有限，以官网为准","g":"图上文字终于写对了","v":3.6},{"s":"recraft","n":"Recraft","c":"image","r":"global","p":"freemium","e":4,"q":"免费额度按日发放，商用需付费档","g":"出矢量图与品牌套件","v":3.6},{"s":"sora","n":"Sora","c":"video","r":"global","p":"paid","e":4,"q":"无独立免费额度，随订阅开放","g":"一句话生成带声音的短片","v":3.6},{"s":"veo","n":"Veo","c":"video","r":"global","p":"paid","e":4,"q":"随 Gemini 订阅开放，无长期免费额度","g":"带声音的电影感镜头","v":3.6},{"s":"pixverse","n":"PixVerse","c":"video","r":"cn","p":"freemium","e":5,"q":"每日免费积分，额度以官网为准","g":"模板化的短视频特效机","v":4},{"s":"udio","n":"Udio","c":"audio","r":"global","p":"freemium","e":4,"q":"每月免费额度，商用需付费档","g":"能续写和重混的作曲工具","v":3.7},{"s":"iflytek-voice","n":"讯飞配音","c":"audio","r":"cn","p":"freemium","e":4,"q":"部分音色免费试听与导出，商用需授权","g":"中文配音的老牌选择","v":4.1},{"s":"minimax-audio","n":"MiniMax 语音","c":"audio","r":"cn","p":"freemium","e":4,"q":"有免费试用额度，克隆需实名与授权","g":"几秒钟克隆一个声音","v":4.1},{"s":"napkin","n":"Napkin","c":"office","r":"global","p":"freemium","e":5,"q":"免费档可导出基础格式","g":"把文字变成示意图","v":4.1},{"s":"aippt","n":"AiPPT","c":"office","r":"cn","p":"freemium","e":5,"q":"免费生成份数有限，导出无水印需付费","g":"输入主题直接出整套 PPT","v":4.1},{"s":"tencent-docs","n":"腾讯文档 AI","c":"office","r":"cn","p":"freemium","e":5,"q":"基础 AI 功能免费，高级额度需会员","g":"在协作文档里直接写","v":4.1},{"s":"claude-code","n":"Claude Code","c":"code","r":"global","p":"paid","e":2,"q":"无免费额度，随订阅或 API 计费","g":"在终端里改整个仓库","v":3.2},{"s":"codex-cli","n":"Codex","c":"code","r":"global","p":"paid","e":3,"q":"无独立免费额度","g":"云端并行跑任务的编程代理","v":3.3},{"s":"v0","n":"v0","c":"code","r":"global","p":"freemium","e":5,"q":"每月免费额度，超出按积分计费","g":"说话就能出前端页面","v":3.9},{"s":"manus","n":"Manus","c":"agent","r":"global","p":"paid","e":4,"q":"以免费试用积分形式发放，量很少","g":"给它一个任务，它自己开电脑干","v":3.9},{"s":"make","n":"Make","c":"agent","r":"global","p":"freemium","e":3,"q":"免费档每月固定操作次数","g":"可视化串联几百个应用","v":3.7},{"s":"langflow","n":"Langflow","c":"agent","r":"global","p":"free","e":2,"q":"开源免费，自建无使用限制","g":"开源的可视化 Agent 搭建器","v":3.7},{"s":"qwen","n":"通义千问","c":"chat","r":"cn","p":"freemium","e":4,"q":"网页版免费，API 有免费额度","g":"阿里系的中文全能助手","v":4.4},{"s":"grok","n":"Grok","c":"chat","r":"global","p":"freemium","e":4,"q":"有限免费次数，额度以官网为准","g":"能读实时推文的助手","v":3.5},{"s":"wenxiaobai","n":"问小白","c":"chat","r":"cn","p":"free","e":5,"q":"完全免费，无强制登录门槛","g":"不用注册就能问的免费助手","v":4.1},{"s":"wondercv","n":"超级简历","c":"office","r":"cn","p":"freemium","e":5,"q":"免费制作与导出基础简历","g":"把简历改成 HR 看得懂的样子","v":4.3},{"s":"zhitu","n":"职徒简历","c":"office","r":"cn","p":"freemium","e":4,"q":"免费模板与有限次 AI 诊断","g":"带 AI 诊断的简历工具","v":4},{"s":"yoo","n":"YOO 简历","c":"office","r":"cn","p":"freemium","e":4,"q":"免费制作，导出与高级模板需付费","g":"排版最像设计的简历工具","v":3.6},{"s":"paperpass","n":"PaperPass","c":"office","r":"cn","p":"paid","e":4,"q":"新用户有少量免费查重字数","g":"论文查重与降重","v":3.8},{"s":"grammarly","n":"Grammarly","c":"office","r":"global","p":"freemium","e":5,"q":"免费版做基础语法与拼写检查","g":"英文写作的语法与语气检查","v":3.5},{"s":"heygen","n":"HeyGen","c":"video","r":"global","p":"freemium","e":4,"q":"免费额度可出短片段，带水印","g":"上传一段视频就克隆出数字人","v":4.1},{"s":"d-id","n":"D-ID","c":"video","r":"global","p":"freemium","e":5,"q":"试用额度可出短片段","g":"一张照片就能开口说话","v":3.6},{"s":"synthesia","n":"Synthesia","c":"video","r":"global","p":"paid","e":4,"q":"仅提供演示视频，无长期免费额度","g":"企业培训视频的数字人流水线","v":3.5},{"s":"zhiying","n":"腾讯智影","c":"video","r":"cn","p":"freemium","e":5,"q":"免费额度可出带水印视频","g":"国内可直接用的数字人与剪辑","v":4.4},{"s":"remove-bg","n":"remove.bg","c":"image","r":"global","p":"freemium","e":5,"q":"免费档低分辨率导出，每月有限次数","g":"五秒抠掉背景","v":3.7},{"s":"photoroom","n":"PhotoRoom","c":"image","r":"global","p":"freemium","e":5,"q":"免费档导出带水印","g":"手机上的电商图工作台","v":3.6},{"s":"meitu-design","n":"美图设计室","c":"image","r":"cn","p":"freemium","e":5,"q":"基础抠图与模板免费","g":"国内电商图与抠图的日常工具","v":4.4},{"s":"gaoding","n":"稿定设计","c":"image","r":"cn","p":"freemium","e":5,"q":"大量免费模板，部分素材需会员","g":"国内最大的模板库之一","v":4.4},{"s":"deepl","n":"DeepL","c":"office","r":"global","p":"freemium","e":5,"q":"免费档有单次字数上限","g":"长文档翻译最顺的一档","v":4.5},{"s":"immersive-translate","n":"沉浸式翻译","c":"office","r":"cn","p":"freemium","e":5,"q":"免费档可用基础翻译服务","g":"双语对照读外文网页","v":4.4},{"s":"caiyun","n":"彩云小译","c":"office","r":"cn","p":"freemium","e":4,"q":"免费档有字数限制","g":"中文语感顺的国产翻译","v":4.2},{"s":"novelai","n":"NovelAI","c":"chat","r":"global","p":"paid","e":3,"q":"无免费额度，需订阅","g":"专写长篇小说的模型","v":2.6},{"s":"wawa","n":"蛙蛙写作","c":"chat","r":"cn","p":"freemium","e":4,"q":"免费档有生成字数限制","g":"中文网文的写作工作台","v":4},{"s":"iflywen","n":"讯飞智文","c":"office","r":"cn","p":"freemium","e":5,"q":"免费生成份数有限","g":"输入一句话生成整套 PPT","v":4.1},{"s":"xiezuocat","n":"秘塔写作猫","c":"office","r":"cn","p":"freemium","e":5,"q":"免费档有字数与次数限制","g":"中文写作的校对与改写","v":4.1},{"s":"iflywrite","n":"讯飞写作","c":"office","r":"cn","p":"freemium","e":5,"q":"免费档有生成次数限制","g":"公文与新媒体的一键起草","v":4.1},{"s":"mureka","n":"Mureka","c":"audio","r":"cn","p":"freemium","e":4,"q":"每日免费生成额度","g":"中文歌也能唱清楚的作曲工具","v":4.2},{"s":"haimian","n":"海绵音乐","c":"audio","r":"cn","p":"free","e":5,"q":"目前免费使用","g":"免费出中文歌","v":4.1},{"s":"acestudio","n":"ACE Studio","c":"audio","r":"cn","p":"freemium","e":2,"q":"免费档导出带限制","g":"AI 歌声合成，像调歌手一样调","v":3.7},{"s":"ttsmaker","n":"TTSMaker","c":"audio","r":"global","p":"free","e":5,"q":"免费合成，有单次字数限制","g":"免费的文字转语音","v":3.9},{"s":"descript","n":"Descript","c":"audio","r":"global","p":"freemium","e":4,"q":"免费档每月有限转写时长","g":"改文字就等于剪音频视频","v":3.6},{"s":"opusclip","n":"OpusClip","c":"video","r":"global","p":"freemium","e":5,"q":"免费档每月有限处理分钟","g":"长视频自动切成爆款短视频","v":3.6},{"s":"kuaiclip","n":"快影","c":"video","r":"cn","p":"freemium","e":5,"q":"基础剪辑与字幕免费","g":"手机上做短视频的主力工具","v":4.4},{"s":"bijian","n":"必剪","c":"video","r":"cn","p":"free","e":4,"q":"完全免费","g":"B 站投稿的免费剪辑工具","v":4.1},{"s":"notta","n":"Notta","c":"audio","r":"global","p":"freemium","e":4,"q":"免费档每月有限转写分钟","g":"多语言会议转写与摘要","v":3.7},{"s":"otter","n":"Otter","c":"audio","r":"global","p":"freemium","e":5,"q":"免费档每月有限分钟","g":"英文会议的实时纪要与待办","v":3.2},{"s":"tusiart","n":"吐司 TusiArt","c":"image","r":"cn","p":"freemium","e":4,"q":"每日免费算力","g":"国内直接跑模型与工作流","v":4.3},{"s":"liblibai","n":"LiblibAI","c":"image","r":"cn","p":"freemium","e":3,"q":"每日免费算力，模型下载免费","g":"国内最大的模型社区","v":4.5},{"s":"upscayl","n":"Upscayl","c":"image","r":"global","p":"free","e":4,"q":"开源免费，本地无限制","g":"本地放大图片不糊","v":3.6}];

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
