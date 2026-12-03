
import ProductCard from "./ProductCard";

type Product = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number | null;
  hasSizeVariants: boolean;
  maxVariantDiscountPercentage: number | null;
  sizeVariants: Array<{ id: string; size: string; price: number }>;
  compareAtPrice: number | null;
  isBestSeller: boolean;
  isMostPopular: boolean;
  isBestValue: boolean;
  isOnSale: boolean;
  imageUrl: string;
  category: string;
  customizationMode: "QUICK" | "FULL" | "NONE";
};

type Props = {
  products: Product[];
};

export default function ProductGrid({ products }: Props) {
  return (
    <div className="grid grid-cols-2 items-stretch gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-5">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
        />
      ))}
    </div>
  );
}
