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
const { json } = await importNamespace("../functions/shared/api-response.js");

const PAY_URL = "https://pay.ldxp.cn/shop/TYZ9LG9R";
const ADMIN_KEY = "runtime-test-key";

const readJson = async (response) => JSON.parse(await response.text());
const request = (path, options = {}) => new Request(`https://example.test${path}`, options);

const createDb = ({ allResults = [], firstResult = null, error = null } = {}) => {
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
          return { success: true };
        }
      };
      return statement;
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

console.log("Functions runtime tests passed.");
