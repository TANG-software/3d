// GL PLUMBING
  // ---------------------------------------------------------------- GL plumbing
  function makeVAO(mesh) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const data = new Float32Array(mesh.v.length / 3 * 9);
    for (let i = 0, k = 0; i < mesh.v.length / 3; i++) {
      data[k++] = mesh.v[i * 3]; data[k++] = mesh.v[i * 3 + 1]; data[k++] = mesh.v[i * 3 + 2];
      data[k++] = mesh.n[i * 3]; data[k++] = mesh.n[i * 3 + 1]; data[k++] = mesh.n[i * 3 + 2];
      data[k++] = mesh.c[i * 3]; data[k++] = mesh.c[i * 3 + 1]; data[k++] = mesh.c[i * 3 + 2];
    }
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const stride = 9 * 4;
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, stride, 24);
    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(mesh.i), gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, count: mesh.i.length };
  }

  const terrainVAO = makeVAO(terrain);
  const vegVAO = makeVAO(veg);
  const waterVAO = makeVAO(water);

  const VS = `#version 300 es
  precision highp float;
  layout(location=0) in vec3 aPos;
  layout(location=1) in vec3 aNrm;
  layout(location=2) in vec3 aCol;
  uniform mat4 uViewProj;
  out vec3 vNrm; out vec3 vCol; out vec3 vWorld;
  void main() {
    vWorld = aPos;
    vNrm = aNrm;
    vCol = aCol;
    gl_Position = uViewProj * vec4(aPos, 1.0);
  }`;

  const FS = `#version 300 es
  precision highp float;
  in vec3 vNrm; in vec3 vCol; in vec3 vWorld;
  uniform vec3 uSunDir;      // direction *towards* the sun
  uniform vec3 uSunColor;
  uniform vec3 uSkyColor;
  uniform vec3 uGroundColor;
  uniform vec3 uFogColor;
  uniform vec3 uCamPos;
  uniform float uFogDensity;
  uniform float uTwoSided;
  uniform float uAlpha;
  uniform float uWater;
  uniform vec3 uWaterDeep;
  uniform vec3 uWaterShallow;
  out vec4 fragColor;
  void main() {
    vec3 n = normalize(vNrm);
    if (uTwoSided > 0.5) {
      vec3 viewDir = normalize(uCamPos - vWorld);
      if (dot(n, viewDir) < 0.0) n = -n;
    }
    float ndl = max(dot(n, uSunDir), 0.0);
    // wrapped diffuse for foliage, hard for terrain
    float wrap = mix(1.0, 0.35, uTwoSided);
    float diffuse = max((dot(n, uSunDir) + wrap) / (1.0 + wrap), 0.0);

    vec3 hemi = mix(uGroundColor, uSkyColor, clamp(n.y * 0.5 + 0.5, 0.0, 1.0));
    vec3 col = vCol * (uSunColor * diffuse * (0.45 + 0.70 * ndl) + hemi * 1.05);

    if (uWater > 0.5) {
      vec3 viewDir = normalize(uCamPos - vWorld);
      float fres = pow(1.0 - max(dot(n, viewDir), 0.0), 4.0);
      vec3 base = mix(uWaterShallow, uWaterDeep, 0.55);
      col = mix(base, uSkyColor * 1.05, fres * 0.85);
      vec3 h = normalize(uSunDir + viewDir);
      float spec = pow(max(dot(n, h), 0.0), 220.0);
      col += uSunColor * spec * 1.6;
    }

    // aerial perspective
    float dist = length(vWorld - uCamPos);
    float fogAmt = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
    col = mix(col, uFogColor, clamp(fogAmt, 0.0, 0.96));

    fragColor = vec4(col, uAlpha);
  }`;

  const SKY_VS = `#version 300 es
  precision highp float;
  out vec2 vUv;
  void main() {
    vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
    vUv = p;
    gl_Position = vec4(p * 2.0 - 1.0, 0.999, 1.0);
  }`;

  const SKY_FS = `#version 300 es
  precision highp float;
  in vec2 vUv;
  uniform vec3 uTop, uHorizon, uSunColor;
  uniform vec2 uSunScreen;
  out vec4 fragColor;
  void main() {
    float t = clamp(vUv.y, 0.0, 1.0);
    vec3 col = mix(uHorizon, uTop, pow(t, 0.75));
    // a soft sun glow
    float d = length(vUv - uSunScreen);
    col += uSunColor * pow(max(0.0, 1.0 - d * 1.9), 4.0) * 0.35;
    // cheap clouds: a few noise-free streaks high in the sky
    float band = smoothstep(0.55, 0.95, t) * (0.5 + 0.5 * sin(vUv.x * 9.0 + t * 3.0));
    col = mix(col, vec3(0.94, 0.95, 0.96), band * 0.10);
    fragColor = vec4(col, 1.0);
  }`;

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) fail("Shader error: " + gl.getShaderInfoLog(s));
    return s;
  }
  function program(vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) fail("Link error: " + gl.getProgramInfoLog(p));
    const loc = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const info = gl.getActiveUniform(p, i);
      loc[info.name] = gl.getUniformLocation(p, info.name);
    }
    return { p, loc };
  }

  const mainProg = program(VS, FS);
  const skyProg = program(SKY_VS, SKY_FS);
