/* Trees, bushes, buildings and scenery drawing */
// ── Scenery: trees, bushes, picnic blankets (permanent circuits only) ──
function buildScenery(ci) {
  TREES = []; PICNICS = []; BUSHES = []; BUILDINGS = []; LAMPS = []; BOARDS = []; FLOWERS = []; PALMS = [];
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
    // ── Street circuit: buildings, lamps, palms, billboards ──
    // Buildings outside the barrier (city block feel)
    for (let base = 2; base < N - 2; base += 4 + (rnd() * 5 | 0)) {
      const i = base % N;
      for (const s of (rnd() < 0.5 ? [1, -1] : [-1, 1])) {
        if (!clear(i, s, B + 30, B + 15)) continue;
        const o = B + 28 + rnd() * 50;
        if (!clear(i, s, o, o - 20)) continue;
        const bw = 22 + rnd() * 38, bh = 28 + rnd() * 70;
        // A building is drawn from its anchor back towards −y; on the + side that is towards the
        // track, so push it out until its near face is clear of the barrier.
        const oo = s > 0 ? Math.max(o, B + 6 + bh) : o;
        if (oo !== o && !clear(i, s, oo, oo - 20)) continue;
        const px = X[i] - ty[i] * oo * s, py = Y[i] + tx[i] * oo * s;
        const a = Math.atan2(ty[i], tx[i]);
        const cols = IS_NIGHT
          ? ['#2a2e38', '#32363f', '#3a3e48', '#252830', '#1e222a']
          : ['#8a8e96', '#9aa0aa', '#7a7e86', '#b0b4bc', '#6a6e76', '#c4b8a0', '#a89880'];
        const windows = IS_NIGHT && rnd() < 0.7;
        BUILDINGS.push({
          x: px, y: py, a, w: bw, h: bh,
          col: cols[rnd() * cols.length | 0],
          accent: ['#e10600', '#1e41ff', '#00d2be', '#ff8000', '#c0c0c0'][rnd() * 5 | 0],
          windows, ph: rnd() * 6.28
        });
        break;
      }
    }
    // Street lamps along both sides
    for (let base = 1; base < N - 1; base += 6 + (rnd() * 4 | 0)) {
      const i = base % N;
      for (const s of [1, -1]) {
        if (rnd() > 0.85) continue;
        if (!clear(i, s, B + 8, B)) continue;
        const o = B + 6 + rnd() * 12;
        const px = X[i] - ty[i] * o * s, py = Y[i] + tx[i] * o * s;
        const a = Math.atan2(ty[i], tx[i]) + (s > 0 ? -Math.PI / 2 : Math.PI / 2);
        LAMPS.push({ x: px, y: py, a, h: 18 + rnd() * 8 });
      }
    }
    // Palm trees on tropical / desert street tracks
    if (palmsHere) {
      for (let base = 5; base < N - 5; base += 8 + (rnd() * 7 | 0)) {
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
    // Billboard / LED walls along the barrier
    for (let base = 8; base < N - 8; base += 14 + (rnd() * 10 | 0)) {
      const i = base % N;
      const s = rnd() < 0.5 ? 1 : -1;
      if (!clear(i, s, B + 4, B)) continue;
      const o = B + 2 + rnd() * 6;
      const px = X[i] - ty[i] * o * s, py = Y[i] + tx[i] * o * s;
      const a = Math.atan2(ty[i], tx[i]);
      const brands = ['ROLEX', 'PIRELLI', 'AWS', 'DHL', 'HEINEKEN', 'MSC', 'LENOVO', 'CRYPTO.com'];
      BOARDS.push({
        x: px, y: py, a, s,
        w: 28 + rnd() * 22, h: 10 + rnd() * 6,
        col: ['#111', '#1a1a22', '#0a1628', '#220011'][rnd() * 4 | 0],
        text: brands[rnd() * brands.length | 0],
        textCol: ['#fff', '#e10600', '#00d2be', '#ffd700'][rnd() * 4 | 0]
      });
    }
    return;
  }

  // ── Permanent circuit scenery ──
  // Trees (deciduous + occasional pine)
  for (let base = 2; base < N - 2; base += 5 + (rnd() * 5 | 0)) {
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
  // Advertising boards along barrier (outside)
  for (let base = 6; base < N - 6; base += 11 + (rnd() * 8 | 0)) {
    const i = base % N;
    const s = rnd() < 0.5 ? 1 : -1;
    if (!clear(i, s, B + 2, B - 5)) continue;
    const o = B + 1 + rnd() * 5;
    const px = X[i] - ty[i] * o * s, py = Y[i] + tx[i] * o * s;
    const a = Math.atan2(ty[i], tx[i]);
    const brands = ['ROLEX', 'PIRELLI', 'AWS', 'DHL', 'HEINEKEN', 'MSC', 'TAG HEUER', 'ARGO'];
    BOARDS.push({
      x: px, y: py, a, s,
      w: 24 + rnd() * 20, h: 8 + rnd() * 5,
      col: ['#111', '#1a1a22', '#0d1b2a'][rnd() * 3 | 0],
      text: brands[rnd() * brands.length | 0],
      textCol: ['#fff', '#e10600', '#00d2be', '#ffd700'][rnd() * 4 | 0]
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
}

function drawScenery(w, h, z) {
  if (!R) return;
  const hx = w / z / 2, hy = h / z / 2;
  const x0 = R.cx - hx, x1 = R.cx + hx, y0 = R.cy - hy, y1 = R.cy + hy;
  const raining = R.wxIdx > 0;

  // Buildings (street)
  for (const b of BUILDINGS) {
    if (b.x < x0 - 80 || b.x > x1 + 80 || b.y < y0 - 80 || b.y > y1 + 80) continue;
    g.save();
    g.translate(b.x, b.y);
    g.rotate(b.a);
    // Shadow
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillRect(-b.w / 2 + 3, 2, b.w, b.h * 0.15);
    // Body
    g.fillStyle = b.col;
    g.fillRect(-b.w / 2, -b.h, b.w, b.h);
    // Roof strip
    g.fillStyle = b.accent;
    g.fillRect(-b.w / 2, -b.h, b.w, 3);
    // Windows
    if (b.windows) {
      const cols = 2 + Math.floor(b.w / 12);
      const rows = 2 + Math.floor(b.h / 14);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const lit = ((Math.floor(b.x * 3 + b.y + r * 7 + c * 3) + Math.floor(performance.now() / 2000)) % 5) !== 0;
          g.fillStyle = lit ? 'rgba(255,230,150,0.85)' : 'rgba(40,50,70,0.6)';
          g.fillRect(-b.w / 2 + 4 + c * (b.w - 8) / cols, -b.h + 6 + r * (b.h - 12) / rows, Math.max(2, (b.w - 8) / cols - 2), Math.max(2, (b.h - 12) / rows - 2));
        }
      }
    } else {
      g.fillStyle = 'rgba(0,0,0,0.15)';
      const cols = 2 + Math.floor(b.w / 14);
      const rows = 2 + Math.floor(b.h / 16);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          g.fillRect(-b.w / 2 + 4 + c * (b.w - 8) / cols, -b.h + 6 + r * (b.h - 12) / rows, Math.max(2, (b.w - 8) / cols - 2), Math.max(2, (b.h - 12) / rows - 2));
        }
      }
    }
    g.restore();
  }

  // Advertising boards
  for (const b of BOARDS) {
    if (b.x < x0 - 40 || b.x > x1 + 40 || b.y < y0 - 40 || b.y > y1 + 40) continue;
    g.save();
    g.translate(b.x, b.y);
    g.rotate(b.a);
    g.fillStyle = b.col;
    g.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
    g.strokeStyle = 'rgba(255,255,255,0.25)';
    g.lineWidth = 1;
    g.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);
    g.fillStyle = b.textCol;
    g.font = 'bold ' + Math.max(6, Math.min(11, b.h * 0.7)) + 'px system-ui';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(b.text, 0, 0);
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

  // Bushes
  for (const b of BUSHES) {
    if (b.x < x0 - 30 || b.x > x1 + 30 || b.y < y0 - 30 || b.y > y1 + 30) continue;
    if (b.hedge) {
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

  // Deciduous / pine trees
  for (const t of TREES) {
    if (t.x < x0 - 50 || t.x > x1 + 50 || t.y < y0 - 50 || t.y > y1 + 50) continue;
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
