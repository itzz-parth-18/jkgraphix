import { Prisma } from "@prisma/client";

export async function lockCartVariantProducts(tx: Prisma.TransactionClient, productIds: string[]) {
  const ids = [...new Set(productIds)].sort();
  if (ids.length === 0) return;

  await tx.$queryRaw`SELECT "id" FROM "Product" WHERE "id" IN (${Prisma.join(ids)}) ORDER BY "id" FOR SHARE`;
  await tx.$queryRaw`SELECT "id" FROM "ProductSizeVariant" WHERE "productId" IN (${Prisma.join(ids)}) ORDER BY "id" FOR SHARE`;
}

export async function lockCart(tx: Prisma.TransactionClient, cartId: string) {
  await tx.$queryRaw`SELECT "id" FROM "Cart" WHERE "id" = ${cartId} FOR UPDATE`;
}

export async function lockCartItems(tx: Prisma.TransactionClient, cartId: string) {
  await tx.$queryRaw`SELECT "id" FROM "CartItem" WHERE "cartId" = ${cartId} ORDER BY "id" FOR UPDATE`;
}
