import { leaderboard, positions, shared } from "../../../lib/store";
import { valid } from "../../../lib/scoring";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const ids = new URL(req.url).searchParams.getAll("handle");
  if (ids.length > 2 || ids.some((id) => !valid.test(id)))
    return Response.json({ error: "Invalid handles" }, { status: 400 });
  try {
    const [profiles, standings] = await Promise.all([
      leaderboard(),
      ids.length ? positions(ids) : undefined,
    ]);
    return Response.json(
      { profiles, shared, standings },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json({ error: "Leaderboard unavailable" }, { status: 503 });
  }
}
