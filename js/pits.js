/* No people where cars can go, engineers on the pit wall, deep water with fish */
const driveCache = new Map();
let driveKey = null;
function drivable(x, y) {
  if (driveKey !== tp) { driveKey = tp; driveCache.clear(); }
  const key = Math.round(x / 16) + ',' + Math.round(y / 16);
  if (!driveCache.has(key)) {
    let i = 0, best = 1e18;
    for (let j = 0; j < N; j += 2) { const d = (X[j] - x) ** 2 + (Y[j] - y) ** 2; if (d < best) { best = d; i = j; } }
    const off = (x - X[i]) * -ty[i] + (y - Y[i]) * tx[i], s = off >= 0 ? 1 : -1;
    const pits = s === PS && Math.min(i, N - i) <= PN; // the pit lane counts too
    driveCache.set(key, Math.sqrt(best) < (pits ? W / 2 + 112 : wallLim(i, s) + CAR_WID / 2 + 14));
  }
  return driveCache.get(key);
}
let movedPosts = null;
function movePosts() { // marshals stand behind the limit, not on the run-off
  if (movedPosts === MARSHALS) return;
  movedPosts = MARSHALS;
  for (const m of MARSHALS) {
    const s = m.s >= 0 ? 1 : -1, o = Math.max(Math.abs(m.o || 0), wallLim(m.i, s) + CAR_WID / 2 + 16);
    m.x = X[m.i] - ty[m.i] * o * s; m.y = Y[m.i] + tx[m.i] * o * s; m.o = o;
  }
}
function drawPitWallCrew() { // one gantry per team: roof edge, screens and seated engineers
  const t = performance.now() / 1000, count = TM.length, span = PIT_WALL_TO - PIT_WALL_FROM;
  for (let k = 0; k < count; k++) {
    const i = (Math.round(PIT_WALL_FROM + (k + .5) * span / count) + N) % N, o = (W / 2 + 16) * PS;
    const x = X[i] - ty[i] * o, y = Y[i] + tx[i] * o;
    if (Math.hypot(x - R.cx, y - R.cy) > 1400) continue;
    const len = Math.min(64, span * step / count - 8);
    g.save(); g.translate(x, y); g.rotate(Math.atan2(ty[i], tx[i])); if (PS < 0) g.scale(1, -1); // +y points away from the track
    g.fillStyle = '#0005'; g.fillRect(-len / 2 + 4, -4, len, 18);
    g.fillStyle = '#23262e'; g.fillRect(-len / 2, -8, len, 17);
    g.fillStyle = TM[k][1]; g.fillRect(-len / 2, -8, len, 3.5);
    for (let e = 0; e < 4; e++) {
      const ex = -len / 2 + (e + .5) * len / 4, nod = Math.sin(t * 2 + e + k) * .6;
      g.fillStyle = '#7fd8ff'; g.fillRect(ex - 4, -4, 8, 3);                    // screen
      g.fillStyle = TM[k][1]; g.fillRect(ex - 5, 2 + nod, 10, 5);               // shoulders
      g.fillStyle = '#111'; g.beginPath(); g.arc(ex, 4 + nod, 3, 0, 6.2832); g.fill();   // headset
      g.fillStyle = '#e0ac84'; g.beginPath(); g.arc(ex, 3.4 + nod, 2, 0, 6.2832); g.fill();
    }
    g.restore();
  }
}
const DEEP = makeTile(128, x => { const f = x.createRadialGradient(64, 64, 6, 64, 64, 64); f.addColorStop(0, 'rgba(3,20,42,.22)'); f.addColorStop(1, 'rgba(3,20,42,0)'); x.fillStyle = f; x.fillRect(0, 0, 128, 128); });
const depthCache = new Map();
function depthAt(x, y) { // 0 by the shore, up to 3 far out
  let d = 0;
  for (const r of [70, 150, 240]) {
    for (let k = 0; k < 8; k++) if (!wetAt(x + Math.cos(k * .785) * r, y + Math.sin(k * .785) * r)) return d;
    d++;
  }
  return d;
}
function drawDeep(w, h, z) {
  if (!R || !N) return;
  const S = 90, t = performance.now() / 1000, hx = w / z / 2 + 120, hy = h / z / 2 + 120;
  const real = typeof REAL_MAP !== 'undefined' && REAL_MAP ? 'r' : 'd', fish = [];
  for (let a = Math.floor((R.cx - hx) / S); a * S < R.cx + hx; a++)
    for (let b = Math.floor((R.cy - hy) / S); b * S < R.cy + hy; b++) {
      const x = a * S + 45, y = b * S + 45, key = WORLD_CI + real + a + ',' + b;
      if (!depthCache.has(key)) depthCache.set(key, wetAt(x, y) ? depthAt(x, y) : -1);
      const d = depthCache.get(key);
      if (d < 1) continue;
      for (let k = 0; k < d; k++) g.drawImage(DEEP, x - 100, y - 100, 200, 200);
      const n = hashAt(a, b);
      if (d >= 2 && n % 4 === 0) fish.push([x, y, n]);
    }
  for (const [x, y, n] of fish) for (let i = 0; i < 3 + n % 4; i++) { // small schools circling
    const a = t * .35 + n % 7 + i * .5, r = 18 + (i * 7) % 24;
    g.save(); g.translate(x + Math.cos(a) * r, y + Math.sin(a) * r * .7); g.rotate(Math.atan2(Math.cos(a) * .7, -Math.sin(a)));
    g.fillStyle = i % 3 ? '#9fd0d8b0' : '#f0a050b0'; g.beginPath(); g.ellipse(0, 0, 7, 2.6, 0, 0, 6.2832); g.fill();
    const tail = Math.sin(t * 9 + i) * 2.5; g.beginPath(); g.moveTo(-6, 0); g.lineTo(-12, -3 + tail); g.lineTo(-12, 3 + tail); g.fill();
    g.restore();
  }
}
const pitsScenery = drawScenery;
drawScenery = function (w, h, z) { drawDeep(w, h, z); if (R) movePosts(); pitsScenery(w, h, z); };
const pitsPosts = drawMarshals;
drawMarshals = function (w, h, z) { pitsPosts(w, h, z); if (R && N) drawPitWallCrew(); };
