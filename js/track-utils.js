/* Geometry queries: nearest track point, surfaces, DRS zones */
function pointSegDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (len2 < 1e-9) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = x1 + t * dx, cy = y1 + t * dy;
  return Math.hypot(px - cx, py - cy);
}

function at(s, off) {
  s = (s % L + L) % L;
  const i = Math.floor(s / step) % N, u = s / step - i, b = (i + 1) % N;
  return [
    X[i] + (X[b] - X[i]) * u - ty[i] * off,
    Y[i] + (Y[b] - Y[i]) * u + tx[i] * off,
    Math.atan2(ty[i], tx[i])
  ];
}

// One shared pit box per team, with two nearby garage bays for the drivers.
function teamBoxFrac(teamIdx) {
  const n = Math.max(1, TM.length);
  const start = 0.36;
  const span  = 0.28;
  const idx = Math.max(0, Math.min(n - 1, teamIdx | 0));
  return start + (n === 1 ? 0 : idx / (n - 1)) * span;
}
function teamGarageFrac(teamIdx, garageSlot) {
  return teamBoxFrac(teamIdx) + (garageSlot === 0 ? -0.008 : 0.008);
}
function myBoxFrac() {
  if (!R || !R.me) return 0.49;
  const ti = R.me.team != null ? R.me.team : Math.max(0, TM.findIndex(tm => tm[1] === R.me.col));
  return teamBoxFrac(ti);
}

function pitAt(t) {
  const len = PPx.length;
  const idx = Math.max(0, Math.min(len - 1.001, t * (len - 1)));
  const i0 = Math.floor(idx), i1 = Math.min(i0 + 1, len - 1);
  const u = idx - i0;
  const px = PPx[i0] + (PPx[i1] - PPx[i0]) * u;
  const py = PPy[i0] + (PPy[i1] - PPy[i0]) * u;
  const dx = PPx[i1] - PPx[i0], dy = PPy[i1] - PPy[i0];
  return [px, py, Math.atan2(dy || 0, dx || 1)];
}

// Monza bypass road: distance to its centre line / is the car on it?
function bypassDist(x, y) {
  if (!BYP) return 1e9;
  let d = 1e9;
  for (let k = 0; k < BYP.pts.length - 1; k++) {
    const p = BYP.pts[k], q = BYP.pts[k + 1];
    d = Math.min(d, pointSegDist(x, y, p[0], p[1], q[0], q[1]));
  }
  return d;
}
function onBypass(m) {
  if (!BYP) return false;
  const rel = (m.pi - BYP.a + N) % N;
  if (rel > BYP.n + 10 && rel < N - 10) return false;
  return bypassDist(m.x, m.y) < BYP.hw;
}
function surfAt(m) {   // 0 grass, 1 gravel, 2 tarmac run-off
  if (onBypass(m)) return 2;
  const i = m.pi, sd = m.off >= 0 ? 1 : -1;
  return RUN_T && RUN_T[i] && RUN_S[i] === sd && Math.abs(m.off) < W / 2 + RUN_OUT ? RUN_T[i] : 0;
}
function near(m) {
  // Continuity-biased nearest sample: pure Euclidean nearest can jump across a
  // hairpin or parallel section (Baku castle, Monaco, Suzuka) and flip the car
  // onto the wrong side of the track. Prefer the local arc unless another sample
  // is clearly closer.
  const prev = ((m.pi % N) + N) % N;
  let bestScore = 1e18, bestI = prev, localQ = 1e18, localI = prev;
  for (let k = -28; k <= 28; k++) {
    const j = (prev + k + N) % N;
    const dx = m.x - X[j], dy = m.y - Y[j], q = dx * dx + dy * dy;
    // Soft arc penalty so a jump of >10 samples needs a large Euclidean gain
    const arc = Math.abs(k);
    const score = q * (1 + arc * arc * 0.0018);
    if (score < bestScore) { bestScore = score; bestI = j; }
    if (arc <= 10 && q < localQ) { localQ = q; localI = j; }
  }
  // Only accept a large arc jump when it is substantially closer than the local pick
  const arcJump = Math.min((bestI - prev + N) % N, (prev - bestI + N) % N);
  if (arcJump > 10 && localQ < 1e17) {
    const bestEucl = (m.x - X[bestI]) * (m.x - X[bestI]) + (m.y - Y[bestI]) * (m.y - Y[bestI]);
    if (bestEucl * 0.72 > localQ) bestI = localI;
  }
  m.pi = bestI;
  const dx = m.x - X[bestI], dy = m.y - Y[bestI];
  return Math.sqrt(dx * dx + dy * dy);
}

function inDRSZone(i) {
  // Available from activation point through most of the measured straight
  for (const z of DRS_ZONES) {
    const ahead = (i - z.i + N) % N;
    if (ahead < z.len) return true;
  }
  return false;
}
