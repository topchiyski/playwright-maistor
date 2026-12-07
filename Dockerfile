# syntax=docker/dockerfile:1
#
# The optional container route: the framework with its browsers, ready to run, no setup on your machine.
# npm stays the main route for everyday work (README). See docs/decisions/0018-container-image.md.
#
# Build:  docker build --tag playwright-maistor .
# Run:    docker run --rm --init --ipc=host --volume "$PWD/results:/home/pwuser/playwright-maistor/test-results" playwright-maistor
#
# The base is Playwright's own image for the exact Playwright version in package.json, on Ubuntu 26.04 LTS.
# scripts/check-image-versions.ts fails the push checks when the two disagree.
FROM mcr.microsoft.com/playwright:v1.65.2-resolute@sha256:c424a656aef80684464f8cf7d7b44317454ebe9899aeb231fc887767fcb28fab

# The base image installs whichever Node.js 26 release was newest on the day it was built. This project
# pins an exact release (.nvmrc), and npm ci refuses any other, so the exact release is installed from
# nodejs.org and checked against the SHA-256 sums nodejs.org publishes for it.
ARG TARGETARCH
ARG NODE_VERSION=26.14.0
ARG NODE_SHA256_X64=a7fa9204c3f21869de0e3e6658ad8fbd119ade99de373d5791c3b72a7f34341c
ARG NODE_SHA256_ARM64=206121672327663b8b41d73a3a72bd412f4e5d336aad55cbdb3abe4af06787c7
RUN set -eu; \
    case "${TARGETARCH:-amd64}" in \
      amd64) node_architecture=x64; node_sha256="${NODE_SHA256_X64}" ;; \
      arm64) node_architecture=arm64; node_sha256="${NODE_SHA256_ARM64}" ;; \
      *) echo "No Node.js checksum for architecture ${TARGETARCH}" >&2; exit 1 ;; \
    esac; \
    node_archive="node-v${NODE_VERSION}-linux-${node_architecture}.tar.gz"; \
    curl --fail --silent --show-error --location --output "/tmp/${node_archive}" "https://nodejs.org/dist/v${NODE_VERSION}/${node_archive}"; \
    echo "${node_sha256}  /tmp/${node_archive}" | sha256sum --check --strict -; \
    tar --extract --gzip --file "/tmp/${node_archive}" --directory /usr/local --strip-components=1 --no-same-owner; \
    rm "/tmp/${node_archive}"; \
    test "$(node --version)" = "v${NODE_VERSION}"; \
    install --directory --owner=pwuser --group=pwuser /home/pwuser/playwright-maistor

# The browsers come with the base image; nothing is downloaded at run time.
# The tests run as the base image's own non-root user, not as root.
USER pwuser
WORKDIR /home/pwuser/playwright-maistor

# Dependencies first, so a change to the code alone does not install them again.
COPY --chown=pwuser:pwuser package.json package-lock.json .npmrc .nvmrc ./
RUN npm ci && npm cache clean --force

# The rest of the repository. .dockerignore keeps out .git, .env files, reports and caches.
COPY --chown=pwuser:pwuser . .

# Everything a run writes lands in test-results/, so one mounted folder holds it all:
# the HTML report, JUnit XML, the run's JSON results and failure traces.
ENV PLAYWRIGHT_HTML_OUTPUT_DIR=test-results/html-report

LABEL org.opencontainers.image.source="https://github.com/topchiyski/playwright-maistor"
LABEL org.opencontainers.image.description="Playwright and TypeScript test framework with its browsers, ready to run."
LABEL org.opencontainers.image.licenses="MIT"

# The default: the sample suite against the public Toolshop site, Chromium, one worker.
# Any other npm script: add it at the end, for example `npm run test:self`.
CMD ["npm", "run", "test:sample"]
