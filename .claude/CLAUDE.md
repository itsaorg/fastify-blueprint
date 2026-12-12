# 🐶 UpDawg Workspace Rules (`com.udawg`)

<!--
Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
SPDX-License-Identifier: Apache-2.0
-->

This file is the shared rule set for every repository in the `com.udawg/` workspace. The tracked copy lives in `com-udawg-infra/.claude/CLAUDE.md`. `com.udawg/.claude/CLAUDE.md` is a copy of it: I edit the tracked copy and copy it back up.

## 📚 Read First

Before I change code or architecture, I read `com-udawg-infra/README.md`, then in order from `com-udawg-infra/manuals/`: `ARCHITECTURE.md`, `TOKEN-AND-CONTRACTS.md`, `PLAN.md`, `KT.md`, `TEMPLATES.md`, `DEPLOYMENT-TUTORIAL-GUIDE.md`, `MAINTENANCE-TUTORIAL-GUIDE.md`. A decision marked `✅ Locked` in `manuals/ARCHITECTURE.md` §1 changes only by editing that table first. `D16` (settlement) is pending and is not built.

## ⚙️ Runtime and Tooling

- Node.js `26` (`"engines": { "node": ">=26.0.0 <27.0.0" }`), TypeScript strict, `"type": "module"`.
- Install with `npm clean-install` through `npm run setup`. I never use `npm ci`, `pnpm`, `yarn`, or `bun`.
- Git Flow AVH with `v*` tags, Changesets, Husky, and Conventional Commits.

## 🧭 Script-First Execution

I run every command in a repository only through `npm run <script>` or a `./.devenv` script. I never type a raw tool command: not `npx`, `git tag`, `git checkout -b`, `git flow`, `docker`, `tronbox`, `hardhat`, `gh`, `npm ci`, `pnpm`, `yarn`, or `bun`. Read-only inspection (`git status`, `git log`, `git diff`, reading files) is the only exception.

When a repository needs a command that no script covers yet, I add the script first and use it after:

1. I put it at `.devenv/<deps|tools|utils>/<area>/<topic>/<action>.mjs`, next to its siblings.
2. It opens with the blueprint header block: an emoji title, what it does, a `HOW TO RUN:` example, and the Apache-2.0 license lines.
3. It runs commands through `.devenv/lib/tool-lib.mjs` (`run`, `forwardedArgs`, `logGo`, `logOk`, `logSkip`), takes its arguments after `--`, and exits non-zero on failure.
4. I add an `npm run` entry named `<area>:<topic>:<action>` that calls `node .devenv/...`.
5. I list it in `com-udawg-infra/manuals/KT.md` §2 and, when it is shared by every repository, in `com-udawg-infra/manuals/TEMPLATES.md` §2.

A script lands through the same issue, branch, and pull request as any other change.

```bash
npm run setup                                   # install and hooks
npm run check                                   # the full gate, same as CI
npm run gf:feature:start -- <issue>-<slug>      # needs an open issue
npm run changeset:add                           # skip only for docs and chores
npm run gf:feature:publish -- --body-file .git/pr-body.md
npm run gf:feature:finish -- --allow-unapproved --pr <n> --merge
```

I create, publish, and finish branches only with these Git Flow scripts from `itsaorg/ts-blueprint`, never with raw `git checkout -b`, `git flow`, or an editor's branch naming. Pull requests merge with a merge commit, never squash or rebase. A repository keeps only `main` and `develop` once its work is merged.

## 💰 Money and Chain Rules

- 100% non-custodial and crypto-only (D2). No fiat rails, no custodial wallets, no server-held signing keys. Imported bot balances stay in `legacy.users` until withdrawn.
- Token and TRX amounts are `bigint` in TypeScript and decimal strings or `Decimal128` in MongoDB (D14). I never use a JavaScript `number` for an amount. `toSun` (TRX) and `toUdawgBase` (UDAWG) stay separate.
- UDAWG v1 is `TFLBD1LgA9aqeJqiiUnHAd9q3CUpqvop3k` (6 decimals, immutable). Contracts deploy only through the timelocked multisig proposal.
- Each service writes only its own MongoDB database (`auth`, `platform`, `analytics`, `legacy`). The Telegram adapter has no database.

## ✍️ Writing Voice

Every doc, commit body, changeset, issue, pull request, and review comment is written in the first person (`I`, `we`), as the author. I never describe myself in the third person, and I never add AI attribution, generated-by lines, or links to chat threads. When I need to name myself, I use the mention `@astitvsingh`.

## 📄 License Header

Every new source or script file starts with:

```text
Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
SPDX-License-Identifier: Apache-2.0
```

## 🎯 This Repository: `com-udawg-tpl-fastify`

- This template creates `auth`, `api`, and `analytics`. Each service writes only its own database (`auth`, `platform`, `analytics`). `MONGO_URL` uses `authSource=admin`.
- `/health` and `/metrics` stay on every service. I run `npm run docker:smoke` before I publish a pull request that touches the Dockerfile.
- Amounts are `bigint` in code and decimal strings in JSON and MongoDB. A route that returns an amount never returns a JavaScript number.
- The server never holds a signing key. Wallet actions are unsigned transactions built with `@udawgorg/contracts` and signed in the user's wallet.
- `analytics` stores no client IP address and sets no cookie.
- `buildServer()` connects nothing at build time: MongoDB and Redis connect on first use, so the tests and the Docker smoke run need neither.
- `com-udawg-tpl-bot-telegram` is cloned from this template. A change here that the bot also needs lands in both.
