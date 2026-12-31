/* Finer detail on the cars, and people with their own skin tones and haircuts */
const SKINS = ['#f1c9a5', '#e0ac84', '#c68a62', '#9b6543', '#6e4530', '#f5d5bd'];
const HAIRS = ['#1b1410', '#3b2618', '#6b4423', '#a9743a', '#d9b56a', '#9b3d20', '#b9b9bd', '#20242e'];
// seen from above, facing +x; head radius is about 3
function person(c, x, y, a, shirt, seed, cap) {
  const dot = (px, py, rx, ry, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(px, py, rx, ry, 0, 0, 6.2832); c.fill(); };
  const skin = SKINS[seed % 6], hair = HAIRS[(seed >>> 3) % 8], style = (seed >>> 6) % 8, up = (seed >>> 9) % 7 === 0;
  c.save(); c.translate(x, y); c.rotate(a);
  dot(-.3, 1, 3.6, 5.8, '#00000040');
  for (const s of [-1, 1]) { dot(up ? .5 : 1.6, s * (up ? 6.4 : 4.6), up ? 1.3 : 2.4, up ? 2.4 : 1.1, shirt); dot(up ? .8 : 3.8, s * (up ? 8.4 : 4.2), 1, 1, skin); }
  dot(-1.3, 0, 3.2, 5.2, shirt); dot(-1.8, 0, 1.8, 4, '#ffffff1e');
  c.translate(1.3, 0);
  if (style === 1) dot(-2.2, 0, 3.4, 3.5, hair);                    // long hair over the shoulders
  if (style === 2) dot(-4.2, 0, 2.3, 1.1, hair);                    // ponytail
  dot(0, 0, 3, 2.9, skin);
  dot(.2, -2.9, .7, .5, skin); dot(.2, 2.9, .7, .5, skin); dot(2.8, 0, .7, .6, skin); // ears and nose
  if (cap) { dot(-.3, 0, 2.9, 2.9, cap); dot(2.6, 0, 1.5, 2.1, cap); dot(-.6, -.7, 1, 1, '#ffffff38'); }
  else if (style === 3) { for (let i = 0; i < 9; i++) dot(-.6 + Math.cos(i * .7) * 2.3, Math.sin(i * .7) * 2.3, 1.6, 1.6, hair); dot(-.6, 0, 2.4, 2.4, hair); } // afro
  else if (style === 4) { dot(-.5, 0, 2.7, 2.7, '#00000014'); dot(-.9, -.8, .9, .9, '#ffffff55'); } // bald
  else if (style === 5) { c.fillStyle = hair; c.fillRect(-3.3, -.8, 5.6, 1.6); }  // mohawk
  else {
    dot(-.7, 0, 2.6, 2.85, hair);
    if (style === 6) dot(-2.9, 0, 1.4, 1.4, hair);                  // bun
    if (style === 7) for (let i = 0; i < 8; i++) dot(-.8 + Math.cos(i * .8) * 1.9, Math.sin(i * .8) * 2.1, .9, .9, hair); // curls
    if (style === 0) { c.strokeStyle = '#ffffff40'; c.lineWidth = .35; c.beginPath(); c.moveTo(-2.6, -.9); c.lineTo(1, -1.2); c.stroke(); } // side parting
  }
  c.restore();
}
const plainStatic = paintStatic;
paintStatic = function (c, S) {
  plainStatic(c, S);
  const caps = new Map();
  for (let k = HAIR.length; k < HEADCOL.length; k++) { const A = S.heads[k]; for (let q = 0; q < A.length; q += 2) caps.set(Math.round(A[q]) + ',' + Math.round(A[q + 1]), HEADCOL[k]); }
  const themes = { tifosi: ['#e10600', '#c40500', '#f5f5f5'], orange: ['#ff7a00', '#ff9a1f', '#e66a00'], austria: ['#00205b', '#e10600', '#f5f5f5'], brazil: ['#009c3b', '#ffdf00', '#002776'], britain: ['#012169', '#c8102e', '#eeeeee'] };
  for (let tm = 0; tm < TM.length; tm++) {
    const A = S.bodies[tm];
    for (let q = 0; q < A.length; q += 5) {
      const x = A[q], y = A[q + 1], fx = A[q + 3], fy = A[q + 4], seed = Math.abs(Math.imul(Math.round(x * 7), 73856093) ^ Math.imul(Math.round(y * 7), 19349663));
      const set = themes[CROWD_THEME];
      person(c, x, y, Math.atan2(fy, fx), set ? set[seed % set.length] : seed % 4 ? TM[tm][1] : ['#2d3142', '#e8e4da', '#4f6d7a', '#7a9e54'][(seed >>> 4) % 4], seed, caps.get(Math.round(x + fx * 1.3) + ',' + Math.round(y + fy * 1.3)));
    }
  }
};
const plainCrew = drawPitCrew;
drawPitCrew = function (side, col, busy, standDown) {
  g.save(); plainCrew(side, col, busy, standDown); g.restore();
  const spots = busy ? [[12, -18], [12, 18], [-15, -18], [-15, 18], [26, 0], [-26, 0], [2, -24], [2, 24]] : [[-20, 40], [-8, 40], [4, 40], [16, 40], [-14, 48], [0, 48], [14, 48]].map(p => [p[0], p[1] * side]);
  for (const [x, y] of spots) { // glossy helmets with visors
    g.fillStyle = standDown ? '#777' : col; g.beginPath(); g.arc(x, y - 5, 3.8, 0, 6.2832); g.fill();
    g.fillStyle = '#0b0d12'; g.fillRect(x - 2.6, y - 6.2, 5.2, 2); g.fillStyle = '#ffffff90'; g.beginPath(); g.arc(x - 1.4, y - 7.2, 1, 0, 6.2832); g.fill();
  }
};
const plainCar = car;
car = function (c) {
  plainCar(c);
  const lv = LIVERY[c.team] || { body: c.col || '#888', acc: '#fff' };
  g.save(); g.translate(c.x, c.y); g.rotate(c.a); g.scale(UM * CAR_SCALE, UM * CAR_SCALE);
  const line = (w, f, pts) => { g.lineWidth = w; g.strokeStyle = f; g.beginPath(); pts.forEach((p, i) => i % 2 ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };
  const dot = (x, y, rx, ry, f) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.2832); g.fill(); };
  g.lineCap = 'round';
  for (const s of [-1, 1]) {
    line(.045, '#2a2c33', [[1.75, s * .15], [1.55, s * .68], [1.2, s * .22], [1.55, s * .68], [-1.65, s * .4], [-1.95, s * .6], [-2.2, s * .25], [-1.95, s * .6]]); // wishbones
    for (const [x, y, len] of [[1.55, .83, .7], [-1.95, .8, .72]]) line(.05, '#ffffff28', [[x - len * .3, s * y], [x + len * .3, s * y]]); // tyre sheen
    line(.07, '#ffffff45', [[.65, s * .24], [-1.3, s * .34]]); // paint highlight
    line(.04, '#00000066', [[-.5, s * .45], [-1.5, s * .36], [-.3, s * .5], [-1.2, s * .46]]); // cooling louvres
  }
  dot(.33, 0, .2, .18, lv.acc); dot(.33, 0, .2, .055, lv.body); line(.075, '#0b0d12', [[.47, -.12], [.47, .12]]); dot(.27, -.07, .05, .04, '#ffffffcc'); // helmet
  line(.085, '#15161b', [[.62, 0], [.5, -.24], [.5, -.24], [.08, -.23], [.62, 0], [.5, .24], [.5, .24], [.08, .23]]); // halo
  if (R && R.wxIdx > 0 && Math.floor(R.t * 4) % 2) dot(-2.8, 0, .14, .1, '#ff2b20'); // rain light
  g.restore();
};
