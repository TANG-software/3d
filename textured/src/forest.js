/* ============================================================================
   Cedar — a 3D model of the reference forest, built to look like the photos.
   Everything is generated in code: bark, needles, leaves, ferns, gravel and the
   ground are canvas-painted textures on procedurally placed geometry.
   ========================================================================== */
(function () {
  'use strict';

  // ---------------------------------------------------------------- utilities
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rng = mulberry32(20261223);
  const rand = (a, b) => a + (b - a) * rng();
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  function hash2(x, y) {
    let h = x * 374761393 + y * 668265263;
    h = (h ^ (h >> 13)) * 1274126177;
    return ((h ^ (h >> 16)) >>> 0) / 4294967296;
  }
  function vnoise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash2(xi, yi), b = hash2(xi + 1, yi);
    const c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
    return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
  }
  function fbm(x, y, oct) {
    let s = 0, a = 0.5, f = 1;
    for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f); f *= 2.03; a *= 0.5; }
    return s;
  }

  // ---------------------------------------------------------------- canvases
  function canvas(w, h) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    return cv;
  }
  function tex(cv, srgb) {
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (srgb !== false) t.encoding = THREE.sRGBEncoding;
    return t;
  }
  // Height field -> tangent-space normal map.
  function normalFrom(cv, strength) {
    const w = cv.width, h = cv.height;
    const sd = cv.getContext('2d').getImageData(0, 0, w, h).data;
    const out = canvas(w, h);
    const ctx = out.getContext('2d');
    const img = ctx.createImageData(w, h);
    const H = (x, y) => sd[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = (H(x + 1, y) - H(x - 1, y)) * strength;
        const dy = (H(x, y + 1) - H(x, y - 1)) * strength;
        const nx = -dx, ny = -dy, nz = 1;
        const len = Math.hypot(nx, ny, nz);
        const i = (y * w + x) * 4;
        img.data[i] = ((nx / len) * 0.5 + 0.5) * 255;
        img.data[i + 1] = ((ny / len) * 0.5 + 0.5) * 255;
        img.data[i + 2] = ((nz / len) * 0.5 + 0.5) * 255;
        img.data[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const t = tex(out, false);
    return t;
  }

  // ---- bark: vertical furrows, moss at the base ---------------------------
  function barkTexture(birch) {
    const W = 256, H = 512;
    const cv = canvas(W, H);
    const ctx = cv.getContext('2d');
    const r = mulberry32(birch ? 707 : 303);

    ctx.fillStyle = birch ? '#d9d6cb' : '#6a5641';
    ctx.fillRect(0, 0, W, H);

    if (birch) {
      // pale papery bark with dark lenticels
      for (let i = 0; i < 900; i++) {
        const x = r() * W, y = r() * H;
        ctx.fillStyle = `rgba(${40 + r() * 40},${38 + r() * 36},${34 + r() * 30},${0.25 + r() * 0.6})`;
        ctx.fillRect(x, y, 4 + r() * 26, 1 + r() * 3);
      }
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = `rgba(30,28,24,${0.3 + r() * 0.4})`;
        ctx.beginPath();
        ctx.ellipse(r() * W, r() * H, 3 + r() * 9, 6 + r() * 18, r() * 3, 0, 7);
        ctx.fill();
      }
    } else {
      // deep vertical furrows
      for (let i = 0; i < 260; i++) {
        const x = r() * W;
        const w = 1 + r() * 5;
        const dark = 34 + r() * 42;
        ctx.fillStyle = `rgba(${dark},${dark * 0.82},${dark * 0.62},${0.25 + r() * 0.5})`;
        ctx.beginPath();
        let yy = 0;
        ctx.moveTo(x, 0);
        while (yy < H) {
          yy += 18 + r() * 40;
          ctx.lineTo(x + Math.sin(yy * 0.02 + i) * 3 + (r() - 0.5) * 3, yy);
        }
        ctx.lineWidth = w;
        ctx.strokeStyle = ctx.fillStyle;
        ctx.stroke();
      }
      // plates between the furrows
      for (let i = 0; i < 1200; i++) {
        const x = r() * W, y = r() * H;
        const g = 96 + r() * 66;
        ctx.fillStyle = `rgba(${g},${g * 0.82},${g * 0.62},${0.05 + r() * 0.16})`;
        ctx.fillRect(x, y, 1 + r() * 4, 3 + r() * 16);
      }
      // moss creeping up the base
      for (let i = 0; i < 2400; i++) {
        const y = H - Math.pow(r(), 1.5) * H * 0.78;
        const x = r() * W;
        ctx.fillStyle = `rgba(${52 + r() * 40},${86 + r() * 50},${30 + r() * 26},${0.10 + r() * 0.35})`;
        ctx.beginPath();
        ctx.arc(x, y, 1 + r() * 4, 0, 7);
        ctx.fill();
      }
    }
    // fine grain everywhere
    for (let i = 0; i < 11000; i++) {
      const x = r() * W, y = r() * H, a = r() * 0.10;
      ctx.fillStyle = r() > 0.5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a * 0.6})`;
      ctx.fillRect(x, y, 1, 1);
    }
    return cv;
  }

  // ---- conifer needle spray, cut out on transparent ----------------------
  function needleTexture(seed, tint) {
    const W = 256, H = 256;
    const cv = canvas(W, H);
    const ctx = cv.getContext('2d');
    const r = mulberry32(seed);
    ctx.clearRect(0, 0, W, H);

    // a branch stem across the card, needles radiating from it
    const stemY = H * 0.5;
    ctx.strokeStyle = 'rgba(58,44,30,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, stemY + (r() - 0.5) * 8);
    ctx.quadraticCurveTo(W * 0.5, stemY - 14 + (r() - 0.5) * 10, W, stemY + (r() - 0.5) * 10);
    ctx.stroke();

    const needles = 430;
    for (let i = 0; i < needles; i++) {
      const t = r();
      const x = t * W;
      const baseY = stemY - 10 * Math.sin(t * Math.PI) + (r() - 0.5) * 26;
      const side = r() > 0.5 ? 1 : -1;
      const len = 9 + r() * 22 * (1 - Math.abs(t - 0.5) * 0.7);
      const ang = side * (0.5 + r() * 0.75);
      const ex = x + Math.cos(ang) * len * (r() > 0.5 ? 1 : -1);
      const ey = baseY + Math.sin(ang) * len * side;
      const shade = 0.45 + r() * 0.55;
      const g = Math.floor((46 + shade * 44) * tint);
      const rr = Math.floor((22 + shade * 22) * tint);
      const bb = Math.floor((18 + shade * 20) * tint);
      ctx.strokeStyle = `rgba(${rr},${g},${bb},${0.75 + r() * 0.25})`;
      ctx.lineWidth = 1.0 + r() * 1.3;
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
    return cv;
  }

  // ---- broadleaf cluster -------------------------------------------------
  function leafTexture(seed) {
    const W = 256, H = 256;
    const cv = canvas(W, H);
    const ctx = cv.getContext('2d');
    const r = mulberry32(seed);
    ctx.clearRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(60,48,30,0.75)';
    ctx.lineWidth = 3;
    for (let b = 0; b < 5; b++) {
      const y = H * (0.25 + r() * 0.5);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.quadraticCurveTo(W * 0.5, y - 20 + r() * 40, W, y + (r() - 0.5) * 30);
      ctx.stroke();
    }

    for (let i = 0; i < 340; i++) {
      const x = r() * W, y = H * 0.5 + (r() - 0.5) * H * 0.75;
      const rad = 4 + r() * 11;
      const shade = 0.4 + r() * 0.6;
      ctx.fillStyle = `rgba(${Math.floor(70 + shade * 60)},${Math.floor(105 + shade * 70)},${Math.floor(40 + shade * 40)},${0.72 + r() * 0.28})`;
      ctx.beginPath();
      ctx.ellipse(x, y, rad, rad * (0.5 + r() * 0.5), r() * 3.14, 0, 7);
      ctx.fill();
    }
    return cv;
  }

  // ---- sword fern frond ---------------------------------------------------
  function fernTexture(seed) {
    const W = 256, H = 256;
    const cv = canvas(W, H);
    const ctx = cv.getContext('2d');
    const r = mulberry32(seed);
    ctx.clearRect(0, 0, W, H);

    // a pinnate frond: central rachis, leaflets either side, tapering
    const x0 = 8, x1 = W - 6;
    const yc = H * 0.5;
    ctx.strokeStyle = 'rgba(58,86,34,0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x0, yc + 6);
    ctx.quadraticCurveTo(W * 0.5, yc - 26, x1, yc + 14);
    ctx.stroke();

    const pinnae = 26;
    for (let i = 0; i < pinnae; i++) {
      const t = i / (pinnae - 1);
      const x = lerp(x0 + 6, x1 - 10, t);
      const y = yc + 6 - 26 * Math.sin(t * Math.PI) * 0.9 + 14 * t;
      const len = (1 - Math.abs(t - 0.42) * 1.1) * 54 + 12;
      for (const side of [-1, 1]) {
        const ang = side * (0.85 + r() * 0.25);
        const ex = x + Math.cos(ang) * len * 0.9;
        const ey = y + Math.sin(ang) * len;
        const shade = 0.5 + r() * 0.5;
        ctx.strokeStyle = `rgba(${Math.floor(44 + shade * 40)},${Math.floor(96 + shade * 58)},${Math.floor(30 + shade * 30)},${0.9})`;
        ctx.lineWidth = 3.2 + r() * 2.6;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
    }
    return cv;
  }

  // ---- grass tuft ---------------------------------------------------------
  function grassTexture(seed) {
    const W = 128, H = 256;
    const cv = canvas(W, H);
    const ctx = cv.getContext('2d');
    const r = mulberry32(seed);
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < 34; i++) {
      const x = W * (0.08 + r() * 0.84);
      const h = H * (0.45 + r() * 0.5);
      const bend = (r() - 0.5) * 46;
      const shade = 0.45 + r() * 0.55;
      ctx.strokeStyle = `rgba(${Math.floor(58 + shade * 44)},${Math.floor(104 + shade * 62)},${Math.floor(38 + shade * 30)},0.95)`;
      ctx.lineWidth = 1.6 + r() * 2.6;
      ctx.beginPath();
      ctx.moveTo(x, H);
      ctx.quadraticCurveTo(x + bend * 0.4, H - h * 0.55, x + bend, H - h);
      ctx.stroke();
    }
    return cv;
  }

  // ---- ground: litter, twigs, moss, small stones --------------------------
  function groundTexture(seed) {
    const S = 512;
    const cv = canvas(S, S);
    const ctx = cv.getContext('2d');
    const r = mulberry32(seed);
    ctx.fillStyle = '#2b2416';
    ctx.fillRect(0, 0, S, S);

    // damp earth mottling
    for (let i = 0; i < 2600; i++) {
      const x = r() * S, y = r() * S, rad = 4 + r() * 46;
      const g = r();
      ctx.fillStyle = `rgba(${34 + g * 46},${28 + g * 40},${16 + g * 26},${0.06 + r() * 0.18})`;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, 7);
      ctx.fill();
    }
    // fallen leaves
    for (let i = 0; i < 2400; i++) {
      const x = r() * S, y = r() * S;
      const w = 3 + r() * 12, h = w * (0.4 + r() * 0.5);
      const g = r();
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(r() * 6.28);
      ctx.fillStyle = `rgba(${Math.floor(70 + g * 80)},${Math.floor(52 + g * 62)},${Math.floor(26 + g * 30)},${0.35 + r() * 0.5})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, w, h, 0, 0, 7);
      ctx.fill();
      ctx.restore();
    }
    // moss patches
    for (let i = 0; i < 1100; i++) {
      const x = r() * S, y = r() * S, rad = 3 + r() * 20;
      const g = r();
      ctx.fillStyle = `rgba(${Math.floor(38 + g * 34)},${Math.floor(76 + g * 54)},${Math.floor(26 + g * 26)},${0.22 + r() * 0.5})`;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, 7);
      ctx.fill();
    }
    // twigs
    for (let i = 0; i < 260; i++) {
      const x = r() * S, y = r() * S, len = 8 + r() * 60, a = r() * 6.28;
      ctx.strokeStyle = `rgba(${40 + r() * 40},${30 + r() * 30},${18 + r() * 20},${0.4 + r() * 0.4})`;
      ctx.lineWidth = 1 + r() * 2.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      ctx.stroke();
    }
    // small stones
    for (let i = 0; i < 500; i++) {
      const x = r() * S, y = r() * S, rad = 1 + r() * 4;
      const g = 70 + r() * 70;
      ctx.fillStyle = `rgba(${g},${g * 0.96},${g * 0.86},${0.35 + r() * 0.4})`;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, 7);
      ctx.fill();
    }
    return cv;
  }

  // ---- gravel bar: packed pebbles ---------------------------------------
  function gravelTexture(seed) {
    const S = 512;
    const cv = canvas(S, S);
    const ctx = cv.getContext('2d');
    const r = mulberry32(seed);
    ctx.fillStyle = '#4a443a';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 4200; i++) {
      const x = r() * S, y = r() * S;
      const rad = 2 + r() * 9;
      const g = 78 + r() * 96;
      const warm = 0.88 + r() * 0.16;
      ctx.fillStyle = `rgba(${Math.floor(g * warm)},${Math.floor(g * 0.97)},${Math.floor(g * 0.88)},${0.7 + r() * 0.3})`;
      ctx.beginPath();
      ctx.ellipse(x, y, rad, rad * (0.6 + r() * 0.5), r() * 3.14, 0, 7);
      ctx.fill();
      // a shadow on the underside
      ctx.fillStyle = `rgba(20,18,16,${0.12 + r() * 0.22})`;
      ctx.beginPath();
      ctx.ellipse(x + rad * 0.2, y + rad * 0.45, rad * 0.85, rad * 0.4, 0, 0, 7);
      ctx.fill();
    }
    return cv;
  }

  // ---- sky environment (equirect) ---------------------------------------
  function skyEnvCanvas() {
    const w = 128, h = 64;
    const cv = canvas(w, h);
    const ctx = cv.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.00, '#4b83c4');
    g.addColorStop(0.34, '#8fb6d8');
    g.addColorStop(0.47, '#cddee4');
    g.addColorStop(0.52, '#e3ecec');
    g.addColorStop(0.56, '#8a9a72');
    g.addColorStop(0.75, '#41502c');
    g.addColorStop(1.00, '#232b18');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // a soft sun
    const sg = ctx.createRadialGradient(w * 0.62, h * 0.20, 0, w * 0.62, h * 0.20, h * 0.32);
    sg.addColorStop(0, 'rgba(255,248,224,0.95)');
    sg.addColorStop(1, 'rgba(255,248,224,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, w, h);
    return cv;
  }

  // ------------------------------------------------------------- the valley
  const WORLD = 260;
  const RIVER_HALF = 5.4;

  function riverX(z) {
    return Math.sin(z * 0.042 + 0.6) * 8.5 + Math.sin(z * 0.105 + 2.1) * 3.0;
  }

  function groundHeight(x, z) {
    const d = Math.abs(x - riverX(z));
    const bed = -1.25 + fbm(x * 0.35, z * 0.35, 2) * 0.28;

    let floor = 0.55 + fbm(x * 0.045 + 31, z * 0.045 + 17, 3) * 1.5;
    floor += smoothstep(14, 95, d) * (2.5 + fbm(x * 0.02 + 7, z * 0.02 + 3, 3) * 7.0);
    floor += fbm(x * 0.3, z * 0.3, 2) * 0.18;

    if (d < 3.4) return bed;
    if (d < 6.2) return lerp(bed, 0.5, smoothstep(0, 1, (d - 3.4) / 2.8));
    if (d < 9.6) return lerp(0.5, floor, smoothstep(0, 1, (d - 6.2) / 3.4));
    return floor;
  }

  function groundNormal(x, z) {
    const e = 0.6;
    const n = new THREE.Vector3(
      groundHeight(x - e, z) - groundHeight(x + e, z),
      2 * e,
      groundHeight(x, z - e) - groundHeight(x, z + e));
    return n.normalize();
  }

  // ---------------------------------------------------------- mesh builder
  function MB() { this.p = []; this.n = []; this.uv = []; this.i = []; }
  MB.prototype.vert = function (x, y, z, u, v, nx, ny, nz) {
    this.p.push(x, y, z);
    this.uv.push(u, v);
    this.n.push(nx || 0, ny || 1, nz || 0);
    return this.p.length / 3 - 1;
  };
  MB.prototype.tri = function (a, b, c) { this.i.push(a, b, c); };
  MB.prototype.quad = function (a, b, c, d) { this.i.push(a, b, c, a, c, d); };
  MB.prototype.geometry = function () {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.i);
    return g;
  };

  // A tapered trunk with smooth normals and proper UVs.
  function addTrunk(mb, height, rBase, rTop, seg, rings) {
    const start = mb.p.length / 3;
    const lean = rand(-0.5, 0.5), leanDir = rand(0, Math.PI * 2);
    const rx = Math.cos(leanDir) * lean, rz = Math.sin(leanDir) * lean;
    for (let rI = 0; rI <= rings; rI++) {
      const t = rI / rings;
      const y = height * t;
      const rad = lerp(rBase, rTop, Math.pow(t, 0.8));
      const ox = rx * t * t * height * 0.035;
      const oz = rz * t * t * height * 0.035;
      for (let s = 0; s < seg; s++) {
        const a = (s / seg) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        mb.vert(ca * rad + ox, y, sa * rad + oz, (s / seg) * 2.0, t * height * 0.30, ca, 0.05, sa);
      }
    }
    for (let rI = 0; rI < rings; rI++) {
      for (let s = 0; s < seg; s++) {
        const s1 = (s + 1) % seg;
        const a = start + rI * seg + s, b = start + rI * seg + s1;
        const c = start + (rI + 1) * seg + s1, d = start + (rI + 1) * seg + s;
        mb.quad(a, b, c, d);
      }
    }
  }

  // A textured card: two triangles carrying a cut-out texture. `w` and `h` are
  // the card size, `pivot` is where it attaches to the branch.
  function addCard(mb, cx, cy, cz, dirX, dirZ, w, h, droop, flipUV, roll) {
    // The card runs along (dirX,dirZ) and hangs down, tilted about the branch
    // axis by `roll` so a whorl is a ragged mass instead of a stack of plates.
    const px = -dirZ, pz = dirX;
    const rl = roll === undefined ? 0 : roll;
    const dx = px * Math.sin(rl) * h, dz = pz * Math.sin(rl) * h;
    const dy = -Math.cos(rl) * droop;
    const x0 = cx - dirX * w * 0.5, z0 = cz - dirZ * w * 0.5;
    const x1 = cx + dirX * w * 0.5, z1 = cz + dirZ * w * 0.5;
    const nx = px, nz = pz;
    const u0 = flipUV ? 1 : 0, u1 = flipUV ? 0 : 1;
    const a = mb.vert(x0, cy, z0, u0, 1, nx, 0.35, nz);
    const b = mb.vert(x1, cy, z1, u1, 1, nx, 0.35, nz);
    const c = mb.vert(x1 + dx, cy + dy, z1 + dz, u1, 0, nx, 0.35, nz);
    const d = mb.vert(x0 + dx, cy + dy, z0 + dz, u0, 0, nx, 0.35, nz);
    mb.quad(a, b, c, d);
  }

  // --------------------------------------------------------------- species
  // Each species returns { trunk, foliage } geometries in local space.
  function makeConifer(seed, opts) {
    const r = mulberry32(seed);
    const trunk = new MB(), fol = new MB();
    const H = opts.height * (0.85 + r() * 0.3);
    const trunkR = opts.trunkR * (0.85 + r() * 0.3);
    addTrunk(trunk, H, trunkR, trunkR * 0.14, 10, 7);

    const whorls = opts.whorls;
    for (let i = 0; i < whorls; i++) {
      const t = i / (whorls - 1);
      const y = lerp(H * opts.low, H * 0.98, t);
      const len = lerp(opts.spread, opts.spread * 0.16, Math.pow(t, 0.75)) * (0.85 + r() * 0.3);
      const droop = lerp(opts.droop, opts.droop * 0.28, t);
      const branches = t < 0.6 ? 7 : 5;
      for (let k = 0; k < branches; k++) {
        const a = i * 2.399 + (k / branches) * Math.PI * 2 + r() * 0.35;
        const dx = Math.cos(a), dz = Math.sin(a);
        const cardW = len * 1.15;
        const cardH = len * (1.0 + r() * 0.35);
        // two crossed cards per branch, so it reads from every angle
        addCard(fol, dx * len * 0.45, y, dz * len * 0.45, dx, dz, cardW, cardH, droop * 1.5, false, (r() - 0.5) * 1.3);
        addCard(fol, dx * len * 0.45, y - 0.06, dz * len * 0.45, -dz, dx, cardW * 0.8, cardH, droop * 1.35, true, (r() - 0.5) * 1.3);
        const rl = (r() - 0.5) * 1.2;
        const rdx = Math.cos(a + rl), rdz = Math.sin(a + rl);
        addCard(fol, dx * len * 0.62, y - droop * 0.35, dz * len * 0.62, rdx, rdz,
          cardW * 0.62, cardH * 0.7, droop * 0.7, r() > 0.5, (r() - 0.5) * 1.6);
      }
    }
    return { trunk: trunk.geometry(), foliage: fol.geometry() };
  }

  function makeBirch(seed) {
    const r = mulberry32(seed);
    const trunk = new MB(), fol = new MB();
    const H = 16 * (0.85 + r() * 0.35);
    addTrunk(trunk, H, 0.26 * (0.85 + r() * 0.4), 0.05, 9, 6);

    const blobs = 7;
    for (let i = 0; i < blobs; i++) {
      const a = (i / blobs) * Math.PI * 2 + r();
      const rad = H * 0.16 * (0.5 + r());
      const y = H * (0.66 + r() * 0.28);
      const cx = Math.cos(a) * rad, cz = Math.sin(a) * rad;
      const size = 4.4 + r() * 2.6;
      for (let k = 0; k < 2; k++) {
        const ang = r() * Math.PI;
        addCard(fol, cx, y, cz, Math.cos(ang), Math.sin(ang), size, size, size * 0.12, r() > 0.5);
      }
    }
    return { trunk: trunk.geometry(), foliage: fol.geometry() };
  }

  function makeSnag(seed) {
    const r = mulberry32(seed);
    const trunk = new MB();
    const H = 10 + r() * 7;
    addTrunk(trunk, H, 0.28, 0.09, 6, 4);
    return { trunk: trunk.geometry(), foliage: null };
  }

  function makeFern(seed) {
    const mb = new MB();
    const fronds = 7;
    for (let k = 0; k < fronds; k++) {
      const a = (k / fronds) * Math.PI * 2 + rand(0, 0.4);
      const dx = Math.cos(a), dz = Math.sin(a);
      const len = 0.85 + rng() * 0.4;
      addCard(mb, dx * len * 0.5, 0.42, dz * len * 0.5, dx, dz, len, len * 0.62, len * 0.55, k % 2 === 0);
    }
    return mb.geometry();
  }

  function makeGrassTuft(seed) {
    const mb = new MB();
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI + rand(0, 0.5);
      const dx = Math.cos(a), dz = Math.sin(a);
      addCard(mb, 0, 0.42, 0, dx, dz, 0.85, 0.85, 0.02, k % 2 === 0);
    }
    return mb.geometry();
  }

  function makeBush(seed) {
    const mb = new MB();
    const r = mulberry32(seed);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI + r();
      const dx = Math.cos(a), dz = Math.sin(a);
      addCard(mb, 0, 0.55, 0, dx, dz, 1.5, 1.1, 0.05, k % 2 === 0);
    }
    return mb.geometry();
  }

  function makeRock(detail, seed) {
    const r = mulberry32(seed);
    const geo = new THREE.IcosahedronGeometry(1, detail);
    const pos = geo.attributes.position;
    const out = new THREE.BufferGeometry();
    const p = [], n = [], uv = [];
    for (let i = 0; i < pos.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(pos, i);
      const j = 0.76 + r() * 0.44;
      v.multiplyScalar(j);
      v.y *= 0.72;
      p.push(v.x, v.y, v.z);
      n.push(v.x, v.y, v.z);
      uv.push(v.x * 0.5 + 0.5, v.z * 0.5 + 0.5);
    }
    out.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3).normalize ? new THREE.Float32BufferAttribute(n, 3) : new THREE.Float32BufferAttribute(n, 3));
    out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    out.computeVertexNormals();
    geo.dispose();
    return out;
  }

  function makeLog(seed) {
    const mb = new MB();
    const r = mulberry32(seed);
    const len = 3.4 + r() * 2.6;
    const rad = 0.22 + r() * 0.16;
    const seg = 8;
    const start = mb.p.length / 3;
    for (let k = 0; k <= 2; k++) {
      for (let s = 0; s < seg; s++) {
        const a = (s / seg) * Math.PI * 2;
        const rr = rad * (k === 0 ? 1 : k === 1 ? 0.95 : 0.8);
        mb.vert(Math.cos(a) * rr, Math.sin(a) * rr, (k / 2) * len, s / seg, k / 2,
          Math.cos(a), Math.sin(a), 0);
      }
    }
    for (let k = 0; k < 2; k++) {
      for (let s = 0; s < seg; s++) {
        const s1 = (s + 1) % seg;
        mb.quad(start + k * seg + s, start + k * seg + s1,
          start + (k + 1) * seg + s1, start + (k + 1) * seg + s);
      }
    }
    return mb.geometry();
  }

  // ------------------------------------------------------------------ build
  function build() {
    const canvasEl = document.getElementById('scene');
    const renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xcadbe0).convertSRGBToLinear();
    scene.fog = new THREE.FogExp2(new THREE.Color(0xcfe0da).convertSRGBToLinear(), 0.0042);

    const camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.06, 900);

    // --- environment
    const envTex = new THREE.CanvasTexture(skyEnvCanvas());
    envTex.mapping = THREE.EquirectangularReflectionMapping;
    envTex.encoding = THREE.sRGBEncoding;
    scene.environment = envTex;

    // --- light
    const sun = new THREE.DirectionalLight(0xfff3de, 3.0);
    sun.position.set(34, 52, -46);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 260;
    sun.shadow.camera.left = -55;
    sun.shadow.camera.right = 55;
    sun.shadow.camera.top = 55;
    sun.shadow.camera.bottom = -55;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.04;
    scene.add(sun, sun.target);

    scene.add(new THREE.HemisphereLight(0xb2d0ec, 0x3a4a2c, 0.95));
    scene.add(new THREE.AmbientLight(0x4a5642, 0.28));

    // --- sky dome
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        top: { value: new THREE.Color(0x6d9fd0).convertSRGBToLinear() },
        bottom: { value: new THREE.Color(0xe8eff1).convertSRGBToLinear() },
        sunDir: { value: new THREE.Vector3(34, 52, -46).normalize() }
      },
      vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        uniform vec3 top; uniform vec3 bottom; uniform vec3 sunDir; varying vec3 vDir;
        void main(){
          float h = clamp(vDir.y * 1.25 + 0.08, 0.0, 1.0);
          vec3 col = mix(bottom, top, pow(h, 0.8));
          float glow = pow(max(dot(normalize(vDir), sunDir), 0.0), 8.0);
          col += vec3(1.0, 0.94, 0.82) * glow * 0.55;
          gl_FragColor = vec4(col, 1.0);
        }`
    });
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(WORLD * 0.9, 32, 20), skyMat));

    // --- textures
    const barkDark = tex(barkTexture(false));
    const barkBirch = tex(barkTexture(true));
    const needleA = tex(needleTexture(11, 1.0));
    const needleB = tex(needleTexture(29, 0.88));
    const leafTex = tex(leafTexture(41));
    const fernTex = tex(fernTexture(57));
    const grassTex = tex(grassTexture(71));
    const groundTex = tex(groundTexture(83));
    const gravelTex = tex(gravelTexture(97));
    groundTex.repeat.set(80, 80);
    gravelTex.repeat.set(150, 150);
    const groundNormal = normalFrom(groundTexture(83), 1.6);
    groundNormal.repeat.set(80, 80);
    const barkNormal = normalFrom(barkTexture(false), 2.2);

    // --- terrain: two materials (litter, gravel) blended by vertex colour is
    // not possible with one map, so the bar gets its own mesh strip.
    const terrainMat = new THREE.MeshStandardMaterial({
      map: groundTex, normalMap: groundNormal, normalScale: new THREE.Vector2(0.8, 0.8),
      roughness: 0.98, metalness: 0.0, color: 0xffffff
    });

    const N = 200;
    const geo = new THREE.PlaneGeometry(WORLD, WORLD, N, N);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const uvA = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      pos.setY(i, groundHeight(x, z));
      uvA.setXY(i, (x + WORLD / 2) / WORLD, (z + WORLD / 2) / WORLD);
    }
    geo.computeVertexNormals();
    const terrain = new THREE.Mesh(geo, terrainMat);
    terrain.receiveShadow = true;
    scene.add(terrain);

    // --- gravel bar: a ribbon that follows the river, not a world-sized overlay
    (function buildBar() {
      const step = 1.2;
      const pos = [], uv = [], idx = [];
      const zs = [];
      for (let z = -WORLD / 2; z <= WORLD / 2; z += step) zs.push(z);
      const half = 11.0;
      for (let i = 0; i < zs.length; i++) {
        const z = zs[i], cx = riverX(z);
        for (let k = 0; k <= 6; k++) {
          const t = k / 6;
          const x = cx + lerp(-half, half, t);
          pos.push(x, groundHeight(x, z), z);
          uv.push((x + WORLD / 2) / 22, (z + WORLD / 2) / 22);
        }
      }
      const cols = 7;
      for (let i = 0; i < zs.length - 1; i++) {
        for (let k = 0; k < cols - 1; k++) {
          const a = i * cols + k, b = a + 1, c = a + cols, d = c + 1;
          idx.push(a, c, b, b, c, d);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({
        map: gravelTex, roughness: 0.96, metalness: 0.0, color: 0x8d8578,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
      }));
      m.receiveShadow = true;
      m.renderOrder = 1;
      scene.add(m);
    })();

    // --- water
    const zs = [];
    for (let z = -WORLD / 2; z <= WORLD / 2; z += 1.2) zs.push(z);
    const wp = [], wi = [], wuv = [];
    for (let i = 0; i < zs.length; i++) {
      const z = zs[i], cx = riverX(z), w = RIVER_HALF;
      wp.push(cx - w, 0, z, cx + w, 0, z);
      wuv.push(0, z * 0.12, 1, z * 0.12);
    }
    for (let i = 0; i < zs.length - 1; i++) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      wi.push(a, c, b, b, c, d);
    }
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3));
    wg.setAttribute('uv', new THREE.Float32BufferAttribute(wuv, 2));
    wg.setIndex(wi);
    wg.computeVertexNormals();

    const rippleSrc = (function () {
      const S = 256, cv = canvas(S, S), ctx = cv.getContext('2d');
      const img = ctx.createImageData(S, S);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const v = fbm(x * 0.045, y * 0.09, 4) * 255;
        const i = (y * S + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      return cv;
    })();
    const ripple = normalFrom(rippleSrc, 3.2);
    ripple.repeat.set(3, 1.2);
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0x2b4238).convertSRGBToLinear(),
      roughness: 0.18, metalness: 0.0,
      transparent: true, opacity: 0.46,
      clearcoat: 0.4, clearcoatRoughness: 0.2,
      envMapIntensity: 0.45, side: THREE.DoubleSide,
      normalMap: ripple, normalScale: new THREE.Vector2(0.7, 0.7)
    });
    const water = new THREE.Mesh(wg, waterMat);
    water.renderOrder = 2;
    scene.add(water);

    // --- vegetation materials
    const needleMatA = new THREE.MeshStandardMaterial({
      map: needleA, alphaTest: 0.55, side: THREE.DoubleSide,
      roughness: 0.85, metalness: 0.0, color: 0xffffff
    });
    const needleMatB = new THREE.MeshStandardMaterial({
      map: needleB, alphaTest: 0.55, side: THREE.DoubleSide,
      roughness: 0.85, metalness: 0.0, color: 0xffffff
    });
    const leafMat = new THREE.MeshStandardMaterial({
      map: leafTex, alphaTest: 0.42, side: THREE.DoubleSide,
      roughness: 0.8, metalness: 0.0
    });
    const barkMat = new THREE.MeshStandardMaterial({
      map: barkDark, normalMap: barkNormal, normalScale: new THREE.Vector2(0.6, 0.6),
      roughness: 0.95, metalness: 0.0, color: 0xa89a88
    });
    const birchMat = new THREE.MeshStandardMaterial({
      map: barkBirch, roughness: 0.85, metalness: 0.0
    });
    const fernMat = new THREE.MeshStandardMaterial({
      map: fernTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.85
    });
    const grassMat = new THREE.MeshStandardMaterial({
      map: grassTex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9
    });
    const rockMat = new THREE.MeshStandardMaterial({
      map: gravelTex, roughness: 0.95, metalness: 0.0
    });

    // --- geometry library
    const spruce = [makeConifer(11, { height: 30, trunkR: 0.52, whorls: 30, low: 0.24, spread: 3.5, droop: 1.7 }),
                    makeConifer(29, { height: 26, trunkR: 0.46, whorls: 28, low: 0.26, spread: 3.0, droop: 1.5 }),
                    makeConifer(47, { height: 34, trunkR: 0.60, whorls: 32, low: 0.22, spread: 3.9, droop: 1.9 })];
    const fir = [makeConifer(61, { height: 28, trunkR: 0.44, whorls: 34, low: 0.2, spread: 2.7, droop: 1.2 }),
                 makeConifer(73, { height: 24, trunkR: 0.40, whorls: 32, low: 0.22, spread: 2.4, droop: 1.1 })];
    const birch = [makeBirch(91), makeBirch(113)];
    const snag = [makeSnag(131)];
    const fernG = [makeFern(151), makeFern(167)];
    const grassG = [makeGrassTuft(181), makeGrassTuft(193)];
    const bushG = [makeBush(211)];
    const rockG = [makeRock(1, 231), makeRock(1, 251)];
    const pebbleG = [makeRock(0, 271), makeRock(0, 293)];
    const logG = [makeLog(311)];

    // --- placement
    const buckets = new Map();
    function push(key, geoKey, mat, matrix) {
      const k = key + '|' + geoKey;
      if (!buckets.has(k)) buckets.set(k, { geo: geoKey, mat, mats: [] });
      buckets.get(k).mats.push(matrix);
    }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();

    const VIEWPOINT = new THREE.Vector3(riverX(24) + 6.4, 1.58, 24);
    const TREE_AREA = WORLD * 0.94;

    function placeTree(geo, mat, x, y, z, scale, yaw, tilt) {
      q.setFromEuler(new THREE.Euler(tilt ? rand(-tilt, tilt) : 0, yaw, tilt ? rand(-tilt, tilt) : 0));
      v3.set(x, y, z);
      s3.set(scale, scale * rand(0.94, 1.1), scale);
      m4.compose(v3, q, s3);
      const key = geo === null ? 'x' : 'k';
      push('tree' + geo.id, geo, mat, m4.clone());
    }

    let trees = 0, guard = 0;
    while (trees < 2400 && guard < 90000) {
      guard++;
      const x = rand(-TREE_AREA / 2, TREE_AREA / 2);
      const z = rand(-TREE_AREA / 2, TREE_AREA / 2);
      const d = Math.abs(x - riverX(z));
      if (d < 7.6) continue;
      if (Math.hypot(x - VIEWPOINT.x, z - VIEWPOINT.z) < 9.0) continue;
      if (fbm(x * 0.05 + 3, z * 0.05 + 8, 2) < 0.10) continue;
      const y = groundHeight(x, z);
      const roll = rng();
      let set, mat;
      if (roll > 0.975) { set = snag[0]; mat = barkMat; }
      else if (roll > 0.79 && d < 30) { set = birch[Math.floor(rng() * 2)]; mat = birchMat; }
      else if (roll > 0.69) { set = fir[Math.floor(rng() * 2)]; mat = barkMat; }
      else { set = spruce[Math.floor(rng() * 3)]; mat = barkMat; }

      let scale = rand(0.66, 1.05);
      if (rng() < 0.03) scale *= 1.4;
      q.setFromEuler(new THREE.Euler(rand(-0.03, 0.03), rand(0, Math.PI * 2), rand(-0.03, 0.03)));
      v3.set(x, y - 0.15, z);
      s3.set(scale, scale * rand(0.94, 1.1), scale);
      m4.compose(v3, q, s3);

      push('trunk', set.trunk, mat, m4.clone());
      if (set.foliage) {
        push('fol', set.foliage, (set === birch[0] || set === birch[1]) ? leafMat : (rng() > 0.5 ? needleMatA : needleMatB), m4.clone());
      }
      trees++;
    }

    function nearViewpoint(radius, inner) {
      const a = rand(0, Math.PI * 2);
      const r = Math.sqrt(lerp(inner * inner, radius * radius, rng()));
      return [VIEWPOINT.x + Math.cos(a) * r, VIEWPOINT.z + Math.sin(a) * r];
    }

    for (let i = 0; i < 11000; i++) {
      let x, z;
      if (i % 10 < 8) { [x, z] = nearViewpoint(38, 3.6); }
      else { x = rand(-TREE_AREA / 2, TREE_AREA / 2); z = rand(-TREE_AREA / 2, TREE_AREA / 2); }
      if (Math.abs(x - riverX(z)) < 6.4) continue;
      const y = groundHeight(x, z);
      q.setFromEuler(new THREE.Euler(0, rand(0, Math.PI * 2), 0));
      v3.set(x, y, z);
      const s = rand(0.38, 0.78);
      s3.set(s, s, s);
      m4.compose(v3, q, s3);
      push('fern', fernG[i % 2], fernMat, m4.clone());
    }

    for (let i = 0; i < 6200; i++) {
      let x, z;
      if (i % 10 < 7) { [x, z] = nearViewpoint(34, 3.2); }
      else { x = rand(-TREE_AREA / 2, TREE_AREA / 2); z = rand(-TREE_AREA / 2, TREE_AREA / 2); }
      if (Math.abs(x - riverX(z)) < 5.6) continue;
      const y = groundHeight(x, z);
      q.setFromEuler(new THREE.Euler(0, rand(0, Math.PI * 2), 0));
      v3.set(x, y, z);
      const s = rand(0.55, 1.15);
      s3.set(s, s, s);
      m4.compose(v3, q, s3);
      push('grass', grassG[i % 2], grassMat, m4.clone());
    }

    for (let i = 0; i < 1500; i++) {
      let x, z;
      if (i % 10 < 5) { [x, z] = nearViewpoint(36, 3.0); }
      else { x = rand(-TREE_AREA / 2, TREE_AREA / 2); z = rand(-TREE_AREA / 2, TREE_AREA / 2); }
      if (Math.abs(x - riverX(z)) < 8) continue;
      const y = groundHeight(x, z);
      q.setFromEuler(new THREE.Euler(0, rand(0, Math.PI * 2), 0));
      v3.set(x, y, z);
      const s = rand(0.7, 1.5);
      s3.set(s, s, s);
      m4.compose(v3, q, s3);
      push('bush', bushG[0], leafMat, m4.clone());
    }

    for (let i = 0; i < 7000; i++) {
      const z = rand(-WORLD / 2, WORLD / 2);
      const x = riverX(z) + rand(-12.5, 12.5);
      const y = groundHeight(x, z);
      if (y < -1.15 || y > 1.5) continue;
      const s = rand(0.05, 0.17);
      q.setFromEuler(new THREE.Euler(rand(0, 6.3), rand(0, 6.3), rand(0, 6.3)));
      v3.set(x, y - s * 0.25, z);
      s3.set(s, s * 0.7, s);
      m4.compose(v3, q, s3);
      push('pebble', pebbleG[i % 2], rockMat, m4.clone());
    }

    for (let i = 0; i < 200; i++) {
      const z = rand(-WORLD / 2, WORLD / 2);
      const x = riverX(z) + rand(-14, 14);
      const y = groundHeight(x, z);
      const s = rand(0.25, 1.0);
      q.setFromEuler(new THREE.Euler(rand(0, 6.3), rand(0, 6.3), rand(0, 6.3)));
      v3.set(x, y - s * 0.3, z);
      s3.set(s, s * 0.75, s);
      m4.compose(v3, q, s3);
      push('rock', rockG[i % 2], rockMat, m4.clone());
    }

    for (let i = 0; i < 24; i++) {
      const x = rand(-TREE_AREA / 2, TREE_AREA / 2);
      const z = rand(-TREE_AREA / 2, TREE_AREA / 2);
      if (Math.abs(x - riverX(z)) < 12) continue;
      const y = groundHeight(x, z);
      q.setFromEuler(new THREE.Euler(0, rand(0, Math.PI * 2), 0));
      v3.set(x, y + 0.2, z);
      s3.set(1, 1, 1);
      m4.compose(v3, q, s3);
      push('log', logG[0], barkMat, m4.clone());
    }

    let totalTris = 0;
    buckets.forEach((b) => {
      const im = new THREE.InstancedMesh(b.geo, b.mat, b.mats.length);
      for (let i = 0; i < b.mats.length; i++) im.setMatrixAt(i, b.mats[i]);
      im.instanceMatrix.needsUpdate = true;
      im.castShadow = true;
      im.receiveShadow = true;
      scene.add(im);
      const idx = b.geo.index;
      totalTris += (idx ? idx.count / 3 : b.geo.attributes.position.count / 3) * b.mats.length;
    });

    // ---------------------------------------------------------------- orbit
    const state = { target: new THREE.Vector3(0, 2, 0), dist: 26, yaw: 0.6, pitch: 0.12, dragging: false, panning: false, lx: 0, ly: 0 };

    const views = {
      riverbank: { pos: [VIEWPOINT.x, VIEWPOINT.y, VIEWPOINT.z], target: [riverX(-46) + 2.0, 1.4, -46] },
      forest: { pos: [riverX(6) - 24, 2.0, 20], target: [riverX(-24) + 4, 7.0, -22] },
      canopy: { pos: [riverX(0) - 6, 2.6, 8], target: [riverX(-18), 18.0, -18] },
      aerial: { pos: [40, 44, 62], target: [-2, 2, -14] }
    };

    function applyView(name) {
      const v = views[name] || views.riverbank;
      camera.position.set(v.pos[0], v.pos[1], v.pos[2]);
      state.target.set(v.target[0], v.target[1], v.target[2]);
      const dir = new THREE.Vector3().subVectors(camera.position, state.target);
      state.dist = dir.length();
      state.yaw = Math.atan2(dir.x, dir.z);
      state.pitch = Math.asin(clamp(dir.y / state.dist, -1, 1));
      camera.lookAt(state.target);
      sun.position.copy(state.target).add(new THREE.Vector3(34, 52, -46));
      sun.target.position.copy(state.target);
      sun.target.updateMatrixWorld();
    }

    function updateCamera() {
      const cp = Math.cos(state.pitch);
      camera.position.set(
        state.target.x + Math.sin(state.yaw) * cp * state.dist,
        state.target.y + Math.sin(state.pitch) * state.dist,
        state.target.z + Math.cos(state.yaw) * cp * state.dist);
      camera.lookAt(state.target);
    }

    canvasEl.addEventListener('pointerdown', (e) => {
      state.dragging = true;
      state.panning = e.shiftKey || e.button === 2;
      state.lx = e.clientX; state.ly = e.clientY;
      canvasEl.setPointerCapture(e.pointerId);
    });
    canvasEl.addEventListener('pointerup', (e) => {
      state.dragging = false;
      try { canvasEl.releasePointerCapture(e.pointerId); } catch (err) {}
    });
    canvasEl.addEventListener('pointermove', (e) => {
      if (!state.dragging) return;
      const dx = e.clientX - state.lx, dy = e.clientY - state.ly;
      state.lx = e.clientX; state.ly = e.clientY;
      if (state.panning) {
        const right = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0);
        const up = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 1);
        state.target.addScaledVector(right, -dx * state.dist * 0.0016);
        state.target.addScaledVector(up, dy * state.dist * 0.0016);
      } else {
        state.yaw -= dx * 0.005;
        state.pitch = clamp(state.pitch + dy * 0.005, -1.45, 1.45);
      }
      updateCamera();
    });
    canvasEl.addEventListener('wheel', (e) => {
      e.preventDefault();
      state.dist = clamp(state.dist * (1 + Math.sign(e.deltaY) * 0.09), 1.0, 260);
      updateCamera();
    }, { passive: false });
    canvasEl.addEventListener('contextmenu', (e) => e.preventDefault());

    let pinch = 0;
    canvasEl.addEventListener('touchmove', (e) => {
      if (e.touches.length === 2) {
        const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX,
                             e.touches[0].clientY - e.touches[1].clientY);
        if (pinch) { state.dist = clamp(state.dist * (pinch / d), 1.0, 260); updateCamera(); }
        pinch = d;
      }
    }, { passive: true });
    canvasEl.addEventListener('touchend', () => { pinch = 0; }, { passive: true });

    const buttons = document.querySelectorAll('[data-view]');
    buttons.forEach((b) => b.addEventListener('click', () => {
      buttons.forEach((o) => o.classList.remove('on'));
      b.classList.add('on');
      applyView(b.getAttribute('data-view'));
    }));

    const params = new URLSearchParams(location.search);
    const startView = params.get('view') || 'riverbank';
    applyView(startView);
    buttons.forEach((b) => { if (b.getAttribute('data-view') === startView) b.classList.add('on'); });

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    const still = params.get('still') === '1';
    if (still) {
      renderer.render(scene, camera);
    } else {
      (function frame() {
        renderer.render(scene, camera);
        requestAnimationFrame(frame);
      })();
    }

    document.getElementById('loading').style.display = 'none';
    console.log('cedar ready — trees:' + trees + ' tris:' + Math.round(totalTris) + ' draws:' + buckets.size);
  }

  if (document.readyState === 'complete') build();
  else window.addEventListener('load', build);
})();
