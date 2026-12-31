/* Barrier variety around the lap, and no members of the public on the track side of it */
let BAR = null;
function barrierPaths() {
  const d = W / 2 + (WALL_IN + WALL_OUT) / 2;
  if (!BAR || BAR.X !== X || BAR.d !== d || BAR.PS !== PS) {
    const block = Math.max(20, Math.round(N / 40)), pit = (i, sd) => sd === PS && (i + PN + 3) % N <= 2 * PN + 6;
    BAR = { X, d, PS, paths: [0, 1, 2, 3, 4].map(k => buildOffsetPath(d, (i, sd) => pit(i, sd) || (Math.floor(i / block) + (sd > 0 ? 2 : 0)) % 5 !== k)) };
  }
  return BAR.paths;
}
const plainWalls = drawWalls;
drawWalls = function () {
  plainWalls();
  if (!N) return;
  const w = Math.max(8, WALL_OUT - WALL_IN), night = IS_NIGHT;
  const paint = (path, width, col, dash, offset, cap) => { g.lineWidth = width; g.strokeStyle = col; g.lineCap = cap || 'butt'; g.setLineDash(dash || []); g.lineDashOffset = offset || 0; g.stroke(path); };
  const [armco, concrete, tyres, tecpro, fence] = barrierPaths();
  g.save(); g.lineJoin = 'round';
  // Armco: steel rails on posts
  paint(armco, w, night ? '#555b66' : '#7d838c'); paint(armco, w * .55, '#d9dde2'); paint(armco, w * .15, '#6b7078'); paint(armco, w + 3, '#3c4047', [2, 18]);
  // concrete blocks with sponsor boards
  paint(concrete, w, night ? '#77756f' : '#b9b5ac'); ['#c8102e', '#1f4fa0', '#f2b705'].forEach((c, i) => paint(concrete, w * .5, c, [22, 74], -i * 32)); paint(concrete, w, '#0006', [1, 31]);
  // tyre stacks with a belt
  paint(tyres, w + 3, '#141416', [0, 8], 0, 'round'); paint(tyres, w * .4, '#4a4a50', [0, 8], 0, 'round'); paint(tyres, 1.5, '#e8e8e8');
  // TecPro: alternating red and white foam blocks
  paint(tecpro, w + 3, '#e8e8e8', [14, 2]); paint(tecpro, w + 3, '#d52b1e', [14, 18]); paint(tecpro, 1.5, '#0005');
  // catch fence: mesh and tall posts over a low wall
  paint(fence, w, night ? '#50545c' : '#9a9ea6'); paint(fence, w + 4, '#e8edf3aa', [1, 3]); paint(fence, w + 8, '#2b2f36', [3, 27]);
  g.restore();
};

const nearCache = new Map(); let nearFor = null;
function trackSide(x, y) { // inside the barrier line
  if (nearFor !== X) { nearFor = X; nearCache.clear(); }
  const key = Math.round(x / 12) + ',' + Math.round(y / 12);
  if (!nearCache.has(key)) {
    const lim = (W / 2 + WALL_OUT + 14) ** 2; let near = false;
    for (let i = 0; i < N && !near; i += 3) near = (X[i] - x) ** 2 + (Y[i] - y) ** 2 < lim;
    nearCache.set(key, near);
  }
  return nearCache.get(key);
}
const worldOf = (x, y) => view && view.m ? view.m.inverse().multiply(g.getTransform()).transformPoint({ x, y }) : { x, y };
const anyWalker = walker;
walker = function (x, y, a, i, step) { const p = worldOf(x, y); if (!trackSide(p.x, p.y)) anyWalker(x, y, a, i, step); };
const anyBlanket = drawBlanket;
drawBlanket = function (n) { const p = worldOf(0, 0); if (!trackSide(p.x, p.y)) anyBlanket(n); };
