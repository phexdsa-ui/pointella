#!/bin/bash
# Sets up a fresh Ubuntu server (24.04 or newer) for the Last Man Standing server, once
# (docs/lms-vps.md). Phex runs it with admin rights; the rest (deploys,
# restarts) then works as the user lms, with no admin rights:
#
#   sudo bash vps-setup.sh <name>        name: what the game connects to, e.g. 158-69-0-205.sslip.io
#
# Installs Node (from nodejs.org, checked), Caddy (https with a free
# certificate) and a firewall (only ssh, http, https); makes the user lms,
# who may log in with the keys the user ubuntu has, and runs the server as
# lms's own service. Running it again changes nothing that is already there.
set -euo pipefail
NAME=${1:?the server name, for example 158-69-0-205.sslip.io}
NODE=v22.12.0
[ "$(id -u)" = 0 ] || { echo "run it with sudo"; exit 1; }

apt-get update -q
DEBIAN_FRONTEND=noninteractive apt-get install -y -q caddy ufw unattended-upgrades curl xz-utils

# Node
case "$(dpkg --print-architecture)" in amd64) A=x64;; arm64) A=arm64;; *) echo "no Node for this machine"; exit 1;; esac
if [ ! -x "/opt/node-$NODE-linux-$A/bin/node" ]; then
  T=$(mktemp -d "${TMPDIR:-/tmp}/vps-setup.XXXXXX"); trap 'rm -rf "$T"' EXIT
  curl -fsSL -o "$T/node.tar.xz" "https://nodejs.org/dist/$NODE/node-$NODE-linux-$A.tar.xz"
  curl -fsSL -o "$T/SHASUMS256.txt" "https://nodejs.org/dist/$NODE/SHASUMS256.txt"
  echo "$(grep " node-$NODE-linux-$A.tar.xz\$" "$T/SHASUMS256.txt" | cut -d' ' -f1)  $T/node.tar.xz" | sha256sum -c -
  tar -xJf "$T/node.tar.xz" -C /opt
fi
ln -sfn "/opt/node-$NODE-linux-$A" /opt/node

# the user lms: at first with the same keys as ubuntu; keys added later (the release key) stay
id lms >/dev/null 2>&1 || useradd --create-home --shell /bin/bash lms
install -d -o lms -g lms -m 700 /home/lms/.ssh
[ -f /home/lms/.ssh/authorized_keys ] || install -o lms -g lms -m 600 /home/ubuntu/.ssh/authorized_keys /home/lms/.ssh/authorized_keys
loginctl enable-linger lms

# the server's settings: a secret of its own, made once
ENV=/home/lms/lms.env
if [ ! -f "$ENV" ]; then
  umask 077
  printf 'PORT=8080\nHOST=127.0.0.1\nMAX_SEATS=400\nSEAL_KEY=%s\n' "$(head -c 32 /dev/urandom | base64 | tr -d '/+=')" > "$ENV"
  chown lms:lms "$ENV"
fi
install -d -o lms -g lms /home/lms/.config /home/lms/.config/systemd /home/lms/.config/systemd/user
# the same as server/lms.service, which every deploy puts there again
cat > /home/lms/.config/systemd/user/lms.service <<'UNIT'
[Unit]
Description=Last Man Standing server
[Service]
WorkingDirectory=%h/app/server
Environment=DATA_DIR=%h/data
EnvironmentFile=%h/lms.env
EnvironmentFile=-%h/translate.env
ExecStart=/opt/node/bin/node --experimental-sqlite lms/main.js
Restart=always
RestartSec=2
TimeoutStopSec=20
[Install]
WantedBy=default.target
UNIT
chown lms:lms /home/lms/.config/systemd/user/lms.service

# https in front of it
cat > /etc/caddy/Caddyfile <<CADDY
$NAME {
	reverse_proxy 127.0.0.1:8080
}
CADDY
systemctl reload caddy || systemctl restart caddy

# only ssh, http and https from outside
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

echo "done: https://$NAME (the game server starts with the first deploy)"
