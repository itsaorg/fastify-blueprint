/** ==============================================================
 * 🧪 Public API test
 * ---------------------------------------------------------------
 * The entry exports buildServer only, and package.json points
 * main, types and the root export at the built server.
 *
 * HOW TO RUN:
 *   npm run vitest:run
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * Author: Astitv Singh <https://github.com/astitvsingh>
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import * as api from "../../src/index.js";

const pkg = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")) as {
  main: string;
  private: boolean;
  exports: Record<string, unknown>;
  scripts: Record<string, string>;
};

describe("public API", () => {
  it("exports buildServer only", () => {
    expect(Object.keys(api)).toEqual(["buildServer"]);
    expect(typeof api.buildServer).toBe("function");
  });

  it("starts from dist/server.js and stays private", () => {
    expect(pkg.main).toBe("dist/server.js");
    expect(Object.keys(pkg.exports)).toEqual(["."]);
    expect(pkg.private).toBe(true);
    expect(pkg.scripts.start).toBe("node dist/server.js");
  });
});
