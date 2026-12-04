import assert from "node:assert/strict";
import test, { after } from "node:test";
import { createRequire } from "node:module";

const loadModule = createRequire(__filename);
const paths = ["./auth", "./cart", "./prisma", "./razorpay", "./cart-variant-lock"].map((name) => loadModule.resolve(name));
for (const path of paths) loadModule(path);
const originals = paths.map((path) => loadModule.cache[path]!.exports);
after(() => paths.forEach((path, index) => { loadModule.cache[path]!.exports = originals[index]; }));

const address = {
  fullName: "Customer", phone: "9876543210", email: "customer@example.invalid",
  addressLine1: "123 Main Street", addressLine2: "", city: "Pune",
  state: "Maharashtra", pinCode: "411001", country: "India",
};
const cart = {
  id: "cart", ...address,
  items: [{
    id: "item", productId: "product", productSizeVariantId: null, productSizeVariant: null,
    quantity: 1, customizations: null,
    product: { id: "product", name: "Product", imageUrl: null, basePrice: 799, customizationMode: "NONE", customFields: [], sizeVariants: [] },
  }],
};
let saved: typeof address | null = null;
let lookup: unknown;
let created: { data: { customerName: string; shippingAddress: string; pinCode: string } } | undefined;
let paymentCalls = 0;
const tx = {
  savedAddress: { findUnique: async (args: unknown) => { lookup = args; return saved; } },
  order: { create: async (args: typeof created) => { created = args; return { id: "order" }; } },
};
const db = {
  $transaction: async (callback: (transaction: typeof tx) => Promise<unknown>) => callback(tx),
  order: { update: async () => ({}) },
};
loadModule.cache[paths[0]]!.exports = { auth: async () => ({ user: { id: "customer", email: address.email } }) };
loadModule.cache[paths[1]]!.exports = { getPaymentCart: async () => cart };
loadModule.cache[paths[2]]!.exports = { prisma: db };
loadModule.cache[paths[3]]!.exports = { razorpay: { orders: { create: async () => { paymentCalls++; return { id: "rp", amount: 79900, currency: "INR" }; } } } };
loadModule.cache[paths[4]]!.exports = { lockCart: async () => {}, lockCartItems: async () => {}, lockCartVariantProducts: async () => {} };

const payment = loadModule("../app/api/payment/create-order/route") as typeof import("../app/api/payment/create-order/route");

test("payment rejects an unsaved or mismatched address without creating an order", async () => {
  saved = null;
  assert.equal((await payment.POST()).status, 409);
  assert.equal(created, undefined);
  assert.equal(paymentCalls, 0);
  assert.equal((lookup as { where: { userId_addressKey: { userId: string } } }).where.userId_addressKey.userId, "customer");
  saved = { ...address, phone: "1234567890" };
  assert.equal((await payment.POST()).status, 409);
  assert.equal(created, undefined);
  assert.equal(paymentCalls, 0);
});

test("payment accepts the customer's saved address and snapshots the cart details", async () => {
  saved = address;
  assert.equal((await payment.POST()).status, 200);
  assert.equal(created?.data.customerName, address.fullName);
  assert.equal(created?.data.pinCode, address.pinCode);
  assert.equal(created?.data.shippingAddress, "123 Main Street, Pune, Maharashtra, 411001, India");
  assert.equal(paymentCalls, 1);
});
