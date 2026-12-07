/** ==============================================================
 * 🧪 Server routes
 * ---------------------------------------------------------------
 * Injects requests into buildServer: /health, /metrics and the
 * /ws echo. Needs no MongoDB, Redis or open port.
 *
 * HOW TO RUN:
 *   npm run vitest:run
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * Author: Astitv Singh <https://github.com/astitvsingh>
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { buildServer } from "../../src/server.js";

describe("buildServer", () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    delete process.env.MONGO_URL;
    app = await buildServer();
    await app.ready();
  });

  afterEach(async () => {
    await app.close();
  });

  it("answers GET /health with ok", async () => {
    const response = await app.inject({ method: "GET", url: "/health" });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ ok: true });
  });

  it("serves Prometheus metrics on GET /metrics", async () => {
    const response = await app.inject({ method: "GET", url: "/metrics" });
    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toContain("text/plain");
    expect(response.body).toContain("process_cpu_user_seconds_total");
  });

  it("leaves MongoDB unset without MONGO_URL and never connects Redis at build time", () => {
    expect(app.mongo).toBeNull();
    expect(app.redis.status).toBe("wait");
  });

  it("echoes WebSocket messages on /ws", async () => {
    const socket = await app.injectWS("/ws");
    const echoed = new Promise<string>((resolve) => {
      socket.once("message", (data: Buffer) => {
        resolve(data.toString());
      });
    });
    socket.send("ping");
    await expect(echoed).resolves.toBe("ping");
    socket.terminate();
  });
});
