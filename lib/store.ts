import type { Player } from "./scoring.ts";
const url = process.env.SUPABASE_URL,
  key = process.env.SUPABASE_PUBLISHABLE_KEY,
  token = process.env.CF_STORAGE_TOKEN;
const store = globalThis as typeof globalThis & {
  cfMemory?: Map<string, Player>;
};
const memory = (store.cfMemory ??= new Map<string, Player>());
export const shared = !!(url && key && token);
async function db(
  op: "slot" | "positions" | "top" | "put" | "get",
  args: { k?: string; payload?: Player } = {},
) {
  const res = await fetch(url + "/rest/v1/rpc/cf_access", {
    cache: "no-store",
    method: "POST",
    redirect: "error",
    headers: {
      apikey: key!,
      "Content-Type": "application/json",
      "x-cf-token": token!,
    },
    body: JSON.stringify({ op, ...args }),
    signal: AbortSignal.timeout(9000),
  });
  if (!res.ok) throw Error("Storage unavailable");
  const s = await res.text();
  return s ? JSON.parse(s) : null;
}
export async function cached(key: string): Promise<Player | undefined> {
  const p = shared ? await db("get", { k: key }) : memory.get(key);
  return p && Date.now() - p.updated < 86400000 ? p : undefined;
}
export async function save(p: Player) {
  const handle = p.handle.toLowerCase();
  if (shared) return db("put", { payload: p });
  memory.set(handle, p);
  if (memory.size > 1000) memory.delete(memory.keys().next().value!);
}
function orderedProfiles() {
  return [...memory.values()].sort(
    (a, b) =>
      b.worth - a.worth ||
      (a.handle.toLowerCase() < b.handle.toLowerCase() ? -1 : 1),
  );
}
export type Standings = { total: number; ranks: Record<string, number> };
export async function positions(ids: string[]): Promise<Standings> {
  const keys = ids.map((id) => id.toLowerCase());
  if (shared) return db("positions", { k: keys.join(",") });
  const all = orderedProfiles();
  const ranks: Record<string, number> = Object.create(null);
  all.forEach((p, i) => {
    const handle = p.handle.toLowerCase();
    if (handle === "tourist" || keys.includes(handle)) ranks[handle] = i + 1;
  });
  return { total: all.length, ranks };
}
export async function leaderboard() {
  if (shared) return db("top");
  const list = orderedProfiles().slice(0, 50);
  return list.map(({ handle, worth, avatar }) => ({ handle, worth, avatar }));
}
export const wait = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));
let nextSlot = 0;
export async function reserve() {
  if (shared) {
    for (let i = 0; i < 20; i++) {
      const delay = await db("slot");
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
