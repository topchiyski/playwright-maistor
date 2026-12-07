<!--
For maintainers: this file is read by Claude Code at the start of every session in this repository.
Claude Code strips block HTML comments like this one before Claude sees the file, so notes here cost
nothing. Keep the file under 200 lines, as Anthropic's memory docs advise:
https://code.claude.com/docs/en/memory.md
Anything a single folder needs goes in a rule in .claude/rules/ with a paths header, so it loads only
when Claude works on matching files. Decisions and their reasons live in docs/decisions/; link them
here rather than repeating them.
Tags and package names are written in backticks, because a bare at sign followed by a word is read
as a file import.
-->

# playwright-maistor

A Playwright and TypeScript test framework, tested itself. It runs a sample suite against the public practice shop Toolshop, and its own self-tests against a small local shop.

## Commands

```
npm ci                       # install, exactly as the lock file says
npm run lint                 # ESLint, 0 warnings allowed
npm run typecheck            # tsc, no emit
npm run test:unit            # Vitest, the pure modules; never uses the network
npm run test:mutation        # StrykerJS over the pure modules; fails below the break threshold
npm run test:self            # the framework's self-tests against the local shop
npm run test:guide           # the migration guide's samples (tests/guide) against the local shop
npm run test:local           # both of the above, in one run
npm run guide:build          # build the migration guide into site/guide
npm run test:guide-site      # check the built guide: pages, accessibility light and dark, samples shown
npm run guide:dev            # read the guide on your machine while you write it
npm run test:sample          # the sample suite on Toolshop, Chromium, one worker, no visual checks
npm run test:bdd             # the business flows in features/ (Gherkin), one worker
npm run test:browsers        # the sample suite in Firefox and WebKit
npm run check:image-versions # the container image names the project's Playwright and Node.js versions
npm run check                # lint, types, the image version check, unit tests, self-tests and guide samples: run before every commit
```

Run one test: `npx playwright test --project=sample-chromium --workers=1 -g "<title>"`.
Self-tests by tag: `npx playwright test --project=self-test --grep @report` (or `@xray`).

## Where things are

- `src/pages/`: page objects. `src/fixtures/`: the fixtures every test uses. `src/api/`: the Toolshop API client.
- `src/report/`: the run report (statistics, history, rules, pages). `scripts/build-site.ts` builds the published site.
- `src/xray/` and `scripts/upload-to-xray.ts`: the optional Xray upload (docs/xray.md).
- `tests/unit/` (Vitest), `tests/self-test/` (local shop), `tests/sample/` (Toolshop), `features/` (Gherkin).
- `guide/`: the migration guide (VitePress). Its Playwright samples live in `tests/guide/`, between `// #region` markers that the pages include; change a sample there, never in the page. `tests/guide-site/` checks the built guide.
- `docs/decisions/`: one record per decision, with its reason. Read the record before changing what it decided.

## Rules, and why

- When this file or any document disagrees with the code, follow the code, and say in your reply which line of the document is out of date.

<!--
The line above follows Xu and Wu, "Stale Instruction Files Override the Code in Coding Agents: A
One-Sentence Fix", arXiv 2610.30571 (2026). It is our own wording of their idea, not a quote.
-->

- Run `npm run check` before you say a change is done, because CI runs the same checks and a red push check blocks everyone.
- Never commit a secret or read `.env` files: settings come from environment variables, named in docs/getting-started.md and docs/xray.md, because this repository is public.
- Calls that carry a secret go through `src/api/fetch-transport.ts`, never a Playwright request context, because Playwright records its requests in traces and the nightly report is public (docs/decisions/0007).
- Run anything against the public site with one worker, because Toolshop is shared by many people.
- Never try to get past a site's security check or bot detection. A test it blocks is tagged `@local-only` instead (docs/decisions/0002).
- Unit tests never use the network: the setup replaces fetch and fails the run on any call, because unit tests must give the same answer offline.
- Self-tests never touch the public site: a guard counts such requests and the total must be 0.
- Names are whole words in camelCase: `customerBuilder`, not `custBldr`, because a reader should never decode a name (docs/decisions/0003).
- Every number on the run report is computed by code from the run's files, never written by hand (docs/decisions/0010).
- No `waitForTimeout`, no `networkidle`, no `test.only`. Wait for what the test needs: a response, or a web-first assertion.
- Write plain words in docs and messages: short sentences, no jargon a newcomer would have to look up, and no long dashes.
- Add a decision record in `docs/decisions/` when a change makes a trade off someone could later question.

## When you finish

- Say what you changed, which checks you ran and their results. If a check was not run, say so.
- Commit messages: a short first line saying what changed, then why, in plain words.
- Never push, force push or tag on the remote: the maintainer does that.
