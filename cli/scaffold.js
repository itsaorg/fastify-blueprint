// Generated from @itsaorg/ts-blueprint@1.1.0 src/cli by npm run cli:export. Do not edit here.
/** ==============================================================
 * 🏗️ Scaffold
 * ---------------------------------------------------------------
 * Copies a template folder into a project folder, safely and
 * idempotently:
 *   - a missing file is created;
 *   - a file that already matches is left alone (unchanged);
 *   - a file the user changed is kept, unless `force` is set;
 *   - `package.json` and `package-lock.json` get the identity;
 *   - a dry run reports the same plan and writes nothing.
 *
 * HOW TO RUN:
 *   import { scaffold } from "./scaffold.js";
 *   scaffold({ sourceDir, targetDir, identity, force: false, dryRun: true });
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { applyIdentity, applyLockIdentity } from "./package-json.js";
import { isRemoved, overlayPrefixes } from "./options.js";
import { listOverlayFiles, listTemplateFiles } from "./template-files.js";
/**
 * Writes a file, creating its folder, unless this is a dry run.
 *
 * @param file - Absolute path.
 * @param data - File contents.
 * @param dryRun - Skip the write.
 */
function write(file, data, dryRun) {
    if (dryRun) {
        return;
    }
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, data);
}
/**
 * Handles `package.json` or `package-lock.json`, which carry the identity.
 *
 * @param relative - `package.json` or `package-lock.json`.
 * @param source - Template file path.
 * @param target - Project file path.
 * @param options - Scaffold options.
 * @returns The outcome.
 */
function identityFile(relative, source, target, options) {
    const apply = relative === "package.json" ? applyIdentity : applyLockIdentity;
    if (!existsSync(target)) {
        write(target, apply(readFileSync(source, "utf8"), options.identity, true), options.dryRun);
        return "created";
    }
    const current = readFileSync(target, "utf8");
    const next = apply(current, options.identity, false);
    if (next === current) {
        return "unchanged";
    }
    write(target, next, options.dryRun);
    return "updated";
}
/**
 * Handles one ordinary template file.
 *
 * @param source - Template file path.
 * @param target - Project file path.
 * @param options - Scaffold options.
 * @returns The outcome.
 */
function plainFile(source, target, options) {
    const data = readFileSync(source);
    if (!existsSync(target)) {
        write(target, data, options.dryRun);
        return "created";
    }
    if (readFileSync(target).equals(data)) {
        return "unchanged";
    }
    if (!options.force) {
        return "kept";
    }
    write(target, data, options.dryRun);
    return "overwritten";
}
/**
 * Copies the template into the project folder and reports each file.
 *
 * @param options - Where from, where to, who for, and how careful.
 * @returns One entry per file, in path order, plus `CHANGELOG.md`.
 *
 * @example
 * ```ts
 * const report = scaffold({ sourceDir, targetDir, identity, force: false, dryRun: false });
 * report.filter((entry) => entry.outcome === "kept"); // files the user changed
 * ```
 */
export function scaffold(options) {
    const entries = [];
    const blueprintOptions = options.options ?? [];
    const choices = options.choices ?? {};
    const sources = new Map();
    for (const relative of listTemplateFiles(options.sourceDir)) {
        sources.set(relative, relative);
    }
    for (const prefix of overlayPrefixes(blueprintOptions, choices)) {
        for (const relative of listOverlayFiles(options.sourceDir, prefix)) {
            sources.set(relative, `${prefix}${relative}`);
        }
    }
    const files = [...sources.keys()]
        .filter((relative) => !isRemoved(relative, blueprintOptions, choices))
        .sort();
    for (const relative of files) {
        const from = sources.get(relative) ?? relative;
        const source = path.join(options.sourceDir, ...from.split("/"));
        const target = path.join(options.targetDir, ...relative.split("/"));
        const outcome = relative === "package.json" || relative === "package-lock.json"
            ? identityFile(relative, source, target, options)
            : plainFile(source, target, options);
        entries.push({ path: relative, outcome });
    }
    const changelog = path.join(options.targetDir, "CHANGELOG.md");
    if (existsSync(changelog)) {
        entries.push({ path: "CHANGELOG.md", outcome: "unchanged" });
    }
    else {
        write(changelog, `# ${options.identity.name}\n`, options.dryRun);
        entries.push({ path: "CHANGELOG.md", outcome: "created" });
    }
    return entries;
}
