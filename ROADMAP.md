# Roadmap

What comes next, roughly in order. Each line says why. Version 0.1.0 was the first wave; 0.2.0, the second, added the run report, business flows, Xray, mutation testing and the files for AI coding agents; 0.3.0, the third, added an optional container image, a tested migration guide from Selenium and a higher mutation score ([changelog](CHANGELOG.md)).

## Next: the fourth wave

- **A GitLab pipeline**, run green, next to GitHub Actions, for teams that keep their code on GitLab.
- **A declarative Jenkinsfile**, run green, for teams whose builds run on Jenkins.
- **A bug-proof migration.** A small sample Selenium suite, moved to Playwright the way the guide describes, then both suites compared by mutation testing and the run report. The moved suite must catch at least every bug the old one caught, so a migration is shown to lose nothing, not just said to.

## Later

- **Cypress beside Selenium in the guide**, for teams that come from Cypress instead.

## Keep in mind

- **The published container image is private until the maintainer makes it public.** The publishing workflow runs on a version tag and starts the package private. Making it public is a setting changed by hand, and it cannot be undone ([0018](docs/decisions/0018-container-image.md)). Until then, the README builds the image from the repository.

- **The nightly run needs activity.** GitHub turns off scheduled workflows in a public repository after 60 days with no activity ([0008](docs/decisions/0008-wave-2-versions-and-sources.md)). Any commit resets the count. If it was turned off, turn it on again in the repository's Actions tab, under the Nightly workflow.

## Waiting on others

- **TypeScript 7.** The latest TypeScript is 7. typescript-eslint supports up to 6.0 today, so we use 6.0.3. Move up when typescript-eslint supports 7 ([0001](docs/decisions/0001-versions-and-sources.md)). Dependabot ignores TypeScript major updates until then.
- **The two `@local-only` tests back in CI.** On GitHub runners the site shows its security check on the account and cart pages. With its hosts allowed by name, a run by hand on 7 December 2026 still met the check on every attempt, so the tests stay on developer machines. Try again with a run by hand (`include_local_only`) if the site changes its check; the tests come back only if a stock browser gets through ([0002](docs/decisions/0002-sample-site.md)).
- **automationexercise.com.** It was the first choice of sample site, but on 2026-12-06 it turned automated browsers away. Look again if that changes ([0002](docs/decisions/0002-sample-site.md)).
- **No known fix yet for a StrykerJS dependency advisory** (minimatch, moderate). It is accepted for now and checked at each upgrade ([0013](docs/decisions/0013-mutation-testing.md)).
