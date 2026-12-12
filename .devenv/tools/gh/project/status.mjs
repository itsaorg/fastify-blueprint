#!/usr/bin/env node

/** ==============================================================
 * 🗂️ Project board status (issue → Status column)
 * ---------------------------------------------------------------
 * Moves an issue's card on the GitHub Project (v2) named in
 * package.json `githubProject` to a Status column. `gf:feature:start`
 * and `gf:bugfix:start` call it with the `start` status, so the
 * card moves to In Progress as soon as the branch exists. The card
 * is added to the project first when it is missing. A GitHub
 * template repository (`com-udawg-tpl-*`) stays off the project, so
 * there it logs a skip.
 *
 * Soft-fails: a missing config, a missing `project` scope, or an
 * unknown column logs a skip and never fails the calling script.
 *
 * HOW TO RUN:
 *   npm run gh:project:status -- 42 start
 *   npm run gh:project:status -- 42 "👀 In Review"
 *
 * package.json:
 *   "githubProject": {
 *     "owner": "UdawgOrg",
 *     "number": 1,
 *     "statusField": "Status",
 *     "statuses": { "start": "🏗️ In Progress" }
 *   }
 *
 * ---------------------------------------------------------------
 * Copyright 2025-2026 © Astitv Singh <https://github.com/astitvsingh>.
 * Author: Astitv Singh <https://github.com/astitvsingh>
 * SPDX-License-Identifier: Apache-2.0
 * ============================================================== */

/**
 * Sets the Status of an issue's project card.
 *
 * @module gh-project-status
 *
 * @example
 * import { setIssueProjectStatus } from "./status.mjs";
 * setIssueProjectStatus(42, "start");
 */

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  boxBanner,
  boxDone,
  forwardedArgs,
  logError,
  logGo,
  logInfo,
  logOk,
  logSkip,
  repoRoot,
  run,
} from "../../../lib/tool-lib.mjs";
import { ghGraphql } from "../../git-flow/utils/dev-links.mjs";

/**
 * Reads `githubProject` from package.json.
 *
 * @returns {{ owner: string, number: number, statusField: string, statuses: Record<string, string> } | null} Config, or null when unset.
 */
export function readProjectConfig() {
  try {
    const pkg = JSON.parse(readFileSync(path.join(repoRoot, "package.json"), "utf8"));
    const cfg = pkg.githubProject;
    if (!cfg || !cfg.owner || !Number.isInteger(cfg.number)) {
      return null;
    }
    return {
      owner: String(cfg.owner),
      number: cfg.number,
      statusField: String(cfg.statusField ?? "Status"),
      statuses: cfg.statuses && typeof cfg.statuses === "object" ? cfg.statuses : {},
    };
  } catch {
    return null;
  }
}

/**
 * Resolves the current repository as owner and name.
 *
 * @returns {{ owner: string, name: string, isTemplate: boolean } | null} Repository, or null.
 */
function currentRepo() {
  try {
    const parsed = JSON.parse(run("gh repo view --json owner,name,isTemplate", { inherit: false }));
    const owner = parsed?.owner?.login;
    const name = parsed?.name;
    return owner && name ? { owner, name, isTemplate: parsed?.isTemplate === true } : null;
  } catch {
    return null;
  }
}

/**
 * Loads the project, its Status field, and the issue's card.
 *
 * @param {ReturnType<typeof readProjectConfig>} cfg - Project config.
 * @param {{ owner: string, name: string }} repo - Repository.
 * @param {number} issueNumber - Issue number.
 * @returns {{ ok: boolean, projectId?: string, fieldId?: string, options?: { id: string, name: string }[], issueId?: string, itemId?: string | null }} Lookup.
 */
function lookup(cfg, repo, issueNumber) {
  for (const ownerType of ["organization", "user"]) {
    const result = ghGraphql(
      `query($owner: String!, $number: Int!, $field: String!, $repoOwner: String!, $repo: String!, $issue: Int!) {
        owner: ${ownerType}(login: $owner) {
          projectV2(number: $number) {
            id
            field(name: $field) { ... on ProjectV2SingleSelectField { id options { id name } } }
          }
        }
        repository(owner: $repoOwner, name: $repo) {
          issue(number: $issue) { id projectItems(first: 50) { nodes { id project { id } } } }
        }
      }`,
      {
        owner: cfg.owner,
        number: cfg.number,
        field: cfg.statusField,
        repoOwner: repo.owner,
        repo: repo.name,
        issue: issueNumber,
      },
    );
    const project = result.data?.owner?.projectV2;
    const issue = result.data?.repository?.issue;
    if (project?.id && issue?.id) {
      const item = issue.projectItems.nodes.find((n) => n.project?.id === project.id);
      return {
        ok: true,
        projectId: project.id,
        fieldId: project.field?.id,
        options: project.field?.options ?? [],
        issueId: issue.id,
        itemId: item?.id ?? null,
      };
    }
  }
  return { ok: false };
}

/**
 * Moves an issue's card to a Status column.
 *
 * @param {number | string} issueNumber - Issue number.
 * @param {string} status - A key of `githubProject.statuses` (such as `start`) or a column name.
 * @returns {{ ok: boolean }} Outcome. Never throws.
 */
export function setIssueProjectStatus(issueNumber, status) {
  const cfg = readProjectConfig();
  if (!cfg) {
    logSkip("No githubProject in package.json; project status skipped.");
    return { ok: false };
  }
  const column = cfg.statuses[status] ?? status;
  const repo = currentRepo();
  const number = Number.parseInt(String(issueNumber), 10);
  if (!repo || !Number.isInteger(number)) {
    logSkip("Could not resolve the repository or issue; project status skipped.");
    return { ok: false };
  }
  if (repo.isTemplate) {
    logSkip(`${repo.name} is a template repository and stays off the project; status skipped.`);
    return { ok: false };
  }

  const found = lookup(cfg, repo, number);
  if (!found.ok || !found.fieldId) {
    logSkip(
      `Project ${cfg.owner}#${cfg.number} or its ${cfg.statusField} field is not reachable (gh needs the project scope); status skipped.`,
    );
    return { ok: false };
  }
  const option = found.options.find((o) => o.name === column);
  if (!option) {
    logSkip(`No "${column}" column on project ${cfg.owner}#${cfg.number}; status skipped.`);
    return { ok: false };
  }

  let itemId = found.itemId;
  if (!itemId) {
    logGo(`Adding issue #${number} to project ${cfg.owner}#${cfg.number}`);
    const added = ghGraphql(
      `mutation($project: ID!, $content: ID!) {
        addProjectV2ItemById(input: { projectId: $project, contentId: $content }) { item { id } }
      }`,
      { project: found.projectId, content: found.issueId },
    );
    itemId = added.data?.addProjectV2ItemById?.item?.id ?? null;
    if (!itemId) {
      logSkip(`Could not add issue #${number} to the project; status skipped.`);
      return { ok: false };
    }
  }

  logGo(`Moving issue #${number} to "${column}"`);
  const updated = ghGraphql(
    // The option id is inlined: gh -F would turn an all-digit id into an Int.
    `mutation($project: ID!, $item: ID!, $field: ID!) {
      updateProjectV2ItemFieldValue(input: {
        projectId: $project, itemId: $item, fieldId: $field,
        value: { singleSelectOptionId: ${JSON.stringify(option.id)} }
      }) { projectV2Item { id } }
    }`,
    { project: found.projectId, item: itemId, field: found.fieldId },
  );
  if (!updated.ok) {
    logSkip(`Status update failed for issue #${number}.`);
    if (updated.errors) {
      logInfo(typeof updated.errors === "string" ? updated.errors : JSON.stringify(updated.errors));
    }
    return { ok: false };
  }
  logOk(`Issue #${number} is now "${column}" on project ${cfg.owner}#${cfg.number}.`);
  return { ok: true };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  boxBanner("🗂️ project status");
  const [issue, status] = forwardedArgs();
  if (!issue || !status) {
    logError('Usage: npm run gh:project:status -- <issue> <status key or "column name">');
    process.exit(1);
  }
  if (!setIssueProjectStatus(issue, status).ok) {
    process.exit(1);
  }
  boxDone("project status");
}
