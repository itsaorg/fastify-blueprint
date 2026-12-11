#!/usr/bin/env node

/** ==============================================================
 * 🔁 Release back-merge
 * ---------------------------------------------------------------
 * After `gf:release:finish` and `git:tag:version -- --push`, brings
 * `main` back into `develop` so develop carries the release version,
 * the CHANGELOG entry, and the tag history. Opens a pull request
 * from `main` into `develop` (or reuses the open one), assigns it
 * to the gh user, waits for its checks, and merges it with a merge
 * commit. `main` is never deleted. Skips when develop already has
 * every commit on main. `--no-merge` stops after opening the PR.
 *
 * HOW TO RUN:
 *   npm run gf:release:backmerge
 *   npm run gf:release:backmerge -- --no-merge
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * Author: Astitv Singh <https://github.com/astitvsingh>
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * npm script `gf:release:backmerge` — PR main → develop, merge commit.
 *
 * @module git-flow-release-backmerge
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
  run,
} from "../../../lib/tool-lib.mjs";

/**
 * Runs gh with argv (no shell) and returns trimmed stdout.
 *
 * @param {string[]} args - gh arguments.
 * @param {boolean} [inherit] - Stream output instead of capturing it.
 * @returns {string} Captured stdout.
 */
function gh(args, inherit = false) {
  logGo(`gh ${args.join(" ")}`);
  const result = spawnSync("gh", args, {
    cwd: repoRoot,
    encoding: "utf8",
    stdio: inherit ? "inherit" : ["ignore", "pipe", "inherit"],
  });
  if ((result.status ?? 1) !== 0) {
    throw new Error(`gh ${args[0]} ${args[1] ?? ""} failed`);
  }
  return String(result.stdout ?? "").trim();
}

const noMerge = forwardedArgs().includes("--no-merge");
boxBanner("🔁 gf:release:backmerge");
try {
  run("git fetch origin main develop --tags", { inherit: false });
  const ahead = Number(run("git rev-list --count origin/develop..origin/main", { inherit: false }));
  if (ahead === 0) {
    logSkip("develop already has every commit on main; nothing to merge.");
    boxDone("gf:release:backmerge");
    process.exit(0);
  }
  const version = JSON.parse(run("git show origin/main:package.json", { inherit: false })).version;

  const open = JSON.parse(
    gh([
      "pr",
      "list",
      "--base",
      "develop",
      "--head",
      "main",
      "--state",
      "open",
      "--json",
      "number",
    ]) || "[]",
  );
  let number = open[0]?.number ? String(open[0].number) : "";
  if (number) {
    logInfo(`reusing open PR #${number}`);
  } else {
    const body = [
      "## Summary",
      "",
      `I merge \`main\` back into \`develop\` after the v${version} release, so develop carries the version, the CHANGELOG entry, and the tag history.`,
      "",
      "## Test plan",
      "",
      "- [ ] `npm run check` on this PR",
    ].join("\n");
    const url = gh([
      "pr",
      "create",
      "--base",
      "develop",
      "--head",
      "main",
      "--title",
      `chore(release): merge main into develop after v${version}`,
      "--body",
      body,
      "--assignee",
      "@me",
      "--label",
      "🚀 Git Flow: Release",
    ]);
    logInfo(url);
    number = url.match(/\/pull\/(\d+)/)?.[1] ?? "";
  }
  if (!number) {
    throw new Error("could not read the PR number");
  }
  if (noMerge) {
    logOk(`PR #${number} is open; merge it with npm run gf:release:backmerge`);
    boxDone("gf:release:backmerge");
    process.exit(0);
  }

  gh(["pr", "checks", number, "--watch", "--interval", "20"], true);
  gh(["pr", "merge", number, "--merge"], true);
  run("git fetch origin develop", { inherit: false });
  logOk(`merged PR #${number}: main is back in develop`);
  boxDone("gf:release:backmerge");
} catch (error) {
  logError(`gf:release:backmerge failed: ${error instanceof Error ? error.message : error}`);
  process.exitCode = 1;
}
