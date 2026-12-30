// 账号页交互：登录/注册/兑换/退出/流水。全部同源 fetch，不碰第三方
(() => {
  const authCard = document.querySelector("[data-auth-card]");
  const memberCard = document.querySelector("[data-member]");

  if (!authCard || !memberCard) return;

  const setMsg = (card, text, kind) => {
    const el = card.querySelector("[data-msg]");
    if (!el) return;
    el.textContent = text || "";
    el.className = "acct-msg" + (kind ? ` is-${kind}` : "");
  };

  const post = async (path, body) => {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(body || {})
    });
    let data = {};
    try {
      data = await res.json();
    } catch {
      data = {};
    }
    return { ok: res.ok && data.ok !== false, status: res.status, data };
  };

  const renderLedger = (items) => {
    const list = memberCard.querySelector("[data-ledger]");
    if (!list) return;
    list.textContent = "";

    if (!items.length) {
      const li = document.createElement("li");
      li.className = "acct-ledger__empty";
      li.textContent = "还没有记录。兑换卡密后，每一笔都会记在这里。";
      list.appendChild(li);
      return;
    }

    for (const item of items) {
      const li = document.createElement("li");
      const time = document.createElement("span");
      time.textContent = String(item.createdAt || "").slice(0, 16).replace("T", " ");
      const reason = document.createElement("span");
      reason.textContent = item.reason === "redeem" ? "卡密兑换" : "积分变动";
      const delta = document.createElement("span");
      delta.className = "acct-ledger__delta" + (item.delta < 0 ? " is-minus" : "");
      delta.textContent = (item.delta > 0 ? "+" : "") + item.delta;
      li.append(time, reason, delta);
      list.appendChild(li);
    }
  };

  const loadLedger = async () => {
    try {
      const res = await fetch("/api/points/ledger", { credentials: "same-origin" });
      if (!res.ok) return;
      const data = await res.json();
      renderLedger(Array.isArray(data.items) ? data.items : []);
    } catch {
      // 流水拉不到不影响余额显示，静默即可
    }
  };

  const showMember = async (user) => {
    authCard.hidden = true;
    memberCard.hidden = false;
    const mail = memberCard.querySelector("[data-member-email]");
    const balance = memberCard.querySelector("[data-balance]");
    if (mail) mail.textContent = user.email || "";
    if (balance) balance.textContent = String(user.points ?? 0);
    await loadLedger();
  };

  const showAuth = () => {
    memberCard.hidden = true;
    authCard.hidden = false;
  };

  for (const tab of authCard.querySelectorAll(".acct-tab")) {
    tab.addEventListener("click", () => {
      const name = tab.dataset.tab;
      for (const other of authCard.querySelectorAll(".acct-tab")) {
        const on = other === tab;
        other.classList.toggle("is-active", on);
        other.setAttribute("aria-selected", on ? "true" : "false");
      }
      for (const form of authCard.querySelectorAll("form[data-form]")) {
        form.hidden = form.dataset.form !== name;
      }
      setMsg(authCard, "");
    });
  }

  const submitAuth = async (form) => {
    const kind = form.dataset.form;
    const button = form.querySelector('button[type="submit"]');
    const data = new FormData(form);
    const email = String(data.get("email") || "").trim();
    const password = String(data.get("password") || "");
    const nickname = String(data.get("nickname") || "").trim();

    if (!email || !password) {
      setMsg(authCard, "邮箱和密码都要填", "err");
      return;
    }

    if (button) button.disabled = true;
    setMsg(authCard, kind === "login" ? "正在登录…" : "正在注册…");

    try {
      const result = kind === "login"
        ? await post("/api/auth/login", { email, password })
        : await post("/api/auth/register", { email, password, nickname });

      if (!result.ok) {
        setMsg(authCard, result.data.message || "操作失败，请稍后再试", "err");
        return;
      }

      await showMember(result.data.user || { email, points: 0 });
      setMsg(memberCard, kind === "login" ? "已登录" : "注册成功，已登录", "ok");
    } catch {
      setMsg(authCard, "网络不通，稍后再试", "err");
    } finally {
      if (button) button.disabled = false;
    }
  };

  for (const form of authCard.querySelectorAll("form[data-form]")) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      submitAuth(form);
    });
  }

  const redeemForm = memberCard.querySelector('form[data-form="redeem"]');

  if (redeemForm) {
    redeemForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const button = redeemForm.querySelector('button[type="submit"]');
      const code = String(new FormData(redeemForm).get("code") || "").trim();

      if (!code) {
        setMsg(memberCard, "先填卡密", "err");
        return;
      }

      if (button) button.disabled = true;
      setMsg(memberCard, "正在兑换…");

      try {
        const result = await post("/api/redeem", { code });

        if (!result.ok) {
          setMsg(memberCard, result.data.message || "兑换失败", "err");
          return;
        }

        const balance = memberCard.querySelector("[data-balance]");
        if (balance) balance.textContent = String(result.data.balance ?? 0);
        setMsg(memberCard, `兑换成功，+${result.data.added} 积分`, "ok");
        redeemForm.reset();
        await loadLedger();
      } catch {
        setMsg(memberCard, "网络不通，稍后再试", "err");
      } finally {
        if (button) button.disabled = false;
      }
    });
  }

  const logout = memberCard.querySelector("[data-logout]");

  if (logout) {
    logout.addEventListener("click", async () => {
      try {
        await post("/api/auth/logout", {});
      } catch {
        // 退出失败也回登录态，靠刷新再纠正
      }
      showAuth();
      setMsg(authCard, "已退出登录");
    });
  }

  (async () => {
    try {
      const res = await fetch("/api/auth/me", { credentials: "same-origin" });
      const data = await res.json();
      if (data && data.user) {
        await showMember(data.user);
      } else {
        showAuth();
      }
    } catch {
      showAuth();
    }
  })();
})();
