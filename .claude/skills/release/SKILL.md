---
name: release
description: Use when preparing a new version of this framework for release. Prepares the version, the changelog and the checks; the maintainer pushes and publishes.
---

# Prepare a release

Claude prepares a release on a local branch. The maintainer reviews it, pushes it and publishes the GitHub release. Never push, tag on the remote or publish yourself.

## 1. Check the starting point

- `git status` is clean and the branch is up to date with `main`.
- The last nightly run on the site is green, or every red test has a known cause.

## 2. Run every check

Run them one by one, and stop at the first failure:

```
npm run lint
npm run typecheck
npm run test:unit
npm run test:mutation
npm run test:self
npm run test:sample
npm run test:bdd
```

The sample suite and the business flows run against the public site: run each three times in a row and expect three green runs.

## 3. Write the release

- Choose the version by semantic versioning: a breaking change to fixtures, page objects or configuration is a major version; new features are a minor one; fixes only are a patch.
- Set `version` in `package.json` (`npm version <version> --no-git-tag-version`).
- Add a section to `CHANGELOG.md`: Added, Changed, Fixed, each line in plain words a user understands.
- If a decision changed, add or update a record in `docs/decisions/`.
- Commit with the message `Release <version>`.

## 4. Hand over

Tell the maintainer the commit, the check results and the commands to run:

```
git push origin main
git tag -a v<version> -m "Release <version>"
git push origin v<version>
```

Then the maintainer publishes the GitHub release from the tag, with the changelog section as its text.
