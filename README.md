<!--
 Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 SPDX-License-Identifier: Apache-2.0
-->

# ⚡ Fastify Service Blueprint (`@itsaorg/fastify-blueprint`)

[![CI](https://github.com/itsaorg/fastify-blueprint/actions/workflows/ci.yml/badge.svg)](https://github.com/itsaorg/fastify-blueprint/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@itsaorg/fastify-blueprint.svg)](https://www.npmjs.com/package/@itsaorg/fastify-blueprint)
[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-26-brightgreen.svg)](https://nodejs.org/)

Start a production-ready TypeScript [Fastify](https://fastify.dev/) service with one command. It comes with `/health`, Prometheus `/metrics`, a WebSocket route, optional MongoDB and Redis clients, graceful shutdown, a small two-stage Docker image, and the full [`@itsaorg/ts-blueprint`](https://github.com/itsaorg/ts-blueprint) toolchain: strict TypeScript, ESLint, Prettier, Vitest, Husky, Changesets, Git Flow scripts and CI.

---

## 📑 Table of Contents

- [⚡ Fastify Service Blueprint (`@itsaorg/fastify-blueprint`)](#-fastify-service-blueprint-itsaorgfastify-blueprint)
  - [📑 Table of Contents](#-table-of-contents)
  - [📋 1. Requirements](#-1-requirements)
  - [🚀 2. Quick Start](#-2-quick-start)
  - [🧰 3. Init CLI Options](#-3-init-cli-options)
  - [🧱 4. What Your Service Has](#-4-what-your-service-has)
  - [🔌 5. Clients and Shutdown](#-5-clients-and-shutdown)
  - [⚙️ 6. Environment](#️-6-environment)
  - [⌨️ 7. Everyday Commands](#️-7-everyday-commands)
  - [🐳 8. The Docker Image](#-8-the-docker-image)
  - [🚢 9. Releasing Your Service](#-9-releasing-your-service)
  - [🔒 10. Good Practices Built In](#-10-good-practices-built-in)
  - [🏗️ 11. Or Use It as a GitHub Template](#️-11-or-use-it-as-a-github-template)
  - [📁 12. Layout](#-12-layout)
  - [🙋 13. Help](#-13-help)
  - [🤝 14. Contributing](#-14-contributing)
  - [📄 15. License](#-15-license)

---

## 📋 1. Requirements

- Node.js 26 and npm
- Git
- Docker, for the image and `npm run docker:smoke`
- Git Flow AVH, if you want the branch scripts (`npm run gf:*`)

On Windows, use Git Bash.

## 🚀 2. Quick Start

```bash
npx @itsaorg/fastify-blueprint init my-service
cd my-service
npm run dev
```

The CLI asks for the package name, description, author and GitHub repository (press Enter for each default). It copies this blueprint at the tag that matches the CLI's version, gives the new project its identity, starts a git repository with `main` and `develop`, and runs `npm run setup`. Then `npm run dev` serves on <http://localhost:4000>:

```bash
curl http://localhost:4000/health     # {"ok":true}
curl http://localhost:4000/metrics    # Prometheus text
```

```mermaid
flowchart LR
    A["🧑 npx @itsaorg/fastify-blueprint init my-service"]:::step --> B["❓ name · description · author · repo"]:::step
    B --> C["📄 copy files · set identity"]:::step --> D["🌿 git: main + develop"]:::step --> E["🧰 npm run setup"]:::step --> F["▶️ npm run dev"]:::done

    classDef step fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef done fill:#dcfce7,stroke:#16a34a,color:#14532d
```

Your service is private: its `package.json` gets `"private": true`, and it is released as a container image, not an npm package.

## 🧰 3. Init CLI Options

| Option                          | What it does                                        |
| :------------------------------ | :-------------------------------------------------- |
| `-y`, `--yes`                   | Takes every default and asks nothing.               |
| `--name`, `--description`       | Sets the package name and description.              |
| `--author`, `--repo <o/r>`      | Sets the author and the GitHub repository.          |
| `--dry-run`                     | Shows what it would do and writes nothing.          |
| `--force`                       | Replaces files that differ from the blueprint.      |
| `--no-git`, `--no-install`      | Skips the git repository or `npm run setup`.        |
| `--ref <tag>`, `--source <dir>` | Uses another tag, or a local copy of the blueprint. |
| `-h`, `--help`                  | Lists every option.                                 |

Running it again in the same folder is safe: files that already match are skipped, and files you changed are kept unless you pass `--force`.

## 🧱 4. What Your Service Has

| Route          | What it does                                                                     |
| :------------- | :------------------------------------------------------------------------------- |
| `GET /health`  | Returns `{ "ok": true }`. The Docker `HEALTHCHECK` uses it.                      |
| `GET /metrics` | Prometheus text from the `prom-client` default metrics.                          |
| `GET /ws`      | A WebSocket route (`@fastify/websocket`) that echoes each message, as a starter. |

Add your own routes in `src/server.ts`, next to these.

```mermaid
sequenceDiagram
    autonumber
    participant D as 🐳 Docker
    participant P as 📊 Prometheus
    participant C as 🧑 Client
    participant S as ⚡ Your service

    D->>S: GET /health
    S-->>D: 200 { "ok": true }
    P->>S: GET /metrics
    S-->>P: 200 text/plain
    C->>S: GET /ws (Upgrade: websocket)
    S-->>C: 101 Switching Protocols
    C->>S: "ping"
    S-->>C: "ping"
```

## 🔌 5. Clients and Shutdown

`buildServer()` in `src/server.ts` creates two shared clients and puts them on the app:

- **MongoDB** (`app.mongo`): a `MongoClient` when `MONGO_URL` is set, otherwise `null`.
- **Redis** (`app.redis`): an `ioredis` client that connects on its first command.

Nothing connects at start-up, so the tests and the Docker smoke run need neither database. `SIGINT` and `SIGTERM` close the app and both clients, so a rolling update stops cleanly.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Built: buildServer()
    Built --> Listening: app.listen(PORT, 0.0.0.0)
    Listening --> Connected: first Mongo / Redis use
    Connected --> Closing: SIGTERM · SIGINT
    Listening --> Closing: SIGTERM · SIGINT
    Closing --> [*]: mongo.close() · redis.disconnect()
```

## ⚙️ 6. Environment

| Variable    | Default                  | Notes                                                             |
| :---------- | :----------------------- | :---------------------------------------------------------------- |
| `PORT`      | `4000`                   | The listen port. The server binds `0.0.0.0`.                      |
| `MONGO_URL` | unset                    | `mongodb://<user>:<password>@<host>:27017/<db>?authSource=admin`. |
| `REDIS_URL` | `redis://127.0.0.1:6379` | The Redis server.                                                 |

## ⌨️ 7. Everyday Commands

| Command                              | What it does                                                                  |
| :----------------------------------- | :---------------------------------------------------------------------------- |
| `npm run dev`                        | Runs `src/server.ts` and restarts on every change.                            |
| `npm run tsc:build` then `npm start` | Builds `dist/` and runs it.                                                   |
| `npm run check`                      | The full gate CI runs: typecheck, format, lint, layout, tests, build.         |
| `npm run vitest:run`                 | Runs the tests.                                                               |
| `npm run docker:smoke`               | Builds the image, starts it, checks `/health` and `/metrics`, and removes it. |
| `npm run npm:deps:add -- <pkg>`      | Adds a dependency (`-- --save-dev <pkg>` for a dev one).                      |

Every tool runs through `npm run`. Your project's `.github/CONTRIBUTING.md` lists every script and the branch and release flow.

## 🐳 8. The Docker Image

The Dockerfile has two `node:26-alpine` stages. `build` installs, compiles `dist/` and drops the dev dependencies. `runner` ships only `dist/`, `node_modules` and `package.json`, runs as the `node` user, and has a `/health` `HEALTHCHECK`.

```mermaid
flowchart LR
    subgraph BUILD["🏗️ build"]
        direction TB
        B1["npm clean-install"]:::b --> B2["npm run tsc:build"]:::b --> B3["npm prune --omit=dev"]:::b
    end
    subgraph RUN["🚢 runner"]
        direction TB
        R1["dist/ · node_modules/ · package.json"]:::r --> R2["USER node · EXPOSE 4000"]:::r --> R3["CMD node dist/server.js"]:::r
    end
    B3 -- "COPY --from=build" --> R1

    classDef b fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef r fill:#dcfce7,stroke:#16a34a,color:#14532d
```

If your service uses another port, change `PORT`, `EXPOSE` and the `HEALTHCHECK` together.

## 🚢 9. Releasing Your Service

A `v*` tag on `main` runs `.github/workflows/release.yml`. It runs `npm run check`, pushes the image to `ghcr.io/<owner>/<repo>:<tag>` and `:latest`, and creates the GitHub Release with generated notes.

```bash
npm run gf:release:start -- 1.0.0
npm run changeset:version
npm run gf:release:publish
npm run gf:release:finish
npm run git:tag:version -- --push
```

Deploying the image to your servers stays a separate step that you choose.

## 🔒 10. Good Practices Built In

- **Health and metrics** stay on every service, so orchestration and monitoring work from day one.
- **Large numbers:** if your service returns token or money amounts, keep them as `bigint` in code and decimal strings in JSON. A JavaScript `number` is exact only up to 2⁵³.
- **No secrets in the image:** configuration comes from the environment at run time.
- **Clean shutdown** on `SIGTERM`, so a rolling update never cuts a request.

## 🏗️ 11. Or Use It as a GitHub Template

1. Open [itsaorg/fastify-blueprint](https://github.com/itsaorg/fastify-blueprint), click **Use this template**, tick **Include all branches**, and create a private repository.
2. Clone it and run `npm run setup`.
3. In `package.json`, set `name`, `description`, `repository`, `bugs` and `homepage`, set `"private": true`, and remove `bin`, `publishConfig` and `blueprint`. Delete the `cli/` folder.
4. Set the title in `NOTICE` and `.github/CITATION.cff`.

The init CLI does all of this for you, so it is the shorter path.

## 📁 12. Layout

```text
src/
  server.ts                    # buildServer(): routes, MongoDB, Redis; the process entry
  index.ts                     # re-exports buildServer
tests/
  unit/                        # route tests through app.inject and app.injectWS
  consumer/                    # the package entry and package.json shape
.devenv/                       # the scripts behind every npm run command
.github/workflows/
  ci.yml                       # check + docker smoke on every push and pull request
  release.yml                  # image to ghcr.io + GitHub Release on a v* tag
Dockerfile                     # build → runner, node:26-alpine
```

## 🙋 13. Help

- [How-to guides](.github/HOW-TO.md)
- [Support](.github/SUPPORT.md)
- [Security policy](.github/SECURITY.md)

## 🤝 14. Contributing

See [CONTRIBUTING](.github/CONTRIBUTING.md).

## 📄 15. License

[Apache-2.0](LICENSE). Please follow the [Code of Conduct](.github/CODE_OF_CONDUCT.md).
