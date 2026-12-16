/** Gold coin for B-Tokens. Callers set color to var(--coin). */
export default function CoinMark() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="8" cy="8" r="7" fill="currentColor" />
      <circle
        cx="8"
        cy="8"
        r="4.25"
        fill="none"
        stroke="var(--beam)"
        strokeWidth="1.25"
      />
    </svg>
  );
}
