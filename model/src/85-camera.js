// CAMERA
  // ---------------------------------------------------------------- camera
  const target = [riverX(0), 7, 0];
  let yaw = 2.30, pitch = 0.09, dist = 74;
  let dragging = false, lastX = 0, lastY = 0, pinchDist = 0;

  canvas.addEventListener("pointerdown", (e) => {
    dragging = true; lastX = e.clientX; lastY = e.clientY;
    canvas.classList.add("dragging");
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    yaw -= dx * 0.005;
    pitch = clamp(pitch + dy * 0.004, -0.05, 1.15);
  });
  const endDrag = () => { dragging = false; canvas.classList.remove("dragging"); };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    dist = clamp(dist * (1 + Math.sign(e.deltaY) * 0.08), 28, 320);
  }, { passive: false });
  canvas.addEventListener("touchmove", (e) => {
    if (e.touches.length === 2) {
      const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY);
      if (pinchDist) dist = clamp(dist * (pinchDist / d), 28, 320);
      pinchDist = d;
      e.preventDefault();
    }
  }, { passive: false });
  canvas.addEventListener("touchend", () => { pinchDist = 0; });
