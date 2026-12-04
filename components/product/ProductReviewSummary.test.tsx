import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { ProductReviewSummary } from "./ProductReviews";

test("product summary links to reviews and displays the actual average and count", () => {
  const html = renderToStaticMarkup(<ProductReviewSummary summary={{ average: 4.26, total: 2 }} />);
  assert.match(html, /href="#reviews"/);
  assert.match(html, /4\.3 ★/);
  assert.match(html, /2 reviews/);
  assert.match(renderToStaticMarkup(<ProductReviewSummary summary={{ average: 5, total: 1 }} />), />5 ★</);
  assert.match(renderToStaticMarkup(<ProductReviewSummary summary={{ average: null, total: 0 }} />), /No reviews yet/);
  assert.equal(renderToStaticMarkup(<ProductReviewSummary summary={null} />), "");
});
