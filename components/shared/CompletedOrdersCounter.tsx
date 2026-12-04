"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  count: number;
  className?: string;
  startOnView?: boolean;
};

export const COMPLETED_ORDERS_DISPLAY_COUNT = 100;

export default function CompletedOrdersCounter({
  count,
  className = "",
  startOnView = true,
}: Props) {
  const counterRef = useRef<HTMLSpanElement>(null);
  const [started, setStarted] = useState(false);
  const safeCount = Number.isFinite(count)
    ? Math.max(0, Math.floor(count))
    : 0;
  const digits = String(safeCount).split("");

  useEffect(() => {
    const node = counterRef.current;
    if (!node) return;

    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      typeof IntersectionObserver === "undefined"
    ) {
      setStarted(true);
      return;
    }

    if (!startOnView) {
      const timer = window.setTimeout(() => setStarted(true), 200);
      return () => window.clearTimeout(timer);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStarted(true);
          observer.disconnect();
        }
      },
      { threshold: 0.5 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [startOnView]);

  return (
    <span
      ref={counterRef}
      className={`inline-flex items-center whitespace-nowrap tabular-nums ${className}`}
      aria-label={`${safeCount}+ orders successfully completed`}
    >
      {digits.map((digit, index) => {
        const rounds = 3 + index * 2;
        const duration = 2.4 + index * 0.3;
        const finalPosition = rounds * 10 + Number(digit);

        return (
          <span
            key={`${index}-${digit}`}
            aria-hidden="true"
            className="relative inline-block h-[1em] w-[0.62em] overflow-hidden align-bottom"
          >
            <span
              className="absolute left-0 top-0 flex flex-col"
              style={{
                transform: `translateY(-${started ? finalPosition : 0}em)`,
                transition: started
                  ? `transform ${duration}s cubic-bezier(0.12, 0.75, 0.18, 1)`
                  : "none",
              }}
            >
              {Array.from({ length: rounds * 10 + 10 }, (_, number) => (
                <span
                  key={number}
                  className="flex h-[1em] shrink-0 items-center justify-center leading-none"
                >
                  {number % 10}
                </span>
              ))}
            </span>
          </span>
        );
      })}

      <span className="ml-1" aria-hidden="true">
        +
      </span>
    </span>
  );
}
