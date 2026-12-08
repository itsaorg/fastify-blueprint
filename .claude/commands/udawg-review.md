---
description: Review the current branch of one com-udawg-* repo against the workspace rules before publishing
argument-hint: <repo folder, e.g. com-udawg-tpl-fastify>
---

<!--
Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
SPDX-License-Identifier: Apache-2.0
-->

Use the `udawg-rules-reviewer` agent on the repository `$ARGUMENTS` (or the repo I am working in when no argument is given). Give it the repo path and ask for a review of `develop...HEAD`. Relay its findings as a list ordered by severity, then its verdict. Do not fix anything until I ask.
