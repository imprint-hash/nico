#!/bin/sh
# Test, copy to the Sprite, restart.
set -e
cd "$(dirname "$0")"; node --test >/dev/null
S="$HOME/.local/bin/sprite -o imprint-183"
T=$(mktemp); tar --exclude=.git --exclude=node_modules --exclude=data --exclude=art --exclude=voices --exclude=web/vendor -czf "$T" .
$S file push -s nico "$T" /home/sprite/nico.tgz </dev/null; rm "$T"
$S exec -s nico --no-stdin -- sh -c 'mkdir -p ~/nico && tar -xzf ~/nico.tgz -C ~/nico && (sprite-env services restart nico || sprite-env services create nico --cmd "$(command -v node)" --args server.mjs --dir "$HOME/nico" --http-port 8080) >/tmp/nico-deploy.log 2>&1; tail -2 /tmp/nico-deploy.log'
