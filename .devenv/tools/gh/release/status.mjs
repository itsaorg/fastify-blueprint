#!/usr/bin/env node

/** ==============================================================
 * 📢 Release status
 * ---------------------------------------------------------------
 * Reports what a version tag produced on GitHub: the release.yml
 * run for the tag, the GitHub Release, and the image tag in the
 * GHCR container package (ghcr.io/<owner>/<repo>). With --watch
 * it waits for the run to finish first (default 20 minutes).
 * Exits non-zero when the run failed, or when the release or the
 * image tag is missing after a successful run. A repo without a
 * `Dockerfile` pushes no image, so the GHCR check is skipped. It
 * needs the `read:packages` scope; without it the check is
 * skipped with a hint.
 *
 * HOW TO RUN:
 *   npm run gh:release:status
 *   npm run gh:release:status -- v0.1.0 --watch
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * Author: Astitv Singh <https://github.com/astitvsingh>
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * npm script `gh:release:status`.
 *
 * @module gh-release-status
 */

import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import {
  boxBanner,
  boxDone,
  forwardedArgs,
  logError,
  logInfo,
  logOk,
  logSkip,
  readPackageIdentity,
  repoRoot,
  sleep,
} from "../../../lib/tool-lib.mjs";

const args = forwardedArgs();
const watch = args.includes("--watch");
const tag = args.find((arg) => /^v\d/.test(arg)) ?? `v${readPackageIdentity().version}`;

/** Runs gh and returns trimmed stdout, or null on failure. */
const gh = (argv) => {
  try {
    return execFileSync("gh", argv, {
      cwd: repoRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  } catch {
    return null;
  }
};

const slug = gh(["repo", "view", "--json", "nameWithOwner", "--jq", ".nameWithOwner"]);
if (!slug) {
  logError("gh cannot see this repository: run npm run gh:setup");
  process.exit(1);
}
const [owner, repo] = slug.split("/");
boxBanner(`▶️  gh:release:status — ${slug} ${tag}`);

/** Reads the newest release.yml run for the tag. */
const readRun = () => {
  const raw = gh([
    "run",
    "list",
    "--workflow",
    "release.yml",
    "--branch",
    tag,
    "--limit",
    "1",
    "--json",
    "status,conclusion,url,databaseId",
  ]);
  const runs = raw ? JSON.parse(raw) : [];
  return runs[0] ?? null;
};

let run = readRun();
const deadline = Date.now() + 20 * 60_000;
while (watch && (!run || run.status !== "completed") && Date.now() < deadline) {
  logInfo(run ? `release.yml is ${run.status}…` : "waiting for the release.yml run to appear…");
  await sleep(20_000);
  run = readRun();
}

let failed = false;
if (!run) {
  logError(`no release.yml run found for ${tag}`);
  failed = true;
} else if (run.status !== "completed") {
  logInfo(`release.yml is ${run.status}: ${run.url}`);
} else if (run.conclusion === "success") {
  logOk(`release.yml succeeded: ${run.url}`);
} else {
  logError(`release.yml ${run.conclusion}: ${run.url}`);
  failed = true;
}

const release = gh([
  "release",
  "view",
  tag,
  "--json",
  "url,publishedAt",
  "--jq",
  '.url + " (" + .publishedAt + ")"',
]);
if (release) {
  logOk(`GitHub Release: ${release}`);
} else if (run?.conclusion === "success") {
  logError(`no GitHub Release for ${tag}`);
  failed = true;
} else {
  logSkip(`no GitHub Release for ${tag} yet`);
}

const hasImage = existsSync(path.join(repoRoot, "Dockerfile"));
const versions = !hasImage
  ? undefined
  : gh([
      "api",
      `/orgs/${owner}/packages/container/${repo}/versions`,
      "--jq",
      `[.[] | select(.metadata.container.tags | index("${tag}"))] | length`,
    ]);
if (versions === undefined) {
  logSkip("GHCR check skipped: no Dockerfile, so this repo pushes no image");
} else if (versions === null) {
  logSkip(
    "GHCR check skipped: gh needs the read:packages scope (gh auth refresh -s read:packages)",
  );
} else if (Number(versions) > 0) {
  logOk(`image: ghcr.io/${owner.toLowerCase()}/${repo}:${tag}`);
} else if (run?.conclusion === "success") {
  logError(`ghcr.io/${owner.toLowerCase()}/${repo}:${tag} not found`);
  failed = true;
} else {
  logSkip(`ghcr.io/${owner.toLowerCase()}/${repo}:${tag} not pushed yet`);
}

if (failed) process.exit(1);
boxDone("gh:release:status");
