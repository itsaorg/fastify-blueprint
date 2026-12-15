#!/usr/bin/env node

/** ==============================================================
 * 🐳 Docker smoke test
 * ---------------------------------------------------------------
 * Builds the multi-stage node:26-alpine image as blueprint-smoke,
 * runs it detached (visible in Docker Desktop), waits for
 * GET /health to answer { ok: true }, checks that GET /metrics
 * serves Prometheus text, then removes the container. The
 * container gets no MongoDB or Redis, so the check proves the
 * image boots on its own. Fails non-zero on any step.
 *
 * HOW TO RUN:
 *   npm run docker:smoke
 *   npm run docker:smoke -- --keep     (leave the container up)
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * Author: Astitv Singh <https://github.com/astitvsingh>
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * npm script `docker:smoke` — build, boot and probe the image.
 *
 * @module docker-smoke
 */

/* global fetch, AbortSignal */

import { spawnSync } from "node:child_process";
import {
  boxBanner,
  boxDone,
  forwardedArgs,
  logError,
  logGo,
  logOk,
  repoRoot,
  sleep,
} from "../../../lib/tool-lib.mjs";

const NAME = "blueprint-smoke";
const PORT = process.env.SMOKE_PORT ?? "4000";
const BASE = `http://127.0.0.1:${PORT}`;
const keep = forwardedArgs().includes("--keep");

const docker = (args, stdio = "inherit") =>
  spawnSync("docker", args, { cwd: repoRoot, stdio }).status ?? 1;

const fail = (message) => {
  logError(message);
  spawnSync("docker", ["logs", NAME], { stdio: "inherit" });
  docker(["rm", "-f", NAME], "ignore");
  process.exit(1);
};

boxBanner(`▶️  docker:smoke — ${NAME} on ${BASE}`);
if (docker(["info"], "ignore") !== 0) {
  logError("Docker is not running. Start Docker Desktop and try again.");
  process.exit(1);
}
docker(["rm", "-f", NAME], "ignore");

logGo(`docker build -t ${NAME} .`);
if (docker(["build", "-t", NAME, "."]) !== 0) {
  fail("docker build failed");
}

logGo(`docker run -d --name ${NAME} -p ${PORT}:4000 ${NAME}`);
if (docker(["run", "-d", "--name", NAME, "-p", `${PORT}:4000`, NAME]) !== 0) {
  fail("docker run failed");
}

let health = null;
for (let attempt = 0; attempt < 30 && health === null; attempt += 1) {
  try {
    const response = await fetch(`${BASE}/health`, { signal: AbortSignal.timeout(1000) });
    if (response.ok) {
      health = await response.json();
    }
  } catch {
    // The server is still starting; try again below.
  }
  if (health === null) {
    await sleep(500);
  }
}
if (health?.ok !== true) {
  fail(`GET /health did not answer { ok: true } (got ${JSON.stringify(health)})`);
}
logOk("GET /health → { ok: true }");

const metrics = await fetch(`${BASE}/metrics`).catch(() => null);
const text = metrics?.ok ? await metrics.text() : "";
if (!text.includes("process_cpu_user_seconds_total")) {
  fail("GET /metrics did not serve the default Prometheus metrics");
}
logOk("GET /metrics → Prometheus text");

if (keep) {
  logOk(`left ${NAME} running on ${BASE}; the next npm run docker:smoke replaces it`);
} else {
  docker(["rm", "-f", NAME], "ignore");
}
boxDone("docker:smoke");
