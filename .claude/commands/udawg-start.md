---
description: Read the source-of-truth docs in order before changing code or architecture in the UpDawg workspace
argument-hint: <what I am about to change>
---

<!--
Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
SPDX-License-Identifier: Apache-2.0
-->

I am about to work on: $ARGUMENTS

Before planning, use the `udawg-docs-scout` agent to read `com-udawg-infra/README.md`, then `ARCHITECTURE.md`, `TOKEN-AND-CONTRACTS.md`, `PLAN.md`, `KT.md`, `TEMPLATES.md`, `DEPLOYMENT-TUTORIAL-GUIDE.md` and `MAINTENANCE-TUTORIAL-GUIDE.md`, and return what applies to this change: the locked decisions it touches, the `PLAN.md` step and backlog id, the scripts in `KT.md` it should use, and the exact `TEMPLATES.md` content for any file it creates.

Then give me a short plan that names the repo, the issue to open, the `npm run gf:*:start` branch name, the files to change, and any missing script that must be added first (`udawg-add-script` skill).
