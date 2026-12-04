import assert from "node:assert/strict";
import test, { after } from "node:test";
import { createRequire } from "node:module";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StoreSettingsProvider } from "@/components/providers/StoreSettingsProvider";
import { DEFAULT_STORE_SETTINGS } from "./store-settings";

const loadModule = createRequire(__filename);
const prismaPath = loadModule.resolve("./prisma");
loadModule(prismaPath);
const originalPrisma = loadModule.cache[prismaPath]!.exports;
after(() => { loadModule.cache[prismaPath]!.exports = originalPrisma; });

type ReviewFixture = {
  id: string;
  rating: number | null;
  text: string | null;
  hiddenAt: Date | null;
  deletedAt: Date | null;
  user: { name: string | null };
  product: { name: string; slug: string };
};
const makeReview = (id: string, rating: number, overrides: Partial<ReviewFixture> = {}): ReviewFixture => ({
  id, rating, text: `Review ${id}`, hiddenAt: null, deletedAt: null,
  user: { name: "Asha Sharma" }, product: { name: "Gift", slug: "gift" }, ...overrides,
});
let fixtures: ReviewFixture[] = [];
let reviewQuery: unknown;
let aggregateQuery: unknown;
let portfolioQuery: unknown;
let transactionOptions: unknown;
let fail = false;
loadModule.cache[prismaPath]!.exports = {
  prisma: {
    portfolioItem: {
      findMany: async (query: unknown) => {
        portfolioQuery = query;
        if (fail) throw new Error("Database unavailable");
        return [{ id: "public", title: "Public project", imageUrl: "/portfolio.jpg" }];
      },
    },
    review: {
      aggregate: async (query: unknown) => {
        aggregateQuery = query;
        const ratings = fixtures.filter((r) => !r.hiddenAt && !r.deletedAt && r.rating !== null).map((r) => r.rating!);
        return { _avg: { rating: ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null }, _count: { rating: ratings.length } };
      },
      findMany: async (query: unknown) => {
        reviewQuery = query;
        return fixtures.filter((r) => !r.hiddenAt && !r.deletedAt && r.rating !== null && r.rating > 4 && r.rating <= 5);
      },
    },
    $transaction: async (operations: Promise<unknown>[], options: unknown) => {
      transactionOptions = options;
      return Promise.all(operations);
    },
  },
};
const { getHomepageContent } = loadModule("./homepage-content") as typeof import("./homepage-content");
const Testimonials = loadModule("../components/homepage/Testimonials").default as typeof import("../components/homepage/Testimonials").default;
const HeroClient = loadModule("../components/homepage/HeroClient").default as typeof import("../components/homepage/HeroClient").default;

test("homepage shows genuine reviews above 4 stars, but averages all visible ratings", async () => {
  fixtures = [
    makeReview("five", 5),
    makeReview("five-stars-only", 5, { text: "", user: { name: null } }),
    makeReview("four", 4),
    makeReview("one", 1),
    makeReview("hidden", 5, { hiddenAt: new Date() }),
    makeReview("deleted", 5, { deletedAt: new Date() }),
  ];
  const content = await getHomepageContent();
  assert.deepEqual((portfolioQuery as { where: unknown }).where, { published: true });
  assert.deepEqual((aggregateQuery as { where: unknown }).where, { hiddenAt: null, deletedAt: null });
  assert.deepEqual((reviewQuery as { where: unknown }).where, { hiddenAt: null, deletedAt: null, rating: { gt: 4, lte: 5 } });
  assert.deepEqual(transactionOptions, { isolationLevel: "RepeatableRead" });
  assert.equal(content.rating.average, 15 / 4);
  assert.equal(content.rating.total, 4);
  assert.deepEqual(content.reviews.map((r) => r.id), ["five", "five-stars-only"]);
  assert.equal(content.reviews[0].author, "Asha");
  assert.equal(content.reviews[1].author, "Customer");
  assert.deepEqual(content.photos, [{ id: "public", src: "/portfolio.jpg", alt: "Public project" }]);

  const testimonials = renderToStaticMarkup(createElement(Testimonials, { reviews: content.reviews }));
  assert.match(testimonials, /Review five/);
  assert.doesNotMatch(testimonials, /Review four|Review one|Review hidden|Review deleted|Recent 4 and 5 star|Rahul Sharma/);
  assert.match(testimonials, /Customer/);
  const heroProps = {
    settings: { ...DEFAULT_STORE_SETTINGS, COMPLETED_ORDERS_COUNT: "250" },
    children: createElement(HeroClient, { photos: content.photos, rating: content.rating }),
  };
  const hero = renderToStaticMarkup(createElement(StoreSettingsProvider, heroProps));
  assert.match(hero, /portfolio\.jpg/);
  assert.match(hero, /250\+ orders successfully completed/);
  assert.match(hero, />3\.8</);
  assert.doesNotMatch(hero, /images\.unsplash\.com/);
});

test("homepage shows all available high ratings without padding, and handles empty content", async () => {
  fixtures = Array.from({ length: 7 }, (_, index) => makeReview(String(index), 5));
  const many = await getHomepageContent();
  assert.equal(many.reviews.length, 7);
  const carousel = renderToStaticMarkup(createElement(Testimonials, { reviews: many.reviews }));
  assert.equal((carousel.match(/<article/g) || []).length, 7);
  assert.match(carousel, /Scroll customer reviews forward/);
  fixtures = [];
  const content = await getHomepageContent();
  assert.deepEqual(content.rating, { average: null, total: 0 });
  assert.match(renderToStaticMarkup(createElement(Testimonials, { reviews: [] })), /No reviews yet\./);
  const heroProps = {
    settings: DEFAULT_STORE_SETTINGS,
    children: createElement(HeroClient, { photos: [], rating: content.rating }),
  };
  const hero = renderToStaticMarkup(createElement(StoreSettingsProvider, heroProps));
  assert.doesNotMatch(hero, /jk-photo-track/);
  assert.match(hero, /No ratings yet/);
});

test("homepage content surfaces database failures instead of inventing content", async () => {
  fail = true;
  await assert.rejects(getHomepageContent(), /Database unavailable/);
  fail = false;
});
