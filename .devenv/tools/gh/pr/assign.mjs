#!/usr/bin/env node

/** ==============================================================
 * 👤 Assign a pull request
 * ---------------------------------------------------------------
 * Adds one or more assignees to an open pull request through the
 * REST issues API (`gh api …/issues/<n>/assignees`), which works
 * where `gh pr edit` trips on the Projects (classic) GraphQL error.
 * For non-interactive publishes, which skip the assignee picker.
 *
 * HOW TO RUN:
 *   npm run gh:pr:assign -- --pr 6 --assignee astitvsingh
 *   node .devenv/tools/gh/pr/assign.mjs --pr 6 --assignee a --assignee b
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * Author: Astitv Singh <https://github.com/astitvsingh>
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * Adds assignees to a pull request.
 *
 * @module pr-assign
 *
 * @example
 * //   npm run gh:pr:assign -- --pr 6 --assignee astitvsingh
 */

import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  boxBanner,
  boxDone,
  forwardedArgs,
  logError,
  logGo,
  logOk,
  run,
} from "../../../lib/tool-lib.mjs";

/**
 * Adds the given logins as assignees of pull request `number`.
 *
 * @param {string} number - Pull request number.
 * @param {string[]} logins - GitHub logins.
 * @returns {{ ok: boolean }} Outcome.
 *
 * @example
 * assignPullRequest("6", ["astitvsingh"]);
 */
export function assignPullRequest(number, logins) {
  const fields = logins.map((login) => `-f "assignees[]=${login}"`).join(" ");
  const command = `gh api "repos/{owner}/{repo}/issues/${number}/assignees" -X POST ${fields} --silent`;
  logGo(command);
  try {
    run(command, { inherit: false });
  } catch (error) {
    logError(error instanceof Error ? error.message : String(error));
    return { ok: false };
  }
  logOk(`Assigned #${number} to ${logins.join(", ")}`);
  return { ok: true };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  boxBanner("👤 assign PR");
  const args = forwardedArgs();
  let number = "";
  const logins = [];
  for (let index = 0; index < args.length; index++) {
    if (args[index] === "--pr") number = args[index + 1] || "";
    if (args[index] === "--assignee" && args[index + 1]) logins.push(args[index + 1]);
  }
  if (!/^\d+$/.test(number) || logins.length === 0) {
    logError("Usage: npm run gh:pr:assign -- --pr <n> --assignee <login> [--assignee <login>]");
    process.exit(1);
  }
  if (logins.some((login) => !/^[A-Za-z0-9-]+$/.test(login))) {
    logError("A login may hold only letters, digits and hyphens.");
    process.exit(1);
  }
  if (!assignPullRequest(number, logins).ok) {
    process.exit(1);
  }
  boxDone("assign PR");
}
