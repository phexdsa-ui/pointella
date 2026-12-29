#!/bin/sh
# The picture with all models and the fleets' cards, again (docs/cards.md):
#   PW_MODULES=<folder>/node_modules sh tools/cards/make.sh <pictures folder> <out folder>      needs python3 with Pillow
set -e; H=$(dirname "$0"); mkdir -p "$1" "$2"; node "$H/render.mjs" "$1"; python3 "$H/crop.py" "$1"; node "$H/collage.mjs" "$1" "$2/all-models.png"; node "$H/fleet-cards.mjs" "$1" "$2"
python3 -c "import sys;from PIL import Image;d=sys.argv[1]+'/all-models';i=Image.open(d+'.png').convert('RGB');print(i.size);i.save(d+'.jpg',quality=90);i.resize((1500,i.height*1500//i.width),3).save(d+'-card.jpg',quality=88)" "$2"
