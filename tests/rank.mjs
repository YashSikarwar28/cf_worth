import test from "node:test";
import assert from "node:assert/strict";
import { save, positions, leaderboard, shared } from "../lib/store.ts";

test(
  "ranks cover every checked handle and respond to updates",
  { skip: shared },
  async () => {
    await save({ handle: "tourist", worth: 100 });
    for (let i = 1; i <= 50; i++) await save({ handle: "user" + i, worth: i });
    const first = await positions(["USER1", "user2"]);
    assert.equal(first.total, 51);
    assert.deepEqual({ ...first.ranks }, { tourist: 1, user1: 51, user2: 50 });
    assert.equal((await leaderboard()).length, 50);
    await save({ handle: "User1", worth: 120 });
    await save({ handle: "alpha", worth: 100 });
    const next = await positions(["user1", "alpha"]);
    assert.equal(next.total, 52);
    assert.deepEqual({ ...next.ranks }, { user1: 1, alpha: 2, tourist: 3 });
    assert.equal((await leaderboard())[2].handle, "tourist");
  },
);
