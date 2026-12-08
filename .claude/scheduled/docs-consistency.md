---
name: udawg-docs-consistency
schedule: "0 10 1 * *"
timezone: Asia/Kolkata
runs_in: D:\GitHub\astitvsingh\multi-repo-projects\com.udawg
---

<!--
Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
SPDX-License-Identifier: Apache-2.0
-->

Use the `udawg-docs-scout` agent to read the `com-udawg-infra` docs in their reading order and check:

- Every decision referenced in `PLAN.md`, `KT.md` and `TEMPLATES.md` matches its status in `ARCHITECTURE.md` §1, and nothing schedules D16 or D17 work.
- Every script named in `KT.md` §2 exists in the `package.json` of the repo it names, and every shared script in `TEMPLATES.md` §2 exists in every repo.
- The exact file contents in `TEMPLATES.md` match the files in the template repos (`com-udawg-tpl-*`), including `.claude/settings.json` and `.claude/hooks/`.
- The repo map in `KT.md` §1 matches the repos that exist.

Report mismatches as `doc:line — repo/file — what differs`. Do not edit, branch, or open issues.
