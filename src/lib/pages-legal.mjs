// 使用条款与隐私政策：/terms/（可索引，页脚与关于页都指向这里）
import { SITE, esc } from "./config.mjs";
import { renderPage, pageJsonLd } from "./layout.mjs";
import { crumbs } from "./ui.mjs";

export function termsPage(ctx) {
  const body = `
<div class="page-head">
  <div class="wrap-wide">
    ${crumbs([{ label: "首页", href: "../" }, { label: "使用条款与隐私政策" }])}
    <h1>使用条款与隐私政策</h1>
    <p class="page-head__sub">这份条款只约束两件事：你注册的账号，和账号里的积分。浏览本站不需要同意任何协议，也不需要注册。</p>
  </div>
</div>

<section class="section section--tight">
  <div class="wrap-wide about-grid">
    <div class="prose">
      <p class="prose-p">最后更新：2026 年 12 月 30 日。条款变更时，本页顶部的日期会同步更新，重大变更会在<a href="../account/">账号页</a>提示。</p>

      <h2 id="scope">一、适用范围</h2>
      <p>
        本站（maopaoweic.top，下称「本站」）是个人维护的 AI 工具导航与实践平台。浏览工具库、教程、榜单、在线工具等内容，
        不需要注册、不需要付费，也不受本条款中账号相关约定的约束。
      </p>
      <p>
        只要你主动注册账号、兑换积分，就视为接受本页关于账号与积分的约定。不接受的话，不注册即可，站内内容照常可读。
      </p>

      <h2 id="account">二、账号</h2>
      <ul>
        <li>注册只需要一个邮箱和自设密码，不要求手机号，不做实名认证，也不与任何第三方账号绑定。</li>
        <li>密码以 PBKDF2-HMAC-SHA256 加盐派生后的结果存储，服务端不保存明文，也无法还原你的原始密码。</li>
        <li>登录状态通过一个 <code>HttpOnly</code> Cookie 维持，有效期 30 天；退出登录会立即清除。</li>
        <li>同一账号连续登录失败 8 次会锁定 15 分钟，这是为了防止暴力猜测，不是惩罚。</li>
        <li>账号仅限本人使用。发现账号被他人使用，可联系站长停用。</li>
      </ul>

      <h2 id="points">三、积分与卡密</h2>
      <ul>
        <li>积分由站长人工发放的卡密兑换而来，一次兑换即时入账，并在「积分流水」里留下记录，可自行核对。</li>
        <li>卡密只存哈希与后 6 位掩码，明文只在生成时出现一次。卡密一旦被兑换即失效，遗失不补。</li>
        <li>积分<strong>不可提现、不可转让、不可转卖</strong>，也不能兑换现金或等值物。</li>
        <li>积分没有有效期，不会因为长时间不登录而清零。</li>
        <li><strong>本站目前不代跑任何模型，积分暂时没有消耗入口。</strong>在你看到明确的单价说明之前，积分只用于记录，不构成任何「生成额度」的承诺。</li>
        <li>通过非官方渠道（他人代充、私下转账、共享卡密）取得积分的，本站不予承认，也不承担任何损失。</li>
      </ul>

      <h2 id="content">四、站内内容</h2>
      <p>
        站内工具资料、教程与榜单为个人整理，工具的价格、免费额度与功能以各家官网为准，本站不做担保，也不构成购买建议。
        你可以引用站内结论并注明来源，但不要整站转载、批量采集后二次发布，也不要移除署名后当作自己的内容。
      </p>

      <h2 id="privacy">五、我们收集什么</h2>
      <ul>
        <li><strong>注册时</strong>：邮箱、口令派生值、注册时间。昵称可选，不填也能用。</li>
        <li><strong>登录后</strong>：会话令牌的哈希、过期时间与你浏览器上报的 User-Agent（仅用于识别异常会话）。</li>
        <li><strong>积分变动</strong>：变动数量、变动后余额、原因与时间，用于你自己核对账目。</li>
        <li><strong>访问日志</strong>：由 Cloudflare 记录常规请求日志（IP、时间、路径），用于安全和故障排查，本站不将其用于画像或广告。</li>
        <li><strong>不收集</strong>：手机号、身份证、位置、通讯录、支付信息；站内在线工具全部在浏览器本地计算，输入内容不上传。</li>
      </ul>
      <p>
        本站不使用第三方广告与行为追踪脚本；页面统计只使用匿名的访问计数，不含个人身份信息。
      </p>

      <h2 id="delete">六、数据删除</h2>
      <p>
        需要删除账号与积分记录，用注册邮箱写信或在微信（<b>${esc(SITE.wechat)}</b>）说明，核实后 7 个工作日内清空该账号的
        用户行、会话与积分流水。删除后积分与卡密记录一并失效，不可恢复。
      </p>

      <h2 id="liability">七、免责</h2>
      <p>
        本站按「现状」提供，不对可用性做承诺。因第三方工具变更、网络故障、平台策略调整导致的内容过期或服务中断，本站不承担赔偿责任。
        使用站内信息做出的决策与产生的费用，由使用者自行承担。
      </p>

      <h2 id="law">八、适用法律与联系</h2>
      <p>
        本条款适用中华人民共和国法律。有疑问、纠错或投诉，微信：<b>${esc(SITE.wechat)}</b>
        <button class="btn btn--sm btn--ghost" type="button" data-copy="${SITE.wechat}">复制微信号</button>
      </p>
    </div>

    <aside class="detail-aside">
      <div class="aside-card">
        <p class="aside-card__t">本页目录</p>
        <ul class="aside-list">
          <li><a href="#scope">适用范围</a></li>
          <li><a href="#account">账号</a></li>
          <li><a href="#points">积分与卡密</a></li>
          <li><a href="#content">站内内容</a></li>
          <li><a href="#privacy">收集什么</a></li>
          <li><a href="#delete">数据删除</a></li>
          <li><a href="#liability">免责</a></li>
          <li><a href="#law">法律与联系</a></li>
        </ul>
      </div>
      <div class="aside-card">
        <p class="aside-card__t">相关页面</p>
        <ul class="aside-list">
          <li><a href="../account/">账号与积分</a></li>
          <li><a href="../about/#disclaimer">免责声明</a></li>
          <li><a href="../about/#sources">内容来源</a></li>
          <li><a href="../service/">服务说明</a></li>
        </ul>
      </div>
    </aside>
  </div>
</section>`;

  return renderPage({
    base: "../",
    path: "terms/index.html",
    title: "使用条款与隐私政策",
    description: "冒泡维C 的账号、积分与卡密规则，以及本站收集哪些数据、如何删除账号。浏览本站无需注册。",
    active: "about",
    body,
    cats: ctx.cats,
    jsonLd: pageJsonLd({
      path: "terms/index.html",
      name: "使用条款与隐私政策",
      description: "冒泡维C 的账号、积分与卡密规则，以及本站收集哪些数据、如何删除账号。浏览本站无需注册。",
      crumbs: [["首页", "/"], ["使用条款与隐私政策", "/terms/"]]
    })
  });
}
