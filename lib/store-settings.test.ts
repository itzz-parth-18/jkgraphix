import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_STORE_SETTINGS, resolveStoreSettings, validateStoreSettings } from "./store-settings";
import { whatsappLink } from "./whatsapp";

test("settings use common defaults and expose only public settings", () => {
  const settings = resolveStoreSettings([
    { key: "STORE_NAME", value: "  My Store  " },
    { key: "WHATSAPP_NUMBER", value: "+91 98765 43210" },
    { key: "PRIVATE_SECRET", value: "secret" },
  ]);
  assert.equal(settings.STORE_NAME, "My Store");
  assert.equal(settings.WHATSAPP_NUMBER, "919876543210");
  assert.equal(settings.LOGO_URL, DEFAULT_STORE_SETTINGS.LOGO_URL);
  assert.equal(settings.COMPLETED_ORDERS_COUNT, "100");
  assert.equal("PRIVATE_SECRET" in settings, false);
});

test("completed orders setting accepts only bounded whole numbers and normalizes leading zeroes", () => {
  assert.equal(validateStoreSettings({ COMPLETED_ORDERS_COUNT: "0250" }).COMPLETED_ORDERS_COUNT, "250");
  assert.equal(validateStoreSettings({ COMPLETED_ORDERS_COUNT: "0" }).COMPLETED_ORDERS_COUNT, "0");
  for (const value of ["", "-1", "1.5", "1e3", "100+", "1000000000"]) {
    assert.throws(() => validateStoreSettings({ COMPLETED_ORDERS_COUNT: value }));
  }
});

test("settings reject unsafe links, malformed emails and unknown keys", () => {
  assert.throws(() => validateStoreSettings({ INSTAGRAM_URL: "https://instagram.com.evil.example/" }));
  assert.throws(() => validateStoreSettings({ INSTAGRAM_URL: "javascript:alert(1)" }));
  assert.throws(() => validateStoreSettings({ LOGO_URL: "https://evil.example/logo.png" }));
  assert.throws(() => validateStoreSettings({ SUPPORT_EMAIL: "hello@example.com?subject=spam" }));
  assert.throws(() => validateStoreSettings({ STORE_NAME: " " }));
  assert.throws(() => validateStoreSettings({ PRIVATE_SECRET: "changed" }));
  assert.deepEqual(validateStoreSettings({ LOGO_URL: "https://abc.ufs.sh/f/logo" }), {
    LOGO_URL: "https://abc.ufs.sh/f/logo",
  });
});

test("WhatsApp links normalize Indian and international numbers, rejecting placeholders", () => {
  assert.equal(whatsappLink("98765 43210"), "https://wa.me/919876543210");
  assert.equal(whatsappLink("+91 (98765) 43210"), "https://wa.me/919876543210");
  assert.equal(whatsappLink("+1 (415) 555-0123"), "https://wa.me/14155550123");
  assert.equal(whatsappLink("Not provided"), null);
  assert.equal(whatsappLink("123"), null);
  assert.equal(whatsappLink("9876543210 ext 4"), null);
});
