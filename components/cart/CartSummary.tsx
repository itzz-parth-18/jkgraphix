import Link from "next/link";
import { ArrowRight, CheckCircle2, LockKeyhole, Truck } from "lucide-react";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/shipping";
import { formatCartPrice } from "./cart-types";

type Props = {
  itemCount: number;
  total: number;
  isAuthenticated: boolean;
  hasUnavailableItems: boolean;
};

export default function CartSummary({
  itemCount,
  total,
  isAuthenticated,
  hasUnavailableItems,
}: Props) {
  const amountUntilFreeShipping = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD - total
  );
  const hasFreeShipping = amountUntilFreeShipping === 0;
  const shippingProgress = Math.min(
    100,
    (total / FREE_SHIPPING_THRESHOLD) * 100
  );

  return (
    <div className="rounded-3xl border border-[#E6DED6] bg-white p-4 pr-16 shadow-[0_12px_36px_rgba(46,34,25,0.07)] sm:p-6">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#A8785E]">
            Almost yours
          </p>
          <h2 className="mt-1 font-serif text-xl font-semibold text-[#241C18]">
            Order summary
          </h2>
        </div>
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#F4ECE5] text-[#8A614B]">
          <LockKeyhole aria-hidden="true" className="h-4 w-4" />
        </span>
      </div>

      <section
        aria-label="Free shipping progress"
        className={`rounded-2xl border p-4 ${
          hasFreeShipping
            ? "border-[#D5E0D0] bg-[#F0F5EE]"
            : "border-[#EAE2DA] bg-[#FDFBF7]"
        }`}
      >
        <div className="flex items-start gap-3">
          <span
            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
              hasFreeShipping
                ? "bg-[#DFEBDD] text-[#42684A]"
                : "bg-[#F4ECE5] text-[#8A614B]"
            }`}
          >
            {hasFreeShipping ? (
              <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
            ) : (
              <Truck aria-hidden="true" className="h-4 w-4" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p
              aria-live="polite"
              className={`text-sm font-semibold ${
                hasFreeShipping ? "text-[#355B3D]" : "text-[#382C25]"
              }`}
            >
              {hasFreeShipping
                ? "Free shipping unlocked"
                : `Add ${formatCartPrice(amountUntilFreeShipping)} to unlock free shipping`}
            </p>
            <p className="mt-1 text-xs text-[#83776F]">
              On orders of {formatCartPrice(FREE_SHIPPING_THRESHOLD)} or more
            </p>
          </div>
        </div>
        <div
          role="progressbar"
          aria-label="Free shipping progress"
          aria-valuemin={0}
          aria-valuemax={FREE_SHIPPING_THRESHOLD}
          aria-valuenow={Math.min(total, FREE_SHIPPING_THRESHOLD)}
          aria-valuetext={
            hasFreeShipping
              ? "Free shipping unlocked"
              : `${formatCartPrice(amountUntilFreeShipping)} remaining`
          }
          className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#EAE5DF]"
        >
          <div
            className={`h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none ${
              hasFreeShipping ? "bg-[#65856A]" : "bg-[#A8785E]"
            }`}
            style={{ width: `${shippingProgress}%` }}
          />
        </div>
      </section>

      <div className="mt-6 space-y-3 text-sm">
        <div className="flex justify-between gap-4">
          <span className="text-[#766A62]">
            Items ({itemCount})
          </span>
          <span className="font-medium tabular-nums text-[#382C25]">
            {formatCartPrice(total)}
          </span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-[#766A62]">Shipping</span>
          <span
            className={`text-right font-medium ${
              hasFreeShipping ? "text-[#42684A]" : "text-[#62564E]"
            }`}
          >
            {hasFreeShipping ? "Free" : "Calculated at checkout"}
          </span>
        </div>
      </div>

      <div className="my-5 border-t border-dashed border-[#E5DDD5]" />

      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[#2B211D]">
            {hasFreeShipping ? "Order total" : "Due at checkout"}
          </p>
          {!hasFreeShipping && (
            <p className="mt-1 text-[11px] leading-4 text-[#83776F]">
              Final delivery charge is confirmed with your PIN code.
            </p>
          )}
        </div>
        <p className="text-right text-base font-semibold tabular-nums text-[#2B211D]">
          {hasFreeShipping
            ? formatCartPrice(total)
            : `${formatCartPrice(total)} + delivery`}
        </p>
      </div>

      {hasUnavailableItems ? (
        <div className="mt-6">
          <p role="alert" className="mb-3 text-sm text-red-700">Remove unavailable items before checkout.</p>
          <button type="button" disabled className="flex min-h-12 w-full items-center justify-center rounded-full bg-[#A9A19B] px-5 py-3 text-sm font-semibold text-white">
            Proceed to checkout
          </button>
        </div>
      ) : <Link
        href={
          isAuthenticated
            ? "/checkout"
            : "/login?callbackUrl=/checkout"
        }
        className="mt-6 flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#2C221E] px-5 py-3 text-sm font-semibold text-[#FDFBF7] shadow-[0_8px_20px_rgba(44,34,30,0.16)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#1E1714] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A8785E] focus-visible:ring-offset-2 active:scale-[0.99] motion-reduce:transform-none"
      >
        <LockKeyhole aria-hidden="true" className="h-4 w-4" />
        Proceed to checkout
        <ArrowRight aria-hidden="true" className="h-4 w-4" />
      </Link>}

      <p className="mt-3 text-center text-[11px] leading-5 text-[#91857C]">
        Secure checkout · Delivery confirmed at checkout
      </p>

      <Link
        href="/shop"
        className="mt-4 flex min-h-11 items-center justify-center rounded-full border border-[#E5DDD5] px-5 py-2.5 text-sm font-medium text-[#62564E] transition-colors hover:bg-[#FDFBF7] hover:text-[#241C18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A8785E]"
      >
        Continue shopping
      </Link>
    </div>
  );
}