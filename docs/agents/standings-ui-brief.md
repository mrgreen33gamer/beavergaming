# Standings — pages

Repo `D:\beavergaming`. Do not commit, push, or start a server. Do not run tests.

You may edit only:

- `app/leaderboard/page.tsx` (new)
- `app/components/Header.tsx`
- `app/account/page.tsx`

Do not edit `lib/**`, `app/api/**`, or `app/games/**`.

The backend module will exist at `@/lib/platform/server/standings` with:

```ts
export type BoardName = "points" | "coins" | "playtime";
export interface StandingRow { rank: number; name: string; value: number }
export interface PlayerStats {
  playerId: string;
  displayName: string;
  playSeconds: number;
  runs: number;
  tokensEarned: number;
  bestByGame: Record<string, number>;
  recentRuns: string[];
  updatedAt: string;
}
export function readBoard(storage, board: BoardName, gameId?: string): Promise<StandingRow[]>
export function readPlayerStats(storage, playerId: string): Promise<PlayerStats | null>
```

Storage and the current player:

```ts
import { getServerAdapter, resolveServerPlayerId } from "@/lib/platform/server/getServerEconomy";
```

`games` from `@/lib/games` has `slug` and `title`.

## Look

Match the lodge that is already on the site. Use the existing classes: `t-display-lg`, `t-display-md`, `t-body`, `t-caption`, `t-label`, `num`. Colors only through the CSS variables `--foreground`, `--muted`, `--accent`, `--surface`, `--surface-2`, `--border`, `--coin`, `--crt-green`. No new palette. No emoji. No scanlines.

`Header` and `Footer` wrap every page, same as `app/account/page.tsx`.

## Header

In `app/components/Header.tsx`, add a "Board" link to `/leaderboard` immediately before `<TokenBalance />`. Same classes as the Sign in link. Do not change genre logic.

## /leaderboard

Server component. Next 16: `searchParams` is a Promise. Await it.

```tsx
export default async function LeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<{ board?: string; game?: string }>;
})
```

`board` is `coins` or `playtime` or else `points`. `game` is used only when `board` is `points` and the slug exists in `games`.

Call `readBoard(getServerAdapter(), board, game)`.

Page title "The board". One sentence under it: "Best scores, B-Tokens earned, and time in game."

Three links, not buttons that hide content:

- `/leaderboard?board=points` — Points
- `/leaderboard?board=coins` — Coins
- `/leaderboard?board=playtime` — Play time

The active link uses `text-[var(--accent)]` and `aria-current="page"`.

When the board is points, a second row of links: "All games" to `/leaderboard?board=points`, then one link per game ` /leaderboard?board=points&game=${slug}` showing `game.title`. Active game uses the accent. This row can wrap.

A table (real `<table>`) with a caption that names the board. Columns: Rank, Player, and the value header:

- points → "Points" (a single game's best, or the sum of bests when no game is selected)
- coins → "Earned"
- playtime → "Time"

Format play time as `Hh Mm` when at least an hour, otherwise `Mm`. Zero minutes shows `0m`. Numbers use the `num` class.

Empty body: one row, colspan 3, "No runs yet. Finish a game and your name lands here."

Top 25 comes from `readBoard`. Do not slice again.

## Account

`app/account/page.tsx` already loads the user and the balance. After the existing `<dl>`, add a section "Your record".

`const stats = await readPlayerStats(getServerAdapter(), await resolveServerPlayerId())`.

Show:

- Time in game (same format)
- Runs
- B-Tokens earned (`stats.tokensEarned`, class `num`, color `var(--coin)`). This is lifetime earned, not the balance already shown above. Label it "Earned", not "Balance".
- Best scores: up to 8, highest first, game title from `games`, then the score. If `bestByGame` is empty or stats is null: "No finished runs yet."

Keep the sign-out row. Do not remove the balance row.

## Done

List files changed. Do not claim tests passed.
