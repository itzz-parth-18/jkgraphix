
"use client";

import { X, ArrowRight } from "lucide-react";
import Link from "next/link";

export default function CustomizeModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-3 backdrop-blur-sm sm:p-4">
      <div className="relative w-full max-w-lg rounded-2xl bg-[#F9F6F2] p-5 shadow-2xl animate-in fade-in zoom-in duration-200 sm:rounded-3xl sm:p-8">
        <button
          onClick={onClose}
          aria-label="Close customization options"
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-black/5 sm:right-4 sm:top-4 sm:h-10 sm:w-10"
        >
          <X className="h-5 w-5 sm:h-6 sm:w-6" />
        </button>

        <div className="space-y-5 pt-2 text-center sm:space-y-6 sm:pt-0">
          <div className="px-5 sm:px-8">
            <h2 className="font-serif text-2xl font-bold leading-tight text-[#1F1816] sm:text-3xl">
              Make Something Personal
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-[#6E625C] sm:text-base">
              Explore our collection of personalised gifts and custom
              creations. Each product will guide you through its
              customisation process.
            </p>
          </div>

          <Link
            href="/shop"
            onClick={onClose}
            className="group flex w-full items-center justify-center gap-2 rounded-xl bg-[#1F1816] px-6 py-4 text-sm font-semibold text-white transition-colors hover:bg-[#3A2D28] sm:rounded-2xl"
          >
            Explore Collection
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </div>
  );
}
