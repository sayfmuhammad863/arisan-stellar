import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createArisan,
  contribute,
  payout,
  potSize,
  currentWinner,
  isRoundFunded,
  missingContributors,
} from "../src/arisan.mjs";

test("full cycle: everyone contributes each round, winners rotate, each wins once", () => {
  const s = createArisan({ members: ["A", "B", "C"], contribution: 100 });
  assert.equal(potSize(s), 300);
  for (let round = 1; round <= 3; round++) {
    for (const m of ["A", "B", "C"]) contribute(s, m, 100);
    assert.equal(isRoundFunded(s), true);
    const { winner, amount } = payout(s);
    assert.equal(amount, 300);
    assert.equal(winner, ["A", "B", "C"][round - 1]);
  }
  assert.equal(s.status, "completed");
  assert.deepEqual([...s.winners].sort(), ["A", "B", "C"]);
  // Fairness: each paid 300 total, each received 300 once.
  assert.equal(s.payouts.reduce((sum, p) => sum + p.amount, 0), 900);
});

test("payout is blocked until the round is fully funded (anti kabur-bawa-uang)", () => {
  const s = createArisan({ members: ["A", "B"], contribution: 100 });
  contribute(s, "A", 100);
  assert.deepEqual(missingContributors(s), ["B"]);
  assert.throws(() => payout(s), /not fully funded/);
  contribute(s, "B", 100);
  assert.equal(payout(s).winner, "A");
});

test("double contribution and wrong amount are rejected", () => {
  const s = createArisan({ members: ["A", "B"], contribution: 100 });
  contribute(s, "A", 100);
  assert.throws(() => contribute(s, "A", 100), /already contributed/);
  assert.throws(() => contribute(s, "B", 50), /exactly 100/);
  assert.throws(() => contribute(s, "X", 100), /unknown member/);
});

test("invalid groups are rejected", () => {
  assert.throws(() => createArisan({ members: ["A"], contribution: 100 }), /at least 2/);
  assert.throws(() => createArisan({ members: ["A", "A"], contribution: 100 }), /unique/);
  assert.throws(() => createArisan({ members: ["A", "B"], contribution: 0 }), /positive/);
  assert.throws(() => createArisan({ members: ["A", "B"], contribution: 1.5 }), /positive/);
});

test("no contributions or payouts after completion", () => {
  const s = createArisan({ members: ["A", "B"], contribution: 10 });
  for (let i = 0; i < 2; i++) {
    contribute(s, "A", 10);
    contribute(s, "B", 10);
    payout(s);
  }
  assert.equal(s.status, "completed");
  assert.throws(() => contribute(s, "A", 10), /completed/);
  assert.throws(() => payout(s), /completed/);
  assert.throws(() => currentWinner(s), /completed/);
});
