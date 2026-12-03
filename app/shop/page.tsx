
import Navbar from "@/components/layout/Navbar";
import { prisma } from "@/lib/prisma";
import type { Metadata } from "next";

import ProductGrid from "@/components/shop/ProductGrid";
import EmptyState from "@/components/shop/EmptyState";
import Pagination from "@/components/shop/Pagination";
import {
  getLowestActiveVariantPrice,
  getMaximumActiveVariantDiscount,
} from "@/lib/product-variant-pricing";

export const metadata: Metadata = {
  title: "Shop Custom Printing & Keepsakes",
  description:
    "Browse our collection of personalized keepsakes, custom memory boxes, and bespoke business printing solutions.",
};

type SearchParams = {
  search?: string;
  category?: string;
  sort?: string;
  page?: string;
  type?: string;
};

type Props = {
  searchParams: Promise<SearchParams>;
};

const PAGE_SIZE = 12;
const PRODUCT_CARD_DESCRIPTION_LENGTH = 180;

const FALLBACK_IMAGE_URL =
  "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=500&auto=format&fit=crop&q=60";

function sanitizeImageUrl(url: string | null | undefined): string {
  if (!url || url.startsWith("data:image")) {
    return FALLBACK_IMAGE_URL;
  }

  return url;
}

export default async function ShopPage({ searchParams }: Props) {
  const params = await searchParams;

  const search = params.search ?? "";
  const selectedCategory = params.category ?? "all";
  const sort = params.sort ?? "newest";

  const requestedPage = Number(params.page ?? "1");
  const page =
    Number.isFinite(requestedPage) && requestedPage > 0
      ? Math.floor(requestedPage)
      : 1;

  // All published products are displayed together.
  // Internal product types remain unchanged in the database.
  const where: any = {
    status: "PUBLISHED",
  };

  // Search
  if (search.trim()) {
    where.OR = [
      {
        name: {
          contains: search.trim(),
          mode: "insensitive",
        },
      },
      {
        description: {
          contains: search.trim(),
          mode: "insensitive",
        },
      },
    ];
  }

  // Fetch all available categories, regardless of internal product type.
  const dbCategories = await (prisma as any).category.findMany({
    orderBy: {
      name: "asc",
    },
    select: {
      id: true,
      name: true,
      slug: true,
    },
  });

  // Apply category filter.
  if (selectedCategory !== "all") {
    const normalizedCategory = selectedCategory.toLowerCase();

    const category = dbCategories.find(
      (item: { id: string; name: string; slug: string }) =>
        item.slug.toLowerCase() === normalizedCategory ||
        item.name.toLowerCase() === normalizedCategory
    );

    if (category) {
      where.categoryId = category.id;
    }
  }

  // Sorting
  let orderBy: any = {
    createdAt: "desc",
  };

  switch (sort) {
    case "price-asc":
      orderBy = {
        basePrice: "asc",
      };
      break;

    case "price-desc":
      orderBy = {
        basePrice: "desc",
      };
      break;

    case "alphabetical":
      orderBy = {
        name: "asc",
      };
      break;

    default:
      orderBy = {
        createdAt: "desc",
      };
  }

  // Fetch products and count together.
  const [totalProducts, products] = await Promise.all([
    (prisma as any).product.count({
      where,
    }),

    (prisma as any).product.findMany({
      where,
      orderBy,
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        basePrice: true,
        compareAtPrice: true,
        customizationMode: true,
        sizeVariants: {
          orderBy: {
            sortOrder: "asc",
          },
          select: {
            id: true,
            size: true,
            price: true,
            originalPrice: true,
            isActive: true,
          },
        },
        isBestSeller: true,
        isMostPopular: true,
        isBestValue: true,
        isOnSale: true,
        imageUrl: true,
        category: {
          select: {
            name: true,
            type: true,
          },
        },
      },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(totalProducts / PAGE_SIZE)
  );

  // Format product data.
  const formattedProducts = products.map((product: any) => {
    const hasSizeVariants = product.sizeVariants.length > 0;

    return {
      id: product.id,
      name: product.name,
      slug: product.slug,
      description:
        product.description?.length > PRODUCT_CARD_DESCRIPTION_LENGTH
          ? `${product.description.slice(
              0,
              PRODUCT_CARD_DESCRIPTION_LENGTH
            )}...`
          : product.description ?? "",
      price: hasSizeVariants
        ? getLowestActiveVariantPrice(product.sizeVariants)
        : Number(product.basePrice) || 0,
      hasSizeVariants,
      maxVariantDiscountPercentage: getMaximumActiveVariantDiscount(
        product.sizeVariants
      ),
      sizeVariants: product.sizeVariants
        .filter((variant: { isActive: boolean }) => variant.isActive)
        .map(
          (variant: { id: string; size: string; price: number | string }) => ({
            id: variant.id,
            size: variant.size,
            price: Number(variant.price),
          })
        ),
      customizationMode: product.customizationMode || "QUICK",
      compareAtPrice:
        !hasSizeVariants && product.compareAtPrice != null
          ? Number(product.compareAtPrice)
          : null,
      isBestSeller: Boolean(product.isBestSeller),
      isMostPopular: Boolean(product.isMostPopular),
      isBestValue: Boolean(product.isBestValue),
      isOnSale: Boolean(product.isOnSale),
      imageUrl: sanitizeImageUrl(product.imageUrl),
      category: product.category?.name || "Uncategorized",
      categoryType: product.category?.type,
    };
  });

  return (
    <div className="min-h-screen bg-[#F9F6F2]">
      <Navbar />

      <main className="mx-auto max-w-[90rem] px-4 py-6 sm:px-6 sm:py-8 lg:py-12">
        {/* Shop Header */}
        <div className="mx-auto mb-8 max-w-3xl space-y-3 text-center sm:mb-10">
          <h1 className="font-serif text-3xl font-bold text-[#1F1816] sm:text-4xl md:text-5xl">
            Explore Our Collection
          </h1>

          <p className="text-sm leading-relaxed text-[#6E625C] sm:text-lg">
            Discover personalised gifts, thoughtful keepsakes and
            beautiful custom creations, all in one place.
          </p>
        </div>

        {/* Category Filters */}
        <div className="mb-6 flex snap-x gap-2 overflow-x-auto pb-2 sm:mb-8 sm:gap-4">
          <a
            href="/shop"
            className={`shrink-0 snap-start rounded-2xl border px-4 py-2.5 font-medium transition-all duration-300 sm:px-6 sm:py-3 ${
              selectedCategory === "all"
                ? "border-[#1F1816] bg-[#1F1816] text-white shadow-md"
                : "border-[#EFE8E2] bg-white text-[#6E625C] hover:border-[#C89A84] hover:text-[#1F1816]"
            }`}
          >
            All Products
          </a>

          {dbCategories.map(
            (category: {
              id: string;
              name: string;
              slug: string;
            }) => {
              const isSelected =
                selectedCategory.toLowerCase() ===
                  category.slug.toLowerCase() ||
                selectedCategory.toLowerCase() ===
                  category.name.toLowerCase();

              return (
                <a
                  key={category.id}
                  href={`/shop?category=${encodeURIComponent(
                    category.slug
                  )}`}
                  className={`shrink-0 snap-start rounded-2xl border px-4 py-2.5 font-medium transition-all duration-300 sm:px-6 sm:py-3 ${
                    isSelected
                      ? "border-[#1F1816] bg-[#1F1816] text-white shadow-md"
                      : "border-[#EFE8E2] bg-white text-[#6E625C] hover:border-[#C89A84] hover:text-[#1F1816]"
                  }`}
                >
                  {category.name}
                </a>
              );
            }
          )}
        </div>

        {/* Product Listing */}
        <div>
          {formattedProducts.length === 0 ? (
            <EmptyState />
          ) : (
            <>
              <ProductGrid products={formattedProducts} />

              {totalPages > 1 && (
                <div className="mt-8 sm:mt-12">
                  <Pagination
                    currentPage={page}
                    totalPages={totalPages}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
