import assert from "node:assert/strict";
import test, { after } from "node:test";
import { createRequire } from "node:module";
import { NextRequest } from "next/server";

const loadModule = createRequire(__filename);
const authPath = loadModule.resolve("./auth");
const prismaPath = loadModule.resolve("./prisma");
const cachePath = loadModule.resolve("next/cache");
loadModule(authPath);
loadModule(prismaPath);
loadModule(cachePath);
const originalAuth = loadModule.cache[authPath]!.exports;
const originalPrisma = loadModule.cache[prismaPath]!.exports;
const originalCache = loadModule.cache[cachePath]!.exports;
after(() => {
  loadModule.cache[authPath]!.exports = originalAuth;
  loadModule.cache[prismaPath]!.exports = originalPrisma;
  loadModule.cache[cachePath]!.exports = originalCache;
});

let admin = false;
let writes: Array<{ key: string; value: string }> = [];
let revalidated = false;
loadModule.cache[authPath]!.exports = { auth: async () => admin ? { user: { id: "admin", role: "ADMIN" } } : null };
loadModule.cache[prismaPath]!.exports = {
  prisma: {
    setting: {
      findMany: async () => [],
      upsert: ({ create }: { create: { key: string; value: string } }) => create,
    },
    $transaction: async (operations: Array<{ key: string; value: string }>) => { writes = operations; },
  },
};
loadModule.cache[cachePath]!.exports = {
  ...originalCache,
  revalidatePath: (path: string, type: string) => { revalidated = path === "/" && type === "layout"; },
};
const route = loadModule("../app/api/admin/settings/route") as typeof import("../app/api/admin/settings/route");

function request(settings: unknown) {
  return new NextRequest("http://localhost/api/admin/settings", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ settings }),
  });
}

test("settings API requires an admin and rejects invalid or unrecognized values before writing", async () => {
  assert.equal((await route.POST(request({ STORE_NAME: "New Store" }))).status, 401);
  assert.equal((await route.GET()).status, 401);
  admin = true;
  assert.equal((await route.POST(request({ STORE_NAME: "New Store", LOGO_URL: "https://evil.example/a" }))).status, 400);
  assert.equal((await route.POST(request({ OTHER_KEY: "value" }))).status, 400);
  assert.equal((await route.POST(request({ COMPLETED_ORDERS_COUNT: "-1" }))).status, 400);
  assert.deepEqual(writes, []);
});

test("settings API writes validated values in one transaction and revalidates the layout", async () => {
  admin = true;
  const response = await route.POST(request({ STORE_NAME: " New Store ", WHATSAPP_NUMBER: "9876543210", COMPLETED_ORDERS_COUNT: "250" }));
  assert.equal(response.status, 200);
  assert.deepEqual(writes, [
    { key: "STORE_NAME", value: "New Store" },
    { key: "WHATSAPP_NUMBER", value: "919876543210" },
    { key: "COMPLETED_ORDERS_COUNT", value: "250" },
  ]);
  assert.equal(revalidated, true);
});
