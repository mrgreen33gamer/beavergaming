import { beforeEach, describe, expect, it } from "vitest";
import { MemoryAdapter, __resetMemoryAdapter } from "../memoryAdapter";
import {
  clampPlaySeconds,
  readBoard,
  readPlayerStats,
  recordRun,
} from "../standings";

describe("standings", () => {
  let storage: MemoryAdapter;

  beforeEach(() => {
    __resetMemoryAdapter();
    storage = new MemoryAdapter();
  });

  it("keeps the higher score as the best for that game", async () => {
    await recordRun(storage, {
      playerId: "ada",
      displayName: "Ada",
      gameId: "snake",
      score: 100,
      granted: 1,
      playSeconds: 10,
      runId: "high-1",
    });
    await recordRun(storage, {
      playerId: "ada",
      displayName: "Ada",
      gameId: "snake",
      score: 250,
      granted: 1,
      playSeconds: 10,
      runId: "high-2",
    });
    await recordRun(storage, {
      playerId: "ada",
      displayName: "Ada",
      gameId: "snake",
      score: 40,
      granted: 1,
      playSeconds: 10,
      runId: "high-3",
    });

    const stats = await readPlayerStats(storage, "ada");
    expect(stats?.bestByGame.snake).toBe(250);
  });

  it("ignores a repeated runId", async () => {
    const input = {
      playerId: "ada",
      displayName: "Ada",
      gameId: "snake",
      score: 100,
      granted: 4,
      playSeconds: 25,
      runId: "same-run",
    };
    await recordRun(storage, input);
    await recordRun(storage, { ...input, score: 500, granted: 9, playSeconds: 80 });

    const stats = await readPlayerStats(storage, "ada");
    expect(stats?.runs).toBe(1);
    expect(stats?.playSeconds).toBe(25);
    expect(stats?.tokensEarned).toBe(4);
    expect(stats?.bestByGame.snake).toBe(100);
  });

  it("adds runs, play time, and tokens across different run ids", async () => {
    await recordRun(storage, {
      playerId: "ada",
      displayName: "Ada",
      gameId: "snake",
      score: 100,
      granted: 3,
      playSeconds: 10,
      runId: "run-1",
    });
    await recordRun(storage, {
      playerId: "ada",
      displayName: "Ada",
      gameId: "snake",
      score: 50,
      granted: 4,
      playSeconds: 15,
      runId: "run-2",
    });

    const stats = await readPlayerStats(storage, "ada");
    expect(stats?.runs).toBe(2);
    expect(stats?.playSeconds).toBe(25);
    expect(stats?.tokensEarned).toBe(7);
  });

  it("sums bests for the points board and can limit that to one game", async () => {
    await recordRun(storage, {
      playerId: "ada",
      displayName: "Ada",
      gameId: "snake",
      score: 100,
      granted: 1,
      playSeconds: 10,
      runId: "a1",
    });
    await recordRun(storage, {
      playerId: "ada",
      displayName: "Ada",
      gameId: "pong",
      score: 40,
      granted: 1,
      playSeconds: 10,
      runId: "a2",
    });
    await recordRun(storage, {
      playerId: "bea",
      displayName: "Bea",
      gameId: "snake",
      score: 70,
      granted: 1,
      playSeconds: 10,
      runId: "b1",
    });

    const all = await readBoard(storage, "points");
    expect(all).toEqual([
      { rank: 1, name: "Ada", value: 140 },
      { rank: 2, name: "Bea", value: 70 },
    ]);

    const snake = await readBoard(storage, "points", "snake");
    expect(snake).toEqual([
      { rank: 1, name: "Ada", value: 100 },
      { rank: 2, name: "Bea", value: 70 },
    ]);
  });

  it("orders the coins board by tokens earned", async () => {
    await recordRun(storage, {
      playerId: "ada",
      displayName: "Ada",
      gameId: "snake",
      score: 999,
      granted: 2,
      playSeconds: 10,
      runId: "c1",
    });
    await recordRun(storage, {
      playerId: "bea",
      displayName: "Bea",
      gameId: "snake",
      score: 1,
      granted: 9,
      playSeconds: 10,
      runId: "c2",
    });

    const rows = await readBoard(storage, "coins");
    expect(rows).toEqual([
      { rank: 1, name: "Bea", value: 9 },
      { rank: 2, name: "Ada", value: 2 },
    ]);
  });

  it("orders the playtime board by seconds", async () => {
    await recordRun(storage, {
      playerId: "ada",
      displayName: "Ada",
      gameId: "snake",
      score: 10,
      granted: 1,
      playSeconds: 30,
      runId: "t1",
    });
    await recordRun(storage, {
      playerId: "bea",
      displayName: "Bea",
      gameId: "snake",
      score: 10,
      granted: 1,
      playSeconds: 90,
      runId: "t2",
    });

    const rows = await readBoard(storage, "playtime");
    expect(rows).toEqual([
      { rank: 1, name: "Bea", value: 90 },
      { rank: 2, name: "Ada", value: 30 },
    ]);
  });

  it("names a blank display name Guest plus the last four alphanumeric characters", async () => {
    await recordRun(storage, {
      playerId: "player-ab12",
      displayName: "   ",
      gameId: "snake",
      score: 10,
      granted: 1,
      playSeconds: 5,
      runId: "name-1",
    });

    const stats = await readPlayerStats(storage, "player-ab12");
    expect(stats?.displayName).toBe("Guest ab12");
  });

  it("clamps play seconds to the four-hour cap and drops negatives", () => {
    expect(clampPlaySeconds(999999)).toBe(14400);
    expect(clampPlaySeconds(-5)).toBe(0);
  });
});
