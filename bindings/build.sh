#!/usr/bin/env bash
# Builds the engine for the browser: ./bindings/build.sh
set -e
cd "$(dirname "$0")/.."
emcc "${1:-bindings/web.cpp}" -std=c++20 -O3 -Iengine -Iexchange -lembind \
  -sMODULARIZE -sEXPORT_ES6 -sSINGLE_FILE -sALLOW_MEMORY_GROWTH \
  -sENVIRONMENT=web,worker -o web/src/engine/chronos.js
echo "Built web/src/engine/chronos.js"
