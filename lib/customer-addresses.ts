import { createHash } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const addressFields = ["fullName", "phone", "email", "addressLine1", "addressLine2", "city", "state", "pinCode", "country"] as const;
export type AddressInput = Record<(typeof addressFields)[number], string>;

export function parseAddress(value: unknown): AddressInput | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const entries = addressFields.map((field) => [field, record[field]] as const);
  if (entries.some(([, field]) => typeof field !== "string" || field.length > 500)) return null;
  const address = Object.fromEntries(entries.map(([field, input]) => [field, (input as string).trim()])) as AddressInput;
  if (!address.fullName || !address.addressLine1 || !address.city || !address.state || !address.country ||
      !/^\d{10}$/.test(address.phone) || !/^\d{6}$/.test(address.pinCode) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.email)) return null;
  return address;
}

export function addressKey(address: AddressInput) {
  const fields = [address.addressLine1, address.addressLine2, address.city, address.state, address.pinCode, address.country];
  const normalized = fields.map((value) => value.trim().replace(/\s+/g, " ").toLowerCase()).filter(Boolean).join(",").replace(/\s*,\s*/g, ",");
  return createHash("sha256").update(normalized).digest("hex");
}

export async function isSavedCustomerAddress(userId: string, value: unknown, db: Pick<Prisma.TransactionClient, "savedAddress"> = prisma) {
  const address = parseAddress(value);
  if (!address) return false;
  const saved = await db.savedAddress.findUnique({
    where: { userId_addressKey: { userId, addressKey: addressKey(address) } },
  });
  const savedAddress = parseAddress(saved);
  return savedAddress !== null && addressFields.every((field) => savedAddress[field] === address[field]);
}

export async function importOrderAddresses(userId: string) {
  await prisma.$transaction(async (tx) => {
    const marker = await tx.addressImport.createMany({ data: [{ userId }], skipDuplicates: true });
    if (!marker.count) return;
    const orders = await tx.order.findMany({
      where: { userId, customerDeletedAt: null },
      orderBy: { createdAt: "desc" },
      select: { customerName: true, customerPhone: true, customerEmail: true, shippingAddress: true, addressLine1: true, addressLine2: true, city: true, state: true, pinCode: true, country: true },
    });
    const addresses = orders.map((order) => {
      const address: AddressInput = {
        fullName: order.customerName,
        phone: order.customerPhone ?? "",
        email: order.customerEmail,
        addressLine1: order.addressLine1 || order.shippingAddress,
        addressLine2: order.addressLine2 ?? "",
        city: order.city ?? "",
        state: order.state ?? "",
        pinCode: order.pinCode ?? "",
        country: order.country ?? "",
      };
      return { userId, ...address, addressKey: addressKey(address) };
    }).filter((address) => address.addressLine1.trim());
    if (addresses.length) await tx.savedAddress.createMany({ data: addresses, skipDuplicates: true });
  });
}
