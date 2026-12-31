/* Detail pass: garages with engineers, parked cars, climate wildlife, realistic birds, nobody in the water */
const oval = (x, y, rx, ry, f, a) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, rx, ry, a || 0, 0, 6.2832); g.fill(); };
const block = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
const stroke = (w, f, path) => { g.lineWidth = w; g.strokeStyle = f; g.beginPath(); path(); g.stroke(); };

// nobody swims: skip any person standing on water
const dryWalker = walker;
walker = function (x, y, a, i, step) {
  if (view && view.m) { const p = view.m.inverse().multiply(g.getTransform()).transformPoint({ x, y }); if (wetAt(p.x, p.y)) return; }
  dryWalker(x, y, a, i, step);
};

function engineer(x, y, a, col, t, n) {
  g.save(); g.translate(x, y); g.rotate(a);
  oval(1, 2, 4.5, 6, '#0006'); oval(0, 0, 3.6, 5.8, col);
  const reach = 4 + Math.sin(t * 4 + n) * 1.2;
  stroke(1.8, col, () => { for (const s of [-4, 4]) { g.moveTo(0, s); g.lineTo(reach, s * .6); } });
  oval(.5, 0, 3, 3, '#e8b48e'); oval(-.4, 0, 2.6, 3, '#20232b');
  stroke(1, '#ddd', () => g.arc(0, 0, 3.4, -1.6, 1.6)); // headset
  g.restore();
}
// bay coordinates: x along the lane, d = distance from the lane centre towards the back wall
function drawGarageDetail(side, gw, col, team, bayFrac) {
  const p = pitAt(bayFrac), cx = p[0] - Math.sin(p[2]) * side * GARAGE_CAR_Y, cy = p[1] + Math.cos(p[2]) * side * GARAGE_CAR_Y;
  const here = [R.me, ...(R.o || []), ...(R.cars || [])].some(c => c && c.garage && Math.hypot(c.x - cx, c.y - cy) < 24);
  const t = performance.now() / 1000, L = -gw / 2 + 4, E = gw / 2 - 4, Y = d => side * d;
  const box = (x, d, w, h, f) => block(x, side > 0 ? d : -d - h, w, h, f);
  for (let d = 56; d < 112; d += 11) box(L, d, gw - 8, .6, '#ffffff14');                   // floor tiles
  for (const x of [-12, 11]) box(x, 62, 1, 46, '#e8c83c');                                 // bay markings
  box(L, 107, gw - 8, 9, '#4a4d59');                                                       // workbench
  for (let x = L + 2, i = 0; x < E - 7; x += 10, i++) {                                    // telemetry screens
    box(x, 108, 8, 5, '#0b0d12'); box(x + 1, 109, 6, 3, ['#3fd0ff', '#5cff9a', '#ffb13f'][(i + (t | 0)) % 3]);
  }
  for (const x of [L + 3, E - 3]) {
    for (const d of [54, 66]) { oval(x, Y(d), 5, 5, '#101014'); oval(x, Y(d), 3.2, 3.2, col); oval(x, Y(d), 1.6, 1.6, '#777'); } // blanketed tyres
    box(x - 3, 78, 6, 15, '#b8262e'); for (let d = 81; d < 92; d += 4) box(x - 3, d, 6, 1, '#ddd'); // tool chest
  }
  stroke(1.2, '#2aa7ff', () => { g.moveTo(L, Y(104)); g.quadraticCurveTo(L + 14, Y(92), -7, Y(96)); }); // air line
  stroke(3, '#111', () => { g.moveTo(-10, Y(101)); g.lineTo(10, Y(101)); });               // spare front wing
  box(L, 70, gw - 8, 2, '#ffffff30');                                                      // overhead light
  const kit = '#dfe3ea';
  if (here) [[-11, 74, 0], [11, 74, Math.PI], [-11, 94, 0], [11, 94, Math.PI], [0, 103, -side * Math.PI / 2]]
    .forEach(([x, d, a], i) => engineer(x, Y(d), a, i % 2 ? col : kit, t, i + team));
  else engineer(L + 14, Y(100), side * Math.PI / 2, col, t, team);
}

function parkedCar(x, y, a, n) {
  g.save(); g.translate(x, y); g.rotate(a);
  block(-11, -5, 25, 13, '#0005');
  for (const [wx, wy] of [[-9, -7], [5, -7], [-9, 5], [5, 5]]) block(wx, wy, 5, 2, '#111');
  g.fillStyle = ['#c8ccd2', '#23262d', '#a82d2d', '#2c55a0', '#eeeae0', '#44745a', '#d8a22c'][n % 7];
  g.beginPath(); g.roundRect(-13, -6, 26, 12, 4); g.fill();
  block(-7, -5, 13, 10, '#22384c'); block(-4, -4.5, 7, 9, '#ffffff38');
  block(11, -5, 2, 3, '#fff4bd'); block(11, 2, 2, 3, '#fff4bd'); block(-13, -5, 2, 3, '#e33'); block(-13, 2, 2, 3, '#e33');
  g.restore();
}
const bareMap = drawRealMap;
drawRealMap = function (hx, hy) {
  bareMap(hx, hy);
  for (const [x, y, a, n] of (REAL_MAP && REAL_MAP.parked) || [])
    if (Math.abs(x - R.cx) < hx + 20 && Math.abs(y - R.cy) < hy + 20 && !wetAt(x, y)) parkedCar(x, y, a, n);
};

// birds seen from above: gulls, crows and hawks with jointed wings, a tail and a shadow
drawAnimal = (old => function (kind, t, n) {
  if (kind === 'squirrel') {
    stroke(5, '#b5652c', () => { g.moveTo(-5, 0); g.quadraticCurveTo(-17, -2 + Math.sin(t * 4 + n) * 4, -11, -9); });
    oval(0, 0, 6, 3.8, '#9a4f22'); oval(7, 0, 3.4, 3, '#a85a28'); oval(7, -3, 1, 1.8, '#6d3514'); oval(7, 3, 1, 1.8, '#6d3514'); oval(8.8, -1.4, .7, .7, '#000');
  } else if (kind === 'snake') {
    const body = () => { for (let x = -22; x <= 16; x += 2) { const y = Math.sin(x * .25 - t * 3 + n) * 5 * (16 - x) / 38; x === -22 ? g.moveTo(x, y) : g.lineTo(x, y); } };
    stroke(4.5, '#6b5a2e', body); g.setLineDash([3, 5]); stroke(3, '#2f2816', body); g.setLineDash([]);
    oval(18, 0, 4, 3, '#7a6834'); if (Math.sin(t * 6 + n) > .6) stroke(.8, '#d22', () => { g.moveTo(22, 0); g.lineTo(27, 0); });
  } else if (kind === 'lizard') {
    const s = Math.sin(t * 7 + n) * 2;
    stroke(1.8, '#6f7f3a', () => { for (const [x, d] of [[-4, 1], [5, -1]]) for (const y of [-1, 1]) { g.moveTo(x, 0); g.lineTo(x + d * s * y, y * 7); } });
    stroke(2.4, '#7f8f42', () => { g.moveTo(-6, 0); g.quadraticCurveTo(-13, s * 2, -19, -s); });
    oval(0, 0, 8, 3.2, '#8a9a48'); oval(10, 0, 3.8, 2.8, '#99a953'); for (let x = -4; x < 6; x += 4) oval(x, 0, 1.2, 1.2, '#4d5a28');
  } else if (kind === 'bird') {
    const [wing, tip, body] = [['#e9ecef', '#3a3f47', '#fff'], ['#2a2d35', '#14151a', '#1c1e24'], ['#8a6440', '#4a3320', '#6e4c2e']][(WORLD_CI + (n > 2 ? 1 : 0)) % 3];
    const flap = Math.sin(t * 8 + n), span = 13 + flap * 3, back = 4 - flap * 3;
    oval(10, 18, 7, 3, '#0002');
    for (const s of [-1, 1]) {
      g.fillStyle = wing; g.beginPath(); g.moveTo(4, 0); g.quadraticCurveTo(5, s * span * .7, -back, s * span); g.quadraticCurveTo(-3, s * span * .5, -4, 0); g.fill();
      oval(-back + 1, s * (span - 2), 3.5, 1.2, tip, -s * .6);
    }
    g.fillStyle = tip; g.beginPath(); g.moveTo(-5, 0); g.lineTo(-12, -3.5); g.lineTo(-12, 3.5); g.fill();
    oval(0, 0, 7, 2.6, body); oval(6.5, 0, 2.6, 2.2, body); g.fillStyle = '#e9a020'; g.beginPath(); g.moveTo(8.5, -1); g.lineTo(12, 0); g.lineTo(8.5, 1); g.fill(); oval(7.2, -1, .6, .6, '#000');
  } else old(kind, t, n);
})(drawAnimal);

const HABITAT = { desert: ['snake', 'lizard', 'camel', 'lizard'], dunes: ['lizard', 'snake'], dry: ['lizard', 'snake', 'sheep'],
  alpine: ['deer', 'squirrel'], forest: ['squirrel', 'deer'], park: ['squirrel', 'deer'], farm: ['cow', 'sheep', 'squirrel'], tropic: ['lizard', 'snake'] };
drawAnimals = function (w, h, z) {
  if (!R || !N) return;
  const S = 420, t = performance.now() / 1000, ci = WORLD_CI, place = PLACES[ci], hx = w / z / 2 + 80, hy = h / z / 2 + 80;
  const kinds = ci === 0 ? ['kangaroo', 'lizard'] : HABITAT[place];
  if (!IS_STREET && kinds)
    for (let a = Math.floor((R.cx - hx) / S); a * S < R.cx + hx; a++)
      for (let b = Math.floor((R.cy - hy) / S); b * S < R.cy + hy; b++) {
        const key = ci + ':w' + a + ',' + b, n = hashAt(a, b);
        if (n % 3) continue;
        const x = a * S + 90 + n % 240, y = b * S + 90 + (n >>> 9) % 240;
        if (!spotCache.has(key)) spotCache.set(key, clearOfTrack(x, y));
        if (!spotCache.get(key) || wetAt(x, y)) continue;
        const kind = kinds[(n >>> 4) % kinds.length], small = /snake|lizard|squirrel/.test(kind);
        for (let i = 0; i < (kind === 'snake' ? 1 : 2 + n % 3); i++) {
          const q = t * (small ? .5 : .15) + i * 2 + n % 7;
          g.save(); g.translate(x + Math.cos(i * 2.4) * 34 + Math.sin(q) * 16, y + Math.sin(i * 2.4) * 34 + Math.cos(q) * 12);
          g.rotate(Math.atan2(-Math.sin(q) * 12, Math.cos(q) * 16)); if (small) g.scale(1.25, 1.25);
          drawAnimal(kind, t, i + n % 50); g.restore();
        }
      }
  flock(t, hx, hy);
};

// smaller birds, drawn by render() after everything else in the world
flock = function () {};
function drawSkyBirds(hx, hy) {
  const t = performance.now() / 1000, p = (t % 37) / 9;
  if (!R || p > 1) return;
  const x = R.cx - hx + p * hx * 2, y = R.cy - hy * .5 + Math.sin(Math.floor(t / 37) * 7) * hy * .4;
  for (let i = 0; i < 6; i++) { g.save(); g.translate(x - Math.abs(i - 2.5) * 13, y + (i - 2.5) * 11); g.scale(.5, .5); drawAnimal('bird', t, i); g.restore(); }
}
