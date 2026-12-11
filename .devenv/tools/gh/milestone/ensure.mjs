#!/usr/bin/env node

/** ==============================================================
 * 🏁 Ensure a milestone
 * ---------------------------------------------------------------
 * Creates a milestone in the current repository by title when it
 * is missing, and does nothing when it already exists, so a second
 * run changes nothing. `--copy-from <repo>` takes the description
 * and due date of the milestone with the same title in another
 * repository of the same owner, so a Master Roadmap milestone reads
 * the same in every repository. `--description` and `--due` win
 * over the copied values.
 *
 * HOW TO RUN:
 *   npm run gh:milestone:ensure -- "M1: Step 1 — Foundation (infra, core, contracts)" --copy-from com-udawg-infra
 *   npm run gh:milestone:ensure -- "v0.2.0" --description "Next minor release" --due 2027-01-31
 *   npm run gh:milestone:ensure -- "v0.2.0" --dry-run
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * Creates a milestone by title when it is missing.
 *
 * @module gh-milestone-ensure
 */

import { spawnSync } from "node:child_process";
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
} from "../../../lib/tool-lib.mjs";

/**
 * Calls the GitHub REST API through `gh api`.
 *
 * @param {string} method - HTTP method.
 * @param {string} route - API route.
 * @param {Record<string, string>} [fields] - String fields to send.
 * @returns {{ ok: boolean, data?: any, error?: string }} Outcome.
 */
function api(method, route, fields = {}) {
  const args = ["api", "--method", method, route];
  for (const [key, value] of Object.entries(fields)) {
    args.push("-f", `${key}=${value}`);
  }
  const result = spawnSync("gh", args, { cwd: repoRoot, encoding: "utf8" });
  if (result.status !== 0) {
    return { ok: false, error: String(result.stderr || result.stdout).trim() };
  }
  try {
    return { ok: true, data: JSON.parse(result.stdout || "null") };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

/**
 * Finds a milestone by exact title in a repository.
 *
 * @param {string} repo - `owner/name`.
 * @param {string} title - Milestone title.
 * @returns {{ ok: boolean, milestone?: any, error?: string }} Outcome.
 */
function findMilestone(repo, title) {
  const list = api("GET", `repos/${repo}/milestones?state=all&per_page=100`);
  if (!list.ok) return { ok: false, error: list.error };
  return { ok: true, milestone: (list.data ?? []).find((m) => m.title === title) };
}

boxBanner("🏁 ensure milestone");
const args = forwardedArgs();
const flag = (name) => {
  const at = args.indexOf(name);
  return at === -1 ? undefined : args[at + 1];
};
const title = args[0] && !args[0].startsWith("--") ? args[0] : undefined;
const copyFrom = flag("--copy-from");
const dryRun = args.includes("--dry-run");
let description = flag("--description");
let due = flag("--due");
if (!title || (due && !/^\d{4}-\d{2}-\d{2}$/.test(due))) {
  logError(
    'Usage: npm run gh:milestone:ensure -- "<title>" [--copy-from <repo>] [--description "…"] [--due YYYY-MM-DD] [--dry-run]',
  );
  process.exit(1);
}

const self = api("GET", "repos/{owner}/{repo}");
if (!self.ok) {
  logError(`Could not resolve the repository: ${self.error}`);
  process.exit(1);
}
const repo = self.data.full_name;
const owner = self.data.owner.login;

const existing = findMilestone(repo, title);
if (!existing.ok) {
  logError(`Could not list milestones in ${repo}: ${existing.error}`);
  process.exit(1);
}
if (existing.milestone) {
  logSkip(`Milestone "${title}" already exists in ${repo} (#${existing.milestone.number}).`);
  boxDone("ensure milestone");
  process.exit(0);
}

if (copyFrom) {
  const source = findMilestone(`${owner}/${copyFrom}`, title);
  if (!source.ok || !source.milestone) {
    logError(`No milestone "${title}" in ${owner}/${copyFrom} to copy from.`);
    process.exit(1);
  }
  description ??= source.milestone.description ?? undefined;
  due ??= source.milestone.due_on ? source.milestone.due_on.slice(0, 10) : undefined;
  logInfo(`Copying from ${owner}/${copyFrom} #${source.milestone.number}.`);
}

/** @type {Record<string, string>} */
const fields = { title };
if (description) fields.description = description;
if (due) fields.due_on = `${due}T23:59:59Z`;
logGo(`Creating milestone "${title}" in ${repo}${due ? ` (due ${due})` : ""}`);
if (dryRun) {
  logSkip("DRY_RUN. Milestone was not created.");
  boxDone("ensure milestone");
  process.exit(0);
}
const created = api("POST", `repos/${repo}/milestones`, fields);
if (!created.ok) {
  logError(created.error ?? "Milestone creation failed.");
  process.exit(1);
}
logOk(`Created ${created.data.html_url}`);
boxDone("ensure milestone");
