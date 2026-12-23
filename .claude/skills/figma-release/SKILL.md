---
name: figma-release
description: "Version the Spartan DS Figma library with semantic versioning and write its release notes. Snapshots the library (components, properties, variables, modes, styles, pages), compares it with the last released snapshot, suggests the next version, drafts the publish description and changelog entry, then saves a named Figma version, renames the file to include the version and updates figma/CHANGELOG.md. Use when Iroshan asks for 'publish note', 'publish note + version', 'release the Figma library', 'what changed in Figma', 'bump the Figma version' or runs /figma-release."
---

# figma-release

Gives the Spartan DS Figma library (`fileKey PhcMPmdpkpgxH3N83SvpBY`) a semantic version and a changelog. Decision: PRO-009 in `decisions/process.md`.

Figma has no API to publish a library. This skill prepares everything, saves a named version in Figma's version history, and gives Iroshan the description to paste into the Publish dialog. Iroshan clicks Publish.

## Files

- `figma/CHANGELOG.md`: one entry per version, newest first. The first `## v` heading is the current version.
- `figma/snapshot/`: the snapshot of the last released version (`meta.json`, `components.json`, `variables.json`, `styles.json`). Never edit these by hand.
- `snapshot.js` (this folder): the read-only Plugin API script that takes a snapshot.
- `diff.mjs` (this folder): compares two snapshots and suggests the version.

## Version rules

| Change | Bump |
| --- | --- |
| Removed or renamed component, property, variant option, variable, collection, mode or style. A variable that changed type or collection. | Major (minor while the version is 0.x) |
| Added component, property, variant option, variable, collection, mode or style | Minor |
| Visual or layout change, new default value, new variable values, description, scopes, pages | Patch |

Renames count as breaking because code, docs and tokens refer to things by name. While the version is `0.x`, the library is not stable yet, so a breaking change bumps the minor. Iroshan decides when to go to `1.0.0`. The Figma version is separate from the `@spartan/components` package version.

## Steps

### 1. Connect

1. Use Figma Console MCP first (PRO-008). Call `figma_get_status` with `probe: true`. If it is not connected, ask Iroshan to open the Desktop Bridge plugin in the Spartan DS file. If that is not possible, use the official Figma MCP: load `figma:figma-use`, run the scripts through `use_figma`, and save the version with `save_file_version`.
2. Confirm the connected file key is `PhcMPmdpkpgxH3N83SvpBY`. Stop if it is another file.

### 2. Read the current version

Read the first `## v` heading in `figma/CHANGELOG.md`. If there is none and `figma/snapshot/` is empty, this is the **baseline**: the version is `0.1.0` (or the one Iroshan names) and the notes say "Baseline of the library", with counts of components, variables and styles.

### 3. Take a snapshot

Run `snapshot.js` four times through `figma_execute`, with `PART` set to `meta`, `components`, `variables` and `styles`. Send the file's text with only the `PART` line changed. Save each result exactly as returned to `$TMPDIR/figma-release/new/<PART>.json`. The script only reads; do not add writes to it.

### 4. Compare

```sh
node .claude/skills/figma-release/diff.mjs figma/snapshot "$TMPDIR/figma-release/new" <current-version>
```

For a baseline, compare against an empty folder. The script prints the suggested version and the raw changes grouped as Breaking, Added and Changed. If it says there are no changes, tell Iroshan and stop.

If Iroshan named a version, use it. If it is lower than the suggestion (for example a patch when something was removed), say why and ask once.

### 5. Draft the notes

Turn the raw lines into short, plain notes. Group by component or collection and merge related lines. Never add a change the diff does not show. You may add the reason from the Linear issue or decision behind a change when you know it. Follow the writing rules: simple English, no em dashes.

Draft four things and show them to Iroshan:

1. **Version:** `vX.Y.Z`.
2. **File name:** the current file name with ` vX.Y.Z` added or replacing the old version, for example `Spartan DS v0.2.0`.
3. **Publish description:** at most three short sentences for the Figma Publish dialog. Put breaking changes first.
4. **Changelog entry:**

```md
## vX.Y.Z - YYYY-MM-DD

Figma version: <filled in after saving>

### Breaking

- ...

### Added

- ...

### Changed

- ...
```

Leave out empty sections. Stop here and wait for Iroshan to confirm or edit (FIG-002: one confirmed step at a time).

### 6. Apply

After Iroshan confirms:

1. **Rename the file** through `figma_execute`: set `figma.root.name` to the new name and return it. If it throws or the name does not change, tell Iroshan the exact name to set by hand.
2. **Save the named version** through `figma_execute`: `const v = await figma.saveVersionHistoryAsync('vX.Y.Z', description); return v.id;`, using the publish description. Write the returned ID in the changelog entry.
3. **Update the repo:**
   - Add the entry at the top of `figma/CHANGELOG.md`, below the intro.
   - Replace the files in `figma/snapshot/` with the new snapshot.
   - Add a line to the root `CHANGELOG.md` under today's date: `- [Figma] Library vX.Y.Z: <one-line summary>. (figma/CHANGELOG.md)`.
   - Commit on a branch and open a pull request into `dev`. It merges when `validate` passes (PRO-007).
4. **Hand over:** give Iroshan the publish description in a code block and say: in Figma, open the Assets panel, click Publish, paste the description and publish. Figma has no API for this step.

## Rules

- The snapshot script only reads. Never change components, variables or pages in this skill.
- One release per run. Do not save a version or rename the file before Iroshan confirms.
- Only `snapshot.js` output goes into `figma/snapshot/`, so the next comparison is exact.
- If something cannot be done (no connection, rename refused), say so plainly and finish the rest.
