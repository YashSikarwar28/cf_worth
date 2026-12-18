import test from "node:test";
import assert from "node:assert/strict";
import { score, weights } from "../lib/scoring.ts";
import { lookup } from "../lib/codeforces.ts";
import { leaderboard } from "../lib/store.ts";
const now = 1700000000000;
const submission = (n, week = 0) => ({
  verdict: "OK",
  creationTimeSeconds: now / 1000 - week * 604800,
  problem: { contestId: n, index: "A", rating: 2800 },
});
const user = { handle: "Example" };
test("unrated profiles preserve missing ratings and empty history", () => {
  const p = score(user, [], [], now);
  assert.equal(p.rating, "—");
  assert.equal(p.worth, 0);
  assert.equal(p.rank, "Unrated");
});
test("distinct accepted problems and rolling activity weeks", () => {
  const p = score(
    user,
    [],
    [
      submission(1),
      submission(1, 1),
      submission(2, 12),
      { ...submission(3), verdict: "WRONG_ANSWER" },
    ],
    now,
  );
  assert.equal(p.solved, 2);
  assert.equal(p.weeks, 2);
  assert.deepEqual(p.bins, [0, 0, 0, 2]);
});
test("weights and cap", () => {
  assert.deepEqual(weights, [30, 15, 20, 15, 10, 10]);
  const p = score(
    { ...user, rating: 4400, maxRating: 4400 },
    Array(250).fill(4000),
    Array.from({ length: 3000 }, (_, i) => submission(i + 1, i % 12)),
    now,
  );
  assert.equal(p.worth, 200000);
  assert.equal(
    score({ ...user, rating: 2000, maxRating: 2000 }, [], [], now).worth,
    45000,
  );
});
test("reject malformed input before any network requests", async () => {
  await assert.rejects(lookup("abc;xyz"), { status: 400 });
});
test("concurrent lookups share requests and populate the cache", async (t) => {
  const responses = [[user], [], [submission(1)]];
  const original = global.fetch;
  t.after(() => (global.fetch = original));
  global.fetch = async () =>
    Response.json({ status: "OK", result: responses.shift() });
  const [a, b] = await Promise.all([lookup("Example"), lookup("example")]);
  assert.deepEqual(a, b);
  assert.equal(a.solved, 1);
  assert.equal(await lookup("EXAMPLE"), a);
  assert.equal((await leaderboard())[0].handle, "Example");
});
