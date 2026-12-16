// Generated from @itsaorg/ts-blueprint@1.1.0 src/cli by npm run cli:export. Do not edit here.
/** ==============================================================
 * 📦 Package identity rewrite
 * ---------------------------------------------------------------
 * Puts the new project's identity into `package.json` and
 * `package-lock.json`: name, description, version 0.0.0, author
 * and the GitHub links. It drops the template's own `bin` and
 * funding. A template whose package.json has `"blueprint": { "private": true }`
 * (a service template) gives a private project with no publishConfig. Applying it twice gives the same text, which keeps the
 * init CLI idempotent.
 *
 * HOW TO RUN:
 *   import { applyIdentity, applyLockIdentity } from "./package-json.js";
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */
/**
 * Parses JSON text that must hold an object.
 *
 * @param text - JSON text.
 * @param label - File name for the error message.
 * @returns The parsed object.
 */
function parseObject(text, label) {
    const parsed = JSON.parse(text);
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error(`${label} must hold a JSON object.`);
    }
    return parsed;
}
/**
 * Splits `owner/repo`.
 *
 * @param repo - GitHub `owner/repo`.
 * @returns The owner and the repo name.
 */
function splitRepo(repo) {
    const [owner = "", name = ""] = repo.split("/");
    return { owner, name };
}
/**
 * Applies the identity to `package.json` text.
 *
 * When `isNew` is true the version resets to `0.0.0`. On a later run the
 * user's version is kept, so a second run changes nothing.
 *
 * @param text - Current `package.json` text.
 * @param identity - The new project's identity.
 * @param isNew - Whether the text came straight from the template.
 * @returns The rewritten text, two-space indented, with a trailing newline.
 *
 * @example
 * ```ts
 * applyIdentity('{"name":"@itsaorg/ts-blueprint","version":"1.0.4"}', identity, true);
 * // '{\n  "name": "@acme/my-lib",\n  "description": "…",\n  "version": "0.0.0", …'
 * ```
 */
export function applyIdentity(text, identity, isNew) {
    const json = parseObject(text, "package.json");
    const { owner, name } = splitRepo(identity.repo);
    const next = {};
    const marker = json["blueprint"];
    const makePrivate = marker !== null &&
        typeof marker === "object" &&
        !Array.isArray(marker) &&
        marker["private"] === true;
    for (const [key, value] of Object.entries(json)) {
        if (key === "bin" || key === "funding" || key === "blueprint") {
            continue;
        }
        if (makePrivate && key === "publishConfig") {
            continue;
        }
        next[key] = value;
    }
    if (makePrivate) {
        next["private"] = true;
    }
    const files = next["files"];
    if (Array.isArray(files)) {
        next["files"] = files.filter((entry) => entry !== "cli/");
    }
    next["name"] = identity.name;
    next["description"] = identity.description;
    if (isNew) {
        next["version"] = "0.0.0";
        next["keywords"] = [];
    }
    next["author"] = { name: identity.author, url: `https://github.com/${owner}` };
    next["repository"] = { type: "git", url: `git+https://github.com/${owner}/${name}.git` };
    next["bugs"] = `https://github.com/${owner}/${name}/issues`;
    next["homepage"] = `https://github.com/${owner}/${name}#readme`;
    return `${JSON.stringify(next, null, 2)}\n`;
}
/**
 * Applies the package name (and version for a new project) to
 * `package-lock.json` text.
 *
 * @param text - Current lockfile text.
 * @param identity - The new project's identity.
 * @param isNew - Whether the text came straight from the template.
 * @returns The rewritten text with a trailing newline.
 *
 * @example
 * ```ts
 * applyLockIdentity(lockText, identity, true);
 * ```
 */
export function applyLockIdentity(text, identity, isNew) {
    const json = parseObject(text, "package-lock.json");
    json["name"] = identity.name;
    if (isNew) {
        json["version"] = "0.0.0";
    }
    const packages = json["packages"];
    if (packages !== null && typeof packages === "object" && !Array.isArray(packages)) {
        const root = packages[""];
        if (root !== null && typeof root === "object" && !Array.isArray(root)) {
            const rootPackage = root;
            rootPackage["name"] = identity.name;
            if (isNew) {
                rootPackage["version"] = "0.0.0";
            }
            delete rootPackage["bin"];
            delete rootPackage["funding"];
        }
    }
    return `${JSON.stringify(json, null, 2)}\n`;
}
