#!/usr/bin/env bash
set -euo pipefail

BINARYEN_VERSION=version_130
INSTALL_ROOT=${XDG_CACHE_HOME:-$HOME/.cache}/inertia/binaryen
INSTALL_DIR=$INSTALL_ROOT/binaryen-$BINARYEN_VERSION

case "$(uname -s)-$(uname -m)" in
  Linux-x86_64) PLATFORM=x86_64-linux ;;
  Linux-aarch64) PLATFORM=aarch64-linux ;;
  Darwin-x86_64) PLATFORM=x86_64-macos ;;
  Darwin-arm64) PLATFORM=arm64-macos ;;
  *) echo "Unsupported platform: $(uname -s)-$(uname -m)" >&2; exit 1 ;;
esac

if [ ! -x "$INSTALL_DIR/bin/wasm-opt" ]; then
  mkdir -p "$INSTALL_ROOT"
  STAGING_DIR=$(mktemp -d "$INSTALL_ROOT/.staging.XXXXXX")
  trap 'rm -rf "$STAGING_DIR"' EXIT
  curl -fsSL "https://github.com/WebAssembly/binaryen/releases/download/$BINARYEN_VERSION/binaryen-$BINARYEN_VERSION-$PLATFORM.tar.gz" \
    | tar -xz -C "$STAGING_DIR"
  rm -rf "$INSTALL_DIR"
  mv "$STAGING_DIR/binaryen-$BINARYEN_VERSION" "$INSTALL_DIR"
fi

echo "$INSTALL_DIR/bin"
