## 🗂️ Table Of Contents

- [🗂️ Table Of Contents](#️-table-of-contents)
- [📝 Summary](#-summary)
- [🔗 Linked issues](#-linked-issues)
- [🔁 Flow](#-flow)
- [🧪 How to test](#-how-to-test)
- [✅ Test plan](#-test-plan)
- [📋 Checklist](#-checklist)

## 📝 Summary

<!-- Why this change is needed and what it does, in a few sentences. Call out breaking changes. -->

## 🔗 Linked issues

Closes #

## 🔁 Flow

<!-- Keep, edit or delete. Show what the change does, or the path it follows. -->

```mermaid
flowchart LR
    I["📝 Issue"] --> B["🌿 feature/&lt;issue&gt;-&lt;slug&gt;"]
    B --> P["🔀 This pull request"]
    P --> C["🧪 npm run check + CI"]
    C --> M["✅ Merge commit into develop"]
```

## 🧪 How to test

<!-- The commands, pages or requests that show the change working. -->

1. `npm run setup`
2. `npm run check`

## ✅ Test plan

- [ ] `npm run check`

## 📋 Checklist

- [ ] The branch is `feature/<issue>-<slug>` (or `bugfix/`, `hotfix/`), with a kebab-case slug of at most 50 characters
- [ ] Commit messages follow Conventional Commits (`feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`)
- [ ] A changeset is added, unless the change is docs or chores only
- [ ] Public contract changes are called out in the summary
- [ ] Docs match the behavior in this pull request
