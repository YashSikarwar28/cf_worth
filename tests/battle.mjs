import test from "node:test";
import assert from "node:assert/strict";
import { battle } from "../lib/battle.ts";

const a = { handle: "Alice", rating: 1700, worth: 42000 };
const b = { handle: "Bob", rating: 1701, worth: 39000 };
test("rating and worth can have different winners", () => {
  assert.deepEqual(battle(a, b), {
    rating: "Bob wins by 1 point",
    worth: "Alice leads by $3,000",
  });
  assert.deepEqual(battle(a, b), battle(b, a));
});
test("ties and missing ratings do not award a win", () => {
  assert.deepEqual(battle(a, { ...a, handle: "Bob" }), {
    rating: "Tied at 1700",
    worth: "Equal worth",
  });
  assert.match(battle({ ...a, rating: "—" }, b).rating, /need a rating/);
});
