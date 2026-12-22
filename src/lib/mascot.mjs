// 吉祥物「VC 泡」——纯 SVG，无外部资源，可缩放
// 造型：维C 泡腾片拟人的小机器人，头顶天线冒气泡，呼应「冒泡维C」
export const mascotSvg = ({ label = "冒泡维C 吉祥物 VC 泡：一个头上冒气泡的橙色小机器人" } = {}) => `<svg class="mascot" viewBox="0 0 260 300" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="mBody" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FDBA74"/>
      <stop offset="0.45" stop-color="#F97316"/>
      <stop offset="1" stop-color="#EA580C"/>
    </linearGradient>
    <linearGradient id="mVisor" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#131C2E"/>
      <stop offset="1" stop-color="#0B1220"/>
    </linearGradient>
    <radialGradient id="mGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#F97316" stop-opacity="0.42"/>
      <stop offset="1" stop-color="#F97316" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="mBubble" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.95"/>
      <stop offset="1" stop-color="#FFE3CC" stop-opacity="0.55"/>
    </linearGradient>
  </defs>

  <ellipse cx="130" cy="150" rx="126" ry="126" fill="url(#mGlow)"/>

  <g class="mascot__orbit">
    <ellipse cx="130" cy="186" rx="112" ry="34" fill="none" stroke="#FFFFFF" stroke-opacity="0.22" stroke-width="1.6" stroke-dasharray="7 9"/>
  </g>

  <ellipse cx="130" cy="264" rx="64" ry="10" fill="#F97316" fill-opacity="0.3"/>
  <ellipse cx="130" cy="264" rx="34" ry="5" fill="#FDBA74" fill-opacity="0.45"/>

  <g class="mascot__float">
    <!-- 天线 -->
    <path d="M130 96 V72" stroke="#FFD9B8" stroke-width="4" stroke-linecap="round"/>
    <circle cx="130" cy="66" r="7" fill="#F97316"/>
    <g class="mascot__bubble">
      <circle cx="130" cy="40" r="12" fill="url(#mBubble)" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="1.4"/>
      <circle cx="126" cy="36" r="3.4" fill="#FFFFFF"/>
    </g>
    <g class="mascot__bubble mascot__bubble--b">
      <circle cx="154" cy="52" r="6" fill="url(#mBubble)" stroke="#FFFFFF" stroke-opacity="0.6" stroke-width="1.2"/>
    </g>

    <!-- 手臂 -->
    <rect x="58" y="150" width="20" height="34" rx="10" fill="#EA580C"/>
    <rect x="182" y="150" width="20" height="34" rx="10" fill="#EA580C"/>

    <!-- 身体 -->
    <rect x="74" y="96" width="112" height="128" rx="44" fill="url(#mBody)"/>
    <path d="M96 104 q34 -16 68 0 q-34 -10 -68 0Z" fill="#FFFFFF" fill-opacity="0.28"/>

    <!-- 面罩 -->
    <rect x="88" y="112" width="84" height="66" rx="30" fill="url(#mVisor)"/>
    <!-- 眼睛 -->
    <circle cx="112" cy="140" r="7.5" fill="#FFFFFF"/>
    <circle cx="148" cy="140" r="7.5" fill="#FFFFFF"/>
    <circle cx="113.5" cy="141.5" r="3" fill="#0B1220"/>
    <circle cx="149.5" cy="141.5" r="3" fill="#0B1220"/>
    <!-- 微笑 -->
    <path d="M118 156 q12 9 24 0" fill="none" stroke="#FDBA74" stroke-width="3" stroke-linecap="round"/>
    <!-- 腮红 -->
    <circle cx="99" cy="152" r="4.4" fill="#FDBA74" fill-opacity="0.55"/>
    <circle cx="161" cy="152" r="4.4" fill="#FDBA74" fill-opacity="0.55"/>

    <!-- 胸口标识 -->
    <rect x="106" y="188" width="48" height="24" rx="12" fill="#0B1220" fill-opacity="0.18"/>
    <text x="130" y="205" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="14" font-weight="700" fill="#FFFFFF" fill-opacity="0.92">VC</text>

    <!-- 脚 -->
    <rect x="92" y="222" width="30" height="16" rx="8" fill="#C2410C"/>
    <rect x="138" y="222" width="30" height="16" rx="8" fill="#C2410C"/>

    <!-- 悬浮数据点：科幻感 -->
    <circle cx="52" cy="120" r="3" fill="#F97316" fill-opacity="0.85"/>
    <circle cx="205" cy="128" r="2.4" fill="#FFFFFF" fill-opacity="0.6"/>
    <circle cx="196" cy="96" r="3.2" fill="#F97316" fill-opacity="0.55"/>
    <circle cx="62" cy="196" r="2.2" fill="#FFFFFF" fill-opacity="0.45"/>
  </g>
</svg>`;

/** 小尺寸版本：404、空态用 */
export const mascotSmall = () =>
  mascotSvg({ label: "VC 泡：冒泡维C 的吉祥物，一个头顶冒气泡的橙色小机器人" });
