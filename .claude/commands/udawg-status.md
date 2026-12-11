---
description: Scan every repo in the com.udawg workspace and report branches, remotes, working trees and rule drift
---

<!--
Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
SPDX-License-Identifier: Apache-2.0
-->

Scan the workspace at the `com.udawg/` root. Use only read-only git commands, one repo per command, with `git -C <repo>`. Do not use `git tag` (it is denied); list tags with `git -C <repo> for-each-ref refs/tags --format="%(refname:short)"`.

For every directory that holds a `.git` folder (`com-udawg-*`, plus `ts-blueprint` and `udawg-game-bot` as references):

1. `fetch --prune origin`, then report the remote URL, the current branch, ahead/behind against its upstream, local and remote branches, stashes, the latest tag, and whether the working tree is clean.
2. Flag any `com-udawg-*` branch other than `main` and `develop` that is already merged, and any local branch without an upstream.
3. Compare `.claude/CLAUDE.md` with the shared body in `com-udawg-infra/.claude/CLAUDE.md` (each repo appends its own `## 🎯 This Repository` section), and compare each repo's `.claude/settings.json` and `.claude/hooks/` with the master copy in `com-udawg-infra/.claude/`.
4. Compare the root `com.udawg/.claude/` with `com-udawg-infra/.claude/`.
5. List loose files at the root that are not repos or `.claude/` (for example `.handoff/`, snapshots).

Report one table (repo, branch, upstream state, tree, extra branches, latest tag, `.claude` drift), then a short list of what needs action. $ARGUMENTS
