<!--
 Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 SPDX-License-Identifier: Apache-2.0
-->

# ⚡ UpDawg Fastify Service Template (`com-udawg-tpl-fastify`)

This is the GitHub template I use to create `com-udawg-auth`, `com-udawg-api`, and `com-udawg-analytics`. `com-udawg-tpl-bot-telegram` is cloned from it too. It is derived from [`itsaorg/ts-blueprint`](https://github.com/itsaorg/ts-blueprint) and keeps its `.devenv`, Husky, Changesets, Git Flow scripts and `npm run check`.

The file contents follow `manuals/TEMPLATES.md` §5 in `com-udawg-infra`. I read the infra docs in the order its `README.md` gives before I change a service.

---

## 📑 Table of Contents

- [⚡ UpDawg Fastify Service Template (`com-udawg-tpl-fastify`)](#-updawg-fastify-service-template-com-udawg-tpl-fastify)
  - [📑 Table of Contents](#-table-of-contents)
  - [🌳 1. Where the Template Sits](#-1-where-the-template-sits)
  - [🗺️ 2. Where Its Services Run](#️-2-where-its-services-run)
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

## 🌳 1. Where the Template Sits

Every UpDawg backend starts here. The blueprint gives the tooling, this template adds the service, and each service repo adds its own routes and database.

```mermaid
flowchart LR
    BP["📦 itsaorg/ts-blueprint<br/>.devenv · Husky · Changesets · Git Flow"]:::blueprint
    TPL["⚡ com-udawg-tpl-fastify<br/>health · metrics · ws · Mongo · Redis"]:::template
    BOT["🤖 com-udawg-tpl-bot-telegram<br/>grammY adapter, no database"]:::template
    AUTH["🔐 com-udawg-auth<br/>:4000 · db auth"]:::service
    API["⚙️ com-udawg-api<br/>:4001 · db platform"]:::service
    ANA["📈 com-udawg-analytics<br/>:4003 · db analytics"]:::service
    TG["💬 com-udawg-telegram-bot<br/>:4002 · Redis only"]:::service

    BP --> TPL
    TPL --> AUTH
    TPL --> API
    TPL --> ANA
    TPL --> BOT
    BOT --> TG

    classDef blueprint fill:#ede9fe,stroke:#7c3aed,color:#3b0764
    classDef template fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef service fill:#dcfce7,stroke:#16a34a,color:#14532d
```

| Repo                     | Port   | Database    | Writes                                    |
| :----------------------- | :----- | :---------- | :---------------------------------------- |
| `com-udawg-auth`         | `4000` | `auth`      | `users`, `identityLinks`, `sessions`      |
| `com-udawg-api`          | `4001` | `platform`  | platform data; reads `legacy` and `auth`  |
| `com-udawg-telegram-bot` | `4002` | none        | Redis dialog keys only                    |
| `com-udawg-analytics`    | `4003` | `analytics` | sessions, pageviews, events, daily totals |

## 🗺️ 2. Where Its Services Run

Services from this template run as Docker Swarm services. Auth, the API and the Telegram adapter run on the core droplet; analytics runs on the monitor droplet. MongoDB and Redis live on the data droplet, and Cloudflare sits in front of NGINX on the edge droplet.

```mermaid
flowchart TB
    CF["☁️ Cloudflare WAF · Zero Trust"]:::edge
    subgraph EDGE["com-udawg-edge-vps-1"]
        NGX["🌐 NGINX"]:::edge
    end
    subgraph CORE["com-udawg-core-vps-1 · Swarm manager"]
        AUTH["🔐 auth :4000"]:::service
        API["⚙️ api :4001"]:::service
        TG["💬 telegram-bot :4002"]:::service
    end
    subgraph MON["com-udawg-monitor-vps-1"]
        ANA["📈 analytics :4003"]:::service
        PROM["📊 Prometheus"]:::monitor
    end
    subgraph DATA["com-udawg-data-vps-1"]
        MDB[("🍃 mongo:7 --auth<br/>auth · platform · analytics · legacy")]:::data
        RDS[("🟥 redis:7-alpine")]:::data
    end

    CF --> NGX
    NGX --> AUTH & API & TG & ANA
    AUTH & API & ANA --> MDB
    AUTH & API & TG & ANA --> RDS
    PROM -. "GET /metrics" .-> AUTH & API & TG & ANA

    classDef edge fill:#e0f2fe,stroke:#0284c7,color:#0c4a6e
    classDef service fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef monitor fill:#fce7f3,stroke:#db2777,color:#831843
    classDef data fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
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
    R --> K["🗝️ No signing key on the server.<br/>Unsigned transactions via @udawgorg/contracts"]:::key
    R --> DB["🍃 Each service writes only<br/>its own database"]:::data
    R --> H["🩺 /health and /metrics<br/>stay on every service"]:::ops
    R --> N["🙈 analytics stores no IP<br/>and sets no cookie"]:::privacy

    classDef core fill:#1e293b,stroke:#0f172a,color:#f8fafc
    classDef money fill:#fef9c3,stroke:#ca8a04,color:#713f12
    classDef key fill:#ede9fe,stroke:#7c3aed,color:#3b0764
    classDef data fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    classDef ops fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef privacy fill:#e0f2fe,stroke:#0284c7,color:#0c4a6e
```

- A route that returns an amount never returns a JavaScript `number`. UDAWG raw balances reach about 2.4 × 10²⁶, past what a `number` holds exactly.
- The platform is non-custodial (D2). Wallet actions are built unsigned and signed in the user's wallet.

## 🌱 6. Creating a Service From It

```mermaid
flowchart TD
    A["1️⃣ Use this template<br/>owner UdawgOrg · com-udawg-&lt;service&gt; · private"]:::step --> B["2️⃣ Clone into com.udawg/<br/>npm run setup"]:::step
    B --> C["3️⃣ Rename: package.json, CITATION.cff,<br/>NOTICE, .claude/CLAUDE.md section"]:::step
    C --> D["4️⃣ Set the port in PORT,<br/>Dockerfile EXPOSE and HEALTHCHECK"]:::step
    D --> E["5️⃣ Point MONGO_URL at the service's<br/>own database, or leave it unset"]:::step
    E --> F["✅ npm run check · npm run docker:smoke"]:::done

    classDef step fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef done fill:#dcfce7,stroke:#16a34a,color:#14532d
```

1. On GitHub, **Use this template** → owner `UdawgOrg`, name `com-udawg-<service>`, private. `main` holds the latest release.
2. Clone it into `com.udawg/`, then `npm run setup`.
3. Set `name`, `description`, `repository`, `bugs` and `homepage` in `package.json`, the title in `.github/CITATION.cff` and `NOTICE`, and the `## 🎯 This Repository` section in `.claude/CLAUDE.md`.
4. Set the port the service owns (`auth` 4000, `api` 4001, `telegram-bot` 4002, `analytics` 4003) in `PORT` and in the Dockerfile `EXPOSE` and `HEALTHCHECK`.
5. Each service writes only its own database: `auth` → `auth`, `api` → `platform`, `analytics` → `analytics`.

## ⚙️ 7. Environment

| Variable    | Default                  | Notes                                                             |
| :---------- | :----------------------- | :---------------------------------------------------------------- |
| `PORT`      | `4000`                   | The listen port. The server binds `0.0.0.0`.                      |
| `MONGO_URL` | unset                    | `mongodb://<role>:<password>@<host>:27017/<db>?authSource=admin`. |
| `REDIS_URL` | `redis://127.0.0.1:6379` | Redis on `com-udawg-data-vps-1` in production.                    |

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

| Script                                                       | What it does                                                                                                           |
| :----------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                                                | Runs `src/server.ts` under `tsx watch`.                                                                                |
| `npm start`                                                  | Runs the built `dist/server.js`.                                                                                       |
| `npm run docker:smoke`                                       | Builds the image, runs it as `udawg-smoke`, checks `/health` and `/metrics`, and removes it. `-- --keep` leaves it up. |
| `npm run npm:deps:add -- <pkg...>`                           | Adds dependencies (`-- --save-dev <pkg...>` for dev ones) without typing `npm install`.                                |
| `npm run gh:project:status -- <n> <column>`                  | Moves an issue card on the UpDawg roadmap board. `gf:feature:start` and `gf:bugfix:start` call it.                     |
| `npm run gh:run:watch -- <workflow> [ref]`                   | Follows the newest run of a workflow, such as `release.yml` for a tag, and fails when the run fails.                   |
| `npm run gh:pr:checks -- <n> [--watch]`                      | Shows a pull request's checks; `--watch` waits for them.                                                               |
| `npm run gh:issue:create`, `gh:pr:edit`, `gh:comment:create` | Issue, pull request and comment helpers, so the GitHub CLI is never typed by hand.                                     |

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

CI and release run in this repo for now. They move to the `reusable-ci.yml` and `reusable-release.yml` workflows in `com-udawg-infra` once those exist.

## 🚀 11. Release

A service is private and is never published to npm. Its release is a container image. On a `v*` tag, `.github/workflows/release.yml` runs `npm run check`, pushes the `runner` stage to `ghcr.io/udawgorg/<repo>:<tag>` and `:latest`, and creates the GitHub Release with generated notes. The Swarm rollout stays a separate, deliberate step in `com-udawg-infra`.

```mermaid
sequenceDiagram
    autonumber
    actor Me as 🧑‍💻 @astitvsingh
    participant GH as 🐙 GitHub
    participant WF as 🚀 release.yml
    participant GHCR as 📦 ghcr.io/udawgorg
    participant SW as 🐳 Swarm (infra)

    Me->>GH: npm run git:tag:version -- --push (v0.1.0 on main)
    GH->>WF: push tag v0.1.0
    WF->>WF: npm clean-install · npm run check
    WF->>GHCR: docker/login-action (GITHUB_TOKEN, packages: write)
    WF->>GHCR: build-push runner → :v0.1.0 and :latest
    WF->>GH: gh release create v0.1.0 --generate-notes
    Me->>WF: npm run gh:run:watch -- release.yml v0.1.0
    Me->>SW: npm run deploy:service -- <service> v0.1.0
    SW->>GHCR: pull :v0.1.0 · rolling update · /health gate
```

What the release depends on:

| Dependency                 | Where it comes from                                                  |
| :------------------------- | :------------------------------------------------------------------- |
| `v<version>` tag on `main` | `npm run git:tag:version -- --push`, from the `package.json` version |
| The version bump           | `npm run changeset:version` on the release branch (Changesets)       |
| `npm run check` passing    | The same gate as CI                                                  |
| `packages: write`          | Granted in `release.yml`; the image is linked to this repo           |
| `contents: write`          | Granted in `release.yml`, for the GitHub Release                     |
| The `runner` stage         | The Dockerfile in this repo                                          |
| The rollout                | `npm run deploy:service` in `com-udawg-infra`, not in this workflow  |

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
