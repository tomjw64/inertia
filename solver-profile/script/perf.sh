#!/usr/bin/env bash
set -euo pipefail

ORIGINAL_DIR=$(pwd)
SCRIPT_DIR=$( cd -- "$( dirname -- "${BASH_SOURCE[0]}" )" &> /dev/null && pwd )
PROFILE_DIR=$(dirname $SCRIPT_DIR)

TOOLCHAIN=()
if [[ -n ${NIGHTLY:-} ]]; then
  TOOLCHAIN=(+nightly)
fi

cd $PROFILE_DIR
if [[ $(cat /proc/sys/kernel/kptr_restrict) -ne 0 ]]; then
  echo 0 | sudo tee /proc/sys/kernel/kptr_restrict
fi
if [[ $(cat /proc/sys/kernel/perf_event_paranoid) -ne -1 ]]; then
  echo -1 | sudo tee /proc/sys/kernel/perf_event_paranoid
fi
RUSTFLAGS="-C force-frame-pointers=yes" cargo "${TOOLCHAIN[@]}" build --release
perf record --call-graph dwarf target/release/solver-profile $@
perf script | inferno-collapse-perf > stacks.folded
cat stacks.folded | inferno-flamegraph > flamegraph.svg
cd $ORIGINAL_DIR
