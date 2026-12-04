import assert from "node:assert/strict";
import test from "node:test";
import { initialShippingAddress, isCompleteAddress } from "./shipping-address";
import { createShippingQueue } from "./shipping-queue";

const address = {
  id: "one", isDefault: false, fullName: "Customer", phone: "9876543210",
  email: "customer@example.invalid", addressLine1: "123 Main Street", addressLine2: "",
  city: "Pune", state: "Maharashtra", pinCode: "411001", country: "India",
};

test("initial selection prefers the default, then the first address", () => {
  const defaultAddress = { ...address, id: "two", isDefault: true };
  assert.equal(initialShippingAddress([address, defaultAddress]), defaultAddress);
  assert.equal(initialShippingAddress([address]), address);
  assert.equal(initialShippingAddress([]), null);
});

test("incomplete imported addresses cannot be activated for checkout", () => {
  assert.equal(isCompleteAddress(address), true);
  assert.equal(isCompleteAddress({ ...address, city: " " }), false);
  assert.equal(isCompleteAddress({ ...address, phone: "" }), false);
  assert.equal(isCompleteAddress({ ...address, email: "invalid" }), false);
  assert.equal(isCompleteAddress({ ...address, pinCode: "123" }), false);
});

test("shipping writes are ordered and only the latest selection enables checkout", async () => {
  const queue = createShippingQueue();
  const events: string[] = [];
  let releaseFirst!: () => void;
  const firstInFlight = new Promise<void>((resolve) => { releaseFirst = resolve; });
  let finishLatest!: () => void;
  const latestDone = new Promise<void>((resolve) => { finishLatest = resolve; });
  const unexpectedError = (error: unknown) => { throw error; };

  queue.enqueue(async () => {
    events.push("first started");
    await firstInFlight;
    events.push("first written");
    return "first";
  }, (value) => events.push(`${value} enabled`), unexpectedError);
  await new Promise<void>((resolve) => setImmediate(resolve));
  queue.invalidate();
  queue.enqueue(async () => { events.push("second written"); return "second"; }, (value) => events.push(`${value} enabled`), unexpectedError);
  queue.enqueue(async () => { events.push("last written"); return "last"; }, (value) => { events.push(`${value} enabled`); finishLatest(); }, unexpectedError);
  releaseFirst();
  await latestDone;
  assert.deepEqual(events, ["first started", "first written", "last written", "last enabled"]);
});

test("failed shipping sync reports an error and does not enable checkout", async () => {
  const queue = createShippingQueue();
  const failure = new Error("Cart unavailable");
  let enabled = false;
  const reported = new Promise<unknown>((resolve) => {
    queue.enqueue(async () => { throw failure; }, () => { enabled = true; }, resolve);
  });
  assert.equal(await reported, failure);
  assert.equal(enabled, false);
});
