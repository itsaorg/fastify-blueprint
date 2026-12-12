#!/usr/bin/env node

/** ==============================================================
 * 🛡️ Guard Bash commands (Claude Code PreToolUse hook)
 * ---------------------------------------------------------------
 * Refuses a Bash command that breaks the workspace rules, even when
 * it hides inside a compound line (`cd x && npx y`, `a; b`, `a | b`):
 *   - raw tool commands the script-first rule forbids (npx, npm ci,
 *     git tag, git checkout -b, git switch -c, git flow, docker,
 *     tronbox, hardhat, gh, pnpm, yarn, bun, npm publish);
 *   - AI attribution or chat-thread links in a commit message or a
 *     body file passed on the command line.
 * Exit code 2 blocks the call and shows the reason to Claude.
 *
 * HOW TO RUN:
 *   Registered in .claude/settings.json under hooks.PreToolUse.
 *   echo '{"tool_input":{"command":"npx tsc"}}' | node .claude/hooks/guard-bash.mjs
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { readFileSync } from "node:fs";

/** Raw commands, matched at the start of one shell segment. */
const FORBIDDEN = [
  [/^npx\b/, "npx"],
  [/^npm\s+ci\b/, "npm ci"],
  [/^npm\s+publish\b/, "npm publish"],
  [/^git\s+tag\b/, "git tag"],
  [/^git\s+checkout\s+(-b|-B)\b/, "git checkout -b"],
  [/^git\s+switch\s+(-c|-C|--create)\b/, "git switch -c"],
  [/^git\s+flow\b/, "git flow"],
  [/^git\s+push\b.*\s(--force\b|-f\b|--force-with-lease\b)/, "git push --force"],
  [/^git\s+merge\b.*--squash\b/, "git merge --squash"],
  [/^docker(-compose)?\b/, "docker"],
  [/^tronbox\b/, "tronbox"],
  [/^hardhat\b/, "hardhat"],
  [/^gh\b/, "gh"],
  [/^(pnpm|yarn|bun)\b/, "pnpm/yarn/bun"],
];

/** Text that must never reach GitHub. */
const ATTRIBUTION = [
  /co-authored-by:\s*claude/i,
  /generated (with|by) .*claude/i,
  /🤖 generated/i,
  /claude\.ai\/code/i,
  /requested by \*\*/i,
  /noreply@anthropic\.com/i,
];

/**
 * Splits a shell line into segments on `&&`, `||`, `;`, `|` and newlines,
 * then drops leading `VAR=value` assignments and wrappers.
 *
 * @param {string} line - Full command.
 * @returns {string[]} Normalised segments.
 */
function segments(line) {
  return line
    .split(/&&|\|\||;|\||\r?\n/)
    .map((part) =>
      part
        .trim()
        .replace(/^\(+\s*/, "")
        .replace(/^(?:[A-Za-z_][A-Za-z0-9_]*=(?:"[^"]*"|'[^']*'|\S*)\s+)+/, "")
        .replace(/^(?:sudo|command|exec|time|env)\s+/, "")
        .replace(/^(?:bash|sh)\s+-c\s+["']?/, ""),
    )
    .filter(Boolean);
}

/**
 * @param {string} reason - Why the call is refused.
 * @returns {never}
 */
function block(reason) {
  process.stderr.write(`${reason}\n`);
  process.exit(2);
}

let payload;
try {
  payload = JSON.parse(readFileSync(0, "utf8") || "{}");
} catch {
  process.exit(0);
}
const command = String(payload?.tool_input?.command ?? "");
if (!command) {
  process.exit(0);
}

for (const segment of segments(command)) {
  for (const [pattern, name] of FORBIDDEN) {
    if (pattern.test(segment)) {
      block(
        `Blocked by the script-first rule: "${name}" is a raw tool command. ` +
          "Use the matching `npm run <script>` or `./.devenv` script. If none exists, " +
          "add one first (manuals/KT.md §2.6) and ship it through an issue and a pull request.",
      );
    }
  }
}

if (/\bgit\s+commit\b/.test(command) || /--body(-file)?\b/.test(command)) {
  let text = command;
  const file = command.match(/(?:-F|--file|--body-file)[=\s]+["']?([^"'\s]+)/);
  if (file) {
    try {
      text += `\n${readFileSync(file[1], "utf8")}`;
    } catch {
      // The file may be relative to a repo the hook cannot see; the command text is still checked.
    }
  }
  if (ATTRIBUTION.some((pattern) => pattern.test(text))) {
    block(
      "Blocked by the writing-voice rule: commit messages, pull requests and issues carry no AI " +
        "attribution, generated-by lines or chat-thread links. Write in the first person as @astitvsingh.",
    );
  }
}

process.exit(0);
