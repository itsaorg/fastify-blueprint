#!/usr/bin/env node

/** ==============================================================
 * 📜 Workflow run logs
 * ---------------------------------------------------------------
 * Prints the logs of a GitHub Actions run's failed steps (or, with
 * `--all`, every step), so a red CI or release run can be read
 * through `npm run` instead of the Actions web page. Read-only.
 * Pass a run id, or a workflow file and a branch or tag to pick
 * that workflow's latest run for it.
 *
 * HOW TO RUN:
 *   npm run gh:run:logs -- 48697565550
 *   npm run gh:run:logs -- release.yml v1.0.3
 *   npm run gh:run:logs -- 48697565550 --all
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * npm script `gh:run:logs` — prints a workflow run's logs.
 *
 * @module gh-run-logs
 */

import { spawnSync } from "node:child_process";
import {
  boxBanner,
  boxDone,
  forwardedArgs,
  logError,
  logGo,
  repoRoot,
} from "../../../lib/tool-lib.mjs";

/**
 * Runs gh with argv (no shell).
 *
 * @param {string[]} args - gh arguments.
 * @param {boolean} [inherit] - Stream output instead of capturing it.
 * @returns {{ status: number, stdout: string }} Result.
 */
function gh(args, inherit = false) {
  const result = spawnSync("gh", args, {
    cwd: repoRoot,
    encoding: "utf8",
    stdio: inherit ? "inherit" : ["ignore", "pipe", "inherit"],
  });
  return { status: result.status ?? 1, stdout: String(result.stdout ?? "").trim() };
}

const args = forwardedArgs();
const all = args.includes("--all");
const [first, second] = args.filter((a) => a !== "--all");
boxBanner("📜 gh:run:logs");

let runId = first ?? "";
if (!/^\d+$/.test(runId)) {
  if (!first || !second) {
    logError(
      "usage: npm run gh:run:logs -- <run-id> [--all] | <workflow.yml> <branch-or-tag> [--all]",
    );
    process.exit(1);
  }
  const listed = gh([
    "run",
    "list",
    "--workflow",
    first,
    "--branch",
    second,
    "--limit",
    "1",
    "--json",
    "databaseId",
  ]);
  runId = listed.status === 0 ? String(JSON.parse(listed.stdout || "[]")[0]?.databaseId ?? "") : "";
  if (!runId) {
    logError(`no ${first} run found for ${second}`);
    process.exit(1);
  }
}

logGo(`gh run view ${runId} ${all ? "--log" : "--log-failed"}`);
const shown = gh(["run", "view", runId, all ? "--log" : "--log-failed"], true);
if (shown.status !== 0) {
  logError(`could not read the logs of run ${runId}`);
  process.exit(1);
}
boxDone("gh:run:logs");
