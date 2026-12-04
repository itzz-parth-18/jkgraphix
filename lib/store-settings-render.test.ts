import assert from "node:assert/strict";
import test, { after } from "node:test";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { DEFAULT_STORE_SETTINGS } from "./store-settings";

const loadModule = createRequire(__filename);
const settingsPath = loadModule.resolve("./store-settings-server");
loadModule(settingsPath);
const original = loadModule.cache[settingsPath]!.exports;
after(() => { loadModule.cache[settingsPath]!.exports = original; });
let storeName = "Example Store";
loadModule.cache[settingsPath]!.exports = {
  getStoreSettings: async () => ({
    ...DEFAULT_STORE_SETTINGS,
    STORE_NAME: storeName,
    LOGO_URL: "/example-logo.png",
    SUPPORT_EMAIL: "help@example.com",
    WHATSAPP_NUMBER: "919876543210",
    INSTAGRAM_URL: "https://instagram.com/example",
  }),
};

const Footer = loadModule("../components/Footer").default as typeof import("../components/Footer").default;
const WhatsAppFloat = loadModule("../components/layout/WhatsAppFloat").default as typeof import("../components/layout/WhatsAppFloat").default;
const aboutPage = loadModule("../app/about/page") as typeof import("../app/about/page");

test("public footer and WhatsApp use the same configured identity and contacts", async () => {
  const footer = renderToStaticMarkup(await Footer());
  const whatsapp = renderToStaticMarkup(await WhatsAppFloat());
  assert.match(footer, /Example Store/);
  assert.match(footer, /example-logo\.png/);
  assert.match(footer, /mailto:help@example\.com/);
  assert.match(footer, /https:\/\/instagram\.com\/example/);
  assert.match(footer, /https:\/\/wa\.me\/919876543210/);
  assert.match(whatsapp, /https:\/\/wa\.me\/919876543210/);
  assert.match(whatsapp, /Hi%20Example%20Store/);

  storeName = "Updated Store";
  assert.match(renderToStaticMarkup(await Footer()), /Updated Store/);
  assert.match(renderToStaticMarkup(await WhatsAppFloat()), /Hi%20Updated%20Store/);
  assert.match(renderToStaticMarkup(await aboutPage.default()), /Updated Store/);
  const metadata = await aboutPage.generateMetadata();
  assert.match(metadata.description ?? "", /Updated Store/);
});
