import { getCustomerId } from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";
import { getLowestActiveVariantPrice } from "@/lib/product-variant-pricing";
import { redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import ProductCardActions from "@/components/shop/ProductCardActions";
import WishlistButton from "@/components/customer/WishlistButton";

export default async function WishlistPage() {
  const userId = await getCustomerId();
  if (!userId) redirect("/login");
  const entries = await prisma.wishlistEntry.findMany({
    where: { userId },
    include: { product: { include: { sizeVariants: { orderBy: { sortOrder: "asc" } }, customFields: { select: { isRequired: true } } } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A67966]">Your account</p>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-[#1F1816]">Wishlist</h1>
      <p className="mt-2 text-sm text-[#6E625C]">Your saved products, ready when you are.</p>
      {entries.length === 0 ? <div className="mt-6 rounded-2xl border border-[#EFE8E2] bg-white p-8 text-center"><p className="text-[#6E625C]">Your wishlist is empty.</p><Link href="/shop" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-[#1F1816] px-5 text-sm font-semibold text-white">Explore the shop</Link></div> :
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{entries.map(({ product }) => {
          const hasSizeVariants = product.sizeVariants.length > 0;
          const variants = product.sizeVariants.filter((variant) => variant.isActive).map((variant) => ({ id: variant.id, size: variant.size, price: Number(variant.price) }));
          const price = hasSizeVariants ? getLowestActiveVariantPrice(product.sizeVariants.map((variant) => ({ isActive: variant.isActive, price: Number(variant.price) }))) : product.basePrice;
          const available = product.status === "PUBLISHED" && (!hasSizeVariants || variants.length > 0);
          return <article key={product.id} className="min-w-0 rounded-2xl border border-[#EFE8E2] bg-white p-4">
            <div className="relative aspect-square overflow-hidden rounded-xl bg-[#F9F6F2]">{product.imageUrl && <Image src={product.imageUrl} alt={product.name} fill unoptimized className="object-cover" sizes="(max-width: 640px) 90vw, 300px" />}</div>
            <h2 className="mt-4 break-words font-semibold text-[#1F1816]">{product.name}</h2>
            <p className="mt-1 text-sm text-[#6E625C]">{available ? (hasSizeVariants ? `From ₹${Number(price).toFixed(2)}` : `₹${Number(price).toFixed(2)}`) : "Currently unavailable"}</p>
            {available && <><Link href={`/shop/${product.slug}`} className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-[#805C4E]">View product &rarr;</Link><ProductCardActions productId={product.id} name={product.name} slug={product.slug} imageUrl={product.imageUrl} price={price} hasSizeVariants={hasSizeVariants} sizeVariants={variants} customizationMode={product.customizationMode} requiresCustomization={product.customFields.some((field) => field.isRequired)} /></>}
            <div className="mt-3"><WishlistButton productId={product.id} productName={product.name} text /></div>
          </article>;
        })}</div>}
    </div>
  );
}
