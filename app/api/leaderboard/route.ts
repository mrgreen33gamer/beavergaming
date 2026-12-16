import { NextResponse } from "next/server";
import { games } from "@/lib/games";
import { getServerAdapter } from "@/lib/platform/server/getServerEconomy";
import { readBoard, type BoardName } from "@/lib/platform/server/standings";

export async function GET(req: Request) {
  let board: BoardName = "points";
  try {
    const url = new URL(req.url);
    const raw = url.searchParams.get("board");
    if (raw === "coins" || raw === "playtime") board = raw;
    const requested = url.searchParams.get("game");
    const game =
      requested && games.some((entry) => entry.slug === requested)
        ? requested
        : undefined;
    const rows = await readBoard(getServerAdapter(), board, game);
    return NextResponse.json({ board, game: game ?? null, rows });
  } catch {
    return NextResponse.json({ board, game: null, rows: [] }, { status: 200 });
  }
}
