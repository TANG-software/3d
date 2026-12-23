// LIGHT + SKY
  // ---------------------------------------------------------------- light + sky
  const sunDir = (() => { const v = [0.55, 0.72, 0.42]; const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; })();
  const sunColor = [1.48, 1.36, 1.10];
  const skyColor = [0.46, 0.60, 0.76];
  const groundColor = [0.22, 0.24, 0.16];
  const fogColor = [0.74, 0.81, 0.87];
  const skyTop = [0.28, 0.48, 0.72], skyHorizon = [0.78, 0.85, 0.90];
