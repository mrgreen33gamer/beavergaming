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
