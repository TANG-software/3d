// WORLD SHAPE
  // ---------------------------------------------------------------- world shape
  const HALF = 170;            // metres from centre
  const RIVER_WATER_Y = -1.0;

  function riverX(z) {
    return Math.sin(z * 0.017) * 20 + Math.sin(z * 0.043 + 1.7) * 7 + Math.sin(z * 0.009 + 0.4) * 12;
  }

  function groundHeight(x, z) {
    const nx = x * 0.0085, nz = z * 0.0085;
    let h = (fbm(nx, nz, 4) - 0.5) * 26;
    // hills that grow toward the edge of the model, so the view is enclosed
    const r = Math.hypot(x, z) / HALF;
    h += smoothstep(0.30, 1.05, r) * 46;
    // one ridge across the back
    const ridge = Math.max(0, fbm(x * 0.006 + 3.1, z * 0.006 + 7.7, 4) - 0.42);
    h += Math.pow(ridge, 1.7) * 150;
    // the river valley: blend the ground down to a flat bed near the channel
    const d = Math.abs(x - riverX(z));
    const bank = smoothstep(5, 30, d);
    h = h * bank + (-2.6) * (1 - bank);
    // a soft levee just above the water so a gravel bar can form
    h += Math.exp(-Math.pow((d - 18) / 9, 2)) * 0.9;
    return h;
  }

  const canopyAt = (x, z) => fbm(x * 0.011 + 40, z * 0.011 + 12, 3);
  const slopeAt = (x, z) => {
    const e = 1.4;
    const dx = groundHeight(x + e, z) - groundHeight(x - e, z);
    const dz = groundHeight(x, z + e) - groundHeight(x, z - e);
    return Math.hypot(dx, dz) / (2 * e);
  };
