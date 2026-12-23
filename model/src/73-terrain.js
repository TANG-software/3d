// TERRAIN
  // ---------------------------------------------------------------- terrain
  const C_SAND = [0.66, 0.62, 0.48], C_GRASS_D = [0.24, 0.33, 0.14], C_GRASS_L = [0.45, 0.55, 0.25];
  const C_LITTER = [0.36, 0.31, 0.19], C_MOSS = [0.20, 0.32, 0.11];
  const C_ROCK = [0.40, 0.39, 0.36], C_SNOW = [0.92, 0.94, 0.96];

  for (let j = 0; j < GRID; j++) {
    for (let i = 0; i < GRID; i++) {
      const x0 = -HALF + i * step, z0 = -HALF + j * step;
      const x1 = x0 + step, z1 = z0 + step;
      const p00 = [x0, heights[j * SG + i], z0], p10 = [x1, heights[j * SG + i + 1], z0];
      const p01 = [x0, heights[(j + 1) * SG + i], z1], p11 = [x1, heights[(j + 1) * SG + i + 1], z1];

      const cx = (x0 + x1) * 0.5, cz = (z0 + z1) * 0.5;
      const h = (p00[1] + p10[1] + p01[1] + p11[1]) * 0.25;
      const ux = p10[0] - p00[0], uy = p10[1] - p00[1], uz = p10[2] - p00[2];
      const vx = p01[0] - p00[0], vy = p01[1] - p00[1], vz = p01[2] - p00[2];
      // u x v points DOWN for this winding, so flip it: the terrain must face the sky
      let nx = -(uy * vz - uz * vy), ny = -(uz * vx - ux * vz), nz = -(ux * vy - uy * vx);
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      const nrm = [nx, ny, nz];
      const slope = 1 - ny;
      const canopy = canopyAt(cx, cz);
      const dRiver = Math.abs(cx - riverX(cz));

      let col = mix3(C_GRASS_D, C_GRASS_L, clamp(vnoise(cx * 0.06, cz * 0.06) * 1.35, 0, 1));
      col = tint(col, 0.78 + 0.44 * vnoise(cx * 1.9, cz * 1.9));            // ground speckle
      col = mix3(col, C_LITTER, smoothstep(0.42, 0.74, canopy) * 0.34);     // leaf litter
      col = mix3(col, C_MOSS, smoothstep(0.28, 0.60, vnoise(cx * 0.28 + 5, cz * 0.28)) * 0.55);
      const gravel = smoothstep(0.2, 3.0, dRiver) * (1 - smoothstep(14, 26, dRiver)) * 0.92;
      col = mix3(col, tint(mix3(GRAVEL_D, GRAVEL_L, vnoise(cx * 1.5, cz * 1.5)), 0.82 + 0.36 * vnoise(cx * 4.0, cz * 4.0)), gravel);
      col = mix3(col, [0.28, 0.27, 0.23], smoothstep(0.9, -0.2, h - RIVER_WATER_Y) * 0.35);
      col = mix3(col, C_ROCK, smoothstep(0.34, 0.72, slope));
      col = mix3(col, C_SNOW, smoothstep(46, 70, h) * (1 - smoothstep(0.55, 0.85, slope)) * 0.9);

      // baked light: canopy shadow + hollow occlusion
      const shadow = Math.max(shadowGrid[j * SG + i], shadowGrid[j * SG + i + 1],
        shadowGrid[(j + 1) * SG + i], shadowGrid[(j + 1) * SG + i + 1]);
      const vis = clamp(1 - shadow * 1.05, 0.28, 1);
      visStats.n++; visStats.sum += vis; visStats.min = Math.min(visStats.min, vis);
      visStats.max = Math.max(visStats.max, vis); visStats.hist[Math.min(9, Math.floor(vis * 10))]++;
      const ao = 0.80 + 0.20 * clamp(ny, 0, 1);
      const shade = (0.40 + 0.60 * vis) * ao;
      const lit = [col[0] * shade, col[1] * shade, col[2] * shade];

      tri(terrain, p00, p11, p10, nrm, nrm, nrm, lit, lit, lit);
      tri(terrain, p00, p01, p11, nrm, nrm, nrm, lit, lit, lit);
    }
  }
