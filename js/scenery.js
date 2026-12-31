/* Trees, bushes, buildings and scenery drawing */
// ── Scenery: trees, bushes, picnic blankets (permanent circuits only) ──
function buildScenery(ci) {
  TREES = []; PICNICS = []; BUSHES = []; BUILDINGS = []; LAMPS = []; BOARDS = []; FLOWERS = []; PALMS = []; LANDMARKS = [];
  if (!N || !X) return;
  let seed = (Math.round(L) * 9176 + N * 41) >>> 0;
  const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  // Palm trees on hot / desert / tropical circuits
  const PALM_IDS = { 3:1, 4:1, 5:1, 16:1, 17:1, 21:1, 22:1, 23:1 };
  const palmsHere = !!(PALM_IDS[ci | 0]);

  const B = W / 2 + (IS_STREET ? 35 : WALL_OUT + 3);
  const clear = (i, s, o, minGap) => {
    const gap = minGap != null ? minGap : (o - 10);
    const px = X[i] - ty[i] * o * s, py = Y[i] + tx[i] * o * s;
    for (let j = 0; j < N; j += 3) {
      const dx = px - X[j], dy = py - Y[j];
      if (dx * dx + dy * dy < gap * gap) return false;
    }
    if (PPx) for (let j = 0; j < PPx.length; j += 4) {
      const dx = px - PPx[j], dy = py - PPy[j];
      if (dx * dx + dy * dy < 20000) return false;
    }
    return true;
  };

  if (IS_STREET) {
    // ── Street circuit: dense city blocks, lamps, palms, billboards ──
    // Continuous rows of buildings on both sides to read as a real city street
    const dayCols = ['#8a8e96', '#9aa0aa', '#7a7e86', '#b0b4bc', '#6a6e76', '#c4b8a0', '#a89880', '#d0c8b8', '#5c6370', '#b8a090'];
    const nightCols = ['#2a2e38', '#32363f', '#3a3e48', '#252830', '#1e222a', '#2e3440', '#1a1e28'];
    const accents = ['#e10600', '#1e41ff', '#00d2be', '#ff8000', '#c0c0c0', '#ffd700', '#ffffff'];
    for (let base = 1; base < N - 1; base += 2 + (rnd() * 3 | 0)) {
      const i = base % N;
      for (const s of [1, -1]) {
        // Prefer both sides most of the time so the corridor feels enclosed
        if (rnd() > 0.92) continue;
        if (!clear(i, s, B + 22, B + 10)) continue;
        // First row close to the barrier (shop fronts / low blocks)
        const o1 = B + 18 + rnd() * 16;
        if (!clear(i, s, o1, o1 - 12)) continue;
        const bw1 = 18 + rnd() * 28;
        const bh1 = 22 + rnd() * 42 + (rnd() < 0.12 ? 50 + rnd() * 40 : 0); // occasional taller tower
        const oo1 = s > 0 ? Math.max(o1, B + 5 + Math.min(bh1, 55)) : o1;
        if (oo1 !== o1 && !clear(i, s, oo1, oo1 - 14)) continue;
        const px1 = X[i] - ty[i] * oo1 * s, py1 = Y[i] + tx[i] * oo1 * s;
        const a = Math.atan2(ty[i], tx[i]);
        BUILDINGS.push({
          x: px1, y: py1, a, w: bw1, h: bh1,
          col: (IS_NIGHT ? nightCols : dayCols)[rnd() * (IS_NIGHT ? nightCols : dayCols).length | 0],
          accent: accents[rnd() * accents.length | 0],
          windows: IS_NIGHT && rnd() < 0.78,
          ph: rnd() * 6.28
        });
        // Second row further back (deeper city blocks) – not every slot
        if (rnd() < 0.55) {
          const o2 = oo1 + bh1 * 0.35 + 18 + rnd() * 30;
          if (clear(i, s, o2, o2 - 20)) {
            const bw2 = 24 + rnd() * 40, bh2 = 35 + rnd() * 80;
            const px2 = X[i] - ty[i] * o2 * s, py2 = Y[i] + tx[i] * o2 * s;
            BUILDINGS.push({
              x: px2, y: py2, a, w: bw2, h: bh2,
              col: (IS_NIGHT ? nightCols : dayCols)[rnd() * (IS_NIGHT ? nightCols : dayCols).length | 0],
              accent: accents[rnd() * accents.length | 0],
              windows: IS_NIGHT && rnd() < 0.7,
              ph: rnd() * 6.28
            });
          }
        }
      }
    }
    // Street lamps along both sides (denser in cities)
    for (let base = 1; base < N - 1; base += 5 + (rnd() * 3 | 0)) {
      const i = base % N;
      for (const s of [1, -1]) {
        if (rnd() > 0.88) continue;
        if (!clear(i, s, B + 8, B)) continue;
        const o = B + 5 + rnd() * 10;
        const px = X[i] - ty[i] * o * s, py = Y[i] + tx[i] * o * s;
        const a = Math.atan2(ty[i], tx[i]) + (s > 0 ? -Math.PI / 2 : Math.PI / 2);
        LAMPS.push({ x: px, y: py, a, h: 16 + rnd() * 10 });
      }
    }
    // Palm trees on tropical / desert street tracks
    if (palmsHere) {
      for (let base = 5; base < N - 5; base += 5 + (rnd() * 7 | 0)) {
        const i = base % N;
        for (const s of (rnd() < 0.5 ? [1, -1] : [-1, 1])) {
          if (!clear(i, s, B + 18, B + 8)) continue;
          const o = B + 16 + rnd() * 35;
          if (!clear(i, s, o, o - 12)) continue;
          const px = X[i] - ty[i] * o * s, py = Y[i] + tx[i] * o * s;
          PALMS.push({ x: px, y: py, h: 26 + rnd() * 22, lean: (rnd() - 0.5) * 0.25, ph: rnd() * 6.28 });
          break;
        }
      }
    }
    // Billboard / LED walls along the barrier – denser street-circuit coverage
    const streetBrands = [
      { t: 'ROLEX', bg: '#0a1628', fg: '#c9a227' },
      { t: 'PIRELLI', bg: '#1a1a1a', fg: '#e10600' },
      { t: 'AWS', bg: '#0d1b2a', fg: '#ff9900' },
      { t: 'DHL', bg: '#ffcc00', fg: '#d40511' },
      { t: 'HEINEKEN', bg: '#008200', fg: '#fff' },
      { t: 'MSC', bg: '#003366', fg: '#fff' },
      { t: 'LENOVO', bg: '#111', fg: '#e2231a' },
      { t: 'CRYPTO.COM', bg: '#0b0e11', fg: '#002d74' },
      { t: 'BWT', bg: '#e6007e', fg: '#fff' },
      { t: 'ORACLE', bg: '#c74634', fg: '#fff' },
      { t: 'QATAR', bg: '#8a1538', fg: '#fff' },
      { t: 'ARAMCO', bg: '#00a3e0', fg: '#fff' },
      { t: 'TAG HEUER', bg: '#111', fg: '#c9a227' },
      { t: 'LIQUI MOLY', bg: '#0033a0', fg: '#fff' },
      { t: 'PETRONAS', bg: '#00a19c', fg: '#fff' },
      { t: 'SHELL', bg: '#fbce07', fg: '#dd1d21' }
    ];
    for (let base = 4; base < N - 4; base += 5 + (rnd() * 5 | 0)) {
      const i = base % N;
      const s = rnd() < 0.55 ? 1 : -1;
      if (!clear(i, s, B + 4, B)) continue;
      const o = B + 1.5 + rnd() * 4;
      const px = X[i] - ty[i] * o * s, py = Y[i] + tx[i] * o * s;
      const a = Math.atan2(ty[i], tx[i]);
      const br = streetBrands[rnd() * streetBrands.length | 0];
      const led = rnd() < 0.45;
      BOARDS.push({
        x: px, y: py, a, s,
        w: 28 + rnd() * 32, h: 10 + rnd() * 8,
        col: br.bg,
        text: br.t,
        textCol: br.fg,
        led, stripe: rnd() < 0.3
      });
    }
    buildLandmarks(ci);
    return;
  }

  // ── Permanent circuit scenery ──
  // Zandvoort: coastal dunes instead of (or mixed with) dense forest – low sand hills + sparse scrub
  if (ci === 14) {
    for (let base = 2; base < N - 2; base += 2 + (rnd() * 4 | 0)) {
      const i = base % N;
      for (const s of (rnd() < 0.5 ? [1, -1] : [-1, 1])) {
        if (!clear(i, s, B + 12)) continue;
        const o = B + 10 + rnd() * 55;
        if (!clear(i, s, o)) continue;
        const px = X[i] - ty[i] * o * s, py = Y[i] + tx[i] * o * s;
        // Dune mounds stored as low “bushes” with a sand flag so drawScenery can style them
        BUSHES.push({
          x: px, y: py,
          r: 14 + rnd() * 22,
          hedge: false,
          dune: true,
          col: ['#c2a878', '#d4b88a', '#b89a68', '#e0c89a'][rnd() * 4 | 0]
        });
        // Sparse marram / scrub on some dunes
        if (rnd() < 0.4) {
          TREES.push({
            x: px + (rnd() - 0.5) * 10, y: py + (rnd() - 0.5) * 10,
            r: 5 + rnd() * 6, h: 8 + rnd() * 12, pine: false, scrub: true, ph: rnd() * 6.28
          });
        }
        break;
      }
    }
  }

  // Trees (deciduous + occasional pine) – fewer on Zandvoort so dunes dominate
  const treeStep = ci === 14 ? 11 : 5;
  for (let base = 2; base < N - 2; base += treeStep + (rnd() * 5 | 0)) {
    const i = base % N;
    for (const s of (rnd() < 0.5 ? [1, -1] : [-1, 1])) {
      if (!clear(i, s, B + 16)) continue;
      const o = B + 14 + rnd() * 70;
      if (!clear(i, s, o)) continue;
      const px = X[i] - ty[i] * o * s, py = Y[i] + tx[i] * o * s;
      const pine = rnd() < 0.28;
      TREES.push({
        x: px, y: py,
        r: pine ? 8 + rnd() * 8 : 10 + rnd() * 16,
        h: pine ? 30 + rnd() * 28 : 20 + rnd() * 26,
        pine, ph: rnd() * 6.28
      });
      break;
    }
  }
  // Palms on desert permanent tracks (Bahrain, Qatar, Abu Dhabi)
  if (palmsHere) {
    for (let base = 6; base < N - 6; base += 10 + (rnd() * 8 | 0)) {
      const i = base % N;
      for (const s of [1, -1]) {
        if (rnd() > 0.55) continue;
        if (!clear(i, s, B + 20)) continue;
        const o = B + 18 + rnd() * 40;
        if (!clear(i, s, o)) continue;
        const px = X[i] - ty[i] * o * s, py = Y[i] + tx[i] * o * s;
        PALMS.push({ x: px, y: py, h: 24 + rnd() * 20, lean: (rnd() - 0.5) * 0.2, ph: rnd() * 6.28 });
        break;
      }
    }
  }
  // Bushes / hedges denser near fence
  for (let base = 3; base < N - 3; base += 3 + (rnd() * 3 | 0)) {
    const i = base % N;
    for (const s of [1, -1]) {
      if (rnd() > 0.55) continue;
      if (!clear(i, s, B + 6)) continue;
      const o = B + 4 + rnd() * 28;
      const px = X[i] - ty[i] * o * s, py = Y[i] + tx[i] * o * s;
      BUSHES.push({ x: px, y: py, r: 5 + rnd() * 10, hedge: rnd() < 0.35 });
    }
  }
  // Wildflower patches
  for (let n = 0; n < 35; n++) {
    const i = (rnd() * N | 0);
    const s = rnd() < 0.5 ? 1 : -1;
    const o = B + 25 + rnd() * 80;
    if (!clear(i, s, o)) continue;
    const px = X[i] - ty[i] * o * s, py = Y[i] + tx[i] * o * s;
    const fcols = ['#e74c3c', '#f1c40f', '#9b59b6', '#e67e22', '#ecf0f1', '#3498db', '#2ecc71'];
    FLOWERS.push({ x: px, y: py, col: fcols[rnd() * fcols.length | 0], n: 3 + (rnd() * 5 | 0), r: 8 + rnd() * 12 });
  }
  // Picnic / camping spots further out
  for (let n = 0; n < 22; n++) {
    const i = (rnd() * N | 0);
    const s = rnd() < 0.5 ? 1 : -1;
    const o = B + 45 + rnd() * 75;
    if (!clear(i, s, o)) continue;
    const px = X[i] - ty[i] * o * s, py = Y[i] + tx[i] * o * s;
    const cols = ['#e74c3c', '#3498db', '#f1c40f', '#9b59b6', '#1abc9c', '#e67e22', '#ecf0f1', '#27ae60'];
    PICNICS.push({
      x: px, y: py, a: rnd() * 6.28,
      col: cols[rnd() * cols.length | 0],
      w: 14 + rnd() * 12, h: 10 + rnd() * 9,
      tent: rnd() < 0.35
    });
  }
  // Advertising boards along barrier (outside) – denser, brand-coloured panels
  const permBrands = [
    { t: 'PIRELLI', bg: '#1a1a1a', fg: '#e10600' },
    { t: 'ROLEX', bg: '#0a1628', fg: '#c9a227' },
    { t: 'AWS', bg: '#0d1b2a', fg: '#ff9900' },
    { t: 'DHL', bg: '#ffcc00', fg: '#d40511' },
    { t: 'HEINEKEN', bg: '#008200', fg: '#fff' },
    { t: 'MSC', bg: '#003366', fg: '#fff' },
    { t: 'TAG HEUER', bg: '#111', fg: '#c9a227' },
    { t: 'ARAMCO', bg: '#00a3e0', fg: '#fff' },
    { t: 'LENOVO', bg: '#111', fg: '#e2231a' },
    { t: 'CRYPTO.COM', bg: '#0b0e11', fg: '#002d74' },
    { t: 'QATAR', bg: '#8a1538', fg: '#fff' },
    { t: 'PETRONAS', bg: '#00a19c', fg: '#fff' },
    { t: 'SHELL', bg: '#fbce07', fg: '#dd1d21' },
    { t: 'BWT', bg: '#e6007e', fg: '#fff' },
    { t: 'ORACLE', bg: '#c74634', fg: '#fff' },
    { t: 'LIQUI MOLY', bg: '#0033a0', fg: '#fff' },
    { t: 'PURA', bg: '#111', fg: '#4fc3f7' },
    { t: 'F1', bg: '#e10600', fg: '#fff' }
  ];
  for (let base = 4; base < N - 4; base += 7 + (rnd() * 6 | 0)) {
    const i = base % N;
    const s = rnd() < 0.55 ? 1 : -1;
    if (!clear(i, s, B + 2, B - 5)) continue;
    const o = B + 1 + rnd() * 4;
    const px = X[i] - ty[i] * o * s, py = Y[i] + tx[i] * o * s;
    const a = Math.atan2(ty[i], tx[i]);
    const br = permBrands[rnd() * permBrands.length | 0];
    const led = rnd() < 0.35;
    BOARDS.push({
      x: px, y: py, a, s,
      w: 26 + rnd() * 28, h: 9 + rnd() * 6,
      col: br.bg,
      text: br.t,
      textCol: br.fg,
      led, stripe: rnd() < 0.25
    });
  }
  // Light towers / floodlights for night races on permanent tracks
  if (IS_NIGHT) {
    for (let base = 4; base < N - 4; base += 18 + (rnd() * 10 | 0)) {
      const i = base % N;
      const s = rnd() < 0.5 ? 1 : -1;
      if (!clear(i, s, B + 25)) continue;
      const o = B + 22 + rnd() * 20;
      const px = X[i] - ty[i] * o * s, py = Y[i] + tx[i] * o * s;
      const a = Math.atan2(ty[i], tx[i]) + (s > 0 ? -Math.PI / 2 : Math.PI / 2);
      LAMPS.push({ x: px, y: py, a, h: 36 + rnd() * 14, tower: true });
    }
  }
  buildLandmarks(ci);
}

function drawScenery(w, h, z) {
  if (!R) return;
  const hx = w / z / 2, hy = h / z / 2;
  const x0 = R.cx - hx, x1 = R.cx + hx, y0 = R.cy - hy, y1 = R.cy + hy;
  const raining = R.wxIdx > 0;

  // Buildings (street) – top-down roof footprints (same orthographic view as the track)
  for (const b of BUILDINGS) {
    if (b.x < x0 - 80 || b.x > x1 + 80 || b.y < y0 - 80 || b.y > y1 + 80) continue;
    g.save();
    g.translate(b.x, b.y);
    g.rotate(b.a);
    // Footprint: width along street, depth away from track (use height as depth scale)
    // Footprint: slab, narrow block or L-shape, always inside the space this building reserved
    const D = Math.max(30, Math.min(60, b.h)), seed = Math.abs(Math.floor(b.x * 3 + b.y * 7)), kind = seed % 3;
    const bw = kind === 1 ? Math.min(b.w, D * .45) : Math.max(b.w, 34), bd = kind === 0 ? Math.min(D, bw * .45) : D;
    const roof = () => {
      g.beginPath(); const L0 = -bw / 2, T = -bd / 2;
      if (kind === 2) [[L0, T], [-L0, T], [-L0, T + bd * .45], [L0 + bw * .45, T + bd * .45], [L0 + bw * .45, -T], [L0, -T]].forEach(p => g.lineTo(p[0], p[1]));
      else g.rect(L0, T, bw, bd);
      g.closePath();
    };
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.save(); g.translate(3, 4); roof(); g.fill(); g.restore();
    const [wx, wy] = lean(b.x, b.y, 30 + seed % 3 * 14), ca = Math.cos(b.a), sa = Math.sin(b.a);
    const lx = wx * ca + wy * sa, ly = wy * ca - wx * sa;
    for (let k = 0; k < 5; k++) { g.fillStyle = b.col; roof(); g.fill(); g.fillStyle = 'rgba(0,0,0,' + (.5 - k * .05) + ')'; roof(); g.fill(); g.translate(lx / 5, ly / 5); }
    g.fillStyle = b.col; roof(); g.fill();
    g.fillStyle = fillOf(ROOF); roof(); g.fill();
    if (kind !== 2) houseTrim(bw, bd, seed);
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1.2; g.stroke();
    g.fillStyle = 'rgba(0,0,0,0.18)'; // shaded half of a pitched roof
    if (kind === 0) g.fillRect(-bw / 2, 0, bw, bd / 2); else if (kind === 1) g.fillRect(0, -bd / 2, bw / 2, bd);
    // Accent strip on the track-facing edge
    g.fillStyle = b.accent || '#e10600';
    g.fillRect(-bw / 2, -bd / 2, bw, 2.2);
    // Rooftop panels / AC units / skylights (flat detail, not side windows)
    const panels = kind === 0 ? 1 + (seed % 3) : 0;
    for (let i = 0; i < panels; i++) {
      const pw = 4 + (seed + i * 5) % 8;
      const pd = 3 + (seed + i * 3) % 6;
      const px = -bw / 2 + 4 + ((seed + i * 11) % Math.max(1, bw - pw - 8));
      const py = -bd / 2 + 5 + ((seed + i * 7) % Math.max(1, bd - pd - 10));
      g.fillStyle = i % 2 ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.12)';
      g.fillRect(px, py, pw, pd);
    }
    // Night: faint roof lights
    if (b.windows) {
      g.fillStyle = 'rgba(255,220,140,0.55)';
      for (let i = 0; i < 2 + (seed % 3); i++) {
        const lx = -bw / 2 + 6 + ((seed + i * 13) % Math.max(1, bw - 12));
        const ly = -bd / 2 + 6 + ((seed + i * 9) % Math.max(1, bd - 12));
        g.beginPath(); g.arc(lx, ly, 1.4, 0, 6.3); g.fill();
      }
    }
    g.restore();
  }

  // Advertising boards – framed panels with optional LED glow and accent stripe
  for (const b of BOARDS) {
    if (b.x < x0 - 50 || b.x > x1 + 50 || b.y < y0 - 50 || b.y > y1 + 50) continue;
    g.save();
    g.translate(b.x, b.y);
    g.rotate(b.a);
    const hw = b.w / 2, hh = b.h / 2;
    // Soft ground shadow
    g.fillStyle = 'rgba(0,0,0,0.28)';
    g.fillRect(-hw + 1.5, -hh + 2, b.w, b.h);
    // LED boards get a subtle outer glow at night / dusk
    if (b.led && (IS_NIGHT || R.wxIdx > 0)) {
      g.shadowColor = b.textCol || '#fff';
      g.shadowBlur = 10;
    }
    // Main panel
    g.fillStyle = b.col || '#111';
    g.fillRect(-hw, -hh, b.w, b.h);
    g.shadowBlur = 0;
    // Thin metallic frame
    g.strokeStyle = 'rgba(255,255,255,0.35)';
    g.lineWidth = 1.2;
    g.strokeRect(-hw, -hh, b.w, b.h);
    // Optional brand accent stripe along the top edge
    if (b.stripe) {
      g.fillStyle = b.textCol || '#e10600';
      g.fillRect(-hw, -hh, b.w, Math.max(1.5, b.h * 0.12));
    }
    // Brand text
    g.fillStyle = b.textCol || '#fff';
    const fs = Math.max(5.5, Math.min(12, b.h * 0.72));
    g.font = 'bold ' + fs + 'px system-ui, Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    // Slight letter-spacing effect via scale for longer names
    if (b.text && b.text.length > 8) {
      g.save();
      g.scale(0.92, 1);
      g.fillText(b.text, 0, b.stripe ? hh * 0.08 : 0);
      g.restore();
    } else {
      g.fillText(b.text || '', 0, b.stripe ? hh * 0.08 : 0);
    }
    // LED scan-line hint
    if (b.led) {
      g.fillStyle = 'rgba(255,255,255,0.06)';
      for (let ly = -hh + 2; ly < hh; ly += 3) {
        g.fillRect(-hw + 1, ly, b.w - 2, 1);
      }
    }
    g.restore();
  }

  // Flowers
  for (const f of FLOWERS) {
    if (f.x < x0 - 20 || f.x > x1 + 20 || f.y < y0 - 20 || f.y > y1 + 20) continue;
    for (let k = 0; k < f.n; k++) {
      const ang = k * 2.1 + f.x * 0.01;
      const rr = f.r * (0.3 + (k % 3) * 0.2);
      g.fillStyle = f.col;
      g.beginPath();
      g.arc(f.x + Math.cos(ang) * rr, f.y + Math.sin(ang) * rr, 1.6 + (k % 2), 0, 6.3);
      g.fill();
    }
  }

  // Bushes / coastal dunes
  for (const b of BUSHES) {
    if (b.x < x0 - 40 || b.x > x1 + 40 || b.y < y0 - 40 || b.y > y1 + 40) continue;
    if (b.dune) {
      // Soft sand mound (Zandvoort coastal dunes)
      const col = b.col || '#c2a878';
      g.fillStyle = raining ? '#a89068' : col;
      g.beginPath();
      g.ellipse(b.x, b.y, b.r * 1.35, b.r * 0.55, 0, 0, 6.3);
      g.fill();
      g.fillStyle = raining ? '#b8a078' : (col === '#c2a878' ? '#d4b88a' : '#e0c89a');
      g.beginPath();
      g.ellipse(b.x - b.r * 0.15, b.y - b.r * 0.12, b.r * 0.9, b.r * 0.35, 0, 0, 6.3);
      g.fill();
      // subtle shadow edge
      g.fillStyle = 'rgba(0,0,0,0.08)';
      g.beginPath();
      g.ellipse(b.x + b.r * 0.2, b.y + b.r * 0.15, b.r * 1.1, b.r * 0.28, 0, 0, 6.3);
      g.fill();
    } else if (b.hedge) {
      g.fillStyle = raining ? '#1a4a1a' : '#2d6b2d';
      g.fillRect(b.x - b.r * 1.4, b.y - b.r * 0.5, b.r * 2.8, b.r);
      g.fillStyle = raining ? '#2a5a2a' : '#3a8f3a';
      g.fillRect(b.x - b.r * 1.2, b.y - b.r * 0.7, b.r * 2.4, b.r * 0.55);
    } else {
      g.fillStyle = raining ? '#1e4d1e' : '#2d6b2d';
      g.beginPath(); g.arc(b.x, b.y, b.r, 0, 6.3); g.fill();
      g.fillStyle = raining ? '#2a5a2a' : '#3a8f3a';
      g.beginPath(); g.arc(b.x - b.r * 0.25, b.y - b.r * 0.2, b.r * 0.55, 0, 6.3); g.fill();
    }
  }

  // Picnic blankets + small tents
  for (const p of PICNICS) {
    if (p.x < x0 - 45 || p.x > x1 + 45 || p.y < y0 - 45 || p.y > y1 + 45) continue;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.a);
    if (p.tent) {
      // Simple A-frame tent
      g.fillStyle = p.col;
      g.beginPath();
      g.moveTo(-p.w * 0.6, p.h * 0.3);
      g.lineTo(0, -p.h * 0.9);
      g.lineTo(p.w * 0.6, p.h * 0.3);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.3)';
      g.lineWidth = 1;
      g.stroke();
      g.fillStyle = 'rgba(0,0,0,0.15)';
      g.beginPath();
      g.moveTo(0, -p.h * 0.9);
      g.lineTo(p.w * 0.6, p.h * 0.3);
      g.lineTo(0, p.h * 0.3);
      g.closePath();
      g.fill();
    } else {
      g.fillStyle = p.col;
      g.globalAlpha = raining ? 0.55 : 0.9;
      g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      g.strokeStyle = 'rgba(0,0,0,.25)';
      g.lineWidth = 1;
      g.strokeRect(-p.w / 2, -p.h / 2, p.w, p.h);
      g.globalAlpha = 1;
      g.fillStyle = '#d4a574';
      g.beginPath(); g.arc(-3, 2, 2.2, 0, 6.3); g.arc(4, -1, 2.2, 0, 6.3); g.fill();
      if (raining) {
        g.strokeStyle = '#333';
        g.lineWidth = 1.2;
        g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -12); g.stroke();
        g.fillStyle = Math.floor(p.x + p.y) % 2 ? '#c0392b' : '#2980b9';
        g.beginPath();
        g.moveTo(-9, -10); g.quadraticCurveTo(0, -18, 9, -10); g.closePath(); g.fill();
      }
    }
    g.restore();
  }

  // Deciduous / pine trees / coastal scrub
  for (const T of TREES) {
    let t = T;
    if (!T.scrub && T.x > x0 - 50 && T.x < x1 + 50 && T.y > y0 - 50 && T.y < y1 + 50) {
      const [ux, uy] = lean(T.x, T.y, 24), rad = T.r || 12;
      // Broad, soft cast shadow offset consistently from the canopy; layered
      // ellipses give the ground shadow a more natural penumbra.
      g.save();
      g.translate(T.x + rad * 1.05, T.y + rad * .72);
      g.rotate(-0.22);
      g.fillStyle = 'rgba(18,25,16,.07)';
      g.beginPath(); g.ellipse(0, 0, rad * 2.05, rad * 1.12, 0, 0, 6.2832); g.fill();
      g.fillStyle = 'rgba(12,18,12,.10)';
      g.beginPath(); g.ellipse(0, 0, rad * 1.65, rad * .88, 0, 0, 6.2832); g.fill();
      g.fillStyle = 'rgba(0,0,0,.16)';
      g.beginPath(); g.ellipse(0, 0, rad * 1.18, rad * .62, 0, 0, 6.2832); g.fill();
      g.restore();
      g.strokeStyle = '#4a3520'; g.lineWidth = 4; g.beginPath(); g.moveTo(T.x, T.y); g.lineTo(T.x + ux, T.y + uy); g.stroke();
      t = { ...T, x: T.x + ux, y: T.y + uy };
      if (!T.palm && (T.pine || Math.abs(Math.floor(T.x * 3 + T.y)) % 4 === 0)) {
        g.drawImage(FIR, t.x - rad * 1.4, t.y - rad * 1.4, rad * 2.8, rad * 2.8);
        continue;
      }
      if (!T.pine && !T.palm) { // leafy crown
        g.drawImage(LEAVES[Math.abs(Math.floor(T.x + T.y)) % 4], t.x - rad * 1.4, t.y - rad * 1.4, rad * 2.8, rad * 2.8);
        continue;
      }
    }
    if (t.x < x0 - 50 || t.x > x1 + 50 || t.y < y0 - 50 || t.y > y1 + 50) continue;
    if (t.scrub) {
      // Low marram / dune grass tufts (Zandvoort)
      g.strokeStyle = raining ? '#4a6a30' : '#6a8a40';
      g.lineWidth = 1.2;
      g.lineCap = 'round';
      for (let k = 0; k < 5; k++) {
        const ang = -0.6 + k * 0.3 + (t.ph || 0) * 0.1;
        g.beginPath();
        g.moveTo(t.x, t.y);
        g.quadraticCurveTo(
          t.x + Math.cos(ang) * t.r * 0.4,
          t.y - t.h * 0.5,
          t.x + Math.cos(ang) * t.r,
          t.y - t.h
        );
        g.stroke();
      }
      continue;
    }
    if (t.pine) {
      // Pine: layered triangles
      g.fillStyle = '#4a3020';
      g.fillRect(t.x - 2, t.y - 2, 4, 12);
      const layers = 3 + (Math.floor(t.h / 14));
      for (let L = 0; L < layers; L++) {
        const yy = t.y - 6 - L * (t.h / layers) * 0.7;
        const ww = t.r * (1.1 - L * 0.22);
        g.fillStyle = raining
          ? (L % 2 ? '#1a3d1a' : '#163016')
          : (L % 2 ? '#1e6b2e' : '#165a24');
        g.beginPath();
        g.moveTo(t.x, yy - ww * 1.1);
        g.lineTo(t.x - ww, yy + ww * 0.4);
        g.lineTo(t.x + ww, yy + ww * 0.4);
        g.closePath();
        g.fill();
      }
    } else {
      g.fillStyle = '#5a3a1a';
      g.fillRect(t.x - 2.5, t.y - 2, 5, 11);
      g.fillStyle = raining ? '#1e4d1e' : '#228b22';
      g.beginPath(); g.arc(t.x, t.y - t.h * 0.35, t.r, 0, 6.3); g.fill();
      g.fillStyle = raining ? '#2a5a2a' : '#2e9b2e';
      g.beginPath(); g.arc(t.x - t.r * 0.3, t.y - t.h * 0.4, t.r * 0.65, 0, 6.3); g.fill();
      g.fillStyle = raining ? '#163d16' : '#196619';
      g.beginPath(); g.arc(t.x + t.r * 0.25, t.y - t.h * 0.3, t.r * 0.55, 0, 6.3); g.fill();
    }
  }

  // Palm trees
  for (const p of PALMS) {
    if (p.x < x0 - 40 || p.x > x1 + 40 || p.y < y0 - 40 || p.y > y1 + 40) continue;
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.lean);
    // Trunk
    g.strokeStyle = '#8B6914';
    g.lineWidth = 3.2;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(0, 4);
    g.quadraticCurveTo(p.lean * 20, -p.h * 0.5, p.lean * 8, -p.h);
    g.stroke();
    // Fronds
    const tipX = p.lean * 8, tipY = -p.h;
    const frondCol = raining ? '#1a5a1a' : '#2e8b2e';
    g.strokeStyle = frondCol;
    g.lineWidth = 1.8;
    for (let k = 0; k < 7; k++) {
      const ang = -1.2 + k * 0.4 + Math.sin(p.ph + k) * 0.08;
      const len = 14 + (k % 3) * 3;
      g.beginPath();
      g.moveTo(tipX, tipY);
      g.quadraticCurveTo(
        tipX + Math.cos(ang) * len * 0.6,
        tipY + Math.sin(ang) * len * 0.5 - 4,
        tipX + Math.cos(ang) * len,
        tipY + Math.sin(ang) * len * 0.3
      );
      g.stroke();
    }
    g.restore();
  }

  // Street lamps / floodlight towers
  for (const L of LAMPS) {
    if (L.x < x0 - 40 || L.x > x1 + 40 || L.y < y0 - 40 || L.y > y1 + 40) continue;
    g.save();
    g.translate(L.x, L.y);
    g.rotate(L.a);
    g.fillStyle = '#333';
    g.fillRect(-1.5, -L.h, 3, L.h);
    if (L.tower) {
      // Floodlight head
      g.fillStyle = '#555';
      g.fillRect(-10, -L.h - 5, 20, 6);
      if (IS_NIGHT) {
        g.fillStyle = 'rgba(255,250,210,1)';
        g.beginPath(); g.arc(0, -L.h - 2, 4, 0, 6.3); g.fill();
        // brighter light cone
        g.fillStyle = 'rgba(255,245,200,0.16)';
        g.beginPath();
        g.moveTo(-8, -L.h);
        g.lineTo(-32, 14);
        g.lineTo(32, 14);
        g.lineTo(8, -L.h);
        g.closePath();
        g.fill();
        // soft outer glow
        g.fillStyle = 'rgba(255,240,180,0.06)';
        g.beginPath();
        g.moveTo(-12, -L.h);
        g.lineTo(-48, 22);
        g.lineTo(48, 22);
        g.lineTo(12, -L.h);
        g.closePath();
        g.fill();
      }
    } else {
      // Street lamp head
      g.fillStyle = '#444';
      g.fillRect(-4.5, -L.h - 2.5, 9, 3.5);
      if (IS_NIGHT) {
        g.fillStyle = 'rgba(255,235,160,1)';
        g.beginPath(); g.arc(0, -L.h - 1, 3, 0, 6.3); g.fill();
        g.fillStyle = 'rgba(255,230,150,0.18)';
        g.beginPath();
        g.moveTo(-4, -L.h);
        g.lineTo(-14, 8);
        g.lineTo(14, 8);
        g.lineTo(4, -L.h);
        g.closePath();
        g.fill();
      }
    }
    g.restore();
  }
}


const LM_NAMES = { wheel: 'BIG WHEEL', coaster: 'ROLLER COASTER', castle: 'CASTLE', fort: 'FORT', palace: 'ROYAL VILLA', tower: 'TOWER', mosque: 'MOSQUE', casino: 'CASINO', marina: 'MARINA', hotel: 'HOTEL', stadium: 'STADIUM' };
/** Place a landmark beside the track at fractional distance along the lap (0..1). */
function landmarkAt(frac, side, dist, props) {
  if (!N || !X) return;
  const i = Math.floor(((frac % 1) + 1) % 1 * N) % N;
  const s = side >= 0 ? 1 : -1;
  props.k = /lake|forest|dunes|desert/.test(props.type) ? 1.6 : 2.3;
  if (!props.name && LM_NAMES[props.type]) props.name = LM_NAMES[props.type];
  if (props.type === 'tower') props.w = props.h = Math.max(props.w || 0, 46);
  const size = Math.max(props.w || 0, props.h || 0, (props.r || 0) * 2) * (props.k || 1) / 2;
  let o = (W / 2) + Math.max(dist || 55, size + WALL_OUT);
  for (let t = 0; t < 12; t++, o += 40) {
    const px = X[i] - ty[i] * o * s, py = Y[i] + tx[i] * o * s;
    if (X.every((v, j) => Math.hypot(px - v, py - Y[j]) > size + W / 2 + 20)) break;
  }
  const x = X[i] - ty[i] * o * s;
  const y = Y[i] + tx[i] * o * s;
  const a = Math.atan2(ty[i], tx[i]);
  LANDMARKS.push(Object.assign({ x, y, a, side: s }, props));
}

/** Circuit-specific top-down scenic landmarks (roofs / footprints only). */
function buildLandmarks(ci) {
  LANDMARKS = [];
  if (!N || !X) return;
  const Lmk = {
    // Australia – Albert Park lake + city blocks
    0: () => { landmarkAt(0.15, 1, 70, { type: 'lake', w: 90, h: 50, col: '#2a6a9a' }); landmarkAt(0.55, -1, 60, { type: 'skyline', w: 100, h: 28, col: '#7a8088' }); },
    // China – Shanghai tower footprint + bridge
    1: () => { landmarkAt(0.35, 1, 80, { type: 'tower', w: 22, h: 22, col: '#c0c4cc', accent: '#e10600' }); landmarkAt(0.7, -1, 55, { type: 'bridge', w: 70, h: 14, col: '#666' }); },
    // Japan – Suzuka Motopia / Circuit Wheel (real amusement park beside the track)
    2: () => {
      landmarkAt(0.42, 1, 75, { type: 'park', w: 95, h: 60, col: '#3d8b5a', name: 'SUZUKA AMUSEMENT PARK' });
      landmarkAt(0.47, 1, 90, { type: 'wheel', r: 30, col: '#f4a261' });
      landmarkAt(0.37, 1, 90, { type: 'coaster', w: 80, h: 44, col: '#c1121f' });
      landmarkAt(0.48, 1, 68, { type: 'hangar', w: 36, h: 22, col: '#d0d4d8' });
    },
    // Bahrain – desert fort / tower
    3: () => { landmarkAt(0.25, 1, 70, { type: 'fort', w: 48, h: 36, col: '#c4a574' }); landmarkAt(0.8, -1, 65, { type: 'tower', w: 16, h: 16, col: '#d4b896' }); },
    // Jeddah – corniche towers
    4: () => { landmarkAt(0.2, 1, 50, { type: 'skyline', w: 110, h: 32, col: '#3a4050' }); landmarkAt(0.6, -1, 48, { type: 'tower', w: 18, h: 18, col: '#5a6070' }); },
    // Miami – marina + stadium
    5: () => { landmarkAt(0.3, 1, 60, { type: 'stadium', w: 70, h: 45, col: '#e8e8e8' }); landmarkAt(0.65, -1, 55, { type: 'marina', w: 60, h: 30, col: '#2a7aaa' }); },
    // Imola – village / park
    6: () => { landmarkAt(0.5, 1, 60, { type: 'village', w: 55, h: 30, col: '#b08060' }); landmarkAt(0.2, -1, 55, { type: 'park', w: 50, h: 40, col: '#3a7a4a' }); },
    // Monaco – casino + harbor
    7: () => { landmarkAt(0.55, 1, 42, { type: 'casino', w: 36, h: 28, col: '#d4af37' }); landmarkAt(0.15, -1, 40, { type: 'marina', w: 70, h: 28, col: '#1a5a8a' }); },
    // Barcelona – main grandstand block
    8: () => { landmarkAt(0.05, 1, 55, { type: 'grandstand', w: 90, h: 22, col: '#4a4a52' }); landmarkAt(0.6, -1, 60, { type: 'hill', w: 70, h: 35, col: '#5a7a4a' }); },
    // Canada – island park / bridge
    9: () => { landmarkAt(0.35, 1, 55, { type: 'park', w: 60, h: 45, col: '#2f6b3c' }); landmarkAt(0.7, -1, 50, { type: 'bridge', w: 55, h: 12, col: '#555' }); },
    // Austria – alpine hills + RB mark
    10: () => { landmarkAt(0.3, 1, 70, { type: 'hill', w: 80, h: 40, col: '#4a7a3a' }); landmarkAt(0.05, -1, 50, { type: 'tower', w: 14, h: 14, col: '#00205b' }); },
    // Silverstone – Wing + paddock hangars in open countryside
    11: () => {
      landmarkAt(0.08, 1, 60, { type: 'wing', w: 80, h: 28, col: '#c0c4c8' });
      landmarkAt(0.5, -1, 55, { type: 'hangar', w: 55, h: 30, col: '#6a7078' });
      landmarkAt(0.12, -1, 50, { type: 'grandstand', w: 90, h: 22, col: '#4a4a52' });
      landmarkAt(0.7, 1, 65, { type: 'hill', w: 70, h: 30, col: '#5a7a40' });
    },
    // Spa – forest + pavilion
    12: () => { landmarkAt(0.25, 1, 65, { type: 'forest', w: 100, h: 50, col: '#1e4a28' }); landmarkAt(0.55, -1, 55, { type: 'village', w: 40, h: 24, col: '#8a7060' }); },
    // Hungary – stadium-style stands
    13: () => { landmarkAt(0.1, 1, 55, { type: 'stadium', w: 65, h: 40, col: '#d0d0d0' }); landmarkAt(0.7, -1, 60, { type: 'hill', w: 55, h: 30, col: '#6a8a4a' }); },
    // Zandvoort – coastal dunes + Arena stands + main grandstand
    14: () => {
      landmarkAt(0.35, 1, 55, { type: 'dunes', w: 100, h: 40, col: '#c2a36b' });
      landmarkAt(0.55, -1, 50, { type: 'dunes', w: 70, h: 30, col: '#b8956a' });
      landmarkAt(0.1, -1, 48, { type: 'grandstand', w: 85, h: 22, col: '#3a3a42' });
      landmarkAt(0.72, 1, 48, { type: 'stadium', w: 60, h: 40, col: '#2a2a32' });
      landmarkAt(0.12, 1, 45, { type: 'plaza', w: 36, h: 36, col: '#ff6600' });
    },
    // Monza – Parco Reale dense woodland + Alta Velocità stands
    15: () => {
      landmarkAt(0.35, 1, 70, { type: 'forest', w: 120, h: 60, col: '#1e4a28' });
      landmarkAt(0.55, -1, 65, { type: 'forest', w: 90, h: 50, col: '#2a5a32' });
      landmarkAt(0.85, -1, 55, { type: 'palace', w: 48, h: 32, col: '#c4b090' });
      landmarkAt(0.05, 1, 50, { type: 'grandstand', w: 100, h: 24, col: '#5a5a62' });
    },
    // Baku – old city / castle
    16: () => {
      landmarkAt(0.52, 1, 90, { type: 'castle', w: 70, h: 56, col: '#b59b74', k: 1.8, name: 'OLD CITY CASTLE' });
      landmarkAt(0.46, -1, 90, { type: 'tower', w: 30, h: 30, col: '#c2a47a', accent: '#8a6a48', k: 1.8, name: 'MAIDEN TOWER' });
      landmarkAt(0.62, -1, 120, { type: 'flames', r: 30, k: 2, name: 'FLAME TOWERS' });
      landmarkAt(0.04, -1, 110, { type: 'castle', w: 90, h: 34, col: '#d8c9a3', k: 1.6, name: 'GOVERNMENT HOUSE' });
      landmarkAt(0.88, 1, 140, { type: 'lake', w: 190, h: 70, col: '#2a7fb0', k: 2, name: 'CASPIAN SEA' });
    },
    // Singapore – hotel / marina bay
    17: () => { landmarkAt(0.5, 1, 50, { type: 'hotel', w: 50, h: 30, col: '#d8dce0' }); landmarkAt(0.75, -1, 45, { type: 'marina', w: 65, h: 28, col: '#1a4a6a' }); landmarkAt(0.3, 1, 55, { type: 'wheel', r: 16, col: '#e0e0e0' }); },
    // Austin – observation tower
    18: () => { landmarkAt(0.2, 1, 70, { type: 'tower', w: 14, h: 14, col: '#e10600' }); landmarkAt(0.6, -1, 60, { type: 'hill', w: 70, h: 35, col: '#6b8f4e' }); },
    // Mexico – stadium
    19: () => { landmarkAt(0.15, 1, 55, { type: 'stadium', w: 75, h: 50, col: '#f0f0f0' }); landmarkAt(0.7, -1, 55, { type: 'plaza', w: 35, h: 35, col: '#c8102e' }); },
    // Brazil – lake + city edge
    20: () => { landmarkAt(0.45, 1, 65, { type: 'lake', w: 70, h: 40, col: '#2a6a8a' }); landmarkAt(0.85, -1, 55, { type: 'skyline', w: 70, h: 24, col: '#6a7078' }); },
    // Las Vegas – strip
    21: () => { landmarkAt(0.3, 1, 48, { type: 'skyline', w: 120, h: 34, col: '#3a3550' }); landmarkAt(0.6, -1, 50, { type: 'hotel', w: 40, h: 28, col: '#c9a227' }); },
    // Qatar – stadium
    22: () => { landmarkAt(0.12, 1, 60, { type: 'stadium', w: 80, h: 48, col: '#e8e4dc' }); landmarkAt(0.7, -1, 55, { type: 'desert', w: 90, h: 40, col: '#c2a36b' }); },
    // UAE – Yas Marina hotel bridge + marina (iconic over-track hotel)
    23: () => {
      landmarkAt(0.55, 1, 55, { type: 'hotel', w: 70, h: 36, col: '#f5f5f5' });
      landmarkAt(0.58, 1, 58, { type: 'tower', name: 'YAS TOWER', w: 24, h: 24, col: '#111', accent: '#e10600' });
      landmarkAt(0.52, -1, 50, { type: 'hotel', w: 50, h: 28, col: '#e8e8e8' });
      landmarkAt(0.2, -1, 55, { type: 'marina', w: 75, h: 32, col: '#1a5a7a' });
      landmarkAt(0.75, 1, 60, { type: 'grandstand', w: 80, h: 20, col: '#3a3a42' });
    },
    // Portimão – hills
    24: () => { landmarkAt(0.35, 1, 65, { type: 'hill', w: 85, h: 40, col: '#7a9a4a' }); landmarkAt(0.7, -1, 60, { type: 'village', w: 40, h: 22, col: '#c4a080' }); },
    // Istanbul – mosque footprint
    25: () => { landmarkAt(0.4, 1, 70, { type: 'mosque', w: 40, h: 40, col: '#d8d0c0' }); landmarkAt(0.75, -1, 55, { type: 'forest', w: 60, h: 35, col: '#2a5a30' }); },
    // Hockenheim – Motodrom bowl
    26: () => { landmarkAt(0.15, 1, 55, { type: 'stadium', w: 70, h: 45, col: '#d0d4d8' }); landmarkAt(0.6, -1, 60, { type: 'forest', w: 80, h: 40, col: '#1e4a28' }); },
    // Paul Ricard – blue zone marker buildings
    27: () => {},
    // Madrid – city
    28: () => { landmarkAt(0.3, 1, 55, { type: 'skyline', w: 95, h: 30, col: '#6a7078' }); landmarkAt(0.7, -1, 50, { type: 'plaza', w: 36, h: 36, col: '#c0a060' }); },
    // Sepang – twin towers / tropical
    29: () => { landmarkAt(0.2, 1, 65, { type: 'tower', w: 16, h: 16, col: '#c0c0c0' }); landmarkAt(0.22, 1, 72, { type: 'tower', w: 16, h: 16, col: '#c0c0c0' }); landmarkAt(0.6, -1, 60, { type: 'forest', w: 90, h: 45, col: '#1a5a28' }); }
  };
  const fn = Lmk[ci | 0];
  if (fn) fn();
}

function drawLandmarks(x0, x1, y0, y1) {
  if (!LANDMARKS || !LANDMARKS.length) return;
  const boost = (R && R.flyover) ? 1.25 : 1; // pop a bit during the flyover
  for (const L of LANDMARKS) {
    if (L.x < x0 - 120 || L.x > x1 + 120 || L.y < y0 - 120 || L.y > y1 + 120) continue;
    g.save();
    g.translate(L.x, L.y);
    g.rotate(L.a || 0);
    g.scale(boost * (L.k || 1), boost * (L.k || 1));
    const col = L.col || '#888';
    g.fillStyle = col;
    const w = L.w || 50, h = L.h || 36, box = (x, y, bw, bh, c) => { g.fillStyle = c; g.fillRect(x, y, bw, bh); };
    const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); };
    const now = performance.now() / 1000;
    if (L.type === 'oval') {
      g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, w / 2, h / 2, 0, 0, 6.2832); g.fill(); g.lineWidth = 4; g.strokeStyle = '#d8ceb4'; g.stroke();
      dot(0, 0, w * .22, '#d8ceb4'); dot(0, 0, w * .16, '#4aa3d8'); dot(0, 0, 3 + Math.sin(now * 3), '#fff');
    } else if (L.type === 'castle' || L.type === 'fort' || L.type === 'palace') {
      box(-w / 2 + 4, -h / 2 + 5, w, h, '#0005'); box(-w / 2, -h / 2, w, h, col); box(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12, '#6e5c45');
      for (let x = -w / 2; x < w / 2; x += 9) { box(x, -h / 2 - 3, 5, 6, col); box(x, h / 2 - 3, 5, 6, col); }
      box(-10, -10, 20, 20, col); box(-5, -5, 10, 10, '#8a2f22');
      for (const x of [-w / 2, w / 2]) for (const y of [-h / 2, h / 2]) { dot(x, y, 9, col); dot(x, y, 6, '#8a2f22'); dot(x, y, 2, '#e8d9b0'); }
    } else if (L.type === 'tower') {
      const r = Math.max(w, 24) * .65;
      box(0, -r * .3, r * 2.6, r * .6, '#0004');
      dot(0, 0, r, col); dot(0, 0, r * .75, L.accent || '#e10600'); dot(0, 0, r * .55, '#dde6ee'); dot(0, 0, r * .25, '#35506b'); dot(0, 0, 2, Math.sin(now * 4) > 0 ? '#f33' : '#fff');
    } else if (L.type === 'wheel') {
      const r = L.r || 20; g.strokeStyle = '#eef'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r, 0, 6.2832); g.stroke();
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + now * .3, x = Math.cos(a) * r, y = Math.sin(a) * r; g.beginPath(); g.moveTo(0, 0); g.lineTo(x, y); g.stroke(); dot(x, y, r * .13, ['#e63946', '#ffd166', '#2a9df4'][i % 3]); }
      dot(0, 0, r * .18, '#f4a261');
    } else if (L.type === 'coaster') {
      const pt = t => [Math.sin(t) * w / 2, Math.sin(t * 2) * h / 2];
      for (const [lw, c] of [[7, '#eee'], [4, '#c1121f']]) { g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); for (let t = 0; t <= 6.3; t += .1) g.lineTo(...pt(t)); g.stroke(); }
      for (let i = 0; i < 4; i++) dot(...pt(now * 1.2 - i * .13), 4, '#ffd166');
    } else if (L.type === 'village' || L.type === 'plaza' || L.type === 'hangar' || L.type === 'wing' || L.type === 'bridge') {
      const n = L.type === 'village' ? 4 : 3;
      for (let i = 0; i < n; i++) { const bw = w / n - 3, x = -w / 2 + i * w / n; box(x + 3, -h / 2 + 4, bw, h, '#0005'); box(x, -h / 2, bw, h, L.type === 'village' ? ['#c65d3b', '#d9a066'][i % 2] : col); box(x, -1, bw, 2, '#fff8'); }
    } else if (L.type === 'flames') {
      for (const [dx, dy] of [[-20, 8], [0, -14], [20, 8]]) {
        g.fillStyle = '#2f9fd8'; g.beginPath(); g.moveTo(dx, dy - 24); g.quadraticCurveTo(dx + 18, dy, dx, dy + 14); g.quadraticCurveTo(dx - 12, dy, dx, dy - 24); g.fill();
        g.fillStyle = '#ff7a2a'; g.beginPath(); g.arc(dx, dy + 3, 4, 0, 6.3); g.fill();
      }
    } else if (L.type === 'wheel') {
      g.beginPath(); g.arc(0, 0, L.r || 16, 0, 6.3); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2; g.stroke();
      g.strokeStyle = L.col || '#ccc';
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * (L.r || 16), Math.sin(a) * (L.r || 16)); g.stroke();
      }
    } else if (L.type === 'tower') {
      g.fillRect(-(L.w || 16) / 2, -(L.h || 16) / 2, L.w || 16, L.h || 16);
      g.fillStyle = L.accent || '#e10600';
      g.fillRect(-(L.w || 16) / 2, -(L.h || 16) / 2, L.w || 16, 3);
    } else if (L.type === 'mosque') {
      g.beginPath(); g.arc(0, 0, (L.w || 40) / 2, 0, 6.3); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.beginPath(); g.arc(0, 0, (L.w || 40) / 5, 0, 6.3); g.fill();
    } else if (L.type === 'lake' || L.type === 'marina') {
      g.beginPath();
      g.ellipse(0, 0, (L.w || 60) / 2, (L.h || 30) / 2, 0, 0, 6.3);
      g.fill();
    } else if (L.type === 'forest' || L.type === 'park' || L.type === 'dunes' || L.type === 'desert' || L.type === 'hill') {
      g.beginPath();
      g.ellipse(0, 0, (L.w || 70) / 2, (L.h || 35) / 2, 0, 0, 6.3);
      g.fill();
      if (L.type === 'forest' || L.type === 'park') {
        g.fillStyle = 'rgba(0,0,0,0.12)';
        for (let i = 0; i < 6; i++) g.fillRect(-L.w / 3 + i * 10, -4, 5, 8);
      }
    } else if (L.type === 'stadium' || L.type === 'grandstand') {
      g.fillRect(-(L.w || 60) / 2, -(L.h || 40) / 2, L.w || 60, L.h || 40);
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2;
      g.strokeRect(-(L.w || 60) / 2, -(L.h || 40) / 2, L.w || 60, L.h || 40);
      g.fillStyle = 'rgba(0,0,0,0.15)';
      g.fillRect(-(L.w || 60) / 2 + 4, -(L.h || 40) / 2 + 4, (L.w || 60) - 8, (L.h || 40) - 8);
    } else {
      // generic footprint: skyline, hotel, casino, castle, village, hangar, wing, plaza, bridge, coaster, palace
      g.fillRect(-(L.w || 40) / 2, -(L.h || 24) / 2, L.w || 40, L.h || 24);
      g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1;
      g.strokeRect(-(L.w || 40) / 2, -(L.h || 24) / 2, L.w || 40, L.h || 24);
      if (L.type === 'skyline') {
        g.fillStyle = 'rgba(255,255,255,0.1)';
        for (let i = 0; i < 5; i++) g.fillRect(-(L.w || 40) / 2 + 4 + i * ((L.w || 40) / 5), -(L.h || 24) / 2 + 3, 6, (L.h || 24) - 6);
      }
      if (L.type === 'casino' || L.type === 'hotel') {
        g.fillStyle = L.accent || 'rgba(255,215,0,0.35)';
        g.fillRect(-(L.w || 40) / 2, -(L.h || 24) / 2, L.w || 40, 3);
      }
    }
    // Procedural surface detail for architectural landmarks (stone courses, facade panels and windows).
    if (/castle|fort|palace|village|plaza|hangar|wing|bridge|stadium|grandstand|skyline|hotel|casino|mosque/.test(L.type)) {
      const fw = w || 50, fh = h || 36;
      g.save();
      g.beginPath(); g.rect(-fw / 2 - 1, -fh / 2 - 1, fw + 2, fh + 2); g.clip();
      if (/castle|fort|palace/.test(L.type)) {
        // Irregular masonry blocks and subtle mortar joints.
        for (let yy = -fh / 2 + 5, row = 0; yy < fh / 2; yy += 7, row++) {
          g.strokeStyle = row % 2 ? 'rgba(55,43,31,.32)' : 'rgba(255,244,218,.28)'; g.lineWidth = 1;
          g.beginPath(); g.moveTo(-fw / 2, yy); g.lineTo(fw / 2, yy); g.stroke();
          for (let xx = -fw / 2 + (row % 2 ? 5 : 12); xx < fw / 2; xx += 18) {
            g.beginPath(); g.moveTo(xx, yy - 6); g.lineTo(xx, yy); g.stroke();
          }
        }
        for (let xx = -fw / 2 + 8; xx < fw / 2 - 4; xx += 16) {
          box(xx, -fh / 2 + 11, 5, 8, '#26303a'); box(xx + 1, -fh / 2 + 12, 3, 2, '#d7c49c');
        }
      } else if (/stadium|grandstand/.test(L.type)) {
        for (let yy = -fh / 2 + 5; yy < fh / 2; yy += 5) { box(-fw / 2, yy, fw, 1, 'rgba(255,255,255,.28)'); box(-fw / 2, yy + 2, fw, 1, 'rgba(0,0,0,.22)'); }
        box(-fw / 2 + 4, -fh / 2 + 3, fw - 8, 3, '#d8dde3');
      } else {
        // Repeating glazing, mullions and facade bands make plain blocks read as buildings.
        const cols = Math.max(2, Math.floor(fw / 11)), rows = Math.max(1, Math.floor(fh / 10));
        for (let rr = 0; rr < rows; rr++) for (let cc = 0; cc < cols; cc++) {
          const wx = -fw / 2 + 5 + cc * ((fw - 10) / cols), wy = -fh / 2 + 5 + rr * ((fh - 10) / rows);
          box(wx, wy, 4, 5, (rr + cc) % 4 === 0 ? '#e5d6a5' : '#354b5b');
          box(wx + .5, wy + .5, 3, 1, 'rgba(255,255,255,.42)');
        }
        for (let yy = -fh / 2 + 2; yy < fh / 2; yy += 9) box(-fw / 2, yy, fw, 1, 'rgba(255,255,255,.2)');
      }
      // Edge bevel and a soft directional highlight unify the texture with the scene lighting.
      g.strokeStyle = 'rgba(255,255,255,.32)'; g.lineWidth = 1; g.strokeRect(-fw / 2 + .5, -fh / 2 + .5, fw - 1, fh - 1);
      g.strokeStyle = 'rgba(0,0,0,.24)'; g.strokeRect(-fw / 2 + 1.5, -fh / 2 + 1.5, fw - 3, fh - 3);
      g.restore();
    }
    g.restore();
    if (L.name && !(L.type === 'tower' && L.name === 'TOWER' && L.w < 12)) { g.save(); g.font = 'bold 13px system-ui'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#000a'; g.fillStyle = '#fff'; const ly = L.y + (L.h || (L.r || 20) * 2) * (L.k || 1) / 2 + 12; g.strokeText(L.name, L.x, ly); g.fillText(L.name, L.x, ly); g.restore(); }
  }
}

