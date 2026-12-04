"use client";

import { useEffect, useState, useRef } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { ClipboardCheck, ShieldCheck, Truck } from "lucide-react";

import CartList from "@/components/cart/CartList";
import CartSummary from "@/components/cart/CartSummary";
import EmptyCart from "@/components/cart/EmptyCart";
import CartRecommendations from "@/components/cart/CartRecommendations";
import { notifyCartChanged } from "@/components/cart/CartUIProvider";
import { useStoreSettings } from "@/components/providers/StoreSettingsProvider";
import {
  getCartItemUnitPrice,
  type CartPageData,
} from "@/components/cart/cart-types";

export default function CartPage() {
  const { STORE_NAME } = useStoreSettings();
  const { status } = useSession();

  const [cart, setCart] = useState<CartPageData | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Ref to hold pending debounce timers for fast quantity updates
  const debounceTimers = useRef<{ [key: string]: NodeJS.Timeout }>({});

  useEffect(() => {
    document.title = `Shopping Cart | ${STORE_NAME}`;
  }, [STORE_NAME]);

  useEffect(() => {
    fetchCart();
  }, []);

  async function fetchCart() {
    try {
      const res = await fetch("/api/cart");
      if (!res.ok) {
        setCart(null);
        return;
      }
      const data: CartPageData = await res.json();
      setCart(data);
    } finally {
      setLoading(false);
    }
  }

  // Blazing Fast Optimistic Update with Debounced Background Sync
  function updateQuantity(itemId: string, newQuantity: number) {
    if (newQuantity < 1) return;
    if (cart?.items.find((item) => item.id === itemId)?.variantIssue) return;
    const updatedItemCount = (cart?.items ?? []).reduce(
      (total, item) =>
        total + (item.id === itemId ? newQuantity : item.quantity),
      0
    );

    // 1. Immediately update UI state locally (0ms lag)
    setCart((prevCart) => {
      if (!prevCart) return null;
      return {
        ...prevCart,
        items: prevCart.items.map((item) =>
          item.id === itemId ? { ...item, quantity: newQuantity } : item
        ),
      };
    });
    notifyCartChanged({ itemCount: updatedItemCount, refresh: false });

    // 2. Clear existing timer for this specific item if clicked rapidly
    if (debounceTimers.current[itemId]) {
      clearTimeout(debounceTimers.current[itemId]);
    }

    // 3. Debounce backend synchronization (syncs after user stops clicking for 400ms)
    debounceTimers.current[itemId] = setTimeout(async () => {
      try {
        const response = await fetch(`/api/cart/${itemId}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            quantity: newQuantity,
          }),
        });
        if (!response.ok) {
          throw new Error("Failed to sync quantity to server.");
        }
        notifyCartChanged();
      } catch (error) {
        console.error("Failed to sync quantity to server", error);
        fetchCart(); // Revert on failure
        notifyCartChanged();
      }
    }, 400);
  }

  async function removeItem(itemId: string) {
    const remainingItemCount = (cart?.items ?? [])
      .filter((item) => item.id !== itemId)
      .reduce((total, item) => total + item.quantity, 0);

    // Optimistic remove from UI
    setCart((prevCart) => {
      if (!prevCart) return null;
      return {
        ...prevCart,
        items: prevCart.items.filter((item) => item.id !== itemId),
      };
    });
    notifyCartChanged({ itemCount: remainingItemCount, refresh: false });

    try {
      const response = await fetch(`/api/cart/${itemId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error("Failed to remove item from server cart.");
      }
      notifyCartChanged();
    } catch (error) {
      console.error("Failed to remove item", error);
      await fetchCart();
      notifyCartChanged();
    }
  }

  const items = cart?.items ?? [];
  const hasUnavailableItems = items.some((item) => Boolean(item.variantIssue));

  const itemCount = items.reduce(
    (sum, item) => sum + item.quantity,
    0
  );
  const cartKey = items
    .map((item) => item.product?.id ?? "")
    .join(",");

  const total = items.reduce(
    (sum, item) =>
      sum +
      getCartItemUnitPrice(item) * item.quantity,
    0
  );

  if (loading) {
    return (
      <main
        aria-busy="true"
        aria-label="Loading your cart"
        className="min-h-[65vh] bg-[#F7F4EF]"
      >
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-10 space-y-3">
            <div className="h-3 w-24 animate-pulse rounded bg-[#E8E0D8] motion-reduce:animate-none" />
            <div className="h-10 w-56 animate-pulse rounded bg-[#E8E0D8] motion-reduce:animate-none" />
            <div className="h-4 w-72 max-w-full animate-pulse rounded bg-[#E8E0D8] motion-reduce:animate-none" />
          </div>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="h-48 animate-pulse rounded-3xl border border-[#E8E1DA] bg-white motion-reduce:animate-none" />
            <div className="h-80 animate-pulse rounded-3xl border border-[#E8E1DA] bg-white motion-reduce:animate-none" />
          </div>
        </div>
      </main>
    );
  }

  if (!cart || items.length === 0) {
    return (
      <main className="min-h-[65vh] bg-[#F7F4EF] px-4 py-12 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-7xl">
          <EmptyCart />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[65vh] bg-[#F7F4EF]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex items-center gap-2 text-xs font-medium text-[#93867C]"
        >
          <Link className="transition-colors hover:text-[#352A25]" href="/">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-[#51453E]">Your cart</span>
        </nav>

        <header className="mb-8 flex flex-col justify-between gap-5 border-b border-[#E5DDD5] pb-7 sm:mb-10 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A8785E]">
              Your selection
            </p>
            <h1 className="flex flex-wrap items-center gap-3 font-serif text-3xl font-semibold tracking-tight text-[#241C18] sm:text-4xl">
              Your Cart
              <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-[#EAE2DA] px-2 font-sans text-xs font-semibold tabular-nums text-[#5E5148]">
                {itemCount}
              </span>
            </h1>
            <p className="mt-2 text-sm leading-6 text-[#786C66]">
              Review your pieces and make everything just right.
            </p>
          </div>
          <Link
            href="/shop"
            className="inline-flex min-h-11 w-fit items-center justify-center rounded-full border border-[#DCD2C9] bg-white/70 px-5 text-sm font-medium text-[#51453E] transition hover:border-[#B9A99C] hover:bg-white hover:text-[#241C18] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A8785E] focus-visible:ring-offset-2"
          >
            Continue shopping
          </Link>
        </header>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-8">
          <section
            aria-label="Cart items"
            className="min-w-0 lg:sticky lg:top-24"
          >
            <div className="mb-4 flex items-center justify-between px-1">
              <h2 className="font-serif text-xl font-semibold text-[#2B211D]">
                Your pieces
              </h2>
              <span className="text-xs font-medium text-[#83776F]">
                {itemCount} {itemCount === 1 ? "item" : "items"}
              </span>
            </div>
            <div
              role="region"
              aria-label="Cart items list"
              tabIndex={0}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A8785E] lg:max-h-[max(12rem,calc(100vh-9.5rem))] lg:overflow-y-auto lg:rounded-3xl lg:[scrollbar-color:#B9A99C_#F7F4EF]"
            >
              <CartList
                items={items}
                onIncrease={(id, quantity) =>
                  updateQuantity(id, quantity + 1)
                }
                onDecrease={(id, quantity) =>
                  updateQuantity(id, Math.max(1, quantity - 1))
                }
                onRemove={removeItem}
              />
              {items.length === 1 && (
                <section
                  aria-labelledby="cart-details-heading"
                  className="mt-4 hidden rounded-3xl border border-[#E8E1DA] bg-[#FDFBF7] p-6 lg:block"
                >
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#A8785E]">
                    Good to know
                  </p>
                  <h2
                    id="cart-details-heading"
                    className="mt-1 font-serif text-xl font-semibold text-[#2B211D]"
                  >
                    Before your order
                  </h2>
                  <div className="mt-5 grid grid-cols-3 gap-5">
                    <div>
                      <ClipboardCheck aria-hidden="true" className="mb-3 h-5 w-5 text-[#A8785E]" />
                      <h3 className="text-sm font-semibold text-[#382C25]">Check your details</h3>
                      <p className="mt-1 text-xs leading-5 text-[#786C66]">
                        Review your quantity, photos and text before checkout.
                      </p>
                    </div>
                    <div>
                      <Truck aria-hidden="true" className="mb-3 h-5 w-5 text-[#A8785E]" />
                      <h3 className="text-sm font-semibold text-[#382C25]">Delivery transit</h3>
                      <p className="mt-1 text-xs leading-5 text-[#786C66]">
                        Estimated 5–7 working days after dispatch.
                      </p>
                      <Link href="/shipping" className="mt-2 inline-block text-xs font-semibold text-[#7C5744] underline underline-offset-4">
                        Shipping policy
                      </Link>
                    </div>
                    <div>
                      <ShieldCheck aria-hidden="true" className="mb-3 h-5 w-5 text-[#A8785E]" />
                      <h3 className="text-sm font-semibold text-[#382C25]">Terms &amp; conditions</h3>
                      <p className="mt-1 text-xs leading-5 text-[#786C66]">
                        Read the terms for orders and custom products.
                      </p>
                      <Link href="/terms" className="mt-2 inline-block text-xs font-semibold text-[#7C5744] underline underline-offset-4">
                        View terms
                      </Link>
                    </div>
                  </div>
                </section>
              )}
            </div>
          </section>

          <aside aria-label="Order summary" className="min-w-0">
            <CartSummary
              itemCount={itemCount}
              total={total}
              isAuthenticated={status === "authenticated"}
              hasUnavailableItems={hasUnavailableItems}
            />
          </aside>
        </div>
        <div className="mt-10 sm:mt-12">
          <CartRecommendations cartKey={cartKey} />
        </div>
      </div>
    </main>
  );
}