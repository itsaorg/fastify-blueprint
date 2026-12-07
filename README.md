<!--
 Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 SPDX-License-Identifier: Apache-2.0
-->

# ⚡ UpDawg Fastify Service Template (`com-udawg-tpl-fastify`)

This is the GitHub template I use to create `com-udawg-auth`, `com-udawg-api`, and `com-udawg-analytics`. `com-udawg-tpl-bot` is cloned from it too. It is derived from [`itsaorg/ts-blueprint`](https://github.com/itsaorg/ts-blueprint) and keeps its `.devenv`, Husky, Changesets, Git Flow scripts and `npm run check`.

The file contents follow `TEMPLATES.md` §5 in `com-udawg-infra`. Read the infra docs in the order its `README.md` gives before changing a service.

---

## 📑 Table of Contents

- [⚡ UpDawg Fastify Service Template (`com-udawg-tpl-fastify`)](#-updawg-fastify-service-template-com-udawg-tpl-fastify)
  - [📑 Table of Contents](#-table-of-contents)
  - [🧱 1. What the Service Has](#-1-what-the-service-has)
  - [🌱 2. Creating a Service From It](#-2-creating-a-service-from-it)
  - [⚙️ 3. Environment](#️-3-environment)
  - [🧭 4. Scripts](#-4-scripts)
  - [🐳 5. Image and Release](#-5-image-and-release)
  - [📁 6. Layout](#-6-layout)

---

## 🧱 1. What the Service Has

| Route          | What it does                                                                     |
| :------------- | :------------------------------------------------------------------------------- |
| `GET /health`  | `{ "ok": true }`. The Docker `HEALTHCHECK` and Swarm use it.                     |
| `GET /metrics` | Prometheus text from `prom-client` default metrics. Prometheus scrapes it.       |
| `GET /ws`      | A WebSocket route (`@fastify/websocket`) that echoes each message, as a starter. |

`buildServer()` in `src/server.ts` also creates:

- **MongoDB** (`app.mongo`): a `MongoClient` when `MONGO_URL` is set, otherwise `null`. Auth, the API and analytics set it; a channel adapter leaves it unset.
- **Redis** (`app.redis`): an `ioredis` client that connects on its first command.

Nothing connects at build time, so the tests and the Docker smoke run need neither database. `SIGINT` and `SIGTERM` close the app, which closes both clients, so a Swarm rolling update stops cleanly.

## 🌱 2. Creating a Service From It

1. On GitHub, **Use this template** → owner `UdawgOrg`, name `com-udawg-<service>`, private.
2. Clone it into `com.udawg/`, then `npm run setup`.
3. Set `name`, `description`, `repository`, `bugs` and `homepage` in `package.json`, the title in `.github/CITATION.cff` and `NOTICE`, and the `## 🎯 This Repository` section in `.claude/CLAUDE.md`.
4. Set the port the service owns (`auth` 4000, `api` 4001, `telegram-bot` 4002, `analytics` 4003) in `PORT` and in the Dockerfile `EXPOSE` and `HEALTHCHECK`.
5. Each service writes only its own database: `auth` → `auth`, `api` → `platform`, `analytics` → `analytics`.

## ⚙️ 3. Environment

| Variable    | Default                  | Notes                                                             |
| :---------- | :----------------------- | :---------------------------------------------------------------- |
| `PORT`      | `4000`                   | The listen port. The server binds `0.0.0.0`.                      |
| `MONGO_URL` | unset                    | `mongodb://<role>:<password>@<host>:27017/<db>?authSource=admin`. |
| `REDIS_URL` | `redis://127.0.0.1:6379` | Redis on `com-udawg-data-vps-1` in production.                    |

Amounts never pass through a JavaScript `number`: `bigint` in code, decimal strings in JSON and MongoDB. The service never holds a signing key.

## 🧭 4. Scripts

Every command runs through `npm run`. The blueprint scripts are kept; these are the ones this template adds:

| Script                                      | What it does                                                                                                           |
| :------------------------------------------ | :--------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                               | Runs `src/server.ts` under `tsx watch`.                                                                                |
| `npm start`                                 | Runs the built `dist/server.js`.                                                                                       |
| `npm run docker:smoke`                      | Builds the image, runs it as `udawg-smoke`, checks `/health` and `/metrics`, and removes it. `-- --keep` leaves it up. |
| `npm run npm:deps:add -- <pkg...>`          | Adds dependencies (`-- --save-dev <pkg...>` for dev ones) without typing `npm install`.                                |
| `npm run gh:project:status -- <n> <column>` | Moves an issue card on the UpDawg roadmap board. `gf:feature:start` and `gf:bugfix:start` call it.                     |

`npm run check` is the gate CI runs: `tsc:typecheck`, `prettier:check`, `eslint:lint`, `layout:check`, `vitest:run`, `tsc:build`. CI then runs `npm run docker:smoke`.

## 🐳 5. Image and Release

The Dockerfile is two `node:26-alpine` stages: `build` compiles `dist/` and prunes dev dependencies, and `runner` ships `dist/`, `node_modules` and `package.json` as the `node` user with a `/health` `HEALTHCHECK`.

On a `v*` tag, `.github/workflows/release.yml` runs `npm run check`, pushes the `runner` stage to `ghcr.io/udawgorg/<repo>:<tag>` and `:latest`, and creates the GitHub Release. A service is private and is never published to npm. The rollout is `npm run deploy:service -- <service> <vX.Y.Z>` in `com-udawg-infra`.

CI and release run in this repo for now. They move to the `reusable-ci.yml` and `reusable-release.yml` workflows in `com-udawg-infra` once those exist.

## 📁 6. Layout

```text
src/
  server.ts        # buildServer(): /health, /metrics, /ws, MongoDB, Redis; the process entry
  index.ts         # re-exports buildServer
tests/
  unit/            # route tests through app.inject and app.injectWS
  consumer/        # the package entry and package.json shape
.devenv/
  deps/tsx/watch.mjs           # npm run dev
  tools/docker/smoke/run.mjs   # npm run docker:smoke
  tools/npm/deps/add.mjs       # npm run npm:deps:add
Dockerfile         # build → runner, node:26-alpine
```
