#!/usr/bin/env node

/** ==============================================================
 * 📦 npm deps add
 * ---------------------------------------------------------------
 * Adds or upgrades npm dependencies and rewrites package.json and
 * package-lock.json in one step. Pass the package specs after
 * `--`; add `--save-dev` for tooling. Fresh installs of an
 * existing lockfile stay on `npm clean-install` (`npm run setup`).
 *
 * HOW TO RUN:
 *   npm run npm:deps:add -- next@^16 react@^19 react-dom@^19
 *   npm run npm:deps:add -- --save-dev @types/react
 *   node .devenv/tools/npm/deps/add.mjs globe.gl
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * Author: Astitv Singh <https://github.com/astitvsingh>
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * npm script `npm:deps:add` — `npm install <specs>` with a lockfile update.
 *
 * @module npm-deps-add
 */

import { boxBanner, boxDone, forwardedArgs, logError, run } from "../../../lib/tool-lib.mjs";

const specs = forwardedArgs();
if (specs.filter((arg) => !arg.startsWith("-")).length === 0) {
  logError("Pass at least one package spec after --, e.g. npm run npm:deps:add -- next@^16");
  process.exit(1);
}

boxBanner("▶️  npm:deps:add");
try {
  run(`npm install ${specs.map((arg) => JSON.stringify(arg)).join(" ")}`);
  boxDone("npm:deps:add");
  process.exitCode = 0;
} catch {
  logError("npm:deps:add failed");
  process.exitCode = 1;
}
