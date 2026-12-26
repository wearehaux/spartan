# Releasing

`@iroshandezilva/spartan-components` and `@iroshandezilva/spartan-tokens` have separate versions and changelogs. GitHub publishes them to npm. Nobody publishes from their own computer.

## Release

1. Every pull request that changes a package for its users includes a changeset: run `pnpm changeset`, choose the packages and the size of the change, and write one or two sentences for the people who install it.
2. After it merges into `dev`, the `release` workflow opens a pull request named **Version packages**, or updates it. It raises the versions, writes both changelogs and removes the used changesets. It waits there until you want a release.
3. To release, squash merge **Version packages** into `dev` when `validate` passes.
4. Open a pull request from `dev` into `main` and merge it with a **merge commit** when `validate` passes.
5. The `release` workflow publishes to npm, creates the tags and GitHub Releases, and attaches Storybook to the components release. The docs site uses that file.

npm can take several minutes to show a new version. Until then it may answer "not found". Wait; do not publish again.

## Choose the size

| Change | While the version is `0.x` | From `1.0.0` |
| --- | --- | --- |
| Fix that changes no API, or a visual correction | patch | patch |
| New component, property, slot, event or token | minor | minor |
| Removed or renamed component, property, slot, event or token, or a changed default | minor | major |

Changes to stories, tests, tools or docs need no changeset.

When a new tokens version is outside the range that components accepts, components gets a patch release by itself.

## If a release fails

- **Nothing was published:** fix the cause, then run the failed jobs again from the Actions page.
- **One package was published:** run the failed jobs again. Versions already on npm are skipped.
- **A GitHub Release is missing:** run only the `releases` job again. A published release cannot be changed, so each one is created with Storybook already attached.
- **A bad version is on npm:** release a fix as a new version, then mark the bad one with `npm deprecate`. A version number can never be used twice.

## Settings this depends on

| Where | Setting |
| --- | --- |
| npm, both packages | Trusted publisher: repository `wearehaux/spartan`, workflow `release.yml`, environment `npm`, allowed to publish |
| GitHub, Actions, General | "Allow GitHub Actions to create and approve pull requests" is on |
| GitHub, Environments | `npm` accepts deployments from `main` only |
| GitHub, `main` ruleset | Merge commits allowed; linear history and "branch must be up to date" off |

There is no npm token to store or renew. npm checks that the run comes from this repository and `release.yml`, so do not rename that file.

To connect a package again, run this once for each package and approve it with your passkey:

```sh
npm trust github @iroshandezilva/spartan-tokens --repo wearehaux/spartan --file release.yml --env npm --allow-publish
```

npm removes a new connection that has not published within two days.
