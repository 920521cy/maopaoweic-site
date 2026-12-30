// 工作台顶部积分：登录了就显示真实余额，没登录显示「登录 / 注册」
(() => {
  const target = document.querySelector("[data-app-points]");
  const unit = document.querySelector("[data-app-points-unit]");
  const link = document.querySelector("[data-app-account]");

  if (!target) return;

  const anonymous = () => {
    target.textContent = "登录 / 注册";
    if (unit) unit.hidden = true;
    if (link) link.title = "登录或注册，用卡密兑换积分";
  };

  fetch("/api/auth/me", { credentials: "same-origin" })
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (data && data.user) {
        target.textContent = String(data.user.points ?? 0);
        if (unit) unit.hidden = false;
        if (link) link.title = data.user.email || "账号与积分";
      } else {
        anonymous();
      }
    })
    .catch(anonymous);
})();
