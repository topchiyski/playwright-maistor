# 0012: Results ready for Xray, and an optional upload

Status: accepted. Date: 2026-12-06.

## Context

Many teams keep their test cases and test runs in Xray, inside Jira. A framework that only writes its own report leaves them to copy results by hand. But this repository has no Jira of its own, and an upload that runs without credentials would fail every night.

## Decision

- Every run writes the two formats Xray imports: JUnit XML for the whole run (`test-results/junit.xml`) and Cucumber JSON for the business flows (`test-results/cucumber.json`, [0009](0009-business-flows-in-gherkin.md)).
- `scripts/upload-to-xray.ts` uploads them to Xray Cloud, through its REST interface, version 2 ([0008](0008-wave-2-versions-and-sources.md)): sign in, import the JUnit XML, and, when `XRAY_IMPORT_CUCUMBER` is true, the Cucumber JSON.
- It is off without settings. With no client id and no client secret it prints one line, `Xray upload skipped: ...`, and succeeds. Half a configuration (a client id without a project key, say) fails with every problem named, so a typo never becomes a silent skip.
- The setting names are in `.env.example`. In CI they come from repository secrets, so the nightly workflow runs the upload step every night and it skips until someone adds them.
- The client uses Node.js's own fetch, not a Playwright request context, so the client secret and the token are never recorded in a trace ([0007](0007-reports-and-what-is-public.md)). Errors name the call and the status, never a secret.
- Tests: unit tests of the settings; self-tests against a fake Xray server on the local address, which check the sign in body, the token on both imports, the query parameters, a refused sign in, and the "off" path run as the real script. Every key and secret in them is made up.
- Nothing here comes from any employer's Xray instance. The interface was read from Xray's public documentation.

## Consequences

- The uploader has never talked to a real Xray Cloud from this repository: there is none. The fake server follows the documented requests and answers; a real instance may add checks. docs/xray.md says how to try it against your own.
- Cucumber import needs scenarios tagged with Xray test keys. The feature files here carry none, so that import is off by default.
- Each upload without `XRAY_TEST_EXECUTION_KEY` creates a new test execution in Jira. A team that runs nightly should either set the key or accept one execution per night.
