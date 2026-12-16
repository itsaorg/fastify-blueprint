#!/usr/bin/env node

/** ==============================================================
 * 🐛 Create issue
 * ---------------------------------------------------------------
 * Creates a GitHub issue from `.github/ISSUE_BODY.md` (override
 * with `--body-file <path>` or `BODY_FILE`). Supports `--yes` (`-y`),
 * repeatable `--label <name>`, and `--title <text>` for scripts.
 *
 * HOW TO RUN:
 *   npm run gh:issue:create
 *   npm run gh:issue:create -- --body-file .git/issue.md --label "🧹 Chore" --yes
 *   DRY_RUN=true node .devenv/tools/gh/issue/create.mjs
 *   node .devenv/tools/gh/issue/preview.mjs
 *
 * ---------------------------------------------------------------
 * Copyright 2025-2026 © Astitv Singh <https://github.com/astitvsingh>.
 * Author: Astitv Singh <https://github.com/astitvsingh>
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * Creates a GitHub issue from the issue body file.
 *
 * @module issue-create
 *
 * @example
 * // Live create, or dry-run via preview:
 * //   node .devenv/tools/gh/issue/create.mjs
 * //   node .devenv/tools/gh/issue/preview.mjs
 */

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import {
  askYesNo,
  boxBanner,
  boxDone,
  forwardedArgs,
  hasYesFlag,
  isInteractive,
  logError,
  logGo,
  logInfo,
  logOk,
  logSkip,
  repoRoot,
  run,
} from "../../../lib/tool-lib.mjs";

const cliArgs = forwardedArgs();
const lastArg = (flag) => {
  const index = cliArgs.lastIndexOf(flag);
  return index >= 0 ? cliArgs[index + 1] : undefined;
};
const allArgs = (flag) => {
  const values = [];
  for (let i = 0; i < cliArgs.length - 1; i += 1) {
    if (cliArgs[i] === flag) {
      values.push(cliArgs[i + 1]);
    }
  }
  return values;
};

const defaultBodyFile = path.join(repoRoot, ".github", "ISSUE_BODY.md");
const rawBodyFile = lastArg("--body-file") || process.env.BODY_FILE;
const bodyFile = rawBodyFile ? path.resolve(repoRoot, rawBodyFile) : defaultBodyFile;
const cliTitle = lastArg("--title");
const cliRepo = lastArg("--repo");
const cliLabels = allArgs("--label");
const dryRun = process.env.DRY_RUN === "true";

/**
 * @param {string[]} args - Arguments after gh.
 * @returns {string} Stdout.
 */
function gh(args) {
  return execFileSync("gh", args, {
    cwd: repoRoot,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

/**
 * @param {string} text - Issue body.
 * @returns {string} Parsed title.
 */
function parseTitle(text) {
  const line = text.split(/\r?\n/).find((row) => /^# /.test(row)) || "";
  const tagged = line.match(/^# `([^`]+)`: (.*)$/);
  if (tagged) {
    return `${tagged[1]}: ${tagged[2]}`;
  }
  return line.startsWith("# ") ? line.slice(2).trim() : "";
}

/**
 * @param {string} text - Issue body.
 * @returns {string[]} Assignee logins.
 */
function parseAssignees(text) {
  const names = [];
  let inSection = false;
  for (const line of text.split(/\r?\n/)) {
    if (/^## .*Assignees/.test(line)) {
      inSection = true;
      continue;
    }
    if (inSection && /^## /.test(line)) {
      break;
    }
    const match = inSection ? line.match(/^- @([A-Za-z0-9_-]+)/) : null;
    if (match) {
      names.push(match[1]);
    }
  }
  return names;
}

/**
 * @returns {Promise<string[]>} Selected label names.
 */
async function selectLabels() {
  if (!isInteractive() || dryRun) {
    logSkip("Label picker skipped.");
    return [];
  }
  let labels;
  try {
    labels = JSON.parse(gh(["label", "list", "--limit", "100", "--json", "name,description"]));
  } catch {
    logSkip("Could not list labels.");
    return [];
  }
  const selected = [];
  const rl = readline.createInterface({ input, output });
  try {
    labels.forEach((label, index) => {
      logInfo(`${index + 1}. ${label.name}`);
    });
    logInfo("0. Done");
    while (true) {
      const choice = (await rl.question("Select a label number, or 0 to finish: ")).trim();
      if (choice === "0" || choice === "") {
        break;
      }
      const index = Number(choice) - 1;
      if (!Number.isInteger(index) || !labels[index]) {
        logError("Invalid choice.");
        continue;
      }
      const name = labels[index].name;
      const at = selected.indexOf(name);
      if (at === -1) {
        selected.push(name);
        logOk(`Selected: ${name}`);
      } else {
        selected.splice(at, 1);
        logInfo(`Deselected: ${name}`);
      }
    }
  } finally {
    rl.close();
  }
  return selected;
}

boxBanner("🐛 create issue");
try {
  run("gh auth status", { inherit: false });
} catch {
  logError("gh is not authenticated. Run: node .devenv/tools/gh/auth/login.mjs");
  process.exit(1);
}

let text = "";
try {
  text = readFileSync(bodyFile, "utf8");
} catch {
  logError(`Issue body not found: ${bodyFile}`);
  process.exit(1);
}
if (!text.trim()) {
  logError(`Issue body is empty: ${bodyFile}`);
  process.exit(1);
}

const title = cliTitle || parseTitle(text);
if (!title) {
  logError("Could not parse a title. Expected: # `tag`: Title or # Title");
  process.exit(1);
}
const assignees = parseAssignees(text);
const labels = cliLabels.length > 0 ? cliLabels : await selectLabels();
logInfo(`Title: ${title}`);
logInfo(`Labels: ${labels.join(", ") || "(none)"}`);
logInfo(`Assignees: ${assignees.join(", ") || "(none)"}`);

const args = ["issue", "create", "--title", title, "--body-file", bodyFile];
if (cliRepo) {
  args.push("--repo", cliRepo);
}
for (const label of labels) {
  args.push("--label", label);
}
for (const assignee of assignees) {
  args.push("--assignee", assignee);
}
logGo(`gh ${args.map((part) => JSON.stringify(part)).join(" ")}`);

if (dryRun) {
  logSkip("DRY_RUN. Issue was not created.");
  boxDone("create issue");
  process.exit(0);
}

if (!hasYesFlag() && !(await askYesNo("Create this issue?", false))) {
  logSkip("Cancelled.");
  process.exit(0);
}

try {
  const created = gh(args).trim();
  logOk(created);
  if (bodyFile === defaultBodyFile) {
    writeFileSync(
      bodyFile,
      "<!--\n Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.\n SPDX-License-Identifier: Apache-2.0\n-->\n",
    );
    logOk("Cleared the issue body file.");
  }
  boxDone("create issue");
} catch (error) {
  logError(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
