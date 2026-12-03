
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Sparkles, CheckCircle2 } from "lucide-react";
import CustomizeModal from "./CustomizeModal";

type Props = {
  productUrl: string;
  productName: string;
  productImage: string;
  productPrice: string;
  completedOrders: number;
};

const photos = [
  {
    src: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=600",
    alt: "Decorative wall art",
  },
  {
    src: "https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?w=600",
    alt: "Framed artwork",
  },
  {
    src: "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=600",
    alt: "Beautiful home interior",
  },
  {
    src: "https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=600",
    alt: "Colourful art print",
  },
  {
    src: "https://images.unsplash.com/photo-1577083552431-6e5fd01aa342?w=600",
    alt: "Modern wall artwork",
  },
  {
    src: "https://images.unsplash.com/photo-1503602642458-232111445657?w=600",
    alt: "Minimal interior decor",
  },
  {
    src: "https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?w=600",
    alt: "Creative lifestyle decor",
  },
  {
    src: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=600",
    alt: "Art and creativity",
  },
];

function PhotoRow({ reverse = false }: { reverse?: boolean }) {
  const images = [...photos, ...photos];

  return (
    <div className="overflow-hidden">
      <div
        className={`jk-photo-track ${reverse ? "jk-photo-reverse" : ""}`}
      >
        {images.map((photo, index) => (
          <div
            key={`${photo.alt}-${index}`}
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

function AnimatedCounter() {
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setStarted(true);
      return;
    }

    const timer = window.setTimeout(() => {
      setStarted(true);
    }, 200);

    return () => window.clearTimeout(timer);
  }, []);

  const digits = [
    { final: 1, rounds: 3, duration: 2.4 },
    { final: 0, rounds: 5, duration: 2.7 },
    { final: 0, rounds: 7, duration: 3 },
  ];

  return (
    <span className="inline-flex items-center whitespace-nowrap tabular-nums">
      {digits.map((digit, index) => {
        const finalPosition = digit.rounds * 10 + digit.final;

        return (
          <span
            key={index}
            className="relative inline-block h-[1em] w-[0.62em] overflow-hidden align-bottom"
          >
            <span
              className="absolute left-0 top-0 flex flex-col"
              style={{
                transform: `translateY(-${started ? finalPosition : 0}em)`,
                transition: started
                  ? `transform ${digit.duration}s cubic-bezier(0.12, 0.75, 0.18, 1)`
                  : "none",
              }}
            >
              {Array.from(
                { length: digit.rounds * 10 + 10 },
                (_, number) => (
                  <span
                    key={number}
                    className="flex h-[1em] shrink-0 items-center justify-center leading-none"
                  >
                    {number % 10}
                  </span>
                )
              )}
            </span>
          </span>
        );
      })}

      <span className="ml-1">+</span>
    </span>
  );
}

export default function HeroClient(_props: Props) {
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
            <AnimatedCounter />
          </div>

          <p className="mt-2 text-sm font-bold tracking-wide text-[#514438] sm:text-base">
            Orders Successfully Completed
          </p>

          <p className="mt-1 text-xs text-[#998A7B] sm:text-sm">
            Every order adds to our story.
          </p>
        </div>

        {/* Moving Photo Rows */}
        <div className="space-y-3 sm:space-y-4">
          <PhotoRow />
          <PhotoRow reverse />
        </div>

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
