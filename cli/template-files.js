// Generated from @itsaorg/ts-blueprint@1.1.0 src/cli by npm run cli:export. Do not edit here.
/** ==============================================================
 * 📂 Template files
 * ---------------------------------------------------------------
 * Lists the files of a template folder that belong in a new
 * project. It leaves out git data, install and build output, the
 * generated docs site, the template's own history and changesets,
 * and the init CLI itself. In a git checkout it lists only the
 * files git tracks or would track, so ignored build output (`out/`,
 * `.next/`, `*.tsbuildinfo` and the like) is never copied.
 *
 * HOW TO RUN:
 *   import { listTemplateFiles } from "./template-files.js";
 *   listTemplateFiles("/tmp/ts-blueprint");
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
/** Top-level folders that never go into a new project. */
const SKIPPED_ROOTS = new Set([
    ".git",
    "node_modules",
    "dist",
    "coverage",
    "docs",
    ".blueprint",
    "cli",
]);
/** Exact paths (relative, `/`-separated) that never go into a new project. */
const SKIPPED_FILES = new Set(["CHANGELOG.md"]);
/** Path prefixes of the init CLI, which stays in the template package only. */
const SKIPPED_PREFIXES = ["src/cli/", "tests/unit/cli/"];
/**
 * Whether a relative path belongs in a new project.
 *
 * @param relative - Path relative to the template root, `/`-separated.
 * @returns `true` when the file is copied.
 *
 * @example
 * ```ts
 * isTemplateFile("src/index.ts"); // true
 * isTemplateFile("src/cli/main.ts"); // false
 * isTemplateFile(".changeset/config.json"); // true
 * isTemplateFile(".changeset/brave-cats.md"); // false
 * ```
 */
export function isTemplateFile(relative) {
    const [root] = relative.split("/");
    if (root === undefined || SKIPPED_ROOTS.has(root)) {
        return false;
    }
    if (SKIPPED_FILES.has(relative)) {
        return false;
    }
    if (SKIPPED_PREFIXES.some((prefix) => relative.startsWith(prefix))) {
        return false;
    }
    if (relative.startsWith(".changeset/") &&
        relative.endsWith(".md") &&
        relative !== ".changeset/README.md") {
        return false;
    }
    return true;
}
/**
 * Lists the template files to copy, sorted, relative and `/`-separated.
 *
 * @param sourceDir - The template folder.
 * @returns Relative paths of the files to copy.
 *
 * @example
 * ```ts
 * const files = listTemplateFiles("/tmp/ts-blueprint");
 * // ["\.editorconfig", ".github/CODEOWNERS", …, "tsconfig.json"]
 * ```
 */
export function listTemplateFiles(sourceDir) {
    const fromGit = listGitFiles(sourceDir);
    if (fromGit) {
        return fromGit.filter(isTemplateFile).sort();
    }
    const files = [];
    const walk = (dir) => {
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
            const absolute = path.join(dir, entry.name);
            const relative = path.relative(sourceDir, absolute).split(path.sep).join("/");
            if (entry.isDirectory()) {
                const [root] = relative.split("/");
                if (root !== undefined && !SKIPPED_ROOTS.has(root)) {
                    walk(absolute);
                }
            }
            else if (entry.isFile() && isTemplateFile(relative)) {
                files.push(relative);
            }
        }
    };
    walk(sourceDir);
    return files.sort();
}
/**
 * Lists the files under one overlay folder, such as
 * `.blueprint/mode/server/`, relative to that folder.
 *
 * @param sourceDir - The template folder.
 * @param prefix - The overlay folder, relative and ending in `/`.
 * @returns Relative `/`-separated paths, sorted; empty when the folder is missing.
 *
 * @example
 * ```ts
 * listOverlayFiles("/tmp/nextjs-blueprint", ".blueprint/mode/server/");
 * // ["Dockerfile", "next.config.ts"]
 * ```
 */
export function listOverlayFiles(sourceDir, prefix) {
    const root = path.join(sourceDir, ...prefix.split("/").filter((part) => part !== ""));
    if (!existsSync(root)) {
        return [];
    }
    const files = [];
    const walk = (dir) => {
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
            const absolute = path.join(dir, entry.name);
            if (entry.isDirectory()) {
                walk(absolute);
            }
            else if (entry.isFile()) {
                files.push(path.relative(root, absolute).split(path.sep).join("/"));
            }
        }
    };
    walk(root);
    return files.sort();
}
/**
 * Lists the files git tracks or would track in a checkout: tracked
 * files plus untracked ones that are not ignored, still on disk.
 *
 * @param sourceDir - The template folder.
 * @returns Relative `/`-separated paths, or `null` when the folder is not a git checkout.
 */
function listGitFiles(sourceDir) {
    if (!existsSync(path.join(sourceDir, ".git"))) {
        return null;
    }
    try {
        const out = execFileSync("git", ["-C", sourceDir, "ls-files", "-z", "--cached", "--others", "--exclude-standard"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
        const unique = new Set(out.split("\0").filter((entry) => entry !== ""));
        return [...unique].filter((relative) => existsSync(path.join(sourceDir, ...relative.split("/"))));
    }
    catch {
        return null;
    }
}
