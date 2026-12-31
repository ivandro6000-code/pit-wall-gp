/* Picnic blankets on grass circuits, and Monaco's docks and yachts */
const harbourCache = new Map();
const hashAt = (a, b) => Math.abs(Math.imul(a, 2246822519 | 0) ^ Math.imul(b, 3266489917 | 0));
function wetAt(x, y) {
  if (typeof REAL_MAP !== 'undefined' && REAL_MAP)
    return probeCtx.isPointInPath(REAL_MAP.all.w, x, y, 'evenodd') || !!(REAL_MAP.sea && probeCtx.isPointInPath(REAL_MAP.sea, x, y));
  return !!isWater(WORLD_CI, Math.floor(x / CELL), Math.floor(y / CELL));
}
// a water spot next to land, with room to moor: returns the angle pointing out to sea
function dockAt(x, y) {
  if (!wetAt(x, y)) return null;
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2, cx = Math.cos(a), cy = Math.sin(a);
    if (wetAt(x - cx * 75, y - cy * 75)) continue;           // land behind
    if ([50, 100].every(d => wetAt(x + cx * d, y + cy * d) && wetAt(x + cx * d - cy * 34, y + cy * d + cx * 34))) return a;
  }
  return null;
}
function drawDock(a, n, t) {
  g.rotate(a);
  g.fillStyle = '#0004'; g.fillRect(-60, -1, 170, 14);
  g.fillStyle = '#9a7a55'; g.fillRect(-70, -8, 170, 14);   // wooden pier
  g.fillStyle = '#6d5238'; for (let x = -66; x < 100; x += 9) g.fillRect(x, -8, 1.5, 14);
  for (let x = -20; x <= 100; x += 40) { g.fillStyle = '#3b2c1e'; g.beginPath(); g.arc(x, -9, 3, 0, 6.2832); g.arc(x, 7, 3, 0, 6.2832); g.fill(); }
  const len = 74 + n % 40, bob = Math.sin(t * 1.3 + n) * 1.5;
  g.translate(55, 27 + bob);
  const hull = (l, w, f) => { g.fillStyle = f; g.beginPath(); g.moveTo(-l / 2, -w / 2); g.lineTo(l * .18, -w / 2); g.quadraticCurveTo(l * .45, -w * .35, l / 2, 0); g.quadraticCurveTo(l * .45, w * .35, l * .18, w / 2); g.lineTo(-l / 2, w / 2); g.closePath(); g.fill(); };
  g.save(); g.translate(6, 8); hull(len, 26, '#0005'); g.restore();
  hull(len, 26, '#f7f7f4'); hull(len * .9, 19, ['#c9a06a', '#d7dde4', '#b98a55'][n % 3]); // deck
  g.fillStyle = '#fff'; g.fillRect(-len * .22, -8, len * .42, 16); g.fillStyle = '#24405c'; g.fillRect(len * .14, -7, 5, 14); g.fillRect(-len * .14, -8, len * .22, 2); g.fillRect(-len * .14, 6, len * .22, 2);
  g.fillStyle = '#e8e8e4'; g.fillRect(-len * .12, -5, len * .2, 10);
  g.fillStyle = ['#e10600', '#0b5fb0', '#15151e'][n % 3]; g.fillRect(-len / 2, -13, 6, 26);
}
function drawBlanket(n) {
  g.rotate(n % 63 / 10);
  g.fillStyle = '#0003'; g.fillRect(-15, -11, 34, 28);
  const col = ['#c8342c', '#2d6cdf', '#3a7d44', '#d98c1f'][n % 4];
  g.fillStyle = col; g.fillRect(-18, -15, 34, 28);
  g.fillStyle = '#ffffff70'; for (let k = -12; k < 16; k += 10) { g.fillRect(k - 2, -15, 4, 28); } g.fillRect(-18, -6, 34, 4); g.fillRect(-18, 4, 34, 4);
  g.fillStyle = '#8a5a2b'; g.fillRect(2, -9, 10, 8); g.strokeStyle = '#5c3a18'; g.lineWidth = 1.5; g.strokeRect(2, -9, 10, 8);
  g.fillStyle = '#f4f4f4'; g.beginPath(); g.arc(-8, 6, 3, 0, 6.2832); g.arc(3, 7, 2.5, 0, 6.2832); g.fill();
  person(g, -11, -6, .6, col === '#c8342c' ? '#e8e4da' : '#c8342c', n, null);
  if (n % 3) person(g, 10, 7, 3.6, '#f2b705', n >>> 5, null);
}
let dockList = null, dockKey = '';
function docks(key) {
  if (dockKey === key + tp.__id) return dockList;
  tp.__id = tp.__id || Math.random(); dockKey = key + tp.__id; dockList = [];
  for (let x = Math.min(...X) - 1000; x < Math.max(...X) + 1000; x += 90)
    for (let y = Math.min(...Y) - 1000; y < Math.max(...Y) + 1000; y += 90) {
      if (dockList.some(d => Math.hypot(d[0] - x, d[1] - y) < 270)) continue; // room between neighbours
      const dir = dockAt(x, y);
      if (dir != null && clearOfTrack(x, y)) dockList.push([x, y, dir, hashAt(x, y)]);
    }
  return dockList;
}
function drawHarbour(w, h, z) {
  if (!R || !N) return;
  const t = performance.now() / 1000, hx = w / z / 2 + 140, hy = h / z / 2 + 140;
  const each = (size, fn) => { for (let a = Math.floor((R.cx - hx) / size); a * size < R.cx + hx; a++) for (let b = Math.floor((R.cy - hy) / size); b * size < R.cy + hy; b++) fn(a, b, hashAt(a, b)); };
  const mapKey = WORLD_CI + (typeof REAL_MAP !== 'undefined' && REAL_MAP ? 'r' : 'd');
  if (WORLD_CI === 7) for (const d of docks(mapKey)) if (Math.abs(d[0] - R.cx) < hx && Math.abs(d[1] - R.cy) < hy) { g.save(); g.translate(d[0], d[1]); drawDock(d[2], d[3], t); g.restore(); }
  const place = PLACES[WORLD_CI];
  if (!IS_STREET && place !== 'city' && place !== 'desert') each(190, (a, b, n) => {
    if (n % 3) return;
    const key = mapKey + 'P' + a + ',' + b, x = a * 190 + 40 + n % 110, y = b * 190 + 40 + (n >> 8) % 110;
    refreshTaken();
    if (!harbourCache.has(key)) harbourCache.set(key, !drivable(x, y) && isFree(x, y, 34));
    if (harbourCache.get(key)) { g.save(); g.translate(x, y); drawBlanket(n); g.restore(); }
  });
}
const harbourScenery = drawScenery;
drawScenery = function (w, h, z) { drawHarbour(w, h, z); harbourScenery(w, h, z); };
