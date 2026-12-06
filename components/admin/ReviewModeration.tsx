"use client";

import { useCallback, useEffect, useState } from "react";

type Review = { id: string; rating: number; text: string; hiddenAt: string | null; product: { name: string }; user: { name: string | null; email: string } };

export default function ReviewModeration() {
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const load = useCallback(async (signal?: AbortSignal) => {
    const response = await fetch("/api/admin/reviews", { cache: "no-store", signal });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load reviews.");
    if (!signal?.aborted) setReviews(data.reviews);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/reviews", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load reviews.");
        if (!controller.signal.aborted) setReviews(data.reviews);
      })
      .catch((cause) => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Unable to load reviews."); });
    return () => controller.abort();
  }, []);
  async function mutate(review: Review, remove: boolean) {
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(`/api/admin/reviews/${encodeURIComponent(review.id)}`, { method: remove ? "DELETE" : "PATCH", ...(!remove ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify({ hidden: !review.hiddenAt }) } : {}) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update review.");
      setMessage(remove ? "Review deleted." : review.hiddenAt ? "Review unhidden." : "Review hidden.");
      await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to update review."); }
    finally { setBusy(false); }
  }
  const filtered = reviews?.filter((review) => filter === "all" || (filter === "hidden" ? !!review.hiddenAt : !review.hiddenAt));
  return <div className="min-h-screen space-y-6 break-words bg-[#F9F6F2] p-4 sm:p-8">
    <div><h1 className="font-serif text-3xl font-bold">Product Reviews</h1><p className="mt-1 text-sm text-[#6E625C]">Moderate customer reviews and ratings.</p></div>
    <label className="text-sm font-semibold">Visibility <select value={filter} onChange={(event) => setFilter(event.target.value)} className="ml-2 min-h-11 rounded-xl border border-[#E5DDD6] bg-white px-3"><option value="all">All</option><option value="visible">Visible</option><option value="hidden">Hidden</option></select></label>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    {message && <p role="status" className="text-sm text-green-700">{message}</p>}
    {!filtered ? !error && <p>Loading reviews...</p> : filtered.length === 0 ? <p>No reviews found.</p> : <div className="space-y-4">{filtered.map((review) => <article key={review.id} className="rounded-2xl border border-[#EFE8E2] bg-white p-5">
      <div className="flex flex-wrap justify-between gap-2"><h2 className="font-semibold">{review.product.name}</h2><span className="text-sm">{review.hiddenAt ? "Hidden" : "Visible"}</span></div>
      <p className="mt-2 text-sm text-[#6E625C]">{review.user.name || "Customer"} ({review.user.email}) · {review.rating} / 5 stars</p>
      {review.text && <p className="mt-3 whitespace-pre-wrap break-words text-sm">{review.text}</p>}
      <div className="mt-3 flex gap-4 text-sm font-semibold"><button type="button" disabled={busy} onClick={() => void mutate(review, false)} className="min-h-11 text-[#805C4E]">{review.hiddenAt ? "Unhide" : "Hide"}</button><button type="button" disabled={busy} onClick={() => { if (window.confirm("Permanently delete this review?")) void mutate(review, true); }} className="min-h-11 text-[#9A5148]">Delete</button></div>
    </article>)}</div>}
  </div>;
}
