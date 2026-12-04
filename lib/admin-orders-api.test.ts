import assert from "node:assert/strict";
import test, { after } from "node:test";
import { createRequire } from "node:module";

const loadModule = createRequire(__filename);
const authPath = loadModule.resolve("./auth");
const prismaPath = loadModule.resolve("./prisma");
loadModule(authPath);
loadModule(prismaPath);
const originalAuth = loadModule.cache[authPath]!.exports;
const originalPrisma = loadModule.cache[prismaPath]!.exports;
after(() => {
  loadModule.cache[authPath]!.exports = originalAuth;
  loadModule.cache[prismaPath]!.exports = originalPrisma;
});

let admin = false;
let query: unknown;
const common = {
  customerName: "Example", customerPhone: "1234567890", customerEmail: "test@example.invalid",
  shippingAddress: "Address", status: "PENDING", paymentStatus: "PAID", totalAmount: 100,
};
const product = { name: "Gift", customizationMode: "QUICK", category: { name: "Gifts" } };
const records = [
  { ...common, id: "quick", orderNumber: "JKG-1", createdAt: new Date("2026-12-01T10:00:00Z"), items: [{ productName: "Gift", customizations: {}, product }] },
  { ...common, id: "consult", orderNumber: "JKG-2", createdAt: new Date("2026-12-02T10:00:00Z"), items: [{ productName: "Design", customizations: { whatsappNumber: "9876543210" }, product: { ...product, customizationMode: "FULL" } }] },
];
loadModule.cache[authPath]!.exports = { auth: async () => admin ? { user: { id: "admin", role: "ADMIN" } } : null };
loadModule.cache[prismaPath]!.exports = { prisma: { order: { findMany: async (args: unknown) => { query = args; return records; } } } };
const route = loadModule("../app/api/admin/orders/route") as typeof import("../app/api/admin/orders/route");

test("admin orders API returns real order and consultation records with sortable timestamps", async () => {
  assert.equal((await route.GET()).status, 403);
  admin = true;
  const response = await route.GET();
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.orders[0].id, "quick");
  assert.equal(data.orders[0].createdAt, "2026-12-01T10:00:00.000Z");
  assert.equal(data.consultations[0].id, "consult");
  assert.equal(data.consultations[0].createdAt, "2026-12-02T10:00:00.000Z");
  assert.equal(data.consultations[0].consultationContacts[0].whatsappNumber, "9876543210");
  assert.deepEqual((query as { where: unknown }).where, { adminDeletedAt: null });
});
