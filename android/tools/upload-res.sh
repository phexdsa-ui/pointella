#!/bin/bash
# Puts the apps' big files (split-res.mjs) into the release "res", each under its
# SHA-256, before an APK that names them is published:
#
#   android/tools/upload-res.sh <dir> [<dir> ...]        (needs GH_TOKEN)
#
# GitHub allows 1000 files in a release: when "res" is nearly full, new ones go into "res-2", then
# "res-3", "res-4", made when they are needed. ResFiles.java (TAGS) looks in the same ones, in that order.
#
# A file already there is left alone, so a build uploads only what is new. Nothing is
# ever deleted here: an app on a phone that was not updated yet still asks for its own files.
set -euo pipefail
repo=${GITHUB_REPOSITORY:-phexdsa-ui/pointella}
tags=(res res-2 res-3 res-4)
full=${RES_FULL:-980} # a little room: two branches may upload at the same moment
make() {
  gh release create "$1" --repo "$repo" --latest=false --title "Pointella resources${1#res}" \
    --notes "The apps' big files (3D models, music, the voice filter), each named by its SHA-256. The apps download from here what they need, once. Please don't delete files: installed apps ask for them." 2>/dev/null || true
}
# name and size of what is in one release, page by page; nothing when there is no such release. Any other answer than
# "not there" ends the run: a list that is only half read would send files where they are already, or no longer fit
there() {
  local id p=1 n
  id=$(gh api "repos/$repo/releases/tags/$1" --jq .id 2>&1) || { grep -q "HTTP 404" <<<"$id" && return 0; echo "$id" >&2; return 1; }
  while :; do n=$(gh api "repos/$repo/releases/$id/assets?per_page=100&page=$p" --jq '.[]|select(.state=="uploaded")|"\(.name) \(.size)"') || return 1; [ -n "$n" ] || break; echo "$n"; p=$((p + 1)); done
}
make res
have=""; at=-1; count=0
for i in "${!tags[@]}"; do
  got=$(there "${tags[$i]}"); n=$(grep -c . <<<"$got" || true)
  have+="$got"$'\n'
  if [ "$at" -lt 0 ] && [ "$n" -lt "$full" ]; then at=$i; count=$n; fi # the first with room
done
new=0
for f in $(find "$@" -type f | sort); do
  name=$(basename "$f")
  grep -q "^$name " <<<"$have" && continue
  while [ "$at" -ge 0 ] && [ "$count" -ge "$full" ]; do # full now: the next one with room
    at=$((at + 1)); [ "$at" -lt "${#tags[@]}" ] || { at=-1; break; }
    got=$(there "${tags[$at]}"); count=$(grep -c . <<<"$got" || true)
  done
  [ "$at" -ge 0 ] || { echo "::error::all of ${tags[*]} are full: add one here and in ResFiles.java"; exit 1; }
  [ "$count" -gt 0 ] || make "${tags[$at]}"
  # another branch's build may put the same file there at the same moment: the check below decides
  gh release upload "${tags[$at]}" "$f" --repo "$repo" || echo "could not upload $name (yet)"
  have+="$name -"$'\n'; new=$((new + 1)); count=$((count + 1))
done
# every file is there and whole, or no APK goes out
now=""; bad=0
for t in "${tags[@]}"; do got=$(there "$t"); now+="$got"$'\n'; done
for f in $(find "$@" -type f | sort); do
  grep -q "^$(basename "$f") $(stat -c %s "$f")$" <<<"$now" || { echo "missing in the releases: $(basename "$f")"; bad=1; }
done
echo "$new uploaded, $(grep -c . <<<"$now" || true) files in the releases ${tags[*]}"
exit $bad
