import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { getCustomerId } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";
import { parseReview } from "@/lib/reviews";

export async function GET() {
  try {
    const userId = await getCustomerId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const reviews = await prisma.review.findMany({
      where: { userId, deletedAt: null },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: { id: true, productId: true, rating: true, text: true, hiddenAt: true, createdAt: true, product: { select: { name: true, slug: true } } },
    });
    return NextResponse.json({ reviews }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Failed to load customer reviews:", error);
    return NextResponse.json({ error: "Unable to load your reviews." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const userId = await getCustomerId();
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
      return NextResponse.json({ error: "Content-Type must be application/json." }, { status: 415 });
    }
    let body: unknown;
    try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
    const review = parseReview(body);
    const productId = body && typeof body === "object" && "productId" in body ? body.productId : null;
    if (!review || typeof productId !== "string" || !productId.trim()) return NextResponse.json({ error: "Provide a product and a rating from 1 to 5. Review text is optional (up to 2000 characters)." }, { status: 400 });
    const product = await prisma.product.findUnique({ where: { id: productId }, select: { id: true } });
    if (!product) return NextResponse.json({ error: "Product not found." }, { status: 404 });
    try {
      await prisma.review.create({ data: { userId, productId, ...review } });
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") throw error;
      const existing = await prisma.review.findUnique({
        where: { userId_productId: { userId, productId } },
        select: { deletedAt: true },
      });
      return NextResponse.json({
        error: existing?.deletedAt
          ? "Your review for this product was removed by an administrator and cannot be resubmitted."
          : "You have already reviewed this product. Edit your review instead.",
      }, { status: 409 });
    }
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") return NextResponse.json({ error: "Product or customer no longer exists." }, { status: 404 });
    console.error("Failed to create review:", error);
    return NextResponse.json({ error: "Unable to submit review." }, { status: 500 });
  }
}
