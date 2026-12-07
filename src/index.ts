/** ==============================================================
 * 📦 Service entry
 * ---------------------------------------------------------------
 * Re-exports buildServer for tests and TypeDoc. The process
 * entry is dist/server.js (npm start, the Docker image).
 *
 * HOW TO RUN:
 *   import { buildServer } from "./index.js";
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * Author: Astitv Singh <https://github.com/astitvsingh>
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * The UpDawg Fastify service template.
 *
 * @packageDocumentation
 */
export { buildServer } from "./server.js";
