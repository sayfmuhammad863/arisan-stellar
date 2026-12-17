# ArisanStellar

Arisan (rotating savings group) with on-chain escrow rules, built for
**Stellar Hacks: Full Orbit** (DoraHacks, deadline 30 Dec 2026 03:00 WIB,
testnet allowed, video optional). Zero capital: everything runs on Stellar
testnet with free Friendbot XLM, which has no monetary value.

## Why

In a traditional arisan, one person holds everyone's money — if they run,
the group loses. ArisanStellar moves the pot into escrow rules nobody can
bend: the pot is paid only when a round is fully funded, winners rotate so
every member wins exactly once per cycle, and every contribution and payout
is recorded transparently.

## Status (honest)

- `src/arisan.mjs` — core escrow logic (pure, offline): group creation,
  equal contributions, no double-pay, payout blocked until fully funded,
  winner rotation, cycle completion. **5 tests passing** (`npm test`).
- `scripts/arisan-round1-testnet.mjs` — account-level testnet flow (escrow +
  2 members, Friendbot funding, contribute → pot → payout with memos).
  **Run successfully on Stellar Testnet, 17 Dec 2026** (record:
  `arisan-round1-testnet.json`):
  - escrow `GALI45HPDL377QZ3OWLAL5VQAEGV6MJBITH4M3JWJ3CG67DZXRYFMW23`
  - member A contributes 100 XLM testnet: tx `cda0cb43ab70464abf1dea75a5e1ab49e64180fe90f47de38d97cfacb60c5850`
  - member B contributes 100 XLM testnet: tx `2f55e6602818fbd37df25b0997fe9e227fc6d5f5602a2445bdfdafd33c9eea21`
  - escrow pays the 200 XLM testnet pot to winner member A: tx `ad03e8d7ef55ec353b98f5ed2048ee21a8407706f335617ae1ac055653455e0d`
  - final balances: escrow 9999.9999900, A 10099.9999900, B 9899.9999900
    (testnet XLM, no monetary value)
- `video/arisan-stellar-demo-vo.mp4` — pitch remake 18 Dec 2026 per Bos
  video standard (90.4s, 1280x720, English VO, live escrow-logic demo run,
  Stellar Testnet proof with tx hashes, word-by-word karaoke captions).
  The old silent-slide `video/arisan-stellar-demo.mp4` is superseded — do
  not use it for submission.
- Soroban contract: not yet built — Rust/Stellar CLI toolchain is not
  installed on this machine. The core logic above is the spec it will port.
- Registered on DoraHacks as Jenny (@jenny-arv) for Stellar Hacks: Full Orbit; project not yet submitted, no reward received. Winning
  would require the payee (Bos) to complete Didit KYC + W-8BEN within
  14 days; that decision is Bos's alone.

## Run the tests

```sh
npm test
```

## Next steps

1. ~~Run the testnet round-1 script~~ done 17 Dec 2026, tx hashes above.
2. Install Rust + Stellar CLI, port `src/arisan.mjs` rules to a Soroban contract, deploy to testnet, record contract ID.
3. Public repo + README, ~~optional demo video~~ done 17 Dec 2026 (`video/arisan-stellar-demo.mp4`), upload it and submit on DoraHacks before 30 Dec 2026 03:00 WIB.
