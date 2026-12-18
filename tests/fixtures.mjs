import test from "node:test";
import assert from "node:assert/strict";
import { board, profile, styles, money } from "../app/demo.ts";
test("50 distinct profiles sorted by worth", () => {
  assert.equal(board.length, 50);
  assert.equal(new Set(board.map((p) => p.handle)).size, 50);
  board.forEach((p, i) => {
    assert.ok(p.peak >= p.rating && p.worth > 0);
    if (i) assert.ok(board[i - 1].worth >= p.worth);
  });
});
test("lookup is consistent across links and leaderboard", () => {
  for (const p of board) assert.deepEqual(profile(p.handle.toUpperCase()), p);
  assert.equal(money(profile("sample_dev").worth), "$24,680");
  assert.equal(styles.length, 4);
  assert.equal(profile("New_User").worth, profile("new_user").worth);
});
