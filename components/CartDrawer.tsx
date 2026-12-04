"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Check,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/shipping";

export type CartItem = {
  id: string;
  productId?: string;
  name: string;
  price: number;
  basePrice?: number | string | null;
  quantity: number;
  image: string;
  customizations?: Record<string, unknown>;
  selectedSize?: string | null;
  variantIssue?: string | null;
};

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onRemoveItem: (id: string) => void;
  onUpdateQuantity?: (
    id: string,
    newQty: number
  ) => Promise<void> | void;
  isAddingItem?: boolean;
  savingItemIds?: ReadonlySet<string>;
  isRefreshing?: boolean;
  cartLoadError?: string;
  onRetryCart: () => void;
}

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=500&auto=format&fit=crop&q=60";

function formatPrice(amount: number) {
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatCustomizationLabel(key: string) {
  const knownLabels: Record<string, string> = {
    additionalNotes: "Additional notes",
    customMessage: "Custom message",
    customName: "Custom name",
    deliveryDate: "Delivery date",
    whatsapp: "WhatsApp number",
    whatsappNumber: "WhatsApp number",
  };

  if (knownLabels[key]) return knownLabels[key];
  if (/^c[a-z0-9]{20,}$/i.test(key)) return "Custom option";

  return key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]/g, " ")
    .replace(/^./, (character) => character.toUpperCase());
}

function getCustomizationDetails(
  customizations?: Record<string, unknown>
) {
  if (!customizations) return [];

  return Object.entries(customizations).flatMap(([key, value]) => {
    if (value == null || value === "") return [];

    if (/photo|image/i.test(key)) {
      const photoCount = Array.isArray(value)
        ? value.filter(Boolean).length
        : 1;

      return photoCount > 0
        ? [
            {
              label: "Photos",
              value: `${photoCount} uploaded`,
            },
          ]
        : [];
    }

    const textValue = Array.isArray(value)
      ? value
          .filter(
            (entry): entry is string | number =>
              typeof entry === "string" || typeof entry === "number"
          )
          .join(", ")
      : typeof value === "string" || typeof value === "number"
        ? String(value)
        : null;

    return textValue
      ? [{ label: formatCustomizationLabel(key), value: textValue }]
      : [];
  });
}

export default function CartDrawer({
  isOpen,
  onClose,
  items,
  onRemoveItem,
  onUpdateQuantity,
  isAddingItem = false,
  savingItemIds,
  isRefreshing = false,
  cartLoadError = "",
  onRetryCart,
}: CartDrawerProps) {
  const [isMounted, setIsMounted] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(false);
  const drawerRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (isOpen) {
      let visibleFrame = 0;
      const mountFrame = window.requestAnimationFrame(() => {
        setIsMounted(true);
        visibleFrame = window.requestAnimationFrame(() => setIsVisible(true));
      });

      return () => {
        window.cancelAnimationFrame(mountFrame);
        window.cancelAnimationFrame(visibleFrame);
      };
    }

    if (!isMounted) return;

    const hideFrame = window.requestAnimationFrame(() => setIsVisible(false));
    const timeout = window.setTimeout(() => setIsMounted(false), 220);
    return () => {
      window.cancelAnimationFrame(hideFrame);
      window.clearTimeout(timeout);
    };
  }, [isOpen, isMounted]);

  useEffect(() => {
    if (!isMounted) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isMounted]);

  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key !== "Tab") return;

      const focusableElements =
        drawerRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
      const firstElement = focusableElements?.[0];
      const lastElement = focusableElements?.[focusableElements.length - 1];

      if (!firstElement || !lastElement) {
        event.preventDefault();
        drawerRef.current?.focus();
      } else if (
        event.shiftKey &&
        (document.activeElement === firstElement ||
          !drawerRef.current?.contains(document.activeElement))
      ) {
        event.preventDefault();
        lastElement.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === lastElement ||
          !drawerRef.current?.contains(document.activeElement))
      ) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (previouslyFocused?.isConnected) previouslyFocused.focus();
    };
  }, [isOpen]);

  if (!isMounted) return null;

  const subtotal = items.reduce((acc, item) => {
    const itemPrice = Number(
      item.price ?? item.basePrice ?? 0
    );
    const itemQty = Number(item.quantity ?? 1);

    return (
      acc +
      (Number.isNaN(itemPrice) ? 0 : itemPrice) *
        (Number.isNaN(itemQty) ? 1 : itemQty)
    );
  }, 0);
  const itemCount = items.reduce(
    (count, item) => count + Number(item.quantity ?? 1),
    0
  );
  const remainingForFreeShipping = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD - subtotal
  );
  const hasFreeShipping = remainingForFreeShipping === 0;
  const shippingProgress = Math.min(
    100,
    (subtotal / FREE_SHIPPING_THRESHOLD) * 100
  );
  const hasPendingQuantityUpdates = (savingItemIds?.size ?? 0) > 0;
  const hasUnavailableItems = items.some((item) => Boolean(item.variantIssue));
  const checkoutBlocked = hasPendingQuantityUpdates || hasUnavailableItems || isRefreshing || isAddingItem || Boolean(cartLoadError);

  const handleProceedToCheckout = () => {
    if (items.length === 0 || checkoutBlocked) return;

    window.location.href = "/checkout";
  };

  const handleDecrease = (item: CartItem) => {
    if (!onUpdateQuantity || item.quantity <= 1) return;
    void onUpdateQuantity(item.id, item.quantity - 1);
  };

  const handleIncrease = (item: CartItem) => {
    if (!onUpdateQuantity) return;
    void onUpdateQuantity(item.id, item.quantity + 1);
  };

  return (
    <div
      aria-hidden={!isOpen}
      inert={!isOpen}
      className="contents"
    >
      <button
        type="button"
        aria-label="Close cart"
        tabIndex={isOpen ? 0 : -1}
        onClick={onClose}
        className={`fixed inset-0 z-[48] cursor-default bg-[#211A16]/45 backdrop-blur-[2px] transition-opacity duration-200 motion-reduce:transition-none ${
          isVisible ? "opacity-100" : "opacity-0"
        }`}
      />

      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-title"
        tabIndex={-1}
        className={`fixed inset-y-0 right-0 z-[49] flex h-dvh w-full max-w-none flex-col border-l border-[#E8E1DA] bg-[#FDFBF7] shadow-[-18px_0_60px_rgba(35,27,22,0.16)] transition-transform duration-200 ease-out motion-reduce:transition-none sm:w-[min(100vw,30rem)] sm:max-w-[30rem] ${
          isVisible ? "translate-x-0" : "translate-x-full"
        } ${isOpen ? "" : "pointer-events-none"}`}
      >
        <header className="flex shrink-0 items-center justify-between border-b border-[#E9E3DD] px-5 pb-4 pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-7 sm:pb-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F3E9E1] text-[#3A2D25]">
              <ShoppingBag aria-hidden="true" className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2
                  id="cart-drawer-title"
                  className="font-serif text-xl font-semibold tracking-tight text-[#241C18] sm:text-2xl"
                >
                  Your Cart
                </h2>
                <span
                  aria-live="polite"
                  aria-label={`${itemCount} items in cart`}
                  className="inline-flex min-w-6 items-center justify-center rounded-full bg-[#EAE2DA] px-2 py-1 text-[11px] font-semibold tabular-nums text-[#5E5148]"
                >
                  {itemCount}
                </span>
              </div>
              <p className="mt-0.5 text-xs tracking-wide text-[#83776F]">
                Thoughtfully made, just for you
              </p>
            </div>
          </div>

          <div className="ml-3 flex shrink-0 items-center gap-2">
            <Link
              href="/shop"
              onClick={onClose}
              className="hidden rounded-full px-3 py-2 text-xs font-medium text-[#74665D] transition-colors hover:bg-white hover:text-[#241C18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A8785E] sm:inline-flex"
            >
              Continue shopping
            </Link>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Close cart"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E8E1DA] bg-white/70 text-[#5E5148] transition duration-200 hover:rotate-90 hover:bg-white hover:text-[#241C18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A8785E]"
            >
              <X aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 [scrollbar-color:#CFC5BC_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#CFC5BC] [&::-webkit-scrollbar-track]:bg-transparent sm:px-7">
          {items.length === 0 && isAddingItem ? (
            <div
              role="status"
              aria-live="polite"
              className="flex min-h-full flex-col items-center justify-center px-4 py-12 text-center"
            >
              <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-[#EAE2DA] bg-white text-[#A8785E] shadow-[0_8px_24px_rgba(46,34,25,0.06)]">
                <ShoppingBag
                  aria-hidden="true"
                  className="h-8 w-8 animate-pulse motion-reduce:animate-none"
                />
              </div>
              <h3 className="font-serif text-2xl font-semibold leading-snug text-[#241C18]">
                Adding your item…
              </h3>
              <p className="mt-3 max-w-xs text-sm leading-6 text-[#786C66]">
                It’ll be ready in your cart in just a moment.
              </p>
            </div>
          ) : items.length === 0 && cartLoadError ? (
            <div className="flex min-h-full flex-col items-center justify-center px-4 py-12 text-center">
              <p role="alert" className="max-w-xs text-sm text-red-700">{cartLoadError}</p>
              <button
                type="button"
                onClick={onRetryCart}
                disabled={isRefreshing}
                className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-[#2C221E] px-6 text-sm font-semibold text-white disabled:opacity-50"
              >
                {isRefreshing ? "Refreshing cart..." : "Retry"}
              </button>
            </div>
          ) : items.length === 0 && isRefreshing ? (
            <p role="status" className="py-12 text-center text-sm text-[#786C66]">Refreshing cart...</p>
          ) : items.length === 0 ? (
            <div className="flex min-h-full flex-col items-center justify-center px-4 py-12 text-center">
              <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-[#EAE2DA] bg-white text-[#A8785E] shadow-[0_8px_24px_rgba(46,34,25,0.06)]">
                <ShoppingBag aria-hidden="true" className="h-8 w-8" />
              </div>
              <h3 className="max-w-xs font-serif text-2xl font-semibold leading-snug text-[#241C18]">
                Your cart is waiting for something special.
              </h3>
              <p className="mt-3 max-w-xs text-sm leading-6 text-[#786C66]">
                Find a thoughtful keepsake and make it your own.
              </p>
              <Link
                href="/shop"
                onClick={onClose}
                className="mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#2C221E] px-6 py-3 text-sm font-semibold text-[#FDFBF7] shadow-[0_8px_20px_rgba(44,34,30,0.16)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#1E1714] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A8785E] focus-visible:ring-offset-2 motion-reduce:transform-none"
              >
                Explore Collection
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <>
              <section
                aria-label="Free shipping progress"
                className={`mb-5 rounded-2xl border p-4 transition-colors duration-300 ${
                  hasFreeShipping
                    ? "border-[#D5E0D0] bg-[#F0F5EE]"
                    : "border-[#EAE2DA] bg-white"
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
                      <Check aria-hidden="true" className="h-4 w-4" />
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
                        ? "You’ve unlocked FREE SHIPPING!"
                        : `Add ${formatPrice(remainingForFreeShipping)} more to unlock FREE SHIPPING.`}
                    </p>
                    <p className="mt-1 text-xs text-[#83776F]">
                      On orders of {formatPrice(FREE_SHIPPING_THRESHOLD)} or more
                    </p>
                  </div>
                </div>
                <div
                  role="progressbar"
                  aria-label="Free shipping progress"
                  aria-valuemin={0}
                  aria-valuemax={FREE_SHIPPING_THRESHOLD}
                  aria-valuenow={Math.min(subtotal, FREE_SHIPPING_THRESHOLD)}
                  aria-valuetext={
                    hasFreeShipping
                      ? "Free shipping unlocked"
                      : `${formatPrice(remainingForFreeShipping)} remaining`
                  }
                  className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#EAE5DF]"
                >
                  <div
                    className={`h-full rounded-full transition-[width] duration-700 ease-out motion-reduce:transition-none ${
                      hasFreeShipping ? "bg-[#65856A]" : "bg-[#A8785E]"
                    }`}
                    style={{ width: `${shippingProgress}%` }}
                  />
                </div>
              </section>

              <div className="space-y-3">
                {items.map((item) => {
                  const rawPrice = Number(
                    item.price ?? item.basePrice ?? 0
                  );
                  const rawQuantity = Number(item.quantity ?? 1);
                  const itemPrice = Number.isNaN(rawPrice) ? 0 : rawPrice;
                  const itemQuantity = Number.isNaN(rawQuantity)
                    ? 1
                    : rawQuantity;
                  const itemTotal = itemPrice * itemQuantity;
                  const isSaving = savingItemIds?.has(item.id) ?? false;
                  const customizationDetails = getCustomizationDetails(
                    item.customizations
                  );

                  return (
                    <article
                      key={item.id}
                      className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-4 rounded-2xl border border-[#EAE2DA] bg-white p-3.5 shadow-[0_5px_18px_rgba(46,34,25,0.045)] transition duration-200 sm:grid-cols-[6rem_minmax(0,1fr)] sm:p-4"
                    >
                      <Image
                        src={item.image || FALLBACK_IMAGE}
                        alt={item.name}
                        width={96}
                        height={96}
                        unoptimized
                        className="h-[5.5rem] w-[5.5rem] rounded-xl bg-[#F4EFE9] object-cover sm:h-24 sm:w-24"
                      />

                      <div className="flex min-w-0 flex-col">
                        <div className="flex min-w-0 items-start justify-between gap-2">
                          <h3 className="line-clamp-2 min-w-0 font-serif text-sm font-semibold leading-5 text-[#2B211D] sm:text-base">
                            {item.name}
                          </h3>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.id)}
                            disabled={isSaving}
                            aria-label={`Remove ${item.name}`}
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#9A8D83] transition-colors hover:bg-[#FBF0EC] hover:text-[#A34032] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A8785E] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Trash2 aria-hidden="true" className="h-4 w-4" />
                          </button>
                        </div>

                        {item.selectedSize && (
                          <p className="mt-1 text-xs text-[#766A62]">
                            Size:{" "}
                            <span className="font-medium text-[#51453E]">
                              {item.selectedSize}
                            </span>
                          </p>
                        )}
                        {item.variantIssue && (
                          <p role="status" className="mt-2 text-xs font-medium text-red-700">
                            {item.variantIssue} Remove this item to continue.
                          </p>
                        )}

                        {customizationDetails.length > 0 && (
                          <dl className="mt-2 space-y-1">
                            {customizationDetails.slice(0, 3).map((detail) => (
                              <div
                                key={`${detail.label}-${detail.value}`}
                                className="flex min-w-0 items-baseline gap-1.5 text-[11px] leading-4"
                              >
                                <dt className="shrink-0 text-[#91857C]">
                                  {detail.label}:
                                </dt>
                                <dd className="line-clamp-1 min-w-0 text-[#62564E]">
                                  {detail.value}
                                </dd>
                              </div>
                            ))}
                            {customizationDetails.length > 3 && (
                              <p className="text-[11px] text-[#91857C]">
                                +{customizationDetails.length - 3} more details
                              </p>
                            )}
                          </dl>
                        )}

                        <div className="mt-auto flex min-w-0 items-end justify-between gap-2 pt-3">
                          <div>
                            <p className="text-[11px] text-[#91857C]">
                              {formatPrice(itemPrice)} each
                            </p>
                            <div
                              className="mt-1 inline-flex h-9 items-center rounded-full border border-[#E5DDD5] bg-[#FDFBF7]"
                              aria-label={`Quantity for ${item.name}`}
                            >
                              <button
                                type="button"
                                disabled={
                                  item.quantity <= 1 ||
                                  !onUpdateQuantity || Boolean(item.variantIssue)
                                }
                                onClick={() => handleDecrease(item)}
                                aria-label={`Decrease ${item.name} quantity`}
                                className="flex h-9 w-9 items-center justify-center rounded-full text-[#62564E] transition-colors hover:bg-[#F3E9E1] hover:text-[#241C18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#A8785E] disabled:cursor-not-allowed disabled:opacity-35"
                              >
                                <Minus aria-hidden="true" className="h-3.5 w-3.5" />
                              </button>
                              <span
                                aria-live="polite"
                                className="min-w-7 text-center text-xs font-semibold tabular-nums text-[#352A25]"
                              >
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                disabled={!onUpdateQuantity || Boolean(item.variantIssue)}
                                onClick={() => handleIncrease(item)}
                                aria-label={`Increase ${item.name} quantity`}
                                className="flex h-9 w-9 items-center justify-center rounded-full text-[#62564E] transition-colors hover:bg-[#F3E9E1] hover:text-[#241C18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#A8785E] disabled:cursor-not-allowed disabled:opacity-35"
                              >
                                <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                          <p
                            aria-label={`Item total ${formatPrice(itemTotal)}`}
                            className="pb-1 text-sm font-semibold tabular-nums text-[#2B211D] sm:text-base"
                          >
                            {formatPrice(itemTotal)}
                          </p>
                        </div>
                        {isSaving && (
                          <p
                            aria-live="polite"
                            className="mt-1 text-[11px] text-[#83776F]"
                          >
                            Updating quantity…
                          </p>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {items.length > 0 && (
          <footer className="shrink-0 border-t border-[#E9E3DD] bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4 sm:px-7">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-sm text-[#766A62]">
                <span>Subtotal</span>
                <span className="font-medium tabular-nums text-[#382C25]">
                  {formatPrice(subtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm text-[#766A62]">
                <span>Shipping</span>
                <span
                  className={`font-medium ${
                    hasFreeShipping ? "text-[#42684A]" : "text-[#62564E]"
                  }`}
                >
                  {hasFreeShipping ? "Free" : "Calculated at checkout"}
                </span>
              </div>
              {hasFreeShipping && (
                <div className="flex items-center justify-between border-t border-[#EAE2DA] pt-3 text-base font-semibold text-[#2B211D]">
                  <span>Total</span>
                  <span className="tabular-nums">{formatPrice(subtotal)}</span>
                </div>
              )}
              {!hasFreeShipping && (
                <p className="border-t border-[#EAE2DA] pt-3 text-xs leading-5 text-[#83776F]">
                  Delivery charges are based on your PIN code and will be
                  confirmed at checkout.
                </p>
              )}
            </div>

            {hasUnavailableItems && <p role="alert" className="mt-3 text-xs text-red-700">Remove unavailable items before checkout.</p>}
            {cartLoadError && (
              <div className="mt-3">
                <p role="alert" className="text-xs text-red-700">{cartLoadError}</p>
                <button type="button" onClick={onRetryCart} disabled={isRefreshing} className="mt-2 min-h-11 text-sm font-semibold text-[#62564E] underline disabled:opacity-50">
                  {isRefreshing ? "Refreshing cart..." : "Retry"}
                </button>
              </div>
            )}
            <button
              type="button"
              disabled={checkoutBlocked}
              onClick={handleProceedToCheckout}
              className={`mt-4 flex min-h-12 w-[calc(100%-5.25rem)] items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A8785E] focus-visible:ring-offset-2 motion-reduce:transform-none ${
                checkoutBlocked
                  ? "cursor-not-allowed bg-[#A9A19B] text-white"
                  : "cursor-pointer bg-[#2C221E] text-[#FDFBF7] shadow-[0_8px_20px_rgba(44,34,30,0.16)] hover:-translate-y-0.5 hover:bg-[#1E1714] active:scale-[0.99]"
              }`}
            >
              {hasPendingQuantityUpdates || isRefreshing || isAddingItem
                ? "Updating Cart..."
                : "Proceed to Checkout"}
              {!checkoutBlocked && (
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              )}
            </button>
          </footer>
        )}
      </aside>
    </div>
  );
}
