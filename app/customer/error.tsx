"use client";

import { useEffect } from "react";

export default function CustomerError({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  useEffect(() => {
    console.error("Customer account error:", error);
  }, [error]);

  return (
    <div role="alert" className="rounded-2xl border border-[#EFE8E2] bg-white p-6 sm:p-8">
      <h1 className="font-serif text-2xl font-semibold text-[#1F1816]">Something went wrong</h1>
      <p className="mt-2 text-sm text-[#6E625C]">We couldn&apos;t complete your request. Please try again.</p>
      <button type="button" onClick={() => unstable_retry()} className="mt-5 min-h-11 rounded-xl bg-[#1F1816] px-5 text-sm font-semibold text-white hover:bg-[#322724] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C89A84]">Try again</button>
    </div>
  );
}
