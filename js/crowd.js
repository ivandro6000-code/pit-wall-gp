/* Grandstands and spectators */
// ── Grandstands & spectators ─────────────────────────────────
// Everything sits OUTSIDE the drawn barrier (W/2+103). Placement only uses ground that is
// clear of every other part of the circuit and of the pit lane / garages.
let CROWD = [], CACHED = [], CFRAME = 0;
let CROWD_THEME = null; // 'orange' = Zandvoort Orange Army
const CACHE_MAX = 32, TAU = Math.PI * 2;
const DUTCH_ORANGE_SHADES = ['#ff6600', '#ff7a1a', '#e85d00', '#ff8c2a', '#f05a00', '#ff5500'];
const HAIR = ['#2a1d14', '#4a3322', '#8a6a3a', '#c9a65a', '#1c1c1c', '#b8b8b8'];
const HEADCOL = HAIR.concat(TM.map(t => t[1]));   // hair tones, then team caps
const lumOf = h => { const n = parseInt(h.slice(1), 16); return (.299 * (n >> 16) + .587 * ((n >> 8) & 255) + .114 * (n & 255)) / 255; };

function buildCrowd(ci) {
  for (const Z of CROWD) if (Z.cache) { Z.cache.width = Z.cache.height = 0; Z.cache = null; }
  CROWD = []; CACHED = [];
  let sd0 = (Math.round(L) * 7919 + N * 31) >>> 0;
  const rnd = () => { sd0 = (sd0 + 0x6D2B79F5) >>> 0; let t = sd0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const B = W / 2 + Math.max(52, WALL_OUT), FR = B + 5, S0 = B + 11, NT = TM.length, SD = [1, -1];
  const wrap = i => ((i % N) + N) % N, SUB = 4;
  // Circuit atmosphere from real race weekends
  // Zandvoort = Orange Army; Monza = red tifosi; Austria = RB navy/red; Silverstone = mixed British
  const cid = ci | 0;
  CROWD_THEME = cid === 14 ? 'orange'
    : cid === 15 ? 'tifosi'
    : cid === 10 ? 'austria'
    : cid === 11 ? 'britain'
    : cid === 20 ? 'brazil'
    : null;
  const ORANGE_ARMY = CROWD_THEME === 'orange';
  // Dutch orange shades for shirts / flags (not a team colour – national identity)
  const DUTCH_ORANGE = DUTCH_ORANGE_SHADES;

  // point at fractional sample index fi, offset o on side s → [x, y, tangentX, tangentY]
  const offPt = (fi, o, s) => {
    const f0 = Math.floor(fi), u = fi - f0, i0 = wrap(f0), i1 = (i0 + 1) % N;
    let ux = tx[i0] + (tx[i1] - tx[i0]) * u, uy = ty[i0] + (ty[i1] - ty[i0]) * u;
    const h = Math.hypot(ux, uy) || 1; ux /= h; uy /= h;
    return [X[i0] + (X[i1] - X[i0]) * u - uy * o * s, Y[i0] + (Y[i1] - Y[i0]) * u + ux * o * s, ux, uy];
  };
  // is the ground at offset o from sample i free of other track + pit lane?
  const clearAt = (i, s, o) => {
    const px = X[i] - ty[i] * o * s, py = Y[i] + tx[i] * o * s, lim = (o - 6) * (o - 6);
    for (let j = 0; j < N; j += 2) { const dx = px - X[j], dy = py - Y[j]; if (dx * dx + dy * dy < lim) return false; }
    for (let j = 0; j < PPx.length; j += 2) { const dx = px - PPx[j], dy = py - PPy[j]; if (dx * dx + dy * dy < 22500) return false; }
    return true;
  };

  // signed curvature per sample: the offset line folds (inside of a tight bend) or fans out too far (outside)
  const kap = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = wrap(i - 2), b = wrap(i + 2);
    kap[i] = Math.atan2(tx[a] * ty[b] - ty[a] * tx[b], tx[a] * tx[b] + ty[a] * ty[b]) / (4 * step);
  }
  const okAt = (i, s, o, hi) => { const v = 1 - o * s * kap[i]; return v >= .3 && v <= hi && clearAt(i, s, o); };

  // free depth per sample & side: 0 blocked, 1 standing fans only, 40/64/90 grandstand depth
  const dep = SD.map(s => {
    const a = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      if (!okAt(i, s, B + 36, 3.2)) continue;        // room for fans, a second row and a banner
      a[i] = 1;
      for (const d of [90, 64, 40]) if (okAt(i, s, S0 + d + 6, 2.6) && okAt(i, s, S0 + d / 2, 2.6)) { a[i] = d; break; }
    }
    return a;
  });
  const used = SD.map(() => new Uint8Array(N));
  const runsOf = pred => {
    const out = []; let s0 = -1;
    for (let i = 0; i < N; i++) if (!pred(i)) { s0 = i; break; }
    if (s0 < 0) return [{ a: 0, n: N }];
    let a = -1;
    for (let k = 1; k <= N; k++) {
      const ok = pred((s0 + k) % N);
      if (ok && a < 0) a = s0 + k;
      if (!ok && a >= 0) { out.push({ a, n: s0 + k - a }); a = -1; }
    }
    return out;
  };
  let lastTm = -1;
  // Zandvoort Orange Army: mostly Dutch orange (mapped via McLaren index for banners),
  // strong Red Bull presence for Max, light mix of others.
  const pickTm = () => {
    let t;
    if (ORANGE_ARMY) {
      const r = rnd();
      if (r < 0.55) t = 3;          // McLaren slot → will be recolored Dutch orange
      else if (r < 0.78) t = 0;     // Red Bull (Max)
      else if (r < 0.88) t = 2;     // Mercedes
      else t = (rnd() * NT | 0);
      if (t === lastTm && rnd() < 0.7) t = (t + 1 + (rnd() * (NT - 1) | 0)) % NT;
    } else {
      do { t = rnd() * NT | 0; } while (t === lastTm);
    }
    lastTm = t;
    return t;
  };

  // build one zone: a grandstand (depth>0) or a cluster of standing fans (depth=0) between samples a..b
  function zone(si, a, b, depth, main) {
    const s = SD[si], stand = depth > 0, pitch = stand ? 13 : 14.5;
    const Z = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, st: null,
      bodies: Array.from({ length: NT }, () => []), heads: HEADCOL.map(() => []),
      flags: Array.from({ length: NT }, () => []), banners: [] };
    const poly = o => { const p = new Path2D(); for (let k = 0; k <= (b - a) * SUB; k++) { const q = offPt(a + k / SUB, o, s); k ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]); } return p; };
    // team sections (same-team supporters sit together)
    const secs = []; let c = a;
    while (c < b) { let l = 10 + (rnd() * 6 | 0); if (b - (c + l) < 6) l = b - c; secs.push({ a: c, b: c + l, tm: pickTm() }); c += l; }
    const secAt = fi => { for (const q of secs) if (fi < q.b) return q; return secs[secs.length - 1]; };

    let rows;
    if (stand) {
      const R_ = Math.max(3, Math.round(depth / 13)), rw = depth / R_;
      const aisle = new Path2D();
      const ak = [];
      for (let k = a + 4; k < b - 2; k += 9) ak.push(k);
      secs.forEach((q, n) => { if (n) ak.push(q.a); });
      for (const k of ak) { const p0 = offPt(k, S0 - 1, s), p1 = offPt(k, S0 + depth + 1, s); aisle.moveTo(p0[0], p0[1]); aisle.lineTo(p1[0], p1[1]); }
      Z.st = { depth, rw, apron: poly(S0 + depth / 2), shadow: poly(S0 + depth + 11), wall: poly(S0 + depth + 4),
        board: poly(B + 11), aisle, rows: Array.from({ length: R_ }, (_, r) => poly(S0 + (r + .5) * rw)) };
      rows = Array.from({ length: R_ }, (_, r) => S0 + (r + .5) * rw);
    } else {
      rows = [FR]; if (b - a >= 9 && rnd() < .5) rows.push(FR + 9.5);
    }

    // big groups wave a large team banner, held over the front rows
    const spans = [];
    const oA = stand ? S0 + 2 : B + 6, oB = oA + (stand ? 34 : 26);
    for (const q of secs) {
      const n = q.b - q.a;
      if (n < (stand ? 9 : 8) || !(main || rnd() < .8)) continue;
      const half = Math.max(3.5, Math.min(5.5, n * .5)) / 2, cen = (q.a + q.b) / 2, fa = cen - half, fb = cen + half, M = 10, pts = [];
      for (let k = 0; k <= M; k++) {
        const fi = fa + (fb - fa) * k / M, p0 = offPt(fi, oA, s), p1 = offPt(fi, oB, s);
        pts.push(p0[0], p0[1], p1[0], p1[1], -p0[3] * s, p0[2] * s);   // near xy, far xy, outward normal
      }
      const mid = offPt(cen, (oA + oB) / 2, s);
      const nm = TM[q.tm][0].toUpperCase();
      g.font = 'bold 10px system-ui';
      Z.banners.push({ tm: q.tm, M, pts, cx: mid[0], cy: mid[1], ang: Math.atan2(mid[3], mid[2]), ph: rnd() * TAU,
        len: Math.hypot(pts[0] - pts[M * 6], pts[1] - pts[M * 6 + 1]), hgt: oB - oA, name: nm, tw: g.measureText(nm).width,
        dark: lumOf(TM[q.tm][1]) > .55 });
      spans.push([fa, fb]);
    }

    // people
    for (const o of rows) {
      let rem = rnd() * pitch;
      for (let kk = a * SUB; kk < b * SUB; kk++) {
        const k = kk / SUB, p0 = offPt(k, o, s), p1 = offPt(k + 1 / SUB, o, s), seg = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
        if (seg < 1e-6) continue;
        let pos = rem;
        while (pos <= seg) {
          const u = pos / seg, fi = k + u / SUB;
          pos += pitch;
          if (rnd() > (stand ? .93 : .72)) continue;
          let tm = secAt(fi).tm; if (rnd() < .18) tm = rnd() * NT | 0;
          const ux = p0[2] + (p1[2] - p0[2]) * u, uy = p0[3] + (p1[3] - p0[3]) * u, hl = Math.hypot(ux, uy) || 1, tX = ux / hl, tY = uy / hl;
          const x = p0[0] + (p1[0] - p0[0]) * u + (rnd() - .5) * 2.4, y = p0[1] + (p1[1] - p0[1]) * u + (rnd() - .5) * 2.4;
          const fx = tY * s, fy = -tX * s;                     // faces the track
          Z.bodies[tm].push(x, y, Math.atan2(tY, tX), Math.cos(Math.atan2(tY, tX)), Math.sin(Math.atan2(tY, tX)));
          Z.heads[rnd() < .32 ? HAIR.length + tm : rnd() * HAIR.length | 0].push(x + fx * 1.3, y + fy * 1.3);
          const hidden = spans.some(sp => fi >= sp[0] - .5 && fi <= sp[1] + .5) && o < oB + 8;
          if (!hidden && rnd() < (stand ? .3 : .5)) {
            const dir = rnd() < .5 ? 1 : -1;                    // sweep leans away from the track, so flags stay behind the barrier
            Z.flags[tm].push({ x, y, ps: dir * s, fa: Math.atan2(dir * tY, dir * tX) + dir * s * .75, sp: 3 + rnd() * 2.6, ph: rnd() * TAU, len: 14 + rnd() * 5, h: 8.5 + rnd() * 2.5 });
          }
        }
        rem = pos - seg;
      }
    }

    // frame of the cached bitmap: tight rectangle aligned with the zone's chord
    { const q0 = offPt(a, S0, s), q1 = offPt(b, S0, s), phi = Math.atan2(q1[1] - q0[1], q1[0] - q0[0]), cs = Math.cos(phi), sn = Math.sin(phi);
      const oMax = stand ? S0 + depth + 18 : rows[rows.length - 1] + 9;
      let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
      for (let k = 0; k <= (b - a) * SUB; k++) for (const o of [B + 3, oMax]) {
        const q = offPt(a + k / SUB, o, s), u = q[0] * cs + q[1] * sn, v = -q[0] * sn + q[1] * cs;
        u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
      }
      Z.fr = { phi, u0: u0 - 8, v0: v0 - 8, w: u1 - u0 + 16, h: v1 - v0 + 16 };
    }
    // bounding box (generous – flags and banners ripple outside the seats)
    for (let k = a; k <= b; k++) for (const o of [FR - 8, S0 + (stand ? depth : 40) + 14]) {
      const q = offPt(k, o, s); Z.x0 = Math.min(Z.x0, q[0]); Z.x1 = Math.max(Z.x1, q[0]); Z.y0 = Math.min(Z.y0, q[1]); Z.y1 = Math.max(Z.y1, q[1]);
    }
    Z.x0 -= 36; Z.y0 -= 36; Z.x1 += 36; Z.y1 += 36;
    for (let k = a - 1; k <= b + 1; k++) used[si][wrap(k)] = 1;
    CROWD.push(Z);
  }

  // main grandstand: start/finish straight, on the side opposite the pit lane
  { const si = PS > 0 ? 1 : 0, d = dep[si];
    let lo = 0, hi = 0;
    while (lo > -28 && d[wrap(lo - 1)] >= 40) lo--;
    while (hi < 28 && d[wrap(hi + 1)] >= 40) hi++;
    if (hi - lo >= 14) { let m = 255; for (let k = lo; k <= hi; k++) m = Math.min(m, d[wrap(k)]); zone(si, lo, hi, m, true); }
  }
  // other grandstands wherever the ground is clear
  SD.forEach((s, si) => {
    for (const r of runsOf(i => dep[si][i] >= 40 && !used[si][i])) {
      let c = r.a + 1 + (rnd() * 2 | 0); const end = r.a + r.n - 1;
      while (c + 10 <= end) {
        // Orange Army: denser stands so the dunes are packed with orange
        if (rnd() < (ORANGE_ARMY ? .18 : .32)) { c += 8 + (rnd() * 8 | 0); continue; }
        let len = 14 + (rnd() * 16 | 0); if (c + len > end) len = end - c; if (len < 10) break;
        let m = 255; for (let k = c; k <= c + len; k++) m = Math.min(m, dep[si][wrap(k)]);
        zone(si, c, c + len, m, false);
        c += len + 6 + (rnd() * 8 | 0);
      }
    }
  });
  // standing fans along the fence in the gaps
  SD.forEach((s, si) => {
    for (const r of runsOf(i => dep[si][i] >= 1 && !used[si][i])) {
      let c = r.a + 1 + (rnd() * 3 | 0); const end = r.a + r.n - 1;
      while (c + 5 <= end) {
        const len = Math.min(5 + (rnd() * 9 | 0), end - c);
        if (rnd() < .7) zone(si, c, c + len, 0, false);
        c += len + 8 + (rnd() * 14 | 0);
      }
    }
  });
}

function drawBanner(b, t) {
  const M = b.M, P = b.pts, amp = 2.4 * (.55 + .45 * Math.sin(t * .9 + b.ph)), ax = [], ay = [], bx = [], by = [], sh = [];
  for (let k = 0; k <= M; k++) {
    const w1 = Math.sin(t * 3.1 + b.ph + k * .75), w2 = Math.sin(t * 3.1 + b.ph + k * .75 + .9), q = k * 6;
    ax.push(P[q] + P[q + 4] * w1 * amp * .6); ay.push(P[q + 1] + P[q + 5] * w1 * amp * .6);
    bx.push(P[q + 2] + P[q + 4] * w2 * amp * 1.5); by.push(P[q + 3] + P[q + 5] * w2 * amp * 1.5);
    sh.push(w1);
  }
  let col = TM[b.tm][1];
  if (CROWD_THEME === 'orange' && b.tm !== 0) col = DUTCH_ORANGE_SHADES[b.tm % DUTCH_ORANGE_SHADES.length];
  if (CROWD_THEME === 'orange' && b.tm === 3) col = '#ff6600';
  if (CROWD_THEME === 'tifosi') col = ['#e10600', '#c40500', '#ff1a1a', '#ffffff', '#e10600'][b.tm % 5];
  if (CROWD_THEME === 'austria') col = ['#00205b', '#e10600', '#ffffff', '#00205b'][b.tm % 4];
  if (CROWD_THEME === 'brazil') col = ['#009c3b', '#ffdf00', '#002776', '#009c3b'][b.tm % 4];
  if (CROWD_THEME === 'britain') col = ['#012169', '#c8102e', '#ffffff', '#012169'][b.tm % 4];
  const lerp = (k, f) => [ax[k] + (bx[k] - ax[k]) * f, ay[k] + (by[k] - ay[k]) * f];
  const strip = (f0, f1) => {
    g.beginPath();
    for (let k = 0; k <= M; k++) { const p = lerp(k, f0); k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }
    for (let k = M; k >= 0; k--) { const p = lerp(k, f1); g.lineTo(p[0], p[1]); }
    g.closePath();
  };
  strip(0, 1); g.fillStyle = col; g.fill();
  strip(.27, .73); g.fillStyle = b.dark ? '#15151c' : '#fff'; g.fill();
  for (let k = 0; k < M; k++) {   // cloth shading follows the ripple
    const s = (sh[k] + sh[k + 1]) / 2;
    g.fillStyle = s > 0 ? 'rgba(255,255,255,' + (s * .22).toFixed(3) + ')' : 'rgba(0,0,0,' + (-s * .3).toFixed(3) + ')';
    g.beginPath(); g.moveTo(ax[k], ay[k]); g.lineTo(ax[k + 1], ay[k + 1]); g.lineTo(bx[k + 1], by[k + 1]); g.lineTo(bx[k], by[k]); g.closePath(); g.fill();
  }
  strip(0, 1); g.lineWidth = 1.2; g.strokeStyle = 'rgba(0,0,0,.55)'; g.stroke();
  // hands holding the front edge
  g.fillStyle = '#d9a073'; g.beginPath();
  for (let k = 0; k <= M; k += 2) { g.moveTo(ax[k] + 2.2, ay[k]); g.arc(ax[k], ay[k], 2.2, 0, TAU); }
  g.fill();
  // team name on the stripe, never upside down
  const mp = lerp(M >> 1, .5), px = Math.max(7, Math.min(12, b.hgt * .36, 12 * b.len * .82 / b.tw));
  let ang = b.ang; if (Math.cos(ang) < 0) ang += Math.PI;
  g.save(); g.translate(mp[0], mp[1]); g.rotate(ang);
  g.font = 'bold ' + px.toFixed(1) + 'px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = b.dark ? '#fff' : '#111'; g.fillText(b.name, 0, 0);
  g.restore(); g.textBaseline = 'alphabetic';
}

// static layer of a zone: stand structure, shirts, heads (flags and banners animate, so they are drawn live)
function paintStatic(c, S) {
  const st = S.st;
  c.lineJoin = 'round'; c.lineCap = 'butt';
  if (st) {   // terraced stand: apron, seat rows, aisles, rear wall, ad boards
    c.lineWidth = 12; c.strokeStyle = 'rgba(0,0,0,.2)'; c.stroke(st.shadow);
    c.lineWidth = st.depth + 14; c.strokeStyle = '#4a4d56'; c.stroke(st.apron);
    for (let r = 0; r < st.rows.length; r++) { c.lineWidth = st.rw - 1.2; c.strokeStyle = r % 2 ? '#8b8e9a' : '#9a9da9'; c.stroke(st.rows[r]); }
    c.lineWidth = 4.5; c.strokeStyle = '#c8cbd6'; c.stroke(st.aisle);
    c.lineWidth = 3; c.strokeStyle = '#2f3138'; c.stroke(st.wall);
    c.lineWidth = 5; c.strokeStyle = '#f2f2f6'; c.stroke(st.board);
    c.setLineDash([18, 36]);
    c.strokeStyle = '#e10600'; c.lineDashOffset = 0; c.stroke(st.board);
    c.strokeStyle = '#1e41ff'; c.lineDashOffset = -18; c.stroke(st.board);
    c.strokeStyle = '#1a1a22'; c.lineDashOffset = -36; c.stroke(st.board);
    c.setLineDash([]); c.lineDashOffset = 0;
  }
  c.lineWidth = .7; c.strokeStyle = 'rgba(0,0,0,.4)';   // shirts (team colours / Orange Army)
  for (let tm = 0; tm < TM.length; tm++) {
    const A = S.bodies[tm]; if (!A.length) continue;
    // Zandvoort: sea of Dutch orange – McLaren slot + most other sections recolored
    let fill = TM[tm][1];
    if (CROWD_THEME === 'orange') {
      if (tm === 3 || tm === 0) fill = DUTCH_ORANGE_SHADES[tm === 0 ? 2 : 0];
      if (tm === 3) fill = DUTCH_ORANGE_SHADES[0];
      if (tm !== 0 && tm !== 2) fill = DUTCH_ORANGE_SHADES[tm % DUTCH_ORANGE_SHADES.length];
    } else if (CROWD_THEME === 'tifosi') {
      fill = ['#e10600', '#c40500', '#ff1a1a', '#f5f5f5'][tm % 4];
    } else if (CROWD_THEME === 'austria') {
      fill = ['#00205b', '#e10600', '#f5f5f5', '#00205b'][tm % 4];
    } else if (CROWD_THEME === 'brazil') {
      fill = ['#009c3b', '#ffdf00', '#002776', '#009c3b'][tm % 4];
    } else if (CROWD_THEME === 'britain') {
      fill = ['#012169', '#c8102e', '#ffffff', '#4a4a4a'][tm % 4];
    }
    c.fillStyle = fill; c.beginPath();
    for (let q = 0; q < A.length; q += 5) { c.moveTo(A[q] + A[q + 3] * 5.2, A[q + 1] + A[q + 4] * 5.2); c.ellipse(A[q], A[q + 1], 5.2, 3.5, A[q + 2], 0, TAU); }
    c.fill(); c.stroke();
  }
  for (let k = 0; k < HEADCOL.length; k++) {   // heads: hair or team cap
    const A = S.heads[k]; if (!A.length) continue;
    c.fillStyle = HEADCOL[k]; c.beginPath();
    for (let q = 0; q < A.length; q += 2) { c.moveTo(A[q] + 3.1, A[q + 1]); c.arc(A[q], A[q + 1], 3.1, 0, TAU); }
    c.fill();
  }
}

// bake the static layer into a bitmap the first time a zone is seen (a couple per frame at most), reuse it afterwards
let CBUILT = 0;
function drawStatic(S) {
  const f = S.fr;
  if (!S.cache && CBUILT < 1) {
    try {
      const sc = Math.min(2.2, 1800 / Math.max(f.w, f.h)), cvs = document.createElement('canvas');
      cvs.width = Math.max(1, Math.ceil(f.w * sc)); cvs.height = Math.max(1, Math.ceil(f.h * sc));
      const c = cvs.getContext('2d'), cs = Math.cos(f.phi), sn = Math.sin(f.phi);
      c.setTransform(sc * cs, -sc * sn, sc * sn, sc * cs, -sc * f.u0, -sc * f.v0);
      paintStatic(c, S);
      S.cache = cvs; CACHED.push(S); CBUILT++;
      if (CACHED.length > CACHE_MAX) {   // drop the least recently seen bitmap
        let wi = 0; for (let i = 1; i < CACHED.length; i++) if (CACHED[i].last < CACHED[wi].last) wi = i;
        const old = CACHED.splice(wi, 1)[0]; old.cache.width = old.cache.height = 0; old.cache = null;
      }
    } catch (e) { S.cache = null; }
  }
  S.last = CFRAME;
  if (S.cache) { g.save(); g.rotate(f.phi); g.drawImage(S.cache, f.u0, f.v0, f.w, f.h); g.restore(); }
  else { g.save(); paintStatic(g, S); g.restore(); }
}

function drawCrowd(w, h, z) {
  if (!CROWD.length) return;
  CFRAME++; CBUILT = 0;
  const t = performance.now() / 1000, hx = w / z / 2, hy = h / z / 2;
  const x0 = R.cx - hx, x1 = R.cx + hx, y0 = R.cy - hy, y1 = R.cy + hy;
  const raining = R && R.wxIdx > 0;
  g.save();
  g.lineJoin = 'round'; g.lineCap = 'butt';
  for (const S of CROWD) {
    if (S.x1 < x0 || S.x0 > x1 || S.y1 < y0 || S.y0 > y1) continue;
    drawStatic(S);
    // Rain: umbrellas over spectators
    if (raining && S.heads) {
      for (let k = 0; k < S.heads.length; k++) {
        const A = S.heads[k];
        for (let q = 0; q < A.length; q += 2) {
          // only some fans put umbrellas up
          if (((A[q] * 13 + A[q + 1] * 7) | 0) % 2 !== 0) continue;
          const ux = A[q], uy = A[q + 1] - 6;
          const ucols = CROWD_THEME === 'orange'
            ? DUTCH_ORANGE_SHADES
            : ['#c0392b', '#2980b9', '#27ae60', '#8e44ad', '#f39c12', '#2c3e50'];
          g.fillStyle = ucols[((A[q] + A[q + 1]) | 0) % ucols.length];
          g.beginPath();
          g.moveTo(ux - 7, uy);
          g.quadraticCurveTo(ux, uy - 7, ux + 7, uy);
          g.closePath();
          g.fill();
          g.strokeStyle = '#333';
          g.lineWidth = 1;
          g.beginPath(); g.moveTo(ux, uy); g.lineTo(ux, uy + 5); g.stroke();
        }
      }
    }
    // waving flags
    for (let tm = 0; tm < TM.length; tm++) {
      const F = S.flags[tm]; if (!F.length) continue;
      const pole = new Path2D(); g.beginPath();
      for (const f of F) {
        const ang = f.fa + Math.sin(t * f.sp + f.ph) * .8, ca = Math.cos(ang), sa = Math.sin(ang), wv = t * f.sp * 1.6 + f.ph;
        pole.moveTo(f.x, f.y); pole.lineTo(f.x + ca * (f.len + 2), f.y + sa * (f.len + 2));
        for (let k = 0; k <= 3; k++) {
          const u = k / 3, r = Math.sin(wv - u * 4.5) * 2.2 * u;
          const X1 = f.x + ca * f.len * u - sa * r * f.ps, Y1 = f.y + sa * f.len * u + ca * r * f.ps;
          k ? g.lineTo(X1, Y1) : g.moveTo(X1, Y1);
        }
        for (let k = 3; k >= 0; k--) {
          const u = k / 3, r = Math.sin(wv - u * 4.5) * 3.2 * u + f.h;
          g.lineTo(f.x + ca * f.len * u - sa * r * f.ps, f.y + sa * f.len * u + ca * r * f.ps);
        }
        g.closePath();
      }
      g.lineWidth = 1.1; g.strokeStyle = '#e6e6ea'; g.stroke(pole);
      let fcol = TM[tm][1];
      if (CROWD_THEME === 'orange' && tm !== 0) fcol = DUTCH_ORANGE_SHADES[tm % DUTCH_ORANGE_SHADES.length];
      if (CROWD_THEME === 'orange' && tm === 3) fcol = '#ff6600';
      g.fillStyle = fcol; g.fill();
      g.lineWidth = .8; g.strokeStyle = 'rgba(0,0,0,.45)'; g.stroke();
    }
    for (const b of S.banners) drawBanner(b, t);
  }
  g.restore();
}
