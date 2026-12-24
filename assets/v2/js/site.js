/* ==========================================================================
   site.js — 全站交互（P0：抽屉、搜索联想、复制、年份）
   零依赖，约 5KB，defer 加载
   ========================================================================== */
(function () {
  "use strict";

  /* ---------------- 移动端抽屉 ---------------- */
  var drawer = document.querySelector("[data-drawer]");
  var backdrop = document.querySelector("[data-drawer-backdrop]");
  var openBtn = document.querySelector("[data-drawer-open]");
  var closeBtn = document.querySelector("[data-drawer-close]");

  function setDrawer(open) {
    if (!drawer) return;
    drawer.classList.toggle("is-open", open);
    if (backdrop) backdrop.classList.toggle("is-open", open);
    drawer.setAttribute("aria-hidden", open ? "false" : "true");
    if (openBtn) openBtn.setAttribute("aria-expanded", open ? "true" : "false");
    document.documentElement.style.overflow = open ? "hidden" : "";
    if (open && closeBtn) closeBtn.focus();
    if (!open && openBtn) openBtn.focus();
  }

  if (openBtn) openBtn.addEventListener("click", function () { setDrawer(true); });
  if (closeBtn) closeBtn.addEventListener("click", function () { setDrawer(false); });
  if (backdrop) backdrop.addEventListener("click", function () { setDrawer(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && drawer && drawer.classList.contains("is-open")) setDrawer(false);
  });
  window.addEventListener("resize", function () {
    if (window.innerWidth > 960 && drawer && drawer.classList.contains("is-open")) setDrawer(false);
  });

  /* ---------------- 搜索联想（P0 用静态示例数据） ---------------- */
  var searchInput = document.querySelector("[data-search-input]");
  var searchPanel = document.querySelector("[data-search-panel]");

  if (searchInput && searchPanel) {
    var items = Array.prototype.slice.call(searchPanel.querySelectorAll(".search-item"));
    var activeIndex = -1;

    function paint() {
      items.forEach(function (el, i) {
        el.classList.toggle("is-active", i === activeIndex);
      });
    }
    function show() { searchPanel.hidden = false; }
    function hide() { searchPanel.hidden = true; activeIndex = -1; paint(); }

    searchInput.addEventListener("focus", show);
    searchInput.addEventListener("input", function () {
      var q = searchInput.value.trim().toLowerCase();
      var visible = 0;
      items.forEach(function (el) {
        var hit = !q || el.textContent.toLowerCase().indexOf(q) > -1;
        el.style.display = hit ? "" : "none";
        if (hit) visible++;
      });
      show();
      var hint = searchPanel.querySelector(".search-panel__hint");
      if (hint) hint.textContent = visible ? "示例结果 · " + visible + " 条" : "没有匹配，试试点「工具选择器」";
    });
    searchInput.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") {
        e.preventDefault(); activeIndex = Math.min(activeIndex + 1, items.length - 1); paint();
      } else if (e.key === "ArrowUp") {
        e.preventDefault(); activeIndex = Math.max(activeIndex - 1, 0); paint();
      } else if (e.key === "Enter") {
        var cur = items[activeIndex];
        if (cur) { e.preventDefault(); cur.click(); }
      } else if (e.key === "Escape") {
        hide();
      }
    });
    document.addEventListener("click", function (e) {
      if (!searchPanel.contains(e.target) && e.target !== searchInput) hide();
    });
  }

  /* ---------------- 复制 ---------------- */
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var text = btn.getAttribute("data-copy");
      var old = btn.textContent;
      var done = function () {
        btn.textContent = "已复制";
        setTimeout(function () { btn.textContent = old; }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(fallback);
      } else {
        fallback();
      }
      function fallback() {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); done(); } catch (err) { btn.textContent = "复制失败"; }
        document.body.removeChild(ta);
      }
    });
  });

  /* ---------------- 年份 ---------------- */
  var y = document.querySelector("[data-year]");
  if (y) y.textContent = new Date().getFullYear();

  /* ---------------- 近 7 天更新（运行时按文章日期表计算） ---------------- */
  var fresh = document.querySelector("[data-fresh-count]");
  if (fresh && window.fetch) {
    fetch("assets/v2/data/article-dates.json")
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !data.dates) return;
        var now = new Date();
        var today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        var count = 0;
        for (var i = 0; i < data.dates.length; i++) {
          var t = new Date(data.dates[i] + "T00:00:00+08:00").getTime();
          if (t <= today && today - t < 7 * 86400000) count++;
        }
        fresh.textContent = count;
      })
      .catch(function () {});
  }
})();
