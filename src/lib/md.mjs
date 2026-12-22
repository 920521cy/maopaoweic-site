// 极简 Markdown → HTML（白名单语法，不支持内嵌 HTML，防 XSS）
import { esc } from "./config.mjs";

const inline = (text) => {
  let out = esc(text);
  // 行内代码优先，避免内部再被解析
  const codes = [];
  out = out.replace(/`([^`]+)`/g, (_, code) => {
    codes.push(`<code>${code}</code>`);
    return `\u0000${codes.length - 1}\u0000`;
  });
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => {
    const safe = /^(https?:|\/|\.\.?\/|#)/.test(href) ? href : "#";
    const external = /^https?:/.test(safe);
    return `<a href="${safe}"${external ? ' target="_blank" rel="noopener noreferrer"' : ""}>${label}</a>`;
  });
  out = out.replace(/\u0000(\d+)\u0000/g, (_, i) => codes[Number(i)]);
  return out;
};

const tableToHtml = (rows) => {
  const cells = rows.map((row) => row.replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
  const head = cells[0];
  const body = cells.slice(2);
  return [
    '<div class="table-wrap"><table>',
    `<thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead>`,
    `<tbody>${body
      .map((row) => `<tr>${row.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`)
      .join("")}</tbody>`,
    "</table></div>"
  ].join("");
};

/** 解析 front-matter 与正文 */
export const parseArticle = (raw) => {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) throw new Error("缺少 front-matter");
  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const m = line.match(/^([a-zA-Z]+):\s*(.*)$/);
    if (!m) continue;
    const [, key, value] = m;
    meta[key] = value.includes(",") && !value.startsWith("http") ? value.split(",").map((v) => v.trim()) : value.trim();
  }
  return { meta, body: match[2] };
};

/** Markdown → HTML（只支持约定语法） */
export const renderMarkdown = (source) => {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let i = 0;

  const flushList = (ordered, items) => {
    out.push(`<${ordered ? "ol" : "ul"}>${items.map((t) => `<li>${inline(t)}</li>`).join("")}</${ordered ? "ol" : "ul"}>`);
  };

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) { i += 1; continue; }

    // 代码块
    if (/^```/.test(line)) {
      const buf = [];
      i += 1;
      while (i < lines.length && !/^```/.test(lines[i])) { buf.push(lines[i]); i += 1; }
      i += 1;
      out.push(`<pre><code>${esc(buf.join("\n"))}</code></pre>`);
      continue;
    }

    // 标题
    const h = line.match(/^(#{2,4})\s+(.*)$/);
    if (h) {
      const level = h[1].length;
      out.push(`<h${level}>${inline(h[2])}</h${level}>`);
      i += 1;
      continue;
    }

    // 分割线
    if (/^---+$/.test(line.trim())) { out.push("<hr>"); i += 1; continue; }

    // 表格
    if (/^\|/.test(line) && i + 1 < lines.length && /^\|[\s:|-]+\|$/.test(lines[i + 1].trim())) {
      const rows = [];
      while (i < lines.length && /^\|/.test(lines[i])) { rows.push(lines[i].trim()); i += 1; }
      out.push(tableToHtml(rows));
      continue;
    }

    // 引用
    if (/^>\s?/.test(line)) {
      const buf = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) { buf.push(lines[i].replace(/^>\s?/, "")); i += 1; }
      out.push(`<blockquote>${buf.map((t) => `<p>${inline(t)}</p>`).join("")}</blockquote>`);
      continue;
    }

    // 有序列表
    if (/^\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) { items.push(lines[i].replace(/^\d+\.\s+/, "")); i += 1; }
      flushList(true, items);
      continue;
    }

    // 无序列表
    if (/^[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) { items.push(lines[i].replace(/^[-*]\s+/, "")); i += 1; }
      flushList(false, items);
      continue;
    }

    // 段落
    const buf = [];
    while (i < lines.length && lines[i].trim() && !/^(#{2,4}\s|>|-\s|\*\s|\d+\.\s|\||```|---)/.test(lines[i])) {
      buf.push(lines[i].trim());
      i += 1;
    }
    out.push(`<p>${buf.map((t) => inline(t)).join("<br>")}</p>`);
  }

  return out.join("\n");
};
