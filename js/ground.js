/* One shared idea of what ground is taken, so nothing walks or sits on top of anything else */
let taken = new Map(), takenKey = [], freeCache = new Map();
function refreshTaken() {
  const real = typeof REAL_MAP !== 'undefined' ? REAL_MAP : null;
  const key = [tp, TREES, BUILDINGS, SHOPS, CROWD, real];
  if (key.every((v, i) => v === takenKey[i])) return false;
  takenKey = key; taken = new Map(); freeCache = new Map();
  const add = (x, y, r) => { // circle of radius r, filed under every 100-unit square it touches
    for (let a = Math.floor((x - r - 30) / 100); a <= Math.floor((x + r + 30) / 100); a++)
      for (let b = Math.floor((y - r - 30) / 100); b <= Math.floor((y + r + 30) / 100); b++) {
        const k = a + ',' + b; (taken.get(k) || taken.set(k, []).get(k)).push([x, y, r]);
      }
  };
  for (const list of [TREES, BUSHES, PALMS, BUILDINGS, LANDMARKS, PICNICS, BOARDS, LAMPS])
    for (const o of list || []) if (o.x != null) add(o.x, o.y, Math.max(o.r || 0, (o.w || 0) / 2, (o.h || 0) / 2, 14) * (o.k > 1 && o.type ? o.k : 1));
  for (const s of SHOPS) add(s.x, s.y, 62);
  for (const p of PADDOCK) add(p.x, p.y, 60);
  for (const Z of CROWD) for (const p of crowdPoints(Z)) add(p[0], p[1], 30);
  if (real) for (const list of real.tiles.values()) for (const b of list) add(b.mx, b.my, 70);
  return true;
}
// what the map itself painted in this spot (trees, houses, car parks ...)
function cellKind(x, y) {
  const a = Math.floor(x / CELL), b = Math.floor(y / CELL);
  if (typeof REAL_MAP !== 'undefined' && REAL_MAP) return (REAL_MAP.filler && REAL_MAP.filler.get(a + ',' + b)) || '';
  if (CITY || NEAR.has(a + ',' + b)) return '';
  const n = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663)) >>> 3;
  return BIOME[PLACES[WORLD_CI] || 'park'][2][n % 10];
}
function isFree(x, y, r) {
  if (!clearOfTrack(x, y) || wetAt(x, y) || 'tnmkhcsf'.includes(cellKind(x, y) || '.')) return false;
  return !(taken.get(Math.floor(x / 100) + ',' + Math.floor(y / 100)) || []).some(o => Math.hypot(o[0] - x, o[1] - y) < o[2] + r);
}

/* detail: proper crowns and roofs on the painted blocks, small objects on the empty ones */
function paintedDetail(x, y, kind, n) {
  if (kind === 't') for (let i = 0; i < 3; i++) g.drawImage(LEAVES[(n + i) % 4], x + (n >> i * 3) % 42 - 4, y + (n >> i * 4) % 42 - 4, 36, 36);
  else if (kind === 'n') for (let i = 0; i < 4; i++) g.drawImage(FIR, x - 1 + i % 2 * 34 + (n >> i) % 8, y - 1 + (i >> 1) * 34 + (n >> i + 3) % 8, 32, 32);
  else if (kind === 'h' && !(typeof REAL_MAP !== 'undefined' && REAL_MAP)) {
    const w = 34 + (n >> 5) % 28, h = 22 + (n >> 9) % 14;
    g.save(); g.translate(x + 4 + w / 2, y + 4 + h / 2); g.fillStyle = fillOf(ROOF); g.fillRect(-w / 2, -h / 2, w, h); houseTrim(w, h, n % 7); g.restore();
  }
}
function prop(n, town, dry) {
  const box = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
  const dot = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); };
  const pick_ = n % 6;
  if (town) {
    g.rotate((n >> 5) % 4 * Math.PI / 2);
    if (pick_ < 2) { box(-13, -5, 30, 17, '#0004'); box(-16, -9, 30, 17, ['#c0392b', '#e8e8ea', '#2c5f8a', '#2b2b30', '#c9a227'][(n >> 3) % 5]); box(-7, -7, 14, 13, '#9fc4da'); box(-3, -7, 7, 13, '#0003'); }
    else if (pick_ === 2) { box(-12, -4, 28, 11, '#0004'); for (let y = -7; y < 3; y += 4) box(-14, y, 28, 2.5, '#8a6134'); }
    else if (pick_ === 3) { box(-10, -10, 22, 22, '#8d8a84'); for (let i = 0; i < 7; i++) dot(Math.cos(i) * 6, Math.sin(i * 2) * 6, 4, i % 3 ? '#3f6b32' : '#d8567a'); }
    else if (pick_ === 4) { g.strokeStyle = '#0004'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(20, 14); g.stroke(); dot(0, 0, 3.5, '#3a3d45'); dot(0, -3, 3, '#ffe9a8'); }
    else { box(-9, -6, 22, 18, '#0004'); box(-12, -10, 22, 18, '#d9d4c8'); box(-12, -10, 22, 6, '#c8342c'); }
  } else if (pick_ < 2) for (let i = 0; i < 4; i++) { const px = Math.cos(i * 1.9) * 9, py = Math.sin(i * 1.9) * 8; dot(px + 3, py + 4, 8, '#0003'); dot(px, py, 8, dry ? '#8d8a4e' : ['#35582c', '#456b32'][i % 2]); dot(px - 2, py - 2, 3, '#ffffff1c'); }
  else if (pick_ === 2) for (let i = 0; i < 4; i++) { const px = (i * 17 + n) % 31 - 15, py = (i * 29 + (n >> 4)) % 27 - 13; dot(px + 2, py + 2, 3 + i % 3, '#0003'); dot(px, py, 3 + i % 3, '#9c9485'); }
  else if (pick_ === 3 && !dry) for (let i = 0; i < 14; i++) dot((i * 23 + n) % 41 - 20, (i * 31 + (n >> 6)) % 37 - 18, 1.8, ['#f4f1e4', '#f2d03b', '#d8567a', '#9a7ad0'][(n + i) % 4]);
  else if (pick_ === 4) { g.rotate(n % 7); for (let x = -28; x <= 28; x += 14) { box(x + 2, 2, 3, 3, '#0004'); box(x - 2, -3, 4, 6, '#8a6a46'); } box(-28, -1, 56, 2, '#a88660'); }
  else { g.strokeStyle = dry ? '#8d8a4e' : '#4d7a33'; g.lineWidth = 1.5; g.beginPath(); for (let i = -12; i <= 12; i += 4) { g.moveTo(i, 6); g.lineTo(i + (i % 8 ? 3 : -3), -7); } g.stroke(); }
}
function drawDetail(w, h, z) {
  if (!R || !N) return;
  refreshTaken();
  const S = 70, hx = w / z / 2 + 80, hy = h / z / 2 + 80, place = PLACES[WORLD_CI];
  for (let a = Math.floor((R.cx - hx) / CELL); a * CELL < R.cx + hx; a++)
    for (let b = Math.floor((R.cy - hy) / CELL); b * CELL < R.cy + hy; b++)
      paintedDetail(a * CELL, b * CELL, cellKind((a + .5) * CELL, (b + .5) * CELL), (Math.imul(a, 73856093) ^ Math.imul(b, 19349663)) >>> 3);
  if (CITY && !(typeof REAL_MAP !== 'undefined' && REAL_MAP)) return; // the drawn city is already built up
  for (let a = Math.floor((R.cx - hx) / S); a * S < R.cx + hx; a++)
    for (let b = Math.floor((R.cy - hy) / S); b * S < R.cy + hy; b++) {
      const n = hashAt(a, b), x = a * S + 20 + n % 30, y = b * S + 20 + (n >> 8) % 30, key = a + ',' + b;
      if (!freeCache.has(key)) freeCache.set(key, isFree(x, y, 26));
      if (!freeCache.get(key)) continue;
      g.save(); g.translate(x, y); prop(n >>> 2, IS_STREET || place === 'city', place === 'desert'); g.restore();
    }
}
const detailScenery = drawScenery;
drawScenery = function (w, h, z) { drawDetail(w, h, z); detailScenery(w, h, z); };
