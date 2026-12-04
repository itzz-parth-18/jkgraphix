import Link from "next/link";
import { ArrowRight, ShoppingBag } from "lucide-react";

export default function EmptyCart() {
  return (
    <section className="relative isolate flex min-h-[25rem] flex-col items-center justify-center overflow-hidden rounded-[2rem] border border-[#E8E1DA] bg-white px-6 py-14 text-center shadow-[0_12px_36px_rgba(46,34,25,0.055)] sm:px-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-24 -z-10 h-64 w-64 rounded-full bg-[#F4ECE5] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -left-20 -z-10 h-64 w-64 rounded-full bg-[#F3F0E9] blur-3xl"
      />

      <p className="mb-5 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#A8785E]">
        A little room for something lovely
      </p>
      <div className="flex h-24 w-24 items-center justify-center rounded-full border border-[#EAE2DA] bg-[#FDFBF7] text-[#8A614B] shadow-[0_8px_24px_rgba(46,34,25,0.06)]">
        <ShoppingBag aria-hidden="true" className="h-9 w-9" />
      </div>

      <h2 className="mt-7 max-w-lg font-serif text-3xl font-semibold leading-tight tracking-tight text-[#241C18] sm:text-4xl">
        Your cart is waiting for something special.
      </h2>
      <p className="mt-4 max-w-md text-sm leading-6 text-[#786C66] sm:text-base">
        Find a thoughtful keepsake, make it your own, and it’ll be right here
        when you’re ready.
      </p>

      <Link
        href="/shop"
        className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#2C221E] px-6 py-3 text-sm font-semibold text-[#FDFBF7] shadow-[0_8px_20px_rgba(44,34,30,0.16)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#1E1714] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A8785E] focus-visible:ring-offset-2 motion-reduce:transform-none"
      >
        Explore collection
        <ArrowRight aria-hidden="true" className="h-4 w-4" />
      </Link>
    </section>
  );
}