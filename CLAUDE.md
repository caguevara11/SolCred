# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What is SolCred

SolCred is a decentralized professional credential management platform. Users connect a Solana wallet, create an on-chain profile, and attach verifiable credentials (certifications, courses, etc.) as on-chain accounts. Public profiles and credential verification require no wallet.

## Repository Layout

This is a monorepo with two independent parts:

- **Root** — React + TypeScript + Vite frontend
- **`contracts/`** — Anchor (Rust) Solana program

## Frontend Commands

```bash
npm run dev       # start dev server (exposed on all interfaces)
npm run build     # production build
npm run lint      # ESLint check
npm run preview   # serve production build locally
```

## Contracts Commands

Run from `contracts/`:

```bash
anchor build                                                        # compile Rust program
anchor test                                                         # build + deploy to localnet + run tests
anchor deploy                                                       # deploy to configured cluster
yarn run ts-mocha -p ./tsconfig.json -t 1000000 tests/**/*.ts      # run tests against already-running validator
```

Tests require a local Solana validator. `Anchor.toml` configures `Localnet` with wallet at `~/.config/solana/id.json`.

## Architecture

### On-Chain Program (`contracts/programs/workspace/src/lib.rs`)

Program ID (Devnet): `DP365oxexMrcLrGY3srK3NU33dZDLSBH2L7q126q1xWs`

Three instructions:
- `initialize_config` — one-time admin setup (Config PDA: `["config", authority]`)
- `create_profile` — one profile per wallet (PDA: `["profile", user]`)
- `create_credential` — linked to profile (PDA: `["credential", user, credential_id]`)

Field length limits enforced on-chain: name/title/location/github/linkedin ≤ 64, bio/image_url ≤ 256, website ≤ 128, credential_id ≤ 20, description ≤ 512, verification_hash ≤ 128. Creating a credential requires a pre-existing profile for the same wallet; `credential_count` on the profile is incremented atomically.

### Frontend Data Layer

**`src/lib/solcredSDK.ts`** — `SolCredSDK` class wraps all on-chain calls. Instantiated with an Anchor `Provider`. Use `useSolCredSDK()` for wallet-connected writes/reads; use `useSolCredReadOnly()` for public pages that need no wallet.

**`src/lib/solcredStore.ts`** — localStorage cache. Write operations call the SDK first, then cache on success. Read operations try on-chain first and fall back to cache. Demo data (from `demoData.ts`) is always injected as a baseline fallback so the UI is never empty.

**`src/lib/constants.ts`** — shared TypeScript types (`ProfileData`, `CredentialData`), `CREDENTIAL_TYPES` array, `generateCredentialId()` / `generateVerificationHash()`, display utilities.

**`src/idl/workspace.json`** — Anchor-generated IDL imported directly by the SDK.

### Routing (`src/App.tsx`)

App is wrapped in `ConnectionProvider → WalletProvider → WalletModalProvider` targeting **Devnet** with Phantom adapter.

| Path | Page |
|---|---|
| `/` | Landing |
| `/create-profile` | Create on-chain profile (wallet required) |
| `/dashboard` | User's credentials (wallet required) |
| `/add-credential` | Add credential to profile (wallet required) |
| `/profile/:walletAddress` | Public profile view (read-only) |
| `/verify/:credentialId` | Credential verification (read-only) |

### UI

Components use **shadcn/ui** (Radix UI primitives in `src/components/ui/`) styled with Tailwind. Custom theme tokens like `sol-purple`, `sol-blue`, `sol-green` are defined in `tailwind.config.js`. Page chrome is in `src/components/` (Navbar, Footer, PageLayout, etc.).
