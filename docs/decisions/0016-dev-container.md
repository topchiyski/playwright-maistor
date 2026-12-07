# 0016: A dev container for Codespaces

Status: accepted. Date: 2026-12-06.

## Context

Trying a test framework should not start with an hour of installing Node.js and browsers. GitHub Codespaces opens a ready machine in the browser from a dev container file, and the same file works in a local editor with dev container support.

## Decision

- `.devcontainer/devcontainer.json` uses Microsoft's Debian 13 base image, `mcr.microsoft.com/devcontainers/base:trixie`, and the Node.js feature, which installs exactly the Node.js version in `.nvmrc` (26.14.0) and the npm version `package.json` requires (11.21.3).
- A first version used Microsoft's TypeScript and Node.js image (`typescript-node:5-26-trixie`). Its first CI build, on 7 December 2026, failed: the image carried Node.js 26.13.1 and npm 11.20.0, and `npm ci` refused them, because `package.json` asks for at least the versions in use ([0008](0008-wave-2-versions-and-sources.md)). An image follows a Node.js line with some delay; the feature takes the exact version.
- After the container is created it runs `npm ci` and installs Chromium, Firefox and WebKit with their system libraries, so every command in the README works at once.
- It asks Codespaces for 4 cores and 8 GB of memory: three browsers and the TypeScript tools are slow below that.
- It adds three editor extensions: Playwright's test runner, ESLint and Vitest's test explorer.
- A workflow (`.github/workflows/dev-container.yml`) builds the container with `devcontainers/ci`, as Codespaces would, and runs the unit tests inside it. It runs when the container file, the dependencies or the workflow change, and by hand. It publishes no image.

## Consequences

- The Node.js and npm versions in the container file must move with `.nvmrc` and `package.json`. A change to `package.json` runs the workflow, so a version left behind shows up there.
- The workflow checks that the container builds and the unit tests pass in it. It does not run the sample suite there, because the public site is used by the nightly run only.
- A Codespace runs on the user's own GitHub account: it uses their monthly included hours, then is billed to them. The README says so next to the link.
