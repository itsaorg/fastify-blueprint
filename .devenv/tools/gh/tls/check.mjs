#!/usr/bin/env node

/** ==============================================================
 * 🔏 gh TLS check
 * ---------------------------------------------------------------
 * Explains whether `gh` can reach GitHub over TLS from this shell.
 * Reports the HTTPS proxy and CA variables, the `gh` version, the
 * Go version `gh` was built with, and whether that build loads
 * roots from `SSL_CERT_FILE`, then probes `gh api user`. It never
 * turns TLS verification off and never steps around the proxy.
 *
 * HOW TO RUN:
 *   npm run gh:tls:check
 *   npm run gh:tls:check -- --no-probe
 *   node .devenv/tools/gh/tls/check.mjs
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * Author: Astitv Singh <https://github.com/astitvsingh>
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * npm script `gh:tls:check`.
 *
 * Agent shells such as Antigravity's terminal sandbox send HTTPS
 * through a local proxy and point `SSL_CERT_FILE` at its CA. Go
 * before 1.27 ignores `SSL_CERT_FILE` on Windows and macOS, so an
 * old `gh` fails with `x509: certificate signed by unknown
 * authority` there. Go 1.27+ loads roots from that file
 * (`GODEBUG=x509sslcertoverrideplatform=1`, the default).
 *
 * @module gh-tls-check
 */

import { Buffer } from "node:buffer";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  boxBanner,
  boxDone,
  forwardedArgs,
  logError,
  logGo,
  logInfo,
  logOk,
  logSkip,
  repoRoot,
} from "../../../lib/tool-lib.mjs";

/** The first Go minor release whose crypto/x509 honors SSL_CERT_FILE on Windows and macOS. */
export const MIN_GO_MINOR = 27;

const BUILDINFO_MAGIC = Buffer.from("\xff Go buildinf:", "latin1");

/**
 * Reads the Go toolchain version from a Go binary's build info.
 *
 * @param {Buffer} bytes - The binary's contents.
 * @returns {string | null} A version such as `go1.27.5`, or null.
 *
 * @example
 * readGoVersion(readFileSync("gh.exe")); // "go1.27.5"
 */
export function readGoVersion(bytes) {
  let at = bytes.indexOf(BUILDINFO_MAGIC);
  while (at !== -1) {
    // The build info header is 16-byte aligned; flag bit 2 means inline strings (Go 1.18+).
    if (at % 16 === 0 && at + 33 <= bytes.length && (bytes[at + 15] & 2) === 2) {
      let length = 0;
      let shift = 0;
      let cursor = at + 32;
      while (cursor < bytes.length) {
        const byte = bytes[cursor++];
        length |= (byte & 0x7f) << shift;
        if ((byte & 0x80) === 0) {
          break;
        }
        shift += 7;
      }
      const version = bytes.subarray(cursor, cursor + length).toString("utf8");
      if (/^go\d+\.\d+/.test(version)) {
        return version;
      }
    }
    at = bytes.indexOf(BUILDINFO_MAGIC, at + 1);
  }
  return null;
}

/**
 * Whether a Go build loads roots from `SSL_CERT_FILE` on this platform.
 *
 * @param {string | null} goVersion - Such as `go1.27.5`.
 * @param {NodeJS.Platform} platform - `process.platform`.
 * @param {string} [godebug] - The `GODEBUG` value.
 * @returns {boolean} True when `SSL_CERT_FILE` is honored.
 */
export function honorsSslCertFile(goVersion, platform, godebug = "") {
  if (platform !== "win32" && platform !== "darwin") {
    return true;
  }
  if (/(^|,)x509sslcertoverrideplatform=0(,|$)/.test(godebug)) {
    return false;
  }
  const match = goVersion?.match(/^go1\.(\d+)/);
  return Boolean(match && Number(match[1]) >= MIN_GO_MINOR);
}

/**
 * Drops any user:password part from a proxy URL before it is logged.
 *
 * @param {string} value - A proxy URL.
 * @returns {string} The URL without credentials.
 */
export function redactProxy(value) {
  try {
    const url = new URL(value);
    url.username = "";
    url.password = "";
    return url.toString();
  } catch {
    return "(set, not a URL)";
  }
}

/**
 * Runs a command and returns trimmed stdout, or the error text.
 *
 * @param {string} file - Executable.
 * @param {string[]} argv - Arguments.
 * @returns {{ ok: boolean, out: string }} The result.
 */
function capture(file, argv) {
  try {
    const out = execFileSync(file, argv, {
      cwd: repoRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    return { ok: true, out: out.trim() };
  } catch (error) {
    const stderr =
      error && typeof error === "object" && "stderr" in error ? String(error.stderr) : "";
    return { ok: false, out: (stderr || String(error)).trim() };
  }
}

/**
 * Finds the `gh` executable on PATH.
 *
 * @returns {string | null} Absolute path, or null.
 */
function findGh() {
  const result =
    process.platform === "win32"
      ? capture("where.exe", ["gh"])
      : capture("sh", ["-c", "command -v gh"]);
  const first = result.ok ? result.out.split(/\r?\n/)[0]?.trim() : "";
  return first || null;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const probe = !forwardedArgs().includes("--no-probe");
  boxBanner("🔏 gh TLS check");
  let failed = false;
  let stale = false;

  const proxy =
    process.env.HTTPS_PROXY ??
    process.env.https_proxy ??
    process.env.ALL_PROXY ??
    process.env.all_proxy;
  const certFile = process.env.SSL_CERT_FILE;
  logInfo(`Platform: ${process.platform}`);
  logInfo(`HTTPS proxy: ${proxy ? redactProxy(proxy) : "(none)"}`);
  if (certFile) {
    logInfo(`SSL_CERT_FILE: ${certFile}${existsSync(certFile) ? "" : " (missing on disk)"}`);
  } else {
    logInfo("SSL_CERT_FILE: (none)");
  }
  logInfo(`NODE_EXTRA_CA_CERTS: ${process.env.NODE_EXTRA_CA_CERTS ?? "(none)"}`);
  if (process.env.GODEBUG) {
    logInfo(`GODEBUG: ${process.env.GODEBUG}`);
  }

  const ghPath = findGh();
  if (!ghPath) {
    logError("gh is not on PATH: install it, then run npm run gh:setup");
    process.exit(1);
  }
  logGo("gh --version");
  const version = capture(ghPath, ["--version"]);
  logInfo(`gh: ${version.out.split(/\r?\n/)[0]} (${ghPath})`);

  /** @type {string | null} */
  let goVersion;
  try {
    goVersion = readGoVersion(readFileSync(ghPath));
  } catch {
    goVersion = null;
  }
  logInfo(`Built with: ${goVersion ?? "(unknown Go version)"}`);

  const honors = honorsSslCertFile(goVersion, process.platform, process.env.GODEBUG);
  if (!certFile) {
    logOk("No SSL_CERT_FILE: gh uses the system certificate store.");
  } else if (honors) {
    logOk("This gh build loads roots from SSL_CERT_FILE.");
  } else if (!goVersion) {
    logSkip("I cannot read the Go version from this gh (a shim?): the probe decides.");
  } else {
    logError(
      `This gh build ignores SSL_CERT_FILE on ${process.platform}: it needs Go 1.${MIN_GO_MINOR}+. ` +
        "Run npm run gh:cli:upgrade from a native terminal.",
    );
    stale = true;
  }

  const remote = capture("git", ["remote", "get-url", "origin"]);
  if (remote.ok) {
    const ssh = /^(git@|ssh:\/\/)/.test(remote.out);
    logInfo(`git origin: ${ssh ? "SSH (no TLS proxy involved)" : "HTTPS"}`);
  }

  if (probe) {
    logGo("gh api user --jq .login");
    const user = capture(ghPath, ["api", "user", "--jq", ".login"]);
    if (user.ok) {
      logOk(`GitHub API reachable as ${user.out}`);
      stale = false;
    } else if (/x509|certificate/i.test(user.out)) {
      logError(`TLS failed: ${user.out.split(/\r?\n/)[0]}`);
      failed = true;
    } else {
      logError(`gh api user failed: ${user.out.split(/\r?\n/)[0]}`);
      logInfo(
        "If this is a 401, run npm run gh:setup. If it is a 403 from the proxy, allow api.github.com in the shell's network rules.",
      );
      failed = true;
    }
  } else {
    logSkip("Probe skipped (--no-probe).");
  }

  if (failed || stale) {
    process.exit(1);
  }
  boxDone("gh TLS check");
}
