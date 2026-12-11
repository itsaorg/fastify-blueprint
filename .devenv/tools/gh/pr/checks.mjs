#!/usr/bin/env node

/** ==============================================================
 * 🚦 Pull request checks
 * ---------------------------------------------------------------
 * Shows a pull request's CI checks. With --watch it waits until
 * they finish and exits non-zero when one fails.
 *
 * HOW TO RUN:
 *   npm run gh:pr:checks -- 70
 *   npm run gh:pr:checks -- 70 --watch
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * Author: Astitv Singh <https://github.com/astitvsingh>
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { spawnSync } from "node:child_process";
import { boxBanner, boxDone, forwardedArgs, logError, repoRoot } from "../../../lib/tool-lib.mjs";

boxBanner("🚦 pull request checks");
const args = forwardedArgs();
const number = Number.parseInt(args[0] ?? "", 10);
if (!Number.isInteger(number)) {
  logError("Usage: npm run gh:pr:checks -- <pr> [--watch]");
  process.exit(1);
}
const ghArgs = ["pr", "checks", String(number)];
if (args.includes("--watch")) ghArgs.push("--watch");
const result = spawnSync("gh", ghArgs, { cwd: repoRoot, stdio: "inherit" });
if (result.status !== 0) {
  logError(`Checks for #${number} did not all pass.`);
  process.exit(1);
}
boxDone("pull request checks");
