#!/usr/bin/env node

/** ==============================================================
 * ➕ Add npm dependencies
 * ---------------------------------------------------------------
 * Adds packages to package.json and package-lock.json with
 * `npm install`, so nobody types the raw command. Pass the
 * packages after `--`; add `--save-dev` for dev dependencies.
 *
 * HOW TO RUN:
 *   npm run npm:deps:add -- fastify @fastify/websocket
 *   npm run npm:deps:add -- --save-dev tsx
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * Author: Astitv Singh <https://github.com/astitvsingh>
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * npm script `npm:deps:add` — `npm install <packages>`.
 *
 * @module npm-deps-add
 */

import { boxBanner, boxDone, forwardedArgs, logError, run } from "../../../lib/tool-lib.mjs";

const args = forwardedArgs();
if (!args.some((arg) => !arg.startsWith("-"))) {
  logError("name at least one package: npm run npm:deps:add -- <package...>");
  process.exit(1);
}
boxBanner(`▶️  npm:deps:add — ${args.join(" ")}`);
try {
  run(`npm install ${args.map((arg) => JSON.stringify(arg)).join(" ")}`);
  boxDone("npm:deps:add");
} catch {
  logError("npm:deps:add failed");
  process.exit(1);
}
