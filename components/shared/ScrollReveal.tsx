"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type Props = {
  children: ReactNode;
  className?: string;
};

export default function ScrollReveal({ children, className = "" }: Props) {
  const elementRef = useRef<HTMLDivElement>(null);
  const [isReady, setIsReady] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      typeof IntersectionObserver === "undefined"
    ) {
      setIsReady(true);
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );

    observer.observe(element);
    setIsReady(true);
    return () => observer.disconnect();
  }, []);

  const revealState =
    isReady && !isVisible ? "-translate-y-5 opacity-0" : "translate-y-0 opacity-100";

  return (
    <div
      ref={elementRef}
      className={`${className} transform-gpu transition-[opacity,transform] duration-700 ease-out motion-reduce:transition-none ${revealState}`}
    >
      {children}
    </div>
  );
}
