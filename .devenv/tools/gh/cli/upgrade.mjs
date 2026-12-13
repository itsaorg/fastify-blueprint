#!/usr/bin/env node

/** ==============================================================
 * ⬆️ gh CLI upgrade
 * ---------------------------------------------------------------
 * Upgrades the GitHub CLI through the OS package manager: winget
 * on Windows, Homebrew on macOS. Asks first unless `--yes` is
 * passed. Current gh releases are built with Go 1.27+, which
 * honors SSL_CERT_FILE on Windows and macOS (proxied agent shells).
 *
 * HOW TO RUN:
 *   npm run gh:cli:upgrade
 *   npm run gh:cli:upgrade -- --yes
 *   node .devenv/tools/gh/cli/upgrade.mjs
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * Author: Astitv Singh <https://github.com/astitvsingh>
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * npm script `gh:cli:upgrade`.
 *
 * @module gh-cli-upgrade
 */

import { spawnSync } from "node:child_process";
import {
  askYesNo,
  boxBanner,
  boxDone,
  hasYesFlag,
  isInteractive,
  logError,
  logGo,
  logOk,
  logSkip,
  repoRoot,
} from "../../../lib/tool-lib.mjs";

/** @type {Partial<Record<NodeJS.Platform, { file: string, args: string[] }>>} */
const UPGRADERS = {
  win32: {
    file: "winget",
    args: ["upgrade", "--id", "GitHub.cli", "--exact", "--source", "winget"],
  },
  darwin: { file: "brew", args: ["upgrade", "gh"] },
};

boxBanner("⬆️  gh CLI upgrade");
const upgrader = UPGRADERS[process.platform];
if (!upgrader) {
  logSkip(`No upgrader for ${process.platform}: upgrade gh with your distro's package manager.`);
  process.exit(0);
}

const command = `${upgrader.file} ${upgrader.args.join(" ")}`;
if (!hasYesFlag()) {
  if (!isInteractive()) {
    logError(`Not a TTY: rerun with --yes to run ${command}`);
    process.exit(1);
  }
  if (!(await askYesNo(`Run ${command}?`, false))) {
    logSkip("Cancelled.");
    process.exit(0);
  }
}

logGo(command);
// spawnSync instead of tool-lib run: run() throws away the exit code, and winget's "up to date" code matters here.
const result = spawnSync(upgrader.file, upgrader.args, {
  cwd: repoRoot,
  stdio: "inherit",
  shell: false,
});
if (result.error) {
  logError(`${upgrader.file} failed to start: ${result.error.message}`);
  process.exit(1);
}
// winget returns APPINSTALLER_CLI_ERROR_UPDATE_NOT_APPLICABLE (0x8A15002B) when gh is already current.
const NOT_APPLICABLE = new Set([0x8a15002b, 0x8a15002b - 0x100000000]);
if (result.status !== 0) {
  if (process.platform === "win32" && NOT_APPLICABLE.has(result.status ?? 0)) {
    logSkip("winget found no newer gh: it is already up to date.");
  } else {
    logError(`${command} failed with exit code ${result.status}.`);
    process.exit(1);
  }
}

logGo("gh --version");
const version = spawnSync("gh", ["--version"], { cwd: repoRoot, encoding: "utf8" });
if (version.status !== 0) {
  logError("gh --version failed: open a new terminal so PATH picks up the new gh.");
  process.exit(1);
}
logOk(String(version.stdout).split(/\r?\n/)[0]);
logOk("Next: npm run gh:tls:check");
boxDone("gh CLI upgrade");
