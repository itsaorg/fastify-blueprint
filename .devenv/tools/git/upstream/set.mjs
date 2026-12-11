#!/usr/bin/env node

/** ==============================================================
 * 🔗 Set upstream
 * ---------------------------------------------------------------
 * Points a local branch (default: the current one) at its
 * `origin/<branch>` counterpart, so `git status` reports ahead and
 * behind and `git:pull` has a base. Fetches origin first, refuses
 * when `origin/<branch>` does not exist, and never pushes,
 * merges or rewrites history. Prints the ahead/behind counts.
 *
 * HOW TO RUN:
 *   npm run git:upstream:set
 *   npm run git:upstream:set -- develop
 *   node .devenv/tools/git/upstream/set.mjs main
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * npm script `git:upstream:set` — tracks origin/<branch> from a local branch.
 *
 * @module git-upstream-set
 *
 * @example
 * //   npm run git:upstream:set -- develop
 */

import { forwardedArgs, logError, logGo, logInfo, logOk, run } from "../../../lib/tool-lib.mjs";

/**
 * Whether a ref resolves in this repository.
 *
 * @param {string} ref - Full ref name, for example `refs/remotes/origin/develop`.
 * @returns {boolean} True when `git rev-parse --verify` finds it.
 */
function refExists(ref) {
  try {
    run(`git rev-parse --verify --quiet ${JSON.stringify(ref)}`, { inherit: false });
    return true;
  } catch {
    return false;
  }
}

try {
  const [given] = forwardedArgs();
  const branch = given || run("git branch --show-current", { inherit: false }).trim();
  if (!branch) {
    logError("Detached HEAD: name a branch, for example `npm run git:upstream:set -- develop`.");
    process.exitCode = 1;
  } else if (!refExists(`refs/heads/${branch}`)) {
    logError(`No local branch "${branch}".`);
    process.exitCode = 1;
  } else {
    logGo("git fetch --prune origin");
    run("git fetch --prune origin");
    if (!refExists(`refs/remotes/origin/${branch}`)) {
      logError(`origin/${branch} does not exist. Publish the branch with its gf:*:publish script.`);
      process.exitCode = 1;
    } else {
      logGo(`git branch --set-upstream-to=origin/${branch} ${branch}`);
      run(
        `git branch ${JSON.stringify(`--set-upstream-to=origin/${branch}`)} ${JSON.stringify(branch)}`,
      );
      const [ahead, behind] = run(
        `git rev-list --left-right --count ${JSON.stringify(`${branch}...origin/${branch}`)}`,
        { inherit: false },
      )
        .trim()
        .split(/\s+/);
      logInfo(`${branch} is ${ahead} ahead and ${behind} behind origin/${branch}.`);
      logOk(`${branch} tracks origin/${branch}`);
    }
  }
} catch {
  logError("Setting the upstream failed.");
  process.exitCode = 1;
}
