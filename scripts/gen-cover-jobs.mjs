// 生成 252 个工具封面的出图任务清单（scripts/cover-jobs.json）
// 用法：node scripts/gen-cover-jobs.mjs [从第几个开始] [取几个]
// 风格基准：浅色明亮 + 分类主色的 3D 微缩插画，和站点浅色外壳同一套色彩语言
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const raw = JSON.parse(readFileSync(join(root, "src/data/tools.json"), "utf8"));
const tools = Array.isArray(raw) ? raw : raw.tools;

const CAT_ORDER = ["chat", "search", "image", "video", "audio", "office", "code", "agent"];

// 每类的视觉道具，保证同类气质一致、不同类可区分；每个工具按 hash 取其中三件，避免张张雷同
const PROPS = {
  chat: ["圆角对话气泡", "半透明的文字纸片", "一支立着的铅笔", "环形的聊天气泡带"],
  search: ["放大镜", "被切成两半的光束棱镜", "叠放的检索结果卡片", "小小的地球仪"],
  image: ["空画框", "挤在调色盘上的颜料", "相机镜头环", "卷起的画布"],
  video: ["胶片盘", "播放三角按钮", "分镜小方块", "镜头遮光罩"],
  audio: ["声波弧线", "耳机罩", "麦克风网罩", "几根波形柱"],
  office: ["摊开的文档", "表格网格", "文件夹", "翻页的日历"],
  code: ["圆角代码块", "小终端窗口", "齿轮", "一段盘起来的电路线"],
  agent: ["互相连接的节点球", "机械臂关节", "循环箭头", "小传送带"]
};

// 四种构图变体，按 slug 轮换，让 252 张墙不呆板
const LAYOUTS = [
  "主体居中偏上，45 度俯视等距视角，四周留白充足",
  "主体略偏左，右侧留出一片干净的呼吸区，轻微仰角，背景干净",
  "三个小物件呈品字形错落排列，俯视 60 度，前实后虚",
  "一个主物件加两个悬浮的小道具，视角接近正俯视，构图稳定对称"
];

const CAT_HINT = {
  chat: "中文对话与写作助手",
  search: "联网检索与答案聚合",
  image: "文生图与图片编辑",
  video: "视频生成与剪辑",
  audio: "配音、音乐与语音处理",
  office: "文档、表格与办公自动化",
  code: "写代码与开发辅助",
  agent: "自动化流程与智能体编排"
};

// 分类主色 + 极浅底色，和 assets/v2/css/shell.css 的 cov--* 色板一致
const ACCENT = {
  chat: { main: "#4C5BF2", soft: "#EEF0FF" },
  search: { main: "#1E8FA8", soft: "#E6F6F9" },
  image: { main: "#E0457B", soft: "#FFEDF3" },
  video: { main: "#E2650F", soft: "#FFF1E6" },
  audio: { main: "#6A46D6", soft: "#F0ECFF" },
  office: { main: "#2C8B62", soft: "#E8F6EE" },
  code: { main: "#2F5B93", soft: "#EBF2FA" },
  agent: { main: "#D08A16", soft: "#FFF6E5" }
};

const hashOf = (text) => {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) % 9973;
  return h;
};

const template = ({ slug, name, tagline, category }) => {
  const c = ACCENT[category] || ACCENT.chat;
  const pool = PROPS[category] || PROPS.chat;
  const h = hashOf(slug);
  const picked = [pool[h % pool.length], pool[(h + 1) % pool.length], pool[(h + 2) % pool.length]];
  const layout = LAYOUTS[h % LAYOUTS.length];
  return `浅色高调摄影棚场景：背景是${c.soft}到奶油白的柔和渐变，明亮的自然日光从上方略偏右打下来，光线干净、阴影很轻。
画面正中是一组 3D 微缩小物件，用半透明亚克力、磨砂塑料和一点点哑光金属做成，主色是${c.main}，配少量奶白与浅灰，材质统一、边缘圆润。
这组物件用来隐喻「${name}」这类${CAT_HINT[category] || "AI 工具"}是干什么的：${tagline}。
物件周围点缀${picked.join("、")}，尺寸比主体小，颜色更淡，形成前后层次。
${layout}，画面干净通透，产品级 3D 插画质感，色彩明快但不刺眼、不过曝。
画面中不出现任何文字、字母、数字、标志、水印，也不出现人脸和真人。`;
};

const jobs = [];
for (const cat of CAT_ORDER) {
  const list = tools.filter((t) => t.category === cat).sort((a, b) => (a.slug < b.slug ? -1 : 1));
  for (const t of list) {
    jobs.push({
      slug: t.slug,
      name: t.name,
      category: cat,
      prompt: template(t),
      width: 768,
      height: 1024
    });
  }
}

const start = Number(process.argv[2] || 0);
const count = Number(process.argv[3] || jobs.length);
const slice = jobs.slice(start, start + count);
writeFileSync(join(root, "scripts/cover-jobs.json"), JSON.stringify(jobs, null, 1));
writeFileSync(join(root, "scripts/cover-batch.json"), JSON.stringify(slice, null, 1));
console.log(`总任务 ${jobs.length} 个，本次输出 ${slice.length} 个（start=${start}）`);
console.log(slice.map((j) => `${j.slug} ${j.name}`).join("\n"));
