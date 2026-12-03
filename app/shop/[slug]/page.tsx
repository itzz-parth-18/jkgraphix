import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import ProductDetailClient from "@/components/product/ProductDetailClient";
import type { Metadata } from "next";
import {
  getLowestActiveVariantPrice,
  getMaximumActiveVariantDiscount,
} from "@/lib/product-variant-pricing";

type Props = {
  params: Promise<{
    slug: string;
  }>;
  searchParams: Promise<{ variantId?: string }>;
};

type ProductSizeVariantRecord = {
  id: string;
  size: string;
  price: number | string;
  originalPrice: number | string | null;
  isActive: boolean;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;

  const product = await (prisma as any).product.findUnique({
    where: { slug },
    select: { name: true, description: true, imageUrl: true },
  }).catch(() => null);

  if (!product) {
    return {
      title: "Product Not Found",
      description: "The requested product could not be found.",
    };
  }

  const imageUrl = product.imageUrl || "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=500&auto=format&fit=crop&q=60";

  return {
    title: product.name,
    description: product.description || `Buy ${product.name} custom crafted by JK Graphix.`,
    openGraph: {
      title: `${product.name} | JK Graphix`,
      description: product.description || `Buy ${product.name} custom crafted by JK Graphix.`,
      url: `/shop/${slug}`,
      images: [
        {
          url: imageUrl,
          alt: product.name,
        },
      ],
    },
  };
}

export default async function ProductPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { variantId } = await searchParams;

  const product = await (prisma as any).product.findUnique({
    where: {
      slug,
    },
    include: {
      customFields: {
        orderBy: {
          sortOrder: "asc",
        },
      },
      sizeVariants: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      },
    },
  });


  if (!product) {
    notFound();
  }

  const relatedProducts = await (prisma as any).product.findMany({
    where: {
      status: "PUBLISHED",
      id: {
        not: product.id,
      },
    },
    take: 5,
    orderBy: {
      createdAt: "desc",
    },
    include: {
      sizeVariants: {
        select: {
          price: true,
          originalPrice: true,
          isActive: true,
        },
      },
    },
  });

  const serializedProduct = {
    ...product,
    basePrice: Number(product.basePrice),
    hasSizeVariants: product.sizeVariants.length > 0,
    sizeVariants: (product.sizeVariants as ProductSizeVariantRecord[])
      .filter((variant) => variant.isActive)
      .map((variant) => ({
        ...variant,
        price: Number(variant.price),
        originalPrice:
          variant.originalPrice == null
            ? null
            : Number(variant.originalPrice),
      })),
  };

  const serializedRelatedProducts = relatedProducts.map((item: any) => {
    const { sizeVariants: relatedSizeVariants, ...relatedProduct } = item;
    const hasSizeVariants = relatedSizeVariants.length > 0;

    return {
      ...relatedProduct,
      basePrice: Number(item.basePrice),
      hasSizeVariants,
      startingPrice: hasSizeVariants
        ? getLowestActiveVariantPrice(relatedSizeVariants)
        : Number(item.basePrice),
      maxVariantDiscountPercentage:
        getMaximumActiveVariantDiscount(relatedSizeVariants),
    };
  });

  const activeSizePrices = (product.sizeVariants as ProductSizeVariantRecord[])
    .filter((variant) => variant.isActive)
    .map((variant) => Number(variant.price));
  const hasAvailableOffer =
    product.sizeVariants.length === 0 || activeSizePrices.length > 0;

  const productJsonLd = {
    "@context": "https://schema.org/",
    "@type": "Product",
    "name": product.name,
    "image": product.imageUrl || "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=500&auto=format&fit=crop&q=60",
    "description": product.description || `Custom printed ${product.name} by JK Graphix.`,
    "offers": {
      "@type": "Offer",
      "priceCurrency": "INR",
      "price": hasAvailableOffer
        ? activeSizePrices.length > 0
          ? Math.min(...activeSizePrices)
          : Number(product.basePrice)
        : undefined,
      "availability": hasAvailableOffer
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <ProductDetailClient
        key={product.id}
        product={serializedProduct}
        relatedProducts={serializedRelatedProducts}
        initialVariantId={variantId}
      />
    </>
  );
}