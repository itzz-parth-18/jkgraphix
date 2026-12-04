import { NextResponse } from "next/server";
import { getCustomerId } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";

export async function DELETE(_request: Request, { params }: { params: Promise<{ productId: string }> }) {
  try {
    const userId = await getCustomerId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { productId } = await params;
    await prisma.wishlistEntry.deleteMany({ where: { userId, productId } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to remove from wishlist:", error);
    return NextResponse.json({ error: "Unable to update wishlist." }, { status: 500 });
  }
}
