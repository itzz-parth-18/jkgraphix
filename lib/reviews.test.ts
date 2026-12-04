import assert from "node:assert/strict";
import test from "node:test";
import { parseReview, parseReviewQuery } from "./reviews";

test("review validation requires a whole 1-5 rating and accepts optional bounded text", () => {
  assert.deepEqual(parseReview({ rating: 5, text: "  Excellent  " }), { rating: 5, text: "Excellent" });
  assert.deepEqual(parseReview({ rating: 1 }), { rating: 1, text: "" });
  assert.deepEqual(parseReview({ rating: 1, text: "  " }), { rating: 1, text: "" });
  for (const rating of [0, 6, 2.5, "5", null]) assert.equal(parseReview({ rating, text: "Good" }), null);
  assert.equal(parseReview({ rating: 1, text: null }), null);
  assert.equal(parseReview({ rating: 1, text: "a".repeat(2001) }), null);
  assert.equal(parseReview(null), null);
});

test("pagination and each sort are validated and have deterministic tie breakers", () => {
  assert.deepEqual(parseReviewQuery(new URLSearchParams()), { page: 1, orderBy: [{ createdAt: "desc" }, { id: "desc" }] });
  assert.deepEqual(parseReviewQuery(new URLSearchParams("page=2&sort=oldest"))?.orderBy, [{ createdAt: "asc" }, { id: "asc" }]);
  assert.deepEqual(parseReviewQuery(new URLSearchParams("sort=highest"))?.orderBy, [{ rating: "desc" }, { createdAt: "desc" }, { id: "desc" }]);
  assert.deepEqual(parseReviewQuery(new URLSearchParams("sort=lowest"))?.orderBy, [{ rating: "asc" }, { createdAt: "desc" }, { id: "desc" }]);
  for (const query of ["page=0", "page=-1", "page=1.5", "page=10001", "sort=unknown"]) assert.equal(parseReviewQuery(new URLSearchParams(query)), null);
});
