
"use client";

import { useRouter } from "next/navigation";
import { useState, type MouseEvent } from "react";
import type { CartItem } from "@/components/CartDrawer";
import { notifyCartChanged } from "@/components/cart/CartUIProvider";

type Variant = {
  id: string;
  size: string;
  price: number;
};

type Props = {
  productId: string;
  name: string;
  imageUrl?: string | null;
  slug: string;
  price: number | null;
  hasSizeVariants: boolean;
  sizeVariants: Variant[];
  customizationMode: "QUICK" | "FULL" | "NONE";
};

const formatExactPrice = (amount: number) =>
  `₹${amount.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

export default function ProductCardActions({
  productId,
  name,
  imageUrl,
  slug,
  price,
  hasSizeVariants,
  sizeVariants,
  customizationMode,
}: Props) {
  const router = useRouter();
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [addError, setAddError] = useState("");

  // For QUICK and FULL modes, always require product detail
  // For NONE mode (ready-to-sell), allow direct Add to Cart if no variants or variant selected
  const forcesProductDetail = customizationMode !== "NONE";

  const selectedPrice = hasSizeVariants
    ? selectedVariant?.price ?? null
    : price;
  const unavailable = hasSizeVariants && sizeVariants.length === 0;

  const handleAddToCart = async (
    event: MouseEvent<HTMLButtonElement>
  ) => {
    event.preventDefault();

    // QUICK and FULL modes always require product detail page
    if (forcesProductDetail) {
      const selectedVariantQuery = selectedVariant
        ? `?variantId=${encodeURIComponent(selectedVariant.id)}`
        : "";
      router.push(`/shop/${slug}${selectedVariantQuery}`);
      return;
    }

    // NONE mode: allow direct Add to Cart
    if (
      isAdding ||
      unavailable ||
      (hasSizeVariants && !selectedVariant)
    ) {
      return;
    }

    const pendingItem = {
      productId,
      quantity: 1,
      customizations: {},
      variantId: selectedVariant?.id ?? null,
    };

    setIsAdding(true);
    setAddError("");

    try {
      const response = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pendingItem),
      });

      if (response.status === 401) {
        localStorage.setItem(
          "pending_cart_item",
          JSON.stringify(pendingItem)
        );
        window.location.href =
          "/login?callbackUrl=" +
          encodeURIComponent(window.location.pathname + window.location.search);
        return;
      }

      if (!response.ok) {
        let message = "Unable to add this product to your cart.";
        try {
          const errorData = await response.json();
          if (typeof errorData.error === "string") {
            message = errorData.error;
          }
        } catch (error) {
          console.error("Could not read the cart error response.", error);
        }
        setAddError(message);
        return;
      }

      let addedItem: CartItem | undefined;
      try {
        const savedItem: unknown = await response.json();
        if (
          savedItem &&
          typeof savedItem === "object" &&
          "id" in savedItem &&
          typeof savedItem.id === "string" &&
          "quantity" in savedItem &&
          typeof savedItem.quantity === "number"
        ) {
          addedItem = {
            id: savedItem.id,
            productId,
            name,
            price: Number(selectedPrice ?? 0),
            quantity: savedItem.quantity,
            image: imageUrl ?? "",
            selectedSize: selectedVariant?.size ?? null,
            customizations: {},
          };
        }
      } catch (error) {
        console.error("Could not read the saved cart item.", error);
      }

      setAdded(true);
      notifyCartChanged({ countDelta: 1, openDrawer: true, addedItem });
      window.setTimeout(() => setAdded(false), 1800);
    } catch (error) {
      console.error("Failed to add product to cart.", error);
      setAddError("Could not add this product. Please try again.");
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div className="pointer-events-auto pt-1">
      {hasSizeVariants && sizeVariants.length > 0 && (
        <div className="relative z-20 mb-1.5 flex flex-wrap gap-1.5 pointer-events-auto">
          {sizeVariants.map((variant) => (
            <button
              key={variant.id}
              type="button"
              aria-pressed={selectedVariant?.id === variant.id}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                setSelectedVariant(variant);
                setAdded(false);
                setAddError("");
              }}
              className={`pointer-events-auto min-h-8 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                selectedVariant?.id === variant.id
                  ? "border-[#1F1816] bg-[#1F1816] text-white"
                  : "border-[#D9CEC5] bg-white text-[#1F1816] hover:border-[#A8785E]"
              }`}
            >
              {variant.size}
            </button>
          ))}
        </div>
      )}

      {hasSizeVariants && (
        <p className="mb-1.5 text-sm font-bold text-[#1F1816]">
          {unavailable
            ? "Unavailable"
            : selectedVariant
              ? formatExactPrice(selectedVariant.price)
              : `From ${formatExactPrice(price ?? 0)}`}
        </p>
      )}

      {unavailable && (
        <p className="mb-1.5 text-xs font-medium text-red-600">
          No sizes currently available.
        </p>
      )}

      <button
        type="button"
        onClick={handleAddToCart}
        disabled={
          isAdding ||
          unavailable ||
          (!forcesProductDetail && hasSizeVariants && !selectedVariant)
        }
        className="flex min-h-10 w-full items-center justify-center rounded-lg bg-[#1F1816] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#322724] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
      >
        {isAdding
          ? "Adding..."
          : added
            ? "Added to Cart"
            : forcesProductDetail
              ? customizationMode === "QUICK"
                ? `Customize to Add${
                    selectedVariant
                      ? ` · ${formatExactPrice(selectedVariant.price)}`
                      : ""
                  }`
                : `Create Your Design${
                    selectedVariant
                      ? ` · ${formatExactPrice(selectedVariant.price)}`
                      : ""
                  }`
              : unavailable
                ? "Unavailable"
                : hasSizeVariants && !selectedVariant
                  ? "Select a Size"
                  : `Add to Cart · ${formatExactPrice(selectedPrice ?? 0)}`}
      </button>

      {addError && (
        <p role="alert" className="mt-2 text-xs text-red-600">
          {addError}
        </p>
      )}
    </div>
  );
}
