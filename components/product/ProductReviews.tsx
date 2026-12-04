"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import ReviewForm from "./ReviewForm";

export type ReviewSummary = {
  average: number | null;
  total: number;
};

type ReviewPage = ReviewSummary & {
  page: number;
  pageSize: number;
  reviews: { id: string; author: string; rating: number; text: string; createdAt: string }[];
};

export function ProductReviewSummary({ summary }: { summary: ReviewSummary | null }) {
  if (!summary) return null;
  return (
    <a href="#reviews" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#805C4E] hover:text-[#49372F] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C89A84]">
      {summary.average === null ? "No reviews yet" : <span className="text-[#C89A84]">{`${Number(summary.average.toFixed(1))} ★`}</span>}
      {summary.total > 0 && <span className="font-normal text-[#6E625C]">({summary.total} {summary.total === 1 ? "review" : "reviews"})</span>}
    </a>
  );
}

export default function ProductReviews({ productId, slug, onSummaryChange }: { productId: string; slug: string; onSummaryChange: (summary: ReviewSummary | null) => void }) {
  const { data: session, status } = useSession();
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState("newest");
  const [data, setData] = useState<ReviewPage | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/shop/products/${encodeURIComponent(productId)}/reviews?page=${page}&sort=${sort}`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Unable to load reviews.");
        if (!controller.signal.aborted) {
          setData(result);
          onSummaryChange({ average: result.average, total: result.total });
          setError("");
        }
      })
      .catch((cause) => { if (!controller.signal.aborted) { setData(null); onSummaryChange(null); setError(cause instanceof Error ? cause.message : "Unable to load reviews."); } });
    return () => controller.abort();
  }, [productId, page, sort, refresh, onSummaryChange]);

  async function submit(review: { rating: number; text: string }) {
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/customer/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId, ...review }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to submit review.");
      setShowForm(false); setMessage("Your review was submitted."); setData(null); setPage(1); setRefresh((value) => value + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to submit review.");
    } finally { setBusy(false); }
  }

  return (
    <section id="reviews" className="mx-auto max-w-[1480px] px-4 py-6 sm:px-6 sm:py-8 lg:px-10" aria-labelledby="reviews-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="reviews-heading" className="font-serif text-2xl font-semibold">Customer reviews</h2>
          {data && <p className="mt-1 text-sm text-[#6E625C]">{data.average === null ? "No ratings yet" : `${data.average.toFixed(1)} out of 5`} · {data.total} {data.total === 1 ? "review" : "reviews"}</p>}
        </div>
        {status === "unauthenticated" && <Link href={`/login?callbackUrl=${encodeURIComponent(`/shop/${slug}#reviews`)}`} className="min-h-11 text-sm font-semibold text-[#805C4E]">Sign in to write a review</Link>}
        {session?.user?.role === "CUSTOMER" && <div className="flex items-center gap-4">
          <button type="button" onClick={() => setShowForm((value) => !value)} className="min-h-11 rounded-xl bg-[#1F1816] px-5 text-sm font-semibold text-white">Write a review</button>
          <Link href="/customer/reviews" className="text-sm font-semibold text-[#805C4E]">My reviews</Link>
        </div>}
      </div>
      {showForm && <div className="mt-4"><ReviewForm busy={busy} onSubmit={(review) => void submit(review)} onCancel={() => setShowForm(false)} /></div>}
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      {error && !data && <button type="button" onClick={() => { setError(""); setRefresh((value) => value + 1); }} className="min-h-11 text-sm font-semibold text-[#805C4E]">Retry loading reviews</button>}
      {message && <p role="status" className="mt-3 text-sm text-green-700">{message}</p>}
      {!data && !error && <p className="mt-3 text-sm text-[#6E625C]">Loading reviews...</p>}
      {data && <>
        {data.total > 0 && <div className="mt-4 flex items-center gap-3">
          <label htmlFor="review-sort" className="text-sm font-semibold">Sort by</label>
          <select id="review-sort" value={sort} onChange={(event) => { setData(null); setSort(event.target.value); setPage(1); }} className="min-h-11 rounded-xl border border-[#E5DDD6] bg-white px-3 text-sm">
            <option value="newest">Newest</option><option value="oldest">Oldest</option><option value="highest">Highest rating</option><option value="lowest">Lowest rating</option>
          </select>
        </div>}
        {data.reviews.length === 0 ? <p className="mt-2 text-sm text-[#6E625C]">{data.total === 0 ? "Be the first to review this product." : "No reviews on this page."}</p> :
          <div className="mt-3 space-y-3">{data.reviews.map((review) => <article key={review.id} className="rounded-2xl border border-[#EFE8E2] bg-white p-5">
            <div className="flex flex-wrap justify-between gap-2"><p className="font-semibold">{review.author}</p><time className="text-sm text-[#6E625C]" dateTime={review.createdAt}>{new Date(review.createdAt).toLocaleDateString("en-IN")}</time></div>
            <p className="mt-2 text-sm font-semibold" aria-label={`${review.rating} out of 5 stars`}><span className="text-[#C89A84]">{review.rating} ★</span></p>
            {review.text && <p className="mt-2 whitespace-pre-wrap break-words text-sm text-[#6E625C]">{review.text}</p>}
          </article>)}</div>}
        {data.total > 0 && <div className="mt-4 flex items-center gap-4 text-sm">
          <button type="button" disabled={page <= 1} onClick={() => { setData(null); setPage((value) => value - 1); }} className="min-h-11 font-semibold disabled:opacity-40">Previous</button>
          <span>Page {page}</span>
          <button type="button" disabled={page * data.pageSize >= data.total} onClick={() => { setData(null); setPage((value) => value + 1); }} className="min-h-11 font-semibold disabled:opacity-40">Next</button>
        </div>}
      </>}
    </section>
  );
}
