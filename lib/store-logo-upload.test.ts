import assert from "node:assert/strict";
import test, { after } from "node:test";
import { createRequire } from "node:module";
import { NextRequest } from "next/server";

const loadModule = createRequire(__filename);
const authPath = loadModule.resolve("./auth");
loadModule(authPath);
const originalAuth = loadModule.cache[authPath]!.exports;
after(() => { loadModule.cache[authPath]!.exports = originalAuth; });

let role: string | null = null;
loadModule.cache[authPath]!.exports = {
  auth: async () => role ? { user: { id: "user", role } } : null,
};
const { ourFileRouter } = loadModule("../app/api/uploadthing/core") as typeof import("../app/api/uploadthing/core");
const middleware = ourFileRouter.storeLogoUploader.middleware;
const req = new NextRequest("http://localhost/api/uploadthing");
const file = { name: "logo.png", size: 1024, type: "image/png" };

test("logo upload requires admin access and accepts only one supported image", async () => {
  const options = { req, input: undefined, files: [file] };
  await assert.rejects(async () => middleware(options), /Unauthorized/);
  role = "CUSTOMER";
  await assert.rejects(async () => middleware(options), /Unauthorized/);
  role = "ADMIN";
  await assert.rejects(async () => middleware({ ...options, files: [{ ...file, type: "image/svg+xml" }] }), /JPG, PNG, or WebP/);
  await assert.rejects(async () => middleware({ ...options, files: [file, file] }), /JPG, PNG, or WebP/);
  assert.deepEqual(await middleware(options), { uploadedBy: "user" });
  const config = ourFileRouter.storeLogoUploader.routerConfig;
  assert.equal(Array.isArray(config) ? undefined : config.image?.maxFileSize, "4MB");
});
