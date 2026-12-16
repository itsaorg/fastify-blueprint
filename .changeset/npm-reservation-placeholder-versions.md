---
"@itsaorg/fastify-blueprint": minor
---

I made `npm run npm:publish:local` always reserve the package name with `0.0.0` (or a `0.0.0-<tag>` from `--version`), whatever `package.json` says, and restore `package.json` afterwards, so the real version stays for the release workflow with provenance. `npm run npm:deprecate:reservation` now takes several versions and defaults to `0.0.0` and `0.0.0-stage`.
