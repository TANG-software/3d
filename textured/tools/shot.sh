#!/usr/bin/env bash
# Render the model headlessly, so a change can be checked without a GPU.
#   tools/shot.sh                       -> shots/riverbank.png
#   tools/shot.sh aerial shots/a.png    -> a named view
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
view="${1:-riverbank}"
out="${2:-$here/shots/$view.png}"
mkdir -p "$(dirname "$out")"
chrome="${CHROME:-google-chrome}"
"$chrome" --headless --disable-gpu --enable-unsafe-swiftshader \
  --use-gl=angle --use-angle=swiftshader --hide-scrollbars \
  --window-size=1280,720 --virtual-time-budget=24000 \
  --screenshot="$out" "file://$here/index.html?view=$view&still=1" >/dev/null 2>&1
echo "wrote $out"
