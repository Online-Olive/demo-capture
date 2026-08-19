#!/bin/bash
# Reports the second at which a red underline or highlight appears in a take.
#
#   ./find-underline.sh take.mp4 W:H:X:Y
#
# Crop a TIGHT band over where the underline sits. Full resolution only: the
# underline is 2px tall and any downscale averages it away, which reads as
# "no underline" on a take that has one. Find the band by extracting one frame
# and looking at it, not by arithmetic.
set -euo pipefail
VIDEO=$1
CROP=$2
W=$(echo "$CROP" | cut -d: -f1)
H=$(echo "$CROP" | cut -d: -f2)

ffmpeg -v error -i "$VIDEO" -vf "crop=${CROP},fps=1" -f rawvideo -pix_fmt rgb24 - \
  | W=$W H=$H python3 -c '
import sys, os
w, h = int(os.environ["W"]), int(os.environ["H"])
frame = w * h * 3
data = sys.stdin.buffer.read()
prev = None
for f in range(len(data) // frame):
    b = data[f*frame:(f+1)*frame]
    # Red-dominant and bright enough to be paint rather than dark text.
    n = sum(1 for i in range(0, frame, 3) if b[i] - b[i+1] > 60 and b[i] > 110)
    state = "UNDERLINE" if n >= 15 else "-"
    if state != prev:
        print(f"  {f:3d}s  redpx={n:<6d} {state}")
        prev = state
'
