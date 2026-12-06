# 0015: Claude Code's project files are public

Status: accepted. Date: 2026-12-06.

## Context

Until 0.2.0 this repository ignored all Claude Code files. A reader who uses Claude Code got nothing from them, and a reader who wants to learn how to set up a repository for it had no example. The files must hold nothing personal: no local paths, no private notes, no personal settings.

## Decision

The shared files are tracked, written for this repository, and follow Claude Code's docs as read on 2026-12-06 ([0008](0008-wave-2-versions-and-sources.md)):

- `CLAUDE.md`, under 200 lines as Anthropic's memory docs advise: the commands first, then where things are, then the rules, each with its reason. Notes for maintainers are block HTML comments, which Claude Code removes before Claude reads the file. Tags and package names are in backticks, because a bare at sign followed by a word is read as a file import.
- One line asks Claude to follow the code when a document disagrees with it, and to say which line is out of date. It is our wording of the fix in Xu and Wu, arXiv 2610.30571 (2026), who found that agents mostly follow a stale instruction file over the code, and that one such sentence turned that around.
- `.claude/rules/`: two rules with a `paths` header, so each loads only for matching files: tests against the public site, and the run report. A script checks that their headers parse as YAML, because a header that does not parse makes the rule load everywhere.
- `.claude/skills/`: two skills, flaky test triage and release preparation.
- `.claude/settings.json`: Claude may not read `.env` files or force push, and after each edit a hook runs ESLint with `--fix` on the edited file and reports what it cannot fix. ESLint is the project's only formatter.
- `.claude/agents/` and `.mcp.json`: [0014](0014-test-agents-and-browser-servers.md).

Ignored by git: `CLAUDE.local.md` and `.claude/settings.local.json` (personal), and `.playwright-mcp/` (the browser server's output).

## Consequences

- The deny rule for `.env.*` also hides `.env.example` from Claude. The setting names are also in docs/getting-started.md and docs/xray.md, which `CLAUDE.md` points to, so nothing is lost.
- The force push rules follow the documented wildcard syntax; the docs have no force push example, so they are our reading of it. They are a guard rail, not a security boundary: branch protection on GitHub is the real one.
- The hook runs ESLint on each edited TypeScript or JavaScript file, which takes a second or two per edit.
