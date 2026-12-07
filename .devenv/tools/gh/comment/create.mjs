#!/usr/bin/env node

/** ==============================================================
 * 💬 Comment on an issue or pull request
 * ---------------------------------------------------------------
 * Posts a comment from a Markdown file on an issue or pull request
 * of the current repository.
 *
 * HOW TO RUN:
 *   npm run gh:comment:create -- 70 --body-file .git/comment.md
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

boxBanner("💬 comment");
const args = forwardedArgs();
const number = Number.parseInt(args[0] ?? "", 10);
const at = args.indexOf("--body-file");
const bodyFile = at === -1 ? undefined : args[at + 1];
if (!Number.isInteger(number) || !bodyFile) {
  logError("Usage: npm run gh:comment:create -- <issue or pr> --body-file <path>");
  process.exit(1);
}
logGo(`Commenting on #${number}`);
const result = spawnSync(
  "gh",
  [
    "api",
    "--method",
    "POST",
    `repos/{owner}/{repo}/issues/${number}/comments`,
    "-F",
    `body=@${bodyFile}`,
    "--jq",
    ".html_url",
  ],
  { cwd: repoRoot, encoding: "utf8" },
);
if (result.status !== 0) {
  logError(String(result.stderr || result.stdout).trim());
  process.exit(1);
}
logOk(`Posted ${String(result.stdout).trim()}`);
boxDone("comment");
