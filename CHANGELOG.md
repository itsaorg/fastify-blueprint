# Changelog

## 0.1.1

### Patch Changes

- f762fdd: Add npm run gf:release:backmerge to merge main back into develop after a release
- 9e9622d: I add `npm run gh:run:watch` to follow a workflow run such as `release.yml`, bring over the `gh:pr:checks`, `gh:pr:edit`, `gh:comment:create` and `gh:issue:*` scripts from `com-udawg-infra`, and add every issue form to the Master Roadmap board.

## 0.1.0

### Minor Changes

- 04f80cd: I add the Fastify service template: `/health`, Prometheus `/metrics`, a `/ws` WebSocket route, an optional MongoDB client and a lazy Redis client, the multi-stage `node:26-alpine` Dockerfile with `npm run docker:smoke`, and a release workflow that pushes the image to ghcr.io.

### Patch Changes

- 074dccd: I set `engines.node` to `>=26.0.0 <27.0.0` and `packageManager` to `npm@11.6.2`, and document every part of the template with diagrams: where it sits, its routes and clients, the scripts, the image, CI, the release path and Git Flow.
