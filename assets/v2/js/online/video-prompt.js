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

    var tip = "使用建议：\n1. 一个提示词只写一个动作，多镜头请分开生成再剪；\n2. 先生成 5 秒试镜头运动，稳定后再上 10 秒；\n3. 图生视频时，首帧图要和【场景】一致，否则模型会硬转场。";
    setOut(lines.join("\n") + "\n\n" + tip);
  });
})();
