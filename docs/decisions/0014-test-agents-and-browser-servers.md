# 0014: Playwright's test agents and the browser servers

Status: accepted. Date: 2026-12-06.

## Context

Playwright ships three test agents for AI coding tools: a planner, a generator and a healer ([0008](0008-wave-2-versions-and-sources.md)). They drive a real browser through Playwright's test server. Many teams now write tests with such agents, and a framework that claims to be current should show how they fit, and where they stop.

## Decision

- The agents are generated for Claude Code with `npx playwright init-agents --loop=claude` and kept exactly as Playwright writes them, in `.claude/agents/`. Playwright rewrites them on upgrade, so local edits would be lost; this repository's standards live in `CLAUDE.md` and `.claude/rules/` instead, which apply to whatever the agents write.
- `init-agents` also wrote an empty seed test into the self-test folder. It was replaced by `tests/sample/seed.spec.ts`: the Toolshop home page with the sample fixtures, so the agents start from the same blocked third parties and cleanup as every sample test. It also runs in the nightly suite, so a broken starting point shows up there.
- `.mcp.json` holds two servers, both started with `npx` so nothing is added to the dependencies:
  - `playwright-test`: Playwright's own test server (`npx playwright run-test-mcp-server`), which the agents need. It comes with the Playwright version in `package.json`.
  - `playwright`: the Playwright browser server `@playwright/mcp`, pinned to 0.0.86, for exploring a page by hand with Claude.
- The generated `.mcp.json` started the test server through `cmd /c`, which works only on Windows. The tracked file uses plain `npx`, which works in Codespaces, on Linux and on macOS; docs/ai-agents.md tells Windows users how to add a local override if they need one.
- No agent runs in CI. An agent's output is reviewed and checked like any other change.

## Consequences

- An agent's test is a first draft. The agents read `CLAUDE.md` and the rules, and in the recorded example the draft already used the fixtures and page objects, but it had never been run and failed on its first run. Running it, reading every assertion and rewriting it to the framework's standards are human steps, described in docs/ai-agents.md.
- The healer can mark a test `test.fixme`. A reviewer must agree with its reason before such a change is merged.
- Claude Code asks each person before it starts a project server for the first time, so nobody runs them without knowing.
