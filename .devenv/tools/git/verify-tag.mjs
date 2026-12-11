#!/usr/bin/env node

/** ==============================================================
 * 🏷️ Verify release tag
 * ---------------------------------------------------------------
 * Fails unless the release tag equals `v` + the version in
 * package.json, so a stray tag can never push a mislabelled
 * image. Reads the tag from the first argument, else from
 * GITHUB_REF_NAME (set by GitHub Actions on a tag push).
 * `release.yml` runs it before anything else.
 *
 * HOW TO RUN:
 *   npm run git:tag:verify -- v0.1.0
 *   GITHUB_REF_NAME=v0.1.0 npm run git:tag:verify
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * Author: Astitv Singh <https://github.com/astitvsingh>
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * npm script `git:tag:verify`.
 *
 * @module git-tag-verify
 */

import {
  boxBanner,
  boxDone,
  forwardedArgs,
  logError,
  logOk,
  readPackageIdentity,
} from "../../lib/tool-lib.mjs";

const { name, version } = readPackageIdentity();
const tag = forwardedArgs()[0] ?? process.env.GITHUB_REF_NAME ?? "";
const expected = `v${version}`;
boxBanner(`▶️  git:tag:verify — ${name}@${version}`);
if (!tag) {
  logError("no tag given: pass it after -- or set GITHUB_REF_NAME");
  process.exit(1);
}
if (tag !== expected) {
  logError(`tag ${tag} does not match package.json (${expected})`);
  process.exit(1);
}
logOk(`${tag} matches package.json`);
boxDone("git:tag:verify");
