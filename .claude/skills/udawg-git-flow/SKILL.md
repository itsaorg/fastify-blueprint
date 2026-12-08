---
name: udawg-git-flow
description: The full change cycle in any com-udawg-* repo, from issue to merged pull request, using only the Git Flow AVH npm scripts from itsaorg/ts-blueprint. Use whenever I start, publish, or finish a feature, bugfix, hotfix or release branch, write an issue or PR body, or clean up branches after a merge.
---

<!--
Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
SPDX-License-Identifier: Apache-2.0
-->

# Git Flow cycle for UpDawg repos

Every step runs inside the target repo (`cd com-udawg-<name>`). I never use `git checkout -b`, `git switch -c`, `git flow`, `git tag`, or `gh` directly, and I never let an editor or a session name a branch.

## 1. Issue

- I write the body in first person to a file outside the repo, whose title line is the type in backticks after `#`, then a colon and the title (types: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`, `ci`), and with an Assignees section that lists `- @astitvsingh`.
- I check it with `node .devenv/tools/gh/issue/preview.mjs` and create it with `BODY_FILE=<file> node .devenv/tools/gh/issue/create.mjs`. Creating an issue is outward-facing: it needs the person's go-ahead.

## 2. Branch

```bash
npm run gf:feature:start -- <issue>-<slug>    # or gf:bugfix:start
```

This branches off an up-to-date `develop`, links the issue and moves its card to 🏗️ In Progress. Hotfixes and releases branch off `main` with `gf:hotfix:start` and `gf:release:start`.

## 3. Work

- Change files, then `npm run check` (the same gate CI runs) until it passes.
- `npm run changeset:add` for anything that ships. Docs and chores skip it and publish with `--allow-no-changeset`.
- Commits follow Conventional Commits with a first-person body. No AI attribution, generated-by lines, or chat links. Husky runs `commitlint` and `lint-staged`.
- Before publishing I ask the `udawg-rules-reviewer` agent to review `develop...HEAD`.

## 4. Pull request

```bash
npm run gf:feature:publish -- --body-file .git/pr-body.md
```

The body sits in `.git/` so it is never committed. I mirror `.github/PULL_REQUEST_TEMPLATE` headings, write in first person, and close the issue with `Closes #<n>`.

## 5. Finish

After `ci / check` is green, and only with the person's go-ahead:

```bash
npm run gf:feature:finish -- --allow-unapproved --pr <n> --merge
```

It merges with a merge commit (never squash or rebase), updates local `develop`, and deletes the topic branch locally and on `origin`. A repository keeps only `main` and `develop` afterwards; I confirm with `git branch -a`.

## 6. Release (only when asked)

```bash
npm run gf:release:start -- <version>
npm run changeset:version
npm run gf:release:publish
npm run git:tag:version -- --push    # after the release PR merges into main
```

Tagging publishes packages and images, so each of these needs the person's go-ahead.
