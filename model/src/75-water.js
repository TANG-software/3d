// WATER
  // ---------------------------------------------------------------- water
  const water = newMesh();
  {
    const segs = 300;
    const verts = [];
    for (let i = 0; i <= segs; i++) {
      const z = -HALF + (i / segs) * HALF * 2;
      const cx = riverX(z);
      const dz = 1.5;
      const dx = riverX(z + dz) - riverX(z - dz);
      const dl = Math.hypot(dx, dz) || 1;
      const nx = dz / dl, nz = -dx / dl;
      const w = 8.5 * (0.85 + 0.25 * Math.sin(z * 0.05));
      verts.push([cx + nx * w, RIVER_WATER_Y, z + nz * w], [cx - nx * w, RIVER_WATER_Y, z - nz * w]);
    }
    for (let i = 0; i < segs; i++) {
      const a = verts[i * 2], b = verts[i * 2 + 1], c = verts[(i + 1) * 2], d = verts[(i + 1) * 2 + 1];
      quad(water, a, b, d, c, [0, 1, 0], [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1]);
    }
  }

  const triCount = (terrain.i.length + veg.i.length + water.i.length) / 3;
