/* Rippled water, and wind that carries litter, leaves and dust */
const WAVES = makeTile(128, x => {
  x.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    const px = 12 + Math.random() * 104, py = 6 + Math.random() * 116, len = 4 + Math.random() * 10;
    x.lineWidth = 1 + Math.random(); x.strokeStyle = i % 3 ? '#d8f2ff55' : '#04233a55';
    x.beginPath(); x.moveTo(px - len, py); x.quadraticCurveTo(px, py - 3, px + len, py); x.stroke();
  }
});
const WIND = { dir: Math.random() * 6.2832, power: .4, x: 0, y: 0, dx: 0, dy: 0 };
let windT = 0;
function updateWind() { // slowly turns and gusts; stronger in rain
  const t = performance.now() / 1000, dt = Math.min(.05, t - windT); windT = t;
  const rain = typeof R !== 'undefined' && R && R.wxIdx > 0 ? .3 : 0;
  WIND.dir += Math.sin(t / 90) * .015 * dt;
  const target = Math.max(.05, Math.min(1, .4 + rain + Math.sin(t / 67) * .3 + Math.sin(t / 17) * .04));
  WIND.power += (target - WIND.power) * (1 - Math.exp(-dt / 6)); // eases in over several seconds
  WIND.x = Math.cos(WIND.dir); WIND.y = Math.sin(WIND.dir);
  WIND.dx += WIND.x * WIND.power * 55 * dt; WIND.dy += WIND.y * WIND.power * 55 * dt; // how far ripples have travelled
}
// two ripple layers sliding downwind; call with the water already set as the current shape
function waterFill(paint) {
  const p = fillOf(WAVES);
  for (const [k, ox] of [[1, 0], [1.7, 61]]) {
    p.setTransform(new DOMMatrix().translate(WIND.dx * k + ox, WIND.dy * k + ox));
    g.fillStyle = p; paint();
  }
  p.setTransform(new DOMMatrix());
}

/* flying debris, kept in world coordinates around the camera */
const KINDS = ['leaf', 'leaf', 'leaf', 'dust']; // natural debris only, no litter
let debris = [];
function drawDebris(w, h, z) {
  if (!R) return;
  const t = performance.now() / 1000, hx = w / z / 2 + 100, hy = h / z / 2 + 100;
  const want = Math.round(Math.max(0, WIND.power - .9) * 20), // nothing flies unless it is windy
        dt = Math.min(.05, t - (drawDebris.last || t)); drawDebris.last = t;
  while (debris.length < want) debris.push({ x: R.cx + (Math.random() * 2 - 1) * hx, y: R.cy + (Math.random() * 2 - 1) * hy, k: KINDS[Math.random() * KINDS.length | 0], p: Math.random() * 6.28, s: .6 + Math.random() * .8 });
  debris = debris.filter(d => Math.abs(d.x - R.cx) < hx * 1.3 && Math.abs(d.y - R.cy) < hy * 1.3).slice(0, want);
  for (const d of debris) {
    const heavy = 1, v = WIND.power * 330 * d.s * heavy, sway = Math.sin(t * 3 + d.p) * 40;
    d.x += (WIND.x * v - WIND.y * sway) * dt; d.y += (WIND.y * v + WIND.x * sway) * dt;
    const height = Math.max(0, Math.sin(t * 1.7 + d.p)) * 26 * WIND.power;
    g.save(); g.translate(d.x, d.y);
    g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(height * .5, height * .6, 6, 3, 0, 0, 6.2832); g.fill(); // shadow separates as it lifts
    g.translate(0, -height); g.rotate(t * (2 + d.s * 3) * WIND.power + d.p);
    if (d.k === 'leaf') { g.fillStyle = ['#8a9a3a', '#b7862f', '#9b5523'][Math.floor(d.p) % 3]; g.beginPath(); g.ellipse(0, 0, 6, 3, 0, 0, 6.2832); g.fill(); }
    else { g.fillStyle = PLACES[WORLD_CI] === 'desert' ? 'rgba(214,180,120,.3)' : 'rgba(190,180,160,.2)'; g.beginPath(); g.ellipse(0, 0, 22 * WIND.power + 6, 9, 0, 0, 6.2832); g.fill(); }
    g.restore();
  }
}
const windPosts = drawMarshals;
drawMarshals = function (w, h, z) { windPosts(w, h, z); drawDebris(w, h, z); };
const stillAir = draw;
draw = function (...args) {
  updateWind(); stillAir(...args);
  if (typeof R === 'undefined' || !R || R.shown) return;
  // wind gauge under the minimap: the arrow points where the wind is blowing
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  const s = Math.min(2, devicePixelRatio || 1), x = g.canvas.width - 70 * s, y = 185 * s;
  g.translate(x, y); g.scale(s, s);
  g.fillStyle = '#15151ecc'; g.fillRect(-58, -18, 116, 36);
  g.fillStyle = '#fff'; g.font = 'bold 11px system-ui'; g.textAlign = 'left'; g.fillText(Math.round(WIND.power * 45) + ' km/h', -18, 4);
  g.translate(-38, 0); g.rotate(WIND.dir); g.beginPath(); g.moveTo(12, 0); g.lineTo(-8, -7); g.lineTo(-4, 0); g.lineTo(-8, 7); g.fill();
  g.restore();
};
