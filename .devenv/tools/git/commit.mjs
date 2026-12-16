#!/usr/bin/env node

/** ==============================================================
 * 📝 Stage and commit changes
 * ---------------------------------------------------------------
 * Runs `git add -A` (when `--all` is passed) and `git commit -F
 * <file>` through tool-lib so husky pre-commit and commitlint run
 * cleanly from a single `npm run git:commit` command.
 *
 * HOW TO RUN:
 *   npm run git:commit -- --all -F .git/commit-msg.txt
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * Author: Astitv Singh <https://github.com/astitvsingh>
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * npm script `git:commit` — stages changes and commits from a message file.
 *
 * @module git-commit
 */

import { forwardedArgs, logError, logGo, logOk, run } from "../../lib/tool-lib.mjs";

const args = forwardedArgs();
const all = args.includes("--all");
const fileFlag = args.includes("-F") ? args.indexOf("-F") : args.indexOf("--file");
const messageFile = fileFlag >= 0 ? args[fileFlag + 1] : undefined;

if (!messageFile) {
  logError("Usage: npm run git:commit -- [--all] -F <commit-msg-file>");
  process.exit(1);
}

try {
  if (all) {
    logGo("git add -A");
    run("git add -A");
  }
  logGo(`git commit -F ${JSON.stringify(messageFile)}`);
  run(`git commit -F ${JSON.stringify(messageFile)}`);
  logOk("Commit succeeded.");
} catch {
  logError("git:commit failed.");
  process.exit(1);
}
