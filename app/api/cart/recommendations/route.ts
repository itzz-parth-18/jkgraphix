import { NextResponse } from "next/server";
import { getCart } from "@/lib/cart";
import { prisma } from "@/lib/prisma";
import { getLowestActiveVariantPrice } from "@/lib/product-variant-pricing";

export async function GET() {
  try {
    const cart = await getCart();

    if (!cart) {
      return NextResponse.json(
        { error: "Unauthorized" },
        {
          status: 401,
          headers: { "Cache-Control": "private, no-store" },
        }
      );
    }

    if (cart.items.length === 0) {
      return NextResponse.json([], {
        headers: { "Cache-Control": "private, no-store" },
      });
    }

    const cartProductIds = [...new Set(cart.items.map((item) => item.productId))];
    const categoryIds = [
      ...new Set(
        cart.items
          .map((item) => item.product.categoryId)
          .filter((categoryId): categoryId is string => Boolean(categoryId))
      ),
    ];
    const productTypes = [
      ...new Set(cart.items.map((item) => item.product.productType)),
    ];
    const cartProductTypes = new Set(productTypes);

    const candidates = await prisma.product.findMany({
      where: {
        status: "PUBLISHED",
        id: { notIn: cartProductIds },
      },
      orderBy: [
        { isBestSeller: "desc" },
        { isMostPopular: "desc" },
        { isBestValue: "desc" },
        { createdAt: "desc" },
      ],
      take: 50,
      select: {
        id: true,
        name: true,
        slug: true,
        imageUrl: true,
        basePrice: true,
        compareAtPrice: true,
        categoryId: true,
        productType: true,
        category: { select: { name: true } },
        sizeVariants: {
          orderBy: { sortOrder: "asc" },
          select: {
            price: true,
            originalPrice: true,
            isActive: true,
          },
        },
      },
    });

    const cartCategoryIds = new Set(categoryIds);
    const getRelevance = (product: (typeof candidates)[number]) => {
      if (cartCategoryIds.has(product.categoryId ?? "")) return 0;
      if (cartProductTypes.has(product.productType)) return 1;
      return 2;
    };

    candidates.sort(
      (left, right) => getRelevance(left) - getRelevance(right)
    );

    const recommendations = candidates
      .map((product) => {
        const hasSizeVariants = product.sizeVariants.length > 0;
        const variants = product.sizeVariants.map((variant) => ({
          price: Number(variant.price),
          originalPrice:
            variant.originalPrice === null
              ? null
              : Number(variant.originalPrice),
          isActive: variant.isActive,
        }));
        const price = hasSizeVariants
          ? getLowestActiveVariantPrice(variants)
          : Number(product.basePrice);

        if (price === null || !Number.isFinite(price)) {
          return null;
        }

        const compareAtPrice =
          !hasSizeVariants && product.compareAtPrice !== null
            ? Number(product.compareAtPrice)
            : null;

        return {
          id: product.id,
          name: product.name,
          slug: product.slug,
          imageUrl: product.imageUrl ?? "",
          categoryName: product.category?.name ?? null,
          price,
          hasSizeVariants,
          compareAtPrice:
            compareAtPrice !== null && Number.isFinite(compareAtPrice)
              ? compareAtPrice
              : null,
        };
      })
      .filter((product) => product !== null)
      .slice(0, 6);

    return NextResponse.json(recommendations, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("GET /api/cart/recommendations ERROR:", error);
    return NextResponse.json(
      { error: "Failed to load cart recommendations." },
      {
        status: 500,
        headers: { "Cache-Control": "private, no-store" },
      }
    );
  }
}
