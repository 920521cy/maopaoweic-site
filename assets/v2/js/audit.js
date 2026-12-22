/* ==========================================================================
   audit.js — 仅 /styleguide/ 使用的横向溢出检测（开发工具，不进正式页面）
   用法：styleguide/?audit=1 → 左上角浮层显示测量结果
   ========================================================================== */
(function () {
  "use strict";

  /* 分屏截图工具：?clip=6000 → 把文档上移 6000px，用于分段截取超长演示页 */
  var clip = location.search.match(/[?&]clip=(\d+)/);
  if (clip) {
    document.documentElement.style.overflow = "hidden";
    document.body.style.marginTop = "-" + clip[1] + "px";
  }

  if (location.search.indexOf("audit=1") === -1) return;

  function run() {
    var de = document.documentElement;
    var vw = de.clientWidth;
    var offenders = [];

    Array.prototype.forEach.call(document.querySelectorAll("body *"), function (el) {
      if (el.closest("#__audit") || el.closest(".drawer") || el.closest(".drawer-backdrop")) return;
      var cs = getComputedStyle(el);
      if (cs.position === "fixed") return;
      if (cs.display === "none" || cs.visibility === "hidden") return;
      var r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return;
      var over = Math.round(r.right - vw);
      if (over > 1) {
        offenders.push(
          el.tagName.toLowerCase() +
          (typeof el.className === "string" && el.className.trim()
            ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".")
            : "") +
          " +" + over
        );
      }
    });

    var overflow = Math.max(0, de.scrollWidth - vw);
    var box = document.createElement("div");
    box.id = "__audit";
    box.style.cssText =
      "position:fixed;left:0;top:0;z-index:9999;background:#0B1220;color:#fff;" +
      "font:11px/1.6 ui-monospace,Consolas,monospace;padding:6px 8px;max-width:100%;" +
      "border-bottom-right-radius:6px;pointer-events:none;white-space:pre-wrap";
    box.textContent =
      "VW " + vw + "  SW " + de.scrollWidth +
      "  溢出 " + overflow + "px  越界 " + offenders.length +
      (offenders.length ? "\n" + offenders.slice(0, 3).join("\n") : "\n✓ 无横向溢出");
    document.body.appendChild(box);
  }

  window.addEventListener("load", function () {
    run();
    setTimeout(run, 400);
  });
})();
