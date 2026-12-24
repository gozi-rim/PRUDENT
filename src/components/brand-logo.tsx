import { cn } from "@/lib/utils";

interface BrandLogoProps {
  variant?: "light" | "dark";
  size?: "sm" | "md";
  className?: string;
}

/**
 * Custom geometric brand mark for Prudent Monitoring.
 * Built around an architectural ledger pillar and verification bar monogram.
 */
export function BrandLogo({
  variant = "light",
  size = "md",
  className,
}: BrandLogoProps) {
  const isDark = variant === "dark";
  const boxSize = size === "sm" ? "h-7 w-7" : "h-8 w-8";
  const svgSize = size === "sm" ? 16 : 18;

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-md",
        isDark ? "bg-white/10 text-white" : "bg-[#0F2942] text-white",
        boxSize,
        className
      )}
      aria-hidden="true"
    >
      <svg
        width={svgSize}
        height={svgSize}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Left structural pillar */}
        <rect x="4" y="4" width="3.5" height="16" rx="0.75" fill="currentColor" />
        {/* Architectural P bowl */}
        <path
          d="M9.5 4H14.5C17.5376 4 20 6.46243 20 9.5C20 12.5376 17.5376 15 14.5 15H9.5V11.8H14.3C15.6807 11.8 16.8 10.7703 16.8 9.5C16.8 8.22975 15.6807 7.2 14.3 7.2H9.5V4Z"
          fill="currentColor"
        />
        {/* Subtle precision ledger base bar */}
        <rect
          x="9.5"
          y="17.2"
          width="10.5"
          height="2.8"
          rx="0.75"
          fill="currentColor"
          fillOpacity="0.45"
        />
      </svg>
    </span>
  );
}
