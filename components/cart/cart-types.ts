export type CartPageItem = {
  id: string;
  quantity: number;
  variantIssue?: string | null;
  price?: number | string | null;
  customizations?: Record<string, unknown> | null;
  productSizeVariant?: {
    price?: number | string | null;
    size?: string | null;
  } | null;
  product?: {
    id?: string;
    name?: string | null;
    imageUrl?: string | null;
    basePrice?: number | string | null;
    customFields?: Array<{
      id: string;
      label: string;
    }>;
  } | null;
};

export type CartPageData = {
  id: string;
  items: CartPageItem[];
};

export function getCartItemUnitPrice(item: CartPageItem) {
  const price = Number(
    item.productSizeVariant?.price ??
      item.product?.basePrice ??
      item.price ??
      0
  );

  return Number.isFinite(price) ? price : 0;
}

export function formatCartPrice(amount: number) {
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
