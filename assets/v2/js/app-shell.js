// 创作工作台交互：侧栏折叠/抽屉、类型与模式切换、字数、参数、复制提示词
// 不发送任何网络请求，不上传任何文件；只读取文件名用于提示词清单。
(function () {
  "use strict";

  var shell = document.querySelector("[data-app-shell]");
  var toastEl = document.querySelector("[data-toast]");
  var toastTimer = 0;

  function toast(text) {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.classList.add("is-on");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove("is-on");
    }, 2600);
  }

  /* ------------------------------------------------------------ 侧栏 */
  var toggles = Array.prototype.slice.call(document.querySelectorAll("[data-side-toggle]"));

  toggles.forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (!shell) return;
      var isNarrow = window.matchMedia("(max-width: 940px)").matches;
      if (isNarrow) {
        var open = shell.classList.toggle("is-drawer-open");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
      } else {
        var collapsed = shell.classList.toggle("is-collapsed");
        toggles.forEach(function (other) {
          other.setAttribute("aria-expanded", collapsed ? "false" : "true");
        });
      }
    });
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && shell && shell.classList.contains("is-drawer-open")) {
      shell.classList.remove("is-drawer-open");
      toggles.forEach(function (other) {
        other.setAttribute("aria-expanded", "false");
      });
    }
  });

  /* ------------------------------------------------- 未开放功能提示 */
  Array.prototype.slice.call(document.querySelectorAll("[data-locked]")).forEach(function (btn) {
    btn.addEventListener("click", function () {
      toast(btn.getAttribute("data-locked") + " 在第二批开放（账号、积分与卡密）");
    });
  });

  /* ------------------------------------------------------- 类型切换 */
  var segButtons = Array.prototype.slice.call(document.querySelectorAll("[data-kind]"));
  var frameTabs = document.querySelector("[data-frame-tabs]");
  var slotsBox = document.querySelector("[data-slots]");
  var state = { kind: "video", mode: "ref", files: {} };

  function renderSlots() {
    if (!slotsBox) return;
    var html;
    if (state.kind === "image") {
      html =
        '<button class="app-slot" type="button" data-slot="image"><span class="app-slot__plus" aria-hidden="true">＋</span><span>参考图</span><span class="app-slot__hint">只记文件名，不上传</span></button>' +
        '<button class="app-slot" type="button" data-slot="style"><span class="app-slot__plus" aria-hidden="true">＋</span><span>风格参考</span><span class="app-slot__hint">只记文件名，不上传</span></button>';
      slotsBox.classList.remove("is-frame");
    } else if (state.mode === "frame") {
      html =
        '<button class="app-slot" type="button" data-slot="first"><span class="app-slot__plus" aria-hidden="true">＋</span><span>首帧图</span><span class="app-slot__hint">只记文件名，不上传</span></button>' +
        '<button class="app-slot" type="button" data-slot="last"><span class="app-slot__plus" aria-hidden="true">＋</span><span>尾帧图</span><span class="app-slot__hint">只记文件名，不上传</span></button>';
      slotsBox.classList.add("is-frame");
    } else {
      html =
        '<button class="app-slot" type="button" data-slot="image"><span class="app-slot__plus" aria-hidden="true">＋</span><span>参考图</span><span class="app-slot__hint">只记文件名，不上传</span></button>' +
        '<button class="app-slot" type="button" data-slot="video"><span class="app-slot__plus" aria-hidden="true">＋</span><span>参考视频</span><span class="app-slot__hint">只记文件名，不上传</span></button>' +
        '<button class="app-slot" type="button" data-slot="audio"><span class="app-slot__plus" aria-hidden="true">＋</span><span>参考音乐</span><span class="app-slot__hint">只记文件名，不上传</span></button>';
      slotsBox.classList.remove("is-frame");
    }
    slotsBox.innerHTML = html;
    bindSlots();
    restoreFiles();
  }

  function bindSlots() {
    Array.prototype.slice.call(slotsBox.querySelectorAll("[data-slot]")).forEach(function (slot) {
      slot.addEventListener("click", function () {
        var key = slot.getAttribute("data-slot");
        var picker = document.createElement("input");
        picker.type = "file";
        picker.accept = key === "video" ? "video/*" : key === "audio" ? "audio/*" : "image/*";
        picker.addEventListener("change", function () {
          if (!picker.files || !picker.files.length) return;
          state.files[key] = picker.files[0].name;
          restoreFiles();
          toast("已记下文件名：" + picker.files[0].name + "（不会上传）");
        });
        picker.click();
      });
    });
  }

  function restoreFiles() {
    if (!slotsBox) return;
    Array.prototype.slice.call(slotsBox.querySelectorAll("[data-slot]")).forEach(function (slot) {
      var key = slot.getAttribute("data-slot");
      var name = state.files[key];
      if (!name) return;
      var nameEl = document.createElement("span");
      nameEl.className = "app-slot__name";
      nameEl.textContent = name;
      var hint = slot.querySelector(".app-slot__hint");
      if (hint) hint.hidden = true;
      if (!slot.querySelector(".app-slot__name")) slot.appendChild(nameEl);
    });
  }

  segButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.kind = btn.getAttribute("data-kind");
      segButtons.forEach(function (other) {
        other.setAttribute("aria-selected", other === btn ? "true" : "false");
      });
      if (frameTabs) frameTabs.hidden = state.kind === "image";
      renderSlots();
    });
  });

  if (frameTabs) {
    Array.prototype.slice.call(frameTabs.querySelectorAll("[data-mode]")).forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.mode = btn.getAttribute("data-mode");
        Array.prototype.slice.call(frameTabs.querySelectorAll("[data-mode]")).forEach(function (other) {
          other.setAttribute("aria-selected", other === btn ? "true" : "false");
        });
        renderSlots();
      });
    });
  }

  /* ------------------------------------------------------- 字数计数 */
  var textarea = document.getElementById("prompt");
  var counter = document.querySelector("[data-count]");

  function paintCount() {
    if (!textarea || !counter) return;
    counter.textContent = textarea.value.length + "/" + textarea.maxLength;
  }

  if (textarea) textarea.addEventListener("input", paintCount);
  paintCount();

  /* ------------------------------------------------------- 参数胶囊 */
  var RATIOS = ["16:9", "9:16", "1:1", "4:3", "3:4"];
  var DURATIONS = ["4s", "5s", "8s", "10s"];
  var picked = { ratio: "16:9", duration: "4s" };

  Array.prototype.slice.call(document.querySelectorAll("[data-cycle]")).forEach(function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.getAttribute("data-cycle");
      var list = key === "ratio" ? RATIOS : DURATIONS;
      var next = list[(list.indexOf(picked[key]) + 1) % list.length];
      picked[key] = next;
      btn.textContent = (key === "ratio" ? "画面比例 " : "时长 ") + next;
    });
  });

  /* --------------------------------------------------------- 复制 */
  var SLOT_LABEL = {
    image: "参考图",
    video: "参考视频",
    audio: "参考音乐",
    style: "风格参考",
    first: "首帧图",
    last: "尾帧图"
  };

  function buildPrompt() {
    var text = (textarea && textarea.value ? textarea.value : "").trim();
    var lines = [];
    lines.push("【任务】" + (text || "（待补充）"));
    lines.push("【画面】比例 " + picked.ratio + " · 时长 " + picked.duration);
    var files = Object.keys(state.files).filter(function (key) {
      return !!state.files[key];
    });
    if (files.length) {
      lines.push("【参考素材】");
      files.forEach(function (key) {
        lines.push("- " + (SLOT_LABEL[key] || key) + "：" + state.files[key] + "（需自行上传）");
      });
    }
    lines.push("【要求】主体清晰、光线明确、风格统一，不要出现文字与水印。");
    return lines.join("\n");
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "readonly");
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy") ? resolve() : reject(new Error("copy failed"));
      } catch (err) {
        reject(err);
      } finally {
        document.body.removeChild(ta);
      }
    });
  }

  var sendBtn = document.querySelector("[data-send]");
  if (sendBtn) {
    sendBtn.addEventListener("click", function () {
      if (!textarea || !textarea.value.trim()) {
        toast("先写一句想做什么，再点复制");
        if (textarea) textarea.focus();
        return;
      }
      copyText(buildPrompt()).then(
        function () {
          toast("提示词已复制 · 到工具官网粘贴即可");
        },
        function () {
          toast("浏览器阻止了复制，请手动选择文本复制");
        }
      );
    });
  }

  bindSlots();
})();
