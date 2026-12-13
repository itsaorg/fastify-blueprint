---
name: udawg-workspace-drift
schedule: "30 9 * * 1"
timezone: Asia/Kolkata
runs_in: D:\GitHub\udawgorg\multi-repo-projects\com-udawg-workspace
---

<!--
Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
SPDX-License-Identifier: Apache-2.0
-->

Run `/udawg-status`. Then, using read-only commands only:

- List every `com-udawg-*` branch other than `main` and `develop`, local or on `origin`, and say whether it is merged into `develop`.
- List repos whose local `develop` or `main` is behind `origin`.
- List `.claude/` files that differ from the master copy in `com-udawg-infra/.claude/` (each repo's `CLAUDE.md` keeps its own `## 🎯 This Repository` section).

Report one short table and a list of proposed fixes. Do not delete branches, pull, commit, or edit files.
