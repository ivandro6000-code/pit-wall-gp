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
// Layout is in world units (not lane fractions) so the garages keep the same size however long the pit lane is.
const TEAM_PITCH = 118;      // distance between two teams' boxes along the lane (two 59-unit bays per team)
function teamBoxFrac(teamIdx) {
  const n = Math.max(1, TM.length);
  const span = (n - 1) * TEAM_PITCH / Math.max(1, PLEN);
  const idx = Math.max(0, Math.min(n - 1, teamIdx | 0));
  return 0.5 - span / 2 + (n === 1 ? 0 : idx / (n - 1)) * span;
}
function teamGarageFrac(teamIdx, garageSlot) {
  return teamBoxFrac(teamIdx) + (garageSlot === 0 ? -1 : 1) * (TEAM_PITCH / 4) / Math.max(1, PLEN);
}
// Two pit lanes: the FAST lane (next to the track) is where cars drive through; the WORKING lane
// (next to the garages) is where cars stop at their box. Lateral values are measured from the lane centre line,
// positive = towards the garages.
const PIT_LANE_OFF = 20;
const FAST_LAT = -PIT_LANE_OFF, WORK_LAT = PIT_LANE_OFF;
// ── Team garages (FP / Quali) ────────────────────────────────────────────────
// Cars are parked nose-in inside their bay, with the tyres in blankets, and drive out onto the pit lane.
const GARAGE_Y = 44;         // garage floor starts this far from the pit-lane centre line (the lane edge is at 40)
const GARAGE_DEPTH = 78;     // deep enough for a car parked nose-in (a car is ~29 units long)
const GARAGE_CAR_Y = 84;     // parked car centre, measured from the pit-lane centre line
const GARAGE_EXIT_T = 2.6;   // seconds to drive out of the bay onto the lane
const GARAGE_FWD = 30;       // units the car travels along the lane while it turns out of the bay
const garageSide = () => PS > 0 ? 1 : -1;
const smooth01 = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
const angLerp = (a, b, t) => a + (((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) * t;
// Bay width: bays are spaced evenly along the lane, so leave a small gap between neighbours
function garageW() {
  const sp = Math.min(Math.abs(teamGarageFrac(0, 1) - teamGarageFrac(0, 0)),
                      Math.abs(teamGarageFrac(1, 0) - teamGarageFrac(0, 1))) * PLEN;
  return Math.max(30, Math.min(54, sp - 6));
}
// Pose [x, y, heading] of a car leaving its bay. f0 = the bay's position along the pit lane,
// u = 0 parked nose-in … 1 rolling along the pit lane. The same path works in reverse for driving in.
function garagePose(f0, u) {
  const s = garageSide();
  const k = smooth01(u / 0.7);            // leave the bay sideways first …
  const h = smooth01((u - 0.3) / 0.7);    // … and swing round into the lane direction while pulling out
  const base = pitAt(f0 + GARAGE_FWD * smooth01(u) / Math.max(1, PLEN));
  const off = s * (WORK_LAT + (GARAGE_CAR_Y - WORK_LAT) * (1 - k));   // out of the bay, into the working lane
  return [base[0] - Math.sin(base[2]) * off, base[1] + Math.cos(base[2]) * off, base[2] - s * (Math.PI / 2) * (1 - h)];
}
function myBoxFrac() {
  if (!R || !R.me) return 0.49;
  const ti = R.me.team != null ? R.me.team : Math.max(0, TM.findIndex(tm => tm[1] === R.me.col));
  return teamBoxFrac(ti);
}

// Pit lane pose shifted sideways into one of the two lanes (lat: FAST_LAT … WORK_LAT)
function pitLaneAt(t, lat) {
  const p = pitAt(t), o = garageSide() * lat;
  return [p[0] - Math.sin(p[2]) * o, p[1] + Math.cos(p[2]) * o, p[2]];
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
