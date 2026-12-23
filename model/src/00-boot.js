// BOOT — canvas, WebGL context, fatal error surface
  const canvas = document.getElementById("gl");
  const statsEl = document.getElementById("stats");
  const errEl = document.getElementById("err");

  function fail(msg) {
    errEl.style.display = "grid";
    errEl.textContent = msg;
    throw new Error(msg);
  }

  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
  if (!gl) fail("This browser does not support WebGL2.");
