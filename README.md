<!--
 Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 SPDX-License-Identifier: Apache-2.0
-->

# ⚡ Fastify Service Blueprint (`@itsaorg/fastify-blueprint`)

A GitHub template and an `npx` init CLI for a TypeScript Fastify service. It is derived from [`itsaorg/ts-blueprint`](https://github.com/itsaorg/ts-blueprint) and keeps its `.devenv` scripts, Husky, Changesets, Git Flow and `npm run check`. It adds `/health`, `/metrics`, a WebSocket route, optional MongoDB and Redis clients, and a two-stage Docker image.

---

## 📑 Table of Contents

- [⚡ Fastify Service Blueprint (`@itsaorg/fastify-blueprint`)](#-fastify-service-blueprint-itsaorgfastify-blueprint)
  - [📑 Table of Contents](#-table-of-contents)
  - [🚀 1. Quick Start With the Init CLI](#-1-quick-start-with-the-init-cli)
  - [🌳 2. Where the Blueprint Sits](#-2-where-the-blueprint-sits)
  - [🧱 3. What the Service Has](#-3-what-the-service-has)
  - [🔌 4. Clients and Lifecycle](#-4-clients-and-lifecycle)
  - [🔒 5. Rules Every Service Keeps](#-5-rules-every-service-keeps)
  - [🌱 6. Creating a Service From It](#-6-creating-a-service-from-it)
  - [⚙️ 7. Environment](#️-7-environment)
  - [🧭 8. Scripts](#-8-scripts)
  - [🐳 9. Image](#-9-image)
  - [🧪 10. CI](#-10-ci)
  - [🚀 11. Release](#-11-release)
  - [🌿 12. Git Flow](#-12-git-flow)
  - [📁 13. Layout](#-13-layout)

---

## 🚀 1. Quick Start With the Init CLI

```bash
npx @itsaorg/fastify-blueprint my-service
```

The CLI asks for the name, description, author and GitHub repository, then downloads this template at the tag that matches the CLI's version. It copies the files, sets the identity in `package.json`, `NOTICE` and `CITATION.cff`, starts a git repository on `develop`, and runs `npm run setup`. A service made from it is private: its `package.json` gets `"private": true`, and its release is a container image, not an npm package.

Running it again in the same folder is safe. Files that already match are left alone, files you changed are kept, and `--force` overwrites them.

```mermaid
flowchart LR
    A["🧑 npx @itsaorg/fastify-blueprint my-service"]:::step --> B["❓ name · description · author · repo"]:::step
    B --> C["⬇️ git clone --depth 1 v&lt;version&gt;"]:::step --> D["📄 copy files · set identity"]:::step
    D --> E["🌿 git init · main → develop"]:::step --> F["🧰 npm run setup"]:::step --> G["✅ npm run check"]:::done

    classDef step fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef done fill:#dcfce7,stroke:#16a34a,color:#14532d
```

| Flag                            | What it does                                       |
| :------------------------------ | :------------------------------------------------- |
| `-y`, `--yes`                   | Takes the defaults and fails instead of asking.    |
| `--name`, `--description`       | Sets the package name and description.             |
| `--author`, `--repo <o/r>`      | Sets the author and the GitHub repository.         |
| `--force`                       | Overwrites files you changed.                      |
| `--dry-run`                     | Reports what it would do and writes nothing.       |
| `--no-git`, `--no-install`      | Skips `git init` or `npm run setup`.               |
| `--ref <tag>`, `--source <dir>` | Uses another tag, or a local copy of the template. |

The CLI in `cli/` is compiled from `ts-blueprint`'s `src/cli` with `npm run cli:export` there. It is not edited in this repository.

## 🌳 2. Where the Blueprint Sits

The blueprint gives the tooling, this template adds the service, and each service repository adds its own routes and database.

```mermaid
flowchart LR
    BP["📦 itsaorg/ts-blueprint<br/>.devenv · Husky · Changesets · Git Flow · init CLI"]:::blueprint
    TPL["⚡ itsaorg/fastify-blueprint<br/>health · metrics · ws · Mongo · Redis"]:::template
    BOT["🤖 itsaorg/telegram-bot-blueprint<br/>grammY adapter, no database"]:::template
    S1["🔐 your auth service"]:::service
    S2["⚙️ your API service"]:::service
    S3["💬 your bot"]:::service

    BP --> TPL
    TPL --> S1
    TPL --> S2
    TPL --> BOT
    BOT --> S3

    classDef blueprint fill:#ede9fe,stroke:#7c3aed,color:#3b0764
    classDef template fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef service fill:#dcfce7,stroke:#16a34a,color:#14532d
```

## 🧱 3. What the Service Has

| Route          | What it does                                                                     |
| :------------- | :------------------------------------------------------------------------------- |
| `GET /health`  | `{ "ok": true }`. The Docker `HEALTHCHECK` and Swarm use it.                     |
| `GET /metrics` | Prometheus text from `prom-client` default metrics. Prometheus scrapes it.       |
| `GET /ws`      | A WebSocket route (`@fastify/websocket`) that echoes each message, as a starter. |

```mermaid
sequenceDiagram
    autonumber
    participant D as 🐳 Docker / Swarm
    participant P as 📊 Prometheus
    participant C as 🧑 Client
    participant S as ⚡ Fastify service

    D->>S: GET /health
    S-->>D: 200 { "ok": true }
    P->>S: GET /metrics
    S-->>P: 200 text/plain (process_*, nodejs_*)
    C->>S: GET /ws (Upgrade: websocket)
    S-->>C: 101 Switching Protocols
    C->>S: "ping"
    S-->>C: "ping"
```

## 🔌 4. Clients and Lifecycle

`buildServer()` in `src/server.ts` creates two shared clients and hangs them on the app:

- **MongoDB** (`app.mongo`): a `MongoClient` when `MONGO_URL` is set, otherwise `null`. Auth, the API and analytics set it; a channel adapter leaves it unset.
- **Redis** (`app.redis`): an `ioredis` client that connects on its first command.

Nothing connects at build time, so the tests and the Docker smoke run need neither database. `SIGINT` and `SIGTERM` close the app, which closes both clients, so a Swarm rolling update stops cleanly.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Built: buildServer()
    Built --> Listening: app.listen(PORT, 0.0.0.0)
    Listening --> Connected: first Mongo / Redis use
    Connected --> Closing: SIGTERM · SIGINT
    Listening --> Closing: SIGTERM · SIGINT
    Closing --> [*]: onClose → mongo.close() · redis.disconnect()

    classDef built fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef live fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef stop fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    class Built built
    class Listening,Connected live
    class Closing stop
```

## 🔒 5. Rules Every Service Keeps

```mermaid
flowchart LR
    R(("🔒 Service rules")):::core
    R --> A["💰 Amounts are bigint in code,<br/>decimal strings in JSON and MongoDB"]:::money
    R --> K["🗝️ No signing key on the server.<br/>Wallet actions are built unsigned"]:::key
    R --> DB["🍃 Each service writes only<br/>its own database"]:::data
    R --> H["🩺 /health and /metrics<br/>stay on every service"]:::ops
    R --> N["🙈 Store no client IP<br/>unless the service needs it"]:::privacy

    classDef core fill:#1e293b,stroke:#0f172a,color:#f8fafc
    classDef money fill:#fef9c3,stroke:#ca8a04,color:#713f12
    classDef key fill:#ede9fe,stroke:#7c3aed,color:#3b0764
    classDef data fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    classDef ops fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef privacy fill:#e0f2fe,stroke:#0284c7,color:#0c4a6e
```

- A route that returns a token amount never returns a JavaScript `number`. Raw token balances can pass what a `number` holds exactly (2⁵³), so amounts are `bigint` in code and decimal strings on the wire.
- A service that talks to a chain holds no signing key. Wallet actions are built unsigned and signed in the user's wallet.

## 🌱 6. Creating a Service From It

The init CLI (§1) does all of this. To do it by hand instead:

```mermaid
flowchart TD
    A["1️⃣ Use this template<br/>new repository, private"]:::step --> B["2️⃣ Clone it<br/>npm run setup"]:::step
    B --> C["3️⃣ Rename: package.json, CITATION.cff,<br/>NOTICE; private: true, drop bin and cli/"]:::step
    C --> D["4️⃣ Set the port in PORT,<br/>Dockerfile EXPOSE and HEALTHCHECK"]:::step
    D --> E["5️⃣ Point MONGO_URL at the service's<br/>own database, or leave it unset"]:::step
    E --> F["✅ npm run check · npm run docker:smoke"]:::done

    classDef step fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef done fill:#dcfce7,stroke:#16a34a,color:#14532d
```

1. On GitHub, **Use this template** and create a private repository. `main` holds the latest release.
2. Clone it, then `npm run setup`.
3. Set `name`, `description`, `repository`, `bugs` and `homepage` in `package.json`, and the title in `.github/CITATION.cff` and `NOTICE`. Set `"private": true`, and remove `bin`, `publishConfig`, `blueprint` and the `cli/` folder.
4. Set the port the service owns in `PORT` and in the Dockerfile `EXPOSE` and `HEALTHCHECK`.
5. Give each service its own database user and database.

## ⚙️ 7. Environment

| Variable    | Default                  | Notes                                                             |
| :---------- | :----------------------- | :---------------------------------------------------------------- |
| `PORT`      | `4000`                   | The listen port. The server binds `0.0.0.0`.                      |
| `MONGO_URL` | unset                    | `mongodb://<role>:<password>@<host>:27017/<db>?authSource=admin`. |
| `REDIS_URL` | `redis://127.0.0.1:6379` | The Redis server.                                                 |

```mermaid
flowchart LR
    ENV["⚙️ process.env"]:::env
    ENV -- "PORT" --> L["🎧 app.listen"]:::svc
    ENV -- "MONGO_URL set" --> M["🍃 app.mongo = MongoClient"]:::data
    ENV -- "MONGO_URL unset" --> N["∅ app.mongo = null"]:::none
    ENV -- "REDIS_URL" --> R["🟥 app.redis (lazy)"]:::data

    classDef env fill:#1e293b,stroke:#0f172a,color:#f8fafc
    classDef svc fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef data fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    classDef none fill:#f1f5f9,stroke:#64748b,color:#334155
```

## 🧭 8. Scripts

Every command runs through `npm run` or a `./.devenv` script. The blueprint scripts are kept; these are the ones this template adds:

| Script                                                       | What it does                                                                                                               |
| :----------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                                                | Runs `src/server.ts` under `tsx watch`.                                                                                    |
| `npm start`                                                  | Runs the built `dist/server.js`.                                                                                           |
| `npm run docker:smoke`                                       | Builds the image, runs it as `blueprint-smoke`, checks `/health` and `/metrics`, and removes it. `-- --keep` leaves it up. |
| `npm run npm:deps:add -- <pkg...>`                           | Adds dependencies (`-- --save-dev <pkg...>` for dev ones) without typing `npm install`.                                    |
| `npm run gh:project:status -- <n> <column>`                  | Moves an issue card on the board in `githubProject`. `gf:feature:start` and `gf:bugfix:start` call it.                     |
| `npm run gh:run:watch -- <workflow> [ref]`                   | Follows the newest run of a workflow, such as `release.yml` for a tag, and fails when the run fails.                       |
| `npm run gh:pr:checks -- <n> [--watch]`                      | Shows a pull request's checks; `--watch` waits for them.                                                                   |
| `npm run gh:issue:create`, `gh:pr:edit`, `gh:comment:create` | Issue, pull request and comment helpers, so the GitHub CLI is never typed by hand.                                         |

```mermaid
mindmap
  root((⚡ npm run))
    🛠️ Develop
      setup
      dev
      start
      npm:deps:add
    ✅ Gate
      check
      docker:smoke
      vitest:coverage
    🌿 Git Flow
      gf:feature:start
      gf:feature:publish
      gf:feature:finish
      gf:release:start
      gf:release:publish
      gf:release:finish
    🏷️ Release
      changeset:add
      changeset:version
      git:tag:version
      gh:run:watch
```

`npm run check` is the gate CI runs, and it stops at the first failure:

```mermaid
flowchart LR
    T["🔎 tsc:typecheck"]:::s --> P["🎨 prettier:check"]:::s --> E["🧹 eslint:lint"]:::s --> L["📐 layout:check"]:::s --> V["🧪 vitest:run"]:::s --> B["🏗️ tsc:build"]:::s --> OK["✅ check passed"]:::ok

    classDef s fill:#e0f2fe,stroke:#0284c7,color:#0c4a6e
    classDef ok fill:#dcfce7,stroke:#16a34a,color:#14532d
```

## 🐳 9. Image

The Dockerfile has two `node:26-alpine` stages. `build` installs with `--ignore-scripts` (the Husky and Git Flow `prepare` step needs git), compiles `dist/` and prunes dev dependencies. `runner` ships `dist/`, `node_modules` and `package.json` as the `node` user with a `/health` `HEALTHCHECK`.

```mermaid
flowchart LR
    subgraph BUILD["🏗️ build · node:26-alpine"]
        direction TB
        B1["package.json + package-lock.json"]:::b --> B2["npm clean-install --ignore-scripts"]:::b
        B2 --> B3["COPY . ."]:::b --> B4["npm run tsc:build"]:::b --> B5["npm prune --omit=dev"]:::b
    end
    subgraph RUN["🚢 runner · node:26-alpine"]
        direction TB
        R1["dist/ · node_modules/ · package.json"]:::r --> R2["USER node · EXPOSE 4000"]:::r --> R3["HEALTHCHECK GET /health"]:::r --> R4["CMD node dist/server.js"]:::r
    end
    B5 -- "COPY --from=build" --> R1

    classDef b fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef r fill:#dcfce7,stroke:#16a34a,color:#14532d
```

`npm run docker:smoke` builds this image, runs it with no MongoDB and no Redis, and probes it. I run it before I publish a pull request that touches the Dockerfile, and CI runs it on every push.

## 🧪 10. CI

`.github/workflows/ci.yml` runs on every pull request into `main` or `develop` and on every push to them.

```mermaid
flowchart LR
    EV["🔀 PR or push<br/>main · develop"]:::ev --> CO["⬇️ checkout"]:::s --> SU["🧰 setup<br/>Node from .nvmrc · npm clean-install"]:::s --> CH["✅ npm run check"]:::s --> DS["🐳 npm run docker:smoke"]:::s --> OK["🟢 ci / ci"]:::ok

    classDef ev fill:#ede9fe,stroke:#7c3aed,color:#3b0764
    classDef s fill:#e0f2fe,stroke:#0284c7,color:#0c4a6e
    classDef ok fill:#dcfce7,stroke:#16a34a,color:#14532d
```

## 🚀 11. Release

A service's release is a container image. On a `v*` tag, `.github/workflows/release.yml` runs `npm run check`, pushes the `runner` stage to `ghcr.io/<owner>/<repo>:<tag>` and `:latest`, and creates the GitHub Release with generated notes. Rolling it out to servers stays a separate, deliberate step.

This template repository also publishes `@itsaorg/fastify-blueprint` (the init CLI) to npm in the same run. That step runs only when `cli/main.js` exists, so a service made from the template skips it.

```mermaid
sequenceDiagram
    autonumber
    actor Me as 🧑‍💻 maintainer
    participant GH as 🐙 GitHub
    participant WF as 🚀 release.yml
    participant NPM as 📦 npm
    participant GHCR as 🐳 ghcr.io

    Me->>GH: npm run git:tag:version -- --push (v0.1.0 on main)
    GH->>WF: push tag v0.1.0
    WF->>WF: npm clean-install · npm run check
    WF->>NPM: npm run npm:release (template only, cli/ present)
    WF->>GHCR: build-push runner → :v0.1.0 and :latest
    WF->>GH: create GitHub Release v0.1.0 with generated notes
    Me->>WF: npm run gh:run:watch -- release.yml v0.1.0
```

What the release depends on:

| Dependency                 | Where it comes from                                                   |
| :------------------------- | :-------------------------------------------------------------------- |
| `v<version>` tag on `main` | `npm run git:tag:version -- --push`, from the `package.json` version  |
| The version bump           | `npm run changeset:version` on the release branch (Changesets)        |
| `npm run check` passing    | The same gate as CI                                                   |
| `packages: write`          | Granted in `release.yml`; the image is linked to this repo            |
| `id-token: write`          | npm trusted publishing for the template package (`npm run npm:trust`) |
| `contents: write`          | Granted in `release.yml`, for the GitHub Release                      |
| The `runner` stage         | The Dockerfile in this repo                                           |

## 🌿 12. Git Flow

Work starts from an issue, lands on `develop` through a feature pull request with a merge commit, and reaches `main` through a release branch. Only `main` and `develop` stay once work is merged. `main` always holds the latest release, which is what **Use this template** copies.

```mermaid
gitGraph
    commit id: "Initial commit"
    branch develop
    checkout develop
    branch feature/1-fastify-service-template
    checkout feature/1-fastify-service-template
    commit id: "feat: template"
    checkout develop
    merge feature/1-fastify-service-template id: "PR #2"
    branch feature/3-docs-and-release-prep
    checkout feature/3-docs-and-release-prep
    commit id: "docs: diagrams"
    checkout develop
    merge feature/3-docs-and-release-prep id: "PR #4"
    branch release/0.1.0
    checkout release/0.1.0
    commit id: "changeset:version"
    checkout main
    merge release/0.1.0 id: "v0.1.0" tag: "v0.1.0"
    checkout develop
    merge main id: "back-merge"
```

```bash
npm run gf:feature:start -- <issue>-<slug>      # branch off develop, card → 🏗️ In Progress
npm run changeset:add                           # skip only for docs and chores
npm run gf:feature:publish -- --body-file .git/pr-body.md
npm run gf:feature:finish -- --allow-unapproved --pr <n> --merge
npm run gf:release:start -- <x.y.z>             # then npm run changeset:version
npm run gf:release:publish                      # PR into main
npm run gf:release:finish -- --allow-unapproved # after the PR merges
npm run git:tag:version -- --push               # triggers release.yml
npm run gh:run:watch -- release.yml v<x.y.z>    # follow the release run
```

## 📁 13. Layout

```text
cli/                           # the init CLI, exported from ts-blueprint (do not edit)
src/
  server.ts                    # buildServer(): /health, /metrics, /ws, MongoDB, Redis; the process entry
  index.ts                     # re-exports buildServer
tests/
  unit/                        # route tests through app.inject and app.injectWS
  consumer/                    # the package entry and package.json shape
  devenv/                      # blueprint .devenv helper tests
.devenv/
  deps/tsx/watch.mjs           # npm run dev
  tools/docker/smoke/run.mjs   # npm run docker:smoke
  tools/npm/deps/add.mjs       # npm run npm:deps:add
.github/workflows/
  ci.yml                       # check + docker smoke
  release.yml                  # image to ghcr.io + GitHub Release
Dockerfile                     # build → runner, node:26-alpine
```
