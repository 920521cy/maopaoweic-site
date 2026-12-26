/* search.js — 全站搜索（读取构建生成的 search-index.json，本地过滤，无请求后端） */
(function () {
  "use strict";

  var input = document.getElementById("q");
  var results = document.getElementById("searchResults");
  var status = document.getElementById("searchStatus");
  if (!input || !results) return;

  var params = new URLSearchParams(window.location.search);
  var initial = (params.get("q") || "").trim();
  var data = null;
  var failed = false;

  var ORDER = ["工具", "教程", "专题", "案例", "榜单"];
  var GROUP_TITLE = { 工具: "AI 工具", 教程: "上手教程", 专题: "AI 专题", 案例: "实操案例", 榜单: "排行榜" };

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  }

  function score(item, q) {
    var name = item.n.toLowerCase();
    var desc = (item.d || "").toLowerCase();
    var keys = (item.k || "").toLowerCase();
    if (name === q) return 100;
    if (name.indexOf(q) === 0) return 90;
    if (name.indexOf(q) > -1) return 80;
    if (keys.indexOf(q) > -1) return 60;
    if (desc.indexOf(q) > -1) return 40;
    return 0;
  }

  function render(q) {
    results.innerHTML = "";

    if (failed) {
      status.textContent = "搜索索引加载失败。";
      results.appendChild(el("p", "meta", "本地用 file:// 直接打开页面时浏览器会拦截索引读取，把站点跑在 http 下（或用线上地址）即可正常搜索。"));
      return;
    }
    if (!data) return;
    if (!q) {
      status.textContent = "输入关键词开始搜索，也可以点下面的常用词。";
      return;
    }

    var lower = q.toLowerCase();
    var hits = data
      .map(function (item) { return { item: item, s: score(item, lower) }; })
      .filter(function (x) { return x.s > 0; })
      .sort(function (a, b) { return b.s - a.s; });

    if (!hits.length) {
      status.textContent = "没有找到「" + q + "」相关的内容。";
      var box = el("div", "empty");
      box.appendChild(el("div", "empty__t", "换个词试试"));
      box.appendChild(el("div", "empty__d", "工具名、用途（做封面 / 写代码 / 会议纪要）或问题都能搜。"));
      var link = el("a", "btn btn--primary", "打开 AI 工具选择器");
      link.href = "../online/tool-finder/";
      box.appendChild(link);
      results.appendChild(box);
      return;
    }

    var groups = {};
    var totals = {};
    hits.forEach(function (x) {
      var type = x.item.t;
      totals[type] = (totals[type] || 0) + 1;
      if (!groups[type]) groups[type] = [];
      if (groups[type].length < 6) groups[type].push(x.item);
    });

    var limited = Object.keys(totals).some(function (type) { return totals[type] > 6; });
    status.textContent = "找到 " + hits.length + " 条结果，按相关度排序。" + (limited ? " 每组最多显示 6 条，可输入更具体的关键词缩小范围。" : "");

    ORDER.forEach(function (type) {
      if (!groups[type]) return;
      var label = totals[type] > 6 ? "显示 6 / " + totals[type] : String(totals[type]);
      results.appendChild(el("p", "search-group__t", GROUP_TITLE[type] + " · " + label));
      groups[type].forEach(function (item) {
        var a = el("a", "search-hit");
        a.href = "../" + item.u;
        a.appendChild(el("div", "search-hit__t", item.n));
        a.appendChild(el("div", "search-hit__d", item.d));
        results.appendChild(a);
      });
    });
  }

  function syncUrl(q) {
    if (!window.history || !window.history.replaceState) return;
    var url = window.location.pathname + (q ? "?q=" + encodeURIComponent(q) : "");
    window.history.replaceState(null, "", url);
  }

  var timer = null;
  input.addEventListener("input", function () {
    clearTimeout(timer);
    var value = input.value.trim();
    timer = setTimeout(function () {
      syncUrl(value);
      render(value);
    }, 120);
  });

  var form = input.closest("form");
  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      clearTimeout(timer);
      var value = input.value.trim();
      syncUrl(value);
      render(value);
    });
  }

  window.addEventListener("popstate", function () {
    var value = (new URLSearchParams(window.location.search).get("q") || "").trim();
    input.value = value;
    render(value);
  });

  fetch("../assets/v2/data/search-index.json")
    .then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then(function (json) {
      data = json;
      if (initial && !input.value.trim()) input.value = initial;
      var current = input.value.trim();
      if (current) {
        render(current);
      } else {
        status.textContent = "输入关键词开始搜索，也可以点下面的常用词。";
      }
    })
    .catch(function () {
      failed = true;
      render(initial);
    });
})();
