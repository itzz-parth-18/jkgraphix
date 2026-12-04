
"use client";

import Link from "next/link";
import { useRef, type ReactNode } from "react";

type HomepageCarouselHeader = {
  eyebrow: string;
  title: string;
  description: string;
  href: string;
  linkLabel: string;
};

type HomepageCarouselProps = {
  children: ReactNode;
  label: string;
  header?: HomepageCarouselHeader;
};

export default function HomepageCarousel({
  children,
  label,
  header,
}: HomepageCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  function scroll(direction: "previous" | "next") {
    const track = trackRef.current;
    if (!track) return;

    const card = track.firstElementChild as HTMLElement | null;
    const gap = Number.parseFloat(
      getComputedStyle(track).columnGap || "0"
    );

    const distance = card
      ? card.getBoundingClientRect().width + gap
      : track.clientWidth;

    const cardsToScroll = window.innerWidth >= 768 ? 2 : 1;

    track.scrollBy({
      left:
        (direction === "next" ? 1 : -1) *
        distance *
        cardsToScroll,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }

  const controls = (
    <div className="flex shrink-0 gap-2">
      <button
        type="button"
        aria-label={`Scroll ${label} backward`}
        onClick={() => scroll("previous")}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D8C9BC] bg-[#FFFEFC] text-[#28211D] shadow-sm transition duration-300 hover:border-[#28211D] hover:bg-[#28211D] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98C70] focus-visible:ring-offset-2"
      >
        <span aria-hidden="true">←</span>
      </button>

      <button
        type="button"
        aria-label={`Scroll ${label} forward`}
        onClick={() => scroll("next")}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D8C9BC] bg-[#FFFEFC] text-[#28211D] shadow-sm transition duration-300 hover:border-[#28211D] hover:bg-[#28211D] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B98C70] focus-visible:ring-offset-2"
      >
        <span aria-hidden="true">→</span>
      </button>
    </div>
  );

  return (
    <div>
      {header ? (
        <div className="mb-4 flex items-end justify-between gap-4 sm:mb-5">
          <div className="min-w-0 max-w-2xl">
            <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.28em] text-[#A8785E] sm:text-xs">
              {header.eyebrow}
            </p>

            <h2 className="font-serif text-3xl font-semibold tracking-tight text-[#211A16] sm:text-4xl md:text-[2.7rem]">
              {header.title}
            </h2>

            <p className="mt-3 text-sm leading-6 text-[#74665D] sm:text-base">
              {header.description}
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-end gap-3">
            <Link
              href={header.href}
              className="group mb-1 inline-flex items-center gap-2 border-b border-[#A8785E] pb-1 text-xs font-semibold text-[#7C5744] transition hover:border-[#211A16] hover:text-[#211A16] sm:text-sm"
            >
              {header.linkLabel}
              <span className="transition-transform group-hover:translate-x-1">
                →
              </span>
            </Link>
            {controls}
          </div>
        </div>
      ) : (
        <div className="mb-4 flex justify-end sm:mb-5">{controls}</div>
      )}

      <div
        ref={trackRef}
        className="flex snap-x snap-mandatory items-stretch gap-3 overflow-x-auto scroll-smooth pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden motion-reduce:scroll-auto sm:gap-4 md:gap-5"
      >
        {children}
      </div>
    </div>
  );
}
