import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/app/components/Header";
import Footer from "@/app/components/Footer";
import { games } from "@/lib/games";
import { getServerAdapter } from "@/lib/platform/server/getServerEconomy";
import { readBoard, type BoardName } from "@/lib/platform/server/standings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "The board — Beaver Gaming",
  description: "Best scores, B-Tokens earned, and time in game.",
};

const BOARDS: { id: BoardName; label: string }[] = [
  { id: "points", label: "Points" },
  { id: "coins", label: "Coins" },
  { id: "playtime", label: "Play time" },
];

function formatPlayTime(seconds: number): string {
  const total = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (hours >= 1) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

function linkClass(active: boolean): string {
  return `t-body whitespace-nowrap rounded px-3 py-1 transition-colors ${
    active
      ? "text-[var(--accent)]"
      : "text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--accent-hot)]"
  }`;
}

export default async function LeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<{ board?: string; game?: string }>;
}) {
  const params = await searchParams;
  const board: BoardName =
    params.board === "coins" || params.board === "playtime" ? params.board : "points";
  const selected =
    board === "points" ? games.find((g) => g.slug === params.game) : undefined;
  const game = selected?.slug;
  const rows = await readBoard(getServerAdapter(), board, game);

  const valueHeader = board === "coins" ? "Earned" : board === "playtime" ? "Time" : "Points";
  const caption =
    board === "coins" ? "Coins" : board === "playtime" ? "Play time" : selected ? `Points · ${selected.title}` : "Points";

  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-12">
        <h1 className="t-display-lg text-[var(--accent)]">The board</h1>
        <p className="t-body mt-3 text-[var(--muted)]">
          Best scores, B-Tokens earned, and time in game.
        </p>

        <nav aria-label="Boards" className="mt-8 flex flex-wrap gap-1">
          {BOARDS.map((item) => {
            const active = board === item.id;
            return (
              <Link
                key={item.id}
                href={`/leaderboard?board=${item.id}`}
                aria-current={active ? "page" : undefined}
                className={linkClass(active)}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {board === "points" && (
          <nav aria-label="Games" className="mt-3 flex flex-wrap gap-1">
            <Link
              href="/leaderboard?board=points"
              aria-current={game ? undefined : "page"}
              className={linkClass(!game)}
            >
              All games
            </Link>
            {games.map((g) => {
              const active = game === g.slug;
              return (
                <Link
                  key={g.slug}
                  href={`/leaderboard?board=points&game=${g.slug}`}
                  aria-current={active ? "page" : undefined}
                  className={linkClass(active)}
                >
                  {g.title}
                </Link>
              );
            })}
          </nav>
        )}

        <div className="mt-8 overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full border-collapse text-left">
            <caption className="t-label px-5 py-4 text-left text-[var(--muted)]">{caption}</caption>
            <thead>
              <tr className="border-t border-[var(--border)]">
                <th scope="col" className="t-label px-5 py-3 text-[var(--muted)]">
                  Rank
                </th>
                <th scope="col" className="t-label px-5 py-3 text-[var(--muted)]">
                  Player
                </th>
                <th scope="col" className="t-label px-5 py-3 text-right text-[var(--muted)]">
                  {valueHeader}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={3} className="t-body px-5 py-8 text-center text-[var(--muted)]">
                    No runs yet. Finish a game and your name lands here.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.rank} className="border-t border-[var(--border)]">
                    <td className="num t-body px-5 py-3 text-[var(--foreground)]">{row.rank}</td>
                    <td className="t-body px-5 py-3 text-[var(--foreground)]">{row.name}</td>
                    <td className="num t-body px-5 py-3 text-right text-[var(--foreground)]">
                      {board === "playtime" ? formatPlayTime(row.value) : row.value}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </main>
      <Footer />
    </>
  );
}
