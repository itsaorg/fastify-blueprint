// Generated from @itsaorg/ts-blueprint@1.1.0 src/cli by npm run cli:export. Do not edit here.
/** ==============================================================
 * 🎚️ Template options
 * ---------------------------------------------------------------
 * Reads the questions a template declares in `package.json` under
 * `blueprint.options`, resolves the answers from flags, prompts or
 * defaults, and maps each template file to the overlay copy that
 * the chosen answers select.
 *
 * HOW TO RUN:
 *   import { readBlueprintOptions, resolveChoices } from "./options.js";
 *   const options = readBlueprintOptions(packageJsonText);
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */
/** The folder that holds the overlay files. Never copied itself. */
export const OVERLAY_ROOT = ".blueprint";
/** Option names the CLI already uses, which a template may not take. */
const RESERVED = new Set([
    "name",
    "description",
    "author",
    "repo",
    "ref",
    "source",
    "yes",
    "force",
    "dry-run",
    "git",
    "install",
    "help",
    "version",
]);
/**
 * Checks and returns one raw option from `package.json`.
 *
 * @param raw - The JSON value.
 * @returns The option.
 * @throws {Error} When a field is missing or wrong.
 */
function toOption(raw) {
    const value = (raw ?? {});
    const { name, question, choices } = value;
    if (typeof name !== "string" || !/^[a-z][a-z0-9-]*$/.test(name) || RESERVED.has(name)) {
        throw new Error(`blueprint.options: "${String(name)}" is not a usable option name.`);
    }
    if (typeof question !== "string" || question.trim() === "") {
        throw new Error(`blueprint.options.${name}: a question is required.`);
    }
    if (!Array.isArray(choices) ||
        choices.length < 2 ||
        !choices.every((choice) => typeof choice === "string" && /^[a-z0-9][a-z0-9-]*$/.test(choice))) {
        throw new Error(`blueprint.options.${name}: needs two or more kebab-case choices.`);
    }
    const list = choices;
    const fallback = value["default"] ?? list[0];
    if (typeof fallback !== "string" || !list.includes(fallback)) {
        throw new Error(`blueprint.options.${name}: the default must be one of ${list.join(", ")}.`);
    }
    const remove = {};
    const rawRemove = (value["remove"] ?? {});
    for (const [choice, paths] of Object.entries(rawRemove)) {
        if (!list.includes(choice) || !Array.isArray(paths)) {
            throw new Error(`blueprint.options.${name}.remove: "${choice}" is not a choice.`);
        }
        remove[choice] = paths.filter((entry) => typeof entry === "string");
    }
    return { name, question, choices: list, default: fallback, remove };
}
/**
 * Reads the options a template declares.
 *
 * @param packageJson - The template's `package.json` text.
 * @returns The options, in declared order; empty when there are none.
 * @throws {Error} When an option is malformed or a name repeats.
 *
 * @example
 * ```ts
 * readBlueprintOptions('{"blueprint":{"options":[]}}'); // []
 * ```
 */
export function readBlueprintOptions(packageJson) {
    const json = JSON.parse(packageJson);
    const raw = json.blueprint?.options;
    if (raw === undefined) {
        return [];
    }
    if (!Array.isArray(raw)) {
        throw new Error("blueprint.options must be a list.");
    }
    const options = raw.map(toOption);
    const names = new Set(options.map((option) => option.name));
    if (names.size !== options.length) {
        throw new Error("blueprint.options: each option name must be unique.");
    }
    return options;
}
/**
 * Picks an answer for every option: the flag when given, otherwise
 * the prompt, otherwise the default.
 *
 * @param options - The template's options.
 * @param given - Answers from the command line, by option name.
 * @param ask - The question function, or `null` to take defaults.
 * @returns The chosen answer for each option, by name.
 * @throws {Error} When an answer is not one of the choices.
 *
 * @example
 * ```ts
 * await resolveChoices([mode], { mode: "server" }, null); // { mode: "server" }
 * ```
 */
export async function resolveChoices(options, given, ask) {
    const chosen = {};
    for (const option of options) {
        const flag = given[option.name];
        if (flag !== undefined) {
            if (!option.choices.includes(flag)) {
                throw new Error(`--${option.name} must be one of ${option.choices.join(", ")} (got "${flag}").`);
            }
            chosen[option.name] = flag;
            continue;
        }
        if (ask === null) {
            chosen[option.name] = option.default;
            continue;
        }
        for (;;) {
            const prompt = `🎚️  ${option.question} [${option.choices.join("/")}]`;
            const answer = (await ask(prompt, option.default)).trim();
            if (option.choices.includes(answer)) {
                chosen[option.name] = answer;
                break;
            }
            console.log(`   Choose one of: ${option.choices.join(", ")}`);
        }
    }
    return chosen;
}
/**
 * Whether the chosen answers leave a path out of the project.
 *
 * @param relative - Path relative to the template root, `/`-separated.
 * @param options - The template's options.
 * @param chosen - The chosen answers.
 * @returns `true` when the path is not copied.
 */
export function isRemoved(relative, options, chosen) {
    return options.some((option) => {
        const choice = chosen[option.name];
        const paths = choice === undefined ? [] : (option.remove[choice] ?? []);
        return paths.some((entry) => entry.endsWith("/") ? relative.startsWith(entry) : relative === entry);
    });
}
/**
 * The overlay folders of the chosen answers, in option order. A later
 * option's overlay wins over an earlier one for the same file.
 *
 * @param options - The template's options.
 * @param chosen - The chosen answers.
 * @returns Relative overlay folders, such as `.blueprint/mode/server/`.
 */
export function overlayPrefixes(options, chosen) {
    return options.flatMap((option) => {
        const choice = chosen[option.name];
        return choice === undefined ? [] : [`${OVERLAY_ROOT}/${option.name}/${choice}/`];
    });
}
/**
 * Builds the help lines for the template's options.
 *
 * @param options - The template's options.
 * @returns One line per option, empty when there are none.
 */
export function optionHelpLines(options) {
    return options.map((option) => `      --${option.name} <${option.choices.join("|")}>  ${option.question} (default ${option.default})`);
}
