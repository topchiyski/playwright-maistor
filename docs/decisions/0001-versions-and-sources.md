# 0001: Versions and sources

Status: accepted. Date: 2026-12-06.

## Rule

Every tool, runtime and dependency uses the latest LTS release. When a tool has no LTS line, it uses the latest stable release. This holds on a laptop and in CI. Each version below was read at its source on the date shown. package.json pins these versions exactly.

When two latest versions do not fit each other, we take the newest version that every tool supports by its own documented range. We record the conflict here and add a line to the roadmap.

Version 0.2.0 read every entry below again and added its own tools: see [0008](0008-wave-2-versions-and-sources.md). Version 0.3.0 did the same and added the container image, the docs site generator and the container registry: see [0017](0017-wave-3-versions-and-sources.md).

## Runtime

| Item | Version | Source | Read |
|---|---|---|---|
| Node.js | 26.14.0, line 26 "Lithium", Active LTS since 2026-10-28 | https://github.com/nodejs/Release (release schedule), https://nodejs.org/dist/index.json | 2026-12-06 |
| npm | 11.21.3, the version bundled with Node.js 26.14.0 | https://nodejs.org/dist/index.json | 2026-12-06 |

npm has no LTS line of its own. We use the npm that ships with the Node.js LTS release, so a laptop and CI get the same one from the same place.

## Packages

| Package | Version | Source | Read |
|---|---|---|---|
| @playwright/test | 1.65.2 | https://www.npmjs.com/package/@playwright/test, https://playwright.dev/docs/release-notes | 2026-12-06 |
| Chromium for Playwright 1.65.2 | Chrome for Testing 159.0.8154.6 | `npx playwright install chromium` output | 2026-12-06 |
| typescript | 6.0.3 (see the conflict below) | https://www.npmjs.com/package/typescript | 2026-12-06 |
| eslint | 10.16.0 | https://www.npmjs.com/package/eslint | 2026-12-06 |
| @eslint/js | 10.0.1 | https://www.npmjs.com/package/@eslint/js | 2026-12-06 |
| typescript-eslint | 8.74.0 | https://www.npmjs.com/package/typescript-eslint, https://typescript-eslint.io/getting-started/ | 2026-12-06 |
| eslint-plugin-unicorn | 80.0.0 (needs eslint 10.4 or later) | https://www.npmjs.com/package/eslint-plugin-unicorn | 2026-12-06 |
| jiti | 2.7.0 (ESLint needs 2.2.0 or later to read `eslint.config.ts`) | https://eslint.org/docs/latest/use/configure/configuration-files | 2026-12-06 |
| globals | 17.15.0 | https://www.npmjs.com/package/globals | 2026-12-06 |
| vitest | 5.1.2 | https://www.npmjs.com/package/vitest | 2026-12-06 |
| vite | 8.4.1 (Vitest 5.1.2 accepts vite 6.4, 7 or 8) | https://www.npmjs.com/package/vite | 2026-12-06 |
| @types/node | 26.6.11 (matches the Node.js 26 line) | https://www.npmjs.com/package/@types/node | 2026-12-06 |

### Conflict: TypeScript 7

The latest TypeScript is 7.0.2. typescript-eslint 8.74.0 supports TypeScript `>=4.8.4 <6.1.0` (its `peerDependencies` on npm). The newest TypeScript inside that range is 6.0.3, so we use 6.0.3. The roadmap has a line to move to TypeScript 7 when typescript-eslint supports it.

## GitHub Actions

| Action or runner | Version | Source | Read |
|---|---|---|---|
| actions/checkout | v7 (latest release v7.0.1) | https://github.com/actions/checkout/releases | 2026-12-06 |
| actions/setup-node | v7 (latest release v7.2.0) | https://github.com/actions/setup-node/releases | 2026-12-06 |
| actions/upload-artifact | v7 (latest release v7.0.2) | https://github.com/actions/upload-artifact/releases | 2026-12-06 |
| actions/download-artifact | v8 (latest release v8.0.2) | https://github.com/actions/download-artifact/releases | 2026-12-06 |
| actions/configure-pages | v6 (latest release v6.0.0) | https://github.com/actions/configure-pages/releases | 2026-12-06 |
| actions/upload-pages-artifact | v5 (latest release v5.0.0) | https://github.com/actions/upload-pages-artifact/releases | 2026-12-06 |
| actions/deploy-pages | v5 (latest release v5.0.1) | https://github.com/actions/deploy-pages/releases | 2026-12-06 |
| github/codeql-action | v4 (latest tag v4.39.5) | https://github.com/github/codeql-action/tags | 2026-12-06 |
| Runner image | `ubuntu-26.04` | https://github.com/actions/runner-images (`ubuntu-latest` points to Ubuntu 26.04) | 2026-12-06 |

We name `ubuntu-26.04` instead of `ubuntu-latest`. Then the runner does not change under us when GitHub moves the alias, and the screenshot baselines stay valid. Playwright lists Ubuntu 26.04 as supported: https://playwright.dev/docs/intro (System requirements). The READMEs of the Pages actions still show older majors in their examples. We use the latest release of each.

## Local tools

| Tool | Installed | Latest stable | Source | Read |
|---|---|---|---|---|
| Git for Windows | 2.56.1.windows.1 | 2.56.1.windows.2 | https://github.com/git-for-windows/git/releases | 2026-12-06 |
| GitHub CLI | 2.106.1 | 2.106.1 | https://github.com/cli/cli/releases | 2026-12-06 |

GitHub CLI was upgraded on the maintainer's machine with `winget upgrade` from 2.104.0 to 2.106.1. For Git for Windows, `winget upgrade` found no newer package in its configured sources on 2026-12-06, so 2.56.1.windows.1 stays installed until the winget package catches up with the release page. The framework does not depend on either version.

## Lint rules for full names

| Rule | What it does | Source | Read |
|---|---|---|---|
| `@typescript-eslint/naming-convention` | Enforces the case of every kind of name (camelCase, PascalCase, UPPER_CASE). | https://typescript-eslint.io/rules/naming-convention/ | 2026-12-06 |
| `id-length` | Rejects names shorter than a minimum length. | https://eslint.org/docs/latest/rules/id-length | 2026-12-06 |
| `unicorn/name-replacements` | Rejects known abbreviations (for example `err`, `e`, `res`, `btn`) and suggests the full word. It replaces the older `unicorn/prevent-abbreviations`, whose page is gone. | https://github.com/sindresorhus/eslint-plugin-unicorn/blob/main/docs/rules/name-replacements.md | 2026-12-06 |

Two of these rules are marked "feature frozen" by their projects. That means no new options. They are still current and supported.

## Playwright features and their pages

Read on 2026-12-06:

- Screenshot comparison and baselines: https://playwright.dev/docs/test-snapshots. Baseline names carry the browser and the platform.
- `--update-snapshots` modes `all`, `changed`, `missing`, `none` and `default`: https://playwright.dev/docs/test-cli. Since 1.64, `missing` writes missing baselines and passes; `default` writes them and fails (https://playwright.dev/docs/release-notes).
- CI on GitHub Actions: https://playwright.dev/docs/ci-intro.
- Test Agents (planner, generator, healer), new in 1.56; set up for Claude Code with `npx playwright init-agents --loop=claude`: https://playwright.dev/docs/test-agents. Planned for a later version of this project.
- Playwright MCP, added to Claude Code with `claude mcp add playwright npx @playwright/mcp@latest`: https://github.com/microsoft/playwright-mcp. Planned for a later version of this project.

Cited for the features this project uses:

- Locators: https://playwright.dev/docs/locators
- Fixtures: https://playwright.dev/docs/test-fixtures
- Page objects: https://playwright.dev/docs/pom
- API testing: https://playwright.dev/docs/api-testing
- Network routing: https://playwright.dev/docs/network
- Projects: https://playwright.dev/docs/test-projects
- Tags and annotations: https://playwright.dev/docs/test-annotations
- Web server: https://playwright.dev/docs/test-webserver
- Reporters: https://playwright.dev/docs/test-reporters
- Trace viewer: https://playwright.dev/docs/trace-viewer
