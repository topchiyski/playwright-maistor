# Working on this repository with AI agents

This repository is set up for Claude Code. It ships the files Claude Code reads, Playwright's three test agents, and two browser servers. None of them runs in CI: CI runs the same checks for every change, whoever wrote it. Why it is set up this way: [decision 0014](decisions/0014-test-agents-and-browser-servers.md) and [decision 0015](decisions/0015-claude-code-project-files.md).

## What is in the repository

| File | What it does |
|---|---|
| `CLAUDE.md` | The commands, where things are, and the rules with their reasons. Claude Code reads it at the start of every session. |
| `.claude/rules/` | Rules that load only when Claude works on matching files: tests against the public site, and the run report. |
| `.claude/skills/` | Step by step guides Claude follows when the task fits: triage a flaky test, prepare a release. |
| `.claude/settings.json` | Claude may not read `.env` files or force push. After each edit, ESLint fixes the file and reports what it cannot fix. |
| `.claude/agents/` | Playwright's test agents: planner, generator and healer. |
| `.mcp.json` | Two browser servers: Playwright's test server, which the agents use, and the Playwright browser server for exploring a page. |

Your own notes go in `CLAUDE.local.md` and your own settings in `.claude/settings.local.json`. Git ignores both.

## The test agents

Playwright writes the three agent definitions with `npx playwright init-agents --loop=claude`, and writes them again when you run it after a Playwright upgrade. Leave them as Playwright wrote them; this repository's standards are in `CLAUDE.md` and the rules, which apply to the agents' output too.

- **Planner** explores the site in a browser, starting from the seed test `tests/sample/seed.spec.ts`, and saves a test plan in Markdown to `specs/`.
- **Generator** turns a plan's scenario into a test, checking every step in a live browser as it writes it.
- **Healer** runs failing tests, finds out why in the browser, and fixes the test, or marks it `test.fixme` with a note if it believes the site is at fault.

Use them from Claude Code, in this folder, by asking for them by name, for example: "Use the playwright-test-planner agent to plan tests for the product page, with the seed tests/sample/seed.spec.ts."

What they write is a first draft. Review it as you would a colleague's pull request:

- A generated test uses `@playwright/test` and raw locators. Move it to the fixtures in `src/fixtures/sample-fixtures.ts` and the page objects in `src/pages/`, and tag it.
- Read every assertion: does it check what the scenario promises, or only what the page showed that day?
- Check the healer's fixes the same way. A changed assertion or a `test.fixme` needs a reason you agree with.

## Starting the browser servers

The first time Claude Code starts in this folder it asks whether to use the servers in `.mcp.json`. Say yes to use the agents. Both start with `npx`, so nothing extra is installed in the project; the browser server's version is pinned in `.mcp.json`.

If a server does not start on Windows outside WSL, add the same server name for yourself at local scope, run through `cmd /c`, for example:

```
claude mcp add --scope local playwright-test -- cmd /c npx playwright run-test-mcp-server
```

A local server with the same name is used instead of the one in `.mcp.json`, and it stays on your machine.

## Ground rules for any agent here

- The rules in `CLAUDE.md` apply: one worker against the public site, no attempt to get past its security check, no secrets in code or traces.
- An agent never pushes. A person reviews the change, runs `npm run check`, and pushes.
