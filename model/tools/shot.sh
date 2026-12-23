#!/usr/bin/env bash
# Render index.html headlessly so you can actually look at your change.
#
#   tools/shot.sh out.png            # 1280x720, full scene
#   tools/shot.sh out.png 800 450    # custom size
#
# Uses SwiftShader, so it works without a GPU. Needs Chromium or Chrome on PATH.
set -euo pipefail
OUT="${1:-shot.png}"
W="${2:-1280}"
H="${3:-720}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

BIN=""
for c in chromium chromium-browser google-chrome chrome; do
  if command -v "$c" >/dev/null 2>&1; then BIN="$c"; break; fi
done
if [ -z "$BIN" ]; then echo "shot.sh: no chromium/chrome found on PATH" >&2; exit 1; fi

"$BIN" --headless=new --no-sandbox --disable-dev-shm-usage \
  --use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader \
  --hide-scrollbars --window-size="$W,$H" --virtual-time-budget=9000 \
  --screenshot="$OUT" "file://$ROOT/index.html?shot=1" 2>&1 | grep -E "bytes written|Uncaught" || true
echo "shot.sh: wrote $OUT"
