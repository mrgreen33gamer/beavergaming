import Link from "next/link";
import Image from "next/image";
import Header from "./components/Header";
import Footer from "./components/Footer";
import GameLibrary from "./components/GameLibrary";
import GameCover from "./components/GameCover";
import { getCardImage } from "@/lib/cardImage";
import { games, getFeaturedGame, categories } from "@/lib/games";

export default function Home() {
  const featured = getFeaturedGame();
  const featuredArt = getCardImage(featured);

  return (
    <>
      <Header activeCat="all" />
      <main className="w-full flex-1">
        {/* Hero */}
        <section className="hero-band border-b border-[var(--border)]">
          <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 sm:py-20 lg:grid-cols-5 lg:items-center">
            <div className="lg:col-span-3">
              <p className="t-label mb-4 inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-[var(--muted)]">
                {games.length} games · free
              </p>

              <h2 className="t-display-hero mb-5 text-[var(--foreground)]">
                Play in the browser.
                <br />
                <span className="text-[var(--accent)]">Nothing to install.</span>
              </h2>

              <p className="t-body-lg mb-8 max-w-xl text-[var(--muted)]">
                {/* Explicit {" "} — JSX drops the space between an expression
                    and text that begins a line, which renders "43browser". */}
                {games.length}{" "}
                browser games, ready when you are. No installs, no paywalls, and
                an account is optional.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <Link
                  href={`/play/${featured.slug}`}
                  className="cta t-body inline-flex min-h-11 items-center rounded-xl bg-[var(--accent)] px-6 text-[#0c1210]"
                >
                  Play {featured.title}
                </Link>
                <Link
                  href="/genre/arcade"
                  className="t-body inline-flex min-h-11 items-center rounded-xl border border-[var(--border)] px-6 text-[var(--foreground)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  Browse the library
                </Link>
              </div>
            </div>

            {/* Featured cover */}
            <div className="lg:col-span-2">
              <Link
                href={`/play/${featured.slug}`}
                className="game-tile group block overflow-hidden rounded-xl bg-[var(--surface-2)]"
              >
                <div className="relative aspect-video overflow-hidden">
                  {featuredArt ? (
                    <Image
                      src={`/game-cards/${featuredArt}`}
                      alt=""
                      fill
                      priority
                      sizes="(max-width: 1024px) 90vw, 420px"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.06]"
                    />
                  ) : (
                    <GameCover
                      slug={featured.slug}
                      emoji={featured.emoji}
                      accent={featured.accent}
                      category={featured.category}
                      size="hero"
                    />
                  )}
                  <span className="t-label absolute left-3 top-3 rounded bg-[var(--crt-green)] px-2 py-0.5 text-[#0c1210]">
                    Featured
                  </span>
                </div>
                <div className="p-5">
                  <h3 className="t-display-sm text-[var(--foreground)]">
                    {featured.title}
                  </h3>
                  <p className="t-caption mt-2 text-[var(--muted)]">{featured.blurb}</p>
                </div>
              </Link>
            </div>
          </div>

          {/* Stat band */}
          <div className="border-t border-[var(--border)] bg-[var(--surface)]/60">
            <dl className="mx-auto grid max-w-6xl grid-cols-2 px-6 sm:grid-cols-4">
              {[
                { k: String(games.length), v: "games" },
                { k: String(categories.length), v: "genres" },
                { k: "0", v: "downloads" },
                { k: "0", v: "paywalls" },
              ].map((s) => (
                <div key={s.v} className="py-5 text-center">
                  <dt className="t-display-md num text-[var(--accent)]">{s.k}</dt>
                  <dd className="t-caption mt-1 text-[var(--muted)]">{s.v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <div className="mx-auto max-w-6xl px-6 py-12">
          <GameLibrary />

          <section className="mt-16 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
            <h2 className="t-display-md mb-3 text-[var(--foreground)]">Keep your tokens.</h2>
            <p className="t-body mx-auto mb-6 max-w-lg text-[var(--muted)]">
              You earn B-Tokens as you play. A free account takes them to any device.
            </p>
            <Link
              href="/register"
              className="cta t-body inline-flex min-h-11 items-center rounded-xl bg-[var(--accent)] px-6 text-[#0c1210]"
            >
              Create a free account
            </Link>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
