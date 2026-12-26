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

    var tip = "使用建议：\n1. 先只改【主体】跑 4 张，挑构图最稳的一张；\n2. 选中后再加【风格】【光线】迭代，不要一次改三个变量；\n3. 中文不生效时，把【主体】换成具体名词 + 材质 + 颜色，减少形容词。";
    setOut(lines.join("\n") + "\n\n" + tip);
  });
})();
