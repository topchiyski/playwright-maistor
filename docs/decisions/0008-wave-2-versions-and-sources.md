# 0008: Versions and sources for 0.2.0

Status: accepted. Date: 2026-12-06.

## Rule

The rule of [0001](0001-versions-and-sources.md) stands: the latest LTS release, or the latest stable release when a tool has no LTS line, pinned exactly. This record adds what 0.2.0 needs and reads every 0001 entry again.

## 0001 read again

Every package, action and runner in 0001 was read again at its source on 2026-12-06 (the npm registry and each action's latest GitHub release). None has a newer version. Node.js 26.14.0 is still the newest LTS release (https://nodejs.org/dist/index.json, line 26 "Lithium", released 2026-11-30). The TypeScript conflict stands: TypeScript 7.0.2 is out, and typescript-eslint 8.74.0 still supports `>=4.8.4 <6.1.0`, so we stay on 6.0.3.

## New packages

| Package | Version | License | Why | Source | Read |
|---|---|---|---|---|---|
| playwright-bdd | 9.2.1 (needs @playwright/test 1.44 or later) | MIT | business flows in Gherkin, run by Playwright | https://www.npmjs.com/package/playwright-bdd, https://github.com/vitalets/playwright-bdd/blob/v9.2.1/docs/configuration/index.md, https://github.com/vitalets/playwright-bdd/blob/v9.2.1/docs/reporters/cucumber.md | 2026-12-06 |
| @stryker-mutator/core | 10.1.1 (Node.js 22 or later) | Apache 2.0 | mutation testing | https://www.npmjs.com/package/@stryker-mutator/core, https://stryker-mutator.io/docs/stryker-js/configuration/ | 2026-12-06 |
| @stryker-mutator/vitest-runner | 10.1.1 (accepts Vitest 2 or later, so Vitest 5.1.2 is in range) | Apache 2.0 | runs our Vitest tests for each mutant | https://www.npmjs.com/package/@stryker-mutator/vitest-runner, https://stryker-mutator.io/docs/stryker-js/vitest-runner/ | 2026-12-06 |
| @axe-core/playwright | 4.14.1 | MPL 2.0 | accessibility check of the custom report page | https://www.npmjs.com/package/@axe-core/playwright | 2026-12-06 |
| axe-core | 4.14.1 (installed by @axe-core/playwright) | MPL 2.0 | the rules engine behind it | https://www.npmjs.com/package/axe-core | 2026-12-06 |
| @playwright/mcp | 0.0.86 | Apache 2.0 | the browser server for the AI agents, run by `npx`, never installed as a dependency | https://www.npmjs.com/package/@playwright/mcp, https://github.com/microsoft/playwright-mcp | 2026-12-06 |

StrykerJS documents its thresholds as `high`, `low` and `break`; `break` fails the run when the score is below it. Its Vitest runner is set with `"testRunner": "vitest"` and a `vitest` block (`configFile`, `dir`, `related`).

playwright-bdd: `defineBddConfig({ features, steps })` returns the folder of generated tests that Playwright runs; `cucumberReporter('json', { outputFile })` writes Cucumber JSON and `cucumberReporter('junit', { outputFile, suiteName })` writes JUnit XML.

### The accessibility checker and its license

The widely used checker, axe-core with its Playwright package, is under the Mozilla Public License 2.0. That is a file level copyleft license: it applies to changes made to its own files. We found no permissively licensed checker with comparable rules. We use it as an unmodified development dependency: it is never copied into this repository, never changed, and never shipped to anyone who uses the framework. Our own code stays MIT. Decision record [0011](0011-accessibility-checker-license.md) has the reasoning.

## Dev container

| Item | Version | Source | Read |
|---|---|---|---|
| Base image | `mcr.microsoft.com/devcontainers/base:trixie` (Debian 13); replaced `typescript-node:5-26-trixie`, which carried Node.js 26.13.1 ([0016](0016-dev-container.md)) | https://mcr.microsoft.com/v2/devcontainers/base/tags/list | 2026-12-07 |
| Node.js feature | `ghcr.io/devcontainers/features/node:2` (2.1.2), with `version` 26.14.0 and `npmVersion` 11.21.3; it puts Node.js on the path of every shell | https://github.com/devcontainers/features/blob/main/src/node/devcontainer-feature.json | 2026-12-07 |
| devcontainers/ci | v0.3 (builds the container in CI and runs a command in it; `push: never` publishes nothing) | https://github.com/devcontainers/ci, https://github.com/devcontainers/ci/blob/main/docs/github-action.md | 2026-12-06 |
| Format | `image`, `features`, `postCreateCommand`, `customizations` | https://containers.dev/implementors/json_reference/ | 2026-12-06 |

## Xray Cloud import interface

Read on 2026-12-06, without signing in:

- Sign in: `POST https://xray.cloud.getxray.app/api/v2/authenticate` with JSON `{ "client_id": ..., "client_secret": ... }`. The answer is the token as a JSON string. Later calls send `Authorization: Bearer <token>`. Source: https://docs.getxray.app/display/XRAYCLOUD/Authentication+-+REST+v2
- JUnit XML: `POST /api/v2/import/execution/junit` with `Content-Type: text/xml` and the query parameters `projectKey`, `testExecKey`, `testPlanKey` and `revision`, as the examples show them. The answer is JSON with `id`, `key` and `self`. Source: https://docs.getxray.app/display/XRAYCLOUD/Import+Execution+Results+-+REST+v2
- Cucumber JSON: `POST /api/v2/import/execution/cucumber` with `Content-Type: application/json`. The body is the Cucumber JSON array. Scenarios link to Jira issues through their tags. The answer has the same shape. Same source.
- The parameter tables on that page did not render. The parameter names above come from the page's own examples.

## Claude Code project files

Read on 2026-12-06:

- Project memory: `CLAUDE.md` at the root, kept under 200 lines; `CLAUDE.local.md` for personal notes, which is not ignored by git on its own, so `.gitignore` lists it. https://code.claude.com/docs/en/memory.md
- Rules: `.claude/rules/*.md`, with a YAML header `paths:` holding a list of quoted globs. A rule with `paths` loads when a matching file is read or edited. Same page.
- Settings: `.claude/settings.json` is shared and tracked; `.claude/settings.local.json` is personal, and `.gitignore` lists it. Deny rules use the documented form `Read(./.env)` and `Read(./.env.*)`. https://code.claude.com/docs/en/settings.md, https://code.claude.com/docs/en/permissions.md
- The force push deny rules (`Bash(git push --force *)`, `Bash(git push -f *)`) follow the documented wildcard syntax. The docs have no force push example of their own, so this is our reading of that syntax.
- Hooks: a `PostToolUse` entry with `"matcher": "Edit|Write"` runs a command that reads the tool call as JSON on standard input, with the file in `tool_input.file_path`. `CLAUDE_PROJECT_DIR` names the project root. https://code.claude.com/docs/en/hooks.md
- Skills: `.claude/skills/<name>/SKILL.md`, with `name` and `description` in the header and the file under 500 lines. https://code.claude.com/docs/en/skills.md
- Subagents: `.claude/agents/*.md`, with `name` and `description` required. https://code.claude.com/docs/en/sub-agents.md
- Project MCP servers: `.mcp.json` at the root with an `mcpServers` object, tracked in git. Claude Code asks before it uses a project server for the first time. https://code.claude.com/docs/en/mcp.md

## Playwright Test Agents

`npx playwright init-agents --loop=claude` writes the planner, generator and healer definitions. The definitions are regenerated whenever Playwright is updated. The planner writes Markdown plans to `specs/`, the generator writes tests, and the healer repairs failing tests or skips them. A seed test gives the agents a ready page. https://playwright.dev/docs/test-agents

## Scheduled workflows

"In a public repository, scheduled workflows are automatically disabled when no repository activity has occurred in 60 days." https://docs.github.com/en/actions/managing-workflow-runs-and-deployments/managing-workflow-runs/disabling-and-enabling-a-workflow (read 2026-12-06). The nightly run stops after 60 quiet days. The roadmap has a line for it.
