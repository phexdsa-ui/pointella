#!/bin/sh
# The libraries games/dice.html and games/lms.html import from jsdelivr (their importmaps), put in
# android/vendor/npm/<package>@<version>/ with jsdelivr's own paths, so the
# apps serve them from the APK (WebAssets.vendorAsset) and the dice table
# works offline. Same versions as the importmap in games/dice.html.
# Run from android/: sh tools/fetch-vendor.sh
set -e
out=vendor/npm
rm -rf "$out" vendor/tmp && mkdir -p "$out" vendor/tmp
cd vendor/tmp
npm pack three@0.170.0 cannon-es@0.20.0 --silent >/dev/null
mkdir three cannon
tar xzf three-0.170.0.tgz -C three
tar xzf cannon-es-0.20.0.tgz -C cannon
cd ../..
t="$out/three@0.170.0"
mkdir -p "$t/build" "$t/examples/jsm"
cp vendor/tmp/three/package/build/three.module.js "$t/build/"
# three.module.js may import its core from a file next to it (newer builds)
for f in three.core.js; do [ -f "vendor/tmp/three/package/build/$f" ] && cp "vendor/tmp/three/package/build/$f" "$t/build/"; done
for d in geometries math environments objects lines; do cp -r "vendor/tmp/three/package/examples/jsm/$d" "$t/examples/jsm/"; done
# the glTF loader for Last Man Standing's opening (games/lms/opening-3d.js: the cast's and the ships' models)
mkdir -p "$t/examples/jsm/loaders" "$t/examples/jsm/utils" "$t/examples/jsm/libs"
cp vendor/tmp/three/package/examples/jsm/loaders/GLTFLoader.js "$t/examples/jsm/loaders/"
cp vendor/tmp/three/package/examples/jsm/utils/BufferGeometryUtils.js "$t/examples/jsm/utils/"
# the film look (src/engine/film.js: Last Man Standing's films, games/film.html)
mkdir -p "$t/examples/jsm/postprocessing" "$t/examples/jsm/shaders"
for f in EffectComposer OutputPass RenderPass UnrealBloomPass Pass ShaderPass MaskPass; do cp "vendor/tmp/three/package/examples/jsm/postprocessing/$f.js" "$t/examples/jsm/postprocessing/"; done
for f in CopyShader OutputShader LuminosityHighPassShader; do cp "vendor/tmp/three/package/examples/jsm/shaders/$f.js" "$t/examples/jsm/shaders/"; done
# and the thick lines of your mothership's rooms (games/interior-designer.html)
mkdir -p "$t/examples/jsm/lines"
for f in LineSegments2 LineSegmentsGeometry LineMaterial; do cp "vendor/tmp/three/package/examples/jsm/lines/$f.js" "$t/examples/jsm/lines/"; done
cp vendor/tmp/three/package/examples/jsm/libs/meshopt_decoder.module.js "$t/examples/jsm/libs/"
c="$out/cannon-es@0.20.0/dist"
mkdir -p "$c"
cp vendor/tmp/cannon/package/dist/cannon-es.js "$c/"
cp vendor/tmp/three/package/LICENSE "$t/LICENSE"
cp vendor/tmp/cannon/package/LICENSE "$out/cannon-es@0.20.0/LICENSE"
rm -rf vendor/tmp
du -sh "$out"/*
