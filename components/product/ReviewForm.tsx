"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { REVIEW_TEXT_MAX_LENGTH } from "@/lib/reviews";

type Props = {
  initialRating?: number;
  initialText?: string;
  busy: boolean;
  onSubmit: (review: { rating: number; text: string }) => void;
  onCancel?: () => void;
};

export default function ReviewForm({ initialRating = 0, initialText = "", busy, onSubmit, onCancel }: Props) {
  const [rating, setRating] = useState(initialRating);
  const [text, setText] = useState(initialText);
  return (
    <form onSubmit={(event) => { event.preventDefault(); if (rating) onSubmit({ rating, text }); }} className="space-y-4 rounded-2xl border border-[#EFE8E2] bg-white p-5">
      <fieldset>
        <legend className="text-sm font-semibold">Your rating</legend>
        <div className="mt-2 flex flex-wrap gap-1">
          {[1, 2, 3, 4, 5].map((value) => <label key={value} className="flex h-11 w-11 cursor-pointer items-center justify-center">
            <input type="radio" name="rating" value={value} checked={rating === value} onChange={() => setRating(value)} aria-label={`${value} ${value === 1 ? "star" : "stars"}`} className="peer sr-only" required />
            <Star aria-hidden="true" className={`h-7 w-7 rounded-sm peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-[#C89A84] ${value <= rating ? "fill-[#C89A84] text-[#C89A84]" : "text-[#A9978D]"}`} />
          </label>)}
        </div>
      </fieldset>
      <label className="block text-sm font-semibold">Your review (optional)
        <textarea value={text} onChange={(event) => setText(event.target.value)} maxLength={REVIEW_TEXT_MAX_LENGTH} rows={4} className="mt-2 block w-full rounded-xl border border-[#E5DDD6] p-3 font-normal" />
      </label>
      <p className="text-xs text-[#6E625C]">{text.length}/{REVIEW_TEXT_MAX_LENGTH} characters</p>
      <div className="flex gap-3">
        <button disabled={busy || !rating} className="min-h-11 rounded-xl bg-[#1F1816] px-5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving..." : "Save review"}</button>
        {onCancel && <button type="button" disabled={busy} onClick={onCancel} className="min-h-11 px-3 text-sm">Cancel</button>}
      </div>
    </form>
  );
}
