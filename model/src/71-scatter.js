// SCATTER FIRST
  // ---------------------------------------------------------------- scatter first
  // Trees are placed before the ground is coloured, so the canopy can shade it.
  const instances = [];
  const occupied = new Set();
  const cellKey = (x, z) => (Math.floor(x / 4) + "," + Math.floor(z / 4));
  const TREE_MIN_D = 15;
  let trees = 0, ferns = 0, tufts = 0, rocks = 0;

  for (let n = 0; n < Math.round(15000 * DENSITY); n++) {
    const x = rr(-HALF + 6, HALF - 6);
    const z = rr(-HALF + 6, HALF - 6);
    const y = groundHeight(x, z);
    if (y < RIVER_WATER_Y + 0.6 || y > 62) continue;
    const slope = slopeAt(x, z);
    const canopy = canopyAt(x, z);
    const dRiver = Math.abs(x - riverX(z));

    if (canopy > 0.37 && slope < 0.55 && dRiver > TREE_MIN_D && rnd() < 0.66) {
      const key = cellKey(x, z);
      if (occupied.has(key)) continue;
      occupied.add(key);
      const s = rr(0.62, 1.45);
      const roll = rnd();
      let kind, crown = 2.2, height = 12;
      if (roll < 0.03) { kind = "snag"; height = rr(6, 11) * s; crown = 0.4; }
      else if (roll < 0.72 + (y / 62) * 0.2) { kind = "conifer"; height = 14 * s; crown = 1.9 * s; }
      else if (roll < 0.87) { kind = "birch"; height = 7.5 * s; crown = 1.6 * s; }
      else { kind = "broadleaf"; height = 6.2 * s; crown = 2.0 * s; }
      instances.push({ x, y, z, s, kind, crown, height });
      trees++;
      continue;
    }
    if (dRiver > 8 && slope < 0.7 && rnd() < 0.34) {
      instances.push({ x, y, z, s: rr(0.8, 1.4), kind: canopy > 0.34 ? "fern" : "tuft" });
      if (canopy > 0.34) ferns++; else tufts++;
      continue;
    }
    if (slope > 0.3 && rnd() < 0.06) {
      instances.push({ x, y, z, s: rr(0.4, 1.2), kind: "rock" });
      rocks++;
    }
  }
  // cobbles on the bars
  for (let n = Math.round(520 * DENSITY); n > 0; n--) {
    const z = rr(-HALF + 4, HALF - 4);
    const x = riverX(z) + rr(-14, 14);
    const y = groundHeight(x, z);
    if (y < RIVER_WATER_Y - 0.3 || y > RIVER_WATER_Y + 2.4) continue;
    instances.push({ x, y, z, s: rr(0.10, 0.28), kind: "pebble" });
    rocks++;
  }
