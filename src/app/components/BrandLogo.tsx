import React from "react";

type BrandMarkProps = {
  className?: string;
};

/**
 * Geometric Opyjo Index mark: an open precision ring ("O") paired with a
 * signal-vermilion index node representing a single source of truth.
 * Automatically adapts surface & stroke colors between light and dark themes.
 */
export function BrandMark({ className = "h-7 w-7" }: BrandMarkProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      className={className}
      aria-hidden="true"
    >
      <rect
        width="512"
        height="512"
        rx="116"
        className="fill-ink transition-colors duration-200"
      />
      <path
        d="M 384 256 A 128 128 0 1 1 256 128"
        fill="none"
        className="stroke-canvas transition-colors duration-200"
        strokeWidth="58"
        strokeLinecap="round"
      />
      <circle
        cx="346"
        cy="166"
        r="38"
        className="fill-accent transition-colors duration-200"
      />
    </svg>
  );
}

type BrandLogoProps = {
  showSuffix?: boolean;
  suffix?: string;
  size?: "sm" | "md";
};

export function BrandLogo({
  showSuffix = true,
  suffix = "index",
  size = "md",
}: BrandLogoProps) {
  return (
    <span className="inline-flex shrink-0 items-center gap-2.5 text-ink">
      <BrandMark className={size === "sm" ? "h-6 w-6" : "h-7 w-7"} />
      <span
        className={`font-display font-medium tracking-tight ${
          size === "sm" ? "text-[15px]" : "text-[17px]"
        }`}
      >
        Opyjo
      </span>
      {showSuffix && (
        <span className="hidden font-mono text-[11px] text-ink-muted sm:inline">
          / {suffix}
        </span>
      )}
    </span>
  );
}
