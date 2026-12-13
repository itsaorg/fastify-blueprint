#!/usr/bin/env node

/** ==============================================================
 * 🔎 npm deps outdated
 * ---------------------------------------------------------------
 * Lists the dependencies that are behind: the installed version,
 * the newest inside the package.json range (wanted), and the
 * newest published (latest). Read-only. With `--strict` it exits
 * non-zero when anything is behind that Dependabot would open a
 * pull request for, so a release never puts stale dependencies on
 * `main` (the branch a GitHub template copies into a new repo). A
 * major bump that `.github/dependabot.yml` ignores does not count.
 *
 * HOW TO RUN:
 *   npm run npm:deps:outdated
 *   npm run npm:deps:outdated -- --strict
 *   node .devenv/tools/npm/deps/outdated.mjs --strict
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * Author: Astitv Singh <https://github.com/astitvsingh>
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * npm script `npm:deps:outdated` — `npm outdated --json`, as a table.
 *
 * @module npm-deps-outdated
 */

import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  boxBanner,
  boxDone,
  forwardedArgs,
  logError,
  logInfo,
  logOk,
  repoRoot,
} from "../../../lib/tool-lib.mjs";

const strict = forwardedArgs().includes("--strict");

/**
 * Reads `npm outdated --json`. npm exits 1 when something is behind,
 * so the JSON is taken from stdout either way.
 *
 * @returns {Record<string, { current?: string, wanted: string, latest: string }>}
 */
function readOutdated() {
  let text;
  try {
    text = execSync("npm outdated --json", {
      cwd: repoRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    text = String(error.stdout ?? "");
  }
  return text.trim() === "" ? {} : JSON.parse(text);
}

/**
 * Names whose major bumps `.github/dependabot.yml` ignores. Dependabot opens
 * no pull request for those, so a major-only lag on them is not debt.
 *
 * @returns {Set<string>}
 */
function readIgnoredMajors() {
  const file = path.join(repoRoot, ".github", "dependabot.yml");
  if (!existsSync(file)) {
    return new Set();
  }
  const names = new Set();
  let pending = null;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const name = line.match(/^\s*-\s*dependency-name:\s*["']?([^"'\s#]+)["']?/);
    if (name) {
      pending = name[1];
      continue;
    }
    if (pending && /^\s*update-types:.*version-update:semver-major/.test(line)) {
      names.add(pending);
      pending = null;
    }
  }
  return names;
}

boxBanner("🔎 npm:deps:outdated");
let rows;
try {
  rows = Object.entries(readOutdated());
} catch {
  logError("npm outdated did not return JSON");
  process.exit(1);
}

if (rows.length === 0) {
  logOk("every dependency is on its latest version");
  boxDone("npm:deps:outdated");
  process.exit(0);
}

for (const [name, info] of rows.sort(([a], [b]) => a.localeCompare(b))) {
  const major = info.wanted === info.latest ? "" : "  (major: npm:deps:add -- " + name + "@latest)";
  logInfo(
    `${name}: ${info.current ?? "missing"} → wanted ${info.wanted}, latest ${info.latest}${major}`,
  );
}
logInfo(`${rows.length} behind. npm run npm:deps:update moves them inside their majors.`);
if (strict) {
  const ignored = readIgnoredMajors();
  const debt = rows.filter(([name, info]) => info.current !== info.wanted || !ignored.has(name));
  if (debt.length > 0) {
    logError(
      `--strict: Dependabot would open pull requests for ${debt.map(([name]) => name).join(", ")}`,
    );
    process.exit(1);
  }
  logOk("--strict: only majors that .github/dependabot.yml ignores are behind");
}
boxDone("npm:deps:outdated");
