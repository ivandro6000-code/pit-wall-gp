/* Marshal posts and flag waving */
// ── Marshal posts & flag waving ───────────────────────────────
function buildMarshals() {
  MARSHALS = [];
  if (!N || !X) return;
  // Place posts every ~8–12% of the lap, offset outside the barrier on both sides where clear
  const spacing = Math.max(14, Math.floor(N / 24)); // denser posts for better coverage
  const B = W / 2 + Math.max(52, WALL_OUT); // outside barrier – room for big white booths
  let seed = (Math.round(L) * 4243 + N * 17) >>> 0;
  const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const clear = (i, s, o) => {
    const px = X[i] - ty[i] * o * s, py = Y[i] + tx[i] * o * s;
    for (let j = 0; j < N; j += 3) {
      const dx = px - X[j], dy = py - Y[j];
      if (dx * dx + dy * dy < (o - 8) * (o - 8)) return false;
    }
    if (PPx && PPx.length) {
      for (let j = 0; j < PPx.length; j += 3) {
        const dx = px - PPx[j], dy = py - PPy[j];
        if (dx * dx + dy * dy < 16000) return false;
      }
    }
    return true;
  };
  for (let base = 4; base < N - 4; base += spacing) {
    const i = (base + (rnd() * 6 | 0)) % N;
    // Prefer outside of corners / clear ground; try both sides
    const sides = rnd() < 0.5 ? [1, -1] : [-1, 1];
    for (const s of sides) {
      if (!clear(i, s, B + 6)) continue;
      const o = B + 4 + rnd() * 8;
      const px = X[i] - ty[i] * o * s;
      const py = Y[i] + tx[i] * o * s;
      // Face the track
      const a = Math.atan2(ty[i], tx[i]) + (s > 0 ? -Math.PI / 2 : Math.PI / 2);
      MARSHALS.push({ i, s, x: px, y: py, a, ph: rnd() * Math.PI * 2, o });
      break; // one post per station
    }
  }
  // Always put one near start/finish on the main grandstand side if possible
  if (MARSHALS.length) {
    const sf = 0;
    const s = PS > 0 ? -1 : 1;
    if (clear(sf, s, B + 10)) {
      const o = B + 8;
      const px = X[sf] - ty[sf] * o * s, py = Y[sf] + tx[sf] * o * s;
      const a = Math.atan2(ty[sf], tx[sf]) + (s > 0 ? -Math.PI / 2 : Math.PI / 2);
      MARSHALS.unshift({ i: sf, s, x: px, y: py, a, ph: 0.5, o });
    }
  }
}

function currentMarshalFlag(marshalI) {
  // Priority: red > black (penalty) > full yellow/SC > local yellow > blue (lapped) > green
  if (!R) return { col: '#f80', wave: 0.15, label: null };
  if (R.flag === 4) return { col: '#e10600', wave: 1.4, label: 'RED' };
  const me = R.me;
  const hasPen = me && (me.dtPen > 0 || me.sgPen > 0 || me.timePen > 0 || (me.tl >= 3 && !me.fin && !me.dnf));
  if (hasPen) return { col: '#111', wave: 1.25, label: 'BLACK' };
  if (R.sc || R.scPhase === 'yellow' || R.scPhase === 'pit' || R.scPhase === 'track' || R.scPhase === 'vsc' || R.flag === 1)
    return { col: R.scPhase === 'vsc' ? '#ff9900' : '#ffcc00', wave: 1.35, label: R.scPhase === 'vsc' ? 'VSC' : 'YELLOW' };
  // Local yellow: only posts near a debris zone wave yellow
  if (marshalI != null && R.localY && R.localY.length) {
    for (const z of R.localY) {
      const d = Math.min((marshalI - z.i + N) % N, (z.i - marshalI + N) % N);
      if (d < Math.max(12, Math.floor(N * 0.06))) {
        return { col: '#ffcc00', wave: 1.3, label: 'LOCAL YELLOW' };
      }
    }
  }
  // Blue flag: cars being lapped near this post
  if (R.go && me && !me.fin && R.cars) {
    for (const c of R.cars) {
      if (c === me || c.fin || c.dnf || c.me) continue;
      if ((c.laps || 0) > (me.laps || 0) || ((c.laps || 0) === (me.laps || 0) && (c.D || 0) > (me.D || 0) + 40)) {
        const d = Math.min((marshalI - (c.pi | 0) + N) % N, ((c.pi | 0) - marshalI + N) % N);
        if (d < Math.max(10, Math.floor(N * 0.04))) {
          return { col: '#2266ff', wave: 1.2, label: 'BLUE' };
        }
      }
    }
  }
  if (R.flag === 3 || (R.flag > 0 && R.flag < 1) || (R.go && R.t < 8 && R.mode === 'race'))
    return { col: '#22cc44', wave: 1.1, label: 'GREEN' };
  if (R.go) return { col: '#22cc44', wave: 0.25, label: null };
  return { col: '#f80', wave: 0.1, label: null };
}

function inLocalYellow(pi) {
  if (!R || !R.localY || !R.localY.length || pi == null) return false;
  for (const z of R.localY) {
    const d = Math.min((pi - z.i + N) % N, (z.i - pi + N) % N);
    if (d < Math.max(14, Math.floor(N * 0.07))) return true;
  }
  return false;
}

function drawMarshals(w, h, z) {
  if (!MARSHALS.length || !R) return;
  const t = performance.now() / 1000;
  const hx = w / z / 2, hy = h / z / 2;
  const x0 = R.cx - hx, x1 = R.cx + hx, y0 = R.cy - hy, y1 = R.cy + hy;
  for (const M of MARSHALS) {
    if (M.x < x0 - 70 || M.x > x1 + 70 || M.y < y0 - 70 || M.y > y1 + 70) continue;
    const fl = currentMarshalFlag(M.i);
    g.save();
    g.translate(M.x, M.y);
    g.rotate(M.a);
    // Big pure-white marshal booth (classic FIA post)
    // Main cabin – large white box
    g.fillStyle = '#ffffff';
    g.fillRect(-26, -14, 52, 42);
    // Soft side shadow for depth
    g.fillStyle = '#e8eaf0';
    g.fillRect(-26, -14, 5, 42);
    g.fillRect(21, -14, 5, 42);
    // Dark observation window
    g.fillStyle = '#1a1e28';
    g.fillRect(-16, -4, 32, 20);
    // Window frame (light grey)
    g.strokeStyle = '#c0c4cc';
    g.lineWidth = 2;
    g.strokeRect(-16, -4, 32, 20);
    // Cross bars in window
    g.beginPath();
    g.moveTo(0, -4); g.lineTo(0, 16);
    g.moveTo(-16, 6); g.lineTo(16, 6);
    g.stroke();
    // Flat roof overhang
    g.fillStyle = '#f0f2f6';
    g.fillRect(-30, -20, 60, 7);
    // Roof lip
    g.fillStyle = '#d8dce4';
    g.fillRect(-30, -21, 60, 2.5);
    // Orange FIA identification stripe
    g.fillStyle = '#e65c00';
    g.fillRect(-26, 24, 52, 5);
    // Black base plinth
    g.fillStyle = '#222';
    g.fillRect(-26, 29, 52, 3);
    // Marshal standing in front of the booth (FIA orange suit)
    g.fillStyle = '#e65c00';
    g.beginPath();
    g.arc(0, 8, 4.2, 0, Math.PI * 2);
    g.fill();
    g.fillRect(-3.4, 10, 6.8, 13);
    g.fillStyle = '#222';
    g.fillRect(-3.2, 22, 2.5, 6);
    g.fillRect(0.7, 22, 2.5, 6);
    // Helmet
    g.fillStyle = '#1a1a1a';
    g.beginPath(); g.arc(0, 7, 4.4, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#89c';
    g.globalAlpha = 0.7;
    g.fillRect(-2.5, 5.5, 5, 2.5);
    g.globalAlpha = 1;
    // Flag pole + cloth (waving) – held higher / more visible
    const waveAmp = 0.65 * fl.wave;
    const ang = -0.65 + Math.sin(t * 4.2 + M.ph) * waveAmp;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const poleLen = 34;
    g.strokeStyle = '#bbb';
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(5, 8);
    g.lineTo(5 + ca * poleLen, 8 + sa * poleLen);
    g.stroke();
    // Flag cloth – ripple
    const fx = 5 + ca * 8, fy = 8 + sa * 8;
    const fw = 16, fh = 10;
    g.beginPath();
    const wv = t * 5.5 + M.ph;
    for (let k = 0; k <= 4; k++) {
      const u = k / 4;
      const r = Math.sin(wv - u * 3.8) * 2.2 * u * fl.wave;
      const px = fx + ca * fw * u - sa * r;
      const py = fy + sa * fw * u + ca * r;
      k ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    for (let k = 4; k >= 0; k--) {
      const u = k / 4;
      const r = Math.sin(wv - u * 3.8) * 2.2 * u * fl.wave + fh;
      g.lineTo(fx + ca * fw * u - sa * r, fy + sa * fw * u + ca * r);
    }
    g.closePath();
    g.fillStyle = fl.col;
    g.fill();
    g.lineWidth = 0.8;
    g.strokeStyle = 'rgba(0,0,0,.45)';
    g.stroke();
    // Black flag: white cross so it reads on track
    if (fl.col === '#111') {
      g.strokeStyle = '#fff';
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(fx + ca * 2, fy + sa * 2);
      g.lineTo(fx + ca * (fw - 1) - sa * fh, fy + sa * (fw - 1) + ca * fh);
      g.moveTo(fx + ca * (fw - 1), fy + sa * (fw - 1));
      g.lineTo(fx + ca * 2 - sa * fh, fy + sa * 2 + ca * fh);
      g.stroke();
    }
    // Optional label when waving hard
    if (fl.label && fl.wave > 0.8) {
      g.fillStyle = fl.col === '#111' ? '#fff' : '#111';
      g.font = 'bold 8px system-ui';
      g.textAlign = 'center';
      g.fillText(fl.label, 0, -24);
    }
    g.restore();
  }
}
