# 0017: Versions and sources for 0.3.0

Status: accepted. Date: 2026-12-07.

## Rule

The rule of [0001](0001-versions-and-sources.md) stands: the latest LTS release, or the latest stable release when a tool has no LTS line, pinned exactly. This record reads every entry of 0001 and [0008](0008-wave-2-versions-and-sources.md) again and adds what 0.3.0 needs: a container image, a docs site generator, and publishing to GitHub's container registry.

## 0001 and 0008 read again

Read on 2026-12-07:

- Packages: `npm outdated` against the npm registry lists one newer version, TypeScript 7.0.2. Every other package in package.json is at its latest version. Playwright 1.65.2 is still the latest release (https://github.com/microsoft/playwright/releases, published 2026-12-01).
- The TypeScript conflict stands: typescript-eslint 8.74.0 still supports `>=4.8.4 <6.1.0` (`npm view typescript-eslint peerDependencies`), so we stay on 6.0.3.
- Node.js 26.14.0 is still the newest LTS release (https://nodejs.org/dist/index.json, line 26 "Lithium", released 2026-11-30). npm 11.21.3 ships with it.
- GitHub Actions: the latest release of every action in 0001 is unchanged: checkout v7.0.1, setup-node v7.2.0, upload-artifact v7.0.2, download-artifact v8.0.2, configure-pages v6.0.0, upload-pages-artifact v5.0.0, deploy-pages v5.0.1 (each action's latest GitHub release). devcontainers/ci is still v0.3.
- Local tools: GitHub CLI 2.106.1 is the latest. Git for Windows 2.56.1.windows.2 is out; the maintainer's machine has 2.56.1.windows.1. The framework does not depend on it.

## The container image

| Item | Version | Source | Read |
|---|---|---|---|
| Base image | `mcr.microsoft.com/playwright:v1.65.2-resolute` (Ubuntu 26.04 LTS), digest (a fingerprint of the exact image) `sha256:c424a656aef80684464f8cf7d7b44317454ebe9899aeb231fc887767fcb28fab` | https://playwright.dev/docs/docker, https://mcr.microsoft.com/v2/playwright/manifests/v1.65.2-resolute | 2026-12-07 |
| Node.js inside the base image | not a fixed release: the base installs the newest 26.x from NodeSource (`node_${NODE_VERSION}.x`, `NODE_VERSION=26`) on the day it was built | https://github.com/microsoft/playwright/blob/v1.65.2/utils/docker/Dockerfile.resolute | 2026-12-07 |
| Node.js in our image | 26.14.0 from nodejs.org, checked against its published SHA-256 sums (`node-v26.14.0-linux-x64.tar.gz` and `-linux-arm64.tar.gz`); see [0018](0018-container-image.md) | https://nodejs.org/dist/v26.14.0/SHASUMS256.txt | 2026-12-07 |
| Base image user | the image runs as root unless told otherwise; it creates the user `pwuser` | same Dockerfile | 2026-12-07 |

The Playwright docs recommend pinning the image to the project's Playwright version, because a mismatch leaves Playwright unable to find its browsers. They also recommend `--init` and `--ipc=host` when running.

## Docker actions for CI

The image workflow uses the first two. The publishing workflow uses all four ([0018](0018-container-image.md)).

| Action | Version | Source | Read |
|---|---|---|---|
| docker/setup-buildx-action | v4 (latest release v4.4.1) | https://github.com/docker/setup-buildx-action/releases | 2026-12-07 |
| docker/build-push-action | v7 (latest release v7.4.0) | https://github.com/docker/build-push-action/releases | 2026-12-07 |
| docker/login-action | v4 (latest release v4.8.0) | https://github.com/docker/login-action/releases | 2026-12-07 |
| docker/metadata-action | v6 (latest release v6.2.0) | https://github.com/docker/metadata-action/releases | 2026-12-07 |

## Publishing to GitHub's container registry

Read on 2026-12-07:

- A job that publishes with `GITHUB_TOKEN` needs `contents: read` and `packages: write`. GitHub's example adds `attestations: write` and `id-token: write` only for the attestation step. https://docs.github.com/en/actions/use-cases-and-examples/publishing-packages/publishing-docker-images
- Publishing from a workflow with `GITHUB_TOKEN` links the package to the repository that holds the workflow. https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry
- "When you first publish a package that is scoped to your personal account, the default visibility is private and only you can see the package." A linked package inherits the repository's access permissions, but not its visibility. https://docs.github.com/en/packages/learn-github-packages/configuring-a-packages-access-control-and-visibility
- "Once you make a package public, you cannot make it private again." Same page.
- Seen later the same day: the first publish of `ghcr.io/topchiyski/playwright-maistor` (0.3.0, by `publish-image.yml` with `GITHUB_TOKEN`) came out public, not private. Its package page showed "Visibility: Public" to a visitor who was not signed in. Why is not known. Do not rely on the default being private: look at the package page after a first publish.
- A deleted package can be restored within 30 days, while the same name and version are not reused. A public package cannot be deleted when any version has more than 5,000 downloads; then only GitHub Support can help. https://docs.github.com/en/packages/learn-github-packages/deleting-and-restoring-a-package

## The docs site generator

| Candidate | Version | License | Source | Read |
|---|---|---|---|---|
| VitePress | 1.6.4 (the `latest` tag; 2.0 is still alpha) | MIT | https://www.npmjs.com/package/vitepress, https://vitepress.dev/guide/markdown | 2026-12-07 |
| Starlight | 0.43.2 | MIT | https://starlight.astro.build/components/code/, https://starlight.astro.build/resources/plugins/ | 2026-12-07 |
| Docusaurus | 3.10.2 | MIT | https://www.npmjs.com/package/@docusaurus/theme-mermaid | 2026-12-07 |
| Mermaid (diagrams from code) | 12.4.1 | MIT | https://www.npmjs.com/package/mermaid | 2026-12-07 |

The choice and its reasons are recorded with the migration guide, in its own decision record.

## Playwright: a run that selects no tests

`npx playwright test` fails when no tests are found. `--pass-with-no-tests` "makes test run succeed even if no tests were found". https://playwright.dev/docs/test-cli (read 2026-12-07)

## Stryker: scores per file

Stryker's JSON report (`reports/mutation/mutation.json`, the mutation testing report schema) lists each file with its mutants and their status. A score per file is computed from it, the same way this project already computes the published score. `thresholds.break` fails the run when the score is below it. https://stryker-mutator.io/docs/stryker-js/configuration/ (read 2026-12-07)
