type CartVariantItem = {
  productId: string;
  productSizeVariantId: string | null;
  productSizeVariant: { id: string; productId: string; isActive: boolean } | null;
  product: { sizeVariants: { id: string }[] };
};

export function getCartVariantIssue(item: CartVariantItem): string | null {
  if (item.productSizeVariantId) {
    const variant = item.productSizeVariant;
    if (!variant || variant.id !== item.productSizeVariantId || variant.productId !== item.productId || !variant.isActive) {
      return "This size is no longer available.";
    }
  } else if (item.product.sizeVariants.length > 0) {
    return "Please select a size for this product.";
  }
  return null;
}
