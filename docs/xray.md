# Sending the results to Xray

Every run writes results in the two formats Xray imports:

| File | What is in it |
|---|---|
| `test-results/junit.xml` | the whole run, as JUnit XML |
| `test-results/cucumber.json` | the business flows in `features/`, as Cucumber JSON |

You can import them into Xray by hand, or let `scripts/upload-to-xray.ts` do it after each run. The upload is off until you give it credentials. Why it works this way: [decision 0012](decisions/0012-xray-results.md).

## Import by hand

In Jira, open your Xray project, choose to import execution results, pick "JUnit XML" or "Cucumber", and upload the file. Xray creates a test execution with one result per test.

## Upload from your machine

1. In Xray Cloud, create an API key (Xray's global settings, API Keys). It gives you a client id and a client secret.
2. Copy `.env.example` to `.env` (git ignores it) and fill in at least:

   ```
   XRAY_CLIENT_ID=...
   XRAY_CLIENT_SECRET=...
   XRAY_PROJECT_KEY=DEMO
   ```

3. Run the tests, then the upload:

   ```
   npm run test:sample
   npx jiti scripts/upload-to-xray.ts
   ```

   It prints the key of the test execution it created, for example `Xray: JUnit results imported into DEMO-101.`

Optional settings, all in `.env.example`:

- `XRAY_TEST_PLAN_KEY` links the test execution to a test plan.
- `XRAY_TEST_EXECUTION_KEY` imports into an existing test execution instead of creating a new one each time.
- `XRAY_REVISION` records the revision, for example the commit hash.
- `XRAY_IMPORT_CUCUMBER=true` also imports the business flows as Cucumber JSON. Xray links Cucumber scenarios to its tests through tags, so tag each scenario with its test key first (for example `@DEMO-42`).
- `XRAY_BASE_URL` points at another Xray Cloud address, for example a regional one. It must use https.

## Upload from CI

The nightly workflow runs the upload after the tests. Add the settings as repository secrets under the same names (`XRAY_CLIENT_ID`, `XRAY_CLIENT_SECRET`, `XRAY_PROJECT_KEY`, and any optional ones). Until you do, the step prints `Xray upload skipped: XRAY_CLIENT_ID and XRAY_CLIENT_SECRET are not set.` and the run goes on.

The upload uses Node.js's own fetch, so the secret and the token never appear in a Playwright trace or in the published report. The site check before publishing also searches the site for the secret values ([decision 0010](decisions/0010-run-report-and-its-history.md)).

## How it is tested

There is no Xray instance behind this repository. The self-tests in `tests/self-test/xray-upload.spec.ts` start a fake Xray server on the local address and check every request the uploader sends: the sign in body, the token on both imports, and the query parameters. They also check a refused sign in, and that with no settings the real script prints one line and sends nothing. Run them with:

```
npx playwright test --project=self-test --grep @xray
```

If you try the upload against your own Xray Cloud and it answers differently from the fake one, please open an issue with the status and message it printed.
