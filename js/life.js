/* Realism pass: landmarks, houses, more kinds of tree, and animals that sometimes appear */
const flatLandmarks = drawLandmarks;
drawLandmarks = function (x0, x1, y0, y1) { // once each, with a cast shadow (no second raised copy)
  g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowOffsetX = 16; g.shadowOffsetY = 12; flatLandmarks(x0, x1, y0, y1); g.restore();
};
// windows, a ridge and a chimney on a roof of size w × h centred on (0,0)
function houseTrim(w, h, seed) {
  g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(-w / 2, -1, w, 2);
  for (let x = -w / 2 + 5; x < w / 2 - 7; x += 11) { // windows along the front eave
    g.fillStyle = '#e9e4d8'; g.fillRect(x, h / 2 - 1, 7, 6); g.fillStyle = (seed + x) % 3 < 1 ? '#ffd98a' : '#3d5a78'; g.fillRect(x + 1, h / 2, 5, 4);
  }
  g.fillStyle = '#0005'; g.fillRect(w / 4 + 3, -h / 4 + 3, 7, 7);
  g.fillStyle = '#8b4a38'; g.fillRect(w / 4, -h / 4, 7, 7); g.fillStyle = '#222'; g.fillRect(w / 4 + 2, -h / 4 + 2, 3, 3);
}
const FIR = makeTile(96, x => {
  for (let tier = 0; tier < 4; tier++) {
    const r = 44 - tier * 9;
    x.fillStyle = ['#1c3a24', '#24482c', '#2e5735', '#3b693f'][tier]; x.beginPath();
    for (let i = 0; i < 22; i++) { const a = i / 22 * 6.2832 + tier * .4, q = i % 2 ? r * .66 : r; x.lineTo(48 + Math.cos(a) * q, 48 + Math.sin(a) * q); }
    x.fill();
  }
});

/* animals: small groups that stay away from the track, only some spots and only some of the time */
function drawAnimal(kind, t, n) {
  const dot = (x, y, rx, ry, f, a) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, rx, ry, a || 0, 0, 6.2832); g.fill(); };
  if (kind === 'bird') {
    const flap = Math.sin(t * 9 + n) * 5;
    g.strokeStyle = '#1b1d22'; g.lineWidth = 2; g.beginPath(); g.moveTo(-9, -flap); g.quadraticCurveTo(-4, -4, 0, 0); g.quadraticCurveTo(4, -4, 9, -flap); g.stroke();
    return;
  }
  const look = { deer: ['#9a6a3c', '#7a5030', 1], cow: ['#f1eee8', '#2a2622', 1.45], sheep: ['#ece8dc', '#3a342e', .95], camel: ['#c59a5c', '#a57c44', 1.4], kangaroo: ['#b07b4f', '#8c5c38', 1.1] }[kind];
  const [body, head, s] = look, graze = Math.sin(t * .8 + n) > 0 ? 2 : 0;
  g.scale(s, s);
  dot(4, 5, 12, 7, '#0004');
  for (const [x, y] of [[-7, -6], [6, -6], [-7, 6], [6, 6]]) dot(x, y, 1.6, 2.4, head);
  if (kind === 'sheep') for (let i = 0; i < 9; i++) dot(Math.cos(i * .7) * 7, Math.sin(i * .7) * 4.5, 4.5, 4.5, body);
  dot(0, 0, 11, 6.5, body);
  if (kind === 'cow') { dot(-4, -2, 4, 3, head); dot(5, 2, 3, 2.5, head); }
  if (kind === 'camel') dot(-1, 0, 4.5, 4.5, head);
  if (kind === 'kangaroo') { g.strokeStyle = head; g.lineWidth = 3.5; g.beginPath(); g.moveTo(-10, 0); g.quadraticCurveTo(-18, 3, -23, 0); g.stroke(); }
  dot(12 + graze, 0, 4.5, 3.5, kind === 'cow' ? body : head);
  dot(11 + graze, -4, 2.2, 1.2, head, -.6); dot(11 + graze, 4, 2.2, 1.2, head, .6);
  if (kind === 'deer') { g.strokeStyle = '#e8dcc0'; g.lineWidth = 1.2; g.beginPath(); for (const y of [-1, 1]) { g.moveTo(13 + graze, y * 2); g.lineTo(18 + graze, y * 7); g.moveTo(16 + graze, y * 5); g.lineTo(20 + graze, y * 4); } g.stroke(); }
}
const spotCache = new Map();
function clearOfTrack(x, y) {
  for (let i = 0; i < N; i += 6) if ((X[i] - x) ** 2 + (Y[i] - y) ** 2 < (W / 2 + WALL_OUT + 110) ** 2) return false;
  return !(typeof REAL_MAP !== 'undefined' && REAL_MAP) || !probeCtx.isPointInPath(REAL_MAP.all.w, x, y, 'evenodd');
}
function drawAnimals(w, h, z) {
  if (!R || !N) return;
  const CELLA = 520, t = performance.now() / 1000, ci = WORLD_CI, place = PLACES[ci], hx = w / z / 2 + 80, hy = h / z / 2 + 80;
  if (IS_STREET || place === 'city') return flock(t, hx, hy); // only birds in town
  const kinds = place === 'desert' ? ['camel'] : ci === 0 ? ['kangaroo'] : place === 'farm' ? ['cow', 'sheep'] : ['deer', 'sheep'];
  for (let a = Math.floor((R.cx - hx) / CELLA); a * CELLA < R.cx + hx; a++)
    for (let b = Math.floor((R.cy - hy) / CELLA); b * CELLA < R.cy + hy; b++) {
      const key = ci + ':' + a + ',' + b, n = Math.abs(Math.imul(a, 374761393) ^ Math.imul(b, 668265263));
      if (n % 4) continue;
      const x = a * CELLA + 100 + n % 320, y = b * CELLA + 100 + (n >> 9) % 320;
      if (!spotCache.has(key)) spotCache.set(key, clearOfTrack(x, y));
      if (!spotCache.get(key)) continue;
      for (let i = 0; i < 2 + n % 3; i++) {
        const px = x + Math.cos(i * 2.4) * 34 + Math.sin(t * .15 + i + n) * 14, py = y + Math.sin(i * 2.4) * 34 + Math.cos(t * .12 + i) * 10;
        g.save(); g.translate(px, py); g.rotate((n + i * 41) % 63 / 10); drawAnimal(kinds[n % kinds.length], t, i + n); g.restore();
      }
    }
  flock(t, hx, hy);
}
function flock(t, hx, hy) { // a few birds cross the screen now and then
  const p = (t % 37) / 9;
  if (p > 1) return;
  const x = R.cx - hx + p * hx * 2, y = R.cy - hy * .5 + Math.sin(Math.floor(t / 37) * 7) * hy * .4;
  for (let i = 0; i < 6; i++) { g.save(); g.translate(x - Math.abs(i - 2.5) * 26, y + (i - 2.5) * 22); drawAnimal('bird', t, i); g.restore(); }
}
const lifeScenery = drawScenery;
drawScenery = function (w, h, z) { lifeScenery(w, h, z); drawAnimals(w, h, z); };
