/* Trackside life: team paddock behind the garages, and shops / food stalls around the lap */
let PADDOCK = [], SHOPS = [];
const SHOP_KINDS = [['BURGERS', '#d83a2e'], ['COFFEE', '#7a4a2a'], ['F1 STORE', '#1f4fd1'], ['ICE CREAM', '#e0559a'], ['PIZZA', '#1f8a4c'], ['TACOS', '#e08a1e']];
const SHIRTS = ['#e10600', '#ff8000', '#00d2be', '#1e41ff', '#fff', '#ffd700'];

function buildPaddock() {
  PADDOCK = []; SHOPS = [];
  const far = (x, y, gap, pitGap) => {
    for (let j = 0; j < N; j += 2) if (Math.hypot(x - X[j], y - Y[j]) < gap) return false;
    for (let j = 0; j < PPx.length; j += 2) if (Math.hypot(x - PPx[j], y - PPy[j]) < pitGap) return false;
    return true;
  };
  // Paddock: hospitality unit and transporter for every team
  for (let t = 0; t < TM.length; t++) {
    for (const [kind, lat] of [['walk', 148], ['home', 188], ['truck', 254]]) {
      const [x, y, a] = pitLaneAt(teamBoxFrac(t), lat);
      if (far(x, y, W / 2 + 45, lat - 25)) PADDOCK.push({ kind, x, y, a: garageSide() > 0 ? a : a + Math.PI, t });
    }
  }
  // Shops: the nearest free ground on alternating sides of the lap, front facing the track
  const taken = (x, y) => PADDOCK.some(p => Math.hypot(x - p.x, y - p.y) < 100) ||
    SHOPS.some(p => Math.hypot(x - p.x, y - p.y) < 90) ||
    CROWD.some(S => x > S.x0 - 30 && x < S.x1 + 30 && y > S.y0 - 30 && y < S.y1 + 30);
  const gapN = Math.max(6, Math.round(N / 140));
  for (let i = 0, k = 0; i < N; i += gapN, k++) {
    for (const [extra, flip] of [[30, 1], [30, -1], [80, 1], [80, -1], [150, 1], [150, -1], [240, 1], [240, -1]]) {
      const s = (k % 2 ? 1 : -1) * flip, o = W / 2 + WALL_OUT + extra;
      const x = X[i] - ty[i] * o * s, y = Y[i] + tx[i] * o * s;
      if (!far(x, y, o - 4, 190) || taken(x, y)) continue;
      if (SHOPS.length < SHOP_KINDS.length) SHOPS.push({ x, y, a: Math.atan2(ty[i], tx[i]) + (s > 0 ? 0 : Math.PI), k: SHOPS.length });
      break;
    }
  }
}

function drawPeople(n, spread, yy, time, seed) {
  for (let i = 0; i < n; i++) {
    const x = Math.sin(time * (.25 + i % 3 * .12) + i * 2.4 + seed) * spread, y = yy + (i % 3) * 5 + Math.sin(time * 3 + i) * .8;
    if (isRaining()) { umbrella(x, y, i + seed); continue; }
    g.fillStyle = SHIRTS[(i + seed) % SHIRTS.length]; g.fillRect(x - 2.5, y - 1.5, 5, 3.5);
    g.fillStyle = '#e8b890'; g.beginPath(); g.arc(x, y, 1.7, 0, 6.3); g.fill();
  }
}

function drawLabel(text, y, size) {
  g.fillStyle = '#fff'; g.font = `bold ${size}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 0, y);
}

// Local frame: x runs along the track / pit lane, negative y faces it
function drawPaddock(w, h, z) {
  if (!R) return;
  const hx = w / z / 2 + 90, hy = h / z / 2 + 90, time = performance.now() / 1000;
  const see = p => Math.abs(p.x - R.cx) < hx && Math.abs(p.y - R.cy) < hy;
  const at2 = (p, fn) => { if (!see(p)) return; g.save(); g.translate(p.x, p.y); g.rotate(p.a); fn(); g.restore(); };
  const rect = (x, y, rw, rh, col) => { g.fillStyle = col; g.fillRect(x, y, rw, rh); };
  for (const p of PADDOCK) at2(p, () => {
    const col = TM[p.t][1];
    if (p.kind === 'walk') { rect(-59, -13, 118, 26, '#b9b4a8'); drawPeople(5, 48, -8, time, p.t); return; }
    rect(-50, -24, 104, 54, 'rgba(0,0,0,.25)');
    if (p.kind === 'home') {
      rect(-52, -27, 104, 54, '#e9ebee'); rect(-52, -27, 104, 9, col); rect(-46, -12, 92, 26, '#2b3442');
      for (let x = -42; x < 40; x += 14) rect(x, 17, 9, 6, '#7fc4e8');
      drawLabel(TM[p.t][0].toUpperCase(), 1, 10);
    } else {
      for (const y of [-20, 3]) { rect(-46, y, 70, 18, col); rect(27, y + 1, 18, 16, '#d5d8de'); rect(39, y + 3, 4, 12, '#263040'); rect(-40, y + 7, 58, 3, '#fff'); }
    }
  });
  for (const p of SHOPS) at2(p, () => {
    const [name, col] = SHOP_KINDS[p.k];
    // Small purpose-built kiosk: shaded side wall, glazed serving front, roof seams and a readable awning.
    rect(-37, -17, 76, 48, 'rgba(0,0,0,.28)');
    rect(-34, -20, 68, 42, '#c9c1b4');
    rect(-34, -20, 68, 7, '#eee9df');
    rect(-31, -12, 62, 27, '#e8e2d7');
    rect(-28, -9, 56, 20, '#263442');
    rect(-25, -7, 50, 16, col);
    // Serving hatch with reflected glass and a dark interior.
    rect(-22, -5, 44, 12, '#17232d');
    rect(-20, -4, 40, 8, '#5b7d8b');
    rect(-20, -4, 40, 2, 'rgba(255,255,255,.55)');
    rect(-24, 7, 48, 3, '#d7d0c4');
    // Alternating fabric awning panels, with a slight lower scallop.
    for (let i = 0; i < 8; i++) {
      const x = -34 + i * 8.5, c = i % 2 ? '#f5f0e7' : col;
      rect(x, -25, 8.5, 10, c);
      g.fillStyle = c; g.beginPath(); g.arc(x + 4.25, -15, 4.25, 0, Math.PI); g.fill();
    }
    // Door, wall joints, menu board and restrained highlights.
    rect(24, -10, 7, 28, '#39434b'); rect(25, -8, 5, 17, '#71909a');
    rect(-32, 0, 5, 12, '#f1eadb'); rect(-31, 1, 3, 10, '#a9b5b5');
    rect(-18, 12, 36, 2, '#fff8');
    rect(-30, 18, 60, 2, '#8e877d');
    drawLabel(name, 0, -30);
    for (const x of [-48, 48]) {
      g.fillStyle = '#0003'; g.beginPath(); g.arc(x + 2, -2, 11, 0, 6.3); g.fill();
      g.fillStyle = col; g.beginPath(); g.arc(x, -4, 10, 0, 6.3); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x, -4, 3, 0, 6.3); g.fill();
    }
    drawPeople(4, 30, -37, time, p.k);
  });
}

/* The whole map: city blocks on street circuits, woods, houses, car parks and campsites elsewhere */
const CITY_IDS = [4, 7, 16, 17, 19, 20, 21, 27, 28], CELL = 70;
let WORLD_CI = 0;
let NEAR = new Set(), CITY = false, SIGNS = [];

function buildWorld(ci) {
  WORLD_CI = ci;
  CITY = CITY_IDS.includes(ci);
  // cells too close to the track or pit lane stay empty
  NEAR = new Set();
  const R0 = W / 2 + WALL_OUT + 48;
  const mark = (x, y) => {
    for (let a = Math.floor((x - R0) / CELL); a <= Math.floor((x + R0) / CELL); a++)
      for (let b = Math.floor((y - R0) / CELL); b <= Math.floor((y + R0) / CELL); b++)
        if (Math.hypot((a + .5) * CELL - x, (b + .5) * CELL - y) < R0) NEAR.add(a + ',' + b);
  };
  for (let j = 0; j < N; j += 2) mark(X[j], Y[j]);
  for (let j = 0; j < PPx.length; j += 2) mark(PPx[j], PPy[j]);
  SHORE = new Set(NEAR);
  repeatLandmarks();
  addExtras(ci);
  oneCastle(ci);
  phillyLandmarks(ci);
}

// Copy each circuit's signature landmarks around the lap, close enough to be seen while driving
function repeatLandmarks() {
  return; // each landmark appears once
  const ground = /lake|forest|dunes|desert|park|hill|grandstand|skyline/;
  const sig = LANDMARKS.filter(l => !ground.test(l.type));
  if (!sig.length) return;
  const size = l => Math.max(l.w || 0, l.h || 0, (l.r || 0) * 2) * (l.k || 1) / 2;
  for (let n = 0; n < 8; n++) {
    const src = sig[n % sig.length], sz = size(src);
    for (const [shift, s] of [[0, 1], [0, -1], [.03, 1], [.03, -1], [.06, 1], [.06, -1]]) {
      const i = Math.floor(((n + .5) / 8 + shift) % 1 * N), o = W / 2 + WALL_OUT + sz + 6;
      const x = X[i] - ty[i] * o * (n % 2 ? s : -s), y = Y[i] + tx[i] * o * (n % 2 ? s : -s);
      const clear = X.every((v, j) => Math.hypot(x - v, y - Y[j]) > o - 8) &&
        PPx.every((v, j) => Math.hypot(x - v, y - PPy[j]) > sz + 140) &&
        LANDMARKS.every(l => Math.hypot(x - l.x, y - l.y) > sz + size(l));
      if (clear) { LANDMARKS.push({ ...src, x, y }); break; }
    }
  }
}

/* Real-world setting of each circuit. north is up: water vectors point to the side the sea or river is on */
const BIOME = { // ground, night ground, what stands in each of ten random cells (t tree, n pine, m palm, k rock, f field, h house, c car park, s campsite, . open)
  city: ['#8f8d86', '#2a2d36', ''], park: ['#5c9a55', '#1d3326', 'tttt..hcs.'], forest: ['#3f7a3c', '#152a1c', 'nnnnnttks.'],
  alpine: ['#5e9448', '#1c3020', 'nnnkkhff..'], farm: ['#7ba653', '#24351f', 'fffftthc..'], dry: ['#b7a96c', '#3b3626', 'ttffkkhc..'],
  desert: ['#d9bd84', '#4a3c28', 'kkm....hc.'], tropic: ['#3f8f4c', '#163324', 'mmmttthcs.'], dunes: ['#cdbb87', '#3d3829', 'kk..ttshc.'] };
const PLACES = ['park', 'farm', 'park', 'desert', 'city', 'tropic', 'forest', 'city', 'dry', 'park', 'alpine', 'farm', 'forest', 'dry', 'dunes', 'forest', 'city', 'city', 'dry', 'city', 'city', 'city', 'desert', 'desert', 'dry', 'dry', 'forest', 'city', 'city', 'tropic'];
const SEAS = { 4: [[-1, 0]], 7: [[1, .5]], 9: [[-1, 0], [1, 0]], 14: [[-1, -.3]], 16: [[.4, 1]], 17: [[.3, 1]], 23: [[1, .3]] };
let WATER_EDGE = null, WETS = new Map();

function isWater(ci, a, b) {
  if (SHORE.has(a + ',' + b)) return false;
  if (PHL) return inRiver((a + .5) * CELL, (b + .5) * CELL);
  if (WATER_EDGE !== X) { WATER_EDGE = X; WETS = new Map(); }
  const key = a + ',' + b;
  let wet = WETS.get(key);
  if (wet === undefined) {
    const x = (a + .5) * CELL, y = (b + .5) * CELL;
    wet = (SEAS[ci] || []).some(([ux, uy]) => { // beyond the outer part of the circuit on that side
      let edge = -1e9; for (let j = 0; j < N; j += 4) edge = Math.max(edge, X[j] * ux + Y[j] * uy);
      return x * ux + y * uy > edge + 60;
    });
    if (ci === 0) for (let j = 0, q = N - 4; j < N; q = j, j += 4) // Albert Park: the lake is inside the lap
      if ((Y[j] > y) !== (Y[q] > y) && x < (X[q] - X[j]) * (y - Y[j]) / (Y[q] - Y[j]) + X[j]) wet = !wet;
    WETS.set(key, wet);
  }
  return wet;
}

function drawWorld(w, h, z) {
  if (!R) return;
  const hx = w / z / 2 + CELL, hy = h / z / 2 + CELL, time = performance.now() / 1000, ci = WORLD_CI;
  const box = (x, y, bw, bh, c) => { g.fillStyle = c; g.fillRect(x, y, bw, bh); };
  const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); };
  const pick = (list, n) => list[n % list.length];
  const [ground, night, mix] = BIOME[PLACES[ci] || 'park'];
  if (REAL_MAP) { drawRealMap(hx, hy); return; }
  box(R.cx - hx, R.cy - hy, hx * 2, hy * 2, IS_NIGHT ? night : ground);
  groundTexture(hx, hy);
  if (CITY) drawCity(hx, hy);
  if (IS_STREET) drawStreets(hx, hy); // before the water, so no road crosses the sea
  for (let a = Math.floor((R.cx - hx) / CELL); a * CELL < R.cx + hx; a++)
    for (let b = Math.floor((R.cy - hy) / CELL); b * CELL < R.cy + hy; b++) {
      const n = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663)) >>> 3, x = a * CELL, y = b * CELL;
      if (isWater(ci, a, b)) {
        (box(x, y, CELL + 1, CELL + 1, IS_NIGHT ? '#10263f' : '#2f7fae'), waterFill(() => g.fillRect(x, y, CELL + 1, CELL + 1)));
        const shore = new Path2D(); // only the sides that touch land
        if (!isWater(ci, a - 1, b)) { shore.moveTo(x, y); shore.lineTo(x, y + CELL); }
        if (!isWater(ci, a + 1, b)) { shore.moveTo(x + CELL, y); shore.lineTo(x + CELL, y + CELL); }
        if (!isWater(ci, a, b - 1)) { shore.moveTo(x, y); shore.lineTo(x + CELL, y); }
        if (!isWater(ci, a, b + 1)) { shore.moveTo(x, y + CELL); shore.lineTo(x + CELL, y + CELL); }
        const cell = new Path2D(); cell.rect(x, y, CELL, CELL);
        g.save(); g.clip(cell); bankEdge(shore, IS_NIGHT); g.restore();
        box(x + 10 + Math.sin(time + n % 9) * 6, y + 15 + n % 40, 18, 2, '#fff5');
        if (n % 11 === 0 && ci !== 7) { g.fillStyle = '#f4f4f4'; g.beginPath(); g.ellipse(x + 35, y + 35, 25, 9, .4, 0, 6.2832); g.fill(); box(x + 28, y + 31, 14, 8, '#b9c4cf'); }
        continue;
      }
      if (CITY || NEAR.has(a + ',' + b)) continue;
      const kind = mix[n % 10], px = x + 20 + (n >> 4) % 30, py = y + 20 + (n >> 9) % 30;
      if (kind === 't') for (let i = 0; i < 3; i++) { const qx = x + 14 + (n >> i * 3) % 42, qy = y + 14 + (n >> i * 4) % 42; dot(qx + 3, qy + 4, 13, '#0004'); dot(qx, qy, 13, pick(['#2f7a3a', '#3c8c44', '#25612f'], n >> i)); }
      else if (kind === 'n') for (let i = 0; i < 4; i++) { const qx = x + 15 + i % 2 * 34 + (n >> i) % 8, qy = y + 15 + (i >> 1) * 34 + (n >> i + 3) % 8; dot(qx + 3, qy + 4, 12, '#0004'); dot(qx, qy, 12, '#1f5130'); dot(qx, qy, 7, '#2c6b3d'); dot(qx, qy, 3, '#3f8750'); }
      else if (kind === 'm') { box(px - 1, py, 4, 14, '#7a5a35'); g.strokeStyle = '#2f8a46'; g.lineWidth = 4; g.beginPath(); for (let i = 0; i < 6; i++) { g.moveTo(px, py); g.lineTo(px + Math.cos(i * 1.05) * 17, py + Math.sin(i * 1.05) * 17); } g.stroke(); }
      else if (kind === 'k') for (let i = 0; i < 3; i++) dot(px + i * 11 - 10, py + (n >> i) % 12, 5 + (n >> i * 2) % 7, pick(['#8d8272', '#a2957f', '#75695b'], n + i));
      else if (kind === 'f') { box(x + 2, y + 2, CELL - 4, CELL - 4, pick(IS_NIGHT ? ['#2c3a22', '#3a3520'] : ['#c9b95f', '#8fb84e', '#a98a55', '#6f9a3f'], n >> 3)); for (let t = 9; t < CELL - 4; t += 10) box(x + 4, y + t, CELL - 8, 2, '#0002'); }
      else if (kind === 'h') { const hw = 34 + (n >> 5) % 28, hh = 22 + (n >> 9) % 14; box(x + 8, y + 10, hw, hh, '#0005'); box(x + 4, y + 4, hw, hh / 2, '#b8503c'); box(x + 4, y + 4 + hh / 2, hw, hh / 2, '#8f3b2c'); if (n & 32) box(x + 4, y + 4 + hh, 20, 64 - hh, '#a94a37'); }
      else if (kind === 'c') { box(x + 4, y + 8, 62, 54, '#565a62'); for (let i = 0; i < 8; i++) box(x + 9 + i % 4 * 14, y + 14 + (i >> 2) * 26, 9, 17, pick(['#e63946', '#f1faee', '#457b9d', '#ffd166', '#222'], (n >> 2) + i * 3)); }
      else if (kind === 's') {
        for (let i = 0; i < 3; i++) dot(x + 16 + i * 19, y + 20 + i % 2 * 24, 10, pick(['#ff8000', '#e10600', '#00a3e0', '#fff'], n + i));
        for (let i = 0; i < 5; i++) { const qx = x + 35 + Math.sin(time * .5 + i + n % 7) * 26, qy = y + 35 + Math.cos(time * .4 + i * 2) * 14; if (isRaining()) umbrella(qx, qy, n + i); else dot(qx, qy, 2.5, pick(SHIRTS, n + i)); }
      }
    }
}

/* Nothing may overlap: claim ground in order of importance and drop whatever collides */
function declutter() {
  const taken = [];
  // oriented rectangle: centre, angle, width, height
  const R4 = (x, y, a, w, h) => { const c = Math.cos(a) * w / 2, s = Math.sin(a) * w / 2, C = -Math.sin(a) * h / 2, S = Math.cos(a) * h / 2;
    return [[x - c - C, y - s - S], [x + c - C, y + s - S], [x + c + C, y + s + S], [x - c + C, y - s + S]]; };
  const local = (p, cx, cy, w, h) => { const c = Math.cos(p.a), s = Math.sin(p.a); return R4(p.x + cx * c - cy * s, p.y + cx * s + cy * c, p.a, w, h); };
  const hit = (A, B) => [A, B].every(P => [0, 1].every(k => {
    const nx = P[k + 1][1] - P[k][1], ny = P[k][0] - P[k + 1][0];
    const pa = A.map(q => q[0] * nx + q[1] * ny), pb = B.map(q => q[0] * nx + q[1] * ny);
    return Math.max(...pa) > Math.min(...pb) && Math.max(...pb) > Math.min(...pa);
  }));
  const keep = (list, shape) => list.filter(o => { const r = shape(o); if (taken.some(t => hit(r, t))) return false; taken.push(r); return true; });
  // pit lane and garages first
  for (let j = 0; j < PPx.length; j += 6) taken.push(R4(PPx[j], PPy[j], 0, 50, 50));
  for (let t = 0; t < TM.length; t++) { const [x, y, a] = pitLaneAt(teamBoxFrac(t), 92); taken.push(R4(x, y, a, 62, 76)); }
  const ground = /lake|forest|dunes|desert|park|hill/;
  const lmShape = l => { const k = l.k || 1, pad = l.type === 'castle' ? 18 * k : 0, w = Math.max(l.w || 0, (l.r || 0) * 2, 40) * k, h = Math.max(l.h || 0, (l.r || 0) * 2, 30) * k; return R4(l.x, l.y + 9, 0, w + pad, h + pad + 18); };
  PADDOCK = keep(PADDOCK, p => p.kind === 'walk' ? local(p, 0, 0, 118, 26) : local(p, 2, 3, 106, 54));
  const marks = keep(LANDMARKS.filter(l => !ground.test(l.type)), lmShape);
  CROWD = keep(CROWD, Z => { const f = Z.fr, c = Math.cos(f.phi), s = Math.sin(f.phi), u = f.u0 + f.w / 2, v = f.v0 + f.h / 2; return R4(u * c - v * s, u * s + v * c, f.phi, f.w - 12, f.h - 12); });
  MARSHALS = keep(MARSHALS, m => R4(m.x, m.y, 0, 34, 34));
  SHOPS = keep(SHOPS, p => local(p, 0, -9, 118, 68));
  BUILDINGS = keep(BUILDINGS, b => R4(b.x, b.y, b.a, b.w + 4, b.h + 4));
  LANDMARKS = keep(LANDMARKS.filter(l => ground.test(l.type)), lmShape).concat(marks);
  TREES = keep(TREES, t => R4(t.x, t.y, 0, t.r * 1.4, t.r * 1.4));
  // map blocks under anything kept stay empty
  for (const r of taken) {
    const xs = r.map(q => q[0]), ys = r.map(q => q[1]);
    for (let a = Math.floor(Math.min(...xs) / CELL); a <= Math.floor(Math.max(...xs) / CELL); a++)
      for (let b = Math.floor(Math.min(...ys) / CELL); b <= Math.floor(Math.max(...ys) / CELL); b++)
        if (hit(r, R4((a + .5) * CELL, (b + .5) * CELL, 0, CELL - 6, CELL - 6))) NEAR.add(a + ',' + b);
  }
}

/* City streets on the street circuits: 2x2 cell blocks with long, L-shaped, courtyard, terraced and domed buildings */
function drawCity(hx, hy) {
  const S = CELL * 2, cols = IS_NIGHT ? ['#3b4054', '#4a3f52', '#2f4550', '#514a3c', '#444b5c'] : ['#d9b38c', '#c9735a', '#e6ddc8', '#9fb0bf', '#b8a06a', '#d8d2c4'];
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); };
  // one building: shadow, wall colour, roof detail that follows the long side
  const house = (x, y, w, h, n) => {
    box(x + 6, y + 8, w, h, '#0006'); box(x, y, w, h, cols[n % cols.length]); box(x, y, w, h, fillOf(ROOF));
    g.strokeStyle = '#ffffff66'; g.lineWidth = 1.5; g.strokeRect(x + .75, y + .75, w - 1.5, h - 1.5); // parapet
    if (w > 18 && h > 18) { box(x + w - 13, y + 7, 9, 9, '#0005'); box(x + w - 15, y + 4, 9, 9, '#c9ccd2'); box(x + w - 13, y + 6, 5, 5, '#6b7079'); }
    const long = w >= h;
    if (n % 3 === 0) box(x, y, long ? w : w / 2, long ? h / 2 : h, '#0003'); // pitched roof
    else { box(x + 3, y + 3, w - 6, h - 6, '#0002'); for (let t = 8; t < (long ? w : h) - 12; t += 22) box(long ? x + t : x + w / 2 - 4, long ? y + h / 2 - 4 : y + t, 9, 8, '#0006'); }
    if (IS_NIGHT) for (let t = 5; t < w - 5; t += 9) if ((n >> (t % 13)) & 1) box(x + t, y + h - 4, 4, 3, '#ffe27a');
  };
  for (let A = Math.floor((R.cx - hx) / S); A * S < R.cx + hx; A++)
    for (let B = Math.floor((R.cy - hy) / S); B * S < R.cy + hy; B++) {
      if (IS_STREET && (onRoadLine(A) || onRoadLine(B))) continue;
      const x = A * S, y = B * S, n = (Math.imul(A, 73856093) ^ Math.imul(B, 19349663)) >>> 3;
      const free = [0, 1, 2, 3].map(i => !NEAR.has((A * 2 + i % 2) + ',' + (B * 2 + (i >> 1))));
      if (!free.every(Boolean)) { // beside the track: narrow buildings in whatever cells are left
        free.forEach((ok, i) => {
          if (!ok) return;
          const cx = x + i % 2 * CELL, cy = y + (i >> 1) * CELL, m = n >> i;
          if (m & 1) { house(cx + 7, cy + 7, 56, 25, m >> 1); house(cx + 7, cy + 40, 40 + m % 16, 23, m >> 3); }
          else { house(cx + 7, cy + 7, 25, 56, m >> 1); house(cx + 40, cy + 7, 23, 34 + m % 22, m >> 4); }
        });
        continue;
      }
      box(x + 3, y + 3, S - 6, S - 6, IS_NIGHT ? '#2a2d36' : '#8f8d86'); // pavement; the gaps between blocks are streets
      const v = n % 7, x0 = x + 11, y0 = y + 11;
      if (v === 0) for (let i = 0; i < 3; i++) house(x0, y0 + i * 42, 118, 32, n >> i);
      else if (v === 1) for (let i = 0; i < 3; i++) house(x0 + i * 42, y0, 32, 118, n >> i);
      else if (v === 2) { house(x0, y0, 40, 118, n); house(x0 + 40, y0 + 80, 78, 38, n); house(x0 + 56, y0, 62, 54, n >> 3); }
      else if (v === 3) { house(x0, y0, 118, 28, n); house(x0, y0 + 90, 118, 28, n); house(x0, y0 + 28, 28, 62, n); house(x0 + 90, y0 + 28, 28, 62, n); box(x0 + 40, y0 + 40, 38, 38, '#4f8a52'); }
      else if (v === 4) { house(x0, y0, 118, 46, n >> 2); for (let i = 0; i < 4; i++) house(x0 + i * 30, y0 + 58 + (n >> i & 1) * 8, 26, 50, n >> i); }
      else if (v === 5) { house(x0, y0, 76, 118, n); dot(x0 + 101, y0 + 33, 22, '#0005'); dot(x0 + 98, y0 + 29, 22, cols[(n >> 2) % cols.length]); dot(x0 + 98, y0 + 29, 11, '#3a7f8f'); house(x0 + 82, y0 + 66, 36, 52, n >> 5); }
      else { box(x0, y0, 118, 118, IS_NIGHT ? '#1d3a28' : '#4f8a52'); box(x0 + 52, y0, 14, 118, '#c9bfa6'); dot(x0 + 59, y0 + 59, 17, '#c9bfa6'); dot(x0 + 59, y0 + 59, 10, '#4aa3d8'); for (let i = 0; i < 8; i++) dot(x0 + 16 + (i % 2) * 86, y0 + 14 + (i >> 1) * 30, 11, '#2f6b3a'); }
    }
}

/* Three more local landmarks for every circuit. Letter = shape: c castle, t tower, w wheel, r coaster, v village, p plaza, h hangar */
const EXTRAS = ('cGovernment House,wLuna Park,pSt Kilda Beach|tPearl Tower,cYu Garden,vWater Town|cNagoya Castle,tPagoda,vOnsen Village|tSakhir Tower,cArad Fort,vSouk|cAl Balad,tKing Fahd Fountain,vCorniche|tFreedom Tower,vArt Deco Drive,hStadium|cRocca Sforzesca,tClock Tower,vImola Old Town|cPrince’s Palace,tSainte-Dévote Chapel,pCasino Square|wTibidabo Wheel,cMontjuïc Castle,pPlaça Mayor|wLa Ronde,tOlympic Tower,hBiosphere|tBull Statue,cSpielberg Castle,vAlpine Village|cStowe House,hWing Hangar,vSilverstone Village|cStavelot Abbey,cFranchimont Castle,vArdennes Village|cBuda Castle,pHeroes Square,tLiberty Statue|tLighthouse,vBeach Town,wBeach Wheel|cVilla Reale,tDuomo Spire,pPiazza|cMaiden Castle,pFountain Square,vBazaar|wSingapore Flyer,tMerlion,hEsplanade|tObservation Tower,hAmphitheater,vBBQ Street|cChapultepec Castle,tAngel Column,vMarket|tChrist Statue,hMaracanã,vFavela|wHigh Roller,tStrat Tower,cExcalibur|tAspire Tower,cAl Zubara Fort,vSouq|rFerrari World,cQasr Al Hosn,hLouvre Dome|cMoorish Castle,tLighthouse,vFishing Village|cRumeli Fortress,tGalata Tower,vGrand Bazaar|cHeidelberg Castle,hMotor Museum,vOld Town||cRoyal Palace,pPlaza Mayor,tCuatro Torres|tTwin Towers,cA Famosa,vKampung').split('|');

function addExtras(ci) {
  const T = { c: ['castle', 70, 56, '#b59b74'], t: ['tower', 40, 40, '#d0d4da'], w: ['wheel', 0, 0, '#eee'], r: ['coaster', 80, 44, '#c1121f'], v: ['village', 80, 40, '#c9a06a'], p: ['plaza', 70, 50, '#d8ceb4'], h: ['hangar', 80, 46, '#9aa4b0'] };
  (EXTRAS[ci] || '').split(',').filter(Boolean).forEach((s, n) => {
    const [type, w, h, col] = T[s[0]], k = 2.2, r = type === 'wheel' ? 28 : 0, sz = Math.max(w, h, r * 2) * k / 2;
    for (let t = 0; t < 60; t++) {
      const i = Math.floor(((n + .3) / 3 + t * .011) % 1 * N), side = t % 2 ? 1 : -1, o = W / 2 + WALL_OUT + sz + 8 + (t > 30 ? 70 : 0);
      const x = X[i] - ty[i] * o * side, y = Y[i] + tx[i] * o * side;
      if (X.every((v, j) => Math.hypot(x - v, y - Y[j]) > o - 8) && PPx.every((v, j) => Math.hypot(x - v, y - PPy[j]) > sz + 140) &&
          LANDMARKS.every(l => Math.hypot(x - l.x, y - l.y) > sz + Math.max(l.w || 0, l.h || 0, (l.r || 0) * 2) * (l.k || 1) / 2 + 10)) {
        LANDMARKS.unshift({ type, w, h, r, col, k, x, y, name: s.slice(1).toUpperCase() }); break;
      }
    }
  });
}

/* Player settings: brake strength and Safety Car autopilot */
let BRAKE_SCALE = 1, SC_AUTOPILOT = false;
(() => {
  const read = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  BRAKE_SCALE = Math.max(50, Math.min(300, +read('pitwall-brake') || 100)) / 100;
  SC_AUTOPILOT = read('pitwall-sc-auto') === 'true';
  const sl = document.getElementById('brakeForce'), out = document.getElementById('brakeForceValue'), cb = document.getElementById('scAuto');
  sl.value = Math.round(BRAKE_SCALE * 100); out.textContent = sl.value + '%'; cb.checked = SC_AUTOPILOT;
  sl.oninput = () => { BRAKE_SCALE = sl.value / 100; out.textContent = sl.value + '%'; save('pitwall-brake', sl.value); };
  cb.onchange = () => { SC_AUTOPILOT = cb.checked; save('pitwall-sc-auto', String(cb.checked)); };
})();

// Returns steering (-1..1) and pedals while the autopilot has the car, otherwise null
function scPilot(m) {
  const sc = R.sc || R.scPhase === 'yellow' || R.scPhase === 'pit' || R.scPhase === 'track';
  if (!SC_AUTOPILOT || !sc || R.flag === 4 || R.pitReq || m.inPit || m.garage || m.fin || m.dnf) { m.pilotDmg = null; return null; }
  // no new damage from being bumped while the autopilot has the car
  if (m.pilotDmg != null) m.dmg = Math.min(m.dmg || 0, m.pilotDmg);
  m.pilotDmg = m.dmg || 0;
  const i = ((m.pi % N) + N) % N, at_ = d => (i + Math.round(d / step)) % N;
  const j = at_(45 + m.v * .22);
  let err = Math.atan2(Y[j] - m.y, X[j] - m.x) - m.a;
  err = Math.atan2(Math.sin(err), Math.cos(err));
  // same pace as the Safety Car limiter, held a little under it, and slower for bends
  const a = ahead(m), gp = a ? a.D - m.D : 999, G = GAME_SPEED_FACTOR;
  let v = gp < 400 ? Math.max(0, Math.min(250 * G, a.v + (gp - 75) * 1.1)) : (R.scPhase === 'pit' || (a && gp < L * .8) ? 230 : 160) * G;
  const k = at_(30), n = at_(190);
  const bend = Math.abs(Math.atan2(tx[k] * ty[n] - ty[k] * tx[n], tx[k] * tx[n] + ty[k] * ty[n]));
  v = Math.min(v, Math.max(70 * G, 230 * G / (1 + bend * 1.6)));
  if (TRANSMISSION_MODE !== 'auto') m.gear = gearForSpeed(m.v);
  return { st: Math.max(-1, Math.min(1, err * 3)), up: m.v < v - 4, down: m.v > v + 18, target: v };
}

// Autopilot movement: glide along the track at the pilot's speed, easing to the middle and round slower cars
function scMove(m, p, dt) {
  const i = ((m.pi % N) + N) % N, dx = p.x - X[i], dy = p.y - Y[i];
  const s = i * step + dx * tx[i] + dy * ty[i];
  let off = -dx * ty[i] + dy * tx[i], line = 0, v = p.v;
  let target = p.target;
  for (const c of R.cars) {
    if (c === m || c.inPit || c.out || (c.dnf && c.hidden)) continue;
    const ex = c.x - p.x, ey = c.y - p.y, fwd = ex * tx[i] + ey * ty[i], side = -ex * ty[i] + ey * tx[i];
    if (fwd < 0 || fwd > 110 || Math.abs(side) > 24) continue;
    target = Math.min(target, Math.max(40, (c.v || 0) + (fwd - 45)));
    line = (off + side > 0 ? -1 : 1) * W * .28;
  }
  v += Math.max(-450 * dt, Math.min(130 * dt, target - v));
  off += (line - off) * Math.min(1, dt * 1.6);
  const [x, y, a] = at(s + v * dt, off);
  m.x = x; m.y = y; m.a = a; m.v = v; m.vx = Math.cos(a) * v; m.vy = Math.sin(a) * v; m.spinT = 0;
}

/* Baku: one single, very large castle in place of the smaller copies */
function oneCastle(ci) {
  if (ci !== 16) return;
  LANDMARKS = LANDMARKS.filter(l => !/castle|fort|palace/.test(l.type));
  const k = 5, w = 80, h = 64, sz = w * k / 2;
  // measure from the outline, corner towers included, and take the spot nearest the road that stays clear of it
  const hw = sz + 9 * k, hh = h * k / 2 + 9 * k;
  const gapTo = (x, y, xs, ys) => { let m = 1e9; for (let j = 0; j < xs.length; j++) m = Math.min(m, Math.hypot(Math.max(0, Math.abs(xs[j] - x) - hw), Math.max(0, Math.abs(ys[j] - y) - hh))); return m; };
  let best = null;
  for (let i = 0; i < N; i += 6) for (const side of [1, -1]) for (let o = hh; o < hw + 200; o += 20) {
    const x = X[i] - ty[i] * o * side, y = Y[i] + tx[i] * o * side, road = gapTo(x, y, X, Y);
    if (road < W / 2 + WALL_OUT + 6 || gapTo(x, y, PPx, PPy) < 140) continue;
    const score = road + Math.abs(i / N - .52) * 120; // prefer the old town part of the lap
    if (!best || score < best.score) best = { x, y, score };
  }
  // first in the list, so anything that would overlap it gets removed
  if (best) LANDMARKS.unshift({ type: 'castle', w, h, k, x: best.x, y: best.y, col: '#b59b74', name: 'OLD CITY CASTLE' });
}

// Anyone outdoors holds an umbrella when it rains
const isRaining = () => R && R.wxIdx > 0;
function umbrella(x, y, i) {
  g.fillStyle = SHIRTS[Math.abs(i) % SHIRTS.length];
  g.beginPath(); g.arc(x, y, 5.5, 0, 6.2832); g.fill();
  g.strokeStyle = '#0008'; g.lineWidth = .8; g.stroke();
  g.beginPath(); for (let a = 0; a < 6.2; a += 1.0472) { g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 5.5, y + Math.sin(a) * 5.5); } g.stroke();
}

/* Philadelphia GP (slot 27): river and landmarks placed from the same map the circuit was traced from.
 */
const PHL_RIVER = [[20,-60],[80,80],[175,170],[255,250],[310,335],[365,430],[405,520],[398,620],[382,720],[370,900]];
let PHL = null; // map pixels -> game coordinates
function phillyMap() {
  const P = geo(G[27]), box = (xs, ys) => [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const a = box(P.map(p => p[0]), P.map(p => p[1])), b = box(Array.from(X), Array.from(Y));
  const s = ((b[1] - b[0]) / (a[1] - a[0]) + (b[3] - b[2]) / (a[3] - a[2])) / 2;
  const at_ = (px, py) => { const q = geo([G[27][0], G[27][1], -75.18 + px * 1e-5 / .7664, 39.97 - py * 1e-5])[1];
    return [(b[0] + b[1]) / 2 + (q[0] - (a[0] + a[1]) / 2) * s, (b[2] + b[3]) / 2 + (q[1] - (a[2] + a[3]) / 2) * s]; };
  const unit = Math.hypot(at_(100, 0)[0] - at_(0, 0)[0], 0) / 100;
  return { at: at_, unit, river: PHL_RIVER.map(p => at_(p[0], p[1])) };
}
function inRiver(x, y) {
  const r = PHL.river;
  for (let i = 1; i < r.length; i++) {
    const [ax, ay] = r[i - 1], dx = r[i][0] - ax, dy = r[i][1] - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    if (Math.hypot(x - ax - dx * t, y - ay - dy * t) < 42 * PHL.unit) return true;
  }
  return false;
}
function phillyLandmarks(ci) {
  if (ci !== 27) { PHL = null; return; }
  PHL = phillyMap();
  LANDMARKS = [];
  for (const [px, py, type, w, h, col, name] of [
    [375, 205, 'palace', 90, 60, '#d9bf8c', 'PHILADELPHIA MUSEUM OF ART'], [478, 303, 'oval', 60, 70, '#6fae5c', 'EAKINS OVAL'],
    [767, 563, 'oval', 60, 60, '#6fae5c', 'LOGAN CIRCLE'], [350, 665, 'village', 70, 34, '#e6dcc3', 'FAIRMOUNT WATER WORKS']]) {
    const [x, y] = PHL.at(px, py);
    let room = 1e9; for (let j = 0; j < N; j++) room = Math.min(room, Math.hypot(X[j] - x, Y[j] - y));
    // as big as fits without touching the road or its walls
    const k = Math.min(4, (room - W / 2 - WALL_OUT - 6) * 2 / (Math.hypot(w, h) + 18));
    if (k > .5) LANDMARKS.push({ type, w, h, col, name, x, y, k });
  }
}
/* Ordinary city streets around the street circuits: every third block row and column is a road */
const ROAD_W = 80, onRoadLine = k => ((k % 3) + 3) % 3 === 0;
function onStreet(x, y, r) {
  return [x, y].some(v => [-1, 0, 1].some(d => { const k = Math.floor(v / (CELL * 2)) + d; return onRoadLine(k) && Math.abs(v - (k * 2 + 1) * CELL) < ROAD_W / 2 + r; }));
}
// keep buildings, stalls and trees off the streets
function clearStreets() {
  if (!IS_STREET) return;
  BUILDINGS = BUILDINGS.filter(b => !onStreet(b.x, b.y, Math.max(b.w, b.h) / 2));
  SHOPS = SHOPS.filter(s => !onStreet(s.x, s.y, 45));
  TREES = TREES.filter(t => !onStreet(t.x, t.y, t.r));
}
function drawStreets(hx, hy) {
  const S = CELL * 2, t = performance.now() / 1000;
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  for (const vert of [true, false]) {
    const c = vert ? R.cx : R.cy, half = vert ? hx : hy, along = vert ? R.cy : R.cx, len = vert ? hy : hx;
    for (let k = Math.floor((c - half) / S); k * S < c + half; k++) {
      if (!onRoadLine(k)) continue;
      const mid = k * S + CELL;
      const strip = (off, w, from, l, col) => vert ? box(mid + off, from, w, l, col) : box(from, mid + off, l, w, col);
      strip(-ROAD_W / 2 - 9, ROAD_W + 18, along - len, len * 2, IS_NIGHT ? '#4a4d57' : '#c9c7bf'); // pavements
      strip(-ROAD_W / 2, ROAD_W, along - len, len * 2, IS_NIGHT ? '#22242b' : '#4b4d55');
      for (let p = Math.floor((along - len) / 30) * 30; p < along + len; p += 30) strip(-1.5, 3, p, 15, '#e8d44d');
      for (let p = Math.floor((along - len) / S) * S; p < along + len; p += S) // parked cars along the kerb
        {
          const off = mid + ((p / S + k) % 2 ? -ROAD_W / 2 + 12 : ROAD_W / 2 - 12);
          for (let c = 0; c < 2; c++) parkedCar(vert ? off : p + 33 + c * 34, vert ? p + 33 + c * 34 : off, vert ? Math.PI / 2 : 0, Math.abs(p / S + k) + c * 3);
        }
    }
  }
}

/* Safety Car choices: pit, drive through it, or skip it (with 20 seconds to get ready for the green flag) */
const SKIP_WARNING = 20;
const scOut = () => R && ['yellow', 'pit', 'track'].includes(R.scPhase);
const scLeader = () => R.o.find(c => !c.dnf && !c.fin && !c.inPit) || R.me;

// Skip: jump to the restart. The field is bunched behind the Safety Car, about 20 s from the line,
// and the normal ending takes over: the car peels into the pits and the leader takes the green at the line.
function skipSC() {
  if (!scOut() || R.scIn || R.scGone) return;
  const ld = scLeader(), v = 185 * GAME_SPEED_FACTOR;
  const back = Math.max(v * SKIP_WARNING, PN * step + 600);
  const D0 = ld.D, front = Math.floor(D0 / L) * L + L - back; // same lap for the leader
  const field = [ld, ...R.o.filter(c => c !== ld && !c.dnf && !c.fin && !c.inPit && !c.pit)];
  for (const c of R.o) if (!field.includes(c) && !c.dnf && !c.fin) { // in the pits: credit the same distance in whole laps
    const down = Math.max(0, Math.floor((D0 - c.D) / L));
    c.D += Math.floor((front - c.D) / L - down) * L;
    if (c.me) c.lapN = Math.max(0, Math.floor(c.D / L));
  }
  field.forEach((c, k) => {
    const lapsDown = Math.max(0, Math.floor((D0 - c.D) / L));
    c.D = front - k * 55 - lapsDown * L;
    c.off = 0;
    [c.x, c.y, c.a] = at(c.D, 0);
    c.pi = c.prev = c.idx = Math.floor(((c.D % L) + L) % L / step) % N;
    if (c.me) { c.lapN = Math.max(0, Math.floor(c.D / L)); c.prev = c.pi; c.crossedStart = c.lapN > 0; }
    c.v = v; c.vx = Math.cos(c.a) * v; c.vy = Math.sin(c.a) * v; c.spinT = 0;
    if (c.me) { c.lapBad = true; c.tlOut = false; R.cx = c.x; R.cy = c.y; }
  });
  R.scPhase = 'track'; R.sc = 1; R.flag = 2; R.scIn = true; R.scGone = R.scPitOut = R.scCatch = false;
  R.scD = front + 200; R.scV = v; [R.scX, R.scY, R.scA] = at(R.scD, 0);
  for (const d of DEBRIS) if (d.onTrack) { d.onTrack = false; d.life = Math.min(d.life, 4); }
  tlNote('SAFETY CAR IN THIS LAP – field bunched up, get ready');
}
(() => {
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;left:50%;top:170px;transform:translateX(-50%);display:none;z-index:4;gap:8px;align-items:center;white-space:nowrap;background:#000c;border:2px solid #ffd200;border-radius:10px;padding:8px 10px;font:bold 13px system-ui;color:#ffd200';
  el.innerHTML = '<span></span><button type="button"></button><button type="button">Drive SC</button><button type="button">Skip SC</button>';
  document.body.appendChild(el);
  const [label, pit, drive, skip] = el.children;
  for (const b of [pit, drive, skip]) b.style.cssText = 'font:bold 13px system-ui;padding:8px 10px;border:2px solid #ffd200;border-radius:6px;cursor:pointer';
  const press = (b, fn) => { b.onclick = () => { if (scOut()) fn(); b.blur(); refresh(); }; };
  press(pit, () => { if (!R.me.inPit) R.pitReq = !R.pitReq; });
  press(drive, () => { R.pitReq = false; });
  press(skip, skipSC);
  const paint = (b, on) => { b.style.background = on ? '#ffd200' : 'transparent'; b.style.color = on ? '#111' : '#ffd200'; };
  function refresh() {
    const show = scOut() && !R.shown && ov.style.display === 'none' && !R.me.dnf;
    el.style.display = show ? 'flex' : 'none';
    if (!show) return;
    const ending = R.scIn || R.scGone, ld = scLeader();
    const line = R.scGone ? R.restartD : Math.floor(ld.D / L) * L + L;
    label.textContent = ending ? `GET READY – GREEN IN ~${Math.max(0, Math.ceil((line - ld.D) / Math.max(150, ld.v)))}s` : 'SAFETY CAR';
    pit.textContent = R.me.inPit ? 'In the pits' : R.pitReq ? 'Pitting ✓' : 'Pit';
    paint(pit, R.pitReq || R.me.inPit); paint(skip, ending); paint(drive, !ending && !R.pitReq && !R.me.inPit);
  }
  setInterval(refresh, 200);
})();

/* Solo sessions from the menu: 'tt' = time trial (no clock, best lap saved), 'solo' = race with no rivals */
const ttKey = ci => 'pitwall-tt-' + ci;
const ttBest = ci => { try { return +localStorage.getItem(ttKey(ci)) || 0; } catch (e) { return 0; } };
function applySolo() {
  R.solo = weekend.solo || null;
  if (!R.solo) return;
  R.cars = [R.me]; R.o = [R.me]; R.inc = 1e9;
  if (R.solo === 'tt') R.sessT = 0;
}
(() => {
  const exit = document.createElement('button');
  exit.type = 'button'; exit.textContent = '✕ End session';
  exit.style.cssText = 'position:fixed;right:8px;top:155px;display:none;z-index:4;font:bold 12px system-ui;padding:7px 10px;border:0;border-radius:6px;background:#e10600;color:#fff;cursor:pointer';
  exit.onclick = () => { exit.blur(); ov.style.display = 'flex'; menu(); };
  document.body.appendChild(exit);
  setInterval(() => {
    const on = R && R.solo && ov.style.display === 'none';
    exit.style.display = on ? 'block' : 'none';
    if (on && R.solo === 'tt' && R.me.best && (!ttBest(R.ci) || R.me.best < ttBest(R.ci))) {
      try { localStorage.setItem(ttKey(R.ci), R.me.best); } catch (e) {}
    }
  }, 200);
})();

/* Nothing stands in water: drop whatever has any part of itself over sea, lake or river */
let SHORE = new Set(); // the circuit's own ground, the only cells kept dry inside water
function crowdPoints(Z) {
  const f = Z.fr, c = Math.cos(f.phi), s = Math.sin(f.phi), out = [];
  for (const a of [0, .25, .5, .75, 1]) for (const b of [0, .5, 1]) { const u = f.u0 + f.w * a, v = f.v0 + f.h * b; out.push([u * c - v * s, u * s + v * c]); }
  return out;
}
function around(o, r) { return [[0, 0], [-r, -r], [r, -r], [-r, r], [r, r], [-r, 0], [r, 0], [0, -r], [0, r]].map(([x, y]) => [o.x + x, o.y + y]); }
function dryOnly(wet) { // wet(x, y) says whether a point is water
  const dry = pts => !pts.some(p => wet(p[0], p[1]));
  CROWD = CROWD.filter(Z => dry(crowdPoints(Z)));
  SHOPS = SHOPS.filter(p => dry(around(p, 60)));
  PADDOCK = PADDOCK.filter(p => dry(around(p, 55)));
  MARSHALS = MARSHALS.filter(p => dry(around(p, 20)));
  BUILDINGS = BUILDINGS.filter(b => dry(around(b, Math.max(b.w, b.h) / 2)));
  TREES = TREES.filter(t => dry(around(t, t.r)));
  LANDMARKS = LANDMARKS.filter(l => dry(around(l, Math.max(l.w || 0, l.h || 0, (l.r || 0) * 2, 30) * (l.k || 1) / 2)));
}
const drawnWater = ci => (x, y) => isWater(ci, Math.floor(x / CELL), Math.floor(y / CELL));
function clearWater(ci) {
  if (!SEAS[ci] && ci !== 0 && ci !== 27) return;
  LANDMARKS = LANDMARKS.filter(l => l.type !== 'lake'); // painted pools on top of real water looked like islands
  dryOnly(drawnWater(ci));
}
