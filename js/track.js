/* Circuit geometry builder */
// ── Build circuit geometry ────────────────────────────────────
function build(ci) {
  // Per-track top speed from real F1 speed traps (game units)
  VT = Math.round((TRACK_TOP_KMH[ci] || 340) / 0.78);
  const [, sd, ro, as, sc] = C[ci];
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
    let f0 = 23000 * sc / cum[m];
    // Target gap in pre-scale units: enough for ~track width + barriers after scale
    const minGapWorld = 240; // increase clearance where nearby track sections crowd each other
    const minGap = minGapWorld / f0;
    const arcSkip = 1200 / f0; // ignore points that are neighbours along the lap
    const hasGPS = !!G[ci]; // real circuits: milder push so layout stays recognisable
    const pushScale = hasGPS ? 0.35 : 0.55;
    const iters = hasGPS ? 4 : 7;
    for (let it = 0; it < iters; it++) {
      // refresh arc lengths (geometry moves)
      cum = [0];
      for (let i = 1; i <= m; i++) {
        const p = D[i - 1], q = D[i % m];
        cum[i] = cum[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1]);
      }
      const tot = cum[m];
      const force = new Float64Array(m * 2);
      let moved = false;
      for (let i = 0; i < m; i += 2) {
        for (let j = i + 4; j < m; j += 2) {
          let arc = Math.abs(cum[j] - cum[i]);
          if (Math.min(arc, tot - arc) < arcSkip) continue;
          const dx = D[j][0] - D[i][0], dy = D[j][1] - D[i][1];
          const dist = Math.hypot(dx, dy);
          if (dist >= minGap || dist < 1e-6) continue;
          // Unit vector from i → j; push each side outward by half the deficit
          const ux = dx / dist, uy = dy / dist;
          const push = (minGap - dist) * 0.5 * pushScale;
          force[i * 2]     -= ux * push;
          force[i * 2 + 1] -= uy * push;
          force[j * 2]     += ux * push;
          force[j * 2 + 1] += uy * push;
          moved = true;
        }
      }
      if (!moved) break;
      // Apply forces + light Laplacian smooth so the path stays fair
      for (let i = 0; i < m; i++) {
        D[i][0] += force[i * 2];
        D[i][1] += force[i * 2 + 1];
      }
      for (let pass = 0; pass < 2; pass++) {
        const tmp = D.map(p => p.slice());
        for (let i = 0; i < m; i++) {
          const a = tmp[(i + m - 1) % m], b = tmp[i], c = tmp[(i + 1) % m];
          D[i][0] = b[0] * 0.7 + (a[0] + c[0]) * 0.15;
          D[i][1] = b[1] * 0.7 + (a[1] + c[1]) * 0.15;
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
  // Track type first – fixes width & wall depth before any clearance scale
  const STREET_IDS = {4:1, 5:1, 7:1, 16:1, 17:1, 21:1}; // Jeddah, Miami, Monaco, Baku, Singapore, Las Vegas
  IS_STREET = !!STREET_IDS[ci];
  W = IS_STREET ? 79 : 100; // fixed width – never shrink the ribbon
  // Night races (floodlights)
  const NIGHT_IDS = {3:1, 4:1, 17:1, 21:1, 22:1, 23:1}; // Bahrain, Jeddah, Singapore, Las Vegas, Qatar, Abu Dhabi
  IS_NIGHT = !!NIGHT_IDS[ci];
  // Desert / sand runoff tracks (Jeddah, Qatar, Bahrain, Abu Dhabi)
  const SAND_IDS = {3:1, 4:1, 22:1, 23:1};
  IS_SAND = !!SAND_IDS[ci];
  // Kerb colours – most tracks red/white; a few use national / local schemes
  // [base, stripe] – solid base then dashed stripe so BOTH colours show
  const CURB_SPEC = {
    0:  ['#c8102e', '#ffcd00'], // Australia – red / gold
    8:  ['#c41e3a', '#e8c20a'], // Spain – red / yellow
    12: ['#c41e3a', '#e8c20a'], // Spa – red / yellow
    14: ['#ff6600', '#ffffff'], // Zandvoort – orange / white
    15: ['#c41e3a', '#009246'], // Monza – red / green
    20: ['#009c3b', '#ffdf00']  // Brazil – green / yellow
  };
  const cc = CURB_SPEC[ci] || ['#d22', '#ffffff'];
  CURB_A = cc[0]; CURB_B = cc[1];
  // Barrier layout for this circuit: tight city walls or a wall behind a run-off area
  if (IS_STREET) { WALL_IN = 26; WALL_OUT = 35; TYRE_ROWS = [21]; RUN_IN = 4; RUN_OUT = 26; KERB_W = 7; }
  else           { WALL_IN = 92; WALL_OUT = 98; TYRE_ROWS = [87, 78]; RUN_IN = 4; RUN_OUT = 92; KERB_W = 12; } // wide run-off (was wall at 46)

  // Uniform 300% scale of the whole layout; track width W stays fixed.
  // Parallel sections / crossovers end up 3× farther apart so walls no longer overlap,
  // while the ribbon width (and therefore cornering feel vs barriers) is unchanged.
  let f = 23000 * sc / cum[m] * 3;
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
    V.push(Math.max(80, Math.min(VT, Math.sqrt(300 / Math.max(k, 1e-6)))));
  }
  VRAW = V.slice(); // pure corner speed from curvature (camera uses it to spot upcoming corners)
  CAMLO = VRAW.slice().sort((a, b) => a - b)[Math.floor(N * .05)]; // this circuit's slow-corner speed (5th percentile)
  // Speed envelope uses ~2 s full-brake stops (matches BRAKE.low/aero). 2*a ≈ 500 → a ≈ 250 u/s².
  for (let i = 2 * N - 1; i >= 0; i--) {
    const a = i % N, b = (a + 1) % N;
    V[a] = Math.min(V[a], Math.sqrt(V[b] * V[b] + 500 * step));
  }
  for (let i = 0; i < 2 * N; i++) {
    const a = i % N, b = (a + 1) % N;
    V[b] = Math.min(V[b], Math.sqrt(V[a] * V[a] + 380 * step));
  }

  WALL_SEGMENTS = []; // barriers are a distance band around the centre-line (see collision code)

  // Paved run-off on the OUTSIDE of corners (2 = tarmac)
  // Street circuits normally skip this, but desert street tracks (Jeddah) get sand traps
  RUN_T = new Uint8Array(N); RUN_S = new Int8Array(N); RPG = new Path2D(); RPT = new Path2D();
  if (W >= 78 || IS_SAND) {
    for (let i = 0; i < N; i++) {
      const a = (i + N - 4) % N, b = (i + 4) % N, cr = tx[a] * ty[b] - ty[a] * tx[b];
      // Mark corners for paved run-off
      const thr = IS_SAND ? 0.12 : 0.15;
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

  const pitStart = -PN, pitEnd = PN;
  const pitOffset = W / 2 + 62;
  const blendIn = 30, blendOut = 30;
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
    PS = clr[1] > clr[0] ? -1 : 1;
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
  // Sources: FIA circuit maps / event notes 2024–2025 (activation ≈ start of each zone).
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
  buildCrowd();
  buildMarshals();
  buildScenery(ci);
  buildStadium(ci);   // Mexico: track runs through a baseball stadium
}
