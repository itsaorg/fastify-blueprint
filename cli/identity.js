// Generated from @itsaorg/ts-blueprint@1.0.4 src/cli by npm run cli:export. Do not edit here.
/** ==============================================================
 * 🪪 Identity questions
 * ---------------------------------------------------------------
 * Works out the new project's identity from flags, then asks for
 * anything missing, one friendly question at a time, each with a
 * default the user can accept by pressing Enter. Answers are
 * checked: an invalid npm name or GitHub repo is asked again (or
 * stops the run with `--yes`).
 *
 * HOW TO RUN:
 *   import { resolveIdentity } from "./identity.js";
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */
import path from "node:path";
/** Valid npm package names: lowercase, optional `@scope/`, at most 214 characters. */
const NPM_NAME = /^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/;
/** Valid GitHub `owner/repo`. */
const GITHUB_REPO = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})\/[A-Za-z0-9._-]{1,100}$/;
/**
 * Turns a folder name into a safe npm name.
 *
 * @param dir - The project folder.
 * @returns A lowercase kebab-case name.
 *
 * @example
 * ```ts
 * suggestName("./My Lib"); // "my-lib"
 * ```
 */
export function suggestName(dir) {
    const base = path
        .basename(path.resolve(dir))
        .toLowerCase()
        .replace(/[^a-z0-9._-]+/g, "-")
        .replace(/^[-._]+|[-._]+$/g, "");
    return base || "my-ts-lib";
}
/**
 * Whether a name is a valid npm package name.
 *
 * @param name - Candidate name.
 * @returns `true` when npm accepts it.
 */
export function isValidName(name) {
    return name.length <= 214 && NPM_NAME.test(name);
}
/**
 * Whether a value is a valid GitHub `owner/repo`.
 *
 * @param repo - Candidate repo.
 * @returns `true` when it has the `owner/repo` shape.
 */
export function isValidRepo(repo) {
    return GITHUB_REPO.test(repo);
}
/**
 * Asks until the answer passes a check, or fails at once in `--yes` mode.
 *
 * @param ask - The question function, or `null` in `--yes` mode.
 * @param question - The question.
 * @param fallback - The default answer.
 * @param valid - The check.
 * @param hint - What a valid answer looks like.
 * @returns A valid answer.
 */
async function askValid(ask, question, fallback, valid, hint) {
    if (ask === null) {
        if (!valid(fallback)) {
            throw new Error(`"${fallback}" is not valid: ${hint}`);
        }
        return fallback;
    }
    for (;;) {
        const answer = (await ask(question, fallback)).trim();
        if (valid(answer)) {
            return answer;
        }
        console.log(`   ⚠️  ${hint}`);
    }
}
/**
 * Resolves the identity from flags, defaults and (when allowed) questions.
 *
 * @param args - Parsed flags.
 * @param dir - The project folder already chosen.
 * @param gitUser - `git config user.name`, or an empty string.
 * @param ask - The question function, or `null` to take defaults (`--yes`).
 * @returns The identity.
 * @throws {Error} When `--yes` meets an invalid value.
 *
 * @example
 * ```ts
 * await resolveIdentity(args, "my-lib", "Ada", null);
 * // { name: "my-lib", description: "my-lib", author: "Ada", repo: "ada/my-lib" }
 * ```
 */
export async function resolveIdentity(args, dir, gitUser, ask) {
    const nameDefault = args.name ?? suggestName(dir);
    const name = args.name === undefined
        ? await askValid(ask, "📦 Package name", nameDefault, isValidName, "Use lowercase letters, digits, - . _ and an optional @scope/.")
        : await askValid(null, "", nameDefault, isValidName, "Use lowercase letters, digits, - . _ and an optional @scope/.");
    const description = args.description ??
        (ask === null ? name : (await ask("📝 One-line description", name)).trim() || name);
    const author = args.author ?? (ask === null ? gitUser : (await ask("👤 Author name", gitUser)).trim());
    const bareName = name.replace(/^@[^/]+\//, "");
    const ownerGuess = (gitUser || "your-github-user")
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-+|-+$/g, "");
    const repoDefault = args.repo ?? `${ownerGuess || "your-github-user"}/${bareName}`;
    const repo = args.repo === undefined
        ? await askValid(ask, "🐙 GitHub repo (owner/name)", repoDefault, isValidRepo, "Use the owner/name form, for example acme/my-lib.")
        : await askValid(null, "", repoDefault, isValidRepo, "Use the owner/name form, for example acme/my-lib.");
    return { name, description, author, repo };
}
