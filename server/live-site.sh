#!/bin/bash
# Puts the released Last Man Standing into the site that is about to be
# published (.github/workflows/pages.yml), so merging to main changes nothing
# for players:
#
#   server/live-site.sh <live ref> <site folder>
#
#   <site>/lms/              the game as it is on the live branch, with its fonts, music and films
#   <site>/games/lms.html    main's page: players are sent on to /lms/. Tests
#                            (framed, or ?test), ?dev, ?server, ?online and
#                            ?galaxy (a preview of main's galaxy, Phex) stay.
set -euo pipefail
ref=$1 site=$2
mkdir "$site/lms"
# its letters, music and the films' sound (docs/opening-film.md) too, as far as that release has them
mapfile -t media < <(git ls-tree -d --name-only "$ref" media/fonts media/music media/films)
git archive "$ref" games ui src "${media[@]}" test-errors.js version.js | tar -x -C "$site/lms"
cat > "$site/lms/index.html" <<'HTML'
<!doctype html>
<meta charset="utf-8">
<title>Last Man Standing · Pointella</title>
<meta http-equiv="refresh" content="1; url=games/lms.html">
<script>location.replace('games/lms.html' + location.search);</script>
<a href="games/lms.html">Last Man Standing</a>
HTML
page="$site/games/lms.html"
grep -q '^<meta charset="utf-8">$' "$page"
sed -i '0,/^<meta charset="utf-8">$/s##&\n<script>if (top === self \&\& !/[?\&](test|dev|server|online|galaxy)\\b/.test(location.search)) location.replace("../lms/" + location.search);</script>#' "$page"
grep -q 'location.replace("../lms/"' "$page"
