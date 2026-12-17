// ArisanStellar core logic — pure, offline, no network, no keys.
// Models the escrow rules a Soroban contract will enforce on Stellar testnet:
// every member contributes the same amount each round, the pot is paid only
// when the round is fully funded, winners rotate so each member wins exactly
// once per cycle, and nobody can contribute twice or be paid early.

export class ArisanError extends Error {}

function assert(condition, message) {
  if (!condition) throw new ArisanError(message);
}

export function createArisan({ members, contribution }) {
  assert(Array.isArray(members) && members.length >= 2, "arisan needs at least 2 members");
  assert(new Set(members).size === members.length, "members must be unique");
  assert(
    members.every((m) => typeof m === "string" && m.length > 0),
    "member ids must be non-empty strings",
  );
  assert(
    Number.isSafeInteger(contribution) && contribution > 0,
    "contribution must be a positive integer (smallest unit)",
  );
  return {
    members: [...members],
    contribution,
    round: 1,
    totalRounds: members.length,
    contributions: {}, // memberId -> amount, current round only
    winners: [], // winner of each completed round, in order
    payouts: [], // { round, winner, amount }
    status: "open", // open | completed
  };
}

export function potSize(state) {
  return state.contribution * state.members.length;
}

export function currentWinner(state) {
  assert(state.status === "open", "arisan already completed");
  return state.members[state.round - 1];
}

export function missingContributors(state) {
  return state.members.filter((m) => !(m in state.contributions));
}

export function contribute(state, memberId, amount) {
  assert(state.status === "open", "arisan already completed");
  assert(state.members.includes(memberId), `unknown member: ${memberId}`);
  assert(!(memberId in state.contributions), `${memberId} already contributed this round`);
  assert(amount === state.contribution, `contribution must be exactly ${state.contribution}`);
  state.contributions[memberId] = amount;
  return state;
}

export function isRoundFunded(state) {
  return missingContributors(state).length === 0;
}

export function payout(state) {
  assert(state.status === "open", "arisan already completed");
  assert(
    isRoundFunded(state),
    `round ${state.round} not fully funded; missing: ${missingContributors(state).join(", ")}`,
  );
  const winner = currentWinner(state);
  const amount = potSize(state);
  state.winners.push(winner);
  state.payouts.push({ round: state.round, winner, amount });
  state.contributions = {};
  if (state.round === state.totalRounds) {
    state.status = "completed";
  } else {
    state.round += 1;
  }
  return { winner, amount };
}
