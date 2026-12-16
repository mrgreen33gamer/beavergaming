import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/server";
import {
  getServerAdapter,
  resolveServerPlayerId,
} from "@/lib/platform/server/getServerEconomy";
import { readPlayerStats } from "@/lib/platform/server/standings";

export async function GET() {
  const playerId = await resolveServerPlayerId();
  const user = await getCurrentUser();
  const stats = await readPlayerStats(getServerAdapter(), playerId);
  return NextResponse.json({
    signedIn: Boolean(user),
    displayName: user?.displayName || stats?.displayName || "Guest",
    playSeconds: stats?.playSeconds ?? 0,
    runs: stats?.runs ?? 0,
    tokensEarned: stats?.tokensEarned ?? 0,
    bestByGame: stats?.bestByGame ?? {},
  });
}
