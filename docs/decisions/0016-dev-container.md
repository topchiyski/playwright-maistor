# 0016: A dev container for Codespaces

Status: accepted. Date: 2026-12-06.

## Context

Trying a test framework should not start with an hour of installing Node.js and browsers. GitHub Codespaces opens a ready machine in the browser from a dev container file, and the same file works in a local editor with dev container support.

## Decision

- `.devcontainer/devcontainer.json` uses Microsoft's TypeScript and Node.js image, `mcr.microsoft.com/devcontainers/typescript-node:5-26-trixie`: Node.js 26, the line in `.nvmrc`, on Debian 13 ([0008](0008-wave-2-versions-and-sources.md)).
- After the container is created it runs `npm ci` and installs Chromium, Firefox and WebKit with their system libraries, so every command in the README works at once.
- It asks Codespaces for 4 cores and 8 GB of memory: three browsers and the TypeScript tools are slow below that.
- It adds three editor extensions: Playwright's test runner, ESLint and Vitest's test explorer.
- A workflow (`.github/workflows/dev-container.yml`) builds the container with `devcontainers/ci`, as Codespaces would, and runs the unit tests inside it. It runs when the container file, the dependencies or the workflow change, and by hand. It publishes no image.

## Consequences

- The image tag follows Node.js 26. When `.nvmrc` moves to a new long term support line, the tag moves with it, and the workflow proves the change.
- The workflow checks that the container builds and the unit tests pass in it. It does not run the sample suite there, because the public site is used by the nightly run only.
- A Codespace runs on the user's own GitHub account: it uses their monthly included hours, then is billed to them. The README says so next to the link.
