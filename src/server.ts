/** ==============================================================
 * ⚡ Fastify service
 * ---------------------------------------------------------------
 * The service every backend made from this blueprint starts as: GET /health,
 * GET /metrics (Prometheus), a WebSocket route on /ws, an
 * optional MongoDB client (set MONGO_URL with authSource=admin;
 * channel adapters leave it unset), and a Redis client.
 *
 * HOW TO RUN:
 *   npm run dev
 *   npm run tsc:build && npm start
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * Author: Astitv Singh <https://github.com/astitvsingh>
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import Fastify, { type FastifyInstance } from "fastify";
import websocket from "@fastify/websocket";
import { Registry, collectDefaultMetrics } from "prom-client";
import { MongoClient } from "mongodb";
import { Redis } from "ioredis";
import { pathToFileURL } from "node:url";

declare module "fastify" {
  // Module augmentation: routes reach the shared clients as app.mongo and app.redis.
  interface FastifyInstance {
    /** The MongoDB client, or `null` when MONGO_URL is unset (channel adapters). */
    mongo: MongoClient | null;
    /** The Redis client. It connects on the first command. */
    redis: Redis;
  }
}

const registry = new Registry();
collectDefaultMetrics({ register: registry });

/**
 * Builds the Fastify app with its health, metrics and WebSocket routes.
 *
 * Nothing connects at build time: MongoDB and Redis connect on first use, so
 * tests and the Docker smoke run need neither.
 *
 * @returns The ready-to-listen Fastify instance.
 *
 * @example
 * ```ts
 * const app = await buildServer();
 * await app.listen({ port: 4000, host: "0.0.0.0" });
 * ```
 */
export async function buildServer(): Promise<FastifyInstance> {
  const app = Fastify({ logger: true });
  await app.register(websocket);
  const mongoUrl = process.env.MONGO_URL;
  const mongo = mongoUrl ? new MongoClient(mongoUrl) : null;
  const redis = new Redis(process.env.REDIS_URL ?? "redis://127.0.0.1:6379", {
    lazyConnect: true,
  });
  redis.on("error", (error: Error) => {
    app.log.error({ err: error }, "redis error");
  });
  app.decorate("mongo", mongo);
  app.decorate("redis", redis);
  app.addHook("onClose", async () => {
    await mongo?.close();
    redis.disconnect();
  });
  app.get("/ws", { websocket: true }, (socket) => {
    socket.on("message", (raw) => {
      socket.send(raw);
    });
  });
  app.get("/health", () => ({ ok: true }));
  app.get("/metrics", async (_req, reply) => {
    reply.header("content-type", registry.contentType);
    return registry.metrics();
  });
  return app;
}

const entry = process.argv[1];
if (entry !== undefined && import.meta.url === pathToFileURL(entry).href) {
  const app = await buildServer();
  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.once(signal, () => {
      void app.close().then(() => process.exit(0));
    });
  }
  await app.listen({ port: Number(process.env.PORT ?? 4000), host: "0.0.0.0" });
}
