/* Real surroundings from OpenStreetMap (water, coast, buildings, parks, roads), aligned to each circuit's
   GPS outline. Downloaded once per circuit and kept in the browser. Offline: the drawn scenery is shown. */
let REAL_MAP = null;
const MAP_CACHE = {}, TILE = 700;
const OSM_SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];

// the Philadelphia outline was traced from a picture: convert its points back to real coordinates
function realOutline(ci) {
  if (ci !== 27) return G[ci];
  const out = [];
  for (let i = 0; i < G[27].length; i += 2) {
    const px = (G[27][i] + 75.18) * .7664 / 1e-5, py = (39.97 - G[27][i + 1]) / 1e-5;
    out.push(-75.1810 + (px - 375) * 2.63e-5, 39.9656 - (py - 200) * 2.09e-5);
  }
  return out;
}

function mapNote(text) {
  let el = document.getElementById('mapNote');
  if (!el) {
    el = document.createElement('div'); el.id = 'mapNote';
    el.style.cssText = 'position:fixed;right:6px;top:128px;max-width:230px;font:10px system-ui;color:#fff;background:#0009;padding:2px 6px;border-radius:4px;pointer-events:none;z-index:3';
    document.body.appendChild(el);
  }
  el.textContent = text; el.style.display = text ? 'block' : 'none';
}

// saved maps are too big for localStorage
function mapStore(mode, fn) {
  return new Promise(done => {
    try {
      const open = indexedDB.open('pitwall-maps', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('maps');
      open.onerror = () => done(null);
      open.onsuccess = () => { const q = fn(open.result.transaction('maps', mode).objectStore('maps')); q.onsuccess = () => done(q.result); q.onerror = () => done(null); };
    } catch (e) { done(null); }
  });
}

// keep only what is drawn: [kind, flat lon/lat list, inner-ring flag]
function compact(d) {
  const out = [];
  const flat = g_ => g_.flatMap(p => [+p.lon.toFixed(5), +p.lat.toFixed(5)]);
  const kindOf = t => t.building ? 'b' : t.natural === 'water' || t.waterway === 'riverbank' ? 'w' : t.natural === 'coastline' ? 'c'
    : t.waterway ? 'v' : t.highway ? (/motorway|trunk|primary/.test(t.highway) ? 'r3' : /secondary|tertiary/.test(t.highway) ? 'r2' : 'r1')
    : /sand|beach/.test(t.natural) ? 's' : (t.leisure || t.landuse || t.natural) ? 'p' : null;
  for (const e of d.elements) {
    const t = e.tags || {}, stand = t.building === 'grandstand' || t.leisure === 'bleachers';
    const sight = t.name && (/^(attraction|museum)$/.test(t.tourism) || t.historic || t.man_made === 'tower' || t.attraction);
    const at_ = e.type === 'node' ? [e.lon, e.lat] : null;
    if (sight) { // a named landmark: remember where it is, whatever its shape
      const g_ = e.geometry || (e.members || []).flatMap(m => m.geometry || []);
      const c = at_ || (g_.length ? [g_.reduce((v, p) => v + p.lon, 0) / g_.length, g_.reduce((v, p) => v + p.lat, 0) / g_.length] : null);
      if (c) out.push(['L', c, [t.attraction === 'big_wheel' ? 'wheel' : t.attraction === 'roller_coaster' ? 'coaster' : t.man_made === 'tower' || t.historic === 'tower' ? 'tower' : '', t['name:en'] || t.name]]);
    }
    if (at_) { if ((t.shop || t.amenity) && t.name) out.push(['S', at_, [t.name.slice(0, 18), t.amenity ? 0 : 1]]); continue; }
    const k = stand ? 'G' : kindOf(t);
    if (!k) continue;
    const extra = k === 'b' ? [Math.min(200, +parseFloat(t.height) || (+t['building:levels'] || 2) * 3.2), t['roof:colour'] || '', t['building:colour'] || '', sight ? 1 : 0] : 0;
    if (e.geometry) out.push([k, flat(e.geometry), extra]);
    else if (e.members) { // large lakes and rivers arrive in pieces: join them into closed rings
      for (const role of ['outer', 'inner']) {
        const parts = e.members.filter(m => m.geometry && (m.role || 'outer') === role).map(m => flat(m.geometry));
        while (parts.length) {
          let ring = parts.pop(), joined = true;
          while (joined) {
            joined = false;
            const x = ring[ring.length - 2], y = ring[ring.length - 1];
            for (let i = 0; i < parts.length; i++) {
              const p = parts[i], n = p.length;
              const fwd = p[0] === x && p[1] === y, back = p[n - 2] === x && p[n - 1] === y;
              if (!fwd && !back) continue;
              let q = p;
              if (back) { q = []; for (let j = n - 2; j >= 0; j -= 2) q.push(p[j], p[j + 1]); }
              ring = ring.concat(q.slice(2)); parts.splice(i, 1); joined = true; break;
            }
          }
          out.push([k, ring, role === 'inner' ? 1 : 0]);
        }
      }
    }
  }
  return out;
}

// The sea has no outline in OpenStreetMap, only a coastline with the water on its right. Flood it from there.
function seaCells(lines, area) {
  const [x0, x1, y0, y1] = area, nx = Math.ceil((x1 - x0) / CELL), ny = Math.ceil((y1 - y0) / CELL);
  const side = new Int8Array(nx * ny), best = new Float32Array(nx * ny).fill(1e9), coast = new Uint8Array(nx * ny);
  for (const pts of lines) for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], dx = pts[i][0] - ax, dy = pts[i][1] - ay, len = Math.hypot(dx, dy) || 1;
    for (let s = 0; s <= len; s += CELL / 2) {
      const cx = Math.floor((ax + dx * s / len - x0) / CELL), cy = Math.floor((ay + dy * s / len - y0) / CELL);
      for (let a = cx - 1; a <= cx + 1; a++) for (let b = cy - 1; b <= cy + 1; b++) {
        if (a < 0 || b < 0 || a >= nx || b >= ny) continue;
        const px = x0 + (a + .5) * CELL - ax, py = y0 + (b + .5) * CELL - ay;
        const t = Math.max(0, Math.min(1, (px * dx + py * dy) / (len * len))), dist = Math.hypot(px - dx * t, py - dy * t), k = b * nx + a;
        if (dist < CELL * .5) coast[k] = 1;
        if (dist < best[k]) { best[k] = dist; side[k] = dx * py - dy * px > 0 ? 1 : -1; } // screen y points down: right of travel is positive
      }
    }
  }
  const queue = [];
  for (let k = 0; k < side.length; k++) if (side[k]) queue.push(k);
  for (let h = 0; h < queue.length; h++) {
    const k = queue[h], a = k % nx;
    for (const n of [a > 0 ? k - 1 : -1, a < nx - 1 ? k + 1 : -1, k - nx, k + nx]) {
      if (n < 0 || n >= side.length || side[n]) continue;
      side[n] = side[k]; queue.push(n);
    }
  }
  const done = new Uint8Array(side.length);
  for (let k = 0; k < side.length; k++) {
    if (done[k] || side[k] > 0) continue;
    const land = [k]; done[k] = 1;
    for (let h = 0; h < land.length; h++) { const c = land[h], a = c % nx;
      for (const n of [a > 0 ? c - 1 : -1, a < nx - 1 ? c + 1 : -1, c - nx, c + nx]) if (n >= 0 && n < side.length && !done[n] && side[n] <= 0) { done[n] = 1; land.push(n); } }
    if (land.length < 12) for (const c of land) side[c] = 1;
  }
  const out = new Path2D();
  for (let k = 0; k < side.length; k++) if (side[k] > 0) out.rect(x0 + (k % nx) * CELL, y0 + Math.floor(k / nx) * CELL, CELL + 1, CELL + 1);
  return out;
}

function layMap(ci, items) {
  const src = realOutline(ci), P = geo(src);
  const box = (xs, ys) => [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const a = box(P.map(p => p[0]), P.map(p => p[1])), b = box(Array.from(X), Array.from(Y));
  const s = ((b[1] - b[0]) / (a[1] - a[0]) + (b[3] - b[2]) / (a[3] - a[2])) / 2;
  const toGame = (lon, lat) => { const q = geo([src[0], src[1], lon, lat])[1];
    return [(b[0] + b[1]) / 2 + (q[0] - (a[0] + a[1]) / 2) * s, (b[2] + b[3]) / 2 + (q[1] - (a[2] + a[3]) / 2) * s]; };
  // ground that must stay free of buildings: the circuit, pit lane and everything already placed on it
  const busy = new Set(), mark = (x, y, r) => { for (let i = Math.floor((x - r) / 40); i <= Math.floor((x + r) / 40); i++) for (let j = Math.floor((y - r) / 40); j <= Math.floor((y + r) / 40); j++) busy.add(i + ',' + j); };
  for (let j = 0; j < N; j += 2) mark(X[j], Y[j], W / 2 + WALL_OUT);
  for (let j = 0; j < PPx.length; j += 2) mark(PPx[j], PPy[j], 40);
  const tiles = new Map(), coast = [], all = { p: new Path2D(), s: new Path2D(), w: new Path2D(), v: new Path2D(), r1: new Path2D(), r2: new Path2D(), r3: new Path2D() };
  const parked = [], stands = [], sights = [], shops = [], clear = (x, y) => !busy.has(Math.floor(x / 40) + ',' + Math.floor(y / 40));
  for (const [kind, flat, extra] of items) {
    if (kind === 'L') { const [x, y] = toGame(flat[0], flat[1]); sights.push({ x, y, type: extra[0], name: extra[1] }); continue; }
    if (kind === 'S') { const [x, y] = toGame(flat[0], flat[1]); if (clear(x, y)) shops.push({ x, y, name: extra[0], shop: extra[1] }); continue; }
    const pts = [];
    for (let i = 0; i < flat.length; i += 2) pts.push(toGame(flat[i], flat[i + 1]));
    if (kind === 'c') { coast.push(pts); continue; }
    if (kind === 'G') { if (pts.every(p => clear(p[0], p[1]))) stands.push(pts); continue; }
    if (kind === 'b') {
      // skip any building that touches busy ground, sampling its walls and middle
      const mx = pts.reduce((t, p) => t + p[0], 0) / pts.length, my = pts.reduce((t, p) => t + p[1], 0) / pts.length;
      const hit = pts.some((p, i) => { const q = pts[(i + 1) % pts.length]; return [0, .25, .5, .75].some(t => {
        const x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t;
        return busy.has(Math.floor(x / 40) + ',' + Math.floor(y / 40)) || busy.has(Math.floor((x + mx) / 80) + ',' + Math.floor((y + my) / 80)); }); });
      if (hit) continue;
      const key = Math.floor(mx / TILE) + ',' + Math.floor(my / TILE);
      if (!tiles.has(key)) tiles.set(key, []);
      const n = Math.abs(Math.round(mx + my)), tall = Math.min(46, 7 + extra[0] * 1.3), ok = c => typeof c === 'string' && c && CSS.supports('color', c);
      tiles.get(key).push({ pts, mx, my, n, tall, sight: extra[3], roof: ok(extra[1]) ? extra[1] : null, wall: ok(extra[2]) ? extra[2] : null });
      continue;
    }
    const path = all[kind];
    if (kind === 'r1' || kind === 'r2' || kind === 'r3') for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], len = Math.hypot(bx - ax, by - ay), a = Math.atan2(by - ay, bx - ax), off = (kind === 'r1' ? 30 : kind === 'r2' ? 52 : 72) / 2 - 7;
      for (let d = 30; d < len - 20; d += 34) {
        const x = ax + (bx - ax) * d / len - Math.sin(a) * off, y = ay + (by - ay) * d / len + Math.cos(a) * off, n = Math.abs(Math.round(x * 7 + y * 3));
        if (n % 3 === 0 && parked.length < 6000 && clear(x, y)) parked.push([x, y, a, n]);
      }
    }
    pts.forEach((p, i) => i ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1]));
    if (kind === 'b' || kind === 'w' || kind === 'p' || kind === 's') path.closePath();
  }
  const sea = coast.length ? seaCells(coast, [b[0] - 3000, b[1] + 3000, b[2] - 3000, b[3] + 3000]) : null;
  REAL_MAP = { ci, tiles, all, sea, stands, sights, shops, parked };
  // the invented scenery gives way to the real map
  BUILDINGS = []; // real buildings replace the invented ones; the game's trees, paddock, shops and landmarks stay
  const built = o => [...tiles.values()].some(list => list.some(h => Math.hypot(h.mx - o.x, h.my - o.y) < 60));
  TREES = TREES.filter(o => !built(o)); LANDMARKS = LANDMARKS.filter(o => !built(o));
  // keep the game's grandstands and fans; drop only those sitting on a mapped stand
  const taken = stands.map(p => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]);
  CROWD = CROWD.filter(Z => !crowdPoints(Z).some(p => taken.some(c => Math.hypot(p[0] - c[0], p[1] - c[1]) < 90)));
  for (const l of sights) if (l.type && clear(l.x, l.y)) LANDMARKS.push({ type: l.type, x: l.x, y: l.y, w: 40, h: 40, r: 30, col: '#d0d4da', k: 1.8 });
  // the game's own stands, used when none are mapped, must not sit in real water either; nor may mapped ones
  const probe = document.createElement('canvas').getContext('2d');
  const wet = (x, y) => clear(x, y) && (probe.isPointInPath(all.w, x, y, 'evenodd') || (!!sea && probe.isPointInPath(sea, x, y)));
  dryOnly(wet);
  REAL_MAP.stands = stands.filter(pts => !pts.some(p => wet(p[0], p[1])));
  mapNote('Map © OpenStreetMap contributors' + '');
}

function loadMap(ci) {
  REAL_MAP = null; mapNote('');
  if (!G[ci]) return;
  if (MAP_CACHE[ci]) return layMap(ci, MAP_CACHE[ci]);
  const o = realOutline(ci), lon = o.filter((v, i) => i % 2 === 0), lat = o.filter((v, i) => i % 2 === 1), m = .005;
  const area = [Math.min(...lat) - m, Math.min(...lon) - m, Math.max(...lat) + m, Math.max(...lon) + m].map(v => v.toFixed(5)).join(',');
  const query = `[out:json][timeout:90][bbox:${area}];(way["building"];way["leisure"="bleachers"];nwr["tourism"~"^(attraction|museum)$"];nwr["historic"~"^(castle|fort|palace|monument|city_gate|tower)$"];nwr["man_made"="tower"]["name"];nwr["attraction"~"^(big_wheel|roller_coaster)$"];node["shop"]["name"];node["amenity"~"^(restaurant|cafe|fast_food|bar)$"]["name"];way["natural"~"^(water|coastline|wood|sand|beach)$"];relation["natural"="water"];way["waterway"~"^(riverbank|river|canal)$"];way["leisure"~"^(park|garden|golf_course|pitch)$"];way["landuse"~"^(forest|grass|meadow|farmland|recreation_ground)$"];way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|pedestrian|living_street|service)$"];);out geom;`;
  const current = () => WORLD_CI === ci && !REAL_MAP;
  const use = items => { MAP_CACHE[ci] = items; if (current()) layMap(ci, items); };
  mapStore('readonly', st => st.get('v2-' + ci)).then(saved => {
    if (saved) return use(saved);
    if (current()) mapNote('Downloading the real map… (can take a minute)');
    const attempt = n => fetch(OSM_SERVERS[n], { method: 'POST', body: new URLSearchParams({ data: query }) })
      .then(r => { if (!r.ok) throw new Error('server error ' + r.status); return r.json(); })
      .then(d => { const items = compact(d); if (!items.length) throw new Error(d.remark || 'no data'); return items; })
      .catch(err => { if (n + 1 < OSM_SERVERS.length) return attempt(n + 1); throw err; });
    attempt(0).then(items => { mapStore('readwrite', st => st.put(items, 'v2-' + ci)); use(items); })
      .catch(err => { if (current()) mapNote('Real map unavailable (' + err.message + ') – showing drawn scenery'); });
  });
}

function drawRealMap(hx, hy) {
  const night = IS_NIGHT, { tiles, all, sea, ci } = REAL_MAP;
  const desert = PLACES[ci] === 'desert', city = PLACES[ci] === 'city' || ci === 27;
  g.fillStyle = night ? (desert ? '#4a3c28' : '#242a2c') : desert ? '#d9bd84' : city ? '#b4b1a8' : '#7da765';
  g.fillRect(R.cx - hx, R.cy - hy, hx * 2, hy * 2);
  groundTexture(hx, hy);
  const water = night ? '#10263f' : '#2f7fae';
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.fillStyle = night ? '#1b3524' : '#5c9a55'; g.fill(all.p);
  g.fillStyle = night ? '#5a4e36' : '#e2cf9a'; g.fill(all.s);
  if (sea) { g.fillStyle = water; g.fill(sea); }
  g.fillStyle = water; g.fill(all.w, 'evenodd');
  if (sea) waterFill(() => g.fill(sea));
  waterFill(() => g.fill(all.w, 'evenodd'));
  if (sea) shoreInside(sea, 'nonzero', night);
  shoreInside(all.w, 'evenodd', night);
  g.strokeStyle = night ? '#3a3628' : '#b7a77a'; g.lineWidth = 84; g.stroke(all.v);
  g.strokeStyle = night ? '#173447' : '#5a9c98'; g.lineWidth = 70; g.stroke(all.v);
  g.strokeStyle = water; g.lineWidth = 46; g.stroke(all.v);
  const roads = [['r1', 30], ['r2', 52], ['r3', 72]];
  for (const [k, width] of roads) { g.strokeStyle = night ? '#4a4d57' : '#d6d3ca'; g.lineWidth = width + 12; g.stroke(all[k]); }
  for (const [k, width] of roads) { g.strokeStyle = night ? '#22242b' : '#55575f'; g.lineWidth = width; g.stroke(all[k]); }
  drawFiller(hx, hy, city, desert);
  const roofs = night ? ['#3b4054', '#463c4e', '#2f4550', '#4a4638', '#3d4248'] : ['#b5563f', '#8d939b', '#d9d3c4', '#a9774f', '#6f7884', '#c9c4bb'];
  const walls = night ? ['#262a38', '#2c2734', '#20303a'] : ['#cdbfa8', '#a89c8c', '#b9b5ae'];
  const trace = (pts, dx, dy) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0] + dx, p[1] + dy) : g.moveTo(p[0] + dx, p[1] + dy)); g.closePath(); };
  const seen = [];
  for (let i = Math.floor((R.cx - hx) / TILE) - 1; i * TILE < R.cx + hx + TILE; i++)
    for (let j = Math.floor((R.cy - hy) / TILE) - 1; j * TILE < R.cy + hy + TILE; j++)
      for (const b of tiles.get(i + ',' + j) || []) if (Math.abs(b.mx - R.cx) < hx + 250 && Math.abs(b.my - R.cy) < hy + 250) seen.push(b);
  seen.sort((a, b) => a.my - b.my);
  g.lineCap = 'butt'; g.lineJoin = 'miter';
  for (const b of seen) { // shadow, walls, then the roof raised by the building's height
    const h = b.tall, [dx, dy] = lean(b.mx, b.my, h), wall = b.wall || walls[b.n % walls.length], roof = b.sight ? '#d9b14a' : b.roof || roofs[b.n % roofs.length];
    g.fillStyle = '#0004'; trace(b.pts, h * .35, h * .25); g.fill();
    for (let i = 0; i < b.pts.length; i++) {
      const p = b.pts[i], q = b.pts[(i + 1) % b.pts.length];
      g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.lineTo(q[0] + dx, q[1] + dy); g.lineTo(p[0] + dx, p[1] + dy); g.closePath();
      g.fillStyle = wall; g.fill();
      if (Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1])) { g.fillStyle = '#0003'; g.fill(); // shaded face with rows of windows
        g.strokeStyle = night ? '#ffe27a99' : '#3d5670'; g.lineWidth = 2.5; g.setLineDash([5, 6]);
        for (let t = 7; t < h - 3; t += 9) { g.beginPath(); g.moveTo(p[0] + dx * t / h, p[1] + dy * t / h); g.lineTo(q[0] + dx * t / h, q[1] + dy * t / h); g.stroke(); }
        g.setLineDash([]); }
    }
    g.fillStyle = roof; trace(b.pts, dx, dy); g.fill(); g.fillStyle = fillOf(ROOF); g.fill(); g.strokeStyle = '#0007'; g.lineWidth = 1.5; g.stroke();
    const inner = b.pts.map(p => [p[0] + (b.mx - p[0]) * .18, p[1] + (b.my - p[1]) * .18]);
    g.strokeStyle = '#fff4'; trace(inner, dx, dy); g.stroke();
    if (b.n % 2) { g.fillStyle = '#0006'; g.fillRect(b.mx + dx - 6, b.my + dy - 4, 9, 7); g.fillStyle = '#fff6'; g.fillRect(b.mx + dx + 5, b.my + dy, 5, 5); }
  }
  for (const pts of REAL_MAP.stands) { // real grandstands: stepped seating filled with spectators
    g.save(); trace(pts, 0, 0); g.fillStyle = '#7d828c'; g.fill(); g.clip();
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    for (let y = y0, row = 0; y < y1; y += 9, row++) {
      g.fillStyle = '#0003'; g.fillRect(x0, y + 7, x1 - x0, 2);
      for (let x = x0 + 4, i = 0; x < x1; x += 8, i++) { if (isRaining() && (i + row) % 2) umbrella(x, y + 3, i + row); else { g.fillStyle = SHIRTS[(i * 7 + row * 3) % SHIRTS.length]; g.fillRect(x, y + 1, 5, 5); } }
    }
    g.restore(); trace(pts, 0, 0); g.strokeStyle = '#e8ebf0'; g.lineWidth = 3; g.stroke();
  }
  const label = (text, x, y, size) => { g.font = `bold ${size}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3; g.strokeStyle = '#000b'; g.strokeText(text, x, y); g.fillStyle = '#fff'; g.fillText(text, x, y); };
  const near = (p, m) => Math.abs(p.x - R.cx) < hx + m && Math.abs(p.y - R.cy) < hy + m, placed = [];
  const free = p => placed.every(q => q.name !== p.name) && placed.every(q => Math.abs(p.x - q.x) > 90 || Math.abs(p.y - q.y) > 24) && placed.push(p);
  for (const l of REAL_MAP.sights) if (near(l, 100) && free(l)) label(l.name, l.x, l.y - 30, 14);
  const shown = new Set();
  for (const p of REAL_MAP.shops) if (near(p, 40) && !shown.has(p.name)) {
    shown.add(p.name);
    for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#fff' : p.shop ? '#1f4fd1' : '#d83a2e'; g.fillRect(p.x - 12 + i * 6, p.y - 5, 6, 10); }
    if (free(p)) label(p.name, p.x, p.y + 13, 9);
  }
  g.lineCap = 'butt';
}

/* Fill the empty land between the mapped features, so it doesn't look like bare fields */
const probeCtx = document.createElement('canvas').getContext('2d');
function fillerKind(a, b, city, desert) {
  const M = REAL_MAP, x = (a + .5) * CELL, y = (b + .5) * CELL, n = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663)) >>> 3;
  if (NEAR.has(a + ',' + b)) return '';
  const inside = (p, px, py) => probeCtx.isPointInPath(p, px, py);
  if (probeCtx.isPointInPath(M.all.w, x, y, 'evenodd') || (M.sea && inside(M.sea, x, y))) return '';
  probeCtx.lineWidth = 140; if (probeCtx.isPointInStroke(M.all.v, x, y)) return '';
  for (const [k, width] of [['r1', 30], ['r2', 52], ['r3', 72]]) { probeCtx.lineWidth = width + 60; if (probeCtx.isPointInStroke(M.all[k], x, y)) return ''; }
  for (let i = Math.floor(x / TILE) - 1; i <= Math.floor(x / TILE) + 1; i++)
    for (let j = Math.floor(y / TILE) - 1; j <= Math.floor(y / TILE) + 1; j++)
      if ((M.tiles.get(i + ',' + j) || []).some(h => Math.hypot(h.mx - x, h.my - y) < 75)) return '';
  if (inside(M.all.p, x, y)) return 't';
  return (desert ? 'kk..h..k..' : city ? 'hhhhhhcct.' : 'tthhhtcs.h')[n % 10];
}
function drawFiller(hx, hy, city, desert) {
  const M = REAL_MAP, cache = M.filler || (M.filler = new Map());
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); };
  for (let a = Math.floor((R.cx - hx) / CELL); a * CELL < R.cx + hx; a++)
    for (let b = Math.floor((R.cy - hy) / CELL); b * CELL < R.cy + hy; b++) {
      const key = a + ',' + b;
      if (!cache.has(key)) cache.set(key, fillerKind(a, b, city, desert));
      const kind = cache.get(key), x = a * CELL, y = b * CELL, n = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663)) >>> 3;
      if (kind === 't') for (let i = 0; i < 3; i++) {
        const qx = x + 14 + (n >> i * 3) % 42, qy = y + 14 + (n >> i * 4) % 42;
        const [ux, uy] = lean(qx, qy, 20); dot(qx + 5, qy + 4, 13, '#0004'); dot(qx + ux * .5, qy + uy * .5, 11, '#1d4a26'); dot(qx + ux, qy + uy, 13, ['#2f7a3a', '#3c8c44', '#276b33'][(n + i) % 3]); dot(qx + ux - 3, qy + uy - 3, 6, '#ffffff1c');
      } else if (kind === 'h') {
        const w = 34 + (n >> 5) % 22, h = 26 + (n >> 9) % 18, roof = ['#b8503c', '#c9774a', '#7d8590', '#d9d3c4'][(n >> 2) % 4];
        const [ux, uy] = lean(x, y, 26); box(x + 14, y + 15, w, h, '#0005');
        for (let k = 0; k < 4; k++) box(x + 8 + ux * k / 4, y + 8 + uy * k / 4, w, h, k ? '#8d8274' : '#6c6358');
        box(x + 8 + ux, y + 8 + uy, w, h, roof); box(x + 8 + ux, y + 8 + uy, w, h, fillOf(ROOF));
        g.save(); g.translate(x + 8 + ux + w / 2, y + 8 + uy + h / 2); houseTrim(w, h, n % 7); g.restore(); box(x + 8 + ux, y + 8 + uy + h / 2, w, h / 2, '#0003');
      } else if (kind === 'c') {
        box(x + 6, y + 10, 58, 50, '#565a62');
        for (let i = 0; i < 8; i++) box(x + 11 + i % 4 * 13, y + 16 + (i >> 2) * 24, 8, 16, ['#e63946', '#f1faee', '#457b9d', '#ffd166'][(n + i) % 4]);
      } else if (kind === 's') for (let i = 0; i < 3; i++) dot(x + 16 + i * 19, y + 22 + i % 2 * 24, 10, ['#ff8000', '#e10600', '#00a3e0', '#fff'][(n + i) % 4]);
      else if (kind === 'k') for (let i = 0; i < 3; i++) dot(x + 24 + i * 11, y + 30 + (n >> i) % 12, 5 + (n >> i * 2) % 7, '#8d8272');
    }
}
