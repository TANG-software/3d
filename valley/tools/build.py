#!/usr/bin/env python3
"""Build index.html — one self-contained page, no server, no network.

    python3 tools/build.py            # writes index.html
    python3 tools/build.py --out x.html

Everything is inlined: three.js, OrbitControls and every module in src/ inside
one closure, so the page works from a file:// URL and can be dropped on GitHub
Pages unchanged.
"""
import argparse
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "src"

HEAD = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>Forest — procedural 3D model</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; }
  html, body { margin: 0; height: 100%; overflow: hidden; background: #0d1418; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
  canvas { display: block; width: 100%; height: 100%; touch-action: none; }
  .panel {
    position: fixed;
    background: rgba(12, 20, 24, 0.78);
    border: 1px solid rgba(255, 255, 255, 0.10);
    border-radius: 14px;
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    color: #e8eef2;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
  }
  #info { top: 16px; left: 16px; padding: 14px 16px; max-width: 330px; }
  #info h1 { margin: 0 0 4px; font-size: 16px; font-weight: 600; letter-spacing: 0.2px; }
  #info p { margin: 0; font-size: 12px; line-height: 1.45; color: #93a6b1; }
  #stats { margin-top: 8px; font-size: 12px; color: #7fd0a0; font-variant-numeric: tabular-nums; }
  #hint { bottom: 16px; left: 16px; padding: 10px 14px; font-size: 12px; color: #9fb2bd; }
  #hint b { color: #dbe7ee; font-weight: 600; }
  #tools { top: 16px; right: 16px; padding: 8px; display: flex; gap: 8px; align-items: center; }
  button {
    appearance: none; border: 1px solid rgba(255, 255, 255, 0.14);
    background: rgba(255, 255, 255, 0.06); color: #e8eef2; font: inherit;
    font-size: 12px; padding: 8px 12px; border-radius: 9px; cursor: pointer;
    transition: background 120ms ease, border-color 120ms ease;
  }
  button:hover { background: rgba(255, 255, 255, 0.14); border-color: rgba(255, 255, 255, 0.26); }
  button:active { background: rgba(127, 208, 160, 0.28); }
  #fps { font-size: 12px; color: #93a6b1; padding-right: 6px; font-variant-numeric: tabular-nums; }
  @media (max-width: 720px) {
    #info { max-width: 60vw; padding: 10px 12px; }
    #info h1 { font-size: 14px; }
    #info p { display: none; }
    #tools { flex-wrap: wrap; justify-content: flex-end; max-width: 40vw; }
    button { padding: 7px 10px; }
  }
</style>
</head>
<body>
<canvas id="c"></canvas>

<div id="info" class="panel">
  <h1>Forest — procedural 3D model</h1>
  <p>Spruce, pine, birch and oak over a fern understory, with a clear river and
     gravel bars. Every mesh and texture is generated in code — no imported assets.</p>
  <div id="stats"></div>
</div>

<div id="tools" class="panel">
  <span id="fps">—</span>
  <button id="btn-forest">Forest</button>
  <button id="btn-tree">Tree close-up</button>
  <button id="btn-regen">New seed</button>
</div>

<div id="hint" class="panel">
  <b>Drag</b> to orbit &nbsp;·&nbsp; <b>Scroll / pinch</b> to zoom &nbsp;·&nbsp; <b>Right-drag</b> to pan
</div>
"""

TAIL = """
</body>
</html>
"""


def module_order() -> list[pathlib.Path]:
    """Every numbered module in src/, in build order."""
    files = sorted(p for p in SRC.glob("[0-9][0-9]_*.js"))
    if not files:
        raise SystemExit("no src/NN_*.js modules found")
    return files


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=str(ROOT / "index.html"))
    args = ap.parse_args()

    parts = [HEAD, "<script>\n", (SRC / "three.min.js").read_text(), "\n</script>\n<script>\n",
             (SRC / "OrbitControls.js").read_text(), "\n</script>\n<script>\n"]

    names = []
    for f in module_order():
        names.append(f.name)
        parts.append(f"\n// ==== {f.name} ====\n")
        parts.append(f.read_text())
        parts.append("\n")

    parts.append("\n</script>\n")
    parts.append(TAIL)

    html = "".join(parts)
    out = pathlib.Path(args.out)
    out.write_text(html)
    print(f"wrote {out} ({len(html) / 1024:.0f} KB) from {len(names)} modules: {', '.join(names)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
