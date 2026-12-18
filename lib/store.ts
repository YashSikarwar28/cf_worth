import type { Player } from "./scoring.ts";
const url = process.env.SUPABASE_URL,
  secret = process.env.SUPABASE_SECRET_KEY;
const store = globalThis as typeof globalThis & {
  cfMemory?: Map<string, Player>;
};
const memory = (store.cfMemory ??= new Map<string, Player>());
export const shared = !!(url && secret);
async function db(path: string, body?: unknown) {
  const res = await fetch(url + "/rest/v1/" + path, {
    cache: "no-store",
    method: body ? "POST" : "GET",
    headers: {
      apikey: secret!,
      "Content-Type": "application/json",
      Prefer: path.startsWith("rpc")
        ? "return=representation"
        : "resolution=merge-duplicates,return=minimal",
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw Error("Storage unavailable");
  const s = await res.text();
  return s ? JSON.parse(s) : null;
}
export async function cached(key: string): Promise<Player | undefined> {
  const p = shared
    ? (
        await db("cf_profiles?select=data&handle=eq." + encodeURIComponent(key))
      )[0]?.data
    : memory.get(key);
  return p && Date.now() - p.updated < 86400000 ? p : undefined;
}
export async function save(p: Player) {
  const handle = p.handle.toLowerCase();
  if (shared)
    return db("cf_profiles?on_conflict=handle", {
      handle,
      worth: p.worth,
      data: p,
    });
  memory.set(handle, p);
  if (memory.size > 1000) memory.delete(memory.keys().next().value!);
}
export async function leaderboard() {
  const list: Player[] = shared
    ? (
        await db("cf_profiles?select=data&order=worth.desc,handle.asc&limit=50")
      ).map((r) => r.data)
    : [...memory.values()]
        .sort((a, b) => b.worth - a.worth || a.handle.localeCompare(b.handle))
        .slice(0, 50);
  return list.map(({ handle, worth, avatar }) => ({ handle, worth, avatar }));
}
export const wait = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));
let nextSlot = 0;
export async function reserve() {
  if (shared) {
    for (let i = 0; i < 20; i++) {
      const delay = await db("rpc/cf_slot", {});
      if (delay === 0) return;
      if (!Number.isFinite(delay)) throw Error("Queue unavailable");
      await wait(delay + Math.random() * 150);
    }
    throw Error("Queue busy");
  }
  const slot = Math.max(Date.now(), nextSlot);
  nextSlot = slot + 2200;
  await wait(slot - Date.now());
}
