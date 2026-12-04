
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import HomepageCarousel from "@/components/homepage/HomepageCarousel";
import {
  formatDiscountPercentage,
  getLowestActiveVariantPrice,
  getMaximumActiveVariantDiscount,
} from "@/lib/product-variant-pricing";
import ProductCardActions from "@/components/shop/ProductCardActions";
import WishlistButton from "@/components/customer/WishlistButton";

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
            customizationMode: true,
            isBestSeller: true,
            isMostPopular: true,
            isBestValue: true,
            isOnSale: true,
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
          className={`relative overflow-hidden px-4 py-6 sm:px-6 sm:py-8 ${
            categoryIndex % 2 === 0
              ? "bg-[#FFFEFC]"
              : "bg-[#F2EDE6]"
          }`}
        >
          <div className="mx-auto max-w-6xl">
            <HomepageCarousel
              label={`${category.name} products`}
              header={{
                eyebrow: "Explore our collections",
                title: category.name,
                description: `Discover thoughtfully crafted pieces from our ${category.name.toLowerCase()} collection.`,
                href: `/shop?category=${encodeURIComponent(category.slug)}`,
                linkLabel: "View all",
              }}
            >
              {category.products.map((product: any) => {
                const hasSizeVariants = product.sizeVariants.length > 0;
                const maxVariantDiscountPercentage =
                  getMaximumActiveVariantDiscount(product.sizeVariants);
                const sellingPrice = hasSizeVariants
                  ? getLowestActiveVariantPrice(product.sizeVariants)
                  : Number(product.basePrice) || 0;

                const originalPrice =
                  product.compareAtPrice != null
                    ? Number(product.compareAtPrice)
                    : null;

                const hasDiscount =
                  !hasSizeVariants &&
                  sellingPrice !== null &&
                  originalPrice !== null &&
                  Number.isFinite(originalPrice) &&
                  originalPrice > sellingPrice;
                const hasVariantDiscount =
                  hasSizeVariants && maxVariantDiscountPercentage !== null;
                const activeSizeVariants = product.sizeVariants
                  .filter((variant: { isActive: boolean }) => variant.isActive)
                  .map(
                    (variant: {
                      id: string;
                      size: string;
                      price: number | string;
                    }) => ({
                      id: variant.id,
                      size: variant.size,
                      price: Number(variant.price),
                    })
                  );
                const savings = hasDiscount
                  ? originalPrice - sellingPrice
                  : 0;

                const discountPercentage = hasDiscount
                  ? Math.round((savings / originalPrice) * 100)
                  : 0;

                return (
                  <article
                    key={product.id}
                    className="group relative flex self-stretch w-[calc((100%-0.75rem)/2)] shrink-0 snap-start flex-col overflow-hidden rounded-[1.35rem] border border-[#E6DDD4] bg-[#FFFEFC] shadow-[0_5px_18px_rgba(46,34,25,0.05)] transition duration-500 hover:-translate-y-1 hover:shadow-[0_18px_35px_rgba(46,34,25,0.12)] sm:w-[calc((100%-1rem)/2)] md:w-[calc((100%-3.75rem)/4)] xl:w-[calc((100%-5rem)/5)]"
                  >
                    <div className="absolute right-3 top-3 z-30"><WishlistButton productId={product.id} productName={product.name} /></div>
                    <Link
                      href={`/shop/${product.slug}`}
                      aria-label={`View ${product.name}`}
                      className="absolute inset-0 z-0"
                    />
                    <div className="pointer-events-none relative z-10 flex h-full flex-col">
                    <div className="relative aspect-[4/4.7] shrink-0 overflow-hidden bg-[#E9E1D8]">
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

                      {hasVariantDiscount ? (
                        <span className="absolute bottom-3 left-3 rounded-full bg-[#D62828] px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider text-white shadow-sm sm:bottom-4 sm:left-4">
                          UP TO {formatDiscountPercentage(maxVariantDiscountPercentage!)}% OFF
                        </span>
                      ) : hasDiscount ? (
                        <span className="absolute bottom-3 left-3 rounded-full bg-[#D62828] px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider text-white shadow-sm sm:bottom-4 sm:left-4">
                          {discountPercentage}% OFF
                        </span>
                      ) : null}

                      <span className="absolute bottom-3 right-3 flex h-9 w-9 translate-y-2 items-center justify-center rounded-full bg-[#FFFEFC] text-lg text-[#211A16] opacity-0 shadow-md transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                        →
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col p-3 sm:p-4">
                      <p className="mb-1 text-[9px] font-semibold uppercase tracking-[0.18em] text-[#A58A78]">
                        {category.name}
                      </p>

                      <h3 className="line-clamp-2 min-h-[2.6rem] font-serif text-sm font-semibold leading-5 text-[#211A16] sm:text-base">
                        {product.name}
                      </h3>

                      <div className="mt-auto flex flex-1 flex-col border-t border-[#EEE7E0] pt-2">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                          {!hasSizeVariants && (
                            <span className="text-sm font-bold text-[#8B6049]">
                              {formatPrice(sellingPrice ?? 0)}
                            </span>
                          )}

                          {hasDiscount && (
                            <span className="text-xs text-[#9A8D83] line-through">
                              {formatPrice(originalPrice)}
                            </span>
                          )}
                        </div>

                        {!hasSizeVariants && hasDiscount && (
                          <div className="min-h-[1.875rem]">
                            <p className="mt-1.5 whitespace-nowrap text-base font-extrabold text-[#247A45]">
                              You save {formatPrice(savings)}
                            </p>
                          </div>
                        )}

                        <div className="mt-auto">
                          <ProductCardActions
                            productId={product.id}
                            name={product.name}
                            imageUrl={product.imageUrl}
                            slug={product.slug}
                            price={sellingPrice}
                            hasSizeVariants={hasSizeVariants}
                            sizeVariants={activeSizeVariants}
                            customizationMode={product.customizationMode || "QUICK"}
                          />
                        </div>
                      </div>
                    </div>
                    </div>
                  </article>
                );
              })}
            </HomepageCarousel>
          </div>
        </section>
      ))}
    </>
  );
}
