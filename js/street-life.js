/* Breakable distance boards, shoppers and people around the circuit */
let boards = [], bits = [], boardRace = null, boardSrc = null;
function setupBoards() {
  boardRace = R; boardSrc = tp; boards = []; bits = [];
  const old = DETAIL_MARKERS.filter(m => m.type === 'board');
  const make = (i, label) => { const o = Math.max(W / 2 + 8, Math.min(wallLim(i, 1) - 8, W / 2 + 22)); boards.push({ x: X[i] - ty[i] * o, y: Y[i] + tx[i] * o, a: Math.atan2(ty[i], tx[i]), label, hit: false }); };
  for (const m of old) {
    let i = 0, best = 1e18;
    for (let j = 0; j < N; j++) { const d = (X[j] - m.x) ** 2 + (Y[j] - m.y) ** 2; if (d < best) { best = d; i = j; } }
    make(i, m.label);
    if (m.label === '150') make((i - Math.floor(N * .009) + N) % N, '200');
    m.type = 'gone'; // drawn here from now on
  }
  for (const zone of DRS_ZONES) make(zone.i, 'DRS');
}
function drawBoards() {
  if (!R || !R.o || typeof DETAIL_MARKERS === 'undefined') return;
  if (boardRace !== R || boardSrc !== tp) setupBoards();
  const t = performance.now() / 1000;
  for (const b of boards) {
    if (!b.hit) for (const c of R.o) {
      if (c.hidden || Math.hypot(c.x - b.x, c.y - b.y) > 15) continue;
      b.hit = true;
      for (let i = 0; i < 9; i++) { const a = c.a + (Math.random() - .5) * 1.4, v = 60 + Math.random() * 220; bits.push({ x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t, spin: Math.random() * 12 - 6 }); }
      if (c.me) { c.vx *= .96; c.vy *= .96; }
      break;
    }
    g.save(); g.translate(b.x, b.y); g.rotate(b.a);
    if (b.hit) { g.fillStyle = '#555'; g.fillRect(-3, -3, 6, 6); }
    else { const drs = b.label === 'DRS'; g.fillStyle = '#0005'; g.fillRect(-2, -7, 7, 18); g.fillStyle = drs ? '#0a8f3c' : '#fff'; g.fillRect(-4, -10, 8, 20); g.strokeStyle = drs ? '#fff' : '#d52b1e'; g.lineWidth = 1.2; g.strokeRect(-4, -10, 8, 20); g.rotate(-Math.PI / 2); g.fillStyle = drs ? '#fff' : '#111'; g.font = 'bold 6.5px system-ui'; g.textAlign = 'center'; g.fillText(b.label, 0, 2.3); }
    g.restore();
  }
  bits = bits.filter(p => t - p.t < 6); // pieces skid, slow and are swept up
  for (const p of bits) {
    const age = t - p.t, k = (1 - Math.exp(-3 * age)) / 3;
    g.save(); g.translate(p.x + p.vx * k, p.y + p.vy * k); g.rotate(p.spin * k * 3); g.fillStyle = p.spin > 0 ? '#f4f4f4' : '#d52b1e'; g.fillRect(-5, -3, 10, 6); g.restore();
  }
}
const folk = [];
function folkSprite(i) {
  if (!folk[i]) folk[i] = makeTile(96, x => { x.scale(5, 5); person(x, 9, 9.6, 0, ['#e10600', '#2d6cdf', '#f2b705', '#3a7d44', '#e8e4da', '#6b4c8a'][i % 6], Math.imul(i + 5, 2654435761) >>> 0, null); });
  return folk[i];
}
function walker(x, y, a, i, step) {
  const m = g.getTransform(), here = view && view.m ? view.m.inverse().multiply(m) : null; // world position, also inside a shop's frame
  if (here && drivable(here.e + here.a * x + here.c * y, here.f + here.b * x + here.d * y)) return;
  g.save(); g.translate(x, y); g.rotate(a);
  g.fillStyle = '#23242b'; g.fillRect(step, -4, 6, 3); g.fillRect(-step, 1, 6, 3); // legs
  g.drawImage(folkSprite(i % 24), -11, -11.5, 23, 23);
  g.restore();
}
const quietPaddock = drawPaddock;
drawPaddock = function (w, h, z) {
  quietPaddock(w, h, z);
  if (!R) return;
  refreshTaken();
  const t = performance.now() / 1000;
  SHOPS.forEach((s, n) => {
    if (Math.abs(s.x - R.cx) > w / z / 2 + 150 || Math.abs(s.y - R.cy) > h / z / 2 + 150) return;
    g.save(); g.translate(s.x, s.y); g.rotate(s.a);
    for (let k = 0; k < 6; k++) { // steady two-way paddock foot traffic, through the door on the track side
      const p = (t / 8 + k * .18 + n * .13) % 1, out = k % 2, q = out ? p : 1 - p, side = k < 2 ? -1 : 1;
      if (s.open == null || s.openKey !== taken) { // which side of the door has a clear path
        s.openKey = taken; s.open = [-1, 1].filter(v => [.45, .7, 1].every(f => { const lx = v * 70 * f, ly = -28 - 38 * Math.min(1, f * 1.8), c = Math.cos(s.a), sn = Math.sin(s.a), px = s.x + lx * c - ly * sn, py = s.y + lx * sn + ly * c;
          return !wetAt(px, py) && !TREES.some(T => Math.hypot(T.x - px, T.y - py) < (T.r || 14) + 10); }));
      }
      if (!s.open.includes(side)) continue;
      g.globalAlpha = Math.min(1, q * 6, (1 - q) * 5);
      walker(side * 70 * q + (k - 2.5) * 5, -28 - 38 * Math.min(1, q * 1.8), Math.atan2(out ? -20 : 20, (out ? 1 : -1) * side * 40), n * 4 + k, Math.sin(t * 9 + k) * 3);
    }
    g.restore();
  });
};
const crowdSpots = new Map();
function clearWalk(x, y, dir, count) { // the whole back-and-forth path, for every walker
  for (let i = 0; i < count; i++)
    for (let go = -55; go <= 55; go += 22) {
      const d = go - i * 4, o = (i - 1) * 17;
      if (!isFree(x + Math.cos(dir) * d - Math.sin(dir) * o, y + Math.sin(dir) * d + Math.cos(dir) * o, 12)) return false;
    }
  return true;
}
let walkKey = null;
function drawStrollers(w, h, z) {
  if (!R || !N) return;
  refreshTaken();
  if (walkKey !== taken) { walkKey = taken; crowdSpots.clear(); }
  const S = 260, t = performance.now() / 1000, hx = w / z / 2 + 90, hy = h / z / 2 + 90;
  if (CITY && !(typeof REAL_MAP !== 'undefined' && REAL_MAP)) { if (IS_STREET) pavementWalkers(t, hx, hy); return; }
  for (let a = Math.floor((R.cx - hx) / S); a * S < R.cx + hx; a++)
    for (let b = Math.floor((R.cy - hy) / S); b * S < R.cy + hy; b++) {
      const key = WORLD_CI + ':' + a + ',' + b, n = Math.abs(Math.imul(a, 1103515245) ^ Math.imul(b, 12345701));
      if (n % 5 > (IS_STREET ? 3 : 1)) continue;
      const x = a * S + 60 + n % 140, y = b * S + 60 + (n >> 8) % 140;
      if (!crowdSpots.has(key)) crowdSpots.set(key, clearWalk(x, y, (n >> 4) % 4 * Math.PI / 2, 2 + n % 3));
      if (!crowdSpots.get(key)) continue;
      const dir = (n >> 4) % 4 * Math.PI / 2, ph = t * .25 + n % 10, go = Math.sin(ph) * 55, face = Math.cos(ph) < 0 ? dir + Math.PI : dir;
      for (let i = 0; i < 2 + n % 3; i++)
        walker(x + Math.cos(dir) * (go - i * 4) - Math.sin(dir) * (i - 1) * 17, y + Math.sin(dir) * (go - i * 4) + Math.cos(dir) * (i - 1) * 17, face, n % 97 + i, Math.sin(t * 7 + i) * 3);
    }
}
// in the drawn city people keep to the pavements beside each street
function pavementWalkers(t, hx, hy) {
  const S = CELL * 2;
  for (const vert of [true, false]) {
    const c = vert ? R.cx : R.cy, half = vert ? hx : hy, along = vert ? R.cy : R.cx, len = vert ? hy : hx;
    for (let k = Math.floor((c - half) / S); k * S < c + half; k++) {
      if (!onRoadLine(k)) continue;
      for (let p = Math.floor((along - len) / 190); p * 190 < along + len; p++) {
        const n = hashAt(k, p + (vert ? 0 : 999)), side = n & 1 ? 1 : -1, off = k * S + CELL + side * (ROAD_W / 2 + 5);
        const ph = t * .2 + n % 10, pos = p * 190 + 90 + Math.sin(ph) * 70;
        const x = vert ? off : pos, y = vert ? pos : off;
        if (!clearOfTrack(x, y) || wetAt(x, y)) continue;
        walker(x, y, (vert ? Math.PI / 2 : 0) + (Math.cos(ph) < 0 ? Math.PI : 0), n % 97, Math.sin(t * 7 + n) * 3);
      }
    }
  }
}
const busyScenery = drawScenery;
drawScenery = function (w, h, z) { busyScenery(w, h, z); drawStrollers(w, h, z); };
const boardPosts = drawMarshals;
drawMarshals = function (w, h, z) { boardPosts(w, h, z); drawBoards(); };
