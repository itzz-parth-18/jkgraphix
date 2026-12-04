"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import ReviewForm from "@/components/product/ReviewForm";

type Review = { id: string; rating: number; text: string; hiddenAt: string | null; product: { name: string; slug: string } };

export default function CustomerReviews() {
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const load = useCallback(async (signal?: AbortSignal) => {
    const response = await fetch("/api/customer/reviews", { cache: "no-store", signal });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load reviews.");
    if (!signal?.aborted) setReviews(data.reviews);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/customer/reviews", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load reviews.");
        if (!controller.signal.aborted) setReviews(data.reviews);
      })
      .catch((cause) => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Unable to load reviews."); });
    return () => controller.abort();
  }, []);
  async function mutate(id: string, method: "PATCH" | "DELETE", review?: { rating: number; text: string }) {
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(`/api/customer/reviews/${encodeURIComponent(id)}`, { method, ...(review ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(review) } : {}) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update review.");
      setEditing(null); setMessage(method === "DELETE" ? "Review deleted." : "Review updated.");
      await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to update review."); }
    finally { setBusy(false); }
  }
  return <div>
    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A67966]">Your account</p>
    <h1 className="mt-2 font-serif text-3xl font-semibold">My Reviews</h1>
    <p className="mt-2 text-sm text-[#6E625C]">Manage your product reviews.</p>
    {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
    {message && <p role="status" className="mt-4 text-sm text-green-700">{message}</p>}
    {!reviews ? !error && <p className="mt-6">Loading reviews...</p> : reviews.length === 0 ? <p className="mt-6 text-sm text-[#6E625C]">You haven&apos;t reviewed any products yet.</p> :
      <div className="mt-6 space-y-4">{reviews.map((review) => <article key={review.id} className="rounded-2xl border border-[#EFE8E2] bg-white p-5">
        <Link href={`/shop/${review.product.slug}`} className="font-semibold text-[#805C4E]">{review.product.name}</Link>
        {review.hiddenAt && <p className="mt-2 text-sm text-[#9A5148]">Hidden by an administrator. Editing does not make it public.</p>}
        {editing === review.id ? <div className="mt-4"><ReviewForm initialRating={review.rating} initialText={review.text} busy={busy} onSubmit={(value) => void mutate(review.id, "PATCH", value)} onCancel={() => setEditing(null)} /></div> : <>
          <p className="mt-2 text-sm font-semibold">{review.rating} / 5 stars</p>{review.text && <p className="mt-2 whitespace-pre-wrap break-words text-sm text-[#6E625C]">{review.text}</p>}
          <div className="mt-3 flex gap-4 text-sm font-semibold"><button type="button" disabled={busy} onClick={() => setEditing(review.id)} className="min-h-11 text-[#805C4E]">Edit</button><button type="button" disabled={busy} onClick={() => { if (window.confirm("Delete this review?")) void mutate(review.id, "DELETE"); }} className="min-h-11 text-[#9A5148]">Delete</button></div>
        </>}
      </article>)}</div>}
  </div>;
}
