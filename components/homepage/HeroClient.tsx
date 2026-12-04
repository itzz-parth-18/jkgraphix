
"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Sparkles, CheckCircle2, Star } from "lucide-react";
import CustomizeModal from "./CustomizeModal";
import CompletedOrdersCounter from "@/components/shared/CompletedOrdersCounter";
import { useStoreSettings } from "@/components/providers/StoreSettingsProvider";
import type { HomepageContent } from "@/lib/homepage-content";

type Photo = HomepageContent["photos"][number];
type Props = Pick<HomepageContent, "photos" | "rating">;

function PhotoRow({ photos, reverse = false }: { photos: Photo[]; reverse?: boolean }) {
  const copies = Math.max(1, Math.ceil(6 / photos.length));
  const images = Array.from({ length: copies * 2 }, () => photos).flat();

  return (
    <div className="overflow-hidden">
      <div
        className={`jk-photo-track ${reverse ? "jk-photo-reverse" : ""}`}
      >
        {images.map((photo, index) => (
          <div
            key={`${photo.id}-${index}`}
            aria-hidden={reverse || index >= photos.length}
            className="relative h-28 w-36 shrink-0 overflow-hidden rounded-xl sm:h-40 sm:w-52 sm:rounded-2xl lg:h-48 lg:w-64"
          >
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              unoptimized
              sizes="(max-width: 640px) 144px, 256px"
              className="object-cover transition-transform duration-700 hover:scale-110"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function HeroClient({ photos, rating }: Props) {
  const { COMPLETED_ORDERS_COUNT } = useStoreSettings();
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <section className="relative overflow-hidden bg-[#F7F3EC] pb-12 pt-8 sm:pb-16 sm:pt-10 lg:pb-20">

        {/* Social Proof Counter */}
        <div className="mx-auto mb-6 flex flex-col items-center px-4 text-center sm:mb-8">
          <div className="mb-2 flex items-center gap-2 text-[#D97736]">
            <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] sm:text-xs">
              Our Growing Journey
            </span>
          </div>

          <div className="text-5xl font-extrabold leading-none tracking-tight text-[#211A16] sm:text-6xl lg:text-7xl">
            <CompletedOrdersCounter
              count={Number(COMPLETED_ORDERS_COUNT)}
              startOnView={false}
            />
          </div>

          <p className="mt-2 text-sm font-bold tracking-wide text-[#514438] sm:text-base">
            Orders Successfully Completed
          </p>

          <p className="mt-1 text-xs text-[#998A7B] sm:text-sm">
            Every order adds to our story.
          </p>
          <a href="#customer-testimonials" aria-label={rating.average === null ? "No ratings yet" : `Overall rating ${rating.average.toFixed(1)} out of 5 from ${rating.total} ${rating.total === 1 ? "review" : "reviews"}`} className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#E6D8C7] bg-white/80 px-3 py-1.5 text-sm font-semibold text-[#514438]">
            <Star className="h-4 w-4 fill-[#E6AB42] text-[#E6AB42]" aria-hidden="true" />
            {rating.average === null ? (
              <span>No ratings yet</span>
            ) : (
              <>
                <span>Overall</span>
                <span>{rating.average.toFixed(1)}</span>
                <span className="font-normal text-[#71665D]">({rating.total} {rating.total === 1 ? "review" : "reviews"})</span>
              </>
            )}
          </a>
        </div>

        {/* Moving Photo Rows */}
        {photos.length > 0 && (
          <div className="space-y-3 sm:space-y-4">
            <PhotoRow photos={photos} />
            <PhotoRow photos={photos} reverse />
          </div>
        )}

        {/* Hero Content */}
        <div className="relative z-10 mx-auto -mt-2 max-w-5xl px-5 pt-10 text-center sm:px-8 sm:pt-14 lg:pt-16">
          <div className="jk-hero-reveal mb-5 inline-flex items-center gap-2 rounded-full border border-[#E6D8C7] bg-white/80 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#514438] shadow-sm sm:text-xs">
            <Sparkles className="h-3.5 w-3.5 text-[#D97736]" />
            Made personal. Made memorable.
          </div>

          <h1 className="jk-hero-reveal mx-auto max-w-4xl font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-[#211A16] sm:text-6xl lg:text-7xl">
            Turn your moments
            <br />
            into{" "}
            <span className="italic text-[#D97736]">
              something lasting.
            </span>
          </h1>

          <p className="jk-hero-reveal mx-auto mt-5 max-w-xl text-sm leading-6 text-[#71665D] sm:mt-6 sm:text-base sm:leading-7">
            From personalised gifts to beautiful prints and wall art,
            discover thoughtful creations made just for you.
          </p>

          <div className="jk-hero-reveal mt-7 flex flex-col justify-center gap-3 sm:mt-9 sm:flex-row">
            <Link
              href="/shop"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#211A16] px-8 py-3 text-sm font-semibold text-white shadow-lg transition duration-300 hover:-translate-y-1 hover:bg-[#3A2D25]"
            >
              Explore Collection
              <ArrowRight className="h-4 w-4" />
            </Link>

            <button
              onClick={() => setIsModalOpen(true)}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#BFA58C] bg-white/70 px-8 py-3 text-sm font-semibold text-[#211A16] transition duration-300 hover:-translate-y-1 hover:bg-white"
            >
              Customize Your Gift
            </button>
          </div>

          <p className="mt-7 text-[10px] font-medium uppercase tracking-[0.18em] text-[#998A7B] sm:text-xs">
            Thoughtfully designed · Made with care
          </p>
        </div>
      </section>

      <CustomizeModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
}
