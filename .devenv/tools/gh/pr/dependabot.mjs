#!/usr/bin/env node

/** ==============================================================
 * 🤖 Dependabot pull requests
 * ---------------------------------------------------------------
 * `list` prints the open Dependabot pull requests with their
 * checks, merge state and base branch. `merge <n>` refuses a pull
 * request that Dependabot did not open or that does not target
 * `develop`, posts an optional review comment, asks Dependabot to
 * rebase (once) when the branch is behind or conflicts, waits for
 * green checks, then merges with a merge commit and deletes the
 * branch. `close <n>` closes an obsolete or failing one with a
 * comment and deletes its branch. `--admin` merges with admin
 * rights past a required-review rule (merge commit only, for a
 * solo maintainer). It exits non-zero when a check
 * fails or the wait runs out (default 20 minutes).
 *
 * HOW TO RUN:
 *   npm run gh:pr:dependabot -- list
 *   npm run gh:pr:dependabot -- merge 11 --review-file .git/review.md
 *   npm run gh:pr:dependabot -- merge 11 --timeout-minutes 30
 *   npm run gh:pr:dependabot -- merge 11 --admin
 *   npm run gh:pr:dependabot -- close 12 --comment-file .git/close.md
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * Author: Astitv Singh <https://github.com/astitvsingh>
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * npm script `gh:pr:dependabot`.
 *
 * @module gh-pr-dependabot
 */

import { execFileSync } from "node:child_process";
import {
  boxBanner,
  boxDone,
  forwardedArgs,
  logError,
  logGo,
  logInfo,
  logOk,
  logSkip,
  repoRoot,
  sleep,
} from "../../../lib/tool-lib.mjs";

/** Git Flow integration branch every Dependabot pull request must target. */
const BASE = "develop";
const FIELDS =
  "number,title,author,state,headRefName,baseRefName,mergeStateStatus,statusCheckRollup,url";
const BAD = ["FAILURE", "CANCELLED", "TIMED_OUT", "ACTION_REQUIRED", "STARTUP_FAILURE"];
const USAGE =
  "usage: npm run gh:pr:dependabot -- list | merge <n> [--review-file <path>] [--timeout-minutes <m>] [--admin] | close <n> --comment-file <path>";

/**
 * Runs gh and returns trimmed stdout; throws on failure.
 *
 * @param {string[]} argv - Arguments after gh.
 * @returns {string} Stdout.
 */
const gh = (argv) =>
  execFileSync("gh", argv, {
    cwd: repoRoot,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();

/**
 * Sums up a check rollup.
 *
 * @param {Array<{ status?: string, conclusion?: string, state?: string }>} rollup - Checks.
 * @returns {"failed" | "pending" | "green" | "none"} Summary.
 */
function checks(rollup) {
  if (!Array.isArray(rollup) || rollup.length === 0) return "none";
  const states = rollup.map((c) => String(c.conclusion || c.state || ""));
  if (states.some((s) => BAD.includes(s) || s === "ERROR")) return "failed";
  if (
    rollup.some((c) => c.status && c.status !== "COMPLETED") ||
    states.some((s) => s === "PENDING" || s === "")
  ) {
    return "pending";
  }
  return "green";
}

/**
 * @param {{ login?: string }} author - Pull request author.
 * @returns {boolean} Whether Dependabot opened it.
 */
const isDependabot = (author) => /dependabot/i.test(String(author?.login ?? ""));

/**
 * Reads the value after a flag.
 *
 * @param {string[]} args - Arguments.
 * @param {string} flag - Flag name.
 * @returns {string | undefined} Value.
 */
const flagValue = (args, flag) => {
  const at = args.indexOf(flag);
  return at >= 0 ? args[at + 1] : undefined;
};

const [action, ...rest] = forwardedArgs();
boxBanner(`🤖 gh:pr:dependabot — ${action ?? "?"}`);

if (action === "list") {
  /** @type {any[]} */
  const pulls = JSON.parse(
    gh(["pr", "list", "--state", "open", "--limit", "50", "--json", FIELDS]),
  );
  const ours = pulls.filter((p) => isDependabot(p.author));
  if (ours.length === 0) logSkip("no open Dependabot pull requests");
  for (const p of ours) {
    const warn = p.baseRefName === BASE ? "" : ` ⚠️ not ${BASE}`;
    logInfo(
      `#${p.number} [${checks(p.statusCheckRollup)} · ${p.mergeStateStatus}] ${p.title} → ${p.baseRefName}${warn}`,
    );
  }
  boxDone("gh:pr:dependabot list");
  process.exit(0);
}

if (!["merge", "close"].includes(action ?? "") || !/^\d+$/.test(rest[0] ?? "")) {
  logError(USAGE);
  process.exit(1);
}

const number = rest[0];

/** @returns {any} The pull request. */
const view = () => JSON.parse(gh(["pr", "view", number, "--json", FIELDS]));

let pr = view();
if (!isDependabot(pr.author)) {
  logError(`#${number} was opened by ${pr.author?.login ?? "?"}, not Dependabot`);
  process.exit(1);
}
if (pr.state !== "OPEN") {
  logSkip(`#${number} is ${pr.state}`);
  boxDone(`gh:pr:dependabot ${action}`);
  process.exit(0);
}
logInfo(`#${number} ${pr.title} (${pr.headRefName} → ${pr.baseRefName})`);

if (action === "close") {
  const commentFile = flagValue(rest, "--comment-file");
  if (!commentFile) {
    logError("close needs --comment-file <path> explaining why");
    process.exit(1);
  }
  logGo(`gh pr close ${number} --comment <file> --delete-branch`);
  gh(["pr", "comment", number, "--body-file", commentFile]);
  gh(["pr", "close", number, "--delete-branch"]);
  logOk(`closed #${number} and deleted ${pr.headRefName}`);
  boxDone("gh:pr:dependabot close");
  process.exit(0);
}

if (pr.baseRefName !== BASE) {
  logError(
    `#${number} targets ${pr.baseRefName}; Dependabot pull requests merge into ${BASE} only`,
  );
  process.exit(1);
}

const reviewFile = flagValue(rest, "--review-file");
const timeoutMinutes = Number(flagValue(rest, "--timeout-minutes") ?? "20");

if (reviewFile) {
  logGo(`review comment on #${number} from ${reviewFile}`);
  gh(["pr", "review", number, "--comment", "--body-file", reviewFile]);
  logOk("review posted");
}

let askedRebase = false;
const startedAt = Date.now();
const deadline = startedAt + timeoutMinutes * 60_000;
for (;;) {
  pr = view();
  const state = checks(pr.statusCheckRollup);
  if (["BEHIND", "DIRTY"].includes(pr.mergeStateStatus) && !askedRebase) {
    logGo(`#${number} is ${pr.mergeStateStatus}: asking Dependabot to rebase`);
    gh(["pr", "comment", number, "--body", "@dependabot rebase"]);
    askedRebase = true;
    await sleep(60_000);
    continue;
  }
  if (state === "failed" && !["BEHIND", "DIRTY"].includes(pr.mergeStateStatus)) {
    logError(`a check failed on #${number}: ${pr.url}`);
    process.exit(1);
  }
  const settled = !["BEHIND", "DIRTY", "UNKNOWN"].includes(pr.mergeStateStatus);
  if (state === "green" && settled) break;
  if (state === "none" && settled && Date.now() - startedAt > 90_000) break;
  if (Date.now() > deadline) {
    logError(
      `#${number} not ready within ${timeoutMinutes} minutes (checks ${state}, ${pr.mergeStateStatus})`,
    );
    process.exit(1);
  }
  logInfo(`waiting on #${number} (checks ${state}, ${pr.mergeStateStatus})…`);
  await sleep(20_000);
}

const admin = rest.includes("--admin") ? ["--admin"] : [];
logGo(`gh pr merge ${number} --merge${admin.length ? " --admin" : ""} --delete-branch`);
gh(["pr", "merge", number, "--merge", ...admin, "--delete-branch"]);
logOk(`merged #${number} into ${pr.baseRefName}`);
boxDone("gh:pr:dependabot merge");
