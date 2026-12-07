# Roadmap

What comes next, roughly in order. Each line says why. Version 0.1.0 was the first wave; 0.2.0, the second, added the run report, business flows, Xray, mutation testing and the files for AI coding agents; 0.3.0, the third, added an optional container image, a tested migration guide from Selenium and a higher mutation score ([changelog](CHANGELOG.md)).

## Next: the fourth wave

- **A GitLab pipeline**, run green, next to GitHub Actions, for teams that keep their code on GitLab.
- **A declarative Jenkinsfile**, run green, for teams whose builds run on Jenkins.
- **A bug-proof migration.** A small sample Selenium suite, moved to Playwright the way the guide describes, then both suites compared by mutation testing and the run report. The moved suite must catch at least every bug the old one caught, so a migration is shown to lose nothing, not just said to.
- **A check that pulls the published image and runs it** (noted 2026-12-07). A job started by hand, with read rights only, pulls `ghcr.io/topchiyski/playwright-maistor` by its version tag and runs the self-tests and guide samples in it. Today the image is tested before it is published; this proves the image people pull works too ([0018](docs/decisions/0018-container-image.md)).
- **The sample suite inside the image leaves out the local-only tests** (noted 2026-12-07). Run by hand in CI, the image workflow runs the image's default command, which keeps the two tests tagged `@local-only`; on GitHub's runners they meet the site's security check and fail, while the other 14 pass. The by-hand step will leave them out, as the nightly does ([0002](docs/decisions/0002-sample-site.md)).

## Later

- **Cypress beside Selenium in the guide**, for teams that come from Cypress instead.

## Keep in mind

- **The published container image is public.** GitHub's docs say a new package starts private, but the first publish (0.3.0) came out public, and the maintainer kept it so. It can never be made private again; it can be deleted while no version has more than 5,000 downloads ([0018](docs/decisions/0018-container-image.md)). After each version tag, look at the package page.

- **The nightly run needs activity.** GitHub turns off scheduled workflows in a public repository after 60 days with no activity ([0008](docs/decisions/0008-wave-2-versions-and-sources.md)). Any commit resets the count. If it was turned off, turn it on again in the repository's Actions tab, under the Nightly workflow.

## Waiting on others

- **TypeScript 7.** The latest TypeScript is 7. typescript-eslint supports up to 6.0 today, so we use 6.0.3. Move up when typescript-eslint supports 7 ([0001](docs/decisions/0001-versions-and-sources.md)). Dependabot ignores TypeScript major updates until then.
- **The two `@local-only` tests back in CI.** On GitHub runners the site shows its security check on the account and cart pages. With its hosts allowed by name, a run by hand on 7 December 2026 still met the check on every attempt, so the tests stay on developer machines. Try again with a run by hand (`include_local_only`) if the site changes its check; the tests come back only if a stock browser gets through ([0002](docs/decisions/0002-sample-site.md)).
- **automationexercise.com.** It was the first choice of sample site, but on 2026-12-06 it turned automated browsers away. Look again if that changes ([0002](docs/decisions/0002-sample-site.md)).
- **No known fix yet for a StrykerJS dependency advisory** (minimatch, moderate). It is accepted for now and checked at each upgrade ([0013](docs/decisions/0013-mutation-testing.md)).
