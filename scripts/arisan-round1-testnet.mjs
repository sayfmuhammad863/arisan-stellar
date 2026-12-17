// ArisanStellar — putaran arisan pertama di Stellar TESTNET (bukan dana asli).
// Akun didanai Friendbot resmi (gratis, XLM testnet tidak bernilai).
// Ini bukti alur di level akun; kontrak Soroban menyusul (toolchain Rust belum ada).
// Secret key hanya dibaca dari file lokal chmod 600, tidak pernah dicetak.
import { Keypair, Horizon, TransactionBuilder, Networks, Operation, Asset, Memo } from "@stellar/stellar-sdk";
import { readFileSync, writeFileSync, existsSync, chmodSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const hiddenDir = join(here, "..", "..");
const walletsPath = join(hiddenDir, "stellar-testnet-wallets.json");
const recordPath = join(here, "..", "arisan-round1-testnet.json");
const server = new Horizon.Server("https://horizon-testnet.stellar.org");
const ROLES = ["escrow", "memberA", "memberB"];
const CONTRIBUTION = "100"; // XLM testnet per anggota
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function withRetry(label, fn, tries = 8) {
  let last;
  for (let i = 1; i <= tries; i++) {
    try { return await fn(); } catch (e) {
      last = e;
      if (e?.response?.status === 404) throw e;
      console.log(`retry ${label} ${i}/${tries}: ${e.message}`);
      await sleep(3000 * i);
    }
  }
  throw last;
}

function loadOrCreateWallets() {
  if (existsSync(walletsPath)) return JSON.parse(readFileSync(walletsPath, "utf8"));
  const wallets = {};
  for (const role of ROLES) {
    const kp = Keypair.random();
    wallets[role] = { publicKey: kp.publicKey(), secretKey: kp.secret() };
  }
  writeFileSync(walletsPath, JSON.stringify(wallets, null, 2));
  chmodSync(walletsPath, 0o600);
  return wallets;
}

async function accountOrNull(publicKey) {
  try {
    return await withRetry("accountOrNull", () => server.loadAccount(publicKey));
  } catch (e) {
    if (e?.response?.status === 404) return null;
    throw e;
  }
}

async function fundIfNeeded(role, publicKey) {
  if (await accountOrNull(publicKey)) return "already-funded";
  const res = await fetch(`https://friendbot.stellar.org/?addr=${encodeURIComponent(publicKey)}`, {
    signal: AbortSignal.timeout(30000),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Friendbot gagal untuk ${role}: HTTP ${res.status} ${JSON.stringify(body).slice(0, 200)}`);
  return body.hash || "funded";
}

async function balanceOf(publicKey) {
  const acct = await withRetry("loadAccount", () => server.loadAccount(publicKey));
  return acct.balances.find((b) => b.asset_type === "native")?.balance;
}

async function pay(fromWallet, toPublicKey, amount, memoText) {
  const source = await withRetry("pay-loadAccount", () => server.loadAccount(fromWallet.publicKey));
  const tx = new TransactionBuilder(source, { fee: "100", networkPassphrase: Networks.TESTNET })
    .addOperation(Operation.payment({ destination: toPublicKey, asset: Asset.native(), amount }))
    .addMemo(Memo.text(memoText))
    .setTimeout(120)
    .build();
  tx.sign(Keypair.fromSecret(fromWallet.secretKey));
  const result = await server.submitTransaction(tx);
  return result.hash;
}

const wallets = loadOrCreateWallets();
const record = existsSync(recordPath)
  ? JSON.parse(readFileSync(recordPath, "utf8"))
  : { network: "Stellar Testnet", accounts: {}, funding: {}, round1: {} };

for (const role of ROLES) {
  record.accounts[role] = wallets[role].publicKey;
  record.funding[role] = await fundIfNeeded(role, wallets[role].publicKey);
  writeFileSync(recordPath, JSON.stringify(record, null, 2));
  console.log(role, wallets[role].publicKey, "funding:", record.funding[role], "balance:", await balanceOf(wallets[role].publicKey));
}

if (!record.round1.payoutTx) {
  record.round1.contribution = `${CONTRIBUTION} XLM testnet per anggota`;
  if (!record.round1.memberATx) record.round1.memberATx = await pay(wallets.memberA, wallets.escrow.publicKey, CONTRIBUTION, "arisan r1 setor A");
  writeFileSync(recordPath, JSON.stringify(record, null, 2));
  console.log("setor A tx:", record.round1.memberATx);
  if (!record.round1.memberBTx) record.round1.memberBTx = await pay(wallets.memberB, wallets.escrow.publicKey, CONTRIBUTION, "arisan r1 setor B");
  writeFileSync(recordPath, JSON.stringify(record, null, 2));
  console.log("setor B tx:", record.round1.memberBTx);
  const pot = String(Number(CONTRIBUTION) * 2);
  record.round1.pot = `${pot} XLM testnet`;
  record.round1.winner = "memberA";
  record.round1.payoutTx = await pay(wallets.escrow, wallets.memberA.publicKey, pot, "arisan r1 menang A");
  console.log("payout tx:", record.round1.payoutTx);
  writeFileSync(recordPath, JSON.stringify(record, null, 2));
} else {
  console.log("putaran 1 sudah tercatat, tidak mengulang transaksi:", record.round1.payoutTx);
}

for (const role of ROLES) {
  record.finalBalances = record.finalBalances || {};
  record.finalBalances[role] = await balanceOf(wallets[role].publicKey);
  console.log("saldo akhir", role, record.finalBalances[role]);
}
record.updatedAt = new Date().toISOString();
writeFileSync(recordPath, JSON.stringify(record, null, 2));
console.log("record:", recordPath);
