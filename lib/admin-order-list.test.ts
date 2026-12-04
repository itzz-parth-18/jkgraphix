import assert from "node:assert/strict";
import test from "node:test";
import { getAdminOrderList } from "./admin-order-list";

const order = {
  id: "order", orderNumber: "JKG-01", customerName: "A Customer", phone: "1234567890",
  productName: "Gift", orderStatus: "PENDING", paymentStatus: "PAID",
  createdAt: "2026-12-01T10:00:00.000Z",
};
const consultation = {
  id: "consultation", orderNumber: "JKG-02", customerName: "B Customer", phone: "9876543210",
  productName: "Custom Design", orderStatus: "DESIGNING", paymentStatus: "PENDING",
  createdAt: "2026-12-02T10:00:00.000Z",
};

test("combines orders and consultations in creation-time order", () => {
  const result = getAdminOrderList([order], [consultation], "", "ALL", "ALL");
  assert.deepEqual(result.map(({ kind, record }) => [kind, record.id]), [
    ["consultation", "consultation"], ["order", "order"],
  ]);
});

test("search, status, and payment filters apply to both kinds", () => {
  assert.equal(getAdminOrderList([order], [consultation], "CUSTOM", "ALL", "ALL").length, 2);
  assert.deepEqual(getAdminOrderList([order], [consultation], "9876", "DESIGNING", "PENDING").map(({ record }) => record.id), ["consultation"]);
  assert.deepEqual(getAdminOrderList([order], [consultation], "JKG-01", "ALL", "PAID").map(({ record }) => record.id), ["order"]);
  assert.equal(getAdminOrderList([order], [consultation], "CUSTOM", "PENDING", "PENDING").length, 0);
});
