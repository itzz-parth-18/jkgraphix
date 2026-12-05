import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Prisma, type Order, type OrderStatus } from "@prisma/client";
import OrderCard from "../customer/OrderCard";
import OrderTimeline from "./OrderTimeline";
import { orderStatusBadgeColor, orderStatusLabel } from "./order-status";

test("customer status badges retain pending colors and distinguish active and cancelled orders", () => {
  assert.equal(orderStatusBadgeColor("PENDING"), "bg-[#F5E9E2] text-[#704B3E]");
  for (const status of ["CONFIRMED", "DESIGNING", "PRINTING", "SHIPPED", "DELIVERED", "COMPLETED"] satisfies OrderStatus[]) {
    assert.equal(orderStatusBadgeColor(status), "bg-green-50 text-green-700");
  }
  assert.equal(orderStatusBadgeColor("CANCELLED"), "bg-red-50 text-red-700");
});

test("printing is shown as in production in customer status and timeline", () => {
  assert.equal(orderStatusLabel("PRINTING"), "IN PRODUCTION");
  assert.equal(orderStatusLabel("CONFIRMED"), "CONFIRMED");
  const html = renderToStaticMarkup(<OrderTimeline status="PRINTING" />);
  assert.match(html, />IN PRODUCTION<\/span>/);
  assert.doesNotMatch(html, />PRINTING<\/span>/);
});

test("order cards display the status badge and preserve the deleted indicator", () => {
  const order: Order & { items: [] } = {
    id: "order", orderNumber: "123", status: "PENDING", customerName: "Customer",
    customerEmail: "customer@example.com", userId: null, customerPhone: null,
    shippingAddress: "", subtotal: new Prisma.Decimal(100), shippingCost: new Prisma.Decimal(0),
    totalAmount: new Prisma.Decimal(100), createdAt: new Date("2026-01-01"), updatedAt: new Date("2026-01-01"),
    addressLine1: null, addressLine2: null, city: null, country: null, paymentStatus: "PENDING",
    pinCode: null, razorpayOrderId: null, razorpayPaymentId: null, razorpaySignature: null,
    state: null, adminDeletedAt: null, adminDeletedById: null, customerDeletedAt: null, items: [],
  };
  for (const [status, color, label] of [
    ["PENDING", "bg-[#F5E9E2]", "PENDING"],
    ["PRINTING", "bg-green-50", "IN PRODUCTION"],
    ["CANCELLED", "bg-red-50", "CANCELLED"],
  ] as const) {
    const html = renderToStaticMarkup(<OrderCard order={{ ...order, status }} />);
    assert.ok(html.includes(`${color} `));
    assert.ok(html.includes(`>${label}</span>`));
  }
  const deleted = renderToStaticMarkup(<OrderCard order={{ ...order, status: "CANCELLED", adminDeletedAt: new Date() }} />);
  assert.match(deleted, />Deleted by Admin<\/span>/);
  assert.ok(deleted.includes("bg-[#F5E9E2]"));
});
