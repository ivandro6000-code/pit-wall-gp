/* Resize, main loop and start-up */
// ── Resize & loop ────────────────────────────────────────────
function rs() { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; }
addEventListener('resize', rs);
rs();

let last = 0;
(function loop(t) {
  requestAnimationFrame(loop);
  const dt = Math.min(.033, (t - last) / 1000 || 0);
  last = t;
  if (R && (ov.style.display === 'none' || R.shown)) upd(dt);
  draw();
})(0);

// ── Start ─────────────────────────────────────────────────────
build(0);

Intro.play(menu);
