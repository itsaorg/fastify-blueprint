#!/usr/bin/env node

/** ==============================================================
 * 🔄 Sync topic branch with its base
 * ---------------------------------------------------------------
 * Fetches the base branch (develop by default) and merges it into
 * the current topic branch with a merge commit, so a branch that
 * was started before an earlier pull request merged picks up that
 * work. Never rebases. Stops on conflicts for a manual resolve.
 *
 * HOW TO RUN:
 *   npm run git:sync:base
 *   npm run git:sync:base -- main
 *   node .devenv/tools/git/sync-base.mjs develop
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * npm script `git:sync:base` — merges origin/<base> into the current branch.
 *
 * @module git-sync-base
 *
 * @example
 * //   npm run git:sync:base
 */

import { forwardedArgs, logError, logGo, logOk, run } from "../../lib/tool-lib.mjs";

const [base = "develop"] = forwardedArgs();

try {
  const branch = run("git branch --show-current", { inherit: false }).trim();
  if (!branch || branch === base || branch === "main" || branch === "develop") {
    logError(`Run this on a topic branch, not on "${branch || "a detached HEAD"}".`);
    process.exitCode = 1;
  } else if (run("git status --porcelain --untracked-files=no", { inherit: false }).trim()) {
    logError("Tracked files have uncommitted changes. Commit them first.");
    process.exitCode = 1;
  } else {
    logGo(`git fetch origin ${base}`);
    run(`git fetch origin ${JSON.stringify(base)}`);
    logGo(`git merge --no-ff --no-edit origin/${base}`);
    run(`git merge --no-ff --no-edit ${JSON.stringify(`origin/${base}`)}`);
    logOk(`Merged origin/${base} into ${branch}`);
  }
} catch {
  logError(`Sync with ${base} failed. Resolve any conflicts, then commit the merge.`);
  process.exitCode = 1;
}
