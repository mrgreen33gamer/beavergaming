import Link from "next/link";
import { categories } from "@/lib/games";
import BeaverMark from "./BeaverMark";
import TokenBalance from "./TokenBalance";
import { getCurrentUser } from "@/lib/auth/server";

/**
 * `activeCat` marks the selected genre chip: "all" on the home page, a genre
 * id on /genre/[cat]. Routes that are not part of the browse hierarchy (e.g.
 * /play/[slug]) omit it entirely so no chip reads as selected.
 */
export default async function Header({ activeCat }: { activeCat?: string }) {
  const user = await getCurrentUser();

  return (
    <header className="border-b-2 border-[var(--beam-edge)] bg-[var(--beam)]">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <BeaverMark />
          <div>
            <h1 className="t-display-md text-[var(--foreground)]">Beaver</h1>
            <p className="t-caption text-[var(--muted)]">Free in the browser.</p>
          </div>
        </Link>

        <nav aria-label="Genres" className="flex flex-wrap gap-1">
          <Link
            href="/"
            aria-current={activeCat === "all" ? "page" : undefined}
            className={`t-body rounded px-3 py-1 transition-colors ${
              activeCat === "all"
                ? "bg-[var(--surface-2)] text-[var(--accent)]"
                : "text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--accent-hot)]"
            }`}
          >
            All
          </Link>
          {categories.map((c) => {
            const active = activeCat === c.id;
            return (
              <Link
                key={c.id}
                href={`/genre/${c.id}`}
                aria-current={active ? "page" : undefined}
                className={`t-body rounded px-3 py-1 transition-colors ${
                  active
                    ? "bg-[var(--surface-2)] text-[var(--accent)]"
                    : "text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--accent-hot)]"
                }`}
              >
                {c.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/leaderboard"
            className="t-body whitespace-nowrap rounded px-3 py-1 text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--accent-hot)]"
          >
            Board
          </Link>
          <TokenBalance />
          {user ? (
            <Link
              href="/account"
              className="t-body rounded px-3 py-1 text-[var(--foreground)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--accent-hot)]"
            >
              {user.displayName}
            </Link>
          ) : (
            <Link
              href="/login"
              className="t-body whitespace-nowrap rounded px-3 py-1 text-[var(--muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--accent-hot)]"
            >
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
