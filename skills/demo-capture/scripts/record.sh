#!/bin/bash
# Record one window to .webm, then optionally encode to .mp4.
#
#   ./record.sh --window "Feed | LinkedIn" --seconds 40 --out take.webm
#   ./record.sh --list
#
# Electron is resolved in this order: DEMO_CAPTURE_ELECTRON, a local install,
# then npx. The first run via npx downloads Electron once and caches it.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
APP="$HERE/recorder"

find_electron() {
  if [ -n "${DEMO_CAPTURE_ELECTRON:-}" ]; then echo "$DEMO_CAPTURE_ELECTRON"; return; fi
  if [ -x "$HERE/node_modules/.bin/electron" ]; then echo "$HERE/node_modules/.bin/electron"; return; fi
  for d in "$HOME/Documents/Code"/*/node_modules/.bin/electron; do
    [ -x "$d" ] && { echo "$d"; return; }
  done
  echo "npx:electron"
}

# --mp4 is handled here rather than in the recorder: MediaRecorder writes webm
# with no duration in the header, which makes ffprobe report N/A and confuses
# most editors. A remux fixes that and costs a second.
MP4=""
ARGS=()
for a in "$@"; do
  if [ "$a" = "--mp4" ]; then MP4=1; else ARGS+=("$a"); fi
done

OUT=""
for ((i=0; i<${#ARGS[@]}; i++)); do
  case "${ARGS[$i]}" in
    --out|-o) OUT="${ARGS[$((i+1))]}" ;;
  esac
done

EL="$(find_electron)"
STATUS=0
if [ "$EL" = "npx:electron" ]; then
  npx --yes electron@latest "$APP/main.cjs" "${ARGS[@]}" || STATUS=$?
else
  "$EL" "$APP/main.cjs" "${ARGS[@]}" || STATUS=$?
fi
if [ "$STATUS" -ne 0 ]; then
  echo "recorder exited $STATUS" >&2
  exit "$STATUS"
fi

if [ -n "$MP4" ] && [ -n "$OUT" ]; then
  MP4OUT="${OUT%.webm}.mp4"
  ffmpeg -v error -y -i "$OUT" -c:v libx264 -crf 20 -preset medium -pix_fmt yuv420p \
    -movflags +faststart "$MP4OUT"
  echo "{\"mp4\": \"$MP4OUT\", \"seconds\": $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$MP4OUT")}"
fi
