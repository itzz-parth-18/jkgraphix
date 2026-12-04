import assert from "node:assert/strict";
import test, { after } from "node:test";
import { createRequire } from "node:module";
import { Prisma } from "@prisma/client";

const loadModule = createRequire(__filename);
const customerPath = loadModule.resolve("./customer-auth");
const authPath = loadModule.resolve("./auth");
const prismaPath = loadModule.resolve("./prisma");
loadModule(customerPath);
loadModule(authPath);
loadModule(prismaPath);
const originalCustomer = loadModule.cache[customerPath]!.exports;
const originalAuth = loadModule.cache[authPath]!.exports;
const originalPrisma = loadModule.cache[prismaPath]!.exports;

let customerId: string | null = null;
let admin = false;
let created: unknown;
let updated: unknown;
let deleted: unknown;
let aggregateQuery: unknown;
let listQuery: unknown;
let transactionOptions: unknown;
let duplicate = false;
let count = 1;
const db = {
  product: { findUnique: async () => ({ id: "product" }) },
  review: {
    create: async (args: unknown) => {
      created = args;
      if (duplicate) throw new Prisma.PrismaClientKnownRequestError("duplicate", { code: "P2002", clientVersion: "test" });
      return {};
    },
    findUnique: async (): Promise<{ deletedAt: Date | null } | null> => ({ deletedAt: null }),
    updateMany: async (args: unknown) => { updated = args; return { count }; },
    deleteMany: async (args: unknown) => { deleted = args; return { count }; },
    aggregate: (args: unknown): Promise<{ _avg: { rating: number | null }; _count: { _all: number } }> => { aggregateQuery = args; return Promise.resolve({ _avg: { rating: 4 }, _count: { _all: 1 } }); },
    findMany: (args: unknown) => { listQuery = args; return Promise.resolve([{ id: "review", rating: 4, text: "Great", createdAt: new Date("2026-01-01"), user: { name: "Test Customer" } }]); },
  },
  $transaction: async (queries: Promise<unknown>[], options: unknown) => { transactionOptions = options; return Promise.all(queries); },
};
loadModule.cache[customerPath]!.exports = { getCustomerId: async () => customerId };
loadModule.cache[authPath]!.exports = { auth: async () => admin ? { user: { id: "admin", role: "ADMIN" } } : null };
loadModule.cache[prismaPath]!.exports = { prisma: db };
after(() => {
  loadModule.cache[customerPath]!.exports = originalCustomer;
  loadModule.cache[authPath]!.exports = originalAuth;
  loadModule.cache[prismaPath]!.exports = originalPrisma;
});

const customer = loadModule("../app/api/customer/reviews/route") as typeof import("../app/api/customer/reviews/route");
const own = loadModule("../app/api/customer/reviews/[id]/route") as typeof import("../app/api/customer/reviews/[id]/route");
const publicReviews = loadModule("../app/api/shop/products/[productId]/reviews/route") as typeof import("../app/api/shop/products/[productId]/reviews/route");
const moderation = loadModule("../app/api/admin/reviews/[id]/route") as typeof import("../app/api/admin/reviews/[id]/route");
const adminReviews = loadModule("../app/api/admin/reviews/route") as typeof import("../app/api/admin/reviews/route");
const context = { params: Promise.resolve({ id: "review" }) };
function request(body: unknown) {
  return new Request("http://localhost/api/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
}

test("creating reviews requires a customer and validates input, but not a purchase", async () => {
  customerId = null;
  assert.equal((await customer.POST(request({ productId: "product", rating: 5, text: "Good" }))).status, 401);
  customerId = "customer";
  assert.equal((await customer.POST(new Request("http://localhost/api/reviews", { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ productId: "product", rating: 5, text: "Good" }) }))).status, 415);
  assert.equal((await customer.POST(request({ productId: "product", rating: 7, text: "Good" }))).status, 400);
  assert.equal((await customer.POST(request({ productId: "product", rating: 5, text: " Good " }))).status, 201);
  assert.deepEqual(created, { data: { userId: "customer", productId: "product", rating: 5, text: "Good" } });
  assert.equal((await customer.POST(request({ productId: "product", rating: 4 }))).status, 201);
  assert.deepEqual(created, { data: { userId: "customer", productId: "product", rating: 4, text: "" } });
  duplicate = true;
  assert.equal((await customer.POST(request({ productId: "product", rating: 5, text: "Good" }))).status, 409);
  duplicate = false;
});

test("customer edits and deletes are scoped to the owner and cannot change hidden state", async () => {
  customerId = null;
  assert.equal((await own.PATCH(request({ rating: 2, text: "Changed" }), context)).status, 401);
  assert.equal((await own.DELETE(request({}), context)).status, 401);
  customerId = "customer";
  count = 0;
  assert.equal((await own.PATCH(request({ rating: 2, text: "Changed", hiddenAt: null }), context)).status, 404);
  assert.deepEqual(updated, { where: { id: "review", userId: "customer", deletedAt: null }, data: { rating: 2, text: "Changed" } });
  assert.equal((await own.DELETE(request({}), context)).status, 404);
  assert.deepEqual(deleted, { where: { id: "review", userId: "customer", deletedAt: null } });
  count = 1;
  assert.equal((await own.PATCH(request({ rating: 2, text: "Changed" }), context)).status, 200);
  assert.equal((await own.PATCH(request({ rating: 4, text: "" }), context)).status, 200);
  assert.deepEqual([updated], [{ where: { id: "review", userId: "customer", deletedAt: null }, data: { rating: 4, text: "" } }]);
  assert.equal((await own.PATCH(request({ rating: 3 }), context)).status, 200);
  assert.deepEqual([updated], [{ where: { id: "review", userId: "customer", deletedAt: null }, data: { rating: 3 } }]);
  assert.equal((await own.DELETE(request({}), context)).status, 200);
});

test("customer review listing is scoped to the signed-in customer", async () => {
  customerId = null;
  assert.equal((await customer.GET()).status, 401);
  customerId = "customer";
  assert.equal((await customer.GET()).status, 200);
  assert.deepEqual(listQuery, {
    where: { userId: "customer", deletedAt: null },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: { id: true, productId: true, rating: true, text: true, hiddenAt: true, createdAt: true, product: { select: { name: true, slug: true } } },
  });
});

test("public summary and page exclude hidden reviews and do not expose customer details", async () => {
  const response = await publicReviews.GET(new Request("http://localhost/api/reviews?page=2&sort=highest"), { params: Promise.resolve({ productId: "product" }) });
  assert.equal(response.status, 200);
  assert.deepEqual(transactionOptions, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
  assert.deepEqual(aggregateQuery, { where: { productId: "product", hiddenAt: null, deletedAt: null }, _avg: { rating: true }, _count: { _all: true } });
  assert.deepEqual(listQuery, {
    where: { productId: "product", hiddenAt: null, deletedAt: null }, orderBy: [{ rating: "desc" }, { createdAt: "desc" }, { id: "desc" }], skip: 10, take: 10,
    select: { id: true, rating: true, text: true, createdAt: true, user: { select: { name: true } } },
  });
  const body = await response.json();
  assert.equal(body.average, 4);
  assert.equal(body.total, 1);
  assert.equal(body.reviews[0].author, "Test");
  assert.equal(body.reviews[0].user, undefined);
  assert.equal((await publicReviews.GET(new Request("http://localhost/api/reviews?sort=bad"), { params: Promise.resolve({ productId: "product" }) })).status, 400);
});

test("only admins may hide, unhide or delete reviews", async () => {
  admin = false;
  assert.equal((await moderation.PATCH(request({ hidden: true }), context)).status, 403);
  assert.equal((await moderation.DELETE(request({}), context)).status, 403);
  admin = true;
  assert.equal((await moderation.PATCH(request({ hidden: "yes" }), context)).status, 400);
  assert.equal((await moderation.PATCH(request({ hidden: true }), context)).status, 200);
  assert.ok((updated as { data: { hiddenAt: unknown } }).data.hiddenAt instanceof Date);
  assert.equal((await moderation.PATCH(request({ hidden: false }), context)).status, 200);
  assert.deepEqual([updated], [{ where: { id: "review", deletedAt: null }, data: { hiddenAt: null } }]);
  assert.equal((await moderation.DELETE(request({}), context)).status, 200);
  const deletion = updated as { data: { deletedAt: Date } };
  assert.ok(deletion.data.deletedAt instanceof Date);
  assert.deepEqual(deletion, { where: { id: "review", deletedAt: null }, data: { deletedAt: deletion.data.deletedAt, hiddenAt: null, rating: null, text: null } });
});

test("admin deletion clears content, excludes the marker, and prevents resubmission or modification", async (t) => {
  const record: {
    id: string; userId: string; productId: string; rating: number | null; text: string | null;
    hiddenAt: Date | null; deletedAt: Date | null;
  } = { id: "review", userId: "customer", productId: "product", rating: 5, text: "Original text", hiddenAt: null, deletedAt: null };
  let present = true;
  type Where = { id?: string; userId?: string; productId?: string; hiddenAt?: Date | null; deletedAt?: Date | null };
  function matches(where: Where) {
    return present &&
      (where.id === undefined || where.id === record.id) &&
      (where.userId === undefined || where.userId === record.userId) &&
      (where.productId === undefined || where.productId === record.productId) &&
      (!("hiddenAt" in where) || where.hiddenAt === record.hiddenAt) &&
      (!("deletedAt" in where) || where.deletedAt === record.deletedAt);
  }
  t.mock.method(db.review, "updateMany", async (args: unknown) => {
    const { where, data } = args as { where: Where; data: Partial<typeof record> };
    if (!matches(where)) return { count: 0 };
    Object.assign(record, data);
    return { count: 1 };
  });
  t.mock.method(db.review, "deleteMany", async (args: unknown) => {
    const { where } = args as { where: Where };
    if (!matches(where)) return { count: 0 };
    present = false;
    return { count: 1 };
  });
  t.mock.method(db.review, "create", async () => {
    if (present) throw new Prisma.PrismaClientKnownRequestError("duplicate", { code: "P2002", clientVersion: "test" });
    return {};
  });
  t.mock.method(db.review, "findUnique", async () => present ? { deletedAt: record.deletedAt } : null);
  t.mock.method(db.review, "aggregate", async (args: unknown) => {
    const { where } = args as { where: Where };
    const matched = matches(where);
    return { _avg: { rating: matched ? record.rating : null }, _count: { _all: matched ? 1 : 0 } };
  });
  t.mock.method(db.review, "findMany", (args: unknown) => {
    const { where = {} } = args as { where?: Where };
    return Promise.resolve(matches(where) ? [{
      id: record.id, rating: record.rating ?? 0, text: record.text ?? "", createdAt: new Date("2026-01-01"),
      user: { name: "Test Customer" },
    }] : []);
  });

  customerId = "customer";
  admin = true;
  const publicContext = { params: Promise.resolve({ productId: "product" }) };
  const publicRequest = () => new Request("http://localhost/api/reviews");
  const before = await (await publicReviews.GET(publicRequest(), publicContext)).json();
  assert.equal(before.total, 1);
  assert.equal(before.average, 5);
  assert.equal((await moderation.DELETE(request({}), context)).status, 200);
  assert.ok(record.deletedAt instanceof Date);
  assert.equal(record.text, null);
  assert.equal(record.rating, null);
  const after = await (await publicReviews.GET(publicRequest(), publicContext)).json();
  assert.deepEqual({ total: after.total, average: after.average, reviews: after.reviews }, { total: 0, average: null, reviews: [] });
  assert.deepEqual((await (await customer.GET()).json()).reviews, []);
  assert.deepEqual((await (await adminReviews.GET()).json()).reviews, []);
  assert.equal((await own.PATCH(request({ rating: 4, text: "Restored" }), context)).status, 404);
  assert.equal((await own.DELETE(request({}), context)).status, 404);
  assert.equal((await moderation.PATCH(request({ hidden: false }), context)).status, 404);
  assert.equal((await moderation.DELETE(request({}), context)).status, 404);
  const resubmit = await customer.POST(request({ productId: "product", rating: 4, text: "Again" }));
  assert.equal(resubmit.status, 409);
  assert.match((await resubmit.json()).error, /removed by an administrator/);
  assert.equal(present, true);
  assert.equal(record.text, null);
  assert.equal(record.rating, null);
});
