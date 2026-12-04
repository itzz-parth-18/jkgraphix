"use client";

import { Heart } from "lucide-react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useWishlist } from "./WishlistProvider";

export default function WishlistButton({ productId, productName, text = false }: { productId: string; productName: string; text?: boolean }) {
  const { status, data: session } = useSession();
  const { productIds, loading, error, toggle } = useWishlist();
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const router = useRouter();
  const saved = productIds.has(productId);

  async function handleClick() {
    if (status !== "authenticated") {
      router.push(`/login?callbackUrl=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return;
    }
    if (session?.user?.role !== "CUSTOMER") {
      setActionError("Please sign in with a customer account.");
      return;
    }
    setBusy(true);
    setActionError("");
    try {
      await toggle(productId);
      router.refresh();
    } catch (cause) {
      console.error("Wishlist update failed:", cause);
      setActionError(cause instanceof Error ? cause.message : "Unable to update wishlist.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="pointer-events-auto relative z-20">
      <button type="button" onClick={handleClick} disabled={busy || status === "loading" || (status === "authenticated" && (loading || Boolean(error)))} aria-pressed={saved} aria-label={`${saved ? "Remove" : "Add"} ${productName} ${saved ? "from" : "to"} wishlist`} className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-[#E5DDD6] bg-white px-3 text-[#805C4E] shadow-sm hover:bg-[#F9F6F2] focus-visible:outline-2 focus-visible:outline-[#C89A84] disabled:opacity-50">
        <Heart size={18} fill={saved ? "currentColor" : "none"} aria-hidden="true" />{text && (saved ? "Remove" : "Save")}
      </button>
      {(actionError || error) && <p role="alert" className="mt-1 rounded bg-white p-1 text-xs text-red-700">{actionError || error}</p>}
    </div>
  );
}
