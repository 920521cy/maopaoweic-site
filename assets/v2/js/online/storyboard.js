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

  function getVal(id) { var el = document.getElementById(id); return el ? el.value : ""; }

  function beats(text) {
    var parts = text.split(/[。！？；\n]/).map(function (s) { return s.trim(); }).filter(Boolean);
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
    setOut(lines.join("\n"));
  });
})();
