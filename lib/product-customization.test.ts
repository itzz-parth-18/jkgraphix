import assert from "node:assert/strict";
import test from "node:test";
import { customizationForMode, validateCustomizations } from "./product-customization";

const product = {
  customizationMode: "QUICK" as const,
  requiresPhoto: true,
  allowMultiplePhotos: false,
  photoMinCount: 1,
  photoMaxCount: 1,
  requiresCustomName: true,
  requiresCustomMessage: false,
  requiresAdditionalNotes: false,
  requiresDeliveryDate: false,
  customFields: [{ id: "field", label: "Engraving", isRequired: true }],
};

test("quick customization validates required fields and legacy photos", () => {
  assert.deepEqual(validateCustomizations(product, {
    field: "  ",
    customName: "Ada",
    photo_upload: "photo-url",
  }), ["Engraving is required."]);
  assert.deepEqual(validateCustomizations(product, {
    field: "Hello",
    customName: "Ada",
    photo_upload: "photo-url",
  }), []);
  assert.ok(validateCustomizations(product, {
    field: "Hello",
    customName: "Ada",
    photos: ["one", "two"],
  }).some((error) => error.includes("maximum")));
  assert.ok(validateCustomizations({ ...product, photoMinCount: 0 }, {
    field: "Hello",
    customName: "Ada",
  }).some((error) => error.includes("photo")));
});

test("full customization requires a persisted consultation contact", () => {
  const full = { ...product, customizationMode: "FULL" as const };
  const data = { field: "Hello", customName: "Ada", photos: ["photo-url"] };
  assert.deepEqual(validateCustomizations(full, data), ["WhatsApp number is required."]);
  assert.deepEqual(validateCustomizations(full, { ...data, whatsappNumber: " +91 123 " }), []);
  assert.deepEqual(validateCustomizations(full, { ...data, whatsapp: "+91 123" }), []);
});

test("none validates required admin fields but ignores built-in requirements", () => {
  const none = { ...product, customizationMode: "NONE" as const };

  assert.deepEqual(validateCustomizations(none, { arbitrary: "data" }), [
    "Engraving is required.",
  ]);
  assert.deepEqual(validateCustomizations(none, { field: "  " }), [
    "Engraving is required.",
  ]);
  assert.deepEqual(validateCustomizations(none, { field: "Hello" }), []);

  const withOptionalField = {
    ...none,
    customFields: [
      ...none.customFields,
      { id: "optional", label: "Optional note", isRequired: false },
    ],
  };
  assert.deepEqual(validateCustomizations(withOptionalField, { field: "Hello" }), []);

  assert.deepEqual(validateCustomizations(product, []), ["Customization data must be an object."]);
  const staleData = { whatsappNumber: "123", photos: ["photo-url"] };
  assert.deepEqual(customizationForMode("NONE", { field: "Engraving" }), {
    field: "Engraving",
  });
  assert.deepEqual(customizationForMode("FULL", staleData), staleData);
  assert.deepEqual(staleData, { whatsappNumber: "123", photos: ["photo-url"] });
});
