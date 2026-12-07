# =============================================================================
# 🐳 Dockerfile — multi-stage node:26-alpine service image
# =============================================================================
# 📌 Purpose: build dist/ with dev dependencies, then ship only dist/, the
#    production node_modules and package.json, running as the node user.
# ▶️ Example: npm run docker:smoke
# Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
# SPDX-License-Identifier: Apache-2.0
# =============================================================================

FROM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm clean-install --ignore-scripts
COPY . .
RUN npm run tsc:build && npm prune --omit=dev

FROM node:26-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./
USER node
EXPOSE 4000
HEALTHCHECK CMD wget -qO- http://127.0.0.1:4000/health || exit 1
CMD ["node", "dist/server.js"]
