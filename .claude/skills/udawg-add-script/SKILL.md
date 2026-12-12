---
name: udawg-add-script
description: How to add a missing `npm run` / `.devenv` script to a com-udawg-* repo (manuals/KT.md §2.6) before running a command that no script covers. Use whenever a task needs a raw tool command (git, gh, docker, hardhat, the TRON node, any CLI) that has no script yet.
---

<!--
Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
SPDX-License-Identifier: Apache-2.0
-->

# Adding a missing script

The script-first rule means I never type the raw command. I add a script, ship it, then use it.

## Steps

1. **Check first.** `package.json` `scripts` and `.devenv/` may already cover it under another name. `manuals/KT.md` §2 lists every script.
2. **Place it** at `.devenv/<deps|tools|utils>/<area>/<topic>/<action>.mjs`. `deps/` wraps an npm dependency, `tools/` wraps an outside tool, `utils/` is a plain helper.
3. **Write it** from the template below, matching a sibling script's style.
4. **Register it** in `package.json`: `"<area>:<topic>:<action>": "node .devenv/<path>.mjs"`.
5. **Document it** in the matching `manuals/KT.md` §2 table, and in `manuals/TEMPLATES.md` §2 when every repo shares it.
6. **Ship it** with the `udawg-git-flow` skill: issue, `gf:feature:start`, `npm run check`, PR. Until it merges, I use it on that branch only.

The `udawg-script-author` agent can do steps 2 to 5.

## Template

```js
#!/usr/bin/env node

/** ==============================================================
 * <emoji> <Title>
 * ---------------------------------------------------------------
 * <What it does, in one to three lines. What it never does.>
 *
 * HOW TO RUN:
 *   npm run <area>:<topic>:<action> -- <args>
 *   node .devenv/<deps|tools|utils>/<area>/<topic>/<action>.mjs <args>
 *
 * ---------------------------------------------------------------
 * Copyright 2026 Astitv Singh <https://github.com/astitvsingh>.
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

import {
  boxBanner,
  boxDone,
  forwardedArgs,
  logError,
  logGo,
  logOk,
  run,
} from "../../../lib/tool-lib.mjs";

const args = forwardedArgs();
boxBanner("<emoji> <title>");
try {
  const command = `<tool> ${args.map((arg) => JSON.stringify(arg)).join(" ")}`;
  logGo(command);
  run(command);
  logOk("<done message>");
  boxDone("<title>");
} catch (error) {
  logError(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
```

The import depth (`../../../lib/`) follows the folder depth; I copy it from a sibling.
