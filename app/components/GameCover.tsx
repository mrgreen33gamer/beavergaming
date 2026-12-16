import { coverFor, patternMarkup } from "@/lib/coverArt";

/**
 * Generated cover artwork for a game that has no card image.
 *
 * The pattern is drawn in the game's accent colour behind a vignette. The
 * emoji sits in the corner as a secondary mark. Because the pattern is seeded
 * from the slug it is stable between server and client render, so there is no
 * hydration mismatch and no layout shift.
 */
export default function GameCover({
  slug,
  emoji,
  accent,
  category,
  size = "tile",
}: {
  slug: string;
  emoji: string;
  accent: string;
  category?: string;
  size?: "tile" | "hero";
}) {
  const { pattern, seed } = coverFor(slug, category);
  const markup = patternMarkup(pattern, seed);

  return (
    <div className="absolute inset-0 overflow-hidden">
      <svg
        viewBox="0 0 320 180"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <radialGradient id={`glow-${slug}`} cx="50%" cy="50%" r="70%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.38" />
            <stop offset="100%" stopColor={accent} stopOpacity="0.04" />
          </radialGradient>
          <linearGradient id={`fade-${slug}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="55%" stopColor="#0c1210" stopOpacity="0" />
            <stop offset="100%" stopColor="#0c1210" stopOpacity="0.85" />
          </linearGradient>
        </defs>

        <rect width="320" height="180" fill={`url(#glow-${slug})`} />
        {/* currentColor lets one generated string take any accent. */}
        <g
          style={{ color: accent }}
          opacity="0.72"
          dangerouslySetInnerHTML={{ __html: markup }}
        />
        <rect width="320" height="180" fill={`url(#fade-${slug})`} />
      </svg>

      <div className="absolute bottom-3 left-3">
        <span
          className={`tile-emoji ${size === "hero" ? "text-5xl" : "text-3xl"}`}
          aria-hidden="true"
          style={{ filter: `drop-shadow(0 0 12px ${accent}aa)` }}
        >
          {emoji}
        </span>
      </div>
    </div>
  );
}
