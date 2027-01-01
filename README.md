<img src="docs/assets/maistor-banner.svg" alt="playwright-maistor: a folding ruler in the shape of the letter M. Measure three times, cut once." width="100%">

# playwright-maistor

**The last Playwright framework you'll need to study.**

[![CI](https://github.com/topchiyski/playwright-maistor/actions/workflows/ci.yml/badge.svg)](https://github.com/topchiyski/playwright-maistor/actions/workflows/ci.yml)
[![Nightly](https://github.com/topchiyski/playwright-maistor/actions/workflows/nightly.yml/badge.svg)](https://github.com/topchiyski/playwright-maistor/actions/workflows/nightly.yml)
[![Mutation score](https://img.shields.io/endpoint?url=https%3A%2F%2Ftopchiyski.github.io%2Fplaywright-maistor%2Fmutation%2Fbadge.json)](https://topchiyski.github.io/playwright-maistor/mutation/)
[![Guide samples](https://img.shields.io/endpoint?url=https%3A%2F%2Ftopchiyski.github.io%2Fplaywright-maistor%2Fguide%2Fbadge.json)](https://topchiyski.github.io/playwright-maistor/guide/)

This is a test framework built with Playwright and TypeScript. It tests a public practice web shop, [Toolshop](https://practicesoftwaretesting.com), through its pages and its API. It also tests itself, like any other product.

## Start here

You need [Node.js 26](https://nodejs.org) (the LTS line; `.nvmrc` names the exact version) and Git.

```sh
git clone https://github.com/topchiyski/playwright-maistor.git
cd playwright-maistor
npm ci
npx playwright install chromium
npm run test:unit
npm run test:self
```

The unit tests take about two seconds and need no browser. The self-tests start a small local shop and run against it. Neither touches the internet.

Or open it in the browser with everything installed: [open in GitHub Codespaces](https://codespaces.new/topchiyski/playwright-maistor). A Codespace runs on your own GitHub account: it uses your monthly included hours, then is billed to you.

To run the sample suite against the public Toolshop site:

```sh
npm run test:sample
npx playwright show-report
```

It runs without any settings. To also delete the test accounts it creates, copy `.env.example` to `.env` and fill in the demo admin from the [Toolshop README](https://github.com/testsmith-io/practice-software-testing). See [getting started](docs/getting-started.md).

### Or run it in a container

No Node.js and no browsers to install: you need only [Docker](https://docs.docker.com/get-started/get-docker/). The image is built on Playwright's own image for the same Playwright version, with the browsers inside. The npm route above stays the one for everyday work.

Pull the published image for a release:

```sh
docker pull ghcr.io/topchiyski/playwright-maistor:0.3.0
```

Then use `ghcr.io/topchiyski/playwright-maistor:0.3.0` in place of `playwright-maistor` in the commands below. Or build the image yourself, once:

```sh
docker build --tag playwright-maistor .
```

Run the sample suite. Every result lands in `results/`: the HTML report in `results/html-report`, JUnit XML, the run's JSON results, the business flows' Cucumber files and failure traces.

```sh
mkdir -p results
docker run --rm --init --ipc=host --volume "$PWD/results:/home/pwuser/playwright-maistor/test-results" playwright-maistor
```

Run any other npm script by adding it at the end, for example the self-tests:

```sh
docker run --rm --init --ipc=host --volume "$PWD/results:/home/pwuser/playwright-maistor/test-results" playwright-maistor npm run test:self
```

On Linux, make the folder writable for the image's user first: `chmod a+w results`. To delete the test accounts, add `--env-file .env`. Why it is built this way: [decision 0018](docs/decisions/0018-container-image.md).

## What's inside

- **UI, API and end to end tests**, with page objects and a typed API client. End to end tests set up through the API and check through the UI.
- **Three browsers**: Chromium, Firefox and WebKit every night.
- **Business flows in plain language** (Gherkin, with playwright-bdd) on the same page objects and fixtures as the code tests.
- **Fixtures** that give each test what it needs: pages, an API client, and a fresh customer account that is deleted after the test.
- **Visual checks** with Playwright's own screenshot comparison, run in CI only.
- **Network control**: third-party trackers are blocked and counted in every test.
- **A run report beside the standard one**: health at a glance, flaky tests, where the time goes, trends across nights, and findings from named rules. Every number is computed from the run's files.
- **Results ready for Xray**, as JUnit XML and Cucumber JSON, with an optional uploader.
- **A framework that tests itself**: unit tests that never use the network, framework tests against a small shop served on your own machine, and mutation testing that checks the unit tests catch real faults.
- **Strict code**: strict TypeScript, full names enforced by lint rules, no warnings allowed.
- **CI on GitHub Actions**: fast checks on every push, the full suite every night, and the reports published to GitHub Pages after a check for secrets.
- **Ready for AI coding agents**: Claude Code's project files, Playwright's test agents and browser servers, and a dev container for Codespaces.
- **A migration guide from Selenium**: the same ideas in Selenium WebDriver (Java) and Playwright Test (TypeScript), side by side. Every Playwright sample in it is a test that runs on every push.
- **Decision records** for every trade-off, in [docs/decisions](docs/decisions).

## How it is tested

The fast checks run on every push and every pull request, and the full suite runs every night, on three browsers.

Every CI run also keeps its HTML report, JUnit XML and failure traces as artifacts for 7 days, after the same check for secrets.

Visual checks run only in CI, on Linux. A local run leaves them out.

Last night's full run, at [topchiyski.github.io/playwright-maistor](https://topchiyski.github.io/playwright-maistor/):

- [The run report](https://topchiyski.github.io/playwright-maistor/custom/): the view across tests and across nights ([how it works](docs/decisions/0010-run-report-and-its-history.md)).
- [The standard report](https://topchiyski.github.io/playwright-maistor/standard/): every test's steps, screenshots, videos and traces.
- [The mutation report](https://topchiyski.github.io/playwright-maistor/mutation/): which planted faults the unit tests caught.

## Moving from Selenium

[From Selenium to Playwright](https://topchiyski.github.io/playwright-maistor/guide/) is a guide for teams with Selenium WebDriver tests in Java. It starts with whether to move at all, then a strategy and steps, then one page per concept: locating elements, waiting, assertions, setup and teardown, page objects, API calls, running in parallel and reports. Every Playwright sample comes from [tests/guide](tests/guide) and runs on every push; the Selenium samples are shown, not run, and each links Selenium's documentation. Build and read it on your machine with `npm run guide:dev`. Why it is built this way: [decision 0019](docs/decisions/0019-migration-guide.md).

## Learn more

- [Getting started](docs/getting-started.md): set up, run, read a report.
- [Architecture](docs/architecture.md): how the parts fit.
- [Writing a test](docs/writing-a-test.md): your first test, step by step.
- [Sending results to Xray](docs/xray.md).
- [Working with AI agents](docs/ai-agents.md): Claude Code, the test agents and the browser servers.
- [Decision records](docs/decisions): why each choice was made.
- [Contributing](CONTRIBUTING.md), [Changelog](CHANGELOG.md), [Roadmap](ROADMAP.md), [Security policy](SECURITY.md).

## About the name

*Maistor* (майстор) is Bulgarian for a master craftsman: the person you call when the job has to be done right, and who shows you how it was done.

## About the author

I'm **Stoyan Topchiyski**, a test automation engineer and the creator of [**Kalinka**](https://github.com/topchiyski/kalinka), a free, open source place to learn testing.

Questions, ideas, or something I got wrong? Write to me on [LinkedIn](https://www.linkedin.com/in/stoyan-topchiyski/). All my work and all my accounts are on [my GitHub page](https://github.com/topchiyski).

**More of my repositories**

<p>
  <a href="https://github.com/topchiyski/istqb-hello-world"><img src="https://raw.githubusercontent.com/topchiyski/istqb-hello-world/main/docs/assets/istqb-hello-world-banner.svg" width="32%" alt="testing hello world"></a>
  <a href="https://github.com/topchiyski/java-httpclient"><img src="https://raw.githubusercontent.com/topchiyski/java-httpclient/main/docs/assets/java-httpclient-banner.svg" width="32%" alt="built-in httpclient"></a>
  <a href="https://github.com/topchiyski/var-good-bad-ugly"><img src="https://raw.githubusercontent.com/topchiyski/var-good-bad-ugly/main/docs/assets/var-good-bad-ugly-banner.svg" width="32%" alt="var: good, bad, ugly"></a>
</p>

## License

This project is licensed under the [MIT License](LICENSE).
