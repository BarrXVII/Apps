#!/bin/sh
# Scarica in lib/ le librerie che il gioco usa: three.js e il riconoscimento delle mani (MediaPipe).
set -e
cd "$(dirname "$0")"
npm ci --ignore-scripts
mkdir -p lib
cp node_modules/three/build/three.module.js node_modules/three/build/three.core.js lib/
M=node_modules/@mediapipe/tasks-vision
cp $M/vision_bundle.mjs lib/vision.js
cp $M/wasm/vision_wasm_internal.js $M/wasm/vision_wasm_internal.wasm lib/
[ -f lib/mano.bin ] || curl -fsS -o lib/mano.bin https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task
