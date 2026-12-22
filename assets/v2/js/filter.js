/* filter.js — 工具库筛选（无依赖，纯前端过滤已渲染的卡片） */
(function () {
  "use strict";

  var grid = document.querySelector("[data-tool-grid]");
  var emptyBox = document.querySelector("[data-filter-empty]");
  var searchInput = document.querySelector(".filterbar__search input");
  var counter = document.querySelector(".filterbar__hint");
  if (!grid) return;

  var cards = Array.prototype.slice.call(grid.querySelectorAll("[data-tool]"));
  var params = new URLSearchParams(window.location.search);
  var state = {
    q: (params.get("q") || "").trim().toLowerCase(),
    region: params.get("region") || "",
    free: params.get("free") || ""
  };

  if (searchInput && state.q) searchInput.value = params.get("q");

  function match(card) {
    if (state.region && card.getAttribute("data-region") !== state.region) return false;
    if (state.free === "1" && card.getAttribute("data-price") === "paid") return false;
    if (state.q) {
      var text = (card.getAttribute("data-name") || "") + " " + (card.getAttribute("data-cat-name") || "");
      if (text.toLowerCase().indexOf(state.q) === -1) return false;
    }
    return true;
  }

  function paint() {
    var visible = 0;
    cards.forEach(function (card) {
      var hit = match(card);
      card.hidden = !hit;
      if (hit) visible += 1;
    });
    if (emptyBox) emptyBox.hidden = visible !== 0;
    if (counter) counter.textContent = (state.q || state.region || state.free) ? "匹配到 " + visible + " 个工具" : "共 " + cards.length + " 个工具 · 每周核验一次";
  }

  if (searchInput) {
    searchInput.addEventListener("input", function () {
      state.q = searchInput.value.trim().toLowerCase();
      paint();
    });
  }

  document.querySelectorAll("[data-tool-grid] .card-tool").forEach(function (card) {
    card.hidden = false;
  });

  paint();
})();
