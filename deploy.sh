#!/bin/sh
# Test, pack, copy to the Sprite, restart.
set -e
cd "$(dirname "$0")"; node --test >/dev/null; ./build.sh
S="$HOME/.local/bin/sprite -o imprint-183"
T=$(mktemp); tar -czf "$T" server.mjs package.json lib shared web
$S file push -s nico "$T" /home/sprite/nico-home.tgz </dev/null; rm "$T"
$S exec -s nico --no-stdin -- sh -c 'mkdir -p ~/nico-home && tar -xzf ~/nico-home.tgz -C ~/nico-home && (sprite-env services list | grep -q "/home/sprite/nico-home" && sprite-env services restart nico || { sprite-env services delete nico; sprite-env services create nico --cmd "$(command -v node)" --args server.mjs --dir "$HOME/nico-home" --http-port 8080; }) >/tmp/nico-deploy.log 2>&1; tail -2 /tmp/nico-deploy.log'
