# 0003: Full names, enforced by lint rules

Status: accepted. Date: 2026-12-06.

## Context

A test framework is read far more often than it is written, often by someone new to it. Short names such as `cfg`, `btn`, `resp` or `e` save a few keystrokes and cost every reader a guess. A review comment asking for full names is easy to forget; a lint rule is not.

## Decision

`npm run lint` fails on short or unclear names. It allows no warnings (`--max-warnings=0`). Three rules do the work:

- `unicorn/name-replacements` (eslint-plugin-unicorn; the successor of `prevent-abbreviations`) reports known abbreviations in variables, functions, classes and file names. Its default list would turn `configuration` into `config`, the opposite of what we want, so that one replacement is switched off. It does not check property names (`checkProperties: false`); see the next section.
- `id-length` requires at least three characters. The exceptions are short English words that read as whole words: `id`, `to`, `of`, `on`, `at`, `by`, `in`, `is`, `as`, `or`, `up`, `ok`. Property names are not checked.
- `@typescript-eslint/naming-convention`: camelCase for values, PascalCase for types and classes, no leading or trailing underscores, and UPPER_CASE allowed only for module-level constants.

## Names we do not choose

Some names are fixed by something outside this code, so the rules leave them alone:

- **Tool options.** Playwright, ESLint and TypeScript name their own options, such as `tsconfigRootDir` or `baseURL`. That is why `unicorn/name-replacements` does not check properties.
- **The API's JSON fields.** Toolshop answers in snake_case (`first_name`, `access_token`). Only files in a `wire` folder may use those names: `src/api/wire/` for the request bodies, and `tests/unit/support/wire/` for the sample answers in unit tests. Everything else reads the answers through `src/api/response-reader.ts` and works with camelCase domain types.
- **Environment variables.** `TOOLSHOP_*` names are allowed as object keys, as they are in `process.env`.
- **Fixtures that need nothing.** Playwright requires an object pattern as a fixture's first argument, even when it is empty. The two places that need `{}` carry a one-line disable comment that says why; `reportUnusedDisableDirectives` makes sure no stale disable comment stays behind.

## Consequences

- A new contributor learns the naming rules from the lint output, not from a review.
- A new external name (a new API field, a new tool option) goes in the right place or gets a named exception here, never a silent disable.
