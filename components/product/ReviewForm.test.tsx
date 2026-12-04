import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import ReviewForm from "./ReviewForm";

test("rating uses accessible star choices and shows the initial selection", () => {
  const html = renderToStaticMarkup(<ReviewForm initialRating={3} busy={false} onSubmit={() => {}} />);
  assert.equal((html.match(/type="radio"/g) ?? []).length, 5);
  assert.match(html, /aria-label="1 star"/);
  assert.match(html, /aria-label="5 stars"/);
  assert.match(html, /aria-label="3 stars"[^>]*checked=""/);
  assert.equal((html.match(/fill-\[#C89A84\]/g) ?? []).length, 3);
});

test("a rating can be saved without review text, but a rating is required", () => {
  const selected = renderToStaticMarkup(<ReviewForm initialRating={3} busy={false} onSubmit={() => {}} />);
  const unselected = renderToStaticMarkup(<ReviewForm busy={false} onSubmit={() => {}} />);
  assert.match(selected, /Your review \(optional\)/);
  assert.doesNotMatch(selected, /<textarea[^>]*required/);
  assert.doesNotMatch(selected, /<button[^>]*\sdisabled=""[^>]*>Save review/);
  assert.match(unselected, /<button[^>]*\sdisabled=""[^>]*>Save review/);
});
