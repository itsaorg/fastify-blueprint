// Generated from @itsaorg/ts-blueprint@1.1.0 src/cli by npm run cli:export. Do not edit here.
/** ==============================================================
 * 🚀 Init run
 * ---------------------------------------------------------------
 * The whole `init` flow, step by step:
 *   1. read the flags, show help or the version when asked;
 *   2. ask for the folder and the identity (or take defaults);
 *   3. clone the template at `v<version>` (or use `--source`);
 *   4. scaffold, and print what was created, kept or skipped;
 *   5. offer `git init` (main + develop) and `npm run setup`;
 *   6. print the next steps.
 * Running it again on the same folder changes nothing that the
 * user has not asked to change.
 *
 * HOW TO RUN:
 *   import { run } from "./run.js";
 *   process.exitCode = await run(process.argv.slice(2));
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */
import { spawnSync } from "node:child_process";
import { existsSync, rmSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { parseCliArgs } from "./args.js";
import { resolveIdentity } from "./identity.js";
import { optionHelpLines, resolveChoices } from "./options.js";
import { scaffold } from "./scaffold.js";
import { cloneTemplate, readOwnTemplateSource } from "./template-source.js";
/**
 * Builds the help text.
 *
 * @param source - The template this CLI copies.
 * @returns The usage text.
 */
export function helpText(source) {
    const bin = `npx ${source.name}`;
    return [
        `🧰 ${source.name} ${source.version} — start a new project from this template`,
        "",
        "Usage:",
        `  ${bin} init [folder] [options]`,
        "",
        "Options:",
        "  -y, --yes          Take every default, ask nothing",
        "      --name <n>     npm package name",
        "      --description  One-line description",
        "      --author <a>   Author name",
        "      --repo <o/r>   GitHub owner/repo",
        "      --dry-run      Show what would change, write nothing",
        "      --force        Replace files that differ from the template",
        "      --no-git       Do not create a git repo",
        "      --no-install   Do not run npm run setup",
        `      --ref <ref>    Template tag or branch (default v${source.version})`,
        "      --source <dir> Copy a local template folder instead of cloning",
        ...optionHelpLines(source.options),
        "  -h, --help         Show this help",
        "  -v, --version      Show the version",
        "",
        "Run it again at any time: matching files are skipped and your edits are kept.",
    ].join("\n");
}
/**
 * Runs a command and reports whether it succeeded.
 *
 * @param command - The program.
 * @param args - Its arguments.
 * @param cwd - Working folder.
 * @param inherit - Show its output to the user.
 * @returns `true` on exit code 0.
 */
function exec(command, args, cwd, inherit = false) {
    const result = spawnSync(command, [...args], {
        cwd,
        stdio: inherit ? "inherit" : "pipe",
        shell: process.platform === "win32" && command === "npm",
    });
    return result.status === 0;
}
/**
 * Reads `git config user.name`, or an empty string.
 *
 * @returns The configured git user name.
 */
function gitUserName() {
    const result = spawnSync("git", ["config", "user.name"], { encoding: "utf8" });
    return result.status === 0 ? result.stdout.trim() : "";
}
/**
 * Asks a yes/no question; Enter means yes.
 *
 * @param ask - The question function, or `null` for the default.
 * @param question - The question.
 * @returns The answer.
 */
async function confirm(ask, question) {
    if (ask === null) {
        return true;
    }
    const answer = (await ask(`${question} (Y/n)`, "Y")).trim().toLowerCase();
    return answer === "" || answer === "y" || answer === "yes";
}
/**
 * Creates a git repo with `main`, a first commit, and `develop`.
 *
 * @param targetDir - The project folder.
 * @param templateName - Named in the first commit message.
 */
function initGit(targetDir, templateName) {
    if (!exec("git", ["init", "--quiet", "-b", "main"], targetDir)) {
        console.log("⚠️  git init failed. Run it yourself later.");
        return;
    }
    exec("git", ["add", "-A"], targetDir);
    if (!exec("git", ["commit", "--quiet", "--no-verify", "-m", `chore: start from ${templateName}`], targetDir)) {
        console.log("⚠️  The first commit failed. Set git user.name and user.email, then commit.");
        return;
    }
    exec("git", ["branch", "develop"], targetDir);
    exec("git", ["switch", "--quiet", "develop"], targetDir);
    console.log("✅ git repo created on main, with develop checked out");
}
/**
 * Runs the init CLI.
 *
 * @param argv - Arguments after the script path.
 * @returns The exit code.
 *
 * @example
 * ```ts
 * process.exitCode = await run(["init", "my-lib", "--yes", "--dry-run"]);
 * ```
 */
export async function run(argv) {
    const source = readOwnTemplateSource();
    let args;
    try {
        args = parseCliArgs(argv, source.options.map((option) => option.name));
    }
    catch (error) {
        console.error(`❌ ${error.message}\n`);
        console.log(helpText(source));
        return 1;
    }
    if (args.command === "help") {
        console.log(helpText(source));
        return 0;
    }
    if (args.command === "version") {
        console.log(source.version);
        return 0;
    }
    const rl = !args.yes && process.stdin.isTTY
        ? createInterface({ input: process.stdin, output: process.stdout })
        : null;
    const ask = rl === null
        ? null
        : async (question, fallback) => {
            const answer = await rl.question(`${question}${fallback ? ` (${fallback})` : ""}: `);
            return answer.trim() || fallback;
        };
    let cloned = null;
    try {
        console.log(`\n🧰 ${source.name} ${source.version}\n`);
        const dir = args.dir ?? (ask === null ? "my-ts-lib" : await ask("📁 Project folder", "my-ts-lib"));
        const targetDir = path.resolve(dir);
        const identity = await resolveIdentity(args, dir, gitUserName(), ask);
        const choices = await resolveChoices(source.options, args.choices, ask);
        for (const [name, choice] of Object.entries(choices)) {
            console.log(`   🎚️  ${name}: ${choice}`);
        }
        let sourceDir;
        if (args.source === undefined) {
            const ref = args.ref ?? `v${source.version}`;
            console.log(`\n⬇️  Fetching ${source.cloneUrl} at ${ref} …`);
            cloned = cloneTemplate(source, ref);
            sourceDir = cloned;
        }
        else {
            sourceDir = path.resolve(args.source);
        }
        const hadGit = existsSync(path.join(targetDir, ".git"));
        const report = scaffold({
            sourceDir,
            targetDir,
            identity,
            force: args.force,
            dryRun: args.dryRun,
            options: source.options,
            choices,
        });
        const count = (outcome) => report.filter((entry) => entry.outcome === outcome).length;
        const verb = args.dryRun ? "would be " : "";
        console.log(`\n📋 ${targetDir}`);
        console.log(`   ✨ ${String(count("created"))} ${verb}created`);
        console.log(`   🔄 ${String(count("updated") + count("overwritten"))} ${verb}updated`);
        console.log(`   ⏭️  ${String(count("unchanged"))} already up to date`);
        const kept = report.filter((entry) => entry.outcome === "kept");
        if (kept.length > 0) {
            console.log(`   🛡️  ${String(kept.length)} kept as you changed them (use --force to replace):`);
            for (const entry of kept) {
                console.log(`      - ${entry.path}`);
            }
        }
        if (args.dryRun) {
            console.log("\n🧪 Dry run: nothing was written.");
            return 0;
        }
        if (args.git && !hadGit && (await confirm(ask, "🌱 Create a git repo (main + develop)?"))) {
            initGit(targetDir, `${source.name}@${source.version}`);
        }
        if (args.install && (await confirm(ask, "📥 Install dependencies now (npm run setup)?"))) {
            if (!exec("npm", ["run", "setup"], targetDir, true)) {
                console.log("⚠️  npm run setup failed. Fix the error above, then run it again.");
            }
        }
        console.log([
            "",
            "🎉 Done. Next steps:",
            `   cd ${path.relative(process.cwd(), targetDir) || "."}`,
            "   npm run setup        # install and git hooks (skip if it already ran)",
            "   npm run check        # the full gate, same as CI",
            `   Create https://github.com/${identity.repo} and push main and develop.`,
            "   Review .github/CODEOWNERS, FUNDING.yml and CITATION.cff for your own names.",
            "",
        ].join("\n"));
        return 0;
    }
    catch (error) {
        console.error(`\n❌ ${error.message}`);
        return 1;
    }
    finally {
        rl?.close();
        if (cloned !== null) {
            rmSync(cloned, { recursive: true, force: true });
        }
    }
}
