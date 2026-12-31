/* Circuit geometry builder */
// ── Build circuit geometry ────────────────────────────────────
// Remove small "squiggles": a stretch where the heading keeps flipping left/right by small amounts (the
// curvature changes sign repeatedly while never turning hard) is a wobble, not a corner. Such a stretch
// is replaced by the straight chord between its ends (or, if it also drifts more than `maxDev` sideways,
// smoothed hard instead). Genuine bends (constant-sign curvature or sharp turns) are never touched.
function straightenSquiggles(X, Y, N, maxDev) {
  const dA = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
  const hd = i => Math.atan2(Y[(i + 1) % N] - Y[i], X[(i + 1) % N] - X[i]);
  const k = new Float64Array(N);
  for (let i = 0; i < N; i++) k[i] = dA(hd((i + N - 1) % N), hd(i));
  const mark = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    let flips = 0, mx = 0, last = 0;
    for (let q = -10; q <= 10; q++) {
      const v = k[(i + q + N) % N];
      mx = Math.max(mx, Math.abs(v));
      if (Math.abs(v) > 0.004) { const sg = Math.sign(v); if (last && sg !== last) flips++; last = sg; }
    }
    if (flips >= 2 && mx < 0.06) mark[i] = 1;
  }
  // grow each wobble a little so the straight piece starts/ends on calm track
  const zone = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (mark[i]) for (let q = -6; q <= 6; q++) zone[(i + q + N) % N] = 1;
  let zones = 0, changed = 0, maxMove = 0;
  for (let s0 = 1; s0 < N - 1; s0++) {
    if (!zone[s0] || zone[s0 - 1]) continue;
    let e0 = s0; while (e0 < N - 2 && zone[e0 + 1]) e0++;
    const s = s0 - 1, e = e0 + 1;                       // fixed end points
    if (e - s < 4) continue;
    const cx = X[e] - X[s], cy = Y[e] - Y[s], cl = Math.hypot(cx, cy) || 1;
    let dev = 0, tot = 0; const cum = [0];
    for (let q = s + 1; q <= e; q++) { tot += Math.hypot(X[q] - X[q - 1], Y[q] - Y[q - 1]); cum.push(tot); }
    for (let q = s + 1; q < e; q++) dev = Math.max(dev, Math.abs((X[q] - X[s]) * cy - (Y[q] - Y[s]) * cx) / cl);
    const turn = Math.abs(dA(hd(s), hd(e)));
    zones++;
    if (dev <= maxDev && turn <= 0.12) {                // wobble around a straight line → make it straight
      for (let q = s + 1; q < e; q++) {
        const u = cum[q - s] / tot, px = X[s] + cx * u, py = Y[s] + cy * u;
        maxMove = Math.max(maxMove, Math.hypot(px - X[q], py - Y[q]));
        X[q] = px; Y[q] = py; changed++;
      }
    } else {                                            // wobble on a real bend → smooth it hard, keep the bend
      for (let pass = 0; pass < 40; pass++)
        for (let q = s + 1; q < e; q++) {
          const nx = X[q] * 0.5 + (X[q - 1] + X[q + 1]) * 0.25, ny = Y[q] * 0.5 + (Y[q - 1] + Y[q + 1]) * 0.25;
          maxMove = Math.max(maxMove, Math.hypot(nx - X[q], ny - Y[q])); X[q] = nx; Y[q] = ny; changed++;
        }
    }
  }
  return { changed, zones, maxMove };
}

// Remove small loops/curls and sharp spikes the spline can leave at tight corners.
function removeCurlsAndSpikes(X, Y, N, maxLoop) {
  const cross = (ax, ay, bx, by, cx, cy, dx, dy) => {
    const d1x = bx - ax, d1y = by - ay, d2x = dx - cx, d2y = dy - cy, den = d1x * d2y - d1y * d2x;
    if (Math.abs(den) < 1e-9) return null;
    const t = ((cx - ax) * d2y - (cy - ay) * d2x) / den, u = ((cx - ax) * d1y - (cy - ay) * d1x) / den;
    return t > 0 && t < 1 && u > 0 && u < 1 ? [ax + d1x * t, ay + d1y * t] : null;
  };
  let loops = 0;
  for (let i = 1; i < N - 3; i++) {
    for (let j = i + 2; j < Math.min(N - 2, i + maxLoop); j++) {
      const I = cross(X[i], Y[i], X[i + 1], Y[i + 1], X[j], Y[j], X[j + 1], Y[j + 1]);
      if (!I) continue;
      // path becomes  P(i) → I → P(j+1); the loop points i+1..j are re-spaced along I → P(j+1)
      const n = j - i;
      for (let q = 1; q <= n; q++) {
        const u = (q - 1) / Math.max(1, n);
        X[i + q] = I[0] + (X[j + 1] - I[0]) * u; Y[i + q] = I[1] + (Y[j + 1] - I[1]) * u;
      }
      loops++; break;
    }
  }
  const dA = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
  const hd = i => Math.atan2(Y[(i + 1) % N] - Y[i], X[(i + 1) % N] - X[i]);
  let spikes = 0;
  for (let pass = 0; pass < 6; pass++) {
    const bad = [];
    for (let i = 2; i < N - 3; i++) if (Math.abs(dA(hd(i - 1), hd(i + 2))) > 2.0) bad.push(i);
    if (!bad.length) break;
    spikes = Math.max(spikes, bad.length);
    const nx = X.slice(), ny = Y.slice();
    for (const i of bad) for (let q = -3; q <= 3; q++) {
      const k = i + q; if (k < 1 || k >= N - 1) continue;
      nx[k] = X[k] * 0.5 + (X[k - 1] + X[k + 1]) * 0.25; ny[k] = Y[k] * 0.5 + (Y[k - 1] + Y[k + 1]) * 0.25;
    }
    for (let i = 0; i < N; i++) { X[i] = nx[i]; Y[i] = ny[i]; }
  }
  return { loops, spikes };
}

// Round off jagged corners: wherever the heading changes too hard in one sample (a kink), or the turn rate
// jumps abruptly, relax only the points around that spot until the bend is a clean arc. Straights and corners
// that are already smooth are not touched. The lap is then re-spaced evenly.
function smoothCorners(X, Y, N, maxTurn, maxJump) {
  const wrap = d => Math.atan2(Math.sin(d), Math.cos(d));
  let px = X.slice(0, N), py = Y.slice(0, N), fixed = 0;
  for (let round = 0; round < 400; round++) {
    const n = px.length, k = new Float64Array(n), zone = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const a = (i + n - 1) % n, b = (i + 1) % n;
      k[i] = wrap(Math.atan2(py[b] - py[i], px[b] - px[i]) - Math.atan2(py[i] - py[a], px[i] - px[a]));
    }
    let bad = 0;
    for (let i = 0; i < n; i++) {
      if (Math.abs(k[i]) <= maxTurn && Math.abs(k[i] - k[(i + n - 1) % n]) <= maxJump) continue;
      bad++;
      for (let q = -8; q <= 8; q++) zone[(i + q + n) % n] = 1;
    }
    if (!bad) break;
    fixed = Math.max(fixed, bad);
    // two passes, inwards then slightly back out, so hairpins keep their length instead of being cut short
    const marked = [];
    for (let i = 0; i < n; i++) if (zone[i]) marked.push(i);
    for (let rep = 0; rep < 24; rep++) for (const w of [0.5, -0.52]) {
      const ox = px.slice(), oy = py.slice();
      for (const i of marked) {
        const a = (i + n - 1) % n, b = (i + 1) % n;
        px[i] = ox[i] + w * ((ox[a] + ox[b]) / 2 - ox[i]); py[i] = oy[i] + w * ((oy[a] + oy[b]) / 2 - oy[i]);
      }
    }
    // re-space evenly (keeps point 0, the start line, at the start of the lap)
    const cum = [0];
    for (let i = 1; i <= n; i++) cum.push(cum[i - 1] + Math.hypot(px[i % n] - px[i - 1], py[i % n] - py[i - 1]));
    const len = cum[n], m = Math.round(len / ST), rx = [], ry = [];
    for (let q = 0, j = 0; q < m; q++) {
      const t = q * len / m;
      while (cum[j + 1] < t) j++;
      const u = (t - cum[j]) / (cum[j + 1] - cum[j] || 1);
      rx.push(px[j] + (px[(j + 1) % n] - px[j]) * u); ry.push(py[j] + (py[(j + 1) % n] - py[j]) * u);
    }
    px = rx; py = ry;
  }
  let len = 0;
  for (let i = 0; i < px.length; i++) len += Math.hypot(px[(i + 1) % px.length] - px[i], py[(i + 1) % py.length] - py[i]);
  return { X: px, Y: py, N: px.length, L: len, fixed };
}

function build(ci) {
  BYP = null;
  // Per-track top speed from real F1 speed traps (game units)
  VT = Math.round((TRACK_TOP_KMH[ci] || 340) / SPEED_KMH_PER_UNIT);
  const [, sd, ro, as, sc] = C[ci];
  const targetLength = TRACK_LENGTH_KM[ci] * 1000 * UM * TRACK_LENGTH_FACTOR * (ci === 16 ? 1.3 : 1);
  let s = sd * 977 + 13;
  const r = () => (s = s * 16807 % 2147483647) / 2147483647, D = [];
  let n = 13, P = [];

  for (let k = 0; k < n; k++) {
    const a = (k + r() * .3 - .15) / n * 6.2832;
    const q = 1 + ro * .85 * (r() * 2 - 1);
    P.push([Math.cos(a) * q * as, Math.sin(a) * q]);
  }
  if (G[ci]) { P = geo(G[ci]); n = P.length; }
  else if (M[ci]) { P = M[ci]; n = P.length; }
  if (ci === 27) P = [P[0], ...P.slice(1).reverse()]; // Philadelphia runs the other way round

  for (let k = 0; k < n; k++) {
    const a = P[(k + n - 1) % n], b = P[k], c = P[(k + 1) % n], d = P[(k + 2) % n];
    for (let u = 0; u < 40; u++) {
      const t = u / 40, t2 = t * t, t3 = t2 * t;
      D.push([0, 1].map(j =>
        .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 +
              (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)
      ));
    }
  }

  const m = D.length;
  let cum = [0];
  for (let i = 1; i <= m; i++) {
    const p = D[i - 1], q = D[i % m];
    cum[i] = cum[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1]);
  }
  // If two non-adjacent sides of the track are too close, nudge the geometry apart
  // so walls / run-off don't overlap. Works on the dense centre-line before final scale.
  // (Original mild GPS push restored – stronger push warped Monaco / street layouts.
  //  Corner driving fixes live in near() + perpendicular wall collision instead.)
  {
    const f0 = targetLength / cum[m];
    // Required centre-line separation between non-adjacent parts of the lap: both asphalt strips plus room
    // for a barrier between them (world units, converted to the unscaled spline space).
    const wTrack = ((ci === 4 || ci === 5 || ci === 7 || ci === 16 || ci === 17 || ci === 21) ? 10.5 : 13) * UM;
    const minGap = (wTrack + 110) / f0;
    const arcSkip = 2400 / f0;               // parts of the lap closer than this along the track are neighbours
    const SM = 10;                           // force smoothing half-window (points) → no jagged spikes
    const maxStep = minGap * 0.06;           // never move a point more than this per iteration
    if (ci !== 2) {                          // Suzuka's figure-8 cross-over is real – leave it alone
      for (let it = 0; it < 60; it++) {
        cum = [0];
        for (let i = 1; i <= m; i++) {
          const p = D[i - 1], q = D[i % m];
          cum[i] = cum[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1]);
        }
        const tot = cum[m];
        let fx = new Float64Array(m), fy = new Float64Array(m), worst = 0;
        for (let i = 0; i < m; i++) {
          for (let j = i + 1; j < m; j++) {
            const arc = Math.abs(cum[j] - cum[i]);
            if (Math.min(arc, tot - arc) < arcSkip) continue;
            const dx = D[j][0] - D[i][0], dy = D[j][1] - D[i][1];
            const dist = Math.hypot(dx, dy);
            if (dist >= minGap) continue;
            worst = Math.max(worst, minGap - dist);
            const ux = dist > 1e-6 ? dx / dist : 1, uy = dist > 1e-6 ? dy / dist : 0;
            const push = (minGap - dist) * 0.5;
            fx[i] -= ux * push; fy[i] -= uy * push;
            fx[j] += ux * push; fy[j] += uy * push;
          }
        }
        if (worst < minGap * 0.04) break;        // clear enough
        // smooth the force field along the lap (circular, two box passes ≈ triangular kernel)
        for (let pass = 0; pass < 2; pass++) {
          const nfx = new Float64Array(m), nfy = new Float64Array(m);
          for (let i = 0; i < m; i++) {
            let sx = 0, sy = 0;
            for (let k = -SM; k <= SM; k++) { const q = (i + k + m) % m; sx += fx[q]; sy += fy[q]; }
            nfx[i] = sx / (2 * SM + 1); nfy[i] = sy / (2 * SM + 1);
          }
          fx = nfx; fy = nfy;
        }
        for (let i = 0; i < m; i++) {
          const mag = Math.hypot(fx[i], fy[i]);
          const k = mag > maxStep ? maxStep / mag : 1;
          D[i][0] += fx[i] * k; D[i][1] += fy[i] * k;
        }
        const tmp = D.map(p => p.slice());       // one light fairing pass
        for (let i = 0; i < m; i++) {
          const a_ = tmp[(i + m - 1) % m], b_ = tmp[i], c_ = tmp[(i + 1) % m];
          D[i][0] = b_[0] * 0.8 + (a_[0] + c_[0]) * 0.1;
          D[i][1] = b_[1] * 0.8 + (a_[1] + c_[1]) * 0.1;
        }
      }
    }
    // Final cum after any geometry changes
    cum = [0];
    for (let i = 1; i <= m; i++) {
      const p = D[i - 1], q = D[i % m];
      cum[i] = cum[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1]);
    }
  }
  // ── Real-world circuit character (width, runoff, surface, kerbs) ──
  // Street circuits: narrow, walls close. Permanent: wider + gravel/grass runoff.
  const STREET_IDS = {4:1, 5:1, 7:1, 16:1, 17:1, 21:1, 27:1}; // Jeddah, Miami, Monaco, Baku, Singapore, Las Vegas
  IS_STREET = !!STREET_IDS[ci];
  // Night races (floodlights) – real F1 calendar
  const NIGHT_IDS = {3:1, 4:1, 17:1, 21:1, 22:1, 23:1}; // Bahrain, Jeddah, Singapore, Las Vegas, Qatar, Abu Dhabi
  IS_NIGHT = !!NIGHT_IDS[ci];
  // Desert / sand runoff (Middle East + Jeddah)
  const SAND_IDS = {3:1, 4:1, 22:1, 23:1};
  IS_SAND = !!SAND_IDS[ci];
  // Forest / park circuits (darker grass, tree-lined)
  const PARK_IDS = {0:1, 6:1, 9:1, 12:1, 15:1, 20:1}; // Albert Park, Imola, Canada, Spa, Monza, Interlagos
  IS_PARK = !!PARK_IDS[ci];
  // High-speed power tracks (long straights – Monza, Spa, Baku, Mexico, Vegas)
  const POWER_IDS = {12:1, 15:1, 16:1, 19:1, 21:1};
  IS_POWER = !!POWER_IDS[ci];

  // Real F1 track widths are ~12–15 m permanent, ~10–12 m street
  W = (IS_STREET ? 10.8 : (IS_POWER ? 14.2 : 13.2)) * UM;

  // Kerb colours matching real circuits (FIA / national schemes)
  // [base, stripe]
  const CURB_SPEC = {
    0:  ['#c8102e', '#ffcd00'], // Australia – red / gold
    1:  ['#de2910', '#ffde00'], // China – red / yellow
    2:  ['#bc002d', '#ffffff'], // Japan – red / white
    3:  ['#ce1126', '#ffffff'], // Bahrain – red / white
    4:  ['#006c35', '#ffffff'], // Jeddah – green / white
    5:  ['#e10600', '#ffffff'], // Miami – red / white
    6:  ['#009246', '#ffffff'], // Imola – green / white
    7:  ['#e10600', '#ffffff'], // Monaco – red / white
    8:  ['#c41e3a', '#e8c20a'], // Spain – red / yellow
    9:  ['#ff0000', '#ffffff'], // Canada – red / white
    10: ['#ed1c24', '#ffffff'], // Austria – red / white
    11: ['#012169', '#ffffff'], // Silverstone – blue / white
    12: ['#c41e3a', '#e8c20a'], // Spa – red / yellow
    13: ['#ce1126', '#ffffff'], // Hungary – red / white
    14: ['#ff6600', '#ffffff'], // Zandvoort – orange / white
    15: ['#c41e3a', '#009246'], // Monza – red / green
    16: ['#00b5e2', '#ffffff'], // Baku – blue / white
    17: ['#e10600', '#ffffff'], // Singapore – red / white
    18: ['#002868', '#ffffff'], // Austin – blue / white
    19: ['#006847', '#ce1126'], // Mexico – green / red
    20: ['#009c3b', '#ffdf00'], // Brazil – green / yellow
    21: ['#c5b358', '#000000'], // Las Vegas – gold / black
    22: ['#8a1538', '#ffffff'], // Qatar – maroon / white
    23: ['#000000', '#ffffff'], // Abu Dhabi – black / white
    24: ['#006600', '#ff0000'], // Portimão – green / red
    25: ['#e30a17', '#ffffff'], // Istanbul – red / white
    26: ['#000000', '#dd0000'], // Hockenheim – black / red
    27: ['#004c54', '#ffffff'], // Philadelphia – midnight green / white
    28: ['#c60b1e', '#ffc400'], // Madrid – red / gold
    29: ['#010066', '#ffffff']  // Sepang – blue / white
  };
  const cc = CURB_SPEC[ci] || ['#d22', '#ffffff'];
  CURB_A = cc[0]; CURB_B = cc[1];

  // Barrier / runoff layout – closer to real FIA grades
  // Street: TEC walls tight. Permanent: wide runoff, gravel or grass beyond.
  if (IS_STREET) {
    WALL_IN = 24; WALL_OUT = 34; TYRE_ROWS = [20];
    RUN_IN = 3; RUN_OUT = 28; KERB_W = 6;
  } else if (ci === 14) {
    // Zandvoort – tight banking, limited runoff
    WALL_IN = 48; WALL_OUT = 58; TYRE_ROWS = [42, 36];
    RUN_IN = 3; RUN_OUT = 50; KERB_W = 11;
  } else if (ci === 7) {
    // Monaco already street – kept above
    WALL_IN = 22; WALL_OUT = 30; TYRE_ROWS = [18];
    RUN_IN = 2; RUN_OUT = 22; KERB_W = 5;
  } else if (IS_POWER) {
    // Monza / Spa / Baku – long runoff on the outside of fast corners
    WALL_IN = 100; WALL_OUT = 110; TYRE_ROWS = [95, 86];
    RUN_IN = 5; RUN_OUT = 100; KERB_W = 13;
  } else {
    WALL_IN = 88; WALL_OUT = 96; TYRE_ROWS = [82, 74];
    RUN_IN = 4; RUN_OUT = 88; KERB_W = 12;
  }

  // Keep the real-world track width while shortening the layout to 80% of real lap length.
  let f = targetLength / cum[m];
  cum = cum.map(v => v * f);
  L = cum[m]; N = Math.round(L / ST); step = L / N;

  X = []; Y = [];
  let j = 0;
  for (let k = 0; k < N; k++) {
    const t = k * step;
    while (cum[j + 1] < t) j++;
    const u = (t - cum[j]) / (cum[j + 1] - cum[j]);
    const p = D[j], q = D[(j + 1) % m];
    X.push((p[0] + (q[0] - p[0]) * u) * f);
    Y.push((p[1] + (q[1] - p[1]) * u) * f);
  }

  const closeDist = Math.hypot(X[N-1] - X[0], Y[N-1] - Y[0]);
  if (closeDist > step * 2) {
    X[N-1] = X[0];
    Y[N-1] = Y[0];
  }

  CURLS = removeCurlsAndSpikes(X, Y, N, 45);
  STRAIGHTEN = straightenSquiggles(X, Y, N, STRAIGHTEN_MAX_DEV);
  SMOOTH = smoothCorners(X, Y, N, CORNER_MAX_TURN, CORNER_MAX_JUMP);
  ({ X, Y, N, L } = SMOOTH); step = L / N;

  tx = []; ty = [];
  for (let i = 0; i < N; i++) {
    const a = (i + N - 1) % N, b = (i + 1) % N;
    let dx = X[b] - X[a], dy = Y[b] - Y[a];
    if (i === 0) {
      dx = X[1] - X[N-1];
      dy = Y[1] - Y[N-1];
    }
    const h = Math.hypot(dx, dy) || 1;
    tx.push(dx / h); ty.push(dy / h);
  }

  V = [];
  for (let i = 0; i < N; i++) {
    const a = (i + N - 4) % N, b = (i + 4) % N;
    const an = Math.abs(Math.atan2(tx[a] * ty[b] - ty[a] * tx[b], tx[a] * tx[b] + ty[a] * ty[b]));
    const k = an / (8 * step);
    V.push(Math.max(80 * GAME_SPEED_FACTOR,
      Math.min(VT, Math.sqrt(300 / Math.max(k, 1e-6)) * GAME_SPEED_FACTOR)));
  }
  VRAW = V.slice(); // pure corner speed from curvature (camera uses it to spot upcoming corners)
  CAMLO = VRAW.slice().sort((a, b) => a - b)[Math.floor(N * .05)]; // this circuit's slow-corner speed (5th percentile)
  // Speed envelope uses ~2 s full-brake stops (matches BRAKE.low/aero). 2*a ≈ 500 → a ≈ 250 u/s².
  for (let i = 2 * N - 1; i >= 0; i--) {
    const a = i % N, b = (a + 1) % N;
    V[a] = Math.min(V[a], Math.sqrt(V[b] * V[b] + 500 * GAME_SPEED_FACTOR * GAME_SPEED_FACTOR * step));
  }
  for (let i = 0; i < 2 * N; i++) {
    const a = i % N, b = (a + 1) % N;
    V[b] = Math.min(V[b], Math.sqrt(V[a] * V[a] + 380 * GAME_SPEED_FACTOR * GAME_SPEED_FACTOR * step));
  }

  // Racing line for the AI: outside on entry, apex on the inside, outside again on exit.
  // Offset along the track normal; positive curvature (cr > 0) has its apex on the +normal side.
  RLINE = new Float32Array(N);
  {
    const I = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const a = (i + N - 4) % N, b = (i + 4) % N;
      I[i] = Math.max(-1, Math.min(1, (tx[a] * ty[b] - ty[a] * tx[b]) / 0.30));
    }
    const lim = W / 2 - 22;
    for (let i = 0; i < N; i++) {
      let ah = 0, bk = 0;
      for (let k = 4; k <= 16; k++) { ah += I[(i + k) % N]; bk += I[(i - k + N) % N]; }
      ah /= 13; bk /= 13;
      const own = I[i], out = -(ah * 0.9 + bk * 0.6);
      RLINE[i] = lim * Math.max(-1, Math.min(1, own * 0.95 + out * (1 - Math.abs(own))));
    }
    for (let p = 0; p < 4; p++) {
      const T = RLINE.slice();
      for (let i = 0; i < N; i++)
        RLINE[i] = .1 * T[(i + N - 2) % N] + .2 * T[(i + N - 1) % N] + .4 * T[i] + .2 * T[(i + 1) % N] + .1 * T[(i + 2) % N];
    }
  }

  WALL_SEGMENTS = []; // barriers are a distance band around the centre-line (see collision code)

  // Paved run-off on the OUTSIDE of corners (2 = tarmac)
  // Street circuits get a modest apron; desert street tracks (Jeddah etc.) get sand traps.
  // Famous zones (Baku T1, Monaco T1) are expanded further after the LIM setup.
  RUN_T = new Uint8Array(N); RUN_S = new Int8Array(N); RPG = new Path2D(); RPT = new Path2D();
  if (W >= 78 || IS_SAND) {
    for (let i = 0; i < N; i++) {
      const a = (i + N - 4) % N, b = (i + 4) % N, cr = tx[a] * ty[b] - ty[a] * tx[b];
      // Mark corners for paved run-off (street circuits get a slightly lower threshold so
      // famous tight corners still receive a visible asphalt apron)
      const thr = IS_SAND ? 0.12 : (IS_STREET ? 0.11 : 0.15);
      if (Math.abs(cr) > thr) {
        RUN_S[i] = cr > 0 ? -1 : 1;
        RUN_T[i] = 2;
      }
    }
    // Extend each run-off zone a few samples either side of the corner (only into empty samples)
    { const T0 = RUN_T.slice(), S0 = RUN_S.slice();
      for (let i = 0; i < N; i++) {
        if (!T0[i]) continue;
        for (let k = -7; k <= 7; k++) {
          const j = (i + k + N) % N;
          if (!T0[j] && !RUN_T[j]) { RUN_T[j] = T0[i]; RUN_S[j] = S0[i]; }
        }
      }
    }
    // Classic permanent circuits get gravel traps, the others paved run-off. Street circuits stay paved.
    if (!IS_STREET) for (let i = 0; i < N; i++) if (RUN_T[i]) RUN_T[i] = [0, 2, 6, 9, 10, 11, 12, 13, 14, 15, 20, 24, 29].includes(ci) ? 1 : 2;
    let prev = -1;
    for (let i = 0; i < N; i++) {
      const ty_ = RUN_T[i];
      if (!ty_) { prev = -1; continue; }
      // Sand traps sit a bit further out on desert street tracks so walls stay tight
      const depth = (RUN_IN + RUN_OUT) / 2;
      const o = RUN_S[i] * (W / 2 + depth), P = ty_ === 1 ? RPG : RPT, px = X[i] - ty[i] * o, py = Y[i] + tx[i] * o;
      if (prev === i - 1 && RUN_T[i - 1] === ty_ && RUN_S[i - 1] === RUN_S[i]) P.lineTo(px, py); else P.moveTo(px, py);
      prev = i;
    }
  }

  // Tyre barriers: stacked tyre walls on the outside of corners, just inside the barrier
  TYRE_S = new Int8Array(N); TYRE_PTS = [];
  for (let i = 0; i < N; i++) {
    const a2 = (i + N - 4) % N, b2 = (i + 4) % N, cr = tx[a2] * ty[b2] - ty[a2] * tx[b2];
    if (Math.abs(cr) > 0.2) { const sd = cr > 0 ? -1 : 1; for (let k = -3; k <= 3; k++) TYRE_S[(i + k + N) % N] = sd; }
  }
  { let acc = 0;
    for (let i = 0; i < N; i++) {
      if (!TYRE_S[i]) continue;
      acc += ST; if (acc < 11) continue; acc = 0;
      for (let row = 0; row < TYRE_ROWS.length; row++) {
        const o = TYRE_S[i] * (W / 2 + TYRE_ROWS[row]);
        TYRE_PTS.push([X[i] - ty[i] * o, Y[i] + tx[i] * o, (i + row) % 3]);
      }
    }
  }

  // Car-centre limit per sample and side: the car body (CAR_HW) stops at the wall face,
  // or at the inner face of the tyre stack where there is one. Eased so it never jumps.
  {
    const plain = WALL_IN - CAR_HW;
    const tyre = Math.min(...TYRE_ROWS) - TYRE_R - CAR_HW;
    LIM_N = new Float32Array(N).fill(plain); LIM_P = new Float32Array(N).fill(plain);
    for (let i = 0; i < N; i++) if (TYRE_S[i]) (TYRE_S[i] > 0 ? LIM_P : LIM_N)[i] = tyre;
    for (const A of [LIM_N, LIM_P]) for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < N; i++) A[i] = Math.min(A[i], A[(i + N - 1) % N] + 4);
      for (let i = N - 1; i >= 0; i--) A[i] = Math.min(A[i], A[(i + 1) % N] + 4);
    }
  }

  // Famous multi-path runoff zones.
  // Baku T1: large asphalt runoff.
  // Monza T1 (Prima Variante): historically three asphalt roads –
  //   1) proper right-left racing line through the chicane
  //   2) straight-on escape road
  //   3) intermediate cut across the second part of the chicane
  // Open a wide continuous asphalt zone + push walls so all three are usable.
  if (ci === 15 || ci === 16) {
    // Locate the first strong corner / chicane in the opening portion of the lap
    let bestI = 0, bestCr = 0;
    const limScan = Math.floor(N * (ci === 15 ? 0.20 : 0.12));
    for (let i = 8; i < limScan; i++) {
      const a = (i + N - 4) % N, b = (i + 4) % N;
      const cr = Math.abs(tx[a] * ty[b] - ty[a] * tx[b]);
      if (cr > bestCr) { bestCr = cr; bestI = i; }
    }
    if (bestCr > 0.07) {
      const a0 = (bestI + N - 4) % N, b0 = (bestI + 4) % N;
      const outside = (tx[a0] * ty[b0] - ty[a0] * tx[b0]) > 0 ? -1 : 1;

      if (ci === 15) {
        // MONZA – three roads: racing line + straight-on escape + intermediate cut
        // Extend well back into the braking zone and past the exit of the chicane
        const halfW = 34;
        for (let k = -halfW; k <= halfW; k++) {
          const i = (bestI + k + N) % N;
          RUN_T[i] = 2;
          RUN_S[i] = outside;           // deep apron on the outside (escape road)
          const deep = 70;              // deep enough for the classic straight-on escape
          const shallow = 30;           // room for the intermediate cut / aggressive line
          if (outside > 0) {
            LIM_P[i] = Math.max(LIM_P[i], WALL_IN - CAR_HW + deep);
            LIM_N[i] = Math.max(LIM_N[i], WALL_IN - CAR_HW + shallow);
          } else {
            LIM_N[i] = Math.max(LIM_N[i], WALL_IN - CAR_HW + deep);
            LIM_P[i] = Math.max(LIM_P[i], WALL_IN - CAR_HW + shallow);
          }
        }
      } else {
        // BAKU T1 – classic large square asphalt runoff (wide, deep, nearly rectangular apron)
        // Extend well into the braking zone and past the apex so the paved zone reads as a
        // broad square escape area rather than a thin curved strip.
        const halfW = 28;
        for (let k = -halfW; k <= halfW; k++) {
          const i = (bestI + k + N) % N;
          RUN_T[i] = 2;
          RUN_S[i] = outside;
          // Depth varies: deepest at the apex (square “pad”), slightly less at the ends
          const t = 1 - Math.abs(k) / halfW;
          const extra = 48 + Math.round(t * t * 38); // up to ~86 units deep at centre
          if (outside > 0) LIM_P[i] = Math.max(LIM_P[i], WALL_IN - CAR_HW + extra);
          else             LIM_N[i] = Math.max(LIM_N[i], WALL_IN - CAR_HW + extra);
        }
        // Also open a modest apron on the inside so the square reads cleanly from both sides
        const halfIn = 12;
        for (let k = -halfIn; k <= halfIn; k++) {
          const i = (bestI + k + N) % N;
          const extraIn = 18;
          if (outside > 0) LIM_N[i] = Math.max(LIM_N[i], WALL_IN - CAR_HW + extraIn);
          else             LIM_P[i] = Math.max(LIM_P[i], WALL_IN - CAR_HW + extraIn);
        }
      }

      // Smooth LIM transitions so the wall doesn't jump
      for (const A of [LIM_N, LIM_P]) {
        for (let pass = 0; pass < 3; pass++) {
          for (let i = 0; i < N; i++) A[i] = Math.min(A[i], A[(i + N - 1) % N] + 3);
          for (let i = N - 1; i >= 0; i--) A[i] = Math.min(A[i], A[(i + 1) % N] + 3);
        }
      }
      // Rebuild paved-runoff path so the visual apron covers the expanded zone
      RPT = new Path2D();
      let prev = -1;
      const depthBoost = ci === 15 ? 40 : 48; // Baku T1 gets a deep visual square pad
      for (let i = 0; i < N; i++) {
        const ty_ = RUN_T[i];
        if (!ty_) { prev = -1; continue; }
        const depth = (RUN_IN + RUN_OUT) / 2 + depthBoost;
        const o = RUN_S[i] * (W / 2 + depth);
        const px = X[i] - ty[i] * o, py = Y[i] + tx[i] * o;
        if (prev === i - 1 && RUN_T[i - 1] === ty_ && RUN_S[i - 1] === RUN_S[i]) RPT.lineTo(px, py);
        else RPT.moveTo(px, py);
        prev = i;
      }

      // MONZA – 2nd road: a dedicated bypass that skips the WHOLE first chicane (Variante del Rettifilo).
      // The LONG escape road: it leaves the track in the braking zone on the outside of turn 1, runs straight on past
      // BOTH parts of the chicane (smooth cubic, tangent to the track at both ends) and rejoins after the exit. Surface = tarmac, speed limited (see BYPASS_MAX_SPEED).
      if (ci === 15) {
        const a = (bestI - 18 + N) % N, b = (bestI + 44 + N) % N;
        const Ax = X[a], Ay = Y[a], Bx = X[b], By = Y[b];
        const k = Math.hypot(Bx - Ax, By - Ay) * 0.34;
        const c1x = Ax + tx[a] * k, c1y = Ay + ty[a] * k, c2x = Bx - tx[b] * k, c2y = By - ty[b] * k;
        const SEG = 120, pts = [];
        for (let u = 0; u <= SEG; u++) {
          const t = u / SEG, v = 1 - t;
          pts.push([
            v * v * v * Ax + 3 * v * v * t * c1x + 3 * v * t * t * c2x + t * t * t * Bx,
            v * v * v * Ay + 3 * v * v * t * c1y + 3 * v * t * t * c2y + t * t * t * By
          ]);
        }
        BYP = { a, b, n: (b - a + N) % N, pts, hw: W * 0.34 };
        // Make room for the road: raise the car-centre limit on the side where the road lies, per nearest sample.
        for (const p of pts) {
          let jn = a, bd = 1e18;
          for (let q = -10; q <= BYP.n + 10; q++) {
            const j = (a + q + N) % N, d2 = (p[0] - X[j]) ** 2 + (p[1] - Y[j]) ** 2;
            if (d2 < bd) { bd = d2; jn = j; }
          }
          for (let dj = -3; dj <= 3; dj++) {
            const j = (jn + dj + N) % N;
            const off = (p[0] - X[j]) * -ty[j] + (p[1] - Y[j]) * tx[j];
            const need = Math.abs(off) + BYP.hw + 8 - W / 2;
            const A = off >= 0 ? LIM_P : LIM_N;
            if (need > A[j]) A[j] = need;
          }
        }
      }
    }
  }

  // Zandvoort (ci 14): banked corners have walls tight against the top of the banking.
  // Real circuit (Tarzan, Hugenholtz, Arie Luyendyk) places concrete walls immediately
  // outside the raised outer edge – little to no runoff on the steepest banks.
  if (ci === 14) {
    // Find the strongest banked corners (high curvature) and pull the outside wall in.
    const tight = 18; // car-centre limit from track edge – wall sits near the banking crest
    for (let i = 0; i < N; i++) {
      const a = (i + N - 5) % N, b = (i + 5) % N;
      const cr = tx[a] * ty[b] - ty[a] * tx[b];
      if (Math.abs(cr) < 0.18) continue; // only the real banked turns
      const outside = cr > 0 ? -1 : 1;
      // Apply over a short arc so the wall follows the banking
      for (let k = -6; k <= 6; k++) {
        const j = (i + k + N) % N;
        if (outside > 0) LIM_P[j] = Math.min(LIM_P[j], tight);
        else             LIM_N[j] = Math.min(LIM_N[j], tight);
        // Tyre stacks sit just inside that tight wall
        TYRE_S[j] = outside;
      }
    }
    // Smooth the tightened limits so cars do not hit an abrupt step
    for (const A of [LIM_N, LIM_P]) {
      for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < N; i++) A[i] = Math.min(A[i], A[(i + N - 1) % N] + 2.5);
        for (let i = N - 1; i >= 0; i--) A[i] = Math.min(A[i], A[(i + 1) % N] + 2.5);
      }
    }
    // Rebuild tyre points so stacks appear on the banked outside
    TYRE_PTS = [];
    { let acc = 0;
      for (let i = 0; i < N; i++) {
        if (!TYRE_S[i]) continue;
        acc += ST; if (acc < 9) continue; acc = 0;
        // Place tyres closer to the track (top of banking)
        const rows = [14, 9];
        for (let row = 0; row < rows.length; row++) {
          const o = TYRE_S[i] * (W / 2 + rows[row]);
          TYRE_PTS.push([X[i] - ty[i] * o, Y[i] + tx[i] * o, (i + row) % 3]);
        }
      }
    }
  }

  // ── Extra real-layout touches for iconic permanent circuits ──
  if (ci === 12) {
    // Spa: tight outside wall through the high-curvature complex (Eau Rouge / Raidillon feel)
    for (let i = 0; i < N; i++) {
      const a = (i + N - 6) % N, b = (i + 6) % N;
      const cr = tx[a] * ty[b] - ty[a] * tx[b];
      if (Math.abs(cr) < 0.22) continue;
      const outside = cr > 0 ? 1 : -1;
      for (let k = -6; k <= 6; k++) {
        const j = (i + k + N) % N;
        if (outside > 0) LIM_P[j] = Math.min(LIM_P[j], 28);
        else LIM_N[j] = Math.min(LIM_N[j], 28);
      }
    }
  }
  if (ci === 11) {
    // Silverstone: deep runoff on fast corners
    for (let i = 0; i < N; i++) {
      const a = (i + N - 5) % N, b = (i + 5) % N;
      const cr = tx[a] * ty[b] - ty[a] * tx[b];
      if (Math.abs(cr) < 0.10) continue;
      const outside = cr > 0 ? 1 : -1;
      for (let k = -3; k <= 3; k++) {
        const j = (i + k + N) % N;
        if (outside > 0) LIM_P[j] = Math.max(LIM_P[j], WALL_IN - CAR_HW + 18);
        else LIM_N[j] = Math.max(LIM_N[j], WALL_IN - CAR_HW + 18);
      }
    }
  }
  if (ci === 20) {
    // Interlagos: slightly tighter mid-corner barriers
    for (let i = 0; i < N; i++) {
      const a = (i + N - 4) % N, b = (i + 4) % N;
      const cr = tx[a] * ty[b] - ty[a] * tx[b];
      if (Math.abs(cr) < 0.14) continue;
      const outside = cr > 0 ? 1 : -1;
      for (let k = -2; k <= 2; k++) {
        const j = (i + k + N) % N;
        if (outside > 0) LIM_P[j] = Math.min(LIM_P[j], 36);
        else LIM_N[j] = Math.min(LIM_N[j], 36);
      }
    }
  }
  if (ci === -1) {
    // Paul Ricard: deep blue-runoff style pads on the outside of corners
    for (let i = 0; i < N; i++) {
      const a = (i + N - 5) % N, b = (i + 5) % N;
      const cr = tx[a] * ty[b] - ty[a] * tx[b];
      if (Math.abs(cr) < 0.08) continue;
      const outside = cr > 0 ? 1 : -1;
      for (let k = -4; k <= 4; k++) {
        const j = (i + k + N) % N;
        RUN_T[j] = 1;
        RUN_S[j] = outside > 0 ? 1 : -1;
        if (outside > 0) LIM_P[j] = Math.max(LIM_P[j], WALL_IN - CAR_HW + 30);
        else LIM_N[j] = Math.max(LIM_N[j], WALL_IN - CAR_HW + 30);
      }
    }
  }

  const pitStart = -PN, pitEnd = PN;
  const pitOffset = W / 2 + 62;
  const blendIn = 16, blendOut = 16;
  { const clr = [0, 0];
    [1, -1].forEach((sd, k) => {
      let mn = 1e18;
      for (let q = -PN; q <= PN; q += 4) {
        const i = (q + N) % N, px = X[i] - ty[i] * pitOffset * sd, py = Y[i] + tx[i] * pitOffset * sd;
        for (let j = 0; j < N; j += 2) {
          if (Math.min((j - i + N) % N, (i - j + N) % N) < PN + 40) continue;
          mn = Math.min(mn, Math.hypot(px - X[j], py - Y[j]));
        }
      }
      clr[k] = mn;
    });
    PS = ci === 27 ? -1 : clr[1] > clr[0] ? -1 : 1; // Philadelphia: pits on the north side, as on its map
  }

  PPx = []; PPy = [];
  for (let q = pitStart; q <= pitEnd; q++) {
    const i = (q + N) % N;
    let o;
    if (q < pitStart + blendIn) {
      const t = (q - pitStart) / blendIn;
      o = (W / 2 + 10) + (pitOffset - W / 2 - 10) * t;
    } else if (q > pitEnd - blendOut) {
      const t = (pitEnd - q) / blendOut;
      o = (W / 2 + 10) + (pitOffset - W / 2 - 10) * t;
    } else {
      o = pitOffset;
    }
    PPx.push(X[i] - ty[i] * o * PS);
    PPy.push(Y[i] + tx[i] * o * PS);
  }
  PLEN = 0;
  for (let k = 1; k < PPx.length; k++) PLEN += Math.hypot(PPx[k] - PPx[k - 1], PPy[k] - PPy[k - 1]);
  PIT_BOX_IDX = Math.floor(PPx.length * 0.45);

  tp = new Path2D();
  X.forEach((x, i) => i ? tp.lineTo(x, Y[i]) : tp.moveTo(x, Y[0]));
  tp.closePath();

  pp = new Path2D();
  PPx.forEach((x, i) => i ? pp.lineTo(x, PPy[i]) : pp.moveTo(x, PPy[0]));

  bb = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)];

  // DRS: official-style zone counts & preferred activation fractions (lap progress),
  // snapped onto the longest real straights of the generated layout.
  // Sources: FIA circuit maps / event notes 2024–2026 (activation ≈ start of each zone).
  // Index matches C[] circuit list.
  const DRS_SPEC = [
    // 0 Australia – Albert Park (4 zones)
    [0.02, 0.22, 0.48, 0.78],
    // 1 China – Shanghai (2)
    [0.02, 0.55],
    // 2 Japan – Suzuka (1)
    [0.95],
    // 3 Bahrain – Sakhir (3)
    [0.02, 0.35, 0.72],
    // 4 Saudi – Jeddah (3)
    [0.02, 0.38, 0.72],
    // 5 USA – Miami (3)
    [0.02, 0.42, 0.78],
    // 6 Italy – Imola (2)
    [0.02, 0.55],
    // 7 Monaco (1)
    [0.95],
    // 8 Spain – Barcelona (2)
    [0.02, 0.55],
    // 9 Canada – Montréal (2)
    [0.02, 0.55],
    // 10 Austria – Red Bull Ring (3)
    [0.02, 0.35, 0.72],
    // 11 Britain – Silverstone (2)
    [0.02, 0.55],
    // 12 Belgium – Spa (2)
    [0.02, 0.48],
    // 13 Hungary – Hungaroring (2)
    [0.02, 0.55],
    // 14 Netherlands – Zandvoort (2)
    [0.02, 0.55],
    // 15 Italy – Monza (2)
    [0.02, 0.48],
    // 16 Azerbaijan – Baku (2)
    [0.02, 0.55],
    // 17 Singapore – Marina Bay (4)
    [0.12, 0.38, 0.58, 0.88],
    // 18 USA – Austin COTA (2)
    [0.02, 0.55],
    // 19 Mexico – Mexico City (3)
    [0.02, 0.40, 0.72],
    // 20 Brazil – Interlagos (2)
    [0.02, 0.55],
    // 21 USA – Las Vegas (2)
    [0.18, 0.72],
    // 22 Qatar – Lusail (1 primary + short secondary → 2 for gameplay, main is start/finish)
    [0.02, 0.55],
    // 23 UAE – Yas Marina (2)
    [0.02, 0.55],
    // 24 Portugal – Portimão (2)
    [0.02, 0.55],
    // 25 Turkey – Istanbul Park (2)
    [0.02, 0.55],
    // 26 Germany – Hockenheim (2)
    [0.02, 0.50],
    // 27 France – Paul Ricard (2)
    [0.02, 0.55],
    // 28 Spain – Madrid (2)
    [0.02, 0.55],
    // 29 Malaysia – Sepang (2)
    [0.02, 0.55]
  ];
  // Measure how far each sample runs as a usable DRS straight
  const straightRun = new Int16Array(N);
  const straightScore = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    if (V[i] < VT * 0.78) { straightRun[i] = 0; straightScore[i] = 0; continue; }
    let run = 0, minV = V[i];
    // Look further ahead so long straights (Monza, Jeddah, Baku…) become long DRS zones
    for (let j = 0; j < Math.floor(N * 0.22); j++) {
      const k = (i + j) % N;
      if (V[k] < VT * 0.70) break;
      minV = Math.min(minV, V[k]);
      run++;
    }
    straightRun[i] = run;
    straightScore[i] = run >= 14 ? run * (minV / VT) : 0;
  }
  // DRS_ZONES entries: { i: activation sample, len: samples until end of zone }
  DRS_ZONES = [];
  const prefs = DRS_SPEC[ci] || [0.95, 0.5];
  const minSep = Math.max(40, Math.floor(N * 0.10));
  const pushZone = (i) => {
    // Zone covers most of the straight, ends ~8 samples before the braking zone
    let len = Math.max(36, straightRun[i] - 8);
    // Cap so a single zone never swallows more than ~18% of the lap
    len = Math.min(len, Math.floor(N * 0.18));
    // Floor so short street straights still feel usable
    len = Math.max(len, Math.floor(N * 0.045));
    DRS_ZONES.push({ i, len });
  };
  for (const frac of prefs) {
    const target = Math.floor(((frac % 1) + 1) % 1 * N);
    let bestI = -1, bestS = 0;
    const window = Math.floor(N * 0.12);
    for (let d = -window; d <= window; d++) {
      const i = (target + d + N) % N;
      if (straightScore[i] <= bestS) continue;
      let ok = true;
      for (const z of DRS_ZONES) {
        if (Math.min((i - z.i + N) % N, (z.i - i + N) % N) < minSep) { ok = false; break; }
      }
      if (ok) { bestS = straightScore[i]; bestI = i; }
    }
    if (bestI >= 0) pushZone(bestI);
  }
  if (DRS_ZONES.length < prefs.length) {
    const ranked = [];
    for (let i = 0; i < N; i++) if (straightScore[i] > 0) ranked.push([straightScore[i], i]);
    ranked.sort((a, b) => b[0] - a[0]);
    for (const [, i] of ranked) {
      if (DRS_ZONES.length >= Math.max(prefs.length, 1)) break;
      let ok = true;
      for (const z of DRS_ZONES) {
        if (Math.min((i - z.i + N) % N, (z.i - i + N) % N) < minSep) { ok = false; break; }
      }
      if (ok) pushZone(i);
    }
  }
  if (DRS_ZONES.length === 0) pushZone(Math.floor(N * 0.95) % N);
  DRS_ZONES.sort((a, b) => a.i - b.i);

  // ── Extra trackside detail: boards, signs, facilities, cameras, fencing ──
  DETAIL_MARKERS = [];
  {
    const B = W / 2 + Math.max(28, WALL_OUT * 0.55);
    // Find strong braking zones (large speed drop over a short arc)
    const brakes = [];
    for (let i = 0; i < N; i += 2) {
      const v0 = V[i], v1 = V[(i + Math.floor(N * 0.04)) % N];
      if (v0 - v1 > VT * 0.18) brakes.push(i);
    }
    // Deduplicate nearby
    const used = [];
    for (const i of brakes) {
      if (used.some(u => Math.min(Math.abs(i - u), N - Math.abs(i - u)) < N * 0.06)) continue;
      used.push(i);
      if (used.length > 12) break;
    }
    for (const i of used) {
      // 150m / 100m / 50m boards before the braking point
      for (const [dist, label] of [[0.027, '150'], [0.018, '100'], [0.009, '50']]) {
        const j = (i - Math.floor(N * dist) + N) % N;
        const side = 1;
        DETAIL_MARKERS.push({
          type: 'board',
          x: X[j] - ty[j] * B * side,
          y: Y[j] + tx[j] * B * side,
          a: Math.atan2(ty[j], tx[j]),
          label
        });
      }
    }
    // Corner number plates at low-speed apexes
    let cornerN = 1;
    for (let i = 0; i < N; i += Math.max(4, Math.floor(N / 80))) {
      const a = (i + N - 6) % N, b = (i + 6) % N;
      const cr = Math.abs(tx[a] * ty[b] - ty[a] * tx[b]);
      if (cr < 0.16) continue;
      if (V[i] > VT * 0.55) continue;
      const prev = DETAIL_MARKERS.filter(m => m.type === 'corner');
      if (prev.some(m => Math.hypot(m.x - X[i], m.y - Y[i]) < 90)) continue;
      DETAIL_MARKERS.push({
        type: 'corner',
        x: X[i] - ty[i] * (W / 2 + 16),
        y: Y[i] + tx[i] * (W / 2 + 16),
        a: Math.atan2(ty[i], tx[i]),
        label: String(cornerN++)
      });
      if (cornerN > 20) break;
    }
    // Camera towers every ~10% of the lap
    const camStep = Math.max(18, Math.floor(N / 14));
    for (let i = camStep; i < N - 5; i += camStep) {
      const side = (i / camStep) % 2 === 0 ? 1 : -1;
      DETAIL_MARKERS.push({
        type: 'camera',
        x: X[i] - ty[i] * (B + 18) * side,
        y: Y[i] + tx[i] * (B + 18) * side,
        a: Math.atan2(ty[i], tx[i]),
        h: 28 + (i % 7)
      });
    }
    // Start/finish gantry
    {
      const i = 0;
      DETAIL_MARKERS.push({
        type: 'startGantry',
        x: X[i] - ty[i] * (W / 2 + 8),
        y: Y[i] + tx[i] * (W / 2 + 8),
        a: Math.atan2(ty[i], tx[i])
      });
    }
    // Pit ENTRY / EXIT signs
    if (typeof pp !== 'undefined' && pp && PPx && PPx.length > 4) {
      const entryI = Math.max(0, Math.floor(N * 0.02));
      const exitI = Math.min(N - 1, Math.floor(N * 0.08));
      for (const [i, label] of [[entryI, 'ENTRY'], [exitI, 'EXIT']]) {
        DETAIL_MARKERS.push({
          type: 'pitSign',
          x: X[i] - ty[i] * (W / 2 + 22) * (typeof PS === 'number' ? PS || 1 : 1),
          y: Y[i] + tx[i] * (W / 2 + 22) * (typeof PS === 'number' ? PS || 1 : 1),
          a: Math.atan2(ty[i], tx[i]),
          label
        });
      }
    }
    // Race control + medical centre near start/finish (pit side)
    {
      const pitSide = (typeof PS === 'number' && PS) ? PS : 1;
      const rcI = Math.floor(N * 0.01) % N;
      DETAIL_MARKERS.push({
        type: 'facility',
        x: X[rcI] - ty[rcI] * (B + 40) * pitSide,
        y: Y[rcI] + tx[rcI] * (B + 40) * pitSide,
        a: Math.atan2(ty[rcI], tx[rcI]),
        label: 'RACE CTRL',
        w: 28, h: 16,
        col: IS_NIGHT ? '#1a2a40' : '#3a5080'
      });
      const medI = Math.floor(N * 0.04) % N;
      DETAIL_MARKERS.push({
        type: 'facility',
        x: X[medI] - ty[medI] * (B + 38) * pitSide,
        y: Y[medI] + tx[medI] * (B + 38) * pitSide,
        a: Math.atan2(ty[medI], tx[medI]),
        label: 'MEDICAL',
        w: 24, h: 14,
        col: IS_NIGHT ? '#3a1a1a' : '#8a3030'
      });
    }
    // Catch-fence posts on outside of high-speed sections (permanent circuits)
    if (!IS_STREET) {
      const fenceStep = Math.max(14, Math.floor(N / 40));
      for (let i = 0; i < N; i += fenceStep) {
        if (V[i] < VT * 0.62) continue;
        const side = -1; // outside preference approximated
        DETAIL_MARKERS.push({
          type: 'fence',
          x: X[i] - ty[i] * (W / 2 + WALL_OUT + 6) * side,
          y: Y[i] + tx[i] * (W / 2 + WALL_OUT + 6) * side,
          a: Math.atan2(ty[i], tx[i]),
          h: 10 + (i % 5)
        });
      }
    }
  }

  buildCrowd(ci);
  buildMarshals();
  buildScenery(ci);
  buildStadium(ci);   // Mexico: track runs through a baseball stadium
  buildWorld(ci);
  buildPaddock();
  declutter();
  clearStreets();
  clearWater(ci);
  loadMap(ci);

  // User layout adjustment: remove every tyre-stack barrier. Keep the
  // permanent wall limits, so cars still respect the circuit boundaries.
  TYRE_S = new Int8Array(N);
  TYRE_PTS = [];
  const clearWallLimit = Math.max(0, WALL_IN - CAR_HW);
  LIM_N.fill(clearWallLimit);
  LIM_P.fill(clearWallLimit);
  for (let q = PIT_WALL_FROM; q <= PIT_WALL_TO; q++) (PS > 0 ? LIM_P : LIM_N)[(q + N) % N] = 8 - CAR_HW;
}
