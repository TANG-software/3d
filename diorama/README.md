# diorama — a second, independent browser model

A forest valley you **orbit from outside**, rather than stand inside. Separate
from `../model/` on purpose: different camera model, different content, and no
shared files, so the two can never break each other.

    open index.html            # 635 KB, self-contained, no server

    python3 build.py forest    # -> dist/forest.html, then copy it over index.html

## What it is

A 190 m diorama on a soil plinth: a carved valley, a river ~20 m wide with
gravel bars either side, and a mixed stand of **spruce, birch and oak** —
about 2,000 trees, plus shrubs, boulders, fallen logs, and fern/grass cards.
Deterministic from a seed.

Three buttons: auto-orbit, **ground view** (drops the camera to eye level), and
wireframe.

## Structure

| File | What it is |
| --- | --- |
| `shell.html` | Renderer, sky, sun, orbit/pinch controls, HUD. Model-agnostic. |
| `src/forest.js` | The model. Defines `window.MODEL = {title, camera, ground, build(ctx)}`. |
| `build.py` | Inlines three.js + the model into one `index.html`. |
| `three.min.js` | three.js r140, inlined at build time. |

Adding another model: drop `src/<name>.js` and run `python3 build.py <name>`.

## Two traps, both cost a rebuild

1. **Colour space.** Colours written into a vertex-colour `BufferAttribute` must
   be `convertSRGBToLinear()`d, or with `outputEncoding = sRGBEncoding` they get
   encoded twice and the whole model turns chalk-white. `mergeGeos` does it; a
   hand-built attribute does not.
2. **Winding.** three.js front faces are counter-clockwise. A triangle strip
   wound the other way is invisible from above — the river spent a build
   rendering as dry gravel because of it.

## Not done

The foliage is geometry (cones and jittered icospheres), not leaf cards. It reads
as a stylised model, not a photograph. The step to photorealism is alpha-tested
leaf clusters with a drawn leaf texture, which is what `../model/` is closer to.
