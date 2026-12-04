import { whatsappLink } from "@/lib/whatsapp";

export const DEFAULT_STORE_SETTINGS = {
  STORE_NAME: "JK Graphix",
  LOGO_URL: "/images/logo.jpeg",
  SUPPORT_EMAIL: "support.jkgraphix@gmail.com",
  WHATSAPP_NUMBER: "917978658304",
  INSTAGRAM_URL: "https://instagram.com",
  COMPLETED_ORDERS_COUNT: "100",
} as const;

export type StoreSettingKey = keyof typeof DEFAULT_STORE_SETTINGS;
export type StoreSettings = { [K in StoreSettingKey]: string };

export const STORE_SETTING_KEYS = Object.keys(DEFAULT_STORE_SETTINGS) as StoreSettingKey[];

function isStoreSettingKey(key: string): key is StoreSettingKey {
  return Object.prototype.hasOwnProperty.call(DEFAULT_STORE_SETTINGS, key);
}

function validateValue(key: StoreSettingKey, input: unknown): string {
  if (typeof input !== "string") throw new Error(`${key} must be a string.`);
  const value = input.trim();
  if (!value) throw new Error(`${key} is required.`);

  switch (key) {
    case "STORE_NAME":
      if (value.length > 100 || /[\u0000-\u001f\u007f]/.test(value)) {
        throw new Error("Store name must be at most 100 characters.");
      }
      return value;
    case "SUPPORT_EMAIL":
      if (value.length > 254 || !/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value)) {
        throw new Error("Enter a valid support email.");
      }
      return value;
    case "COMPLETED_ORDERS_COUNT":
      if (!/^\d{1,9}$/.test(value)) {
        throw new Error("Completed orders must be a whole number between 0 and 999999999.");
      }
      return String(Number(value));
    case "WHATSAPP_NUMBER": {
      const link = whatsappLink(value);
      if (!link) throw new Error("Enter a valid WhatsApp number with country code.");
      return link.slice("https://wa.me/".length);
    }
    case "INSTAGRAM_URL":
    case "LOGO_URL": {
      if (key === "LOGO_URL" && value === DEFAULT_STORE_SETTINGS.LOGO_URL) return value;
      if (value.length > 2048) throw new Error(`${key} URL is too long.`);
      let url: URL;
      try {
        url = new URL(value);
      } catch {
        throw new Error(`Enter a valid ${key === "LOGO_URL" ? "logo" : "Instagram"} URL.`);
      }
      const host = url.hostname.toLowerCase();
      const validHost = key === "INSTAGRAM_URL"
        ? host === "instagram.com" || host === "www.instagram.com"
        : host === "utfs.io" || host.endsWith(".ufs.sh");
      if (url.protocol !== "https:" || !validHost || url.username || url.password || url.port) {
        throw new Error(key === "LOGO_URL"
          ? "Upload the logo using the logo uploader."
          : "Use an HTTPS Instagram URL.");
      }
      return url.toString();
    }
  }
}

export function validateStoreSettings(input: unknown): Partial<StoreSettings> {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("Settings must be an object.");
  }
  const entries = Object.entries(input);
  if (entries.length === 0) throw new Error("No settings provided.");
  const result: Partial<StoreSettings> = {};
  for (const [key, value] of entries) {
    if (!isStoreSettingKey(key)) throw new Error(`Unknown setting: ${key}`);
    result[key] = validateValue(key, value);
  }
  return result;
}

export function resolveStoreSettings(rows: { key: string; value: string }[]): StoreSettings {
  const settings: StoreSettings = { ...DEFAULT_STORE_SETTINGS };
  for (const { key, value } of rows) {
    if (!isStoreSettingKey(key)) continue;
    try {
      settings[key] = validateValue(key, value);
    } catch (error) {
      console.error(`Invalid stored setting ${key}; using its default.`, error);
    }
  }
  return settings;
}
