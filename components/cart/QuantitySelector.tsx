"use client";

import { Minus, Plus } from "lucide-react";

type Props = {
  itemName: string;
  quantity: number;
  onDecrease: () => void;
  onIncrease: () => void;
  disabled?: boolean;
};

export default function QuantitySelector({
  itemName,
  quantity,
  onDecrease,
  onIncrease,
  disabled = false,
}: Props) {
  return (
    <div className="inline-flex h-11 items-center rounded-full border border-[#E5DDD5] bg-[#FDFBF7]">
      <button
        type="button"
        onClick={onDecrease}
        aria-label={`Decrease ${itemName} quantity`}
        disabled={disabled || quantity <= 1}
        className="flex h-11 w-11 items-center justify-center rounded-full text-[#62564E] transition-colors hover:bg-[#F3E9E1] hover:text-[#241C18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#A8785E] disabled:cursor-not-allowed disabled:opacity-35"
      >
        <Minus aria-hidden="true" className="h-4 w-4" />
      </button>

      <span
        aria-live="polite"
        aria-atomic="true"
        className="min-w-8 text-center text-sm font-semibold tabular-nums text-[#352A25]"
      >
        {quantity}
      </span>

      <button
        type="button"
        onClick={onIncrease}
        aria-label={`Increase ${itemName} quantity`}
        disabled={disabled}
        className="flex h-11 w-11 items-center justify-center rounded-full text-[#62564E] transition-colors hover:bg-[#F3E9E1] hover:text-[#241C18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#A8785E] disabled:cursor-not-allowed disabled:opacity-35"
      >
        <Plus aria-hidden="true" className="h-4 w-4" />
      </button>
    </div>
  );
}