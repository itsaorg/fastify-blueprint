#!/usr/bin/env node

/** ==============================================================
 * ⬆️ npm deps update
 * ---------------------------------------------------------------
 * Moves every dependency to the newest version inside its current
 * major and writes the new ranges into package.json and the
 * lockfile (`npm update --save`). Pass names after `--` to update
 * only those. A new major goes through
 * `npm run npm:deps:add -- <name>@latest` instead, on purpose.
 * Run `npm run check` afterwards.
 *
 * HOW TO RUN:
 *   npm run npm:deps:update
 *   npm run npm:deps:update -- prettier eslint
 *   node .devenv/tools/npm/deps/update.mjs
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * Author: Astitv Singh <https://github.com/astitvsingh>
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * npm script `npm:deps:update` — `npm update --save [names]`.
 *
 * @module npm-deps-update
 */

import { boxBanner, boxDone, forwardedArgs, logError, run } from "../../../lib/tool-lib.mjs";

const names = forwardedArgs().filter((arg) => !arg.startsWith("-"));

boxBanner("⬆️  npm:deps:update");
try {
  run(`npm update --save ${names.map((name) => JSON.stringify(name)).join(" ")}`.trim());
  boxDone("npm:deps:update");
  process.exitCode = 0;
} catch {
  logError("npm:deps:update failed");
  process.exitCode = 1;
}
