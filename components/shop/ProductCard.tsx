import Image from "next/image";
import Link from "next/link";
import { formatDiscountPercentage } from "@/lib/product-variant-pricing";
import ProductCardActions from "./ProductCardActions";
import WishlistButton from "@/components/customer/WishlistButton";

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number | null;
  hasSizeVariants: boolean;
  maxVariantDiscountPercentage: number | null;
  compareAtPrice: number | null;
  isBestSeller: boolean;
  isMostPopular: boolean;
  isBestValue: boolean;
  isOnSale: boolean;
  imageUrl: string;
  sizeVariants: Array<{ id: string; size: string; price: number }>;
  customizationMode: "QUICK" | "FULL" | "NONE";
};

type Props = {
  product: Product;
};

const formatPrice = (amount: number) =>
  `₹${amount.toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  })}`;

export default function ProductCard({ product }: Props) {
  const hasDiscount =
    !product.hasSizeVariants &&
    product.price !== null &&
    product.compareAtPrice !== null &&
    Number.isFinite(product.compareAtPrice) &&
    product.compareAtPrice > product.price;

  const savings = hasDiscount
    ? product.compareAtPrice! - product.price!
    : 0;

  const discountPercentage = hasDiscount
    ? Math.round((savings / product.compareAtPrice!) * 100)
    : 0;

  const hasVariantDiscount =
    product.hasSizeVariants &&
    product.maxVariantDiscountPercentage !== null &&
    product.maxVariantDiscountPercentage > 0;

  return (
    <article className="group relative flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-[#EFE8E2] bg-white shadow-sm sm:rounded-2xl">
      <div className="absolute right-2 top-12 z-30 sm:right-3"><WishlistButton productId={product.id} productName={product.name} /></div>
      <Link
        href={`/shop/${product.slug}`}
        aria-label={`View ${product.name}`}
        className="absolute inset-0 z-0 rounded-xl sm:rounded-2xl"
      />

      <div className="pointer-events-none relative z-10 flex h-full flex-col">
        <div className="relative aspect-square shrink-0 overflow-hidden">
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 640px) 50vw,
                   (max-width: 768px) 50vw,
                   (max-width: 1200px) 33vw,
                   20vw"
          />

          <div className="absolute left-2 top-2 z-10 flex max-w-[85%] flex-col items-start gap-1 sm:left-3 sm:top-3">
            {product.isBestSeller && (
              <span className="rounded-md bg-[#1F1816] px-2 py-1 text-[9px] font-semibold uppercase tracking-wide text-white shadow-sm sm:text-[10px]">
                Best Seller
              </span>
            )}
            {product.isMostPopular && (
              <span className="rounded-md bg-[#247A45] px-2 py-1 text-[9px] font-semibold uppercase tracking-wide text-white shadow-sm sm:text-[10px]">
                Most Popular
              </span>
            )}
            {product.isBestValue && (
              <span className="rounded-md bg-[#285B5B] px-2 py-1 text-[9px] font-semibold uppercase tracking-wide text-white shadow-sm sm:text-[10px]">
                Best Value
              </span>
            )}
            {product.isOnSale && (
              <span className="rounded-full bg-[#D62828] px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-white shadow-sm sm:text-[10px]">
                SALE
              </span>
            )}
          </div>

          {hasVariantDiscount ? (
            <span className="absolute right-2 top-2 z-10 rounded-md bg-red-600 px-2 py-1 text-[10px] font-bold text-white shadow-sm sm:right-3 sm:top-3 sm:text-xs">
              UP TO{" "}
              {formatDiscountPercentage(
                product.maxVariantDiscountPercentage!
              )}
              % OFF
            </span>
          ) : hasDiscount ? (
            <span className="absolute right-2 top-2 z-10 rounded-md bg-red-600 px-2 py-1 text-[10px] font-bold text-white shadow-sm sm:right-3 sm:top-3 sm:text-xs">
              {discountPercentage}% OFF
            </span>
          ) : null}
        </div>

        <div className="flex flex-1 flex-col p-2.5 sm:p-4">
          <div>
            <h3 className="line-clamp-2 min-h-[2.5em] font-serif text-sm font-semibold leading-tight text-[#1F1816] sm:text-lg">
              {product.name}
            </h3>
            <p className="mt-1 line-clamp-2 min-h-[2.75em] text-xs leading-snug text-[#6E625C] sm:mt-1.5 sm:text-sm">
              {product.description}
            </p>
          </div>

          <div className="mt-auto pt-2">
            {!product.hasSizeVariants && (
              <>
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="text-base font-bold text-[#1F1816] sm:text-xl">
                    {formatPrice(product.price ?? 0)}
                  </span>

                  {hasDiscount && (
                    <span className="text-xs text-[#8B817B] line-through sm:text-sm">
                      {formatPrice(product.compareAtPrice!)}
                    </span>
                  )}
                </div>

                <div className="mt-0.5 min-h-4 sm:min-h-5">
                  {hasDiscount && (
                    <p className="text-xs font-bold text-[#247A45] sm:text-sm">
                      You save {formatPrice(savings)}
                    </p>
                  )}
                </div>
              </>
            )}

            <ProductCardActions
              productId={product.id}
              name={product.name}
              imageUrl={product.imageUrl}
              slug={product.slug}
              price={product.price}
              hasSizeVariants={product.hasSizeVariants}
              sizeVariants={product.sizeVariants}
              customizationMode={product.customizationMode}
            />
          </div>
        </div>
      </div>
    </article>
  );
}
