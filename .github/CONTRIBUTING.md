# Contributing

## 🗂️ Table Of Contents

- [Contributing](#contributing)
  - [🗂️ Table Of Contents](#️-table-of-contents)
  - [🧰 Prerequisites](#-prerequisites)
  - [📥 Clone and install](#-clone-and-install)
  - [🌱 Start a branch](#-start-a-branch)
  - [🧪 Scripts](#-scripts)
  - [📁 `.devenv` layout](#-devenv-layout)
  - [🐶 Prepare lifecycle](#-prepare-lifecycle)
  - [🚀 Setup (after clone)](#-setup-after-clone)
  - [💬 Commit messages](#-commit-messages)
  - [🪝 Husky hooks](#-husky-hooks)
  - [🐛 Open an issue](#-open-an-issue)
  - [🏷️ Labels](#️-labels)
  - [🔀 Open a pull request](#-open-a-pull-request)
  - [✅ Required check](#-required-check)
  - [🧩 Maintaining the blueprint](#-maintaining-the-blueprint)
  - [📘 How-to FAQ](#-how-to-faq)

Follow the steps in order the first time. Later changes can start at [Start a branch](#-start-a-branch). Step-by-step tutorials live in [HOW-TO.md](HOW-TO.md).

## 🧰 Prerequisites

Install these before you clone:

1. Git.
2. Node.js at the version in `.nvmrc`. Check with `node -v`.
3. npm (it ships with Node).
4. Git Flow AVH, only if you will start topic branches the way this repo expects. Install from the [AVH wiki](https://github.com/petervanderdoes/gitflow-avh/wiki/Installation), then verify with `git flow version`. On Windows, use Git Bash. Missing AVH soft-skips `gf:setup` during prepare; start/publish/finish helpers print an install guide and exit.

You do not need a global TypeScript install. Project tools live in `devDependencies` and run through `npm run`.

## 📥 Clone and install

```bash
git clone <repository HTTPS URL>
```

```bash
cd <repository directory>
```

```bash
npm clean-install
```

`npm clean-install` installs the exact lockfile (same as the old `npm ci` alias; this repo uses the long name). It runs `prepare` (Husky, local commit template, gh/npm auth when possible, label sync). Do not use `npm install` for a clean checkout unless a maintainer asked you to refresh the lockfile.

## 🌱 Start a branch

Branches follow Git Flow AVH: `main`, `develop`, `feature/`, `bugfix/`, `release/`, `hotfix/`, `support/`. Tags use the prefix `v`.

Day-to-day work starts from `develop`:

```bash
git checkout develop
```

```bash
git pull origin develop
```

```bash
npm run gf:feature:start
```

With no args on a TTY, start lists open issues (or creates one via `.git/ISSUE_EDITMSG` seeded from the Feature request form — typed starts skip the form chooser) and then starts `feature/<number>-<slug>` from that issue. New issues get form + Git Flow labels, optional extra labels, and optional assignees picked from repo collaborators. After start, the topic branch is linked on the issue **Development** sidebar (`createLinkedBranch`; soft-fail). Publish prompts the same assignee picker for the PR and links the PR via `addCloseIssueReferences`. Finish closes the issue explicitly when base is not the default branch, and verifies remote topic-branch deletion. Pass an existing name to skip the picker: `npm run gf:feature:start -- 12-add-export`. Finish via `npm run gf:feature:finish` (never `git flow feature finish`) — see [HOW-TO.md](HOW-TO.md).

When the change should bump the published package, run `npm run changeset:add` on the topic branch (or let `gf:feature:publish` prompt major|minor and write a canonical pending file). Include the pending `.changeset/*.md` in the same PR. Semver: feature = minor or major; bugfix/hotfix/support guided = patch. Run `npm run changeset:version` only on `release/*` or `hotfix/*` (clean tree) — never on `develop` or `main`. Tags (`v*`) trigger `.github/workflows/release.yml`.

Put product types under `src/`. Do not add a root `types/` directory. The published entry is `dist/`.

## 🧪 Scripts

Every `package.json` script name starts with the tool, then an action (`tsc:typecheck`, `vitest:run`). Repo command scripts run `node .devenv/deps/<tool>/<action>.mjs`. Machine runtime scripts live under `.devenv/tools/`. Clean scripts run `node .devenv/utils/clean.mjs`. Call them with `npm run`. Do not call `tsc`, `eslint`, or `vitest` directly. Every code file starts with the boxed banner: emoji title, what the file does, how to run or load it, and the Apache-2.0 copyright.

| Script                                 | What it does                                                                                                           | Writes files?                                      |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `npm run check`                        | CI gate, in order: `tsc:typecheck`, `prettier:check`, `eslint:lint`, `layout:check`, `vitest:run`, `tsc:build`         | Yes. The last step rebuilds `dist/`                |
| `npm run tsc:typecheck`                | Typecheck only (`tsc --noEmit`)                                                                                        | No                                                 |
| `npm run tsc:emit`                     | Emit JavaScript and declarations into `dist/`                                                                          | Yes, `dist/`                                       |
| `npm run tsc:build`                    | `clean:dist`, then `tsc:emit`                                                                                          | Yes, replaces `dist/`                              |
| `npm run clean:dist`                   | Delete `dist/` through `.devenv/utils/clean.mjs`                                                                       | Yes, deletes `dist/`                               |
| `npm run clean:coverage`               | Delete `coverage/` through `.devenv/utils/clean.mjs`                                                                   | Yes, deletes `coverage/`                           |
| `npm run clean:docs`                   | Delete tracked `docs/` through `.devenv/utils/clean.mjs`                                                               | Yes, deletes `docs/`                               |
| `npm run clean:modules`                | Delete `node_modules/` through `.devenv/utils/clean.mjs`                                                               | Yes, deletes `node_modules/`                       |
| `npm run clean:all`                    | `clean:dist`, `clean:coverage`, `clean:docs`, then `clean:modules`                                                     | Yes, deletes those trees                           |
| `npm run prettier:check`               | Check formatting                                                                                                       | No                                                 |
| `npm run prettier:write`               | Rewrite formatting                                                                                                     | Yes, source and docs                               |
| `npm run eslint:lint`                  | Lint                                                                                                                   | No                                                 |
| `npm run eslint:fix`                   | Lint and autofix                                                                                                       | Yes, source                                        |
| `npm run layout:check`                 | One principal export per source file                                                                                   | No                                                 |
| `npm run vitest:run`                   | Tests once                                                                                                             | No                                                 |
| `npm run vitest:verbose`               | Tests once, verbose reporter                                                                                           | No                                                 |
| `npm run vitest`                       | Vitest in watch mode                                                                                                   | No, until you quit the watcher                     |
| `npm run vitest:coverage`              | Tests plus a coverage report                                                                                           | Yes, `coverage/`                                   |
| `npm run commitlint`                   | Check a commit message                                                                                                 | No                                                 |
| `npm run lint-staged`                  | Prettier and ESLint on staged files                                                                                    | Yes, staged files                                  |
| `npm run typedoc:build`                | Generate API docs into `docs/`                                                                                         | Yes, `docs/`                                       |
| `npm run docify:typedoc`               | `clean:docs`, then `typedoc:build` (regenerate GitHub Pages site)                                                      | Yes, replaces `docs/`                              |
| `npm run changeset:add`                | Interactive pending Changeset note (refuses `main`/`develop`/`release/*`)                                              | Yes, `.changeset/*.md`                             |
| `npm run changeset:status`             | Show pending Changesets                                                                                                | No                                                 |
| `npm run changeset:version`            | Apply Changesets on `release/*` or `hotfix/*` only (refuses `develop`/`main`)                                          | Yes, `package.json`, `CHANGELOG.md`, `.changeset/` |
| `npm run gf:feature:start`             | Clean synced `develop`, pick/create issue, start `feature/<number>-<slug>`                                             | Yes, local branch (may create a GitHub issue)      |
| `npm run gf:feature:publish`           | Changeset gate, push, pick or create PR into `develop`                                                                 | Yes, remote branch + GitHub PR                     |
| `npm run gf:feature:finish`            | CI + approve + issue link + merge commit (TTY/flags can squash), then delete topic branch (`--allow-unapproved` / TTY) | Yes, merges PR; deletes local/remote topic branch  |
| `npm run git:tag:version`              | On `main`, create annotated `v*` from `package.json` (optional `--push`)                                               | Yes, local (and remote) git tag                    |
| `npm run npm:pack:smoke`               | Dry-run `npm pack` and assert `dist/` is in the tarball                                                                | No (read-only dry-run)                             |
| `npm run gf:bugfix:start`              | Clean synced `develop`, pick/create issue, start `bugfix/<number>-<slug>`                                              | Yes, local branch (may create a GitHub issue)      |
| `npm run gf:bugfix:publish`            | Changeset gate, push, pick or create PR into `develop`                                                                 | Yes, remote branch + GitHub PR                     |
| `npm run gf:bugfix:finish`             | CI + approve + issue link + merge commit (TTY/flags can squash), then delete topic branch                              | Yes, merges PR; deletes local/remote topic branch  |
| `npm run gf:hotfix:start`              | Start `hotfix/<x.y.z>` from `main` (refuses version ≤ registry/git `v*` floor)                                         | Yes, local branch                                  |
| `npm run gf:hotfix:publish`            | Pending or versioned gate, push, open/ensure PR into `main`                                                            | Yes, remote branch + GitHub PR                     |
| `npm run gf:hotfix:finish`             | After merged+approved (+ version gates): delete hotfix branch                                                          | Yes, deletes local/remote hotfix branch            |
| `npm run gf:release:start`             | Start `release/<x.y.z>` from `develop` (refuses version ≤ registry/git `v*` floor)                                     | Yes, local branch                                  |
| `npm run gf:release:publish`           | Pending or versioned gate, push, open/ensure PR into `main`                                                            | Yes, remote branch + GitHub PR                     |
| `npm run gf:release:finish`            | After merged+approved (+ version gates): delete release branch                                                         | Yes, deletes local/remote release branch           |
| `npm run gf:support:start`             | Start `support/<name>` from `<base>` (AVH)                                                                             | Yes, local branch                                  |
| `npm run gf:support:publish`           | Pending-changeset gate, `git push -u`, open/ensure PR (interactive base)                                               | Yes, remote branch + GitHub PR                     |
| `npm run gf:support:finish`            | After merged+approved PR: delete support branch when retiring the line                                                 | Yes, deletes local/remote support branch           |
| `npm run husky:prepare`                | Install git hooks                                                                                                      | Yes, `.husky/_` internals                          |
| `npm run prepare`                      | Husky, then idempotent git/node/gh/npm/git-flow setups                                                                 | Yes, hooks, local git config, labels when allowed  |
| `npm run git:setup`                    | Ensure git is installed and local `commit.template` is set                                                             | Yes, local git config                              |
| `npm run node:setup`                   | Ensure Node on PATH; soft-check major vs `.nvmrc` (else `engines.node`)                                                | No                                                 |
| `npm run npm:setup`                    | Ensure npm auth on a TTY (skips CI; never `npm:trust`)                                                                 | Yes, npm login when needed                         |
| `npm run gf:setup`                     | Ensure Git Flow AVH init for `main`/`develop` (skips if missing)                                                       | Yes, local git-flow config when present            |
| `npm run npm:publish:local`            | Interactive npm name reservation (registry-aware dist-tag)                                                             | Yes, publishes to npm                              |
| `npm run npm:publish:worker`           | Publish-if-missing from CI with provenance + registry-aware dist-tag (`NPM_DIST_TAG` override)                         | Yes, publishes to npm                              |
| `npm run npm:list-published-versions`  | List versions on the registry for a package name                                                                       | No                                                 |
| `npm run npm:max-semver`               | Print the highest semver from argv                                                                                     | No                                                 |
| `npm run npm:resolve-publish-dist-tag` | Resolve `latest` vs `line-v{major}` dist-tag for the local version                                                     | No                                                 |
| `npm run npm:release`                  | `tsc:build`, then `npm:publish:worker`                                                                                 | Yes, `dist/` and npm                               |
| `npm run npm:trust`                    | Link Trusted Publishing                                                                                                | Yes, npm trust settings                            |
| `npm run npm:deprecate:reservation`    | Deprecate a name-reservation publish                                                                                   | Yes, npm deprecation message                       |
| `npm run setup`                        | Git/Node checks, `npm clean-install` (runs `prepare`), then `check`                                                    | Yes, `node_modules/` and `dist/`                   |
| `npm run gh:label:sync`                | Exclusive sync of `.github/labels.json` with `gh` (upsert catalog; delete remote labels not listed)                    | Yes, GitHub labels                                 |
| `npm run gh:setup`                     | Ensure `gh` auth, then exclusive label sync                                                                            | Yes, GitHub labels when authenticated              |

Do not run the `npm:*` scripts unless a maintainer asked you to publish or change trust. When Trusted Publishing is configured, it is bound to `.github/workflows/release.yml` (bind with `npm run npm:trust`; see HOW-TO). `npm:publish:worker` never attaches `latest` to a version below the registry max (it uses `line-v{major}` instead; npm rejects bare `v0`/`v1` as SemVer ranges). Release/hotfix starts refuse versions that are not strictly above max(npm, local `v*` tags). Solo maintainers under branch protection: comment review + `gh pr merge --admin --merge` when self-approve is blocked. Non-interactive publish `--body-file` paths belong under `.git/` and must not be committed.

`docs/` is the TypeDoc site used for GitHub Pages. It is tracked. `clean:docs` and `docify:typedoc` rewrite that tree; after `clean:all`, run `npm run docify:typedoc` and commit `docs/` again before you push Pages content.

Hooks and GitHub Actions call `npm run` only. CI runs `npm run check` and does not publish.

## 📁 `.devenv` layout

Every development script is ESM (`.mjs`). Git hooks stay in `.husky`. Call package scripts with `npm run`.

```text
.devenv/prepare.mjs          npm prepare lifecycle (tool setups)
.devenv/setup.mjs            After clone: probes, clean-install, check
.devenv/lib/                 Shared helpers (tool-lib, repo-root)
.devenv/tools/               Machine runtimes: git, git-flow, gh, node, npm
.devenv/deps/                Repo commands: tsc, prettier, eslint, vitest, husky, …
.devenv/utils/clean.mjs      Shared path cleaner
```

`tools/` holds runtimes a machine needs. `deps/` holds repo commands such as tsc and prettier. Scripts under `.devenv/tools/**` export functions for import and also run as CLIs. Root `prepare.mjs` / `setup.mjs` orchestrate multi-tool flows. Under `tools/gh/`, use `auth/` (mirrors `gh auth` subcommands), `label/`, `issue/`, `pr/`, plus `setup.mjs` and `isInstalled.mjs`. Under `tools/npm/`, use `auth/` (whoami/login/logout), `publish/` (local/worker/release/deprecate-reservation/trust), plus `setup.mjs` — no `isInstalled` (npm ships with Node). Under `tools/git-flow/`, use `init.mjs`, `setup.mjs`, `isInstalled.mjs`, per-type `start` / `publish` / `finish`, and `utils/` (`command`, `edit-draft`, `issue-gate`, `labels`, `start-gates`, `publish-flow`, `finish-merged`, `dev-links`, plus `utils/gates/<fn>.mjs` one boolean gate per file). Changeset CLIs stay under `deps/changeset/`. **Start** picks/creates the issue on a clean synced base and links the topic branch in Development. **Publish** guides pending Changesets when needed, pushes, picks/creates the PR (assignees + Development PR link). **Finish** resolves the PR, checks CI + approval, merges, closes the issue if still open, then cleans up and verifies remote delete (never local `git flow finish`).

## 🐶 Prepare lifecycle

**Entry point:** `npm run prepare` (also runs automatically after `npm clean-install` / `npm install`)

**Implementation:** `.devenv/prepare.mjs`

Order:

1. `husky:prepare` — install hooks under `.husky/`
2. `git:setup` — fail if `git` is missing; set local `commit.template`
3. `node:setup` — soft-check Node vs `.nvmrc` (else `engines.node`; does not fail prepare)
4. `gh:setup` — ensure `gh` auth, then exclusive label sync (skips in CI as needed)
5. `npm:setup` — skip in CI; `npm whoami` / `npm login` on a TTY when logged out (not `npm:trust`)
6. `gf:setup` — soft-skip if Git Flow AVH is missing; else ensure init for `main`/`develop`

Idempotent. Does not run `npm clean-install`, `check`, or Trusted Publishing.

## 🚀 Setup (after clone)

**Entry point:** `npm run setup`

**Implementation:** `.devenv/setup.mjs`

Order:

1. Git installed check — fail if `git` is missing
2. Node installed check — fail if Node is missing or major mismatches `.nvmrc`
3. `npm clean-install` — runs `prepare`
4. `npm run check` — CI gate

## 💬 Commit messages

Commitlint uses Conventional Commits (`configs/commitlint.config.js` extends `@commitlint/config-conventional`).

Subject types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.

```text
docs(github): expand the security policy

Explain private vulnerability reporting in numbered steps.
Keep each body line at 100 characters or fewer.
```

Rules that reject a commit:

- The subject must match `type(scope): subject` or `type: subject`.
- Each **body** line must be **100 characters or fewer**. Wrap the body yourself. Commitlint does not wrap it for you.

`prepare` sets local `commit.template` to `.github/COMMIT_TEMPLATE/commit.txt`. Confirm with:

```bash
git config --local --get commit.template
```

The command should print `.github/COMMIT_TEMPLATE/commit.txt`. Lines in that file that start with `#` are comments. Git removes them when you save the message.

## 🪝 Husky hooks

Hooks install through `prepare` (via `npm clean-install` or `npm run prepare`). They only call `npm run`.

| Hook          | What it runs                                      |
| ------------- | ------------------------------------------------- |
| `pre-commit`  | `lint-staged`, then `check`                       |
| `commit-msg`  | `commitlint -- --edit` on the message file        |
| `pre-push`    | `check`                                           |
| `post-commit` | Local success log (short SHA and package version) |

Skip every hook for a single command:

```bash
HUSKY=0 git commit -m "docs: note a local exception"
```

```bash
HUSKY=0 git push
```

Use that only when a maintainer agrees. Do not edit files under `.husky/_/`. Those files belong to the Husky package. Do not `source` `.husky/_/husky.sh`.

## 🐛 Open an issue

Blank issues are off (`.github/ISSUE_TEMPLATE/config.yml`). GitHub only offers the templates.

| Kind            | YAML form (website chooser) |
| --------------- | --------------------------- |
| Defect          | `bug_report.yml`            |
| Contract change | `feature_request.yml`       |
| Tooling or docs | `chore_docs.yml`            |

The YAML form is the interactive page. On submit, GitHub turns each field label into a Markdown heading. This template uses forms only (no Markdown twin cards).

Security and conduct reports do not use these templates. Use `.github/SECURITY.md`.

## 🏷️ Labels

The template applies the type label. Do not also invent a label name.

1. Bug report: the YAML form applies `type:bug` and `status:backlog`.
2. Feature request: the YAML form applies `type:feature` and `status:backlog`.
3. Chore or docs: the YAML form applies `🧹 Chore`. Add `📚 Documentation` by hand when the change is docs and not tooling.
4. Do not open a public issue for a vulnerability or a conduct report, and do not add a security label. Use `.github/SECURITY.md`.
5. Maintainers apply Status, Priority, and Git Flow labels. Contributors do not need to set those.
6. `good first issue` and `help wanted` are the exact names GitHub's Contribute and help-wanted views read (no emoji prefix). Dependabot applies `🔗 Dependencies`, opens branches under `dependabot/`, and targets **`develop`** (never `main`) so bumps follow Git Flow into a normal release. The `target-branch: "develop"` setting must live on **`main`** (Dependabot reads the default branch only); change it on `develop` first, then promote via **`release/*` → `main`** (or hotfix)—never a `develop` → `main` sync.

The full set lives in `.github/labels.json`. `npm run gh:label:sync` is exclusive: it upserts that catalog and deletes any remote label not listed.

## 🔀 Open a pull request

Add a pending Changeset (`npm run changeset:add`), then run the matching **publish** script (for example `npm run gf:feature:publish`). That pushes the branch, picks an existing open PR or seeds `.git/PR_EDITMSG` (with `Closes #N` from the branch name or `.git/CURRENT_ISSUE`), opens your editor, prompts assignees on a TTY, links Development via GraphQL, and refuses create when **Summary** is still empty. Non-interactive shells use `--body-file <path>` (no assignee prompt). **Finish** then handles CI, approval, merge, explicit issue close (for non-default bases), and verified remote cleanup. Fill these sections:

1. **Summary.** Why the change is needed (required; HTML comments alone do not count).
2. **Linked issues.** Keep `Closes #123` for default-branch merges (release/hotfix into `main`). Feature/bugfix into `develop` also get a Development link from publish; finish closes the issue if GitHub did not.
3. **Test plan.** Commands you ran. Code changes should include `npm run check`.
4. **Checklist.** Conventional Commits, public contract notes, and docs.

Wait for the `ci` workflow. It runs `npm run check` on the pull request. After merge + approval, run the matching **finish** script. Full procedures for each Git Flow type are in [HOW-TO.md](HOW-TO.md).

## ✅ Required check

Before you ask for review, run the same gate CI runs:

```bash
npm run check
```

That command typechecks, checks formatting, lints, checks layout, runs tests, then rebuilds `dist/`. It does not collect coverage. Coverage is optional:

```bash
npm run vitest:coverage
```

## 🧩 Maintaining the blueprint

- The init CLI in `cli/` is compiled from [`itsaorg/ts-blueprint`](https://github.com/itsaorg/ts-blueprint)'s `src/cli` and copied here with `npm run cli:export -- ../fastify-blueprint` in ts-blueprint. I never edit `cli/` in this repository.
- The release workflow publishes `@itsaorg/fastify-blueprint` (the init CLI) to npm with provenance on a `v*` tag. That step runs only when `cli/main.js` exists, so a project made from the blueprint skips it.
- A project made from the blueprint gets `"private": true` and loses `bin`, `publishConfig`, `blueprint` and `cli/`, so the consumer test accepts either shape.
- CI also runs `npm run docker:smoke` on every push, so a change to the Dockerfile is tested before it merges.
- Work lands on `develop` through feature pull requests with merge commits and reaches `main` through a release branch. `main` always holds the latest release, which is what **Use this template** copies.

## 📘 How-to FAQ

Step-by-step, command-by-command guides (clone, issues, Git Flow finish via pull request) are in [HOW-TO.md](HOW-TO.md).
