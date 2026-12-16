import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/server";
import { grantForRequest } from "@/lib/platform/server/grant";
import {
  getServerAdapter,
  getServerEconomy,
  resolveServerPlayerId,
} from "@/lib/platform/server/getServerEconomy";
import { clampPlaySeconds, recordRun } from "@/lib/platform/server/standings";

export async function POST(req: Request) {
  try {
    let body: {
      gameId?: string;
      score?: number;
      runId?: string;
      playSeconds?: unknown;
    };
    try {
      body = (await req.json()) as {
        gameId?: string;
        score?: number;
        runId?: string;
        playSeconds?: unknown;
      };
    } catch {
      // Empty or non-JSON body is a malformed request, not a server fault.
      return NextResponse.json({ error: "invalid body" }, { status: 400 });
    }
    const gameId = typeof body.gameId === "string" ? body.gameId : "";
    const score = typeof body.score === "number" ? body.score : NaN;
    if (!gameId || !Number.isFinite(score)) {
      return NextResponse.json({ error: "invalid body" }, { status: 400 });
    }
    const playSeconds = typeof body.playSeconds === "number" ? body.playSeconds : undefined;
    const runId = typeof body.runId === "string" ? body.runId : undefined;

    // The single global high-score key stays for older reads. The board
    // itself is the per-player record written after the grant.
    const { save } = await getServerEconomy();
    const isRecord = await save.setHighScore(gameId, score);

    const outcome = await grantForRequest(gameId, (economy) =>
      economy.applyScore(gameId, score),
      runId,
    );

    try {
      await recordRun(getServerAdapter(), {
        playerId: await resolveServerPlayerId(),
        displayName: (await getCurrentUser())?.displayName ?? "",
        gameId,
        score,
        granted: outcome.granted,
        playSeconds: clampPlaySeconds(playSeconds),
        runId,
      });
    } catch (err) {
      // Standings are a side record. A failure here must not fail the score.
      console.error("[standings] recordRun failed", err);
    }

    return NextResponse.json({ ...outcome, isRecord });
  } catch (err) {
    const message = err instanceof Error ? err.message : "economy error";
    if (message.includes("not implemented")) {
      return NextResponse.json(
        { error: "mongo_not_ready" },
        { status: 503 },
      );
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
