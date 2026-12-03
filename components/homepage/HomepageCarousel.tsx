
"use client";

import { useRef, type ReactNode } from "react";

type HomepageCarouselProps = {
  children: ReactNode;
  label: string;
};

export default function HomepageCarousel({
  children,
  label,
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
      behavior: "smooth",
    });
  }

  return (
    <div>
      <div className="mb-4 flex justify-end gap-2 sm:mb-5">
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

      <div
        ref={trackRef}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-5 md:gap-6"
      >
        {children}
      </div>
    </div>
  );
}
