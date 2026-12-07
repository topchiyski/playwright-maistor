# 0018: The container image

Status: accepted. Date: 2026-12-07.

## Context

Some people want to run the framework without installing Node.js and browsers. CI also benefits from a fixed
environment that is the same on every machine. npm stays the main route for everyday work: it is faster to
change and to debug.

## Decision

An optional image, built from the `Dockerfile` at the root.

- **Base**: Playwright's own image for the exact Playwright version in package.json, on the newest Ubuntu LTS:
  `mcr.microsoft.com/playwright:v1.65.2-resolute`, also pinned by its digest (a fingerprint of the exact image).
  Playwright's docs recommend pinning the image to the project's version, because a mismatch leaves Playwright
  unable to find its browsers ([docs](https://playwright.dev/docs/docker)). Never `latest`.
- **Node.js**: the base image installs whichever Node.js 26 release was newest on the day it was built
  ([its Dockerfile](https://github.com/microsoft/playwright/blob/v1.65.2/utils/docker/Dockerfile.resolute)).
  This project pins an exact release in `.nvmrc`, and npm ci refuses any other (the dev container met exactly
  that, [0016](0016-dev-container.md)). So the Dockerfile installs 26.14.0 from nodejs.org and checks the
  download against the SHA-256 checksum nodejs.org publishes for it. The build fails if `node --version` differs.
- **User**: the tests run as the base image's own user `pwuser`, not as the all-powerful root user. A public
  image should not ask for more than it needs. Chromium's sandbox stays on.
- **What goes in**: the repository, then `npm ci`. `.dockerignore` mirrors `.gitignore` and also leaves out
  `.git`, so no `.env` file, report, cache or version history goes in. No token or password is in the image;
  the sample suite's admin account is given when the container starts, with `--env` or `--env-file`.
- **Commands**: the default command runs the sample suite (Chromium, one worker). Adding an npm script at the
  end runs that instead. Every result lands in `test-results/`, so one mounted folder holds them all.
  Run with `--init` and `--ipc=host`, as Playwright's docs recommend.
- **Version check**: `scripts/check-image-versions.ts` compares the base image tag with package.json and the
  lock file, and the Dockerfile's Node.js with `.nvmrc`. It runs in `npm run check` and in the push checks.
  Its unit tests plant a mismatch to prove it fails.

## In CI

- `.github/workflows/image.yml` builds the image and runs the self-tests in it on every push to main, every
  pull request and every night. It never touches the public site on its own.
- The sample suite runs in the image only by hand. It waits in the same queue as the nightly run (GitHub's
  concurrency group), so the two never use the shared public site at the same time.
- Before any upload, the results are checked for secrets and private words, as the site is.
- Everything the Dockerfile adds is checked too, in two parts:
  - **Full check** (secret values and private words): the repository's own files in the image, the names of
    every file the image adds, and the build history (`docker history --no-trunc`), which would show any
    secret passed in while building.
  - **Secret values only**: `node_modules` and `/usr/local`. These files are public third-party code, copied
    unchanged from the npm registry (npm ci checks each package against the lock file's checksums) and from
    nodejs.org (checked against its SHA-256 sum). Nothing from a developer's machine can be in them. They are
    still searched for every secret value, never skipped. They are not searched for the private words,
    because ordinary package text contains common words from that list: the first image run found 9 such
    words in package READMEs and code, and no secret value. The check script's `--secret-values-only` switch
    does this, and fails if no secret value is set, because it would then check nothing.
- This machine has no Docker. The image is built and proven in CI only.

## Publishing

The maintainer agreed to publish, and `.github/workflows/publish-image.yml` was added on 2026-12-07. It is a
separate workflow and the only one allowed to write packages. It runs for a version tag only: started by
hand, it stops unless it was started on a version tag too.

- It builds the image once, runs the self-tests and guide samples in it, and gives it the two-part check above.
  It stops first if the private word list is not set, because the check would then be incomplete.
- It then publishes that same image, not a second build, so the image people pull is the image that was
  tested. Its tags are the version, its minor line and the commit (for 0.3.0: 0.3.0, 0.3 and sha-3bde230),
  never only `latest`.

GitHub's docs say a new package starts private, and this record expected that. The first publish, 0.3.0 on
2026-12-07, came out public instead; why is not known ([0017](0017-wave-3-versions-and-sources.md)). The
maintainer chose to keep it public: it holds the public repository's files and public third-party code, and it
passed the checks above before it was published. Pull it with
`docker pull ghcr.io/topchiyski/playwright-maistor:0.3.0`, or build it from the repository as the README shows.

Once a package is public it can never be made private again. A public package can be deleted only while no
version has more than 5,000 downloads, and a deleted package can be restored within 30 days ([GitHub docs](https://docs.github.com/en/packages/learn-github-packages/configuring-a-packages-access-control-and-visibility),
[deleting and restoring](https://docs.github.com/en/packages/learn-github-packages/deleting-and-restoring-a-package)).

Not yet done: a CI job that pulls the published image and runs it, to prove that the image people pull works,
not only the image that was built. It is planned for the fourth wave ([ROADMAP](../../ROADMAP.md)).

## Trade-offs

- The image is large: the base with three browsers is over 2 GB. It is for CI and for people who want no
  setup, not for everyday work.
- On Linux, a mounted folder must be writable by the image's user (the user number of `pwuser`); the README
  shows how.
- Node.js is in the image twice. The base image's own copy (from the NodeSource package source) stays in
  `/usr/bin`. Ours is in `/usr/local/bin`, which the shell searches first. Removing the base's copy would
  mean changing Playwright's image.
