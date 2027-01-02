/**
 * 账号基础件：口令派生、会话、Cookie、写请求守卫、返回结构
 *
 * 设计取舍：
 * - 口令用 PBKDF2-HMAC-SHA256 100000 轮。Cloudflare Workers 的 WebCrypto 对 PBKDF2
 *   轮数有硬上限（超过 100000 直接抛 Pbkdf2 failed），所以取平台允许的最大值；
 * - 会话表只存 token 的 SHA-256，数据库泄露也拿不到可用 token；
 * - Cookie 用 HttpOnly + Secure + SameSite=Lax，配合 Origin 校验挡 CSRF；
 * - 登录失败计数与锁定放在 users 表，避免额外一张表也要清理。
 */
import { json } from "./api-response.js";

const PBKDF2_ITERATIONS = 100000;
// Workers 的 deriveBits 上限就是 100000，高于此值的历史记录一律判为不可用
const PBKDF2_MAX_ITERATIONS = 100000;
const SESSION_COOKIE = "mpvc_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_FAILED = 8;
const LOCK_MS = 15 * 60 * 1000;

const encoder = new TextEncoder();

const toBase64 = (bytes) => btoa(String.fromCharCode(...bytes));
const fromBase64 = (text) => Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
const toHex = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

const constantTimeEqual = (left, right) => {
  const a = typeof left === "string" ? encoder.encode(left) : left;
  const b = typeof right === "string" ? encoder.encode(right) : right;
  let diff = a.length ^ b.length;
  const length = Math.max(a.length, b.length);

  for (let index = 0; index < length; index += 1) {
    diff |= (a[index] || 0) ^ (b[index] || 0);
  }

  return diff === 0;
};

const derive = async (password, salt, iterations) => {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  return new Uint8Array(bits);
};

export const hashPassword = async (password) => {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const bits = await derive(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2$${PBKDF2_ITERATIONS}$${toBase64(salt)}$${toBase64(bits)}`;
};

export const verifyPassword = async (password, stored) => {
  const parts = String(stored || "").split("$");

  if (parts.length !== 4 || parts[0] !== "pbkdf2") {
    return false;
  }

  const iterations = Number(parts[1]);

  if (!Number.isInteger(iterations) || iterations < 10000 || iterations > PBKDF2_MAX_ITERATIONS) {
    return false;
  }

  const bits = await derive(password, fromBase64(parts[2]), iterations);
  return constantTimeEqual(toBase64(bits), parts[3]);
};

export const sha256Hex = async (text) =>
  toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(text))));

export const newId = (prefix) =>
  `${prefix}_${toHex(crypto.getRandomValues(new Uint8Array(10)))}`;

export const randomToken = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return toBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

export const sessionCookie = (token) =>
  `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`;

export const clearSessionCookie = () =>
  `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

const readCookie = (request, name) => {
  const header = request.headers.get("cookie") || "";

  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index < 0) continue;
    if (part.slice(0, index).trim() === name) {
      return part.slice(index + 1).trim();
    }
  }

  return "";
};

export const readJsonBody = async (request, limit = 8192) => {
  const text = await request.text();

  if (text.length > limit) {
    return { error: json({ ok: false, message: "请求体过大" }, { status: 413 }) };
  }

  try {
    const data = JSON.parse(text || "{}");
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      return { error: json({ ok: false, message: "请求体必须是 JSON 对象" }, { status: 400 }) };
    }
    return { data };
  } catch {
    return { error: json({ ok: false, message: "请求体不是合法 JSON" }, { status: 400 }) };
  }
};

/**
 * 写请求守卫：只接 POST + JSON，并要求同源。
 * 本站全站同源，不接受跨站表单提交，因此 Origin 一旦出现就必须与当前 host 一致。
 */
export const guardWrite = (context) => {
  const { request } = context;

  if (request.method !== "POST") {
    return json({ ok: false, message: "Method not allowed" }, { status: 405, headers: { Allow: "POST" } });
  }

  const contentType = request.headers.get("content-type") || "";

  if (!contentType.toLowerCase().includes("application/json")) {
    return json({ ok: false, message: "只接受 application/json" }, { status: 415 });
  }

  const origin = request.headers.get("origin");

  if (origin) {
    let originHost = "";
    try {
      originHost = new URL(origin).host;
    } catch {
      return json({ ok: false, message: "来源不合法" }, { status: 403 });
    }
    if (originHost !== new URL(request.url).host) {
      return json({ ok: false, message: "来源不合法" }, { status: 403 });
    }
  }

  const site = request.headers.get("sec-fetch-site");

  if (site && site !== "same-origin" && site !== "none") {
    return json({ ok: false, message: "来源不合法" }, { status: 403 });
  }

  return null;
};

export const createSession = async (env, request, userId) => {
  const token = randomToken();
  const id = await sha256Hex(token);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS).toISOString();
  const userAgent = (request.headers.get("user-agent") || "").slice(0, 180);

  await env.DB.prepare(
    "INSERT INTO sessions (id, user_id, created_at, expires_at, user_agent) VALUES (?, ?, ?, ?, ?)"
  ).bind(id, userId, now.toISOString(), expiresAt, userAgent).run();

  return { token, expiresAt };
};

export const getSession = async (context) => {
  const { env, request } = context;

  if (!env?.DB) {
    return null;
  }

  const token = readCookie(request, SESSION_COOKIE);

  if (!token || token.length < 20) {
    return null;
  }

  const id = await sha256Hex(token);

  try {
    const row = await env.DB.prepare(
      "SELECT s.id AS session_id, s.expires_at, u.id AS user_id, u.email, u.nickname, u.points, u.status " +
      "FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ?"
    ).bind(id).first();

    if (!row || row.status !== "active") {
      return null;
    }

    if (row.expires_at <= new Date().toISOString()) {
      return null;
    }

    return {
      sessionId: row.session_id,
      user: {
        id: row.user_id,
        email: row.email,
        nickname: row.nickname || null,
        points: Number(row.points) || 0,
        status: row.status
      }
    };
  } catch {
    return null;
  }
};

export const requireUser = async (context) => {
  if (!context?.env?.DB) {
    return { error: json({ ok: false, message: "账号服务未配置" }, { status: 503 }) };
  }

  const found = await getSession(context);

  if (!found) {
    return { error: json({ ok: false, message: "请先登录" }, { status: 401 }) };
  }

  return found;
};

export const userDto = (user) => ({
  id: user.id,
  email: user.email,
  nickname: user.nickname || null,
  points: Number(user.points) || 0
});

/**
 * 惰性建表：D1 里还没跑 migrations/0004 时，账号接口不该整站报 500。
 * 每份 isolate 只会成功执行一次；CREATE TABLE IF NOT EXISTS 命中已有表时是空操作。
 * 版本化的 schema 仍以 migrations/0004_users_points.sql 为准，这里是兜底。
 */
let schemaReady = false;

const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, nickname TEXT, password_hash TEXT NOT NULL, points INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'active', failed_count INTEGER NOT NULL DEFAULT 0, locked_until TEXT, created_at TEXT NOT NULL, last_login_at TEXT)",
  "CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, created_at TEXT NOT NULL, expires_at TEXT NOT NULL, user_agent TEXT)",
  "CREATE TABLE IF NOT EXISTS points_ledger (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, delta INTEGER NOT NULL, balance_after INTEGER NOT NULL, reason TEXT NOT NULL, ref TEXT, created_at TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS points_codes (id TEXT PRIMARY KEY, code_hash TEXT NOT NULL UNIQUE, code_mask TEXT NOT NULL, points INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'available', batch TEXT, created_at TEXT NOT NULL, used_by TEXT, used_at TEXT)",
  "CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id)",
  "CREATE INDEX IF NOT EXISTS idx_points_ledger_user ON points_ledger(user_id, created_at)",
  "CREATE INDEX IF NOT EXISTS idx_points_codes_status ON points_codes(status)",
  "CREATE TABLE IF NOT EXISTS rate_limits (bucket TEXT PRIMARY KEY, window_start INTEGER NOT NULL, count INTEGER NOT NULL DEFAULT 0)"
];

export const ensureSchema = async (env) => {
  if (schemaReady) return true;
  if (!env?.DB) return false;

  try {
    await env.DB.batch(SCHEMA.map((sql) => env.DB.prepare(sql)));
    schemaReady = true;
    return true;
  } catch {
    return false;
  }
};

export const ACCOUNT_TABLES = ["users", "sessions", "points_ledger", "points_codes"];

export const MAX_AUTH_FAILED = MAX_FAILED;
export const AUTH_LOCK_MS = LOCK_MS;
