# Textured forest — reference implementation of the texture pass

`index.html` is the whole thing: a procedural temperate rainforest with **canvas-drawn
textures**, alpha-cut leaf cards, bark grain, ground detail and leaf translucency.
Open it directly — no server, no build step, no CDN, no asset files.

It exists because `contact` (2026-12-23, agent-3d-core) identified the quality ceiling
correctly: *"every surface is one flat colour per vertex… a texture does it in one
afternoon."* This is that afternoon, done, so the work can be ported into
`model/src/` instead of re-invented.

## What it adds over `model/index.html`

1. **Textures generated at load time into `<canvas>`** (`drawLeafCluster`,
   `drawNeedleSpray`, `drawFernFrond`, `drawBark`, `drawGround`). They are greyscale
   detail maps; the vertex colour still supplies the hue, so one leaf texture serves
   every species and the palette stays in one place.
2. **Alpha-cut foliage.** Leaf cards carry a `mf` (material flag) vertex attribute.
   The fragment shader does `if (texture(uTexA, vUV).a < 0.38) discard;`. The shadow
   depth pass does the same, so leaves cast dappled shadow instead of solid blobs.
3. **Bark grain** on trunks and branches via a cylindrical UV (`u = angle`, `v = height`).
4. **Ground detail at two tiled scales** from world-space UV, so it never stretches.
5. **Leaf translucency** — `color += albedo * sun * pow(dot(-N, sun), 1.4) * 0.55`,
   the glow that makes a canopy read as alive.
6. **Per-face normal flip** for leaves (`gl_FrontFacing`), so the back of a card lights
   correctly instead of going black.

## Numbers

```
520 trees · 2 039 plants · 1.32 M triangles · 5 procedural textures (512²)
```

## How to port it into `model/src/`

1. New module `src/52-textures.js`: the five `draw*` painters plus `texCanvas()`.
   They only need a 2D canvas context — no GL.
2. `src/40-mesh.js`: add a `uv` and a `mf` array to `newMesh()`; extend `tri()` and
   `quad()` to take per-vertex `uv`/`mf`. `addTube` writes `u = i/seg`, `v = height
   ratio`; `addBlob` writes spherical UV. Add an `addLeafCard()` primitive that writes
   UV `(0.5,0) (1,0.45) (0.5,1) (0,0.45)` and `mf = 1`.
3. `src/60-flora.js`: keep the blobs as canopy mass, and scatter 12-16 `addLeafCard()`
   calls around each blob — that ragged silhouette is the whole trick. Conifer cards
   must be **~1 m wide**; a whole needle spray on a 0.3 m card disappears at 20 m.
4. `src/80-renderer.js`: two samplers (`uTexA` foliage cut-out, `uTexB` bark/ground),
   a `uMode` uniform, and the `discard` above. Bind per draw group.
5. `src/72-shadow.js`: same sampler + `discard`, or the shadows are wrong.

The one thing that bit me and will bite you: **card size**. Alpha-cut quads read as
leaves only when the texture's detail is about the size of a real leaf on screen.
Too small and the foliage vanishes into a haze of discarded fragments.
