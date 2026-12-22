#!/bin/bash
# Puts the apps' big files (split-res.mjs) into the release "res", each under its
# SHA-256, before an APK that names them is published:
#
#   android/tools/upload-res.sh <dir> [<dir> ...]        (needs GH_TOKEN)
#
# A file already there is left alone, so a build uploads only what is new. Nothing is
# ever deleted here: an app on a phone that was not updated yet still asks for its own files.
set -euo pipefail
repo=${GITHUB_REPOSITORY:-phexdsa-ui/pointella}
gh release create res --repo "$repo" --latest=false --title "Pointella resources" \
  --notes "The apps' big files (3D models, music, the voice filter), each named by its SHA-256. The apps download from here what they need, once. Please don't delete files: installed apps ask for them." 2>/dev/null || true
id=$(gh api "repos/$repo/releases/tags/res" --jq .id)
# name, size and state of what is there, page by page
there() { local p=1 n; while :; do n=$(gh api "repos/$repo/releases/$id/assets?per_page=100&page=$p" --jq '.[]|select(.state=="uploaded")|"\(.name) \(.size)"'); [ -n "$n" ] || break; echo "$n"; p=$((p + 1)); done; }
have=$(there)
new=0
for f in $(find "$@" -type f | sort); do
  name=$(basename "$f")
  grep -q "^$name " <<<"$have" && continue
  # another branch's build may put the same file there at the same moment: the check below decides
  gh release upload res "$f" --repo "$repo" || echo "could not upload $name (yet)"
  have+=$'\n'"$name -"; new=$((new + 1))
done
# every file is there and whole, or no APK goes out
now=$(there); bad=0
for f in $(find "$@" -type f | sort); do
  grep -q "^$(basename "$f") $(stat -c %s "$f")$" <<<"$now" || { echo "missing in the release: $(basename "$f")"; bad=1; }
done
count=$(wc -l <<<"$now")
echo "$new uploaded, $count files in the release"
[ "$count" -lt 900 ] || echo "::warning::GitHub allows 1000 files in a release: clear old ones out (docs/resources.md)"
exit $bad
