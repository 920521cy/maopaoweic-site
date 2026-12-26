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
    setOut(lines.join("\n") + "\n\n—— 把上面整段发给你常用的 AI（豆包 / DeepSeek / ChatGPT）即可。");
  });
})();
