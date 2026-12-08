#!/usr/bin/env node

/** ==============================================================
 * 📄 Check a written file (Claude Code PostToolUse hook)
 * ---------------------------------------------------------------
 * After Claude writes or edits a file inside the workspace:
 *   - a source or script file (.ts, .tsx, .mts, .js, .mjs, .cjs,
 *     .sol, .sh) must carry the Apache-2.0 license header;
 *   - a doc, changeset, issue or pull request body (.md, .mdx)
 *     must not carry AI attribution or chat-thread links;
 *   - a TypeScript file should not hold a token or TRX amount in a
 *     JavaScript `number` (a light heuristic, D14).
 * Exit code 2 sends the finding back to Claude to fix. Generated
 * folders (node_modules, dist, docs, out, coverage, artifacts) are
 * skipped.
 *
 * HOW TO RUN:
 *   Registered in .claude/settings.json under hooks.PostToolUse.
 *   echo '{"tool_input":{"file_path":"src/a.ts"}}' | node .claude/hooks/check-written-file.mjs
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const SOURCE = /\.(ts|tsx|mts|cts|js|mjs|cjs|sol|sh)$/i;
const PROSE = /\.(md|mdx)$/i;
const SKIP =
  /[\\/](node_modules|dist|docs|out|\.next|coverage|artifacts|cache|typechain-types|\.git)[\\/]/;
const ATTRIBUTION = [
  /co-authored-by:\s*claude/i,
  /generated (with|by) .*claude/i,
  /🤖 generated/i,
  /claude\.ai\/code/i,
  /requested by \*\*/i,
];
const NUMBER_AMOUNT = /\b(amount|balance|sun|trx|udawg|reserve|supply|fee)\w*\s*:\s*number\b/i;

let payload;
try {
  payload = JSON.parse(readFileSync(0, "utf8") || "{}");
} catch {
  process.exit(0);
}
const filePath = String(payload?.tool_input?.file_path ?? "");
const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
if (!filePath || !existsSync(filePath)) {
  process.exit(0);
}
const relative = path.relative(root, filePath);
if (relative.startsWith("..") || path.isAbsolute(relative) || SKIP.test(`/${relative}`)) {
  process.exit(0);
}

const text = readFileSync(filePath, "utf8");
const findings = [];

if (SOURCE.test(filePath) && !filePath.endsWith(".d.ts")) {
  if (
    !/SPDX-License-Identifier:\s*Apache-2\.0/.test(text) ||
    !/Copyright 20\d\d(-\d{4})?.*Astitv Singh/.test(text)
  ) {
    findings.push(
      "Missing the Apache-2.0 license header. Add:\n" +
        "  Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.\n" +
        "  SPDX-License-Identifier: Apache-2.0",
    );
  }
  if (/\.(ts|tsx|mts|cts)$/i.test(filePath) && NUMBER_AMOUNT.test(text)) {
    findings.push("An amount looks typed as `number`. Token and TRX amounts are `bigint` (D14).");
  }
}

if (PROSE.test(filePath) && ATTRIBUTION.some((pattern) => pattern.test(text))) {
  findings.push(
    "Remove AI attribution, generated-by lines and chat-thread links. Write in the first person.",
  );
}

if (findings.length > 0) {
  process.stderr.write(`${relative}:\n- ${findings.join("\n- ")}\n`);
  process.exit(2);
}
process.exit(0);
