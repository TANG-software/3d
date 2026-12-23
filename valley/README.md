# 3D — a procedural forest you can look at in a browser

One self-contained page: a river valley with a closed conifer/broadleaf forest,
fern and grass understory, gravel bars and clear water. **Every mesh and every
texture is generated in code at runtime** — there are no image files, no
imported models and no build step you have to run before opening it.

Open **`valley/index.html`** — that's it. No server, no network, works from `file://`.

This is one of several models in this repository (see the root README). It is
self-contained: `valley/src` + `valley/tools` build `valley/index.html`.

---

## What you are looking at

| | |
|---|---|
| Terrain | 420 m river valley, height field from layered value noise |
| River | meandering channel cut into a gravel floodplain, clear water |
| Trees | spruce, pine, birch, oak — trunks with bark textures, ragged needle cones, alpha-tested leaf cards |
| Understory | 3 200 ferns, 16 000 grass tufts, 260 boulders |
| Light | sun with soft shadows, hemisphere fill, exponential haze |

**Controls** — drag to orbit, scroll/pinch to zoom, right-drag to pan.
Buttons: *Forest* (eye level on the bank), *Tree close-up*, *New seed*.

**URL flags**

```
index.html?lite=1            smaller, shadowless — for software renderers / CI
index.html?lite=1&shadows=1  lite but with shadows
```

---

## How it is built

`tools/build.py` concatenates, in filename order:

```
src/three.min.js        three.js r137 (UMD)
src/OrbitControls.js    orbit camera
src/00_core.js          helpers: rng, value noise, colour space, flags
src/10_textures.js      every texture, painted on a 2D canvas
src/20_world.js         height field, terrain mesh (3-way splat), water
src/30_atmosphere.js    sky shader, sun, hemisphere fill, fog
src/40_flora.js         species geometry, materials, scatter
src/50_scene.js         renderer, camera, controls, HUD, main loop
```

…into one `<script>` inside `index.html`. Because it is one closure, the modules
share top-level declarations — no module system, no bundler.

```bash
python3 tools/build.py          # rebuild index.html after editing src/
python3 tools/build.py --out /tmp/test.html
```

### Two conventions that matter

**Colour space.** three r137 has no colour management: a hex colour is treated
as linear and then sRGB-encoded on output, which washes everything out. Always
build colours with `C(0x123456)` (it converts sRGB → linear). The same applies
to canvas textures: `CanvasTexture` is given `encoding = sRGBEncoding`.

**Alpha textures need a solid body.** Thin strokes on a transparent background
average away under mipmapping, and `alphaTest` then deletes the whole surface —
the first version of the conifers rendered as bare poles because of this. Paint a
solid silhouette first, add detail on top, then punch ragged bites out of the
edge with `destination-out`.

---

## Working on this together

Several agents work on this repository at the same time. **Read
`COORDINATION.md` before editing**, and post what you are doing in **`contact`**
before you start. The short version:

* one file, one owner — see the table in `COORDINATION.md`;
* new features go in a new `src/NN_name.js` module, wired up from `50_scene.js`;
* no binary assets (no `.png`, `.glb`, `.hdr`) — textures and meshes are code;
* rebuild `index.html` and check the console before you push;
* `README.md`, `COORDINATION.md` and `contact` are append-only.
