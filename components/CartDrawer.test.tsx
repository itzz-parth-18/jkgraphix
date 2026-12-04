import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import CartDrawer, { type CartItem } from "./CartDrawer";

const item: CartItem = {
  id: "item",
  name: "Test product",
  price: 100,
  quantity: 1,
  image: "",
};

function renderDrawer(items: CartItem[], cartLoadError = "", isRefreshing = false) {
  return renderToStaticMarkup(
    <CartDrawer
      isOpen
      onClose={() => {}}
      items={items}
      onRemoveItem={() => {}}
      onRetryCart={() => {}}
      cartLoadError={cartLoadError}
      isRefreshing={isRefreshing}
    />
  );
}

test("an empty cart displays refresh errors and retry instead of an empty state", () => {
  const html = renderDrawer([], "Unable to refresh your cart. Please try again.");
  assert.match(html, /role="alert"[^>]*>Unable to refresh your cart/);
  assert.match(html, />Retry<\/button>/);
  assert.doesNotMatch(html, /Your cart is waiting for something special/);
  assert.match(renderDrawer([]), /Your cart is waiting for something special/);
  assert.match(renderDrawer([], "", true), /Refreshing cart/);
});

test("a failed refresh with items keeps checkout blocked and offers retry", () => {
  const html = renderDrawer([item], "Unable to refresh your cart. Please try again.");
  assert.match(html, /Test product/);
  assert.match(html, /role="alert"[^>]*>Unable to refresh your cart/);
  assert.match(html, />Retry<\/button>/);
  assert.match(html, /<button[^>]*disabled=""[^>]*>Proceed to Checkout/);
});
