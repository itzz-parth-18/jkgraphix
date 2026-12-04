import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getCustomerId } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const userId = await getCustomerId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!prisma.wishlistEntry) {
      console.error("Wishlist model is missing from Prisma Client. Regenerate the client and restart the server.");
      return NextResponse.json(
        { error: "Unable to load wishlist." },
        { status: 500, headers: { "X-Error-Code": "WISHLIST_CLIENT_OUTDATED" } }
      );
    }
    const entries = await prisma.wishlistEntry.findMany({ where: { userId }, select: { productId: true } });
    return NextResponse.json({ productIds: entries.map((entry) => entry.productId) });
  } catch (error) {
    console.error("Failed to load wishlist:", error);
    const code = error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2021" && error.meta?.modelName === "WishlistEntry"
      ? "WISHLIST_STORAGE_UNAVAILABLE"
      : "WISHLIST_LOAD_FAILED";
    return NextResponse.json(
      { error: "Unable to load wishlist." },
      { status: 500, headers: { "X-Error-Code": code } }
    );
  }
}

export async function POST(request: Request) {
  try {
    const userId = await getCustomerId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const body: unknown = await request.json();
    const productId = body && typeof body === "object" && "productId" in body ? body.productId : null;
    if (typeof productId !== "string" || !productId) return NextResponse.json({ error: "Product ID is required." }, { status: 400 });
    const product = await prisma.product.findFirst({ where: { id: productId, status: "PUBLISHED" }, select: { id: true } });
    if (!product) return NextResponse.json({ error: "Product is unavailable." }, { status: 404 });
    await prisma.wishlistEntry.upsert({ where: { userId_productId: { userId, productId } }, create: { userId, productId }, update: {} });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to add to wishlist:", error);
    return NextResponse.json({ error: "Unable to update wishlist." }, { status: 500 });
  }
}
