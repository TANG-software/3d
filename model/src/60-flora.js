// SPECIES
  // ---------------------------------------------------------------- species
  function tint(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }

  function conifer(m, x, y, z, scale) {
    const shade = rr(0.78, 1.18);
    const h = rr(11, 18) * scale;
    addTube(m, [x, y, z], [x, y + h * 0.40, z], 0.26 * scale, 0.10 * scale, 5,
      mix3(BARK_D, MOSS, 0.5), BARK_L);
    addTube(m, [x, y + h * 0.40, z], [x, y + h * 0.96, z], 0.10 * scale, 0.03 * scale, 4, BARK_D, BARK_L);
    const layers = 12;
    const lean = rr(-0.18, 0.18) * scale;
    for (let i = 0; i < layers; i++) {
      const t = i / (layers - 1);
      const cy = y + h * (0.30 + 0.62 * t) + rr(-0.18, 0.18) * scale;
      const rad = lerp(2.05, 0.20, Math.pow(t, 0.78)) * scale * rr(0.66, 1.24);
      addCone(m, x + lean * t + rr(-0.14, 0.14) * scale, cy, z + lean * t * 0.6 + rr(-0.14, 0.14) * scale,
        rad, h * 0.20 * lerp(1, 0.36, t), 6,
        tint(CON_D, shade), tint(mix3(CON_S, CON_D, 0.20 + t * 0.55), shade), 0.5);
    }
  }

  function birch(m, x, y, z, scale) {
    const shade = rr(0.82, 1.2);
    const h = rr(6, 9) * scale;
    const lean = rr(-0.3, 0.3);
    addTube(m, [x, y, z], [x + lean, y + h * 0.9, z], 0.13 * scale, 0.05 * scale, 5,
      [0.78, 0.77, 0.74], [0.62, 0.60, 0.56]);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + rr(-0.6, 0.6);
      const d = rr(0.1, 0.9) * scale;
      addBlob(m, x + lean + Math.cos(a) * d, y + h * (0.72 + rr(-0.05, 0.22)), z + Math.sin(a) * d,
        rr(0.75, 1.25) * scale, 6, 3, tint(LEAF_M, shade), tint(LEAF_S, shade), 0.3, 0.9);
    }
  }

  function broadleaf(m, x, y, z, scale) {
    const shade = rr(0.78, 1.15);
    const h = rr(5, 7.5) * scale;
    const lean = [rr(-0.3, 0.3), 0, rr(-0.3, 0.3)];
    const mid = [x + lean[0] * 0.5, y + h * 0.55, z + lean[2] * 0.5];
    const top = [x + lean[0], y + h * 0.86, z + lean[2]];
    addTube(m, [x, y, z], mid, 0.30 * scale, 0.19 * scale, 6, mix3(BARK_D, MOSS, 0.45), BARK_L);
    addTube(m, mid, top, 0.19 * scale, 0.10 * scale, 5, BARK_D, BARK_L);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + rr(-0.6, 0.6);
      const from = [lerp(mid[0], top[0], 0.3), lerp(mid[1], top[1], 0.3), lerp(mid[2], top[2], 0.3)];
      const to = [from[0] + Math.cos(a) * rr(0.9, 1.6) * scale, from[1] + rr(0.5, 1.1) * scale,
        from[2] + Math.sin(a) * rr(0.9, 1.6) * scale];
      addTube(m, from, to, 0.09 * scale, 0.04 * scale, 4, BARK_D, BARK_L);
    }
    const crown = [top[0], top[1] + h * 0.1, top[2]];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + rr(-0.7, 0.7);
      const d = rr(0.15, 1.5) * scale;
      addBlob(m, crown[0] + Math.cos(a) * d * 1.25, crown[1] + rr(-0.6, 1.4) * scale, crown[2] + Math.sin(a) * d * 1.25,
        rr(0.85, 1.5) * scale, 6, 3, tint(LEAF_D, shade),
        tint(mix3(LEAF_M, LEAF_S, rr(0.25, 1)), shade), 0.38, 0.82);
    }
  }

  function fern(m, x, y, z, scale) {
    const fronds = 7;
    for (let f = 0; f < fronds; f++) {
      const a = (f / fronds) * Math.PI * 2 + rr(-0.35, 0.35);
      const dir = [Math.cos(a), 0.55, Math.sin(a)];
      const len = rr(0.45, 0.9) * scale;
      const curve = [Math.cos(a) * len * 0.35, len * 0.45, Math.sin(a) * len * 0.35];
      addBlade(m, [x, y + 0.03, z], dir, len, 0.14 * scale, FERN_D, FERN_S, 3, curve);
      for (let k = 1; k <= 3; k++) {
        const t = k / 4;
        const px = x + Math.cos(a) * len * t * 0.9;
        const pz = z + Math.sin(a) * len * t * 0.9;
        const py = y + 0.03 + len * 0.5 * t + curve[1] * t * t;
        for (const s of [-1, 1]) {
          const la = a + s * 1.35;
          addBlade(m, [px, py, pz], [Math.cos(la), 0.35, Math.sin(la)],
            0.13 * scale * (1 - t * 0.3), 0.06 * scale, FERN_D, FERN_S, 2, [0, -0.02, 0]);
        }
      }
    }
  }

  function grassTuft(m, x, y, z, scale) {
    const blades = 9;
    for (let b = 0; b < blades; b++) {
      const a = (b / blades) * Math.PI * 2 + rr(-0.4, 0.4);
      const spread = rr(0.15, 0.65);
      const dir = [Math.cos(a) * spread, 1, Math.sin(a) * spread];
      const hgt = rr(0.4, 1.0) * scale;
      const curve = [Math.cos(a) * hgt * 0.25, 0, Math.sin(a) * hgt * 0.25];
      addBlade(m, [x + rr(-0.08, 0.08), y, z + rr(-0.08, 0.08)], dir, hgt, rr(0.05, 0.09) * scale,
        GRASS_D, rnd() > 0.25 ? GRASS_S : [0.55, 0.50, 0.26], 3, curve);
    }
  }

  function boulder(m, x, y, z, scale) {
    addBlob(m, x, y + 0.55 * scale, z, rr(0.7, 1.15) * scale, 6, 4, ROCK_D, ROCK_L, 0.24, 0.78);
  }
