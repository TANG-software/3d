// MESH BUILDER
  // ---------------------------------------------------------------- mesh builder
  // Baked lighting multiplier: plants are darkened by how much sun reaches them.
  let shadeScale = 1.0;
  const scale3 = (c) => [c[0] * shadeScale, c[1] * shadeScale, c[2] * shadeScale];

  function newMesh() { return { v: [], n: [], c: [], i: [] }; }
  function tri(m, p0, p1, p2, n0, n1, n2, c0, c1, c2) {
    if (shadeScale !== 1.0) { c0 = scale3(c0); c1 = scale3(c1); c2 = scale3(c2); }
    const base = m.v.length / 3;
    m.v.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
    m.n.push(n0[0], n0[1], n0[2], n1[0], n1[1], n1[2], n2[0], n2[1], n2[2]);
    m.c.push(c0[0], c0[1], c0[2], c1[0], c1[1], c1[2], c2[0], c2[1], c2[2]);
    m.i.push(base, base + 1, base + 2);
  }
  function quad(m, a, b, c, d, n, ca, cb, cc, cd) {
    tri(m, a, b, c, n, n, n, ca, cb, cc);
    tri(m, a, c, d, n, n, n, ca, cc, cd);
  }

  function addTube(m, a, b, r0, r1, seg, c0, c1) {
    const ax = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const len = Math.hypot(ax[0], ax[1], ax[2]) || 1e-6;
    const dir = [ax[0] / len, ax[1] / len, ax[2] / len];
    let up = Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const u = [dir[1] * up[2] - dir[2] * up[1], dir[2] * up[0] - dir[0] * up[2], dir[0] * up[1] - dir[1] * up[0]];
    const ul = Math.hypot(u[0], u[1], u[2]) || 1e-6;
    u[0] /= ul; u[1] /= ul; u[2] /= ul;
    const v = [dir[1] * u[2] - dir[2] * u[1], dir[2] * u[0] - dir[0] * u[2], dir[0] * u[1] - dir[1] * u[0]];
    for (let i = 0; i < seg; i++) {
      const t0 = (i / seg) * Math.PI * 2, t1 = ((i + 1) / seg) * Math.PI * 2;
      const d0 = [Math.cos(t0) * u[0] + Math.sin(t0) * v[0], Math.cos(t0) * u[1] + Math.sin(t0) * v[1], Math.cos(t0) * u[2] + Math.sin(t0) * v[2]];
      const d1 = [Math.cos(t1) * u[0] + Math.sin(t1) * v[0], Math.cos(t1) * u[1] + Math.sin(t1) * v[1], Math.cos(t1) * u[2] + Math.sin(t1) * v[2]];
      const a0 = [a[0] + d0[0] * r0, a[1] + d0[1] * r0, a[2] + d0[2] * r0];
      const a1 = [a[0] + d1[0] * r0, a[1] + d1[1] * r0, a[2] + d1[2] * r0];
      const b0 = [b[0] + d0[0] * r1, b[1] + d0[1] * r1, b[2] + d0[2] * r1];
      const b1 = [b[0] + d1[0] * r1, b[1] + d1[1] * r1, b[2] + d1[2] * r1];
      tri(m, a0, b0, a1, d0, d0, d1, c0, c1, c1);
      tri(m, a1, b0, b1, d1, d0, d1, c1, c1, c1);
    }
  }

  function addBlob(m, cx, cy, cz, radius, seg, rings, cLo, cHi, jitter, squashY) {
    squashY = squashY === undefined ? 1 : squashY;
    const verts = [], nrms = [], cols = [];
    for (let i = 0; i <= rings; i++) {
      const phi = (i / rings) * Math.PI;
      for (let j = 0; j < seg; j++) {
        const th = (j / seg) * Math.PI * 2;
        const d = [Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th)];
        const rad = radius * (1 + (rnd() - 0.5) * 2 * jitter);
        const p = [cx + d[0] * rad, cy + d[1] * rad * squashY, cz + d[2] * rad];
        verts.push(p);
        nrms.push(d);
        const t = clamp((p[1] - (cy - radius * squashY)) / (2 * radius * squashY), 0, 1);
        cols.push(mix3(cLo, cHi, t));
      }
    }
    for (let i = 0; i < rings; i++) {
      for (let j = 0; j < seg; j++) {
        const j1 = (j + 1) % seg;
        const i0 = i * seg + j, i1 = i * seg + j1;
        const i2 = (i + 1) * seg + j, i3 = (i + 1) * seg + j1;
        if (i !== 0) tri(m, verts[i0], verts[i2], verts[i1], nrms[i0], nrms[i2], nrms[i1], cols[i0], cols[i2], cols[i1]);
        if (i !== rings - 1) tri(m, verts[i1], verts[i2], verts[i3], nrms[i1], nrms[i2], nrms[i3], cols[i1], cols[i2], cols[i3]);
      }
    }
  }

  function addCone(m, cx, cy, cz, radius, height, seg, cLo, cHi, ragged) {
    const rim = [], dirs = [];
    for (let j = 0; j < seg; j++) {
      const t = (j / seg) * Math.PI * 2;
      const d = [Math.cos(t), 0, Math.sin(t)];
      const r = radius * (1 - ragged * rnd());
      rim.push([cx + d[0] * r, cy + (rnd() - 0.5) * height * 0.08, cz + d[2] * r]);
      dirs.push(d);
    }
    const apex = [cx, cy + height, cz];
    for (let j = 0; j < seg; j++) {
      const j1 = (j + 1) % seg;
      const n0 = [(dirs[j][0] * 0.8), 0.55, (dirs[j][2] * 0.8)];
      const n1 = [(dirs[j1][0] * 0.8), 0.55, (dirs[j1][2] * 0.8)];
      const l0 = Math.hypot(n0[0], n0[1], n0[2]), l1 = Math.hypot(n1[0], n1[1], n1[2]);
      tri(m, rim[j], apex, rim[j1],
        [n0[0] / l0, n0[1] / l0, n0[2] / l0], [0, 1, 0], [n1[0] / l1, n1[1] / l1, n1[2] / l1],
        cLo, cHi, cLo);
    }
  }

  function addBlade(m, base, dir, height, width, cBase, cTip, segs, curve) {
    const dl = Math.hypot(dir[0], dir[1], dir[2]) || 1;
    const d = [dir[0] / dl, dir[1] / dl, dir[2] / dl];
    let side = [d[2], 0, -d[0]];
    const sl = Math.hypot(side[0], side[2]) || 1e-6;
    side = [side[0] / sl, 0, side[2] / sl];
    let prevL = base, prevR = base;
    for (let i = 1; i <= segs; i++) {
      const t = i / segs;
      const c = [
        base[0] + d[0] * height * t + curve[0] * t * t,
        base[1] + d[1] * height * t + curve[1] * t * t,
        base[2] + d[2] * height * t + curve[2] * t * t
      ];
      const w = width * (1 - t * 0.9) * 0.5;
      const l = [c[0] - side[0] * w, c[1], c[2] - side[2] * w];
      const r = [c[0] + side[0] * w, c[1], c[2] + side[2] * w];
      const n = [side[1] * d[2] - side[2] * d[1], side[2] * d[0] - side[0] * d[2], side[0] * d[1] - side[1] * d[0]];
      const nl = Math.hypot(n[0], n[1], n[2]) || 1e-6;
      const nn = [n[0] / nl * 0.45, Math.abs(n[1] / nl) * 0.2 + 0.75, n[2] / nl * 0.45];
      const cc = mix3(cBase, cTip, t);
      if (i === 1) {
        tri(m, base, l, r, nn, nn, nn, cBase, cc, cc);
      } else {
        quad(m, prevL, l, r, prevR, nn, mix3(cBase, cTip, (i - 1) / segs), cc, cc, mix3(cBase, cTip, (i - 1) / segs));
      }
      prevL = l; prevR = r;
    }
  }
