import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function getHomepageContent() {
  const [portfolio, summary, reviews] = await prisma.$transaction([
    prisma.portfolioItem.findMany({
      where: { published: true },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: { id: true, title: true, imageUrl: true },
    }),
    prisma.review.aggregate({
      where: { hiddenAt: null, deletedAt: null },
      _avg: { rating: true },
      _count: { rating: true },
    }),
    prisma.review.findMany({
      where: { hiddenAt: null, deletedAt: null, rating: { gt: 4, lte: 5 } },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        rating: true,
        text: true,
        user: { select: { name: true } },
        product: { select: { name: true, slug: true } },
      },
    }),
  ], { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });

  return {
    photos: portfolio.map((item) => ({ id: item.id, src: item.imageUrl, alt: item.title })),
    rating: { average: summary._avg.rating, total: summary._count.rating },
    reviews: reviews.map((review) => {
      if (review.rating === null) throw new Error("A featured review has no rating.");
      return {
        id: review.id,
        rating: review.rating,
        text: review.text,
        author: review.user.name?.trim().split(/\s+/)[0] || "Customer",
        productName: review.product.name,
        productSlug: review.product.slug,
      };
    }),
  };
}

export type HomepageContent = Awaited<ReturnType<typeof getHomepageContent>>;
