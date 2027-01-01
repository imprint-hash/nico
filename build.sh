#!/bin/sh
# Pack the pages with the esbuild already on this computer.
cd "$(dirname "$0")"; NODE_PATH=$HOME/nico/node_modules "$HOME/devx-defi/web/node_modules/.bin/esbuild" src/app.js src/family.js src/setup.js --bundle --format=esm --target=es2022 --minify --outdir=web --log-level=warning
