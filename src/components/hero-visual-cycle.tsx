"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const SLIDES = [
  {
    src: "/hero/agriculture-commodities.svg",
    alt: "Minimalist architectural visual of grain silos and stacked export commodity sacks on a weighbridge scale",
    caption: "Agricultural Procurement & Grain Aggregation",
  },
  {
    src: "/hero/trade-logistics.svg",
    alt: "Minimalist architectural visual of export shipping containers and a port gantry crane",
    caption: "Export Logistics & Warehouse Staging",
  },
  {
    src: "/hero/minerals-assay.svg",
    alt: "Minimalist architectural visual of lithium mineral ore beside a precision laboratory balance scale",
    caption: "Solid Minerals Assay & Verification",
  },
] as const;

const CYCLE_INTERVAL_MS = 4800;

export function HeroVisualCycle() {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SLIDES.length);
    }, CYCLE_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, []);

  const current = SLIDES[activeIndex];

  return (
    <div className="flex flex-col items-center">
      <div className="relative aspect-[4/3] w-full max-w-lg">
        {SLIDES.map((slide, idx) => (
          <img
            key={slide.src}
            src={slide.src}
            alt={slide.alt}
            className={cn(
              "absolute inset-0 h-full w-full object-contain transition-opacity duration-700 ease-out",
              idx === activeIndex
                ? "opacity-100"
                : "pointer-events-none opacity-0"
            )}
          />
        ))}
      </div>

      <div className="mt-3 flex flex-col items-center gap-2.5">
        <p
          key={current.caption}
          className="animate-fade-up text-xs font-medium tracking-tight text-[#475569]"
        >
          {current.caption}
        </p>

        <div
          className="flex items-center gap-2"
          role="tablist"
          aria-label="Monitoring sector visuals"
        >
          {SLIDES.map((slide, idx) => (
            <button
              key={slide.src}
              type="button"
              role="tab"
              aria-selected={idx === activeIndex}
              aria-label={`Show ${slide.caption}`}
              onClick={() => setActiveIndex(idx)}
              className={cn(
                "h-0.5 w-8 rounded-full transition-colors duration-200",
                idx === activeIndex
                  ? "bg-[#0F2942]"
                  : "bg-[#CBD5E1] hover:bg-[#94A3B8]"
              )}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
