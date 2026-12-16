import { redirect } from "next/navigation";
import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";
import SignOutButton from "@/app/components/SignOutButton";
import CoinMark from "@/app/components/CoinMark";
import { getCurrentUser } from "@/lib/auth/server";
import { games } from "@/lib/games";
import { getServerAdapter, getServerEconomy, resolveServerPlayerId } from "@/lib/platform/server/getServerEconomy";
import { readPlayerStats, type PlayerStats } from "@/lib/platform/server/standings";
import { levelProgress, rankFor, earnMultiplier, MAX_LEVEL } from "@/lib/platform/progression";

function formatPlayTime(seconds: number): string {
  const total = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (hours >= 1) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

function topScores(stats: PlayerStats | null): { slug: string; title: string; score: number }[] {
  if (!stats || Object.keys(stats.bestByGame).length === 0) return [];
  return Object.entries(stats.bestByGame)
    .map(([slug, score]) => ({
      slug,
      title: games.find((g) => g.slug === slug)?.title ?? slug,
      score,
    }))
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
    .slice(0, 8);
}

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { economy } = await getServerEconomy();
  const balance = await economy.getBalance();

  const { level, intoLevel, needed } = levelProgress(user.xp ?? 0);
  const rank = rankFor(level);
  const bonus = Math.round((earnMultiplier(level) - 1) * 100);
  const pct = needed > 0 ? Math.min(100, Math.round((intoLevel / needed) * 100)) : 100;
  const stats = await readPlayerStats(getServerAdapter(), await resolveServerPlayerId());
  const best = topScores(stats);

  return (
    <>
      <Header />
      <main className="flex-1 max-w-3xl mx-auto px-6 py-12 w-full">
        <h1 className="t-display-lg text-[var(--accent)] mb-8">YOUR ACCOUNT</h1>

        <dl className="rounded-lg border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border)]">
          <div className="flex justify-between items-baseline gap-4 p-5">
            <dt className="t-label text-[var(--muted)]">Display name</dt>
            <dd className="t-body text-[var(--foreground)]">{user.displayName}</dd>
          </div>
          <div className="flex justify-between items-baseline gap-4 p-5">
            <dt className="t-label text-[var(--muted)]">Email</dt>
            <dd className="t-body text-[var(--foreground)] text-right break-all">
              {user.email}
              {!user.emailVerified && (
                <span className="t-caption block text-[var(--accent-hot)]">
                  unconfirmed — check your inbox
                </span>
              )}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 p-5">
            <dt className="t-label text-[var(--muted)]">B-Tokens</dt>
            <dd className="t-body flex items-center gap-1.5" style={{ color: "var(--coin)" }}>
              <CoinMark />
              <span className="num">{balance}</span>
            </dd>
          </div>
          <div className="p-5">
            <div className="flex justify-between items-baseline gap-4">
              <dt className="t-label text-[var(--muted)]">Rank</dt>
              <dd className="t-body text-[var(--foreground)]">
                {rank.name} · Level {level}
                {bonus >= 1 && (
                  <span className="t-caption block text-[var(--crt-green)]">
                    +{bonus}% earn bonus
                  </span>
                )}
              </dd>
            </div>
            <div
              className="mt-3 h-2 overflow-hidden rounded border border-[var(--border)] bg-[var(--surface-2)]"
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Progress to level ${Math.min(MAX_LEVEL, level + 1)}`}
            >
              <div className="h-full bg-[var(--accent)]" style={{ width: `${pct}%` }} />
            </div>
            <p className="t-caption mt-2 text-[var(--muted)]">
              {level >= MAX_LEVEL
                ? "Maximum level reached."
                : `${intoLevel} / ${needed} XP to level ${level + 1}`}
            </p>
          </div>
        </dl>

        <section className="mt-10" aria-labelledby="your-record">
          <h2 id="your-record" className="t-display-md mb-4 text-[var(--foreground)]">
            Your record
          </h2>
          <dl className="rounded-lg border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border)]">
            <div className="flex justify-between items-baseline gap-4 p-5">
              <dt className="t-label text-[var(--muted)]">Time in game</dt>
              <dd className="num t-body text-[var(--foreground)]">
                {formatPlayTime(stats?.playSeconds ?? 0)}
              </dd>
            </div>
            <div className="flex justify-between items-baseline gap-4 p-5">
              <dt className="t-label text-[var(--muted)]">Runs</dt>
              <dd className="num t-body text-[var(--foreground)]">{stats?.runs ?? 0}</dd>
            </div>
            <div className="flex justify-between items-baseline gap-4 p-5">
              <dt className="t-label text-[var(--muted)]">Earned</dt>
              <dd className="num t-body text-[var(--coin)]">{stats ? stats.tokensEarned : 0}</dd>
            </div>
            <div className="p-5">
              <dt className="t-label text-[var(--muted)]">Best scores</dt>
              {best.length === 0 ? (
                <dd className="t-body mt-3 text-[var(--muted)]">No finished runs yet.</dd>
              ) : (
                <dd className="mt-3">
                  <ol className="divide-y divide-[var(--border)]">
                    {best.map((row) => (
                      <li
                        key={row.slug}
                        className="flex items-baseline justify-between gap-4 py-2"
                      >
                        <span className="t-body text-[var(--foreground)]">{row.title}</span>
                        <span className="num t-body text-[var(--foreground)]">{row.score}</span>
                      </li>
                    ))}
                  </ol>
                </dd>
              )}
            </div>
          </dl>
        </section>

        <div className="mt-8 flex items-center gap-4 flex-wrap">
          <SignOutButton />
          <span className="t-caption text-[var(--muted)]">
            Signing out returns you to guest play — your account keeps its tokens.
          </span>
        </div>
      </main>
      <Footer />
    </>
  );
}
