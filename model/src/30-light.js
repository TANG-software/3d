// BAKED LIGHT
  // ---------------------------------------------------------------- baked light
  const SUN = (() => { const v = [0.55, 0.72, 0.42]; const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; })();

  // How much sun reaches a point: march towards the sun through the height field.
  function sunVis(x, y, z) {
    let t = 1.2;
    for (let k = 0; k < 22; k++) {
      const px = x + SUN[0] * t, py = y + SUN[1] * t, pz = z + SUN[2] * t;
      if (py > 90) break;
      if (groundHeight(px, pz) > py) return clamp(t / 55, 0, 1) * 0.9;
      t *= 1.22;
    }
    return 1.0;
  }

  // Sky occlusion in the hollows, so valleys sit down in the ground.
  function valleyAO(x, y, z) {
    let occ = 0, n = 0;
    for (let a = 0; a < 8; a++) {
      const ang = (a / 8) * Math.PI * 2;
      for (let r = 4; r <= 20; r += 8) {
        const gx = x + Math.cos(ang) * r, gz = z + Math.sin(ang) * r;
        const rise = groundHeight(gx, gz) - y;
        occ += clamp(rise / (r * 1.4), 0, 1);
        n++;
      }
    }
    return 1.0 - 0.45 * (occ / Math.max(1, n));
  }
