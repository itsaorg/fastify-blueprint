---
name: udawg-dependency-prs
schedule: "0 10 * * 1,4"
timezone: Asia/Kolkata
runs_in: D:\GitHub\udawgorg\multi-repo-projects\com-udawg-workspace
---

<!--
Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
SPDX-License-Identifier: Apache-2.0
-->

For every `com-udawg-*` repo, list open Dependabot pull requests through the repo's scripts (add a `gh:pr:list` script first with the `udawg-add-script` skill if none exists; never run `gh` directly).

For each PR report: package, version jump (patch, minor or major), CI state, and whether it touches the Node 26 engine range, `typescript`, `hardhat`/TRON tooling, or anything the blueprint pins. Recommend merge, wait, or close, with one line of reason.

Do not merge, approve, close, or comment. Merging stays with me through `npm run gf:*` or the GitHub UI with a merge commit.
