#!/usr/bin/env node

/** ==============================================================
 * 👀 Watch a workflow run
 * ---------------------------------------------------------------
 * Finds the newest run of a workflow (for a branch or tag when
 * given), follows it until it ends, and exits non-zero when it
 * fails. Use it after `npm run git:tag:version -- --push` to see
 * whether release.yml passed, or after a push for ci.yml.
 *
 * HOW TO RUN:
 *   npm run gh:run:watch -- release.yml v0.1.0
 *   npm run gh:run:watch -- ci.yml develop
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * Author: Astitv Singh <https://github.com/astitvsingh>
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * npm script `gh:run:watch` — follow the newest run of a workflow.
 *
 * @module gh-run-watch
 */

import { spawnSync } from "node:child_process";
import {
  boxBanner,
  boxDone,
  forwardedArgs,
  logError,
  logInfo,
  repoRoot,
} from "../../../lib/tool-lib.mjs";

const [workflow, ref] = forwardedArgs();
if (!workflow) {
  logError("Usage: npm run gh:run:watch -- <workflow.yml> [branch-or-tag]");
  process.exit(1);
}
boxBanner(`👀 watch ${workflow}${ref ? ` @ ${ref}` : ""}`);

const listArgs = ["run", "list", "--workflow", workflow, "--limit", "1"];
if (ref) listArgs.push("--branch", ref);
listArgs.push("--json", "databaseId,displayTitle,headBranch,url");
const listed = spawnSync("gh", listArgs, { cwd: repoRoot, encoding: "utf8" });
const run = listed.status === 0 ? JSON.parse(listed.stdout || "[]")[0] : undefined;
if (!run) {
  logError(`No run of ${workflow}${ref ? ` for ${ref}` : ""} found.`);
  process.exit(1);
}
logInfo(`${run.displayTitle} (${run.headBranch}) → ${run.url}`);

const watched = spawnSync(
  "gh",
  ["run", "watch", String(run.databaseId), "--exit-status", "--interval", "10"],
  { cwd: repoRoot, stdio: "inherit" },
);
if (watched.status !== 0) {
  logError(`${workflow} run ${run.databaseId} failed.`);
  process.exit(1);
}
boxDone(`${workflow} passed`);
