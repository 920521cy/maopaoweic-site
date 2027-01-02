// 账号与积分页：/account/（不进 sitemap、不索引）
import { SITE, esc } from "./config.mjs";
import { renderPage } from "./layout.mjs";

const authCard = () => `<section class="acct-card" data-auth-card>
          <div class="acct-tabs" role="tablist" aria-label="登录或注册">
            <button class="acct-tab is-active" type="button" role="tab" aria-selected="true" data-tab="login">登录</button>
            <button class="acct-tab" type="button" role="tab" aria-selected="false" data-tab="register">注册</button>
          </div>

          <form class="acct-form" data-form="login" novalidate>
            <label class="acct-field">
              <span>邮箱</span>
              <input type="email" name="email" autocomplete="email" inputmode="email" required>
            </label>
            <label class="acct-field">
              <span>密码</span>
              <input type="password" name="password" autocomplete="current-password" required>
            </label>
            <button class="btn btn--brand acct-submit" type="submit">登录</button>
          </form>

          <form class="acct-form" data-form="register" novalidate hidden>
            <label class="acct-field">
              <span>邮箱</span>
              <input type="email" name="email" autocomplete="email" inputmode="email" required>
            </label>
            <label class="acct-field">
              <span>昵称（可选）</span>
              <input type="text" name="nickname" maxlength="20" autocomplete="nickname">
            </label>
            <label class="acct-field">
              <span>密码（8 位以上，含字母和数字）</span>
              <input type="password" name="password" autocomplete="new-password" minlength="8" required>
            </label>
            <button class="btn btn--brand acct-submit" type="submit">注册并登录</button>
          </form>

          <p class="acct-msg" data-msg role="status" aria-live="polite"></p>
        </section>`;

const memberCard = () => `<section class="acct-card" data-member hidden>
          <div class="acct-member">
            <p class="acct-member__mail" data-member-email></p>
            <p class="acct-member__points"><b data-balance>0</b><span>积分</span></p>
            <button class="acct-logout" type="button" data-logout>退出登录</button>
          </div>

          <form class="acct-form" data-form="redeem" novalidate>
            <label class="acct-field">
              <span>兑换卡密</span>
              <input type="text" name="code" placeholder="MPVC-XXXX-XXXX-XXXX" autocomplete="off" spellcheck="false" required>
            </label>
            <button class="btn btn--brand acct-submit" type="submit">兑换积分</button>
          </form>

          <h2 class="acct-h2">积分流水</h2>
          <ul class="acct-ledger" data-ledger>
            <li class="acct-ledger__empty">还没有记录。兑换卡密后，每一笔都会记在这里。</li>
          </ul>
          <p class="acct-msg" data-msg role="status" aria-live="polite"></p>
        </section>`;

const noteCard = () => `<section class="acct-card acct-card--note">
          <h2 class="acct-h2">积分现在能做什么</h2>
          <p>说清楚：这个站点目前<strong>不代跑任何模型</strong>，所以积分<strong>暂时没有消耗入口</strong>。现在能做的事只有两件：用卡密把积分存进账户、在流水里看到每一笔出入。</p>
          <p>积分不会过期，也没有有效期。等生成能力真的接上 API，第一批会用积分的地方会在这里写明单价，不写猜的数字。</p>
          <p>卡密由站长人工发放，不通过本站支付：微信 <b>${esc(SITE.wechat)}</b>。任何要你先付款给陌生人的「代充积分」都不是本站。</p>
          <p class="acct-card__fine">账号仅用于保存积分与流水；本站不收集手机号，不发营销邮件，密码经 PBKDF2 派生后存储，服务端不保存明文。</p>
        </section>`;

export function account(ctx) {
  const body = `<section class="acct">
      <div class="acct-wrap">
        <header class="acct-head">
          <p class="acct-kicker">账号与积分</p>
          <h1>登录后，积分和流水都留在账户里</h1>
          <p class="acct-lead">现在只做两件事：注册一个账号、用卡密兑换积分。生成能力还没接，所以积分暂时花不出去，这一点写在下面的说明里。</p>
        </header>

        <div class="acct-grid">
          ${authCard()}
          ${memberCard()}
          ${noteCard()}
        </div>
      </div>
    </section>`;

  return renderPage({
    base: "../",
    path: "account/index.html",
    title: "账号与积分",
    description: "注册账号、用卡密兑换积分并查看积分流水。本站不代跑模型，积分暂无消耗入口，账号可随时退出。",
    noindex: true,
    active: "",
    body,
    extraCss: ["assets/v2/css/account.css"],
    script: "assets/v2/js/account.js",
    cats: ctx.cats
  });
}
