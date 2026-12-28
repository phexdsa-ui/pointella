#!/bin/bash
# The Pointella app moved to phexdsa-ui/pointella-floater (2026-12-28). An installed one still looks for updates in this
# repo's release "app": this puts the APK from there into it, with its number, once. That app then looks for updates in
# its own repo (docs/app-updates.md, "The app that moved").
#
#   android/tools/moved-app.sh [--dry]      (needs GH_TOKEN; run by the Android APK workflow on main)
set -euo pipefail
repo=${GITHUB_REPOSITORY:-phexdsa-ui/pointella}; from=phexdsa-ui/pointella-floater
here=$(curl -fsSL -H "Authorization: Bearer $GH_TOKEN" "https://api.github.com/repos/$repo/releases/tags/app" || true)
if grep -q "$from" <<<"$here"; then echo "the release \"app\" already holds the app from $from"; exit 0; fi
vc=$(curl -fsSL "https://api.github.com/repos/$from/releases/tags/app" | grep -oE 'versionCode [0-9]+' | head -1 | cut -d' ' -f2)
old=$(grep -oE 'versionCode [0-9]+' <<<"$here" | head -1 | cut -d' ' -f2 || true)
[ -n "$vc" ] && [ "$vc" -gt "${old:-0}" ] || { echo "the app there ($vc) is not newer than the one here ($old)"; exit 1; }
dir=$(mktemp -d); curl -fsSL --retry 3 -o "$dir/pointella.apk" "https://github.com/$from/releases/download/app/pointella.apk"
unzip -tq "$dir/pointella.apk"; echo "from $from: versionCode $vc over $old, $(stat -c %s "$dir/pointella.apk") bytes"
[ "${1:-}" = --dry ] && exit 0
gh release delete app --repo "$repo" --cleanup-tag --yes || true
gh release create app "$dir/pointella.apk" --repo "$repo" --latest=false --target "${GITHUB_SHA:-main}" --title "Pointella" \
  --notes "versionCode $vc (Settings › Update in the app reads this). The app moved: this one is from https://github.com/$from and gets its next updates there."
