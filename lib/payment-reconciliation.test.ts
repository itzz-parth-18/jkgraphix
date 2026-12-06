import assert from "node:assert/strict";
import test from "node:test";
import { safeSignatureEqual } from "./payment-reconciliation";

test("accepts a matching SHA-256 hex signature", () => {
  const signature = "a".repeat(64);
  assert.equal(safeSignatureEqual(signature, signature), true);
});

test("rejects a mismatched signature", () => {
  assert.equal(safeSignatureEqual("a".repeat(64), "b".repeat(64)), false);
});

test("rejects malformed and non-hex signatures without throwing", () => {
  assert.equal(safeSignatureEqual("a".repeat(64), "x".repeat(64)), false);
  assert.equal(safeSignatureEqual("a".repeat(64), "a".repeat(63)), false);
  assert.equal(safeSignatureEqual("a".repeat(64), ""), false);
});
