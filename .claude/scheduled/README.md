<!--
Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
SPDX-License-Identifier: Apache-2.0
-->

# ⏰ Scheduled task definitions

Each file here defines one recurring check: its schedule (Asia/Kolkata), where it runs, and the prompt. They are definitions only. Nothing runs until I register one, either as a desktop scheduled task in the Claude app (Code tab → Scheduled) pointed at `D:\GitHub\udawgorg\multi-repo-projects\com-udawg-workspace`, or with `/schedule` for a cloud run.

Every task reports and proposes; none of them merges, tags, publishes, deletes branches, or changes GitHub settings on its own.

| File                  | Schedule                    | What it does                                                         |
| :-------------------- | :-------------------------- | :------------------------------------------------------------------- |
| `workspace-drift.md`  | Mondays 09:30               | Repo state, stray branches, and `.claude` drift across the workspace |
| `dependency-prs.md`   | Mondays and Thursdays 10:00 | Reviews open Dependabot PRs in every `com-udawg-*` repo              |
| `docs-consistency.md` | 1st of the month 10:00      | Checks the infra docs against each other and the repos               |
