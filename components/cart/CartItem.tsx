"use client";

import Image from "next/image";
import { Trash2 } from "lucide-react";
import QuantitySelector from "./QuantitySelector";
import {
  formatCartPrice,
  getCartItemUnitPrice,
  type CartPageItem,
} from "./cart-types";

type Props = {
  item: CartPageItem;
  onIncrease: () => void;
  onDecrease: () => void;
  onRemove: () => void;
};

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=500&auto=format&fit=crop&q=60";

function formatFieldLabel(key: string) {
  return key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]/g, " ")
    .replace(/^./, (character) => character.toUpperCase());
}

function getCustomizationDetails(item: CartPageItem) {
  const customizations = item.customizations;
  if (!customizations) return [];

  const hasPhotoList = Array.isArray(customizations.photos);

  return Object.entries(customizations).flatMap(([key, value]) => {
    if (value == null || value === "") return [];

    if (/photo|image/i.test(key)) {
      if (hasPhotoList && ["customPhotoUrl", "photo_upload"].includes(key)) {
        return [];
      }

      const count = Array.isArray(value)
        ? value.filter(Boolean).length
        : 1;
      return count
        ? [{ label: "Photos", value: `${count} added` }]
        : [];
    }

    const text = Array.isArray(value)
      ? value
          .filter(
            (entry): entry is string | number =>
              typeof entry === "string" || typeof entry === "number"
          )
          .join(", ")
      : typeof value === "string" || typeof value === "number"
        ? String(value)
        : "";

    if (!text) return [];

    const fieldLabel =
      item.product?.customFields?.find((field) => field.id === key)?.label;
    return [{ label: fieldLabel || formatFieldLabel(key), value: text }];
  });
}

export default function CartItem({
  item,
  onIncrease,
  onDecrease,
  onRemove,
}: Props) {
  const productName = item.product?.name || "Custom item";
  const unitPrice = getCartItemUnitPrice(item);
  const customizations = getCustomizationDetails(item);
  const itemTotal = unitPrice * item.quantity;

  return (
    <article className="group rounded-3xl border border-[#E8E1DA] bg-white p-4 shadow-[0_8px_24px_rgba(46,34,25,0.045)] transition duration-200 hover:border-[#D9CEC5] hover:shadow-[0_12px_30px_rgba(46,34,25,0.07)] sm:p-5">
      <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-4 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-5">
        <div className="relative aspect-square overflow-hidden rounded-2xl bg-[#F4EFE9]">
          <Image
            src={item.product?.imageUrl || FALLBACK_IMAGE}
            alt={productName}
            fill
            unoptimized
            sizes="(max-width: 640px) 88px, 120px"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transform-none"
          />
        </div>

        <div className="flex min-w-0 flex-col">
          <div className="flex min-w-0 items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="line-clamp-2 font-serif text-base font-semibold leading-6 text-[#2B211D] sm:text-lg">
                {productName}
              </h3>
              {item.productSizeVariant?.size && (
                <span className="mt-2 inline-flex rounded-full border border-[#EAE2DA] bg-[#FDFBF7] px-2.5 py-1 text-[11px] font-medium text-[#62564E]">
                  Size: {item.productSizeVariant.size}
                </span>
              )}
              {item.variantIssue && (
                <p role="status" className="mt-2 text-xs font-medium text-red-700">
                  {item.variantIssue} Remove this item to continue.
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={onRemove}
              aria-label={`Remove ${productName} from cart`}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#9A8D83] transition-colors hover:bg-[#FBF0EC] hover:text-[#A34032] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A8785E]"
            >
              <Trash2 aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>

          <p className="mt-2 text-xs text-[#83776F]">
            {formatCartPrice(unitPrice)} each
          </p>

          {customizations.length > 0 && (
            <div className="mt-3 rounded-xl bg-[#F8F5F0] px-3 py-2.5">
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8A7B70]">
                Personalization
              </p>
              <dl className="space-y-1">
                {customizations.slice(0, 3).map((detail) => (
                  <div
                    key={`${detail.label}-${detail.value}`}
                    className="flex min-w-0 gap-2 text-xs leading-5"
                  >
                    <dt className="shrink-0 text-[#91857C]">
                      {detail.label}:
                    </dt>
                    <dd className="line-clamp-1 min-w-0 text-[#51453E]">
                      {detail.value}
                    </dd>
                  </div>
                ))}
                {customizations.length > 3 && (
                  <p className="text-[11px] text-[#91857C]">
                    +{customizations.length - 3} more
                  </p>
                )}
              </dl>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-[#F0EAE4] pt-3 sm:mt-auto sm:pt-4">
            <div>
              <p className="mb-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-[#91857C]">
                Quantity
              </p>
              <QuantitySelector
                itemName={productName}
                quantity={item.quantity}
                onIncrease={onIncrease}
                onDecrease={onDecrease}
                disabled={Boolean(item.variantIssue)}
              />
            </div>

            <div className="text-right">
              <p className="text-[10px] text-[#91857C]">Item total</p>
              <p className="mt-0.5 text-base font-semibold tabular-nums text-[#2B211D] sm:text-lg">
                {formatCartPrice(itemTotal)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}