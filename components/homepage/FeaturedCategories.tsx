
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import HomepageCarousel from "@/components/homepage/HomepageCarousel";

const FALLBACK_IMAGE_URL =
  "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?q=80&w=900&auto=format&fit=crop";

function sanitizeImageUrl(url: string | null | undefined): string {
  if (!url || url.startsWith("data:image")) return FALLBACK_IMAGE_URL;
  return url;
}

function formatPrice(price: number): string {
  return `₹${price.toFixed(2)}`;
}

export default async function FeaturedCategories() {
  let categories: any[] = [];

  try {
    categories = await (prisma as any).category.findMany({
      where: {
        status: "ACTIVE",
        isVisible: true,
        showOnHomepage: true,
      },
      orderBy: [
        { displayOrder: "asc" },
        { name: "asc" },
      ],
      select: {
        id: true,
        name: true,
        slug: true,
        products: {
          where: {
            status: "PUBLISHED",
          },
          orderBy: {
            createdAt: "desc",
          },
          take: 8,
          select: {
            id: true,
            slug: true,
            name: true,
            imageUrl: true,
            basePrice: true,
            compareAtPrice: true,
            isBestSeller: true,
            isMostPopular: true,
            isBestValue: true,
            isOnSale: true,
          },
        },
      },
    });
  } catch (error) {
    console.error("Homepage category collections error:", error);
    categories = [];
  }

  const displayCategories = categories.filter(
    (category) => category.products.length > 0
  );

  if (displayCategories.length === 0) return null;

  return (
    <>
      {displayCategories.map((category, categoryIndex) => (
        <section
          key={category.id}
          className={`relative overflow-hidden px-4 py-12 sm:px-6 sm:py-16 ${
            categoryIndex % 2 === 0
              ? "bg-[#FFFEFC]"
              : "bg-[#F2EDE6]"
          }`}
        >
          <div className="mx-auto max-w-6xl">
            <div className="mb-7 flex items-end justify-between gap-4 sm:mb-9">
              <div className="max-w-2xl">
                <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.28em] text-[#A8785E] sm:text-xs">
                  Explore our collections
                </p>

                <h2 className="font-serif text-3xl font-semibold tracking-tight text-[#211A16] sm:text-4xl md:text-[2.7rem]">
                  {category.name}
                </h2>

                <p className="mt-3 text-sm leading-6 text-[#74665D] sm:text-base">
                  Discover thoughtfully crafted pieces from our{" "}
                  {category.name.toLowerCase()} collection.
                </p>
              </div>

              <Link
                href={`/shop?category=${encodeURIComponent(category.slug)}`}
                className="group mb-1 inline-flex shrink-0 items-center gap-2 border-b border-[#A8785E] pb-1 text-xs font-semibold text-[#7C5744] transition hover:border-[#211A16] hover:text-[#211A16] sm:text-sm"
              >
                View all
                <span className="transition-transform group-hover:translate-x-1">
                  →
                </span>
              </Link>
            </div>

            <HomepageCarousel label={`${category.name} products`}>
              {category.products.map((product: any) => {
                const sellingPrice = Number(product.basePrice) || 0;

                const originalPrice =
                  product.compareAtPrice != null
                    ? Number(product.compareAtPrice)
                    : null;

                const hasDiscount =
                  originalPrice !== null &&
                  Number.isFinite(originalPrice) &&
                  originalPrice > sellingPrice;

                const savings = hasDiscount
                  ? originalPrice - sellingPrice
                  : 0;

                const discountPercentage = hasDiscount
                  ? Math.round((savings / originalPrice) * 100)
                  : 0;

                return (
                  <Link
                    key={product.id}
                    href={`/shop/${product.slug}`}
                    className="group block w-[calc((100%-0.75rem)/2)] shrink-0 snap-start overflow-hidden rounded-[1.35rem] border border-[#E6DDD4] bg-[#FFFEFC] shadow-[0_5px_18px_rgba(46,34,25,0.05)] transition duration-500 hover:-translate-y-1 hover:shadow-[0_18px_35px_rgba(46,34,25,0.12)] sm:w-[calc((100%-1.25rem)/2)] md:w-[calc((100%-4.5rem)/4)] xl:w-[calc((100%-6rem)/5)]"
                  >
                    <div className="relative aspect-[4/4.7] overflow-hidden bg-[#E9E1D8]">
                      <img
                        src={sanitizeImageUrl(product.imageUrl)}
                        alt={product.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />

                      <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5 sm:left-4 sm:top-4">
                        {product.isBestSeller && (
                          <span className="rounded-full bg-[#29211E] px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-white shadow-sm">
                            Best Seller
                          </span>
                        )}

                        {product.isMostPopular && (
                          <span className="rounded-full bg-[#247A45] px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-white shadow-sm">
                            Most Popular
                          </span>
                        )}

                        {product.isBestValue && (
                          <span className="rounded-full bg-[#285B5B] px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-white shadow-sm">
                            Best Value
                          </span>
                        )}

                        {product.isOnSale && (
                          <span className="rounded-full bg-[#D62828] px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-white shadow-sm">
                            SALE
                          </span>
                        )}
                      </div>

                      {hasDiscount && (
                        <span className="absolute bottom-3 left-3 rounded-full bg-[#D62828] px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider text-white shadow-sm sm:bottom-4 sm:left-4">
                          {discountPercentage}% OFF
                        </span>
                      )}

                      <span className="absolute bottom-3 right-3 flex h-9 w-9 translate-y-2 items-center justify-center rounded-full bg-[#FFFEFC] text-lg text-[#211A16] opacity-0 shadow-md transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                        →
                      </span>
                    </div>

                    <div className="p-3.5 sm:p-4">
                      <p className="mb-1 text-[9px] font-semibold uppercase tracking-[0.18em] text-[#A58A78]">
                        {category.name}
                      </p>

                      <h3 className="line-clamp-2 min-h-[2.6rem] font-serif text-sm font-semibold leading-5 text-[#211A16] sm:text-base">
                        {product.name}
                      </h3>

                      <div className="mt-3 border-t border-[#EEE7E0] pt-3">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                          <span className="text-sm font-bold text-[#8B6049]">
                            {formatPrice(sellingPrice)}
                          </span>

                          {hasDiscount && (
                            <span className="text-xs text-[#9A8D83] line-through">
                              {formatPrice(originalPrice)}
                            </span>
                          )}
                        </div>

                        {hasDiscount && (
                          <p className="mt-1.5 text-base font-extrabold text-[#247A45]">
                            You save {formatPrice(savings)}
                          </p>
                        )}

                        <div className="mt-3 flex items-center justify-end">
                          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#81746B] transition-colors group-hover:text-[#211A16]">
                            Discover →
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </HomepageCarousel>
          </div>
        </section>
      ))}
    </>
  );
}
