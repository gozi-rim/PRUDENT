"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const SLIDES = [
  {
    src: "/hero/agriculture-commodities.svg",
    alt: "Minimalist architectural visual of grain silos and stacked export commodity sacks on a weighbridge scale",
  },
  {
    src: "/hero/trade-logistics.svg",
    alt: "Minimalist architectural visual of export shipping containers and a port gantry crane",
  },
  {
    src: "/hero/minerals-assay.svg",
    alt: "Minimalist architectural visual of lithium mineral ore beside a precision laboratory balance scale",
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

  return (
    <div className="flex items-center justify-center">
      <div className="relative aspect-[4/3] w-full max-w-xl">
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
    </div>
  );
}
