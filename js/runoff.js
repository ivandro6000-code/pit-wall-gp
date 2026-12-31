/* Run-off zones: everyone is held to 200 km/h, and a sponsor can paint them */
const RUNOFF_KMH = 200, runoffCap = () => RUNOFF_KMH / SPEED_KMH_PER_UNIT;
// known names get their own colours [background, text]; any other name uses the colour picked in Settings
const BRANDS = { 'QATAR AIRWAYS': ['#5c0f7a', '#fff'], DHL: ['#ffcc00', '#d40511'], ARAMCO: ['#00843d', '#fff'],
  PIRELLI: ['#ffd100', '#d6001c'], HEINEKEN: ['#0a6b31', '#fff'], AWS: ['#232f3e', '#ff9900'] };
const sponsor = { list: Object.keys(BRANDS).join(', '), color: '#5c0f7a' };
(() => {
  const read = k => { try { return localStorage.getItem('pitwall-runoff-' + k); } catch (e) { return null; } };
  for (const [id, key] of [['runoffSponsor', 'list'], ['runoffColor', 'color']]) {
    sponsor[key] = read(key) ?? sponsor[key];
    const el = document.getElementById(id); if (!el) continue;
    el.value = sponsor[key];
    el.oninput = () => { sponsor[key] = el.value; try { localStorage.setItem('pitwall-runoff-' + key, el.value); } catch (e) {} };
  }
})();

const inRunoff = (i, off) => RUN_T && RUN_T[i] && Math.sign(off) === RUN_S[i] && Math.abs(off) > W / 2 + 2 && Math.abs(off) < W / 2 + RUN_OUT + 4;

const offLine = aiSpace;
aiSpace = function (c, t, dt, free) {
  t = offLine(c, t, dt, free);
  const i = Math.floor(((c.D % L) + L) % L / step) % N;
  return inRunoff(i, c.off) && R.flag !== 4 && !R.sc && !R.scPhase ? Math.min(free, Math.max(runoffCap(), c.v - 40)) : t;
};

let painted = null;
function paintZones() {
  const zones = []; let z = null;
  // No runoff sponsor boards near the pit lane (entry, boxes sector, exit).
  // Margin covers the pit sector and a short run either side so boards never sit on the pit wall.
  const pitHalf = (typeof PN === 'number' ? PN : 40) + 36;
  for (let i = 0; i < N; i++) {
    const nearPit = Math.min(i, N - i) <= pitHalf;
    if (!RUN_T[i] || nearPit) { z = null; continue; }
    const o = RUN_S[i] * (W / 2 + (RUN_IN + RUN_OUT) / 2), p = [X[i] - ty[i] * o, Y[i] + tx[i] * o, Math.atan2(ty[i], tx[i])];
    if (!z || z.side !== RUN_S[i]) zones.push(z = { side: RUN_S[i], pts: [] });
    z.pts.push(p);
  }
  for (const q of zones) { q.path = new Path2D(); q.pts.forEach((p, i) => i ? q.path.lineTo(p[0], p[1]) : q.path.moveTo(p[0], p[1])); }
  return { X, list: zones.filter(q => q.pts.length >= 8) };
}
const unpainted = drawScenery;
drawScenery = function (w, h, z) {
  unpainted(w, h, z);
  const names = sponsor.list.split(',').map(n => n.trim().toUpperCase()).filter(Boolean);
  if (!R || !RUN_T || !names.length) return;
  if (!painted || painted.X !== X) painted = paintZones();
  const band = RUN_OUT - RUN_IN;
  g.save(); g.lineJoin = 'round'; g.lineCap = 'butt'; g.setLineDash([]);
  g.font = `bold ${Math.max(10, Math.min(26, band * .55))}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [n, q] of painted.list.entries()) {
    const name = names[n % names.length], [back, ink] = BRANDS[name] || [sponsor.color, '#fff'];
    g.strokeStyle = back; g.lineWidth = band; g.stroke(q.path);
    g.fillStyle = ink;
    const every = Math.max(12, Math.ceil((g.measureText(name).width + 120) / step));
    for (let i = Math.min(every, q.pts.length) >> 1; i < q.pts.length; i += every) {
      const [x, y, a] = q.pts[i];
      if (Math.abs(x - R.cx) > w / z || Math.abs(y - R.cy) > h / z) continue;
      g.save(); g.translate(x, y); g.rotate(Math.cos(a) < 0 ? a + Math.PI : a);
      g.fillText(name, 0, 0, q.pts.length * step * .9); g.restore();
    }
  }
  g.restore();
};

// Barrier & car damage – style closer to modern racing sims (F1 / AC style):
// localised structural deformation, material-correct debris, speed-scaled severity.
let DENTS = [], dentRace = null;

function barrierTypeAt(i, sd) {
  if (typeof TYRE_S !== 'undefined' && TYRE_S && TYRE_S[i] === sd) return 2;
  const block = Math.max(20, Math.round((N || 400) / 40));
  return (Math.floor(i / block) + (sd > 0 ? 2 : 0)) % 5;
}

function addDent(x, y, a, force, type) {
  if (force < 30) return;
  const near = DENTS.find(d => Math.hypot(d.x - x, d.y - y) < 11);
  if (near && force < near.force * 1.2) return;

  const f = Math.max(30, Math.min(340, force));
  const kind = type == null ? 0 : type;
  // Severity 0..1
  const sev = Math.min(1, (f - 30) / 220);

  DENTS.push({
    x, y, a, force: f, sev, kind,
    // random seed for stable variation per dent
    seed: (Math.sin(x * 0.13 + y * 0.07 + f) * 10000) | 0,
    t: R ? R.t : 0
  });
  if (DENTS.length > 64) DENTS.shift();
}

const beforeDents = drawScenery;
drawScenery = function (w, h, z) {
  beforeDents(w, h, z);
  if (!R) return;
  if (dentRace !== R) { dentRace = R; DENTS = []; }
  for (const c of R.cars || []) {
    if (!c.me && !c.dnf) c._lastV = c.v || 0;
    if (c.dnf && !c.dented && !c.me && Math.abs(c.off || 0) > W / 2 + WALL_IN - 10) {
      c.dented = true;
      const impactSpeed = Math.max(c.v || 0, c._lastV || 0, 70);
      const i = Math.floor(((c.D % L) + L) % L / step) % N;
      const sd = (c.off || 0) >= 0 ? 1 : -1;
      addDent(c.x, c.y, at(c.D, 0)[2], impactSpeed, barrierTypeAt(i, sd));
    }
  }

  for (const d of DENTS) {
    const f = d.force, sev = d.sev, kind = d.kind | 0, seed = d.seed;
    const rnd = (n) => { const x = Math.sin(seed * 0.1 + n * 12.9898) * 43758.5453; return x - Math.floor(x); };
    g.save();
    g.translate(d.x, d.y);
    g.rotate(d.a);
    g.lineJoin = 'round';
    g.lineCap = 'round';

    // Half-width of damaged section grows with severity
    const half = 10 + sev * 16;
    const depth = 3 + sev * 10;

    if (kind === 0) {
      // ── Armco: 2–3 horizontal rails kinked inward (sim-style) ──
      const rails = 3;
      for (let r = 0; r < rails; r++) {
        const y0 = -5 + r * 5;
        const kink = depth * (0.7 + r * 0.12);
        g.strokeStyle = r === 1 ? '#c5cad2' : '#6a7078';
        g.lineWidth = r === 1 ? 3.2 : 2.6;
        g.beginPath();
        g.moveTo(-half - 4, y0);
        g.lineTo(-half * 0.35, y0);
        g.quadraticCurveTo(0, y0 + kink, half * 0.35, y0);
        g.lineTo(half + 4, y0);
        g.stroke();
      }
      // posts still standing either side of the kink
      g.strokeStyle = '#3a3e46'; g.lineWidth = 2.4;
      for (const px of [-half * 0.7, half * 0.7]) {
        g.beginPath(); g.moveTo(px, -8); g.lineTo(px + (rnd(px) - 0.5) * sev * 3, 10); g.stroke();
      }
      // ground shadow under the bend
      g.fillStyle = 'rgba(0,0,0,' + (0.18 + sev * 0.15) + ')';
      g.beginPath(); g.ellipse(0, 8, half * 0.7, 2.5 + sev, 0, 0, 6.3); g.fill();
      // few metal flakes
      if (sev > 0.35) {
        g.fillStyle = '#4a4e56';
        for (let i = 0; i < 2 + (sev * 4 | 0); i++) {
          g.fillRect((rnd(i) - 0.5) * half, 6 + rnd(i + 3) * 4, 1.5 + rnd(i + 1), 0.8);
        }
      }
    } else if (kind === 1) {
      // ── Concrete: block face pushed in + chips ──
      g.fillStyle = '#9a968c';
      g.beginPath();
      g.moveTo(-half, -6);
      g.lineTo(-half * 0.3, -6 + depth * 0.3);
      g.quadraticCurveTo(0, -6 + depth, half * 0.3, -6 + depth * 0.3);
      g.lineTo(half, -6);
      g.lineTo(half, 8);
      g.lineTo(-half, 8);
      g.closePath(); g.fill();
      g.strokeStyle = '#6a6660'; g.lineWidth = 1.5; g.stroke();
      // crack lines
      g.strokeStyle = '#5a5650'; g.lineWidth = 1.2;
      for (let i = 0; i < 2 + (sev * 3 | 0); i++) {
        const x0 = (rnd(i + 10) - 0.5) * half * 1.2;
        g.beginPath(); g.moveTo(x0, -5); g.lineTo(x0 + (rnd(i + 20) - 0.5) * 4, 6); g.stroke();
      }
      // rubble
      g.fillStyle = '#8a8680';
      for (let i = 0; i < 3 + (sev * 5 | 0); i++) {
        g.fillRect((rnd(i + 30) - 0.5) * half * 1.4, 5 + rnd(i + 40) * 5, 2 + rnd(i) * 2, 1.5 + rnd(i + 1));
      }
    } else if (kind === 2) {
      // ── Tyre barrier: stacked rings compressed at impact ──
      const rows = 3;
      for (let row = 0; row < rows; row++) {
        const y = -6 + row * 5.5;
        const squash = 1 - sev * 0.35 * (1 - Math.abs(row - 1) * 0.3);
        const push = depth * (0.5 + (1 - Math.abs(row - 1) * 0.4));
        for (let t = -1; t <= 1; t++) {
          const cx = t * 7;
          g.fillStyle = '#1a1a1e';
          g.beginPath(); g.ellipse(cx, y + push * 0.3, 5.2 * squash, 3.6 * squash, 0, 0, 6.3); g.fill();
          g.strokeStyle = '#3a3a42'; g.lineWidth = 1.6;
          g.beginPath(); g.ellipse(cx, y + push * 0.3, 3.2 * squash, 2.2 * squash, 0, 0, 6.3); g.stroke();
        }
      }
      g.fillStyle = 'rgba(0,0,0,' + (0.25 + sev * 0.2) + ')';
      g.beginPath(); g.ellipse(0, 10, 12 + sev * 4, 3, 0, 0, 6.3); g.fill();
    } else if (kind === 3) {
      // ── TecPro: red/white blocks crushed ──
      const bw = 7;
      for (let i = -2; i <= 2; i++) {
        const x0 = i * (bw + 1);
        const crush = depth * (1 - Math.abs(i) * 0.18) * (0.6 + sev * 0.4);
        g.fillStyle = (i + 2) % 2 ? '#d52b1e' : '#ececec';
        g.fillRect(x0 - bw / 2, -5 + crush * 0.5, bw, 12 - crush * 0.3);
        // top edge pushed
        g.fillStyle = (i + 2) % 2 ? '#b02018' : '#d0d0d0';
        g.fillRect(x0 - bw / 2, -5 + crush * 0.5, bw, 2);
      }
      if (sev > 0.4) {
        for (let i = 0; i < 2 + (sev * 3 | 0); i++) {
          g.fillStyle = i % 2 ? '#d52b1e' : '#e8e8e8';
          g.fillRect((rnd(i + 50) - 0.5) * half, 8 + rnd(i) * 3, 2.5, 1.5);
        }
      }
    } else {
      // ── Catch fence: posts lean + mesh tear ──
      g.strokeStyle = '#3a3e48'; g.lineWidth = 2.5;
      for (let i = -2; i <= 2; i++) {
        const x0 = i * 7;
        const lean = i * 0.6 + sev * 3 * Math.sign(i || 1);
        g.beginPath(); g.moveTo(x0, -10); g.lineTo(x0 + lean, 10); g.stroke();
      }
      g.strokeStyle = '#9aa0aa'; g.lineWidth = 1;
      g.setLineDash([2, 3]);
      g.beginPath();
      g.moveTo(-half, -2);
      g.quadraticCurveTo(0, -2 + depth, half, -2);
      g.stroke();
      g.beginPath();
      g.moveTo(-half, 4);
      g.quadraticCurveTo(0, 4 + depth * 0.6, half, 4);
      g.stroke();
      g.setLineDash([]);
    }
    g.restore();
  }
};

const wholeCar = car;
car = function (c) {
  wholeCar(c);
  const dmg = c.dmg || 0;
  if (c.hidden || dmg < 8) return;
  // Draw damage in the same metre space as the car body
  g.save();
  g.translate(c.x, c.y);
  g.rotate(c.a);
  g.scale(UM * CAR_SCALE, UM * CAR_SCALE);

  const k = Math.min(1, Math.pow(dmg / 100, 0.9)); // 0..1
  const fill = (col, pts) => {
    g.fillStyle = col;
    g.beginPath();
    pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
    g.closePath(); g.fill();
  };

  // Nose: progressive panel collapse (F1-style carbon crush)
  if (dmg >= 8) {
    const n = 0.15 + 0.55 * k;
    fill('rgba(16,17,20,0.95)', [
      [2.45, 0], [2.25, 0.10], [1.6, 0.26 * (1 - 0.3 * k)],
      [1.55 - 0.2 * k, 0.05], [1.5 - 0.25 * k, 0],
      [1.55 - 0.2 * k, -0.05], [1.6, -0.26 * (1 - 0.3 * k)], [2.25, -0.10]
    ]);
    // inner dark void
    if (k > 0.3) {
      fill('rgba(8,8,10,0.9)', [
        [2.1, 0], [1.85, 0.08], [1.65 - 0.15 * k, 0], [1.85, -0.08]
      ]);
    }
  }

  // Front wing endplate / element damage
  if (dmg >= 12) {
    const side = ((c.num | 0) + (c.team | 0)) % 2 ? 1 : -1;
    fill('#4a4e56', [
      [2.35, side * 0.85], [2.55, side * 0.95],
      [2.50 - 0.15 * k, side * (1.05 + 0.15 * k)], [2.20, side * 0.90]
    ]);
    if (k > 0.45) {
      g.strokeStyle = '#3a3e46'; g.lineWidth = 0.08;
      g.beginPath();
      g.moveTo(2.40, side * 0.90);
      g.lineTo(2.35 - 0.2 * k, side * (1.15 + 0.2 * k));
      g.stroke();
    }
  }

  // Sidepod / floor edge damage
  if (dmg > 25) {
    const sk = Math.min(1, (dmg - 25) / 45);
    fill('rgba(20,21,25,0.92)', [
      [0.3, 0.58], [-0.2, 0.62], [-0.9 - 0.2 * sk, 0.50],
      [-1.0 - 0.15 * sk, 0.35], [-0.3, 0.40], [0.3, 0.48]
    ]);
    if (sk > 0.4) {
      fill('rgba(35,37,42,0.85)', [
        [-0.4, 0.52], [-0.8, 0.45], [-0.7, 0.55]
      ]);
    }
  }

  // Rear wing / engine cover
  if (dmg > 45) {
    const rk = Math.min(1, (dmg - 45) / 45);
    fill('rgba(18,19,23,0.9)', [
      [-1.6, -0.25], [-2.2 - 0.15 * rk, -0.15], [-2.35, 0],
      [-2.2 - 0.15 * rk, 0.15], [-1.6, 0.25], [-1.5, 0]
    ]);
  }

  // Sparse carbon chips (only severe)
  if (dmg > 60) {
    const n = 2 + Math.min(3, (dmg - 60) / 15 | 0);
    g.fillStyle = 'rgba(28,30,34,0.9)';
    for (let i = 0; i < n; i++) {
      const ang = i * 2.1 + dmg * 0.03;
      g.fillRect(Math.cos(ang) * 1.2, Math.sin(ang) * 0.55, 0.12, 0.07);
    }
  }
  g.restore();
};
