// BUILD THE SCENE
  // ---------------------------------------------------------------- build the scene
  const terrain = newMesh();
  const veg = newMesh();

  const GRID = 168;
  const step = (HALF * 2) / GRID;
  const SG = GRID + 1;
  const heights = new Float32Array(SG * SG);
  for (let j = 0; j <= GRID; j++) {
    for (let i = 0; i <= GRID; i++) heights[j * SG + i] = groundHeight(-HALF + i * step, -HALF + j * step);
  }
