#!/usr/bin/env node

/** ==============================================================
 * ⬇️ Fast-forward pull
 * ---------------------------------------------------------------
 * Fetches origin and fast-forwards the current branch to its
 * origin counterpart, for example `develop` after a pull request
 * merged on GitHub, so the gf:*:start gates see a synced base.
 * Refuses to merge or rebase: it only fast-forwards, and stops
 * when tracked files have uncommitted changes.
 *
 * HOW TO RUN:
 *   npm run git:pull
 *   node .devenv/tools/git/pull.mjs
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * npm script `git:pull` — fast-forwards the current branch from origin.
 *
 * @module git-pull
 *
 * @example
 * //   npm run git:pull
 */

import { logError, logGo, logOk, run } from "../../lib/tool-lib.mjs";

try {
  const branch = run("git branch --show-current", { inherit: false }).trim();
  if (!branch) {
    logError("Detached HEAD: switch to a branch first.");
    process.exitCode = 1;
  } else if (run("git status --porcelain --untracked-files=no", { inherit: false }).trim()) {
    logError("Tracked files have uncommitted changes. Commit them first.");
    process.exitCode = 1;
  } else {
    logGo(`git pull --ff-only origin ${branch}`);
    run(`git pull --ff-only origin ${JSON.stringify(branch)}`);
    logOk(`${branch} matches origin/${branch}`);
  }
} catch {
  logError("Fast-forward failed: the branch has diverged from origin. Resolve it by hand.");
  process.exitCode = 1;
}
