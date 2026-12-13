#!/usr/bin/env node

/** ==============================================================
 * 🗑️ npm deps remove
 * ---------------------------------------------------------------
 * Removes npm dependencies and rewrites package.json and
 * package-lock.json in one step. Pass the package names after
 * `--`. The sibling of `npm:deps:add`; fresh installs of an
 * existing lockfile stay on `npm clean-install` (`npm run setup`).
 *
 * HOW TO RUN:
 *   npm run npm:deps:remove -- globe.gl
 *   npm run npm:deps:remove -- left-pad is-odd
 *   node .devenv/tools/npm/deps/remove.mjs globe.gl
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * Author: Astitv Singh <https://github.com/astitvsingh>
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * npm script `npm:deps:remove` — `npm uninstall <names>` with a lockfile update.
 *
 * @module npm-deps-remove
 */

import { boxBanner, boxDone, forwardedArgs, logError, run } from "../../../lib/tool-lib.mjs";

const names = forwardedArgs();
if (names.filter((arg) => !arg.startsWith("-")).length === 0) {
  logError("Pass at least one package name after --, e.g. npm run npm:deps:remove -- globe.gl");
  process.exit(1);
}

boxBanner("▶️  npm:deps:remove");
try {
  run(`npm uninstall ${names.map((arg) => JSON.stringify(arg)).join(" ")}`);
  boxDone("npm:deps:remove");
  process.exitCode = 0;
} catch {
  logError("npm:deps:remove failed");
  process.exitCode = 1;
}
