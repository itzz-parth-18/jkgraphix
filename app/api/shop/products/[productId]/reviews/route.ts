import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { parseReviewQuery, REVIEW_PAGE_SIZE } from "@/lib/reviews";

export async function GET(request: Request, { params }: { params: Promise<{ productId: string }> }) {
  const query = parseReviewQuery(new URL(request.url).searchParams);
  if (!query) return NextResponse.json({ error: "Invalid page or sort order." }, { status: 400 });
  try {
    const { productId } = await params;
    const product = await prisma.product.findUnique({ where: { id: productId }, select: { id: true } });
    if (!product) return NextResponse.json({ error: "Product not found." }, { status: 404 });
    const where = { productId, hiddenAt: null, deletedAt: null };
    const [summary, reviews] = await prisma.$transaction([
      prisma.review.aggregate({ where, _avg: { rating: true }, _count: { _all: true } }),
      prisma.review.findMany({
        where,
        orderBy: query.orderBy,
        skip: (query.page - 1) * REVIEW_PAGE_SIZE,
        take: REVIEW_PAGE_SIZE,
        select: { id: true, rating: true, text: true, createdAt: true, user: { select: { name: true } } },
      }),
    ], { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
    return NextResponse.json({
      average: summary._avg.rating,
      total: summary._count._all,
      page: query.page,
      pageSize: REVIEW_PAGE_SIZE,
      reviews: reviews.map(({ user, ...review }) => ({ ...review, author: user.name?.trim().split(/\s+/)[0] || "Customer" })),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Failed to load product reviews:", error);
    return NextResponse.json({ error: "Unable to load reviews." }, { status: 500 });
  }
}
