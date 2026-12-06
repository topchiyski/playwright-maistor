# Roadmap

What comes next, roughly in order. Each line says why. Version 0.1.0 was the first wave; the second added the run report, business flows, Xray, mutation testing and the files for AI coding agents ([changelog](CHANGELOG.md)).

## Next

- **A recorded example of the test agents.** The planner on one Toolshop page, then the generator, then a rewrite to this framework's standards, with every change listed, in [docs/ai-agents.md](docs/ai-agents.md). The setup is in place; the example is not recorded yet.
- **A higher mutation score.** The run report's rules (`src/report/insight-rules.ts`) score lowest. More tests there, then the break threshold rises, always to a multiple of five ([0013](docs/decisions/0013-mutation-testing.md)).
- **A Docker image** with the framework and its browsers, for teams that run tests in their own containers.
- **Jenkins and GitLab pipelines**, each run green, next to GitHub Actions, for teams that do not use GitHub.
- **A migration guide** for teams moving an existing suite to this framework's fixtures and page objects.

## Keep in mind

- **The nightly run needs activity.** GitHub turns off scheduled workflows in a public repository after 60 days with no activity ([0008](docs/decisions/0008-wave-2-versions-and-sources.md)). Any commit resets the count. If it was turned off, turn it on again in the repository's Actions tab, under the Nightly workflow.

## Waiting on others

- **TypeScript 7.** The latest TypeScript is 7. typescript-eslint supports up to 6.0 today, so we use 6.0.3. Move up when typescript-eslint supports 7 ([0001](docs/decisions/0001-versions-and-sources.md)). Dependabot ignores TypeScript major updates until then.
- **The two `@local-only` tests back in CI.** On GitHub runners the site shows its security check on the account and cart pages. Its hosts are now allowed by name; a run by hand with `include_local_only` checks whether the check lets a stock browser through. The tests come back only if it does ([0002](docs/decisions/0002-sample-site.md)).
- **automationexercise.com.** It was the first choice of sample site, but on 2026-12-06 it turned automated browsers away. Look again if that changes ([0002](docs/decisions/0002-sample-site.md)).
- **No known fix yet for a StrykerJS dependency advisory** (minimatch, moderate). It is accepted for now and checked at each upgrade ([0013](docs/decisions/0013-mutation-testing.md)).
