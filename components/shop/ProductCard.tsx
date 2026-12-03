
import Image from "next/image";
import Link from "next/link";

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  isBestSeller: boolean;
  isMostPopular: boolean;
  isBestValue: boolean;
  isOnSale: boolean;
  imageUrl: string;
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
    product.compareAtPrice !== null &&
    Number.isFinite(product.compareAtPrice) &&
    product.compareAtPrice > product.price;

  const savings = hasDiscount
    ? product.compareAtPrice! - product.price
    : 0;

  const discountPercentage = hasDiscount
    ? Math.round(
        (savings / product.compareAtPrice!) * 100
      )
    : 0;

  return (
    <div className="flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-[#EFE8E2] bg-white shadow-sm sm:rounded-2xl">

      {/* Product Image */}
      <div className="relative aspect-square shrink-0 overflow-hidden">
        <Image
          src={product.imageUrl}
          alt={product.name}
          fill
          className="object-cover"
          sizes="(max-width: 640px) 50vw,
                 (max-width: 768px) 50vw,
                 (max-width: 1200px) 33vw,
                 20vw"
        />

        {/* Product Badges */}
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

        {/* Discount Badge */}
        {hasDiscount && (
          <span className="absolute right-2 top-2 z-10 rounded-md bg-red-600 px-2 py-1 text-[10px] font-bold text-white shadow-sm sm:right-3 sm:top-3 sm:text-xs">
            {discountPercentage}% OFF
          </span>
        )}
      </div>

      {/* Product Info */}
      <div className="flex flex-1 flex-col p-3 sm:p-5">

        {/* Product Name and Description */}
        <div className="min-h-[72px] sm:min-h-[92px]">
          <h3 className="line-clamp-2 font-serif text-sm font-semibold leading-tight text-[#1F1816] sm:text-lg">
            {product.name}
          </h3>

          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#6E625C] sm:mt-2 sm:text-sm">
            {product.description}
          </p>
        </div>

        {/* Pricing */}
        <div className="mt-auto pt-3">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="text-base font-bold text-[#1F1816] sm:text-xl">
              {formatPrice(product.price)}
            </span>

            {hasDiscount && (
              <span className="text-xs text-[#8B817B] line-through sm:text-sm">
                {formatPrice(product.compareAtPrice!)}
              </span>
            )}
          </div>

          {hasDiscount && (
            <p className="mt-1 text-xs font-bold text-[#247A45] sm:text-sm">
              You save {formatPrice(savings)}
            </p>
          )}

          {/* View Product */}
          <Link
            href={`/shop/${product.slug}`}
            className="mt-3 flex w-full items-center justify-center rounded-md bg-[#1F1816] px-2 py-2 text-[11px] font-medium text-white transition hover:bg-[#322724] sm:rounded-lg sm:px-4 sm:py-2.5 sm:text-sm"
          >
            View Product
          </Link>
        </div>
      </div>
    </div>
  );
}
