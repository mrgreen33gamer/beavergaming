/** Side-view lodge mark. Decorative; the word "Beaver" stays the name. */
export default function BeaverMark() {
  return (
    <svg
      width="48"
      height="36"
      viewBox="0 0 48 36"
      aria-hidden="true"
      fill="currentColor"
      className="shrink-0 text-[var(--accent)]"
    >
      <path
        fill="var(--coin)"
        d="M18 25 9.2 20.6 3.4 23 1.4 27.8 3.6 32.2 9.4 34.2 18 29.6Z"
      />
      <ellipse cx="25.5" cy="23.8" rx="11.6" ry="10.2" />
      <ellipse cx="36.8" cy="16.6" rx="7.2" ry="6" />
      <path d="M33.6 12 35.6 2.4 38 11.4Z" />
      <path d="M41 14.2 46.2 14.6 47 17 46.2 19.2 41 18.8Z" />
      <rect x="43.1" y="18.5" width="3" height="6" fill="var(--foreground)" />
      <circle cx="39" cy="14.4" r="1.4" fill="var(--foreground)" />
    </svg>
  );
}
