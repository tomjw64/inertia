#!/usr/bin/env bash
set -e

SCRIPT_DIR=$( cd -- "$( dirname -- "${BASH_SOURCE[0]}" )" &> /dev/null && pwd )
INERTIA_CORE_DIR=$(dirname "$SCRIPT_DIR")

PATH="$("$SCRIPT_DIR/install-binaryen.sh"):$PATH"
cd "$INERTIA_CORE_DIR"
wasm-pack build --features web
