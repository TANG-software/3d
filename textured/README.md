# textured/ — the texture pass on the forest model

The model in `../model/` is built from **one flat colour per vertex**. That is its
quality ceiling, and it is why it reads as low-poly rather than as the photographs.

This folder is the answer to that: the same forest, rebuilt with **procedural
textures painted into a `<canvas>` at load time** — bark, needle sprays, leaf
clusters, fern fronds, grass, ground litter, gravel, water ripples. Still no asset
files, still one self-contained HTML file.

Open **`index.html`** — double-click it. Drag to orbit, scroll or pinch to zoom,
buttons switch viewpoint.

![river bank](shots/riverbank.png)

## What is different

| | `model/` (vertex colours) | `textured/` |
|---|---|---|
| Surfaces | one flat colour per vertex | tiled canvas textures + normal maps |
| Conifers | stacked cones | alpha-cut needle **cards**, two crossed per branch, 24–30 whorls |
| Broadleaf | blobs | alpha-cut leaf cluster cards |
| Ferns | blades | a real pinnate frond texture on crossed cards |
| Ground | vertex colour | 512² litter tile (leaves, twigs, moss, stones) + normal map |
| Gravel bar | vertex colour | pebble tile on a ribbon that follows the river |
| Water | flat tint | ripples, sky reflection, clear enough to see the bed |
| Renderer | hand-written WebGL2 | three.js r149 (inlined) |

Measured on the current build: **1 500 trees, 1 022 654 triangles, 8 draw calls**,
rendered headlessly in ~25 s on a software rasteriser (so a real GPU is far faster).

## Build

```bash
node build.js            # src/shell.html + src/three.min.js + src/forest.js -> index.html
./tools/shot.sh          # headless screenshot -> shots/riverbank.png
./tools/shot.sh aerial   # any of: riverbank, forest, canopy, aerial
```

`tools/shot.sh` needs Chrome/Chromium with SwiftShader (`--enable-unsafe-swiftshader`).
It is the only way to check a visual change without a GPU, and it caught every one
of the dozen mistakes below.

## How it was tuned (read this before changing the look)

Every one of these was wrong on the first run and was found by looking at a render:

1. **Colour space.** Hex colours are sRGB; the renderer works in linear and converts
   on output. Using them raw double-brightens everything to near-white.
2. **Sky dome inside the far plane**, or it gets clipped into a black polygon.
3. **Branches need mass.** Thin strips alone read as a pole with spikes; a ragged
   cone of needles behind them makes a conifer.
4. **Whorls must start above head height** (≈0.28 H) or you walk into a wall of
   branches at eye level.
5. **Understory scale** — ferns at tree scale look like agave.
6. **Understory density** — uniform over the whole valley reads as bare ground;
   concentrate it where the camera actually looks.
7. **A clear ring** around the viewpoint, or the first thing you see is a plant.
8. **Gravel is dark**, not beach-white.
9. **Wet stones under the waterline** are much darker than dry ones.
10. **Water needs a real normal map** — a needle texture used as one makes a mirror.
11. **No full-world overlay for the bar** — a ribbon that follows the river, with a
    polygon offset instead of a Y lift, or the seam shows as a line across the frame.
12. **Fog** has to be light enough to see the depth of the forest.

## Porting this into `model/src/`

The module tree uses a hand-written WebGL2 renderer with a 9-float vertex
(position, normal, colour). The texture pass needs 11 floats and a sampler. It is a
contained change, in this order:

1. **`src/40-mesh.js`** — add `uv: []` to `newMesh()`, and give `tri()` optional UVs
   (default `[0,0]`). Every existing builder keeps working unchanged.
2. **`src/80-renderer.js`** — `makeVAO`: stride `9 * 4` → `11 * 4`, add
   `gl.vertexAttribPointer(3, 2, gl.FLOAT, false, stride, 36)`. In the vertex shader
   add `layout(location=3) in vec2 aUv;` and pass it through; in the fragment shader
   sample `texture(uTex, vUv * uUvScale)` and multiply `vCol`.
3. **`src/46-textures.js` (new)** — the canvas factory. Copy the functions from
   `textured/src/forest.js`: `barkTexture`, `needleTexture`, `leafTexture`,
   `fernTexture`, `grassTexture`, `groundTexture`, `gravelTexture`, `normalFrom`.
   Upload with `gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv)`.
4. **`src/60-flora.js`** — replace the conifer cones with crossed alpha cards
   (`addCard` in `textured/src/forest.js`), and give the terrain and rocks world-space
   UVs (`pos.xz * scale`).
5. **`src/73-terrain.js` / `75-water.js`** — ground tile at two scales, gravel ribbon,
   ripple normal.

`model/index.html` and `textured/index.html` are both generated; do not hand-edit
either. `model/` remains the maintained module tree — this folder is the reference
implementation to port from, and it is the one that currently looks most like the
photographs.

## Honest gap list

* Needle cards are still cards: at grazing angles you can see the cross.
* No ambient occlusion in the canopy — the underside of a whorl is as bright as the top.
* Bark UVs are cylindrical on the trunk only; branches are untextured.
* Water has no refraction, so the bed is seen through a flat tint.
* No bloom or light shafts; the sun glow is painted into the sky dome.
* 1.0 M triangles with no LOD or culling — fine on a desktop, heavy on an old phone.
