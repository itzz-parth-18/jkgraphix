"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import CartDrawer, { type CartItem } from "@/components/CartDrawer";
import { enqueueLatestQuantityUpdate } from "@/lib/cart-quantity-queue";

const CART_CHANGED_EVENT = "jkgraphix:cart-changed";

type CartChangedDetail = {
  countDelta?: number;
  itemCount?: number;
  openDrawer?: boolean;
  refresh?: boolean;
  addedItem?: CartItem;
};

type CartContextValue = {
  itemCount: number;
};

type CartResponseItem = {
  id: string;
  productId?: string | null;
  name?: string | null;
  quantity?: number | null;
  image?: string | null;
  imageUrl?: string | null;
  price?: number | string | null;
  basePrice?: number | string | null;
  variantPrice?: number | string | null;
  selectedSize?: string | null;
  variantIssue?: string | null;
  customizations?: Record<string, unknown> | null;
  productSizeVariant?: {
    price?: number | string | null;
    size?: string | null;
  } | null;
  product?: {
    id?: string;
    name?: string | null;
    imageUrl?: string | null;
    basePrice?: number | string | null;
  } | null;
};

const CartContext = createContext<CartContextValue | null>(null);

function getDrawerItems(payload: unknown): CartItem[] {
  const rawItems = Array.isArray(payload)
    ? payload
    : payload &&
        typeof payload === "object" &&
        "items" in payload &&
        Array.isArray(payload.items)
      ? payload.items
      : [];

  return (rawItems as CartResponseItem[]).map((item) => ({
    id: item.id,
    productId: item.productId || item.product?.id,
    name: item.name || item.product?.name || "Custom Item",
    price: Number(
      item.productSizeVariant?.price ??
        item.variantPrice ??
        item.price ??
        item.basePrice ??
        item.product?.basePrice ??
        0
    ),
    quantity: Number(item.quantity ?? 1),
    image: item.image || item.imageUrl || item.product?.imageUrl || "",
    selectedSize:
      item.productSizeVariant?.size || item.selectedSize || null,
    variantIssue: item.variantIssue,
    customizations: item.customizations || {},
  }));
}

function countItems(items: CartItem[]) {
  return items.reduce((total, item) => total + item.quantity, 0);
}

export function notifyCartChanged(detail: CartChangedDetail = {}) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<CartChangedDetail>(CART_CHANGED_EVENT, { detail })
    );
  }
}

export function CartCountBadge() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("CartCountBadge must be used within CartUIProvider.");
  }

  if (context.itemCount === 0) return null;

  return (
    <span
      role="status"
      aria-live="polite"
      aria-label={`${context.itemCount} items in cart`}
      className="absolute -right-2 -top-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[#1F1816] bg-[#D62828] px-1 text-[10px] font-bold leading-none text-white"
    >
      {context.itemCount > 99 ? "99+" : context.itemCount}
    </span>
  );
}

export default function CartUIProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [itemCount, setItemCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(true);
  const [cartLoadError, setCartLoadError] = useState("");
  const latestRequest = useRef(0);
  const pendingQuantityUpdates = useRef(
    new Map<string, { quantity: number }>()
  );
  const [savingItemIds, setSavingItemIds] = useState<Set<string>>(
    new Set()
  );

  const refreshCart = useCallback(async () => {
    const requestId = ++latestRequest.current;

    try {
      const response = await fetch("/api/cart", { cache: "no-store" });

      if (requestId !== latestRequest.current) return;

      if (response.status === 401) {
        setItems([]);
        setItemCount(0);
        setCartLoadError("");
        return;
      }

      if (!response.ok) {
        throw new Error(`Cart request failed with status ${response.status}.`);
      }

      const payload: unknown = await response.json();
      if (requestId !== latestRequest.current) return;

      const nextItems = getDrawerItems(payload).map((item) => {
        const pendingUpdate = pendingQuantityUpdates.current.get(item.id);
        return pendingUpdate
          ? { ...item, quantity: pendingUpdate.quantity }
          : item;
      });
      setItems(nextItems);
      setItemCount(countItems(nextItems));
      setCartLoadError("");
    } catch (error) {
      if (requestId === latestRequest.current) {
        console.error("Failed to refresh shared cart state.", error);
        setCartLoadError("Unable to refresh your cart. Please try again.");
      }
    } finally {
      if (requestId === latestRequest.current) setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void refreshCart();

    const handleCartChanged = (event: Event) => {
      const detail = (event as CustomEvent<CartChangedDetail>).detail ?? {};
      const countDelta = detail.countDelta;

      if (detail.refresh === false) {
        latestRequest.current += 1;
        setIsRefreshing(false);
      }

      if (detail.addedItem) {
        const addedItem = detail.addedItem;
        setItems((current) => {
          const alreadyInCart = current.some(
            (item) => item.id === addedItem.id
          );
          return alreadyInCart
            ? current.map((item) =>
                item.id === addedItem.id ? addedItem : item
              )
            : [addedItem, ...current];
        });
      }

      if (typeof detail.itemCount === "number") {
        setItemCount(Math.max(0, detail.itemCount));
      } else if (typeof countDelta === "number") {
        setItemCount((current) =>
          Math.max(0, current + countDelta)
        );
      }

      if (detail.openDrawer) setIsOpen(true);

      if (detail.refresh !== false) {
        setIsRefreshing(true);
        void refreshCart();
      }
    };

    window.addEventListener(CART_CHANGED_EVENT, handleCartChanged);
    return () =>
      window.removeEventListener(CART_CHANGED_EVENT, handleCartChanged);
  }, [refreshCart]);

  const handleUpdateQuantity = useCallback(
    (id: string, quantity: number) => {
      const currentItem = items.find((item) => item.id === id);
      if (!currentItem || quantity < 1) return;

      setItems((current) =>
        current.map((item) =>
          item.id === id ? { ...item, quantity } : item
        )
      );
      setItemCount((current) => current + quantity - currentItem.quantity);
      setSavingItemIds((current) => new Set(current).add(id));

      enqueueLatestQuantityUpdate(
        pendingQuantityUpdates.current,
        id,
        quantity,
        async (quantityToPersist) => {
          const response = await fetch(`/api/cart/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ quantity: quantityToPersist }),
          });

          if (!response.ok) {
            throw new Error(
              `Cart update failed with status ${response.status}.`
            );
          }
        },
        async (error) => {
          console.error("Failed to update shared cart quantity.", error);
          setIsRefreshing(true);
          await refreshCart();
        },
        () =>
          setSavingItemIds((current) => {
            const next = new Set(current);
            next.delete(id);
            return next;
          })
      );
    },
    [items, refreshCart]
  );

  const handleRemoveItem = useCallback(
    async (id: string) => {
      const currentItem = items.find((item) => item.id === id);
      if (!currentItem) return;

      setItems((current) => current.filter((item) => item.id !== id));
      setItemCount((current) => Math.max(0, current - currentItem.quantity));

      try {
        const response = await fetch(`/api/cart/${id}`, {
          method: "DELETE",
        });

        if (!response.ok) {
          throw new Error(`Cart removal failed with status ${response.status}.`);
        }

        setIsRefreshing(true);
        await refreshCart();
      } catch (error) {
        console.error("Failed to remove shared cart item.", error);
        setIsRefreshing(true);
        await refreshCart();
      }
    },
    [items, refreshCart]
  );

  const contextValue = useMemo(() => ({ itemCount }), [itemCount]);

  return (
    <CartContext.Provider value={contextValue}>
      {children}
      <CartDrawer
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        items={items}
        onRemoveItem={(id) => void handleRemoveItem(id)}
        onUpdateQuantity={handleUpdateQuantity}
        savingItemIds={savingItemIds}
        isRefreshing={isRefreshing}
        cartLoadError={cartLoadError}
        onRetryCart={() => {
          setIsRefreshing(true);
          void refreshCart();
        }}
      />
    </CartContext.Provider>
  );
}
