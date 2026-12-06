# playwright-maistor

**The last Playwright framework you'll need to study.**

[![CI](https://github.com/topchiyski/playwright-maistor/actions/workflows/ci.yml/badge.svg)](https://github.com/topchiyski/playwright-maistor/actions/workflows/ci.yml)
[![Nightly](https://github.com/topchiyski/playwright-maistor/actions/workflows/nightly.yml/badge.svg)](https://github.com/topchiyski/playwright-maistor/actions/workflows/nightly.yml)

*Maistor* (майстор) is Bulgarian for a master craftsman: the person you call when the job has to be done right, and who shows you how it was done.

This is a test framework built with Playwright and TypeScript. It tests a public practice web shop, [Toolshop](https://practicesoftwaretesting.com), through its pages and its API. It also tests itself, like any other product.

## What it shows

- **UI, API and end to end tests**, with page objects and a typed API client. End to end tests set up through the API and check through the UI.
- **Fixtures** that give each test what it needs: pages, an API client, and a fresh customer account that is deleted after the test.
- **Visual checks** with Playwright's own screenshot comparison, run in CI only.
- **Network control**: third-party trackers are blocked and counted in every test.
- **A framework that tests itself**: unit tests that never use the network, and framework tests against a small shop served on your own machine.
- **Strict code**: strict TypeScript, full names enforced by lint rules, no warnings allowed.
- **CI on GitHub Actions**: fast checks on every push, the full suite every night, and the report published to GitHub Pages.
- **Decision records** for every trade-off, in [docs/decisions](docs/decisions).

## Run it in minutes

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

To run the sample suite against the public Toolshop site:

```sh
npm run test:sample
npx playwright show-report
```

It runs without any settings. To also delete the test accounts it creates, copy `.env.example` to `.env` and fill in the demo admin from the [Toolshop README](https://github.com/testsmith-io/practice-software-testing). See [getting started](docs/getting-started.md).

## Reports

- Last night's full run: [topchiyski.github.io/playwright-maistor](https://topchiyski.github.io/playwright-maistor/)
- Every CI run keeps its HTML report, JUnit XML and failure traces as artifacts for 14 days.

Visual checks run only in CI, on Linux. A local run leaves them out.

## Learn more

- [Getting started](docs/getting-started.md): set up, run, read a report.
- [Architecture](docs/architecture.md): how the parts fit.
- [Writing a test](docs/writing-a-test.md): your first test, step by step.
- [Decision records](docs/decisions): why each choice was made.
- [Contributing](CONTRIBUTING.md), [Changelog](CHANGELOG.md), [Roadmap](ROADMAP.md).

## License

[MIT](LICENSE)
