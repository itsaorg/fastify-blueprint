---
"@itsaorg/fastify-blueprint": minor
---

I turned the template into the generic `@itsaorg/fastify-blueprint`. It has itsaorg names and links, no UpDawg workspace rules in `.claude/`, and no project board settings. It uses the uniform ts-blueprint issue forms, PR template and labels, with branch slugs of at most 50 characters. Images go to `ghcr.io/<owner>`. It now ships the ts-blueprint init CLI in `cli/`, so `npx @itsaorg/fastify-blueprint my-service` scaffolds a private service, and the release workflow publishes the template to npm.
