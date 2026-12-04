import assert from "node:assert/strict";
import test from "node:test";
import { getCartVariantIssue } from "./cart-variant";

test("cart variant availability follows the selected variant without replacing it", () => {
  const variant = { id: "a4", productId: "product", isActive: true };
  const item = { productId: "product", productSizeVariantId: "a4", productSizeVariant: variant, product: { sizeVariants: [{ id: "a4" }, { id: "a5" }] } };

  assert.equal(getCartVariantIssue(item), null);
  variant.isActive = false;
  assert.equal(getCartVariantIssue(item), "This size is no longer available.");
  assert.equal(item.productSizeVariantId, "a4");
  variant.isActive = true;
  assert.equal(getCartVariantIssue(item), null);
});

test("missing and foreign variants cannot be used for checkout", () => {
  const item = { productId: "product", productSizeVariantId: "a4", productSizeVariant: null, product: { sizeVariants: [{ id: "a4" }] } };
  assert.equal(getCartVariantIssue(item), "This size is no longer available.");
  assert.equal(getCartVariantIssue({ ...item, productSizeVariant: { id: "a4", productId: "other", isActive: true } }), "This size is no longer available.");
  assert.equal(getCartVariantIssue({ ...item, productSizeVariantId: null }), "Please select a size for this product.");
  assert.equal(getCartVariantIssue({ ...item, productSizeVariantId: null, product: { sizeVariants: [] } }), null);
});
