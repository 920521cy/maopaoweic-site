/* 工具库筛选：URL 可分享、后退可恢复；关键词、地区与免费条件可组合 */
(function () {
  "use strict";
  var form = document.querySelector("[data-tool-filter]");
  var grid = document.querySelector("[data-tool-grid]");
  if (!form || !grid) return;
  var input = form.querySelector('input[name="q"]');
  var cards = Array.prototype.slice.call(grid.querySelectorAll("[data-tool]"));
  var chips = Array.prototype.slice.call(form.querySelectorAll("[data-filter-param]"));
  var empty = document.querySelector("[data-filter-empty]");
  var count = form.querySelector("[data-filter-count]");
  var state = { q: "", region: "", free: "" };

  function readUrl() {
    var p = new URLSearchParams(window.location.search);
    state.q = p.get("q") || "";
    state.region = p.get("region") || "";
    state.free = p.get("free") || "";
    if (["cn", "global"].indexOf(state.region) === -1) state.region = "";
    if (state.free !== "1") state.free = "";
  }

  function queryOf(next) {
    var p = new URLSearchParams();
    if (next.q.trim()) p.set("q", next.q.trim());
    if (next.region) p.set("region", next.region);
    if (next.free) p.set("free", next.free);
    var q = p.toString();
    return q ? "?" + q : "./";
  }

  function apply(updateUrl) {
    var q = state.q.trim().toLowerCase();
    var visible = 0;
    cards.forEach(function (card) {
      var name = (card.dataset.name || "").toLowerCase();
      var matchQ = !q || name.indexOf(q) !== -1;
      var matchR = !state.region || card.dataset.region === state.region;
      // 免费筛选与卡片口径一致：免费或免费+付费；纯付费不混入。
      var matchF = !state.free || card.dataset.price !== "paid";
      var show = matchQ && matchR && matchF;
      card.style.display = show ? "" : "none";
      if (show) visible += 1;
    });

    chips.forEach(function (chip) {
      var key = chip.dataset.filterParam;
      var value = chip.dataset.filterValue;
      chip.classList.toggle("is-active", state[key] === value);
      var next = { q: state.q, region: state.region, free: state.free };
      next[key] = state[key] === value ? "" : value;
      chip.setAttribute("href", queryOf(next));
    });

    if (empty) empty.hidden = visible !== 0;
    grid.hidden = visible === 0;
    if (count) {
      if (q || state.region || state.free) {
        count.textContent = "显示 " + visible + " / " + cards.length + " 个工具 · 信息标注核验日期";
      } else {
        count.textContent = "共 " + cards.length + " 个工具 · 信息标注核验日期";
      }
    }
    if (updateUrl && window.history && window.history.replaceState) {
      window.history.replaceState(null, "", queryOf(state));
    }
  }

  if (input) {
    input.addEventListener("input", function () {
      state.q = input.value;
      apply(true);
    });
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (input) state.q = input.value;
    apply(true);
  });

  window.addEventListener("popstate", function () {
    readUrl();
    if (input) input.value = state.q;
    apply(false);
  });

  readUrl();
  if (input) input.value = state.q;
  apply(false);
})();
