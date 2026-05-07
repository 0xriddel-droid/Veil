# VEIL — Private Voting on Solana

> ⚠️ Work in progress — deployed on Solana devnet, not audited for production.

VEIL is a private voting application built on Solana. Votes are encrypted client-side using x25519 ECDH + RescueCipher before they touch the chain. An Arcium MPC cluster tallies them inside a trusted execution environment and writes only the final plaintext count back on-chain when the proposal is closed. No individual vote is ever readable on-chain or by the program author.

---

## Project Structure

```
private-voting-app/
├── veil_program/        # Solana/Anchor program + Arcium MPC circuits
│   ├── programs/        # Rust program source
│   ├── tests/           # Anchor integration tests (devnet)
│   ├── scripts/         # Circuit upload + integrity check scripts
│   └── build/           # Compiled .arcis circuit binaries
├── frontend/            # Next.js 16 web UI
│   ├── app/             # App router pages (proposals, explore, profile)
│   └── stubs/           # Browser shims for Node built-ins
└── voting_program/      # Legacy: original non-encrypted voting program (reference only)
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Blockchain | Solana (devnet) |
| Smart contracts | Anchor 0.32 |
| MPC encryption | Arcium (cluster offset 456, devnet) |
| Vote encryption | x25519 ECDH + RescueCipher |
| Frontend | Next.js 16, React 19 |
| Wallet | Phantom via `@solana/wallet-adapter` |
| Program client | `@coral-xyz/anchor`, `@arcium-hq/client` |

---

## Deployment Status (Devnet)

| Item | Value |
|---|---|
| Program ID | `4BSaGxojhshWU6bPVKSmPQCNvBQDFuHry8yARXxCtHXi` |
| Network | Solana devnet + Arcium devnet |
| MXE cluster offset | `456` |
| `cast_vote_v2` circuit | Uploaded + finalized ✓ |
| `reveal_results` circuit | Uploaded + finalized ✓ |
| `init_tally_v3` circuit | Uploaded + finalized ✓ |

---

## Running Locally

### Prerequisites

- [Rust](https://rustup.rs/) + `solana-cli` + `anchor-cli`
- Node.js 20+
- [Phantom wallet](https://phantom.app/) browser extension set to **Devnet**
- Devnet SOL (run `solana airdrop 2 --url devnet` — each Arcium computation costs ~0.5 SOL in queue fees)

### 1. Install dependencies

```bash
# Anchor program
cd veil_program
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Run the frontend

```bash
cd frontend
npm run dev
# → http://localhost:3000
```

Connect Phantom (devnet), navigate to `/proposals`, and use the UI to create proposals, cast encrypted votes, and reveal results.

### 3. Run program tests (against devnet)

```bash
cd veil_program
anchor test --skip-local-validator
```

All 5 tests should pass. Each test costs devnet SOL for Arcium queue fees — make sure your configured wallet is funded.

### Circuit upload (if re-deploying)

Use `scripts/upload-sequential.ts` — **do not** use the SDK's `uploadCircuit` directly. The parallel batch upload triggers 429 rate limits on devnet and corrupts circuit data with zero-byte gaps.

```bash
cd veil_program
npx ts-node scripts/upload-sequential.ts
```

---

## How the Encryption Works

1. **Create proposal** — `create_proposal` initializes a PDA, then `init_proposal_tally` asks the Arcium MXE to generate an encrypted zero tally.
2. **Cast vote** — the browser generates a fresh x25519 ephemeral keypair, performs ECDH with the MXE's public key, encrypts the vote (0 or 1) with RescueCipher, and submits the ciphertext on-chain via `cast_vote`. The MXE decrypts, adds to the encrypted tally, and re-encrypts.
3. **Close & reveal** — `close_and_reveal` tells the MXE to decrypt the final tally. The MXE writes plaintext `yes_votes` / `no_votes` back to the proposal account via callback. Only the proposal author can trigger this.

At no point does any plaintext vote value appear on-chain or in program logs.

---

## Notes

- `voting_program/` is the original non-encrypted version kept for reference. It is not deployed.
- Anchor.toml in each program points to `~/.config/solana/id.json` — this is a local path only, the keypair is never committed.
- Sub-repo git histories (veil_program: 2 commits, frontend: 2 commits) were flattened into this monorepo for simplicity. The full development history and bug-fix context is documented in `veil_program/RESUME_HERE.md`.
