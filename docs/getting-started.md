# Getting started

## 1. Install

You need:

- **Node.js 26**, the current LTS line. The exact version is in `.nvmrc`. With a version manager: `nvm use` (or `fnm use`).
- **Git.**

Then, in the repository folder:

```sh
npm ci
npx playwright install chromium
```

`npm ci` installs the exact versions in `package-lock.json`. The second command downloads the Chromium build that this Playwright version expects. On Linux, add `--with-deps` to install the system libraries too.

## 2. Run the checks

| Command | What it runs | Network |
|---|---|---|
| `npm run lint` | ESLint, no warnings allowed | none |
| `npm run typecheck` | TypeScript, strict | none |
| `npm run test:unit` | Vitest unit tests of the framework's code | none; any attempt fails the run |
| `npm run test:self` | Playwright tests of the framework against a local shop | your own machine only |
| `npm run check` | all four above | none |
| `npm run test:mutation` | StrykerJS: plants small faults in the framework's code and checks the unit tests catch them; fails below the score in `stryker.config.json` | none |
| `npm run test:sample` | the sample suite against the public Toolshop site, in Chromium | the internet |
| `npm run test:browsers` | the sample suite in Firefox and WebKit | the internet |
| `npm run test:bdd` | the business flows in `features/`, written in Gherkin | the internet |

CI runs `check` and mutation testing on every push. The sample suite and the business flows are not part of `check`: they use a shared public site, so CI runs them once a night, with one worker. To run Firefox and WebKit locally, install them first: `npx playwright install firefox webkit`.

## 3. Settings (optional)

Copy `.env.example` to `.env`. The file is ignored by Git. Every setting has a safe default:

| Variable | Default | What it is |
|---|---|---|
| `TOOLSHOP_BASE_URL` | `https://practicesoftwaretesting.com` | the shop's web address |
| `TOOLSHOP_API_URL` | `https://api.practicesoftwaretesting.com` | the shop's API |
| `TOOLSHOP_ADMIN_EMAIL`, `TOOLSHOP_ADMIN_PASSWORD` | not set | the demo admin, used only to delete the accounts the tests create |

Without the admin settings, the tests still pass. Each test that made an account adds a note to the report that it could not delete it.

The optional Xray upload has its own settings, all starting with `XRAY_`: see [sending results to Xray](xray.md).

A setting with a bad value stops the run at once, with a message that names the variable. For example: `TOOLSHOP_API_URL must be a full web address such as https://api.practicesoftwaretesting.com, but it is "localhost".`

## 4. Read a report

```sh
npx playwright show-report
```

That is Playwright's standard report. The nightly run also publishes a run report beside it, with the view across tests and nights; to build one from your own run, after `npm run test:sample`:

```sh
npx jiti scripts/build-site.ts --trigger "on demand" --commit "$(git rev-parse HEAD)"
```

It writes the site to `site/`: open `site/index.html`.

- Each test shows its steps. A failed test has a screenshot and a video.
- In CI a failed test is run once more, with a trace. Open the trace from the report to step through the page, the network and the console.
- The last line of every run says how many requests were blocked:
  `Request guard: 0 public site requests from 10 self-tests; 24 third-party requests blocked.`
  The self-tests must always send 0 requests to the public site.

## 5. Run one test

```sh
npx playwright test tests/sample/api --project=sample-chromium
npx playwright test --project=sample-chromium --grep @smoke
npx playwright test --project=self-test --ui
```

`--ui` opens Playwright's UI mode, where you can watch each step and pick tests to run.

## Tags

| Tag | Meaning |
|---|---|
| `@smoke` | a few fast tests that show the main paths work |
| `@ui`, `@api`, `@e2e` | the kind of test |
| `@visual` | screenshot comparison; CI on Linux only |
| `@bdd` | a business flow from `features/` |
| `@local-only` | runs on developer machines, left out of the nightly run ([0002](decisions/0002-sample-site.md)) |
| `@report`, `@xray` | self-tests of the run report pages and of the Xray upload |
