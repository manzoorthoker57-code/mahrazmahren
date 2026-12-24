import Link from "next/link";
import { BRAND_NAME, BRAND_TAGLINE } from "@frontend/lib/brand";

interface BrandLogoProps {
  variant?: "light" | "dark" | "default";
  size?: "sm" | "md" | "lg";
  withTagline?: boolean;
}

export function BrandLogo({ variant = "default", size = "md", withTagline = false }: BrandLogoProps) {
  const isLight = variant === "light";
  const brandWords = BRAND_NAME.trim().split(/\s+/);
  const primaryBrandPart = brandWords.length > 1 ? brandWords.slice(0, -1).join(" ") : BRAND_NAME;
  const accentBrandPart = brandWords.length > 1 ? brandWords[brandWords.length - 1] : null;

  const sizeClasses = {
    sm: "text-lg",
    md: "text-2xl",
    lg: "text-3xl sm:text-4xl",
  };

  const iconSizes = {
    sm: "w-6 h-6",
    md: "w-8 h-8",
    lg: "w-11 h-11",
  };

  return (
    <Link href="/" className="inline-flex items-center gap-2.5 group transition-transform active:scale-95">
      {/* Kashmiri Chinar & Crown Emblem Motif */}
      <div
        className={`${iconSizes[size]} rounded-xl flex items-center justify-center shadow-md relative overflow-hidden transition-all duration-300 group-hover:rotate-6 ${
          isLight
            ? "bg-amber-400 text-emerald-950 border border-amber-200"
            : "bg-emerald-900 text-amber-400 border border-amber-500/40"
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-5/6 h-5/6"
        >
          {/* Stylized Chinar Leaf & Paisley Motif */}
          <path d="M12 2C12 2 13.5 5.5 15 6.5C16.5 5.5 19 6 19 7.5C19 9 17.5 10 18.5 12C19.5 14 18 16 16.5 15.5C15 17 14 19 12 22C10 19 9 17 7.5 15.5C6 16 4.5 14 5.5 12C6.5 10 5 9 5 7.5C5 6 7.5 5.5 9 6.5C10.5 5.5 12 2 12 2Z" fill="currentColor" fillOpacity="0.25" />
          <path d="M12 7V17M12 11L9.5 9M12 11L14.5 9M12 14L8.5 13M12 14L15.5 13" />
        </svg>
      </div>

      <div className="flex flex-col">
        <span
          className={`font-serif tracking-tight font-bold ${sizeClasses[size]} ${
            isLight ? "text-amber-100" : "text-emerald-950"
          }`}
        >
          {primaryBrandPart}
          {accentBrandPart && (
            <>
              {" "}
              <span className="text-amber-600 font-normal">{accentBrandPart}</span>
            </>
          )}
        </span>
        {withTagline && (
          <span
            className={`text-xs tracking-wider uppercase font-medium ${
              isLight ? "text-amber-200/80" : "text-emerald-800/80"
            }`}
          >
            {BRAND_TAGLINE}
          </span>
        )}
      </div>
    </Link>
  );
}
