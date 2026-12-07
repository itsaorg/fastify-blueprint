#!/usr/bin/env node

/** ==============================================================
 * 🔄 Dev server (tsx watch)
 * ---------------------------------------------------------------
 * Runs src/server.ts with tsx in watch mode, so the service
 * restarts on every save. Reads PORT, MONGO_URL and REDIS_URL
 * from the environment. Stop with Ctrl+C.
 *
 * HOW TO RUN:
 *   npm run dev
 *   npm run dev -- --clear-screen=false
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * Author: Astitv Singh <https://github.com/astitvsingh>
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * npm script `dev` — the service under tsx watch.
 *
 * @module tsx-watch
 */

import { forwardedArgs, runTool } from "../../lib/tool-lib.mjs";

process.exitCode = runTool({
  label: "dev",
  bin: "tsx",
  args: ["watch"].concat(forwardedArgs(), ["src/server.ts"]),
});
