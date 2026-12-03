import { prisma } from "@/lib/prisma";
import HeroClient from "./HeroClient";

export default async function Hero() {
  // Check whether admin has selected a featured homepage product.
  let featuredProduct = await (prisma as any).product
    .findFirst({
      where: {
        status: "PUBLISHED",
        showOnHomepage: true,
      },
      orderBy: { updatedAt: "desc" },
      select: {
        slug: true,
        name: true,
        imageUrl: true,
        basePrice: true,
      },
    })
    .catch(() => null);

  // Fall back to the latest published product.
  if (!featuredProduct) {
    featuredProduct = await (prisma as any).product
      .findFirst({
        where: { status: "PUBLISHED" },
        orderBy: { createdAt: "desc" },
        select: {
          slug: true,
          name: true,
          imageUrl: true,
          basePrice: true,
        },
      })
      .catch(() => null);
  }

  const productUrl = featuredProduct
    ? `/shop/${featuredProduct.slug}`
    : "/shop";

  const productName =
    featuredProduct?.name || "Premium Custom Gift";

  const productImage =
    featuredProduct?.imageUrl ||
    "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?q=80&w=1000&auto=format&fit=crop";

  const productPrice = featuredProduct?.basePrice
    ? `₹${Number(featuredProduct.basePrice).toFixed(2)}`
    : "Made Just For You";

  // Count fulfilled orders, excluding orders deleted by either side.
  const completedOrders = await prisma.order
    .count({
      where: {
        status: {
          in: ["DELIVERED", "COMPLETED"],
        },
        adminDeletedAt: null,
        customerDeletedAt: null,
      },
    })
    .catch(() => 0);

  return (
    <HeroClient
      productUrl={productUrl}
      productName={productName}
      productImage={productImage}
      productPrice={productPrice}
      completedOrders={completedOrders}
    />
  );
}