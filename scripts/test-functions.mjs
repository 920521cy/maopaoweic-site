import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

if (typeof vm.SourceTextModule !== "function") {
  const result = spawnSync(process.execPath, [
    "--no-warnings",
    "--experimental-vm-modules",
    fileURLToPath(import.meta.url)
  ], { stdio: "inherit" });
  process.exit(result.status ?? 1);
}

const moduleCache = new Map();

const loadModule = async (url) => {
  const identifier = url.href;

  if (moduleCache.has(identifier)) {
    return moduleCache.get(identifier);
  }

  const source = await readFile(fileURLToPath(url), "utf8");
  const module = new vm.SourceTextModule(source, {
    identifier,
    initializeImportMeta(meta) {
      meta.url = identifier;
    }
  });
  moduleCache.set(identifier, module);
  await module.link((specifier, referencingModule) => loadModule(new URL(specifier, referencingModule.identifier)));
  return module;
};

const importNamespace = async (path) => {
  const module = await loadModule(new URL(path, import.meta.url));
  await module.evaluate();
  return module.namespace;
};

const { onRequest: adminCardKeys } = await importNamespace("../functions/api/admin/card-keys.js");
const { onRequest: adminMarkPaid } = await importNamespace("../functions/api/admin/mark-paid.js");
const { onRequest: adminOrders } = await importNamespace("../functions/api/admin/orders.js");
const { onRequest: adminProducts } = await importNamespace("../functions/api/admin/products.js");
const { onRequest: adminReserveCard } = await importNamespace("../functions/api/admin/reserve-card.js");
const { onRequest: adminShipOrder } = await importNamespace("../functions/api/admin/ship-order.js");
const { onRequest: adminStats } = await importNamespace("../functions/api/admin/stats.js");
const { onRequest: dbHealth } = await importNamespace("../functions/api/db-health.js");
const { onRequest: health } = await importNamespace("../functions/api/health.js");
const { onRequest: manualCheckout } = await importNamespace("../functions/api/manual-checkout.js");
const { onRequest: orders } = await importNamespace("../functions/api/orders.js");
const { onRequest: orderDetail } = await importNamespace("../functions/api/orders/[id].js");
const { onRequest: products } = await importNamespace("../functions/api/products.js");
const { onRequest: productDetail } = await importNamespace("../functions/api/products/[slug].js");
const { onRequest: registerUser } = await importNamespace("../functions/api/auth/register.js");
const { onRequest: loginUser } = await importNamespace("../functions/api/auth/login.js");
const { onRequest: logoutUser } = await importNamespace("../functions/api/auth/logout.js");
const { onRequest: currentUser } = await importNamespace("../functions/api/auth/me.js");
const { onRequest: pointsLedgerApi } = await importNamespace("../functions/api/points/ledger.js");
const { onRequest: redeemCode } = await importNamespace("../functions/api/redeem.js");
const { onRequest: adminPointsCodes } = await importNamespace("../functions/api/admin/points-codes.js");
const { json } = await importNamespace("../functions/shared/api-response.js");

const PAY_URL = "https://pay.ldxp.cn/shop/TYZ9LG9R";
const ADMIN_KEY = "runtime-test-key";

const readJson = async (response) => JSON.parse(await response.text());
const request = (path, options = {}) => new Request(`https://example.test${path}`, options);

const createDb = ({ allResults = [], firstResult = null, error = null, runChanges = 1 } = {}) => {
  const calls = [];
  const db = {
    calls,
    prepare(sql) {
      if (error) {
        throw error;
      }

      const call = { sql, bindings: [], operation: "" };
      calls.push(call);
      const statement = {
        bind(...bindings) {
          call.bindings = bindings;
          return statement;
        },
        async all() {
          call.operation = "all";
          return { results: allResults };
        },
        async first() {
          call.operation = "first";
          return typeof firstResult === "function" ? firstResult(call) : firstResult;
        },
        async run() {
          call.operation = "run";
          return { success: true, meta: { changes: runChanges } };
        }
      };
      return statement;
    },
    async batch(statements) {
      calls.push({ sql: "BATCH", bindings: [], operation: "batch", size: statements.length });
      return statements.map(() => ({ success: true }));
    }
  };

  return db;
};

const createDbTrap = () => new Proxy({}, {
  get() {
    throw new Error("Unexpected D1 access");
  }
});

const assertStatus = async (response, status, message) => {
  assert.equal(response.status, status, message);
  return readJson(response);
};

{
  const response = json({ ok: true });
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") || "", /application\/json/);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
}

{
  const body = await assertStatus(await health({ request: request("/api/health") }), 200);
  assert.equal(body.ok, true);
  const methodResponse = await health({ request: request("/api/health", { method: "POST" }) });
  assert.equal(methodResponse.status, 405);
  assert.equal(methodResponse.headers.get("allow"), "GET");
}

for (const [handler, path, params] of [
  [dbHealth, "/api/db-health", undefined],
  [products, "/api/products", undefined],
  [productDetail, "/api/products/published-product", { slug: "published-product" }],
  [orderDetail, "/api/orders/LAB-ABC12345", { id: "LAB-ABC12345" }],
  [adminCardKeys, "/api/admin/card-keys", undefined],
  [adminOrders, "/api/admin/orders", undefined],
  [adminStats, "/api/admin/stats", undefined]
]) {
  const response = await handler({
    request: request(path, { method: "POST" }),
    env: {},
    params
  });
  assert.equal(response.status, 405);
  assert.equal(response.headers.get("allow"), "GET");
}

{
  const response = await adminProducts({
    request: request("/api/admin/products", { method: "DELETE" }),
    env: {}
  });
  assert.equal(response.status, 405);
  assert.equal(response.headers.get("allow"), "GET, POST, PUT");
}

for (const handler of [manualCheckout, orders, adminMarkPaid, adminReserveCard, adminShipOrder]) {
  const response = await handler({ request: request("/api/method-test"), env: {} });
  assert.equal(response.status, 405);
  assert.equal(response.headers.get("allow"), "POST");
}

{
  const missing = await assertStatus(await dbHealth({
    request: request("/api/db-health"),
    env: {}
  }), 503);
  assert.equal(missing.ok, false);

  const db = createDb({ firstResult: { alive: 1 } });
  const connected = await assertStatus(await dbHealth({
    request: request("/api/db-health"),
    env: { DB: db }
  }), 200);
  assert.equal(connected.ok, true);
  assert.equal(db.calls.length, 1);
}

for (const handler of [manualCheckout, orders]) {
  const retired = await assertStatus(await handler({
    request: request("/api/retired", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}"
    }),
    env: { DB: createDbTrap() }
  }), 410);
  assert.equal(retired.ok, false);
  assert.equal(retired.payUrl, PAY_URL);
}

{
  const rows = [{
    id: "product-1",
    slug: "published-product",
    title: "Published product",
    description: "Description",
    price: 29,
    category: "AI",
    tags_json: "[\"tag\"]",
    delivery: "[]",
    audience: "[]",
    status: "published",
    featured: 1
  }];
  const db = createDb({ allResults: rows });
  const response = await products({ request: request("/api/products"), env: { DB: db } });
  const body = await assertStatus(response, 200);
  assert.equal(body.products.length, 1);
  assert.equal(body.products[0].status, "published");
  assert.match(response.headers.get("cache-control") || "", /s-maxage=300/);
  assert.match(db.calls[0].sql, /WHERE status = 'published'/);

  const failed = await products({
    request: request("/api/products"),
    env: { DB: createDb({ error: new Error("SECRET SQL implementation detail") }) }
  });
  assert.equal(failed.status, 500);
  assert.doesNotMatch(await failed.text(), /SECRET|SQL implementation detail/);
}

{
  const invalidDb = createDbTrap();
  const invalid = await productDetail({
    request: request("/api/products/INVALID"),
    env: { DB: invalidDb },
    params: { slug: "INVALID" }
  });
  assert.equal(invalid.status, 404);

  const row = {
    id: "product-1",
    slug: "published-product",
    title: "Published product",
    description: "Description",
    long_description: "Long description",
    price: 29,
    category: "AI",
    tags_json: "[]",
    delivery: "[]",
    audience: "[]",
    status: "published",
    featured: 0
  };
  const db = createDb({ firstResult: row });
  const response = await productDetail({
    request: request("/api/products/published-product"),
    env: { DB: db },
    params: { slug: "published-product" }
  });
  const body = await assertStatus(response, 200);
  assert.equal(body.product.slug, "published-product");
  assert.match(db.calls[0].sql, /slug = \? AND status = 'published'/);
  assert.deepEqual(db.calls[0].bindings, ["published-product"]);
}

{
  const invalid = await orderDetail({
    request: request("/api/orders/not-an-order"),
    env: { DB: createDbTrap() },
    params: { id: "not-an-order" }
  });
  assert.equal(invalid.status, 404);

  const db = createDb({
    firstResult: {
      id: "LAB-ABC12345",
      product_title: "Historical product",
      amount: 29,
      status: "paid",
      payment_provider: "manual",
      payment_id: "manual",
      created_at: "2026-01-01T00:00:00.000Z",
      paid_at: "2026-01-01T01:00:00.000Z"
    }
  });
  const response = await orderDetail({
    request: request("/api/orders/LAB-ABC12345"),
    env: { DB: db },
    params: { id: "LAB-ABC12345" }
  });
  const body = await assertStatus(response, 200);
  assert.equal(body.order.deliveryStatus, "已确认付款，等待后台处理");
  assert.equal("customerEmail" in body.order, false);
  assert.equal("cardKey" in body.order, false);
  assert.equal("paymentMethod" in body.order, false);
  assert.doesNotMatch(db.calls[0].sql, /payment_id/i);
  assert.deepEqual(db.calls[0].bindings, ["LAB-ABC12345"]);
}

const adminRoutes = [
  [adminProducts, "GET"],
  [adminOrders, "GET"],
  [adminCardKeys, "GET"],
  [adminStats, "GET"],
  [adminMarkPaid, "POST"],
  [adminReserveCard, "POST"],
  [adminShipOrder, "POST"]
];

for (const [handler, method] of adminRoutes) {
  const path = "/api/admin/runtime-test";
  const missingConfig = await handler({
    request: request(path, { method }),
    env: { DB: createDbTrap() }
  });
  assert.equal(missingConfig.status, 503);

  const unauthorized = await handler({
    request: request(path, { method }),
    env: { ADMIN_API_KEY: ADMIN_KEY, DB: createDbTrap() }
  });
  assert.equal(unauthorized.status, 401);
}

for (const handler of [adminMarkPaid, adminReserveCard, adminShipOrder]) {
  const response = await handler({
    request: request("/api/admin/retired", {
      method: "POST",
      headers: { "x-admin-key": ADMIN_KEY }
    }),
    env: { ADMIN_API_KEY: ADMIN_KEY, DB: createDbTrap() }
  });
  assert.equal(response.status, 410);
}

{
  const db = createDb({
    allResults: [{
      id: "LAB-ABC12345",
      product_title: "Historical product",
      amount: 29,
      status: "paid",
      payment_provider: "manual",
      created_at: "2026-01-01T00:00:00.000Z",
      paid_at: "2026-01-01T01:00:00.000Z",
      reserved_card_key_id: "internal-key-id",
      card_status: "reserved"
    }]
  });
  const response = await adminOrders({
    request: request("/api/admin/orders", {
      headers: { "x-admin-key": ADMIN_KEY }
    }),
    env: { ADMIN_API_KEY: ADMIN_KEY, DB: db }
  });
  const body = await assertStatus(response, 200);
  assert.equal("reservedCardKeyId" in body.orders[0], false);
  assert.equal("cardStatus" in body.orders[0], false);
  assert.doesNotMatch(db.calls[0].sql, /JOIN card_keys/i);
}

{
  const db = createDb({
    allResults: [{
      id: "draft-1",
      slug: "draft-product",
      title: "Draft product",
      description: "",
      long_description: "",
      price: 0,
      category: "AI",
      tags_json: "[]",
      delivery: "[]",
      audience: "[]",
      status: "draft",
      featured: 0,
      created_at: "2026-01-01T00:00:00.000Z",
      updated_at: "2026-01-01T00:00:00.000Z"
    }]
  });
  const response = await adminProducts({
    request: request("/api/admin/products", {
      headers: { "x-admin-key": ADMIN_KEY }
    }),
    env: { ADMIN_API_KEY: ADMIN_KEY, DB: db }
  });
  const body = await assertStatus(response, 200);
  assert.equal(body.products[0].status, "draft");
  assert.equal(response.headers.get("cache-control"), "no-store");

  const publishedAttempt = await adminProducts({
    request: request("/api/admin/products", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-admin-key": ADMIN_KEY
      },
      body: JSON.stringify({ status: "published" })
    }),
    env: { ADMIN_API_KEY: ADMIN_KEY, DB: createDbTrap() }
  });
  assert.equal(publishedAttempt.status, 400);

  const oversized = await adminProducts({
    request: request("/api/admin/products", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": "40000",
        "x-admin-key": ADMIN_KEY
      },
      body: "{}"
    }),
    env: { ADMIN_API_KEY: ADMIN_KEY, DB: createDbTrap() }
  });
  assert.equal(oversized.status, 413);

  const chunkedOversized = await adminProducts({
    request: request("/api/admin/products", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-admin-key": ADMIN_KEY
      },
      body: JSON.stringify({
        title: "Draft",
        slug: "draft",
        price: 0,
        category: "AI",
        padding: "x".repeat(33000)
      })
    }),
    env: { ADMIN_API_KEY: ADMIN_KEY, DB: createDbTrap() }
  });
  assert.equal(chunkedOversized.status, 413);
}

{
  const createdRow = {
    id: "prod-draft-20260101-abc123",
    slug: "new-draft",
    title: "New draft",
    description: "Draft description",
    long_description: "Draft details",
    price: 19,
    category: "AI",
    tags_json: "[\"tag\"]",
    delivery: "[\"manual\"]",
    audience: "[\"creator\"]",
    status: "draft",
    featured: 0,
    created_at: "2026-01-01T00:00:00.000Z",
    updated_at: "2026-01-01T00:00:00.000Z"
  };
  const db = createDb({
    firstResult: (call) => call.sql.includes("WHERE slug = ?") ? null : createdRow
  });
  const response = await adminProducts({
    request: request("/api/admin/products", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-admin-key": ADMIN_KEY
      },
      body: JSON.stringify({
        title: "New draft",
        slug: "new-draft",
        price: 19,
        category: "AI",
        description: "Draft description",
        longDescription: "Draft details",
        tags: ["tag"],
        delivery: ["manual"],
        audience: ["creator"]
      })
    }),
    env: { ADMIN_API_KEY: ADMIN_KEY, DB: db }
  });
  const body = await assertStatus(response, 200);
  const insertCall = db.calls.find((call) => /INSERT INTO products/i.test(call.sql));

  assert.equal(body.product.status, "draft");
  assert.ok(insertCall, "Draft creation should execute an INSERT");
  assert.equal(insertCall.bindings[10], "draft");
  assert.equal(insertCall.bindings[5], 19);
}

/* ---------------- 第 7 批：账号、会话与积分 ---------------- */
const authShared = await importNamespace("../functions/shared/auth.js");
const JSON_HEADERS = { "Content-Type": "application/json" };

{
  const formPost = await registerUser({
    request: request("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: "email=a@b.com"
    }),
    env: { DB: createDbTrap() }
  });
  assert.equal(formPost.status, 415);

  const crossSite = await registerUser({
    request: request("/api/auth/register", {
      method: "POST",
      headers: { ...JSON_HEADERS, Origin: "https://evil.example" },
      body: "{}"
    }),
    env: { DB: createDbTrap() }
  });
  assert.equal(crossSite.status, 403);

  const wrongMethod = await registerUser({ request: request("/api/auth/register"), env: {} });
  assert.equal(wrongMethod.status, 405);
}

{
  const db = createDb({ firstResult: null });
  const invalidEmail = await registerUser({
    request: request("/api/auth/register", {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ email: "not-an-email", password: "abc12345" })
    }),
    env: { DB: db }
  });
  assert.equal(invalidEmail.status, 400);

  const weak = await registerUser({
    request: request("/api/auth/register", {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ email: "a@b.com", password: "12345678" })
    }),
    env: { DB: db }
  });
  assert.equal(weak.status, 400);

  const taken = await registerUser({
    request: request("/api/auth/register", {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ email: "a@b.com", password: "abc12345" })
    }),
    env: { DB: createDb({ firstResult: { id: "u_1" } }) }
  });
  assert.equal(taken.status, 409);
}

{
  const db = createDb({ firstResult: null });
  const response = await registerUser({
    request: request("/api/auth/register", {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ email: "New@Example.com", password: "abc12345", nickname: "阿伟" })
    }),
    env: { DB: db }
  });
  const body = await assertStatus(response, 200);
  const cookie = response.headers.get("set-cookie") || "";

  assert.equal(body.user.email, "new@example.com", "邮箱应统一小写后入库");
  assert.equal(body.user.points, 0);
  assert.match(cookie, /mpvc_session=/);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  assert.match(cookie, /Secure/);

  const insert = db.calls.find((call) => /INSERT INTO users/.test(call.sql));
  assert.ok(insert, "注册应写入 users");
  assert.doesNotMatch(String(insert.bindings[3]), /abc12345/, "库里不能存明文密码");
  assert.match(String(insert.bindings[3]), /^pbkdf2\$/);
  assert.ok(db.calls.some((call) => /INSERT INTO sessions/.test(call.sql)), "注册后应直接建会话");
}

{
  const stored = await authShared.hashPassword("abc12345");
  const baseRow = {
    id: "u_1",
    email: "a@b.com",
    nickname: null,
    password_hash: stored,
    points: 10,
    status: "active",
    failed_count: 0,
    locked_until: null
  };
  const login = (password, row, db) => loginUser({
    request: request("/api/auth/login", {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ email: "a@b.com", password })
    }),
    env: { DB: db || createDb({ firstResult: row }) }
  });

  const okResponse = await login("abc12345", baseRow);
  const okBody = await assertStatus(okResponse, 200);
  assert.equal(okBody.user.points, 10);
  assert.match(okResponse.headers.get("set-cookie") || "", /mpvc_session=/);

  const wrongDb = createDb({ firstResult: baseRow });
  const wrong = await login("abc99999", baseRow, wrongDb);
  assert.equal(wrong.status, 401);
  const failUpdate = wrongDb.calls.find((call) => /UPDATE users SET failed_count/.test(call.sql));
  assert.ok(failUpdate, "登录失败要累计次数");
  assert.equal(failUpdate.bindings[0], 1);

  const locked = await login("abc12345", {
    ...baseRow,
    failed_count: 8,
    locked_until: new Date(Date.now() + 600000).toISOString()
  });
  assert.equal(locked.status, 429);

  const missing = await login("abc12345", null, createDb({ firstResult: null }));
  assert.equal(missing.status, 401);
  const leaked = await missing.text();
  assert.doesNotMatch(leaked, /邮箱不存在|未注册/, "不能泄露邮箱是否已注册");
}

{
  const anonymous = await currentUser({ request: request("/api/auth/me"), env: { DB: createDbTrap() } });
  const anonymousBody = await assertStatus(anonymous, 200);
  assert.equal(anonymousBody.user, null);

  const sessionRow = {
    session_id: "s_1",
    expires_at: new Date(Date.now() + 86400000).toISOString(),
    user_id: "u_1",
    email: "a@b.com",
    nickname: null,
    points: 7,
    status: "active"
  };
  const logged = await currentUser({
    request: request("/api/auth/me", { headers: { Cookie: `mpvc_session=${"x".repeat(43)}` } }),
    env: { DB: createDb({ firstResult: sessionRow }) }
  });
  const loggedBody = await assertStatus(logged, 200);
  assert.equal(loggedBody.user.points, 7);

  const expired = await currentUser({
    request: request("/api/auth/me", { headers: { Cookie: `mpvc_session=${"y".repeat(43)}` } }),
    env: { DB: createDb({ firstResult: { ...sessionRow, expires_at: "2000-01-01T00:00:00.000Z" } }) }
  });
  const expiredBody = await assertStatus(expired, 200);
  assert.equal(expiredBody.user, null, "过期会话按未登录处理");
}

{
  const ledgerDenied = await pointsLedgerApi({ request: request("/api/points/ledger"), env: { DB: createDbTrap() } });
  assert.equal(ledgerDenied.status, 401);

  const redeemDenied = await redeemCode({
    request: request("/api/redeem", { method: "POST", headers: JSON_HEADERS, body: "{}" }),
    env: { DB: createDbTrap() }
  });
  assert.equal(redeemDenied.status, 401);

  const logout = await logoutUser({
    request: request("/api/auth/logout", { method: "POST", headers: JSON_HEADERS, body: "{}" }),
    env: { DB: createDbTrap() }
  });
  const logoutBody = await assertStatus(logout, 200);
  assert.equal(logoutBody.ok, true);
  assert.match(logout.headers.get("set-cookie") || "", /Max-Age=0/);
}

{
  const sessionRow = {
    session_id: "s_1",
    expires_at: new Date(Date.now() + 86400000).toISOString(),
    user_id: "u_1",
    email: "a@b.com",
    nickname: null,
    points: 0,
    status: "active"
  };
  const cookie = { Cookie: `mpvc_session=${"z".repeat(43)}` };
  const firstResult = (call) => {
    if (/FROM sessions/.test(call.sql)) return sessionRow;
    if (/FROM points_codes/.test(call.sql)) return { id: "pc_1", points: 50, status: "available" };
    if (/FROM users/.test(call.sql)) return { points: 50 };
    return null;
  };
  const redeem = (db, code) => redeemCode({
    request: request("/api/redeem", {
      method: "POST",
      headers: { ...JSON_HEADERS, ...cookie },
      body: JSON.stringify({ code })
    }),
    env: { DB: db }
  });

  const db = createDb({ firstResult });
  const body = await assertStatus(await redeem(db, "mpvc-abcd-efgh-jklm"), 200);
  assert.equal(body.added, 50);
  assert.equal(body.balance, 50);

  const claim = db.calls.find((call) => /UPDATE points_codes/.test(call.sql) && /status = 'available'/.test(call.sql));
  assert.ok(claim, "卡密必须带 status='available' 条件抢占");
  assert.ok(db.calls.some((call) => call.operation === "batch" && call.size === 2), "加积分与写流水应同批执行");

  const used = await redeem(createDb({ firstResult, runChanges: 0 }), "mpvc-abcd-efgh-jklm");
  assert.equal(used.status, 409, "抢占失败要按已使用返回");

  const badFormat = await redeem(createDb({ firstResult }), "123");
  assert.equal(badFormat.status, 400);
}

{
  const noKey = await adminPointsCodes({
    request: request("/api/admin/points-codes", { method: "GET" }),
    env: { ADMIN_API_KEY: ADMIN_KEY, DB: createDbTrap() }
  });
  assert.equal(noKey.status, 401);

  const stats = await adminPointsCodes({
    request: request("/api/admin/points-codes", { method: "GET", headers: { "x-admin-key": ADMIN_KEY } }),
    env: { ADMIN_API_KEY: ADMIN_KEY, DB: createDb({ firstResult: { available: 3, used: 2, total: 5 } }) }
  });
  const statsBody = await assertStatus(stats, 200);
  assert.equal(statsBody.available, 3);
  assert.equal(statsBody.total, 5);

  const badCount = await adminPointsCodes({
    request: request("/api/admin/points-codes", {
      method: "POST",
      headers: { ...JSON_HEADERS, "x-admin-key": ADMIN_KEY },
      body: JSON.stringify({ count: 0, points: 10 })
    }),
    env: { ADMIN_API_KEY: ADMIN_KEY, DB: createDb() }
  });
  assert.equal(badCount.status, 400);

  const db = createDb();
  const created = await adminPointsCodes({
    request: request("/api/admin/points-codes", {
      method: "POST",
      headers: { ...JSON_HEADERS, "x-admin-key": ADMIN_KEY },
      body: JSON.stringify({ count: 2, points: 10, batch: "test" })
    }),
    env: { ADMIN_API_KEY: ADMIN_KEY, DB: db }
  });
  const createdBody = await assertStatus(created, 200);
  assert.equal(createdBody.count, 2);
  assert.equal(createdBody.codes.length, 2);
  for (const code of createdBody.codes) {
    assert.match(code, /^MPVC-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
  }
  const batchCall = db.calls.find((call) => call.operation === "batch");
  assert.ok(batchCall, "生成卡密应一次性批量写入");
  assert.equal(batchCall.size, 2);
}


{
  // 敏感路径守卫与认证接口限流（中间件层）
  const { onRequest: middleware } = await importNamespace("../functions/_middleware.js");
  const next = async () => new Response("next", { status: 200 });
  const run = (path, { method = "POST", ip = "203.0.113.9", db } = {}) =>
    middleware({
      request: request(path, {
        method,
        headers: ip ? { "cf-connecting-ip": ip, "content-type": "application/json" } : { "content-type": "application/json" },
        body: method === "POST" ? "{}" : undefined
      }),
      env: { DB: db || createDb({ firstResult: { count: 1 } }) },
      next
    });

  const blocked = await middleware({
    request: request("/docs/REBRAND-PLAN.md"),
    env: { DB: createDb() },
    next
  });
  assert.equal(blocked.status, 404, "内部目录必须 404");

  const bypass = await middleware({
    request: request("//%2e%2e//docs//x.md"),
    env: { DB: createDb() },
    next
  });
  assert.equal(bypass.status, 404, "编码与重复斜杠不能绕过内部目录 404");

  const belowLimit = await run("/api/auth/register", { db: createDb({ firstResult: { count: 3 } }) });
  assert.equal(belowLimit.status, 200, "未超限应放行到业务处理");

  const overLimit = await run("/api/auth/register", { db: createDb({ firstResult: { count: 6 } }) });
  assert.equal(overLimit.status, 429, "超过注册限流应返回 429");
  assert.ok(Number(overLimit.headers.get("Retry-After")) >= 1, "429 应带 Retry-After");
  assert.match(await overLimit.text(), /请求过于频繁/);

  const noIp = await run("/api/auth/login", { ip: "", db: createDb({ firstResult: { count: 999 } }) });
  assert.equal(noIp.status, 200, "拿不到客户端 IP 时不做限流，避免误伤");

  const dbDown = await run("/api/auth/login", { db: createDb({ error: new Error("D1 down") }) });
  assert.equal(dbDown.status, 200, "数据库异常时限流必须 fail-open");
}

console.log("Functions runtime tests passed.");
