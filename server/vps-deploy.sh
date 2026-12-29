#!/bin/bash
# Puts a version of the game server on the OVH server and restarts it there;
# running matches go on (the takeover). Needs only the user lms, no admin
# rights (docs/lms-vps.md). live.yml runs it on every release; by hand:
#
#   server/vps-deploy.sh [ref] [host]       default: origin/live on 158.69.0.205
#   LMS_KEY=<private key file>              default: ~/.ssh/pointella_lms
#   TRANSLATE_KEY=... TRANSLATE_REGION=...  Microsoft Translator's (docs/lms/translate.md); without them the server keeps those it has
set -euo pipefail
REF=${1:-origin/live}; HOST=${2:-158.69.0.205}; KEY=${LMS_KEY:-$HOME/.ssh/pointella_lms}
cd "$(git rev-parse --show-toplevel)"
if [ -n "${TRANSLATE_KEY:-}" ]; then
  # as people paste them: spaces off, "West Europe" is westeurope
  TK=$(printf %s "$TRANSLATE_KEY" | tr -d '[:space:]'); TR=$(printf %s "${TRANSLATE_REGION:-global}" | tr -d '[:space:]' | tr 'A-Z' 'a-z')
  if [[ $TK =~ ^[A-Za-z0-9]{20,200}$ && $TR =~ ^[a-z0-9]+$ ]]; then
    # through the pipe, so it shows in no process list
    printf 'TRANSLATE_KEY=%s\nTRANSLATE_REGION=%s\n' "$TK" "$TR" | ssh -i "$KEY" -o IdentitiesOnly=yes "lms@$HOST" 'umask 077 && cat > translate.new && mv translate.new translate.env'
  else echo "the translator's key or region does not look right: the server keeps the one it has"; fi
fi
echo "deploying $(git rev-parse --short "$REF") to $HOST"
git archive "$REF" server games ui src test-errors.js version.js | ssh -i "$KEY" -o IdentitiesOnly=yes "lms@$HOST" '
  set -e
  rm -rf app.new && mkdir app.new && tar -x -C app.new
  cd app.new/server && PATH=/opt/node/bin:$PATH npm ci --omit=dev --no-audit --no-fund --loglevel=error --update-notifier=false && cd
  rm -rf app.old; if [ -d app ]; then mv app app.old; fi; mv app.new app
  mkdir -p data .config/systemd/user && chmod 700 data   # what the server keeps (docs/lms/people.md): no release touches it
  cp app/server/lms.service .config/systemd/user/lms.service
  systemctl --user daemon-reload; systemctl --user enable -q lms; systemctl --user restart lms
  for i in 1 2 3 4 5 6 7 8 9 10; do sleep 1; curl -fs -m 3 http://127.0.0.1:8080/health && echo && { journalctl --user -u lms -n 30 --no-pager | grep -E "\[(disk|translate)\]" || true; } && exit 0; done
  echo "the server did not come up:"; journalctl --user -u lms -n 30 --no-pager; exit 1'
