import { leaderboard, shared } from "../../../lib/store";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    return Response.json(
      { profiles: await leaderboard(), shared },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json({ error: "Leaderboard unavailable" }, { status: 503 });
  }
}
