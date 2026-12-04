import { cache } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { resolveStoreSettings, STORE_SETTING_KEYS } from "@/lib/store-settings";

export const getStoreSettings = cache(async () => {
  await connection();
  const rows = await prisma.setting.findMany({
    where: { key: { in: STORE_SETTING_KEYS } },
    select: { key: true, value: true },
  });
  return resolveStoreSettings(rows);
});
