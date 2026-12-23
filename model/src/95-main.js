// RENDER
  // ---------------------------------------------------------------- render
  const SHOT = (typeof location !== "undefined") && location.search.indexOf("shot") >= 0;
  let frames = 0, fpsT = performance.now(), fps = 0;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.floor(canvas.clientWidth * dpr), h = Math.floor(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }

  function frame() {
    resize();
    const aspect = canvas.width / Math.max(1, canvas.height);
    const eye = [
      target[0] + Math.sin(yaw) * Math.cos(pitch) * dist,
      target[1] + Math.sin(pitch) * dist + 6,
      target[2] + Math.cos(yaw) * Math.cos(pitch) * dist
    ];
    const view = lookAt(eye, target, [0, 1, 0]);
    const proj = perspective(0.92, aspect, 0.4, 900);
    const vp = mul(proj, view);

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(fogColor[0], fogColor[1], fogColor[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // sky
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.useProgram(skyProg.p);
    gl.uniform3fv(skyProg.loc.uTop, skyTop);
    gl.uniform3fv(skyProg.loc.uHorizon, skyHorizon);
    gl.uniform3fv(skyProg.loc.uSunColor, [1.0, 0.95, 0.85]);
    gl.uniform2fv(skyProg.loc.uSunScreen, [0.68, 0.78]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthMask(true);
    gl.enable(gl.DEPTH_TEST);

    // opaque scene
    gl.useProgram(mainProg.p);
    const L = mainProg.loc;
    gl.uniformMatrix4fv(L.uViewProj, false, vp);
    gl.uniform3fv(L.uSunDir, sunDir);
    gl.uniform3fv(L.uSunColor, sunColor);
    gl.uniform3fv(L.uSkyColor, skyColor);
    gl.uniform3fv(L.uGroundColor, groundColor);
    gl.uniform3fv(L.uFogColor, fogColor);
    gl.uniform3fv(L.uCamPos, eye);
    gl.uniform1f(L.uFogDensity, 0.0034);
    gl.uniform1f(L.uAlpha, 1.0);
    gl.uniform1f(L.uWater, 0.0);

    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.uniform1f(L.uTwoSided, 0.0);
    gl.bindVertexArray(terrainVAO.vao);
    gl.drawElements(gl.TRIANGLES, terrainVAO.count, gl.UNSIGNED_INT, 0);

    gl.disable(gl.CULL_FACE);              // plants are double sided
    gl.uniform1f(L.uTwoSided, 1.0);
    gl.bindVertexArray(vegVAO.vao);
    gl.drawElements(gl.TRIANGLES, vegVAO.count, gl.UNSIGNED_INT, 0);

    // water last, blended
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.uniform1f(L.uTwoSided, 0.0);
    gl.uniform1f(L.uWater, 1.0);
    gl.uniform1f(L.uAlpha, 0.86);
    gl.uniform3fv(L.uWaterDeep, [0.16, 0.31, 0.29]);
    gl.uniform3fv(L.uWaterShallow, [0.50, 0.66, 0.58]);
    gl.bindVertexArray(waterVAO.vao);
    gl.drawElements(gl.TRIANGLES, waterVAO.count, gl.UNSIGNED_INT, 0);
    gl.depthMask(true);
    gl.disable(gl.BLEND);

    frames++;
    const now = performance.now();
    if (now - fpsT > 500) { fps = Math.round((frames * 1000) / (now - fpsT)); frames = 0; fpsT = now; }
    statsEl.textContent = Math.round(triCount / 1000) + "k triangles · " + trees + " trees · "
      + ferns + " ferns · " + rocks + " stones · " + fps + " fps";
    if (!SHOT) requestAnimationFrame(frame);
  }

  console.log("scene: " + Math.round(triCount / 1000) + "k tris, " + trees + " trees, "
    + ferns + " ferns, " + tufts + " tufts, " + rocks + " stones, "
    + Math.round(veg.i.length / 3 / 1000) + "k veg tris");
  statsEl.textContent = Math.round(triCount / 1000) + "k triangles";
  requestAnimationFrame(frame);
  window.__modelReady = true;
