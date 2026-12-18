import {
  score,
  valid,
  type Submission,
  type Player,
  type User,
} from "./scoring.ts";
import { cached, save, reserve, wait } from "./store.ts";
export class LookupError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}
const requests = new Map<string, Promise<Player>>();
async function call<T>(path: string): Promise<T[]> {
  for (let attempt = 0; attempt < 2; attempt++) {
    await reserve();
    try {
      const res = await fetch("https://codeforces.com/api/" + path, {
        cache: "no-store",
        signal: AbortSignal.timeout(18000),
      });
      const body = await res.json();
      if (res.ok && body.status === "OK" && Array.isArray(body.result))
        return body.result;
      if (/not found|invalid handle/i.test(body.comment ?? ""))
        throw new LookupError("Handle not found. Check the spelling.", 404);
    } catch (e) {
      if (e instanceof LookupError) throw e;
    }
    if (!attempt) await wait(2400);
  }
  throw new LookupError(
    "Codeforces is unavailable. Please try again shortly.",
    503,
  );
}
async function load(handle: string, key: string) {
  const hit = await cached(key);
  if (hit) return hit;
  const [user] = await call<User>("user.info?handles=" + handle);
  if (!user || user.handle.toLowerCase() !== key)
    throw new LookupError("Handle not found.", 404);
  const changes = await call<{ newRating: number }>(
    "user.rating?handle=" + user.handle,
  );
  const history = changes.map((c) => c.newRating);
  if (!history.every(Number.isFinite)) throw Error("Invalid ratings");
  const submissions: Submission[] = [];
  const count = 5000;
  for (let from = 1; ; from += count) {
    if (
      from > 100000 &&
      (
        await call<Submission>(
          "user.status?handle=" + user.handle + "&from=" + from + "&count=1",
        )
      ).length
    )
      throw new LookupError(
        "This history is too large to process completely.",
        422,
      );
    if (from > 100000) break;
    const page = await call<Submission>(
      "user.status?handle=" + user.handle + "&from=" + from + "&count=" + count,
    );
    submissions.push(...page);
    if (page.length < count) break;
  }
  const result = score(user, history, submissions);
  await save(result);
  return result;
}
export async function lookup(handle: string) {
  if (!valid.test(handle))
    throw new LookupError("Enter a valid Codeforces handle.", 400);
  const key = handle.toLowerCase();
  const current = requests.get(key);
  if (current) return current;
  if (requests.size >= 8)
    throw new LookupError("Lookup queue is full. Please retry shortly.", 429);
  const task = load(handle, key).finally(() => requests.delete(key));
  requests.set(key, task);
  return task;
}
