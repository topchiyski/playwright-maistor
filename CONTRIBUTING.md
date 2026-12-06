# Contributing

Thank you for helping. Small, clear changes are the easiest to review.

## Before you start

- For a bug, open an issue with the bug report template.
- For a new idea, open an issue first, so we can agree on it before you spend time on code.

## Set up

Follow [getting started](docs/getting-started.md). You need Node.js 26 (see `.nvmrc`).

## Make the change

1. Create a branch from `main`.
2. Write or change tests first when you can. See [writing a test](docs/writing-a-test.md).
3. Use full words in names. The linter checks this ([0003](docs/decisions/0003-names-and-lint-rules.md)).
4. If you make a trade-off, add a decision record in `docs/decisions/`, numbered after the last one. Say what you chose, why, and what it costs.
5. Add a line under "Unreleased" in [CHANGELOG.md](CHANGELOG.md).

## Check it

```sh
npm run check
```

This runs lint, types, unit tests and self-tests: the same checks CI runs on your pull request. They never touch the public site. If you changed the sample suite, also run `npm run test:sample` once.

Do not commit visual baselines made on your own machine. They come from a CI baseline run ([0006](docs/decisions/0006-visual-checks.md)).

## Open the pull request

Fill in the template. Keep one change per pull request. A reviewer will answer within a few days.

## Be kind

Assume good intent, explain your reasons, and keep feedback about the code.
