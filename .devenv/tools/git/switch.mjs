#!/usr/bin/env node

/** ==============================================================
 * 🔀 Switch branch
 * ---------------------------------------------------------------
 * Switches the working tree to an existing local branch, for
 * example back onto a published topic branch before running its
 * finish script. Refuses when tracked files have uncommitted
 * changes, and never creates a branch: new branches come only from
 * the gf:*:start scripts.
 *
 * HOW TO RUN:
 *   npm run git:switch -- feature/4-bootstrap-udawgorg-config
 *   node .devenv/tools/git/switch.mjs develop
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * npm script `git:switch` — switches to an existing local branch.
 *
 * @module git-switch
 *
 * @example
 * //   npm run git:switch -- develop
 */

import { forwardedArgs, logError, logGo, logOk, run } from "../../lib/tool-lib.mjs";

const [branch] = forwardedArgs();

if (!branch || branch.startsWith("-")) {
  logError("Pass the branch name: npm run git:switch -- <branch>");
  process.exitCode = 1;
} else {
  try {
    run(`git show-ref --verify --quiet ${JSON.stringify(`refs/heads/${branch}`)}`);
    const dirty = run("git status --porcelain --untracked-files=no", { inherit: false });
    if (dirty.trim() !== "") {
      logError("Tracked files have uncommitted changes. Commit them first.");
      process.exitCode = 1;
    } else {
      logGo(`git switch ${branch}`);
      run(`git switch ${JSON.stringify(branch)}`);
      logOk(`On ${branch}`);
    }
  } catch {
    logError(`Could not switch to ${branch}: is it a local branch?`);
    process.exitCode = 1;
  }
}
