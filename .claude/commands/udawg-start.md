---
description: Read the source-of-truth docs in order before changing code or architecture in the UpDawg workspace
argument-hint: <what I am about to change>
---

<!--
Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
SPDX-License-Identifier: Apache-2.0
-->

I am about to work on: $ARGUMENTS

Before planning, use the `udawg-docs-scout` agent to read `com-udawg-infra/README.md`, then `manuals/ARCHITECTURE.md`, `manuals/TOKEN-AND-CONTRACTS.md`, `manuals/PLAN.md`, `manuals/KT.md`, `manuals/TEMPLATES.md`, `manuals/DEPLOYMENT-TUTORIAL-GUIDE.md` and `manuals/MAINTENANCE-TUTORIAL-GUIDE.md`, and return what applies to this change: the locked decisions it touches, the `manuals/PLAN.md` step and backlog id, the scripts in `manuals/KT.md` it should use, and the exact `manuals/TEMPLATES.md` content for any file it creates.

Then give me a short plan that names the repo, the issue to open, the `npm run gf:*:start` branch name, the files to change, and any missing script that must be added first (`udawg-add-script` skill).
