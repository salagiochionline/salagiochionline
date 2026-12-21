#!/bin/bash
# Costruisce rapiliardi/ (game.js, index.html, core.js, home.js, hud.css) da questi sorgenti.
# Three.js, gli addon in jsm/, il carattere e assets/ stanno già in rapiliardi/ e non si toccano.
set -e
cd "$(dirname "$0")"
OUT=../../rapiliardi
cat src/00-head.js src/00b-assets.js src/00c-split.js src/01-world.js src/02-tex.js src/02b-tex2.js src/03-models.js src/03b-tools.js src/04-scene.js src/04b-assetscene.js src/04c-walls.js \
    game/g1-engine.js game/g2-player.js game/g3-tools.js game/g4-robots.js game/g5-world.js game/g6-fx.js game/g7-hud.js game/g8-end.js game/g9-main.js > $OUT/game.js
cp game/index.html game/core.js game/home.js game/copertina.jpg $OUT/
cat game/hud-base.css game/hud-extra.css > $OUT/hud.css
node --check $OUT/core.js && node --check $OUT/home.js && cp $OUT/game.js /tmp/rapiliardi-check.mjs && node --check /tmp/rapiliardi-check.mjs
echo "rapiliardi costruito"
