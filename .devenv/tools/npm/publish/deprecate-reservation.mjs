#!/usr/bin/env node

/** ==============================================================
 * ⚠️ Deprecate reservation
 * ---------------------------------------------------------------
 * Marks the name-reservation publishes as deprecated once a real
 * release (>=0.1.0) is `latest` on npm. Takes the versions after
 * `--`; with none it deprecates `0.0.0` and `0.0.0-stage`. A
 * version that is not on npm, or is already deprecated, is
 * skipped. Refuses a version that is still `latest`, so the only
 * real install is never deprecated by mistake. Confirms once for
 * the whole list unless you pass `-y`.
 *
 * HOW TO RUN:
 *   npm run npm:deprecate:reservation
 *   npm run npm:deprecate:reservation -- 0.0.0 0.0.0-stage
 *   npm run npm:deprecate:reservation -- 0.0.0 -y
 *   node .devenv/tools/npm/publish/deprecate-reservation.mjs
 *
 * ---------------------------------------------------------------
 * Copyright 2025-2026 © Astitv Singh <https://github.com/astitvsingh>.
 * Author: Astitv Singh <https://github.com/astitvsingh>
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * npm script `npm:deprecate:reservation` — deprecate the name-reservation versions.
 *
 * @module npm-deprecate-reservation
 *
 * @example
 * // After a real release is on npm:
 * //   npm run npm:deprecate:reservation
 */

import path from "node:path";

import {
  askYesNo,
  boxBanner,
  boxDone,
  forwardedArgs,
  hasYesFlag,
  isInteractive,
  logError,
  logGo,
  logInfo,
  logOk,
  logSkip,
  packageSpecExistsOnRegistry,
  readPackageIdentity,
  readPublishedVersion,
  requireNpmWhoami,
  run,
} from "../../../lib/tool-lib.mjs";

/** @type {string[]} Versions deprecated when none are named. */
export const DEFAULT_RESERVATION_VERSIONS = ["0.0.0", "0.0.0-stage"];

/**
 * Builds the message installers see for a deprecated reservation.
 *
 * @param {string} latest - The release installers should use instead.
 * @returns {string} Deprecation reason.
 */
export function deprecateReason(latest) {
  return `Name-reservation placeholder only. Install a released version (latest: ${latest}).`;
}

/**
 * Reads the versions to deprecate from the arguments.
 *
 * @param {string[]} args - Forwarded CLI arguments.
 * @returns {string[]} Unique versions, the defaults when none are given.
 */
export function reservationVersions(args) {
  const named = args.filter((arg) => !arg.startsWith("-"));
  for (const version of named) {
    if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(version)) {
      throw new Error(`"${version}" is not a semver version.`);
    }
  }
  return [...new Set(named.length > 0 ? named : DEFAULT_RESERVATION_VERSIONS)];
}

/**
 * Reads whether `spec` already carries a deprecation message.
 *
 * @param {string} spec - `name@version`.
 * @returns {boolean} True when npm reports a deprecation.
 */
function isDeprecated(spec) {
  try {
    return run(`npm view "${spec}" deprecated`, { inherit: false }) !== "";
  } catch {
    return false;
  }
}

/**
 * Deprecates each reservation version that is on npm and not `latest`.
 *
 * @returns {Promise<void>}
 */
async function main() {
  const { name } = readPackageIdentity();
  const versions = reservationVersions(forwardedArgs());
  boxBanner(`▶️  npm:deprecate:reservation — ${name}`);
  logInfo(`Versions: ${versions.join(", ")}`);

  const user = requireNpmWhoami();
  logOk(`npm whoami: ${user}`);

  const latest = readPublishedVersion(name);
  if (!latest) {
    logError(`Could not read the latest version of ${name}. Is it on npm?`);
    process.exitCode = 1;
    return;
  }
  logInfo(`Registry latest: ${latest}`);

  if (versions.includes(latest)) {
    logError(
      `Latest on npm is still ${latest}. Publish a real release (>=0.1.0) first, then re-run.`,
    );
    process.exitCode = 1;
    return;
  }

  const targets = [];
  for (const version of versions) {
    const spec = `${name}@${version}`;
    if (!packageSpecExistsOnRegistry(spec)) {
      logSkip(`${spec} is not on npm.`);
    } else if (isDeprecated(spec)) {
      logSkip(`${spec} is already deprecated.`);
    } else {
      targets.push(spec);
    }
  }
  if (targets.length === 0) {
    logOk("Nothing to deprecate.");
    boxDone("npm:deprecate:reservation");
    process.exitCode = 0;
    return;
  }

  const reason = deprecateReason(latest);
  if (!hasYesFlag()) {
    if (!isInteractive()) {
      logError("Refusing without a TTY. Re-run interactively or pass -y.");
      process.exitCode = 1;
      return;
    }
    const confirmed = await askYesNo(
      `Deprecate ${targets.join(", ")} with reason: "${reason}"?`,
      false,
    );
    if (!confirmed) {
      logSkip("Deprecate cancelled by user.");
      process.exitCode = 0;
      return;
    }
  }

  for (const spec of targets) {
    logGo(`Deprecating ${spec}…`);
    run(`npm deprecate "${spec}" "${reason}"`);
    logOk(`Deprecated ${spec}.`);
  }
  boxDone("npm:deprecate:reservation");
  process.exitCode = 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  main().catch((error) => {
    logError(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
