# Standings — backend

Repo `D:\beavergaming`. Do not commit, push, or start a server. Do not edit UI files (`app/components`, `app/account`, `app/leaderboard`, `app/page.tsx`, `app/globals.css`).

Create `lib/platform/server/standings.ts` with exactly this module. It must not import `server-only` or `next/headers`. Tests pass a `StorageAdapter` in.

```ts
import type { StorageAdapter } from "@/lib/platform/storage/types";

const SCOPE = "standings";
const INDEX_KEY = "index";
const MAX_PLAY_SECONDS = 4 * 60 * 60;
const MAX_RUNS_REMEMBERED = 40;
const BOARD_SIZE = 25;
const MAX_PLAYERS = 2000;

export type BoardName = "points" | "coins" | "playtime";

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

export interface StandingRow {
  rank: number;
  name: string;
  value: number;
}

function cleanName(name: string, playerId: string): string {
  const trimmed = name.replace(/[\u0000-\u001f]/g, "").trim().slice(0, 24);
  if (trimmed) return trimmed;
  const tail = playerId.replace(/[^a-z0-9]/gi, "").slice(-4);
  return tail ? `Guest ${tail}` : "Guest";
}

function empty(playerId: string, displayName: string): PlayerStats {
  return {
    playerId,
    displayName: cleanName(displayName, playerId),
    playSeconds: 0,
    runs: 0,
    tokensEarned: 0,
    bestByGame: {},
    recentRuns: [],
    updatedAt: new Date().toISOString(),
  };
}

export function clampPlaySeconds(value: unknown): number {
  const n = typeof value === "number" ? value : Number.NaN;
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(MAX_PLAY_SECONDS, Math.floor(n));
}

export async function recordRun(
  storage: StorageAdapter,
  input: {
    playerId: string;
    displayName: string;
    gameId: string;
    score: number;
    granted: number;
    playSeconds: number;
    runId?: string;
  },
): Promise<void> {
  const key = `player:${input.playerId}`;
  const current =
    (await storage.get<PlayerStats>(SCOPE, key)) ??
    empty(input.playerId, input.displayName);
  if (input.runId && current.recentRuns.includes(input.runId)) return;

  const score = Number.isFinite(input.score) && input.score > 0 ? input.score : 0;
  const granted =
    Number.isFinite(input.granted) && input.granted > 0 ? Math.floor(input.granted) : 0;
  const playSeconds = clampPlaySeconds(input.playSeconds);
  const best = { ...current.bestByGame };
  if (score > 0 && input.gameId) {
    best[input.gameId] = Math.max(best[input.gameId] ?? 0, score);
  }
  const recent = input.runId
    ? [...current.recentRuns, input.runId].slice(-MAX_RUNS_REMEMBERED)
    : current.recentRuns;

  const next: PlayerStats = {
    playerId: input.playerId,
    displayName: cleanName(input.displayName, input.playerId),
    playSeconds: current.playSeconds + playSeconds,
    runs: current.runs + 1,
    tokensEarned: current.tokensEarned + granted,
    bestByGame: best,
    recentRuns: recent,
    updatedAt: new Date().toISOString(),
  };
  await storage.set(SCOPE, key, next);

  const index = (await storage.get<string[]>(SCOPE, INDEX_KEY)) ?? [];
  if (!index.includes(input.playerId)) {
    await storage.set(SCOPE, INDEX_KEY, [...index, input.playerId].slice(-MAX_PLAYERS));
  }
}

function pointsOf(stats: PlayerStats, gameId?: string): number {
  if (gameId) return stats.bestByGame[gameId] ?? 0;
  return Object.values(stats.bestByGame).reduce((sum, n) => sum + (n > 0 ? n : 0), 0);
}

export async function readBoard(
  storage: StorageAdapter,
  board: BoardName,
  gameId?: string,
): Promise<StandingRow[]> {
  const index = (await storage.get<string[]>(SCOPE, INDEX_KEY)) ?? [];
  const rows: StandingRow[] = [];
  for (const playerId of index) {
    const stats = await storage.get<PlayerStats>(SCOPE, `player:${playerId}`);
    if (!stats) continue;
    const value =
      board === "coins"
        ? stats.tokensEarned
        : board === "playtime"
          ? stats.playSeconds
          : pointsOf(stats, gameId);
    if (value <= 0) continue;
    rows.push({ rank: 0, name: stats.displayName || "Guest", value });
  }
  rows.sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
  return rows.slice(0, BOARD_SIZE).map((row, i) => ({ ...row, rank: i + 1 }));
}

export async function readPlayerStats(
  storage: StorageAdapter,
  playerId: string,
): Promise<PlayerStats | null> {
  return storage.get<PlayerStats>(SCOPE, `player:${playerId}`);
}
```

## Wire the score route

Edit `app/api/economy/score/route.ts` only.

- Parse optional `playSeconds` from the JSON body (a number, otherwise ignore).
- After `grantForRequest` returns, call `recordRun`. A failure there must be logged and must not fail the score response.
- Player id: `resolveServerPlayerId()` from `@/lib/platform/server/getServerEconomy`.
- Display name: `(await getCurrentUser())?.displayName ?? ""` from `@/lib/auth/server`.
- Storage: `getServerAdapter()` from the same economy module.
- Pass `outcome.granted`, the posted score, `clampPlaySeconds(playSeconds)`, and `runId` when it is a string.
- Keep the existing high-score call and the JSON response shape (`...outcome, isRecord`).

## Session length from the cartridge

Edit `lib/platform/useCartridge.ts` only.

- `postScore` gains a fourth argument `playSeconds: number` and puts it on the JSON body next to `gameId`, `score`, and `runId`.
- Inside `useCartridge`, keep a ref `sessionMark` set to `Date.now()` when the hook mounts.
- `reportScore` computes `playSeconds` as whole seconds since `sessionMark`, then sets `sessionMark` to now, and passes that number to `postScore`.
- Store that same number on a ref the unload beacon already closes over, and add `playSeconds` to the beacon JSON. Do not send a second, different duration. The server ignores a repeated `runId`.
- Do not change award, balance, or pause behavior.

## Routes

`app/api/leaderboard/route.ts` — GET.

- Query `board`: `coins` or `playtime`, anything else means `points`.
- Query `game`: optional. If present and it is not a slug in `games` from `@/lib/games`, ignore it.
- `readBoard(getServerAdapter(), board, game)`.
- JSON `{ board, game: game ?? null, rows }`.
- On throw, `{ board, game: null, rows: [] }` with status 200. The page must still render.

`app/api/me/stats/route.ts` — GET.

- `playerId = await resolveServerPlayerId()`, `user = await getCurrentUser()`.
- `stats = await readPlayerStats(getServerAdapter(), playerId)`.
- JSON:
  - `signedIn` boolean
  - `displayName` from the user, or `stats.displayName`, or `"Guest"`
  - `playSeconds`, `runs`, `tokensEarned` (0 when stats is null)
  - `bestByGame` object (empty when null)
- Do not return `recentRuns` or `playerId`.

## Test

Create `lib/platform/server/__tests__/standings.test.ts` using `MemoryAdapter` and vitest.

- A higher score replaces the best for that game. A lower one does not.
- The same `runId` does not add a second run, more play time, or more tokens.
- Two different run ids do add up.
- `readBoard(..., "points")` with no game sums bests. With a game id it uses only that game.
- `readBoard(..., "coins")` orders by `tokensEarned`.
- `readBoard(..., "playtime")` orders by seconds.
- A blank display name becomes `Guest` plus the last four alphanumeric characters of the id.
- `clampPlaySeconds(999999)` is `14400`. `clampPlaySeconds(-5)` is `0`.

Do not edit the adapter interface. Do not run the suite.
