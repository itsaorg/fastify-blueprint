#!/usr/bin/env node

/** ==============================================================
 * 📤 Publish local
 * ---------------------------------------------------------------
 * Interactively reserves the package name on the public npm
 * registry with a placeholder version, `0.0.0` unless
 * `--version <v>` names another. The placeholder is used whatever
 * `package.json` says: the file is set to it only for the publish
 * and restored afterwards, so the real version stays free for the
 * release workflow (with provenance). Idempotent: skips when the
 * name already exists. Requires a TTY and npm auth. Confirms
 * before publishing — never runs unattended.
 *
 * HOW TO RUN:
 *   npm run npm:publish:local
 *   npm run npm:publish:local -- --version 0.0.0-stage
 *   node .devenv/tools/npm/publish/local.mjs
 *
 * ---------------------------------------------------------------
 * Copyright 2025-2026 © Astitv Singh <https://github.com/astitvsingh>.
 * Author: Astitv Singh <https://github.com/astitvsingh>
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * npm script `npm:publish:local` — interactive, idempotent name reservation.
 *
 * @module npm-publish-local
 *
 * @example
 * // Reserve the scoped name once (interactive confirm):
 * //   npm run npm:publish:local
 */

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import {
  askYesNo,
  boxBanner,
  boxDone,
  forwardedArgs,
  isInteractive,
  logError,
  logGo,
  logInfo,
  logOk,
  logSkip,
  packageNameExistsOnRegistry,
  readPackageIdentity,
  readPublishedVersion,
  repoRoot,
  requireNpmWhoami,
  run,
  waitForPackageNameOnRegistry,
} from "../../../lib/tool-lib.mjs";

/** @type {string} Default placeholder version that reserves the name. */
export const RESERVATION_VERSION = "0.0.0";

/**
 * Reads `--version <v>` (or `--version=<v>`) from the arguments.
 *
 * @param {string[]} args - Forwarded CLI arguments.
 * @returns {string} The placeholder version to publish.
 */
export function reservationVersion(args) {
  const index = args.indexOf("--version");
  const inline = args.find((arg) => arg.startsWith("--version="));
  const value = inline ? inline.slice("--version=".length) : index >= 0 ? args[index + 1] : "";
  if (!value) {
    return RESERVATION_VERSION;
  }
  if (!/^0\.0\.0(-[0-9A-Za-z.-]+)?$/.test(value)) {
    throw new Error(`--version must be 0.0.0 or a 0.0.0-<tag> prerelease, not "${value}".`);
  }
  return value;
}

/**
 * Publishes the package with `version` written into package.json for
 * the duration of the publish, then restores the original file.
 *
 * @param {string} version - Placeholder version.
 * @returns {void}
 */
function publishAsPlaceholder(version) {
  const file = path.join(repoRoot, "package.json");
  const original = readFileSync(file, "utf8");
  const restore = () => writeFileSync(file, original);
  const onSignal = () => {
    restore();
    process.exit(130);
  };
  process.once("SIGINT", onSignal);
  try {
    const pkg = JSON.parse(original);
    pkg.version = version;
    writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`);
    logGo(`Publishing ${pkg.name}@${version} as latest (placeholder)…`);
    run("npm publish --access public");
  } finally {
    restore();
    process.removeListener("SIGINT", onSignal);
    logInfo("package.json restored.");
  }
}

/**
 * Reserves the scoped name with a placeholder version.
 *
 * @returns {Promise<void>}
 */
async function main() {
  const { name, version } = readPackageIdentity();
  const placeholder = reservationVersion(forwardedArgs());
  boxBanner(`▶️  npm:publish:local — ${name}@${placeholder}`);

  logInfo(`Package name: ${name}`);
  logInfo(`package.json version: ${version} (left for the release workflow)`);
  logInfo(`Placeholder version: ${placeholder}`);

  const user = requireNpmWhoami();
  logOk(`npm whoami: ${user}`);

  if (packageNameExistsOnRegistry(name)) {
    const published = readPublishedVersion(name);
    logSkip(
      `${name} is already on npm` +
        (published ? ` (latest: ${published})` : "") +
        ". Name reservation is done; no publish.",
    );
    process.exitCode = 0;
    return;
  }

  logInfo(`${name} is not on the registry yet.`);

  if (!isInteractive()) {
    logError(
      "Refusing to publish without a TTY. Run `npm run npm:publish:local` interactively, or skip if reserved.",
    );
    process.exitCode = 1;
    return;
  }

  const confirmed = await askYesNo(
    `Publish ${name}@${placeholder} with --access public (no provenance) to reserve the name?`,
    false,
  );
  if (!confirmed) {
    logSkip("Publish cancelled by user.");
    process.exitCode = 0;
    return;
  }

  logGo("Building package…");
  run("npm run tsc:build");

  publishAsPlaceholder(placeholder);

  const after = await waitForPackageNameOnRegistry(name, {
    timeoutMs: 300_000,
    intervalMs: 10_000,
  });
  if (!after) {
    logError(
      `Publish finished but npm still does not show "${name}" after 300s. Check https://www.npmjs.com/package/${name} manually.`,
    );
    process.exitCode = 1;
    return;
  }

  logOk(`Reserved ${name} on npm (registry version ${after}).`);
  logInfo("Next: npm run npm:trust, then tag the real release.");
  boxDone("npm:publish:local");
  process.exitCode = 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  main().catch((error) => {
    logError(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
