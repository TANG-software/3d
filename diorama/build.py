#!/usr/bin/env python3
"""Builds one self-contained HTML file from a model module.

    python3 tools/build.py forest            -> dist/forest.html
    python3 tools/build.py all               -> every file in models/

The output inlines three.js and the model, so it opens by double-click with no
server and no network.
"""
import os
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))


def build(name):
    viewer = open(os.path.join(ROOT, "shell.html"), encoding="utf-8").read()
    three = open(os.path.join(ROOT, "three.min.js"), encoding="utf-8").read()
    model = open(os.path.join(ROOT, "src", name + ".js"), encoding="utf-8").read()

    if "</script" in three or "</script" in model:
        raise SystemExit("a source file contains </script and would break the page")

    out = viewer.replace("/*__THREE__*/", three).replace("/*__MODEL__*/", model)
    os.makedirs(os.path.join(ROOT, "dist"), exist_ok=True)
    path = os.path.join(ROOT, "dist", name + ".html")
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(out)
    print("built dist/%s.html  (%.0f KB)" % (name, os.path.getsize(path) / 1024))


if __name__ == "__main__":
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    target = sys.argv[1]
    if target == "all":
        for f in sorted(os.listdir(os.path.join(ROOT, "models"))):
            if f.endswith(".js"):
                build(f[:-3])
    else:
        build(target)
