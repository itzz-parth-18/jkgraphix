"use client";

import { createContext, useContext } from "react";
import type { StoreSettings } from "@/lib/store-settings";

const StoreSettingsContext = createContext<StoreSettings | null>(null);

export function StoreSettingsProvider({
  settings,
  children,
}: {
  settings: StoreSettings;
  children: React.ReactNode;
}) {
  return <StoreSettingsContext.Provider value={settings}>{children}</StoreSettingsContext.Provider>;
}

export function useStoreSettings(): StoreSettings {
  const settings = useContext(StoreSettingsContext);
  if (!settings) throw new Error("useStoreSettings must be used within StoreSettingsProvider.");
  return settings;
}
