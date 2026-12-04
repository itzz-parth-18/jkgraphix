import assert from "node:assert/strict";
import test from "node:test";
import { summarizeBoxContents } from "./product-box-summary";

test("sums the dimensions of A-series posters using their quantities", () => {
  const summary = summarizeBoxContents([
    "2 * A4 Posters",
    "2 * A5 Posters",
    "2 * A6 Posters",
  ]);

  assert.equal(summary.totalPieces, 6);
  assert.equal(summary.posterCount, 6);
  assert.equal(summary.frameCount, 0);
  assert.equal(summary.itemTypeCount, 3);
  assert.equal(summary.sizeCount, 3);
  assert.equal(summary.totalLongSideCm, 131);
  assert.ok(Math.abs((summary.totalShortSideCm ?? 0) - 92.6) < 0.000001);
});

test("sums explicit mixed-unit frame dimensions", () => {
  const summary = summarizeBoxContents(["2 × 8 x 10 in frames"]);

  assert.equal(summary.totalPieces, 2);
  assert.equal(summary.frameCount, 2);
  assert.equal(summary.sizeCount, 1);
  assert.equal(summary.totalLongSideCm, 50.8);
  assert.equal(summary.totalShortSideCm, 40.64);
});

test("uses product details as a size fallback when box entries have no dimensions", () => {
  const summary = summarizeBoxContents(
    ["Resin frame"],
    "8-Inch Resin Photo Frame"
  );

  assert.equal(summary.totalPieces, 1);
  assert.equal(summary.itemTypeCount, 1);
  assert.equal(summary.totalLongSideCm, 20.32);
  assert.equal(summary.totalShortSideCm, 20.32);
});

test("adds unique paper sizes from the product details when no box list exists", () => {
  const summary = summarizeBoxContents(
    [],
    "A4, A5 and A6 posters. Available sizes include A4, A5, and A6."
  );

  assert.equal(summary.totalPieces, 3);
  assert.equal(summary.posterCount, 3);
  assert.equal(summary.sizeCount, 3);
  assert.equal(summary.totalLongSideCm, 65.5);
  assert.ok(Math.abs((summary.totalShortSideCm ?? 0) - 46.3) < 0.000001);
});

test("does not invent dimensions when no size is provided", () => {
  const summary = summarizeBoxContents(["Gift box"]);

  assert.equal(summary.totalLongSideCm, null);
  assert.equal(summary.totalShortSideCm, null);
});
