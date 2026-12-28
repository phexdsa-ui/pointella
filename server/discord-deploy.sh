#!/bin/bash
# Puts the Discord bot on the OVH server and restarts it there (docs/discord-server.md).
# It lives in /home/lms/discord, away from the game, which it does not touch.
# discord.yml runs it; by hand:
#
#   DISCORD_TOKEN=... server/discord-deploy.sh [host]     default: 158.69.0.205
#   LMS_KEY=<private key file>                            default: ~/.ssh/pointella_lms
#   NOTES=<ref>                                           whose release notes are posted, default: origin/live
set -euo pipefail
HOST=${1:-158.69.0.205}; KEY=${LMS_KEY:-$HOME/.ssh/pointella_lms}; NOTES=${NOTES:-origin/live}
[[ ${DISCORD_TOKEN:-} =~ ^[A-Za-z0-9._-]{50,}$ ]] || { echo "DISCORD_TOKEN is missing or does not look like a bot token"; exit 1; }
cd "$(git rev-parse --show-toplevel)"
on() { ssh -i "$KEY" -o IdentitiesOnly=yes "lms@$HOST" "$1"; }

T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
git archive HEAD server/discord | tar -x -C "$T"
git show "$NOTES:docs/release-notes.md" > "$T/server/discord/release-notes.md"

# the token goes in through the pipe, so it shows in no process list
printf 'DISCORD_TOKEN=%s\n' "$DISCORD_TOKEN" | on 'umask 077 && mkdir -p discord/data .config/systemd/user && cat > discord/env.new && mv discord/env.new discord/env'
tar -c -C "$T/server/discord" . | on '
  set -e
  cd discord && rm -rf app.new && mkdir app.new && tar -x -C app.new
  rm -rf app.old; if [ -d app ]; then mv app app.old; fi; mv app.new app
  rm -f data/status.json; cd
  cp discord/app/discord.service .config/systemd/user/discord.service
  systemctl --user daemon-reload; systemctl --user enable -q discord; systemctl --user reset-failed discord 2>/dev/null || true
  systemctl --user restart discord
  # setting up a new server takes a minute or two; what it says is numbers only, this log is public
  for i in $(seq 1 60); do
    sleep 3
    systemctl --user is-active -q discord || break
    if [ $i -ge 5 ] && grep -qE "looking after|waiting|failed:" discord/data/status.json 2>/dev/null; then
      if [ $i -lt 20 ] && grep -q "waiting to be added" discord/data/status.json; then continue; fi
      cat discord/data/status.json; echo
      if grep -qE "\"failed\": 0" discord/data/status.json; then exit 0; fi
      break
    fi
  done
  echo "the bot is not well; the reasons are in: journalctl --user -u discord, and in #bot-log"; exit 1'
