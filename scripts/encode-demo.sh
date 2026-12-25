#!/bin/sh
# Encodes the demo video from the frames scripts/record-demo.mjs wrote (lossless PNG, 60 fps, 2.5x):
#   docs/demo.mp4          full resolution, 60 fps H.264
#   docs/demo-poster.webp  its first frame
#   scripts/encode-demo.sh <framesDir>
# The README's pictures and its animation are not made here: scripts/capture-readme.mjs shoots them.
set -e
F="$1"
if [ -z "$F" ]; then
  echo "usage: scripts/encode-demo.sh <framesDir>" >&2
  exit 2
fi
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ffmpeg -y -loglevel error -framerate 60 -i "$F/f%05d.png" -c:v libx264 -preset slow -crf 16 -tune animation \
  -vf "crop=trunc(iw/2)*2:trunc(ih/2)*2" \
  -pix_fmt yuv420p -movflags +faststart "$ROOT/docs/demo.mp4"
cwebp -quiet -q 90 "$F/f00000.png" -o "$ROOT/docs/demo-poster.webp"
ls -la "$ROOT/docs/demo.mp4" "$ROOT/docs/demo-poster.webp"
