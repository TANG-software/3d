// PLANTS
  // ---------------------------------------------------------------- plants
  for (const it of instances) {
    shadeScale = 0.46 + 0.54 * sunVis(it.x, it.y + 0.6, it.z);
    switch (it.kind) {
      case "conifer": conifer(veg, it.x, it.y, it.z, it.s); break;
      case "birch": birch(veg, it.x, it.y, it.z, it.s); break;
      case "broadleaf": broadleaf(veg, it.x, it.y, it.z, it.s); break;
      case "snag":
        addTube(veg, [it.x, it.y, it.z], [it.x + rr(-0.4, 0.4), it.y + it.height, it.z + rr(-0.4, 0.4)],
          0.22 * it.s, 0.06 * it.s, 5, [0.26, 0.24, 0.20], [0.40, 0.37, 0.31]);
        break;
      case "fern": fern(veg, it.x, it.y, it.z, it.s); break;
      case "tuft": grassTuft(veg, it.x, it.y, it.z, it.s); break;
      case "rock": boulder(veg, it.x, it.y, it.z, it.s); break;
      case "pebble": boulder(veg, it.x, it.y, it.z, it.s); break;
    }
    shadeScale = 1.0;
  }
