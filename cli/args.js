// Generated from @itsaorg/ts-blueprint@1.1.0 src/cli by npm run cli:export. Do not edit here.
/** ==============================================================
 * 🎛️ Argument parser
 * ---------------------------------------------------------------
 * Turns the init CLI's command line into {@link CliArgs}, with
 * `node:util` `parseArgs`. Unknown flags are an error, so a typo
 * never runs a different plan than the user meant.
 *
 * HOW TO RUN:
 *   import { parseCliArgs } from "./args.js";
 *   parseCliArgs(["init", "my-lib", "--dry-run"]);
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */
import { parseArgs } from "node:util";
/**
 * Parses the command line (without `node` and the script path).
 *
 * @param argv - Arguments, for example `process.argv.slice(2)`.
 * @returns The parsed arguments.
 * @throws {TypeError} On an unknown flag or a missing flag value.
 *
 * @example
 * ```ts
 * parseCliArgs(["init", "my-lib", "--yes", "--no-install"]).install; // false
 * parseCliArgs(["--version"]).command; // "version"
 * ```
 */
export function parseCliArgs(argv, optionNames = []) {
    const extra = Object.fromEntries(optionNames.map((name) => [name, { type: "string" }]));
    const { values, positionals } = parseArgs({
        args: [...argv],
        allowPositionals: true,
        allowNegative: true,
        strict: true,
        options: {
            name: { type: "string" },
            description: { type: "string" },
            author: { type: "string" },
            repo: { type: "string" },
            ref: { type: "string" },
            source: { type: "string" },
            yes: { type: "boolean", short: "y", default: false },
            force: { type: "boolean", default: false },
            "dry-run": { type: "boolean", default: false },
            git: { type: "boolean", default: true },
            install: { type: "boolean", default: true },
            help: { type: "boolean", short: "h", default: false },
            version: { type: "boolean", short: "v", default: false },
            ...extra,
        },
    });
    const rest = positionals[0] === "init" ? positionals.slice(1) : positionals;
    let command = "init";
    if (values.help || positionals[0] === "help") {
        command = "help";
    }
    else if (values.version) {
        command = "version";
    }
    return {
        command,
        dir: rest[0],
        name: values.name,
        description: values.description,
        author: values.author,
        repo: values.repo,
        ref: values.ref,
        source: values.source,
        yes: values.yes,
        force: values.force,
        dryRun: values["dry-run"],
        git: values.git,
        install: values.install,
        choices: Object.fromEntries(optionNames.map((name) => {
            const value = values[name];
            return [name, typeof value === "string" ? value : undefined];
        })),
    };
}
