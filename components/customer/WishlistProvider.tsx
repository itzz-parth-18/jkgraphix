"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";

type WishlistContextValue = {
  productIds: Set<string>;
  loading: boolean;
  error: string;
  toggle: (productId: string) => Promise<void>;
};

const WishlistContext = createContext<WishlistContextValue | null>(null);
const emptyWishlist = new Set<string>();

class WishlistLoadError extends Error {}

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const customerSession = status === "authenticated" && session?.user?.role === "CUSTOMER" && session.user.id ? session : null;
  const [auth, setAuth] = useState(() => ({ session: customerSession }));
  const [state, setState] = useState<{ auth: typeof auth; productIds: Set<string>; error: string } | null>(null);
  const toggleRequests = useRef(new Set<AbortController>());

  if (auth.session !== customerSession) {
    setAuth({ session: customerSession });
    setState(null);
  }

  const currentAuth = customerSession && auth.session === customerSession ? auth : null;
  const productIds = currentAuth && state?.auth === currentAuth ? state.productIds : emptyWishlist;
  const error = currentAuth && state?.auth === currentAuth ? state.error : "";
  const loading = status === "loading" || Boolean(customerSession && (!currentAuth || state?.auth !== currentAuth));

  useEffect(() => {
    if (!currentAuth) return;
    const controller = new AbortController();
    const pendingToggles = toggleRequests.current;
    fetch("/api/customer/wishlist", { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) {
          const code = response.headers.get("X-Error-Code");
          const detail = code && /^[A-Z0-9_]{1,64}$/.test(code) ? `, ${code}` : "";
          throw new WishlistLoadError(`Unable to load wishlist (HTTP ${response.status}${detail}).`);
        }
        const data: { productIds: string[] } = await response.json();
        if (!controller.signal.aborted) {
          setState({ auth: currentAuth, productIds: new Set(data.productIds), error: "" });
        }
      })
      .catch((cause) => {
        if (!controller.signal.aborted) {
          console.error("Wishlist loading failed:", cause);
          const message = cause instanceof WishlistLoadError ? cause.message : "Unable to load wishlist.";
          setState({ auth: currentAuth, productIds: new Set(), error: `${message} Refresh to try again.` });
        }
      })
    return () => {
      controller.abort();
      pendingToggles.forEach((request) => request.abort());
      pendingToggles.clear();
    };
  }, [currentAuth]);

  const toggle = useCallback(async (productId: string) => {
    if (!currentAuth || state?.auth !== currentAuth || state.error) {
      throw new Error("Wishlist is not ready. Please try again.");
    }
    const saved = productIds.has(productId);
    const controller = new AbortController();
    toggleRequests.current.add(controller);
    try {
      const response = await fetch(saved ? `/api/customer/wishlist/${encodeURIComponent(productId)}` : "/api/customer/wishlist", {
        method: saved ? "DELETE" : "POST",
        signal: controller.signal,
        ...(saved ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId }) }),
      });
      if (!response.ok) {
        const data: { error?: string } = await response.json();
        throw new Error(data.error || "Unable to update wishlist.");
      }
      if (!controller.signal.aborted) {
        setState((current) => {
          if (!current || current.auth !== currentAuth) return current;
          const next = new Set(current.productIds);
          if (saved) next.delete(productId); else next.add(productId);
          return { ...current, productIds: next };
        });
      }
    } finally {
      toggleRequests.current.delete(controller);
    }
  }, [currentAuth, productIds, state]);

  return <WishlistContext.Provider value={{ productIds, loading, error, toggle }}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) throw new Error("WishlistProvider is missing.");
  return context;
}
