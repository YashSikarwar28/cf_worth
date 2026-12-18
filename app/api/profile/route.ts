import { lookup, LookupError } from "../../../lib/codeforces";
export const maxDuration = 60;
export async function GET(req: Request) {
  try {
    return Response.json(
      await lookup(new URL(req.url).searchParams.get("handle") || ""),
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    return Response.json(
      {
        error:
          e instanceof LookupError
            ? e.message
            : "Unable to verify the full profile. Try again later.",
      },
      { status: e instanceof LookupError ? e.status : 503 },
    );
  }
}
