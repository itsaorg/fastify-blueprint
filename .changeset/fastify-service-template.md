---
"com-udawg-tpl-fastify": minor
---

I add the Fastify service template: `/health`, Prometheus `/metrics`, a `/ws` WebSocket route, an optional MongoDB client and a lazy Redis client, the multi-stage `node:26-alpine` Dockerfile with `npm run docker:smoke`, and a release workflow that pushes the image to ghcr.io.
