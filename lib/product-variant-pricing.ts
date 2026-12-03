export type VariantPricingInput = {
  isActive: boolean;
  price: number | string;
  originalPrice?: number | string | null;
};

export function getLowestActiveVariantPrice(
  variants: readonly VariantPricingInput[]
): number | null {
  const activePrices = variants
    .filter((variant) => variant.isActive)
    .map((variant) => Number(variant.price))
    .filter(Number.isFinite);

  return activePrices.length > 0 ? Math.min(...activePrices) : null;
}

export function getVariantDiscountPercentage(
  variant: VariantPricingInput
): number | null {
  const price = Number(variant.price);
  const originalPrice = Number(variant.originalPrice);

  if (
    !variant.isActive ||
    variant.originalPrice == null ||
    !Number.isFinite(price) ||
    !Number.isFinite(originalPrice) ||
    originalPrice <= price ||
    originalPrice <= 0
  ) {
    return null;
  }

  return Math.round(((originalPrice - price) / originalPrice) * 10000) / 100;
}

export function getMaximumActiveVariantDiscount(
  variants: readonly VariantPricingInput[]
): number | null {
  const discounts = variants
    .map(getVariantDiscountPercentage)
    .filter((discount): discount is number => discount !== null);

  return discounts.length > 0 ? Math.max(...discounts) : null;
}

export function formatDiscountPercentage(percentage: number): string {
  return percentage.toFixed(2).replace(/\.?0+$/, "");
}
