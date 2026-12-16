// Generated from @itsaorg/ts-blueprint@1.1.0 src/cli by npm run cli:export. Do not edit here.
/** ==============================================================
 * 🧬 Template source reader
 * ---------------------------------------------------------------
 * Reads the template's name, version and clone URL from the
 * package's own `package.json`, so the same CLI code works in
 * every `@itsaorg` template without edits. Also clones the
 * template at a git ref into a temporary folder.
 *
 * HOW TO RUN:
 *   import { readTemplateSource, cloneTemplate } from "./template-source.js";
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readBlueprintOptions } from "./options.js";
/**
 * Turns a `package.json` repository URL into an HTTPS clone URL.
 *
 * @param url - For example `git+https://github.com/itsaorg/ts-blueprint.git`.
 * @returns For example `https://github.com/itsaorg/ts-blueprint.git`.
 *
 * @example
 * ```ts
 * toCloneUrl("git+https://github.com/itsaorg/ts-blueprint.git");
 * // "https://github.com/itsaorg/ts-blueprint.git"
 * ```
 */
export function toCloneUrl(url) {
    const https = url.replace(/^git\+/, "").replace(/^git:\/\//, "https://");
    return https.endsWith(".git") ? https : `${https}.git`;
}
/**
 * Reads the template identity from a `package.json` text.
 *
 * @param text - The template's `package.json`.
 * @returns Name, version and clone URL.
 * @throws {Error} When a field is missing.
 *
 * @example
 * ```ts
 * readTemplateSource(readFileSync("package.json", "utf8")).version; // "1.1.0"
 * ```
 */
export function readTemplateSource(text) {
    const json = JSON.parse(text);
    const repository = typeof json.repository === "string" ? json.repository : json.repository?.url;
    if (typeof json.name !== "string" ||
        typeof json.version !== "string" ||
        typeof repository !== "string") {
        throw new Error("The template package.json needs name, version and repository.url.");
    }
    return {
        name: json.name,
        version: json.version,
        cloneUrl: toCloneUrl(repository),
        options: readBlueprintOptions(text),
    };
}
/**
 * Reads this package's own template identity from the nearest
 * `package.json` above the CLI file. That works both from `dist/cli/`
 * (ts-blueprint) and from a vendored `cli/` folder (other templates).
 *
 * @returns Name, version and clone URL of the installed template package.
 * @throws {Error} When no `package.json` is found.
 */
export function readOwnTemplateSource() {
    let dir = path.dirname(fileURLToPath(import.meta.url));
    for (;;) {
        const candidate = path.join(dir, "package.json");
        if (existsSync(candidate)) {
            return readTemplateSource(readFileSync(candidate, "utf8"));
        }
        const parent = path.dirname(dir);
        if (parent === dir) {
            throw new Error("Could not find the template's package.json.");
        }
        dir = parent;
    }
}
/**
 * Clones the template at a ref (tag or branch) into a new temp folder.
 *
 * @param source - The template to clone.
 * @param ref - Git ref, for example `v1.1.0`.
 * @returns The temp folder that holds the clone.
 * @throws {Error} When git is missing or the clone fails.
 */
export function cloneTemplate(source, ref) {
    const dir = mkdtempSync(path.join(tmpdir(), "itsaorg-template-"));
    const result = spawnSync("git", [
        "-c",
        "core.autocrlf=false",
        "clone",
        "--quiet",
        "--depth",
        "1",
        "--branch",
        ref,
        source.cloneUrl,
        dir,
    ], { encoding: "utf8" });
    if (result.error) {
        throw new Error("git was not found. Install Git from https://git-scm.com and try again.");
    }
    if (result.status !== 0) {
        throw new Error(`Could not clone ${source.cloneUrl} at ${ref}: ${result.stderr.trim()}`);
    }
    return dir;
}
