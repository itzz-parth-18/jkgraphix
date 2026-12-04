"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import HomepageCarousel from "@/components/homepage/HomepageCarousel";
import ScrollReveal from "@/components/shared/ScrollReveal";

type Recommendation = {
  id: string;
  name: string;
  slug: string;
  imageUrl: string;
  categoryName: string | null;
  price: number;
  hasSizeVariants: boolean;
  compareAtPrice: number | null;
};

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=800&auto=format&fit=crop&q=60";

type Props = {
  cartKey: string;
};

function formatPrice(amount: number) {
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function CartRecommendations({ cartKey }: Props) {
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchRecommendations() {
      try {
        const response = await fetch("/api/cart/recommendations", {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Failed to load cart recommendations.");
        }

        const data: Recommendation[] = await response.json();
        setRecommendations(data);
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Failed to load cart recommendations.", error);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchRecommendations();

    return () => controller.abort();
  }, [cartKey]);

  if (!loading && recommendations.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="cart-recommendations-heading"
      className="border-t border-[#E5DDD5] pt-7 sm:pt-8"
    >
    <ScrollReveal>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#A8785E]">
            Picked for your cart
          </p>
          <h2
            id="cart-recommendations-heading"
            className="font-serif text-2xl font-semibold tracking-tight text-[#241C18] sm:text-3xl"
          >
            You may also like
          </h2>
        </div>
        <Link
          href="/shop"
          className="shrink-0 pb-1 text-xs font-semibold text-[#7C5744] underline decoration-[#D8C6B8] underline-offset-4 transition hover:text-[#241C18] sm:text-sm"
        >
          View all
        </Link>
      </div>

      <HomepageCarousel label="recommendations">
        {loading
          ? Array.from({ length: 6 }, (_, index) => (
              <div
                key={index}
                aria-hidden="true"
                className="w-[65%] shrink-0 snap-start overflow-hidden rounded-2xl border border-[#E8E1DA] bg-white sm:w-[42%] md:w-[30%] lg:w-[23%] xl:w-[21%]"
              >
                <div className="aspect-[4/3] animate-pulse bg-[#EEE7E0] motion-reduce:animate-none" />
                <div className="space-y-2 p-3 sm:p-4">
                  <div className="h-3 w-1/3 animate-pulse rounded bg-[#EEE7E0] motion-reduce:animate-none" />
                  <div className="h-4 w-4/5 animate-pulse rounded bg-[#EEE7E0] motion-reduce:animate-none" />
                  <div className="h-4 w-1/2 animate-pulse rounded bg-[#EEE7E0] motion-reduce:animate-none" />
                </div>
              </div>
            ))
          : recommendations.map((item) => {
              const imageUrl = item.imageUrl || FALLBACK_IMAGE;
              const hasDiscount =
                item.compareAtPrice !== null &&
                item.compareAtPrice > item.price;

              return (
                <Link
                  key={item.id}
                  href={`/shop/${item.slug}`}
                  aria-label={`View ${item.name}`}
                  className="group w-[65%] min-w-0 shrink-0 snap-start overflow-hidden rounded-2xl border border-[#E8E1DA] bg-white shadow-[0_8px_24px_-18px_rgba(46,34,25,0.3)] transition duration-300 hover:-translate-y-1 hover:border-[#D5BBA7] hover:shadow-[0_18px_32px_-20px_rgba(46,34,25,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A8785E] focus-visible:ring-offset-2 motion-reduce:transform-none sm:w-[42%] md:w-[30%] lg:w-[23%] xl:w-[21%]"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-[#F0EAE4]">
                    <Image
                      src={imageUrl}
                      alt={item.name}
                      fill
                      sizes="(max-width: 640px) 65vw, (max-width: 768px) 42vw, (max-width: 1024px) 30vw, 23vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transform-none"
                    />
                  </div>
                  <div className="p-3 sm:p-4">
                    {item.categoryName && (
                      <p className="mb-1 truncate text-[9px] font-semibold uppercase tracking-[0.16em] text-[#A58A78]">
                        {item.categoryName}
                      </p>
                    )}
                    <h3 className="line-clamp-2 min-h-10 font-serif text-sm font-semibold leading-5 text-[#2B211D] sm:text-base">
                      {item.name}
                    </h3>
                    <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                      <span className="text-sm font-bold text-[#2B211D] sm:text-base">
                        {item.hasSizeVariants ? "From " : ""}
                        {formatPrice(item.price)}
                      </span>
                      {hasDiscount && (
                        <span className="text-xs text-[#8B817B] line-through">
                          {formatPrice(item.compareAtPrice!)}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
      </HomepageCarousel>
    </ScrollReveal>
    </section>
  );
}
