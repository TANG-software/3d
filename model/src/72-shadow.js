// CANOPY SHADOW MAP
  // ---------------------------------------------------------------- canopy shadow map
  // Project every crown onto the ground along the sun direction and accumulate it.
  // This is what puts the forest floor in shade with sun patches, instead of lighting
  // every square metre of it as if the sky were empty.
  const shadowGrid = new Float32Array(SG * SG);
  const sunOffX = SUN[0] / SUN[1], sunOffZ = SUN[2] / SUN[1];
  function stampShadow(gx, gz, radius, strength) {
    const ci = Math.round((gx + HALF) / step), cj = Math.round((gz + HALF) / step);
    const rc = Math.ceil(radius / step);
    for (let j = cj - rc; j <= cj + rc; j++) {
      if (j < 0 || j > GRID) continue;
      for (let i = ci - rc; i <= ci + rc; i++) {
        if (i < 0 || i > GRID) continue;
        const dx = (i - ci) * step, dz = (j - cj) * step;
        const d = Math.hypot(dx, dz) / radius;
        if (d > 1) continue;
        const f = (1 - d * d) * strength;
        const k = j * SG + i;
        shadowGrid[k] = Math.min(0.95, shadowGrid[k] + f);
      }
    }
  }
  for (const it of instances) {
    if (it.kind === "conifer" || it.kind === "birch" || it.kind === "broadleaf") {
      const h = it.height * 0.72;
      stampShadow(it.x + sunOffX * h, it.z + sunOffZ * h, it.crown * 1.35, 0.46);
    }
  }

  const visStats = { n: 0, sum: 0, min: 1, max: 0, hist: new Array(10).fill(0) };
