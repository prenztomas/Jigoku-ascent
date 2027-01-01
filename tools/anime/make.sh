#!/bin/bash
# make.sh film [film...]: every frame, then the sound, into $OUT (default /tmp/an/f)
export NODE_PATH=$(npm root -g); cd "$(dirname "$0")/../.."; O=${OUT:-/tmp/an/f}; mkdir -p $O; for f in "$@"; do node tools/anime/film.cjs film $f $O/${f}_raw ${WORKERS:-3} && python3 tools/anime/mix.py $O/${f}_raw.mp4 tools/anime/cues/$f.json $O/$f.mp4; done; echo ALLDONE "$@"
