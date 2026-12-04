import Link from "next/link";
import { Star } from "lucide-react";
import HomepageCarousel from "./HomepageCarousel";
import type { HomepageContent } from "@/lib/homepage-content";

export default function Testimonials({ reviews }: Pick<HomepageContent, "reviews">) {
  return (
    <section id="customer-testimonials" className="bg-white px-4 py-12 sm:px-6 sm:py-16" aria-labelledby="testimonials-heading">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 text-center sm:mb-12">
          <h2 id="testimonials-heading" className="text-2xl font-bold text-[#1F1816] sm:text-3xl">
            What Our Customers Say
          </h2>
        </div>

        {reviews.length === 0 ? (
          <p className="rounded-2xl border border-[#EFE8E2] bg-[#F9F6F2] p-6 text-center text-sm text-[#6E625C]">
            No reviews yet.
          </p>
        ) : (
          <HomepageCarousel label="customer reviews">
            {reviews.map((review) => (
              <article key={review.id} className="flex w-[82%] shrink-0 snap-start flex-col rounded-2xl border border-[#EFE8E2] bg-[#F9F6F2] p-4 sm:w-[45%] sm:p-6 md:w-[calc((100%-2.5rem)/3)]">
                <div className="mb-3 flex sm:mb-4" aria-label={`${review.rating} out of 5 stars`}>
                  {Array.from({ length: review.rating }, (_, index) => (
                    <Star key={index} aria-hidden="true" className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                {review.text && <p className="mb-5 whitespace-pre-wrap break-words text-sm leading-6 text-[#6E625C] sm:mb-6">&ldquo;{review.text}&rdquo;</p>}
                <div className="mt-auto">
                  <h3 className="text-sm font-semibold text-[#1F1816] sm:text-base">{review.author}</h3>
                  <Link href={`/shop/${encodeURIComponent(review.productSlug)}#reviews`} className="mt-1 inline-block text-xs text-[#805C4E] hover:underline">
                    {review.productName}
                  </Link>
                </div>
              </article>
            ))}
          </HomepageCarousel>
        )}
      </div>
    </section>
  );
}
