#!/usr/bin/env bash
# Creates a GitHub Release for each package in $PUBLISHED, with its changelog entry as the notes.
# The components release carries Storybook for the docs site. Releases that exist are left alone.
# PUBLISHED='[{"name":"@iroshandezilva/spartan-tokens","version":"0.1.1"}]' scripts/create-releases.sh
set -euo pipefail

while IFS=$'\t' read -r name version; do
  tag="$name@$version"
  if gh release view "$tag" >/dev/null 2>&1; then
    echo "$tag already has a release"
    continue
  fi
  notes=$(awk -v heading="## $version" '/^## /{on = $0 == heading; next} on' "packages/${name#@iroshandezilva/spartan-}/CHANGELOG.md")
  [[ -n "${notes//[[:space:]]/}" ]] || { echo "No changelog entry for $tag" >&2; exit 1; }
  files=()
  latest=false
  if [[ $name == @iroshandezilva/spartan-components ]]; then
    files=(storybook-static.tgz)
    latest=true
  fi
  gh release create "$tag" ${files[@]+"${files[@]}"} --verify-tag --title "$tag" --notes "$notes" --latest="$latest"
done < <(jq -r '.[] | [.name, .version] | @tsv' <<< "$PUBLISHED")
