# 0005: TypeScript settings

Status: accepted. Date: 2026-12-06.

## Context

TypeScript 6.0 turns `strict` on by default and sets `types` to an empty list. We want the compiler to catch as much as it can, because a test that compiles but reads `undefined` fails in a confusing way, usually at night.

## Decision

`tsconfig.json` sets, beyond `strict`:

| Setting | What it catches |
|---|---|
| `noUncheckedIndexedAccess` | `items[0]` may be `undefined`. Tests must check before use, which is why several tests read the first product and then check it is defined. |
| `exactOptionalPropertyTypes` | An optional property that is missing is not the same as one set to `undefined`. Keeps request objects honest. |
| `noPropertyAccessFromIndexSignature` | Keys of a record must be read as `record['key']`, so a guessed key looks different from a declared one. |
| `noImplicitOverride` | A method that replaces a parent's method must say `override`. |
| `noImplicitReturns`, `noFallthroughCasesInSwitch` | Every code path returns; no `case` runs into the next by accident. |
| `noUnusedLocals`, `noUnusedParameters` | Dead code fails the type check. |
| `useUnknownInCatchVariables` | A caught error is `unknown` until checked. |
| `verbatimModuleSyntax`, `erasableSyntaxOnly`, `isolatedModules` | Type-only imports are marked, and the code uses no syntax that needs more than removing types. Node.js runs the local test shop (`self-test-site/server.mts`) as TypeScript with no build step. |

Other settings:

- `types: ["node"]`, because TypeScript 6.0 no longer loads every `@types` package by default.
- `module: "preserve"` and `moduleResolution: "bundler"`, with `"type": "module"` in package.json. Playwright and Vitest load the TypeScript themselves; `noEmit` is on, and `tsc` only checks.
- `skipLibCheck`, so the check covers our code and not the type files of our dependencies.

## Consequences

- `npm run typecheck` must pass with no errors before a change is merged; CI runs it on every push.
- TypeScript 7 (the native compiler) is on the roadmap. Version 6.0.3 is the newest that typescript-eslint supports today (see 0001).
