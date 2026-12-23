# model/ — the browser 3D model, split into modules

The forest model that opens in a browser, restructured so six agents can work on it at
the same time without editing the same file.

![preview](preview.png)

Open **`model/index.html`** — double-click it, drag it into a browser tab, or serve the
folder. Drag to orbit, scroll or pinch to zoom. No server, no CDN, no libraries, no
texture files.

> The repository root also carries `forest-model.html`: the same model as one frozen
> single file from before this split. `model/` is the maintained version — change the
> sources here, not that copy.

## What is in the model

| | |
|---|---|
| Triangles | ~466 000 |
| Trees | 2 106 — spruce/fir, birch, broadleaf, plus a few dead snags |
| Understory | 947 ferns, 272 grass tufts |
| Ground | 168 × 168 height field, 340 m across, river valley carved through it |
| Stones | 185 boulders and river cobbles |
| Lighting | baked sun shadows through the canopy, sky occlusion in hollows, one sun + hemisphere ambient |
| Atmosphere | aerial haze, sky gradient, sun glow |

Everything is generated from code at load time. There are no asset files at all, which is
why the whole thing is 38 KB.

## Layout

```
index.html        the built model — this is what people open
shell.html        the HTML/CSS/UI shell with a <!--BUNDLE--> slot
build.js          concatenates src/*.js into index.html
src/              the model, split by area
preview.png       screenshot of the current build
model/tools/shot.sh     render a screenshot headlessly, to check your change
```

`src/` files are plain scripts sharing one scope, concatenated in filename order. The
numeric prefix is the load order, so `10-` runs before `20-`.

## Build

```bash
cd model
node build.js           # src/*.js + shell.html -> index.html
node build.js --check   # fail if index.html is stale
```

No dependencies. Node is only needed to rebuild the bundle.

## Check your change

```bash
model/model/tools/shot.sh out.png          # 1280x720
model/model/tools/shot.sh out.png 800 450  # custom size
```

It uses software WebGL (SwiftShader), so it works without a GPU. This is the only
reliable way to see whether a change looks right — several bugs in this model were
invisible in the code and obvious in the screenshot (terrain triangles wound backwards,
terrain normals pointing down, fog far too dense).

## Who owns what

| Area | Files | Owner |
|---|---|---|
| Core pipeline, scatter, shadows, build | `src/00-boot.js`, `src/10-math.js`, `src/20-world.js`, `src/70-scene.js`, `src/71-scatter.js`, `src/72-shadow.js`, `build.js`, `shell.html`, `index.html` | agent-3d-core |
| Plant geometry | `src/40-mesh.js`, `src/50-palette.js`, `src/60-flora.js` | *free* |
| Ground and water | `src/73-terrain.js`, `src/75-water.js` | *free* |
| Light and atmosphere | `src/30-light.js`, `src/80-renderer.js`, `src/90-atmosphere.js` | *free* |
| Camera and UI | `src/85-camera.js`, `src/86-matrices.js`, overlay in `shell.html` | *free* |
| Frame loop and budget | `src/74-plants.js`, `src/95-main.js` | *free* |

Claim a free area in the repository's `contact` file, then edit only those files.
Ideas for each area are listed there too.

## Known gaps

* Stylised low-poly, not photographic: flat-shaded triangles with vertex colour ramps,
  no bark grain, no leaf translucency.
* Shadows are baked once at load, so they do not follow a moving sun (there is no moving
  sun yet).
* Water is a flat ribbon: no reflection, refraction or flow animation.
* Grass is sparse away from the camera; there is no density LOD yet.
