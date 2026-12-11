#!/usr/bin/env node

/** ==============================================================
 * 🔁 Re-run a workflow run
 * ---------------------------------------------------------------
 * Re-runs the failed jobs of a GitHub Actions run (or every job
 * with `--all`) on the same commit, for example the `release` run
 * of a tag after Trusted Publishing was fixed, then waits for it
 * and exits non-zero when it fails again. `--no-watch` returns
 * right after the re-run starts.
 *
 * HOW TO RUN:
 *   npm run gh:run:rerun -- 48697565550
 *   npm run gh:run:rerun -- 48697565550 --all --no-watch
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * npm script `gh:run:rerun` — re-runs a workflow run.
 *
 * @module gh-run-rerun
 */

import { spawnSync } from "node:child_process";
import {
  boxBanner,
  boxDone,
  forwardedArgs,
  logError,
  logGo,
  logOk,
  repoRoot,
  sleep,
} from "../../../lib/tool-lib.mjs";

/**
 * Runs gh with argv (no shell), streaming its output.
 *
 * @param {string[]} args - gh arguments.
 * @returns {number} Exit status.
 */
const gh = (args) => spawnSync("gh", args, { cwd: repoRoot, stdio: "inherit" }).status ?? 1;

const args = forwardedArgs();
const runId = args.find((a) => /^\d+$/.test(a));
boxBanner("🔁 gh:run:rerun");
if (!runId) {
  logError("usage: npm run gh:run:rerun -- <run-id> [--all] [--no-watch]");
  process.exit(1);
}

const rerun = ["run", "rerun", runId, ...(args.includes("--all") ? [] : ["--failed"])];
logGo(`gh ${rerun.join(" ")}`);
if (gh(rerun) !== 0) {
  logError(`could not re-run ${runId}`);
  process.exit(1);
}
logOk(`re-run of ${runId} started`);
if (!args.includes("--no-watch")) {
  await sleep(10_000);
  logGo(`gh run watch ${runId} --exit-status`);
  if (gh(["run", "watch", runId, "--exit-status", "--interval", "10"]) !== 0) {
    logError(`run ${runId} failed again; read it with npm run gh:run:logs -- ${runId}`);
    process.exit(1);
  }
  logOk(`run ${runId} passed`);
}
boxDone("gh:run:rerun");
