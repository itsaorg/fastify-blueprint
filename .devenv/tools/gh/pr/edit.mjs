#!/usr/bin/env node

/** ==============================================================
 * ✏️ Edit pull request
 * ---------------------------------------------------------------
 * Changes a pull request's title and/or body through the REST API
 * (`gh pr edit` fails on the retired Projects classic fields).
 *
 * HOW TO RUN:
 *   npm run gh:pr:edit -- 70 --title "feat: new title"
 *   npm run gh:pr:edit -- 70 --body-file .git/pr-body.md
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * Author: Astitv Singh <https://github.com/astitvsingh>
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { spawnSync } from "node:child_process";
import {
  boxBanner,
  boxDone,
  forwardedArgs,
  logError,
  logGo,
  logOk,
  repoRoot,
} from "../../../lib/tool-lib.mjs";

boxBanner("✏️ edit pull request");
const args = forwardedArgs();
const number = Number.parseInt(args[0] ?? "", 10);
const flag = (name) => {
  const at = args.indexOf(name);
  return at === -1 ? undefined : args[at + 1];
};
const title = flag("--title");
const bodyFile = flag("--body-file");
if (!Number.isInteger(number) || (!title && !bodyFile)) {
  logError('Usage: npm run gh:pr:edit -- <pr> [--title "..."] [--body-file <path>]');
  process.exit(1);
}
const ghArgs = [
  "api",
  "--method",
  "PATCH",
  `repos/{owner}/{repo}/pulls/${number}`,
  "--jq",
  ".html_url",
];
if (title) ghArgs.push("-f", `title=${title}`);
if (bodyFile) ghArgs.push("-F", `body=@${bodyFile}`);
logGo(`Updating pull request #${number}`);
const result = spawnSync("gh", ghArgs, { cwd: repoRoot, encoding: "utf8" });
if (result.status !== 0) {
  logError(String(result.stderr || result.stdout).trim());
  process.exit(1);
}
logOk(`Updated ${String(result.stdout).trim()}`);
boxDone("edit pull request");
