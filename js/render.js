/* Main draw: track, walls, HUD, overlays */
function box(x, y, w, h, a = '#000a') { g.fillStyle = a; g.fillRect(x, y, w, h); }

// Offset the closed centre-line by `dist` on both sides. Outer corners get round joins; every
// point that would land closer than `dist` to the centre-line (the self-crossing loops on the
// inside of tight corners) is dropped, so the result is exactly the locus at distance `dist`.
// skip(sampleIndex, side) can cut gaps (pit lane). Returns one Path2D.
function buildOffsetPath(dist, skip) {
  const path = new Path2D(), lim = (dist - 1.5) * (dist - 1.5);
  for (const side of [-1, 1]) {
    const raw = [], src = [];
    for (let i = 0; i < N; i++) {
      const p = (i + N - 1) % N, q = (i + 1) % N;
      let ax = X[i] - X[p], ay = Y[i] - Y[p], bx = X[q] - X[i], by = Y[q] - Y[i];
      const al = Math.hypot(ax, ay) || 1, bl = Math.hypot(bx, by) || 1;
      ax /= al; ay /= al; bx /= bl; by /= bl;
      const anx = -ay * side, any = ax * side, bnx = -by * side, bny = bx * side;
      raw.push([X[i] + anx * dist, Y[i] + any * dist]); src.push(i);
      if ((ax * by - ay * bx) * side < 0) {            // outside of the turn: fill the gap with an arc
        const a0 = Math.atan2(any, anx);
        let d = Math.atan2(bny, bnx) - a0;
        while (d > Math.PI) d -= 2 * Math.PI;
        while (d < -Math.PI) d += 2 * Math.PI;
        const steps = Math.ceil(Math.abs(d) / 0.3);
        for (let k = 1; k < steps; k++) {
          const t = a0 + d * k / steps;
          raw.push([X[i] + Math.cos(t) * dist, Y[i] + Math.sin(t) * dist]); src.push(i);
        }
      }
      raw.push([X[i] + bnx * dist, Y[i] + bny * dist]); src.push(i);
    }
    const ok = raw.map(([px, py], k) => {
      if (skip && skip(src[k], side)) return false;
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N, sx = X[j] - X[i], sy = Y[j] - Y[i];
        const l2 = sx * sx + sy * sy || 1;
        let t = ((px - X[i]) * sx + (py - Y[i]) * sy) / l2;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const dx = px - (X[i] + sx * t), dy = py - (Y[i] + sy * t);
        if (dx * dx + dy * dy < lim) return false;
      }
      return true;
    });
    const n = raw.length, start = ok.indexOf(false);
    if (start < 0) {                                    // never touched: one closed loop
      path.moveTo(raw[0][0], raw[0][1]);
      for (let i = 1; i < n; i++) path.lineTo(raw[i][0], raw[i][1]);
      path.closePath();
      continue;
    }
    let run = [];
    const flush = () => {
      if (run.length > 3) { path.moveTo(run[0][0], run[0][1]); for (let i = 1; i < run.length; i++) path.lineTo(run[i][0], run[i][1]); }
      run = [];
    };
    for (let k = 1; k <= n; k++) { const i = (start + k) % n; if (ok[i]) run.push(raw[i]); else flush(); }
    flush();
  }
  return path;
}

// Kerbs: a stripe band stroked along the centre-line and then covered by the asphalt, so it always
// hugs the track edge – no offset geometry, so tight corners cannot produce spikes or loops.
function drawKerbs(kw) {
  if (!tp) return;
  const stripe = 28;
  g.lineCap = 'butt'; g.lineJoin = 'round';
  g.setLineDash([]); g.lineWidth = W + 6; g.strokeStyle = IS_NIGHT ? '#9aa0aa' : '#e6e8ec'; g.stroke(tp); // plain white edge line elsewhere
  // Base kerb band (red/white or yellow/white depending on circuit)
  g.lineWidth = W + 2 * kw;
  g.setLineDash([]); g.strokeStyle = CURB_A; g.stroke(kerbPath());
  g.setLineDash([stripe, stripe]); g.strokeStyle = CURB_B; g.stroke(kerbPath());
  g.setLineDash([]);
  // Outer "sausage" / high-kerb indication on permanent circuits (raised edge)
  if (!IS_STREET && kw >= 8) {
    g.lineWidth = W + 2 * (kw + 3.5);
    g.strokeStyle = IS_NIGHT ? 'rgba(180,40,40,0.35)' : 'rgba(200,50,50,0.28)';
    g.setLineDash([10, 22]);
    g.stroke(kerbPath());
    g.setLineDash([]);
  }
}

// Continuous wall on permanent circuits, drawn where the collision actually stops the car.
// Left open along the pit lane so the entry / exit roads are not walled off.
let WALL_CACHE = null;
function drawBypass() {
  if (!BYP) return;
  const path = new Path2D();
  BYP.pts.forEach((p, i) => i ? path.lineTo(p[0], p[1]) : path.moveTo(p[0], p[1]));
  g.save();
  g.lineJoin = 'round'; g.lineCap = 'butt'; g.setLineDash([]);
  g.lineWidth = BYP.hw * 2 + 8;  g.strokeStyle = IS_NIGHT ? '#9aa0aa' : '#c8ccd4'; g.stroke(path);   // white edge lines
  g.lineWidth = BYP.hw * 2;      g.strokeStyle = IS_NIGHT ? '#2e3038' : '#44474f'; g.stroke(path);   // asphalt
  g.lineWidth = 3; g.setLineDash([16, 20]); g.strokeStyle = '#e8c547'; g.stroke(path);               // dashed centre line
  g.restore();
}
function drawWalls() {
  if (IS_STREET || !N) return;
  const d = W / 2 + (WALL_IN + WALL_OUT) / 2;
  if (!WALL_CACHE || WALL_CACHE.X !== X || WALL_CACHE.d !== d || WALL_CACHE.PS !== PS) {
    WALL_CACHE = { X, d, PS, path: buildOffsetPath(d, (i, sd) => sd === PS && (i + PN + 3) % N <= 2 * PN + 6) };
  }
  const body = IS_NIGHT ? '#8a8fa3' : '#d2d5dd', edge = IS_NIGHT ? '#aab0c4' : '#f4f5f8';
  g.lineCap = 'butt'; g.lineJoin = 'round'; g.setLineDash([]);
  g.lineWidth = WALL_OUT - WALL_IN + 4; g.strokeStyle = 'rgba(0,0,0,.28)'; g.stroke(WALL_CACHE.path);   // contact shadow
  g.lineWidth = WALL_OUT - WALL_IN;     g.strokeStyle = body;              g.stroke(WALL_CACHE.path);   // barrier body
  g.lineWidth = 1.6;                    g.strokeStyle = edge;              g.stroke(WALL_CACHE.path);   // top rail
  g.lineWidth = WALL_OUT - WALL_IN; g.setLineDash([1.6, 28]); g.strokeStyle = 'rgba(0,0,0,.2)'; g.stroke(WALL_CACHE.path); // posts
  g.setLineDash([]);

  // Local tight walls (e.g. Zandvoort banked corners): where LIM is much closer than the
  // default permanent-circuit wall, draw a concrete barrier sitting on the top of the banking.
  if (LIM_N && LIM_P) {
    const plain = WALL_IN - (typeof CAR_HW === 'number' ? CAR_HW : 4);
    const thick = 5.5;
    for (const side of [-1, 1]) {
      const LIM = side > 0 ? LIM_P : LIM_N;
      let prev = -1;
      const path = new Path2D();
      let any = false;
      for (let i = 0; i < N; i++) {
        // Only draw where the limit is significantly tighter than the main wall
        if (LIM[i] > plain - 25) { prev = -1; continue; }
        const dist = W / 2 + LIM[i] + (typeof CAR_HW === 'number' ? CAR_HW : 4) + thick * 0.5;
        const px = X[i] - ty[i] * dist * side, py = Y[i] + tx[i] * dist * side;
        if (prev === i - 1) path.lineTo(px, py);
        else path.moveTo(px, py);
        prev = i;
        any = true;
      }
      if (!any) continue;
      g.lineCap = 'round'; g.lineJoin = 'round';
      g.lineWidth = thick + 3; g.strokeStyle = 'rgba(0,0,0,.30)'; g.stroke(path);
      g.lineWidth = thick;     g.strokeStyle = body;              g.stroke(path);
      g.lineWidth = 1.4;       g.strokeStyle = edge;              g.stroke(path);
    }
  }
}

/**
 * Racing line (settings: off / corners / full).
 * Colours from the ideal speed profile V:
 *   red    = brake (speed drops ahead)
 *   yellow = slow / mid-corner
 *   green  = full / accelerating out
 * "corners" hides the line on full-speed straights; "full" draws the whole lap.
 */
function drawRacingLine() {
  if (!N || !V || !X || !tx || RACING_LINE_MODE === 'off') return;
  const full = RACING_LINE_MODE === 'full';
  const look = Math.max(6, Math.round(90 / step)); // ~90 units look-ahead
  const straightCut = VT * 0.90;                    // corners mode: hide above this ideal speed
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.setLineDash([]);
  g.globalAlpha = 0.78;
  g.lineWidth = Math.max(4.5, W * 0.055);

  let prevCol = null, drawing = false;
  for (let i = 0; i < N; i++) {
    const vi = V[i];
    // Corners mode: skip full-speed straights
    if (!full && vi >= straightCut) {
      if (drawing) { g.stroke(); drawing = false; prevCol = null; }
      continue;
    }
    // Look ahead for required slow-down
    let vmin = vi;
    for (let k = 1; k <= look; k++) {
      const vk = V[(i + k) % N];
      if (vk < vmin) vmin = vk;
    }
    const drop = vi - vmin;
    // Classify: brake hard / carry slow / open up
    let col;
    if (drop > 28 || (vi < VT * 0.55 && drop > 8)) col = '#e10600';      // red – brake
    else if (vi < VT * 0.78 || drop > 10) col = '#f5c518';              // yellow – slow
    else col = '#22c55e';                                               // green – full / exit

    // Bias slightly toward the inside of the corner (racing line)
    const a = (i + N - 4) % N, b = (i + 4) % N;
    const cr = tx[a] * ty[b] - ty[a] * tx[b];
    const inside = cr > 0.02 ? -1 : (cr < -0.02 ? 1 : 0);
    const off = inside * Math.min(18, W * 0.14);
    const px = X[i] - ty[i] * off;
    const py = Y[i] + tx[i] * off;

    if (!drawing || col !== prevCol) {
      if (drawing) g.stroke();
      g.beginPath();
      g.strokeStyle = col;
      g.moveTo(px, py);
      drawing = true;
      prevCol = col;
    } else {
      g.lineTo(px, py);
    }
  }
  if (drawing) g.stroke();
  g.globalAlpha = 1;
}

/* Colour grade – cinematic screen-space look (lift / contrast / tint).
 * Applied after the world pass and before HUD so menus stay neutral.
 * Looks respond to day / night / wet without a full LUT pipeline. */
function applyColorGrade(ctx, w, h) {
  const night = typeof IS_NIGHT !== 'undefined' && IS_NIGHT;
  const wet = (typeof R !== 'undefined' && R && R.wxIdx) ? R.wxIdx : 0;

  ctx.save();

  // 1) Soft contrast: multiply mid crush + screen highlights
  ctx.globalCompositeOperation = 'soft-light';
  if (night) {
    ctx.fillStyle = 'rgba(20, 28, 55, 0.35)';
  } else if (wet >= 2) {
    ctx.fillStyle = 'rgba(40, 55, 70, 0.28)';
  } else if (wet === 1) {
    ctx.fillStyle = 'rgba(70, 85, 100, 0.18)';
  } else {
    ctx.fillStyle = 'rgba(30, 28, 40, 0.16)';
  }
  ctx.fillRect(0, 0, w, h);

  // 2) Saturation / teal–orange bias (subtle film grade)
  ctx.globalCompositeOperation = 'overlay';
  if (night) {
    // Cool shadows, slight blue lift
    const g1 = ctx.createLinearGradient(0, 0, 0, h);
    g1.addColorStop(0, 'rgba(60, 90, 160, 0.12)');
    g1.addColorStop(1, 'rgba(10, 15, 40, 0.18)');
    ctx.fillStyle = g1;
  } else if (wet) {
    const g1 = ctx.createLinearGradient(0, 0, w, h);
    g1.addColorStop(0, 'rgba(80, 110, 140, 0.10)');
    g1.addColorStop(1, 'rgba(50, 60, 70, 0.08)');
    ctx.fillStyle = g1;
  } else {
    // Warm highlights, cooler shadows
    const g1 = ctx.createLinearGradient(0, 0, w * 0.3, h);
    g1.addColorStop(0, 'rgba(255, 210, 160, 0.08)');
    g1.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
    g1.addColorStop(1, 'rgba(40, 60, 90, 0.10)');
    ctx.fillStyle = g1;
  }
  ctx.fillRect(0, 0, w, h);

  // 3) Vignette (darken edges – lens / focus)
  ctx.globalCompositeOperation = 'multiply';
  const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.72);
  vig.addColorStop(0, 'rgba(255,255,255,1)');
  vig.addColorStop(1, night ? 'rgba(140,150,180,0.55)' : 'rgba(180,185,195,0.62)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // 4) Gentle lift in blacks so multiply vignette does not crush to pure black
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = night ? 'rgba(15, 20, 40, 0.06)' : 'rgba(20, 18, 25, 0.04)';
  ctx.fillRect(0, 0, w, h);

  ctx.restore();
}

// ── Main draw ─────────────────────────────────────────────────
function draw() {
  const w = innerWidth, h = innerHeight;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  // Background: night / street grey / desert sand / park forest / daytime grass
  if (IS_NIGHT) g.fillStyle = IS_STREET ? '#1a1c24' : (IS_SAND ? '#1a1610' : '#0e1a12');
  else if (IS_SAND) g.fillStyle = IS_STREET ? '#6a6358' : '#c2a56a';
  else if (typeof IS_PARK !== 'undefined' && IS_PARK) g.fillStyle = IS_STREET ? '#5a5d66' : '#1e4a28'; // darker parkland
  else g.fillStyle = IS_STREET ? '#5a5d66' : '#2b6431';
  g.fillRect(0, 0, w, h);
  if (!R) return;

  const m = R.me;
  // ── Dynamic camera: look down the track, find the tightest corner ahead ──
  let camK = 0, ax = m.x, ay = m.y;
  if (DYNCAM && VRAW && !m.inPit && !R.formation) {
    const v = m.v || 0;
    const i0 = Math.floor((((m.D % L) + L) % L) / step) % N;
    const nA = Math.min(N >> 1, Math.ceil((Math.max(CAM.minLook, v * CAM.look)) / step));
    const nB = Math.ceil(CAM.behind / step);
    let vmin = VT;
    for (let j = -nB; j <= nA; j++) { const s = VRAW[(i0 + j + N) % N]; if (s < vmin) vmin = s; }
    // 0 = flat-out sweep, 1 = hairpin-slow corner
    // (measured against this circuit's own slowest corners, so every track gets a wide view at its hairpins)
    const hi = VT * .92, lo = Math.min(CAMLO, VT * .75);   // ≥92% of top speed = flat-out sweep → no zoom
    camK = Math.max(0, Math.min(1, (hi - vmin) / (hi - lo)));
    const ia = (i0 + Math.ceil(nA * .6)) % N; ax = X[ia]; ay = Y[ia];
  }
  // Frame-rate independent smoothing: widen quickly, tighten back slowly
  const nowC = performance.now(), dtc = Math.min(.05, R.camT ? (nowC - R.camT) / 1000 : .016); R.camT = nowC;
  const kPrev = R.camK || 0, rate = camK > kPrev ? CAM.zoomOut : CAM.zoomIn;
  R.camK = kPrev + (camK - kPrev) * (1 - Math.pow(1 - rate, dtc * 60));
  const lead = CAM.lead * R.camK;
  if (!(R.flyover)) {
    const sf = Math.max(0, Math.min(1, (m.v || 0) / VT));
    const look = sf * (.3 * Math.min(w, h) / ((R.z || 3) * .6)) + (m.v || 0) * .12; // second term offsets smoothing lag
    R.cx += (m.x + (ax - m.x) * lead + Math.cos(m.a) * look - R.cx) * .12;
    R.cy += (m.y + (ay - m.y) * lead + Math.sin(m.a) * look - R.cy) * .12;
  }
  if (R.flyover && R.flyZ) {
    R.z += (Math.max(1.2, (Math.min(w, h) / 640) * VIEW_SCALE * R.flyZ) - R.z) * .08;
  } else {
    R.z += ((Math.max(520, Math.min(w, h)) / 640) * VIEW_SCALE * (1 - .12 * (m.v || 0) / VT) * (1 - CAM.out * R.camK) - R.z) * .05;
  }
  // Widen the current camera view by a further 80% (reduce world zoom).
  // A 1.8x wider field of view means drawing the world at 1/1.8 scale.
  const z = R.z * (R.flyover ? .2 : .6);
  const fxNow = performance.now(), fdt = Math.min(.05, TYRE_FX_T ? (fxNow - TYRE_FX_T) / 1000 : 0); TYRE_FX_T = fxNow;
  const shx = (Math.random() - .5) * TYRE_SHAKE, shy = (Math.random() - .5) * TYRE_SHAKE; TYRE_SHAKE *= Math.pow(.02, fdt);
  g.setTransform(z * dpr, 0, 0, z * dpr, (w / 2 - R.cx * z + shx) * dpr, (h / 2 - R.cy * z + shy) * dpr);

  g.lineJoin = 'round';
  drawWorld(w, h, z);
  drawStadiumGround(w, h, z);   // Mexico stadium floor + stands (under the track)
  if (IS_STREET) {
    // Tight urban barriers – walls close to the road, grey asphalt apron
    g.lineWidth = W + 70; g.strokeStyle = IS_NIGHT ? '#3a3e48' : (IS_SAND ? '#7a7060' : '#6a6e78'); g.stroke(tp);
    g.lineWidth = W + 52; g.strokeStyle = IS_NIGHT ? '#2a2e36' : (IS_SAND ? '#5a5448' : '#4a4e56'); g.stroke(tp);
    // Paved run-off outside corners
    if (RPT) {
      g.lineWidth = RUN_OUT - RUN_IN; g.lineJoin = 'round';
      g.strokeStyle = (typeof weekend !== 'undefined' && weekend.ci === -1)
        ? (IS_NIGHT ? '#1a3a6a' : '#2a6bcf')  // Paul Ricard blue zones
        : (IS_NIGHT ? '#50545e' : '#575b65');
      g.stroke(RPT);
    }
    g.lineJoin = 'round';
    g.lineWidth = W + 10; g.strokeStyle = IS_NIGHT ? '#9aa0aa' : '#c8ccd4'; g.stroke(tp);
    drawKerbs(KERB_W);
    g.lineJoin = 'round';
    g.lineWidth = W; g.strokeStyle = IS_NIGHT ? '#2a2c34' : '#383840'; g.stroke(tp);
  } else {
    // Permanent circuit: floodlit apron, run-off band, wall, then kerbs + asphalt
    g.lineWidth = W + 2 * (WALL_OUT + 4); g.strokeStyle = IS_NIGHT ? (IS_SAND ? '#2a2418' : '#14301a') : (IS_SAND ? '#c2a56a' : '#2b6431'); g.stroke(tp);
    g.lineWidth = RUN_OUT - RUN_IN; g.lineJoin = 'round';
    // Paved run-off uses a lighter asphalt shade than the track surface.
    g.strokeStyle = (typeof weekend !== 'undefined' && weekend.ci === -1)
      ? (IS_NIGHT ? '#1a3a6a' : '#2a6bcf')
      : (IS_NIGHT ? '#50545e' : '#575b65');
    g.stroke(RPT);
    drawBypass();
    drawWalls();
    drawKerbs(KERB_W);
    g.lineJoin = 'round';
    g.lineWidth = W; g.strokeStyle = IS_NIGHT ? '#2a2c34' : '#383840'; g.stroke(tp);
  }


  // Trackside detail: 100/50 boards, corner numbers, camera towers
  if (typeof DETAIL_MARKERS !== 'undefined' && DETAIL_MARKERS.length) {
    const camX = R.cx, camY = R.cy;
    const margin = w / z + 60, marginY = h / z + 60;
    for (const M of DETAIL_MARKERS) {
      if (Math.abs(M.x - camX) > margin || Math.abs(M.y - camY) > marginY) continue;
      g.save();
      g.translate(M.x, M.y);
      g.rotate(M.a || 0);
      if (M.type === 'board') {
        // Classic F1 braking board: white plate, black digits, red border
        const bw = M.label === '150' ? 9 : 7;
        const bh = M.label === '150' ? 13 : 11;
        g.fillStyle = '#f4f4f4';
        g.fillRect(-bw, -bh, bw * 2, bh * 2);
        g.strokeStyle = '#c00';
        g.lineWidth = 1.4;
        g.strokeRect(-bw, -bh, bw * 2, bh * 2);
        g.fillStyle = '#111';
        g.font = 'bold ' + (M.label === '150' ? '8' : '9') + 'px system-ui';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(M.label, 0, 0);
      } else if (M.type === 'corner') {
        // Small yellow corner number
        g.fillStyle = '#f5d000';
        g.beginPath();
        g.arc(0, 0, 7, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#111';
        g.font = 'bold 8px system-ui';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(M.label, 0, 0.5);
      } else if (M.type === 'camera') {
        // Camera tower: pole + box
        g.fillStyle = IS_NIGHT ? '#4a4a55' : '#5a5a62';
        g.fillRect(-1.5, -2, 3, M.h || 30);
        g.fillStyle = '#222';
        g.fillRect(-5, (M.h || 30) - 6, 10, 8);
        g.fillStyle = '#3af';
        g.fillRect(-3, (M.h || 30) - 4, 4, 3);
      } else if (M.type === 'pitSign') {
        // Pit ENTRY / EXIT board
        g.fillStyle = M.label === 'ENTRY' ? '#1a7a1a' : '#8a1a1a';
        g.fillRect(-14, -8, 28, 16);
        g.strokeStyle = '#fff';
        g.lineWidth = 1.2;
        g.strokeRect(-14, -8, 28, 16);
        g.fillStyle = '#fff';
        g.font = 'bold 7px system-ui';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('PIT', 0, -2.5);
        g.fillText(M.label, 0, 4);
      } else if (M.type === 'startGantry') {
        // Start light gantry silhouette
        g.fillStyle = IS_NIGHT ? '#333842' : '#4a5060';
        g.fillRect(-28, -3, 56, 6);
        g.fillRect(-26, -18, 4, 18);
        g.fillRect(22, -18, 4, 18);
        for (let k = -2; k <= 2; k++) {
          g.beginPath();
          g.arc(k * 10, -10, 2.4, 0, Math.PI * 2);
          g.fillStyle = IS_NIGHT ? '#f44' : '#c22';
          g.fill();
        }
      } else if (M.type === 'facility') {
        // Race control / medical / media block
        const fw = M.w || 22, fh = M.h || 14;
        g.fillStyle = M.col || (IS_NIGHT ? '#2a3040' : '#5a6578');
        g.fillRect(-fw / 2, -fh / 2, fw, fh);
        g.strokeStyle = IS_NIGHT ? '#6a7a90' : '#8a9ab0';
        g.lineWidth = 1;
        g.strokeRect(-fw / 2, -fh / 2, fw, fh);
        if (M.label) {
          g.fillStyle = '#fff';
          g.font = 'bold 6px system-ui';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(M.label, 0, 0);
        }
      } else if (M.type === 'fence') {
        // Catch-fence post indication
        g.fillStyle = IS_NIGHT ? '#666' : '#888';
        g.fillRect(-0.8, -1, 1.6, M.h || 12);
        g.strokeStyle = IS_NIGHT ? 'rgba(180,180,190,0.35)' : 'rgba(100,100,110,0.3)';
        g.lineWidth = 0.7;
        g.beginPath();
        g.moveTo(-6, (M.h || 12) * 0.3);
        g.lineTo(6, (M.h || 12) * 0.3);
        g.moveTo(-6, (M.h || 12) * 0.7);
        g.lineTo(6, (M.h || 12) * 0.7);
        g.stroke();
      }
      g.restore();
    }
  }

  // Subtle rubbered racing line (always visible, low opacity)
  if (tp && N > 20) {
    g.save();
    g.lineJoin = 'round'; g.lineCap = 'round';
    g.setLineDash([]);
    g.lineWidth = Math.max(3.5, W * 0.22);
    g.strokeStyle = IS_NIGHT ? 'rgba(30,30,34,0.55)' : 'rgba(28,28,32,0.40)';
    g.stroke(tp);
    g.restore();
  }

  // Optional racing line (settings): corners only – red brake, yellow slow, green full
  if (SHOW_RACING_LINE) drawRacingLine();

  // Tyre barriers – stacked tyres with sidewall colour rings
  for (const t of TYRE_PTS) {
    let ox = 0, oy = 0;
    if (t[3] > 0) { t[3] = Math.max(0, t[3] - fdt * 1.5); const k = Math.sin(fxNow * .05) * 3 * t[3]; ox = k; oy = -k * .6; }
    const r = 5.2 * (1 + (t[3] || 0) * .15);
    const ring = t[2] === 0 ? '#e22' : (t[2] === 1 ? '#eee' : '#2a2a2e');
    // shadow
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.beginPath(); g.ellipse(t[0] + ox + 1.2, t[1] + oy + 1.5, r * 1.05, r * 0.7, 0, 0, 6.3); g.fill();
    // outer rubber
    g.beginPath(); g.arc(t[0] + ox, t[1] + oy, r, 0, 6.2832);
    g.fillStyle = '#121214'; g.fill();
    // coloured sidewall ring
    g.lineWidth = 2.1;
    g.strokeStyle = ring;
    g.stroke();
    // inner rim
    g.beginPath(); g.arc(t[0] + ox, t[1] + oy, r * 0.42, 0, 6.2832);
    g.fillStyle = '#3a3a42'; g.fill();
    g.lineWidth = 1;
    g.strokeStyle = '#222';
    g.stroke();
    // highlight arc
    g.strokeStyle = 'rgba(255,255,255,0.12)';
    g.lineWidth = 1.2;
    g.beginPath(); g.arc(t[0] + ox - 0.8, t[1] + oy - 0.8, r * 0.85, -1.2, 0.4); g.stroke();
  }
  // Tyre impact particles: rubber chunks, dust puffs, shock ring
  for (let k = TYRE_FX.length - 1; k >= 0; k--) {
    const p = TYRE_FX[k]; p.l -= fdt / p.d;
    if (p.l <= 0) { TYRE_FX.splice(k, 1); continue; }
    if (p.ring) {
      g.beginPath(); g.arc(p.x, p.y, p.r + (1 - p.l) * 40, 0, 6.2832);
      g.lineWidth = 3 * p.l; g.strokeStyle = 'rgba(255,255,255,' + (.7 * p.l) + ')'; g.stroke(); continue;
    }
    p.x += p.vx * fdt; p.y += p.vy * fdt; const fr = Math.pow(p.dust ? .15 : .05, fdt); p.vx *= fr; p.vy *= fr;
    g.beginPath(); g.arc(p.x, p.y, p.dust ? p.r * (1.8 - p.l) : p.r, 0, 6.2832);
    g.fillStyle = p.dust ? 'rgba(190,180,160,' + (.35 * p.l) + ')' : 'rgba(20,20,22,' + p.l + ')'; g.fill();
  }

  // Debris (carbon / bodywork / rubber) left after offs & impacts
  for (const d of DEBRIS) {
    if (Math.abs(d.x - R.cx) > w / z + 40 || Math.abs(d.y - R.cy) > h / z + 40) continue;
    g.save();
    g.translate(d.x, d.y);
    g.rotate(d.a);
    g.fillStyle = d.col;
    // mix of shards and small rectangles
    if (d.r > 4.5) {
      g.beginPath();
      g.moveTo(-d.w * 0.5, -d.h * 0.3);
      g.lineTo(d.w * 0.4, -d.h * 0.5);
      g.lineTo(d.w * 0.55, d.h * 0.4);
      g.lineTo(-d.w * 0.35, d.h * 0.55);
      g.closePath();
      g.fill();
    } else {
      g.fillRect(-d.w * 0.5, -d.h * 0.5, d.w, d.h);
    }
    // slight shadow
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillRect(-d.w * 0.4, d.h * 0.35, d.w * 0.8, 1.5);
    g.restore();
  }

  // Pit lane uses the same asphalt surface as the main track
  g.lineWidth = 80; g.strokeStyle = IS_NIGHT ? '#2a2c34' : '#383840'; g.stroke(pp);
  g.lineWidth = 72; g.strokeStyle = IS_NIGHT ? '#2a2c34' : '#383840'; g.stroke(pp);
  // Shared asphalt grain / rubber texture (create pattern if not yet initialised)
  try {
    if (typeof asphaltFill === 'undefined' || !asphaltFill) {
      if (typeof ASPHALT !== 'undefined') asphaltFill = g.createPattern(ASPHALT, 'repeat');
    }
    if (asphaltFill) {
      g.save();
      g.strokeStyle = asphaltFill; g.lineWidth = 68; g.stroke(pp);
      g.strokeStyle = 'rgba(0,0,0,0.10)'; g.lineWidth = 30; g.stroke(pp);
      g.restore();
    }
  } catch (e) {}
  // Two lanes: fast lane (track side) to drive through, working lane (garage side) to stop at the boxes
  g.setLineDash([18, 14]); g.lineWidth = 1.8; g.strokeStyle = '#e9e9f2'; g.stroke(pp); g.setLineDash([]);

  // pit wall between the pit lane and the straight
  const wall = new Path2D();
  for (let q = PIT_WALL_FROM; q <= PIT_WALL_TO; q++) {
    const i = (q + N) % N, o = (W / 2 + 13) * PS, x = X[i] - ty[i] * o, y = Y[i] + tx[i] * o;
    if (q === PIT_WALL_FROM) wall.moveTo(x, y); else wall.lineTo(x, y);
  }
  g.lineCap = 'butt';
  g.lineWidth = 14; g.strokeStyle = 'rgba(0,0,0,.35)'; g.stroke(wall);
  g.lineWidth = 10; g.strokeStyle = '#8b8e99'; g.stroke(wall);
  g.save(); g.translate(-2, -8); g.strokeStyle = '#e8e9ee'; g.stroke(wall);
  g.setLineDash([22, 22]); g.strokeStyle = '#c9ccd4'; g.stroke(wall); g.setLineDash([]);
  g.lineWidth = 2; g.strokeStyle = '#555a66'; g.stroke(wall); g.restore();

  // Team garages + pit crew along the pit lane
  if (PPx.length > 8) {
    const myTeam = R && R.me ? (R.me.team != null ? R.me.team : TM.findIndex(tm => tm[1] === R.me.col)) : -1;
    const playerWorking = !!(R.me && R.me.inPit && R.me.pitStopped && !R.me.servingSG && !R.me.servingTimePen && !R.me.servingDT);
    const playerPenalty = !!(R.me && R.me.inPit && R.me.pitStopped && (R.me.servingSG || R.me.servingTimePen));
    for (let t = 0; t < TM.length; t++) {
      const frac = teamBoxFrac(t);
      const p = pitAt(frac);
      g.save();
      g.translate(p[0], p[1]);
      g.rotate(p[2]);
      const side = PS > 0 ? 1 : -1;
      // Two nearby garage bays share this team's single pit box.
      for (let bay = 0; bay < 2; bay++) {
        const garage = pitAt(teamGarageFrac(t, bay));
        const dx = garage[0] - p[0], dy = garage[1] - p[1];
        g.save();
        g.translate(dx * Math.cos(p[2]) + dy * Math.sin(p[2]), -dx * Math.sin(p[2]) + dy * Math.cos(p[2]));
        g.rotate(garage[2] - p[2]);
        // Garage bay: y is measured outward from the pit-lane centre line (away from the track)
        const gw = garageW(), gy = GARAGE_Y, gd = GARAGE_DEPTH;
        const rr = (x, y0, w, h) => g.fillRect(x, side > 0 ? y0 : -y0 - h, w, h);
        g.fillStyle = '#2a2a32'; rr(-gw / 2, gy, gw, gd);                        // concrete apron + walls
        g.fillStyle = '#1a1a21'; rr(-gw / 2 + 3, gy + 6, gw - 6, gd - 12);       // bay floor
        g.fillStyle = TM[t][1];
        rr(-gw / 2, gy, gw, 4);                                                  // team colour at the door
        rr(-gw / 2, gy + gd - 6, gw, 6);                                         // and on the back wall
        g.fillStyle = '#3c3c47';
        rr(-gw / 2, gy, 2, gd); rr(gw / 2 - 2, gy, 2, gd);                       // side walls
        drawGarageDetail(side, gw, TM[t][1], t, teamGarageFrac(t, bay));
        g.restore();
      }
      // AI cars in their boxes when held
      let aiWorking = false;
      if (R.cars) {
        for (const car of R.cars) {
          if (car.me || car.team !== t) continue;
          if (car.hold > 0 && car.pit) {
            aiWorking = true;
            break;
          }
        }
      }
      const isMine = t === myTeam;
      const busy = isMine ? playerWorking : aiWorking;
      const standDown = isMine && playerPenalty;
      // Pit crew figures
      g.save(); g.translate(0, side * WORK_LAT);          // the crew works in the working lane, beside the car
      drawPitCrew(side, TM[t][1], busy, standDown);
      g.restore();
      // Team label
      g.fillStyle = '#ccc';
      g.font = 'bold 9px system-ui';
      g.textAlign = 'center';
      g.fillText(TM[t][0].slice(0, 3).toUpperCase(), 0, side * (GARAGE_Y + GARAGE_DEPTH + 14));
      if (isMine) {
        g.strokeStyle = (R.pitReq || (R.me && (R.me.dtPen || R.me.sgPen || R.me.timePen))) && Math.floor(Date.now() / 250) % 2 ? '#f55' : '#ff0';
        g.lineWidth = 3;
        g.save(); g.translate(0, side * WORK_LAT);
        g.strokeRect(-32, -19, 64, 38);
        g.restore();
        g.fillStyle = '#ff0';
        g.font = 'bold 10px system-ui';
        g.fillText('YOUR BOX', 0, side * 30);
      }
      g.restore();
    }
  }
  if (PPx.length > 1) {
    const bp = pitAt(myBoxFrac());                       // YOUR team's box – where the car actually stops
    g.save();
    g.translate(bp[0], bp[1]);
    g.rotate(bp[2]);
    g.translate(0, (PS > 0 ? 1 : -1) * WORK_LAT);
    g.strokeStyle = R.pitReq && Math.floor(Date.now() / 250) % 2 ? '#f55' : '#ff0';
    g.lineWidth = 2;
    g.strokeRect(-32, -15, 64, 30);
    g.restore();
  }

  for (const z of DRS_ZONES) {
    // Activation line + label only (no green corridor on the racing surface)
    const p = at(z.i * step, 0);
    g.save();
    g.translate(p[0], p[1]);
    g.rotate(p[2]);
    g.strokeStyle = '#0f0';
    g.lineWidth = 3;
    g.setLineDash([8, 5]);
    g.beginPath();
    g.moveTo(0, -W / 2 - 14);
    g.lineTo(0, W / 2 + 14);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = '#0f0';
    g.font = 'bold 12px system-ui';
    g.textAlign = 'center';
    g.fillText('DRS', 0, -W / 2 - 20);
    g.restore();
    // End line
    const pe = at(((z.i + z.len) % N) * step, 0);
    g.save();
    g.translate(pe[0], pe[1]);
    g.rotate(pe[2]);
    g.strokeStyle = '#0a0';
    g.lineWidth = 2;
    g.setLineDash([4, 6]);
    g.beginPath();
    g.moveTo(0, -W / 2 - 8);
    g.lineTo(0, W / 2 + 8);
    g.stroke();
    g.setLineDash([]);
    g.restore();
  }

  g.save();
  g.translate(X[0], Y[0]);
  g.rotate(Math.atan2(ty[0], tx[0]));
  for (let r = 0; r < 2; r++)
    for (let k = 0; k < 13; k++) {
      g.fillStyle = (k + r) % 2 ? '#fff' : '#111';
      g.fillRect(-8 + r * 8, -W / 2 + k * W / 13, 8, W / 13);
    }
  g.restore();

  drawScenery(w, h, z);
  drawCrowd(w, h, z);
  drawStadiumTop(w, h, z);
  drawPaddock(w, h, z);
  drawLandmarks(R.cx - w / z / 2, R.cx + w / z / 2, R.cy - h / z / 2, R.cy + h / z / 2);
  drawMarshals(w, h, z);

  g.font = 'bold 11px system-ui';
  g.textAlign = 'center';

  if (R.weather.col) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = R.weather.col;
    g.fillRect(0, 0, w, h);
    g.setTransform(z * dpr, 0, 0, z * dpr, (w / 2 - R.cx * z) * dpr, (h / 2 - R.cy * z) * dpr);
  }
  // Wet track sheen – darker asphalt + subtle specular bands
  if (R.wxIdx > 0) {
    g.save();
    g.globalAlpha = R.wxIdx === 2 ? 0.22 : 0.12;
    g.strokeStyle = '#1a1e28';
    g.lineWidth = W * 0.92;
    g.stroke(tp);
    g.globalAlpha = R.wxIdx === 2 ? 0.08 : 0.04;
    g.strokeStyle = '#8ab';
    g.lineWidth = 4;
    g.stroke(tp);
    g.restore();
  }
  // HDRI-style environment + soft directional sun (screen space)
  {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (typeof HDRI !== 'undefined' && HDRI.drawSkyWash) HDRI.drawSkyWash(g, w, h);
    const env = (typeof HDRI !== 'undefined' && HDRI.sample) ? HDRI.sample() : null;
    if (!IS_NIGHT && R.wxIdx === 0) {
      // Soft sun key light from upper-left with wide penumbra
      const sun = g.createRadialGradient(w * 0.18, h * 0.12, 0, w * 0.18, h * 0.12, Math.max(w, h) * 0.85);
      const [sr, sg, sb] = env ? env.sun : [255, 250, 235];
      const ss = env ? env.sunStr : 0.1;
      sun.addColorStop(0, 'rgba(' + sr + ',' + sg + ',' + sb + ',' + (ss * 1.4) + ')');
      sun.addColorStop(0.35, 'rgba(' + sr + ',' + sg + ',' + sb + ',' + (ss * 0.45) + ')');
      sun.addColorStop(1, 'rgba(20,30,50,0)');
      g.fillStyle = sun;
      g.fillRect(0, 0, w, h);
    }
    if (IS_NIGHT) {
      g.fillStyle = 'rgba(25,40,80,0.18)';
      g.fillRect(0, 0, w, h);
      const grd = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.75);
      grd.addColorStop(0, 'rgba(0,0,0,0)');
      grd.addColorStop(1, 'rgba(0,0,10,0.35)');
      g.fillStyle = grd;
      g.fillRect(0, 0, w, h);
    }
    g.setTransform(z * dpr, 0, 0, z * dpr, (w / 2 - R.cx * z) * dpr, (h / 2 - R.cy * z) * dpr);
  }

  if (R.skids.length) {
    // Two rear-tyre streaks per mark, slowly fading over ~90 s
    const cols = ['0,0,0', '70,45,20', IS_SAND ? '150,120,70' : '110,95,70'];
    g.lineWidth = 3.5; g.lineCap = 'round';
    for (const q of R.skids) {
      const age = q[3] != null ? R.t - q[3] : 0, al = Math.max(.12, .6 - age / 150);
      const ca = Math.cos(q[2]) * 9, sa = Math.sin(q[2]) * 9, px = -Math.sin(q[2]) * 7, py = Math.cos(q[2]) * 7;
      g.strokeStyle = 'rgba(' + cols[q[4] || 0] + ',' + al + ')'; g.beginPath();
      g.moveTo(q[0] - ca + px, q[1] - sa + py); g.lineTo(q[0] + ca + px, q[1] + sa + py);
      g.moveTo(q[0] - ca - px, q[1] - sa - py); g.lineTo(q[0] + ca - px, q[1] + sa - py);
      g.stroke();
    }
    g.lineCap = 'butt';
  }

  // Grid place boxes (visible on formation / before lights / flyover)
  // Cull against the camera so the whole grid stays visible during the intro dolly
  if (R.mode === 'race' && GRID_SLOTS.length && (!R.go || R.flyover || R.t < 8)) {
    const camX = R.cx, camY = R.cy;
    const margin = w / z + 120;
    const marginY = h / z + 120;
    for (const s of GRID_SLOTS) {
      const [gx, gy, ga] = at(s.D, s.off);
      if (Math.abs(gx - camX) > margin || Math.abs(gy - camY) > marginY) continue;
      g.save();
      g.translate(gx, gy);
      g.rotate(ga);
      g.strokeStyle = s.me ? '#ff0' : 'rgba(255,255,255,0.55)';
      g.lineWidth = s.me ? 2.4 : 1.5;
      g.strokeRect(-10, -8, 20, 16);
      g.fillStyle = s.me ? 'rgba(255,220,0,0.14)' : 'rgba(0,0,0,0.22)';
      g.fillRect(-10, -8, 20, 16);
      g.fillStyle = s.me ? '#ff0' : '#fff';
      g.font = 'bold 10px system-ui';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(String(s.pos), 0, 1);
      g.restore();
    }
  }

  // Safety car (pit lane or track)
  if ((R.scPhase === 'pit' || R.scPhase === 'track' || R.sc) && (!R.scGone || R.scPitOut)) {
    drawSC(R.scX, R.scY, R.scA);
    g.fillStyle = '#fc0';
    g.font = 'bold 12px system-ui';
    g.fillText('SC', R.scX, R.scY - 16);
  }

  // Draw cars sorted by track progress so the one further ahead paints on top
  // Before lights / during flyover: cull against the camera so the full grid is visible
  const camX = R.cx, camY = R.cy;
  const useCam = !!(R.flyover || (R.mode === 'race' && !R.go));
  const refX = useCam ? camX : m.x;
  const refY = useCam ? camY : m.y;
  const viewW = w / z + (useCam ? 80 : 0);
  const viewH = h / z + (useCam ? 80 : 0);
  const drawCars = R.cars
    .filter(c => !c.hidden && Math.abs(c.x - refX) < viewW && Math.abs(c.y - refY) < viewH)
    .sort((a, b) => (a.D || 0) - (b.D || 0));

  for (const c of drawCars) {
    // Motion blur: translucent ghosts along velocity (speed-scaled, skipped when nearly stopped)
    const spd = c.v || 0;
    if (spd > 55 && !c.hidden) {
      const vx = (c.vx != null ? c.vx : Math.cos(c.a) * spd);
      const vy = (c.vy != null ? c.vy : Math.sin(c.a) * spd);
      // Trail length grows with speed; fewer samples for performance
      const samples = spd > 180 ? 4 : spd > 110 ? 3 : 2;
      const trail = Math.min(22, 6 + spd * 0.045);
      const ox = c.x, oy = c.y;
      for (let s = samples; s >= 1; s--) {
        const t = s / (samples + 1);
        c.x = ox - vx * (trail / Math.max(1, spd)) * t;
        c.y = oy - vy * (trail / Math.max(1, spd)) * t;
        g.save();
        g.globalAlpha = 0.10 + 0.08 * (1 - t);
        car(c);
        g.restore();
      }
      c.x = ox; c.y = oy;
    }
    car(c);
    if (!c.me) {
      g.fillStyle = c.dnf ? '#f66' : '#fff';
      const label = c.dnf ? (c.towed ? 'TOW' : c.code)
        : (!R.go && c.gridPos ? String(c.gridPos) : c.code);
      g.fillText(label, c.x, c.y - 26);
    }
    // Wet spray behind cars when raining and moving
    if (R.wxIdx > 0 && c.v > 40 && !c.inPit && !c.garage) {
      const sp = Math.min(18, 4 + c.v * 0.04);
      for (let k = 0; k < (R.wxIdx === 2 ? 3 : 1); k++) {
        SPRAY.push({
          x: c.x - Math.cos(c.a) * (12 + Math.random() * 18),
          y: c.y - Math.sin(c.a) * (12 + Math.random() * 18),
          vx: -Math.cos(c.a) * (20 + Math.random() * 40) + (Math.random() - 0.5) * 30,
          vy: -Math.sin(c.a) * (20 + Math.random() * 40) + (Math.random() - 0.5) * 30,
          l: 1, r: 3 + Math.random() * 6
        });
      }
    }
  }

  // Spray particles (world space)
  for (let k = SPRAY.length - 1; k >= 0; k--) {
    const p = SPRAY[k];
    p.l -= fdt * 1.8;
    if (p.l <= 0) { SPRAY.splice(k, 1); continue; }
    p.x += p.vx * fdt; p.y += p.vy * fdt;
    p.vx *= 0.92; p.vy *= 0.92;
    g.fillStyle = 'rgba(180,200,220,' + (0.35 * p.l) + ')';
    g.beginPath(); g.arc(p.x, p.y, p.r * (1.4 - p.l * 0.4), 0, 6.3); g.fill();
  }
  if (SPRAY.length > 220) SPRAY.splice(0, SPRAY.length - 220);

  // ── HUD ──────────────────────────────────────────────────────
  drawSkyBirds(w / z / 2, h / z / 2);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Colour grade (screen-space, before HUD so UI stays clean)
  applyColorGrade(g, w, h);

  // Screen-space rain drops
  if (R && R.wxIdx > 0) {
    const density = R.wxIdx === 2 ? 90 : 35;
    while (RAIN_DROPS.length < density) {
      RAIN_DROPS.push({
        x: Math.random() * w,
        y: Math.random() * h - 20,
        len: 8 + Math.random() * (R.wxIdx === 2 ? 18 : 10),
        spd: 380 + Math.random() * 420,
        a: 0.25 + Math.random() * 0.45
      });
    }
    g.strokeStyle = R.wxIdx === 2 ? 'rgba(170,190,220,0.55)' : 'rgba(180,200,230,0.4)';
    g.lineWidth = R.wxIdx === 2 ? 1.6 : 1.1;
    g.lineCap = 'round';
    for (let i = RAIN_DROPS.length - 1; i >= 0; i--) {
      const d = RAIN_DROPS[i];
      d.y += d.spd * fdt;
      d.x += 40 * fdt; // slight wind drift
      if (d.y > h + 20) {
        d.y = -20; d.x = Math.random() * w;
      }
      g.globalAlpha = d.a;
      g.beginPath();
      g.moveTo(d.x, d.y);
      g.lineTo(d.x - 2, d.y + d.len);
      g.stroke();
    }
    g.globalAlpha = 1;
    // light mist overlay in heavy rain
    if (R.wxIdx === 2) {
      g.fillStyle = 'rgba(60,80,110,0.12)';
      g.fillRect(0, 0, w, h);
    }
  } else if (RAIN_DROPS.length) {
    RAIN_DROPS.length = 0;
  }
  g.textAlign = 'left';
  const o = R.o;
  const compactHud = w < 640 || matchMedia('(pointer: coarse)').matches;

  // ── Layout regions (strict non-overlap) ─────────────────────
  // Top-left  : timing tower + telemetry
  // Top-right : minimap
  // Bottom    : one full-width F1 telemetry bar (gear/speed/ERS/DRS/tyres/sectors)
  // Touch controls sit below the bar on compact; leave margin for them.
  const barH = compactHud ? 78 : 96;
  const barMargin = compactHud ? 70 : 10;   // room for on-screen buttons
  const barY = h - barH - barMargin;
  const barX = 8;
  const barW = w - 16;
  // Tower must stay above the bottom bar
  const widgetY = barY; // used only as a ceiling for the tower clamp
  const mapW = compactHud ? Math.min(110, Math.max(72, w - 24)) : 128;
  const mapH = Math.round(mapW * 0.7);
  const mapX = w - mapW - 24;
  const mapY = 8;

  // ── Browser GP–style timing tower (top left) ────────────────
  {
    const onGrid = R.mode === 'race' && !R.go;
    // Cap rows so the tower never collides with the car widget
    const maxRows = compactHud ? 6 : 8;
    const towerRows = onGrid
      ? R.cars.slice().sort((a, b) => (a.gridPos || 99) - (b.gridPos || 99)).slice(0, maxRows)
      : o.slice(0, maxRows);
    // Always include the player if outside the visible window
    if (!onGrid && m.rk >= maxRows && !towerRows.includes(m)) towerRows.push(m);
    else if (onGrid && m.gridPos > maxRows && !towerRows.includes(m)) towerRows.push(m);

    const rowH = compactHud ? 15 : 17;
    const headerH = compactHud ? 34 : 40;
    const towerW = compactHud ? 160 : 188;
    const teleH = compactHud ? 34 : 40;
    let towerH = headerH + towerRows.length * rowH + 6;
    // Clamp so tower + telemetry stay above the car widget
    const maxTowerBottom = widgetY - teleH - 16;
    if (8 + towerH > maxTowerBottom) {
      const fit = Math.max(4, Math.floor((maxTowerBottom - 8 - headerH - 6) / rowH));
      towerRows.length = Math.min(towerRows.length, fit);
      if (!towerRows.includes(m)) towerRows[towerRows.length - 1] = m;
      towerH = headerH + towerRows.length * rowH + 6;
    }
    const tx0 = 8, ty0 = 8;

    // Panel background
    box(tx0, ty0, towerW, towerH, 'rgba(0,0,0,0.78)');
    // Left red accent bar
    box(tx0, ty0, 3, towerH, '#e10600');

    // Header
    g.fillStyle = '#fff';
    g.font = 'bold ' + (compactHud ? 11 : 12) + 'px system-ui';
    let headerTitle = 'RACE';
    if (R.mode === 'quali') headerTitle = 'QUALI';
    else if (R.mode === 'practice') headerTitle = 'PRACTICE';
    else if (onGrid) headerTitle = 'GRID';
    g.fillText(headerTitle, tx0 + 12, ty0 + (compactHud ? 14 : 16));

    g.font = (compactHud ? 10 : 11) + 'px system-ui';
    g.fillStyle = '#aaa';
    if (R.mode === 'race') {
      const lapShow = Math.min(R.laps, Math.max(1, Math.floor(Math.max(0, m.D) / L) + 1));
      if (!R.go) g.fillText(R.formation ? tr('formationLap') : tr('gridSoon'), tx0 + 12, ty0 + (compactHud ? 28 : 32));
      else g.fillText('LAP  ' + lapShow + ' / ' + R.laps, tx0 + 12, ty0 + (compactHud ? 28 : 32));
    } else {
      const mm = Math.floor(Math.max(0, R.sessT) / 60), ss = Math.floor(Math.max(0, R.sessT) % 60);
      g.fillText(R.solo === 'tt' ? 'BEST ' + (ttBest(R.ci) ? fmt(ttBest(R.ci)) : '–') : mm + ':' + (ss < 10 ? '0' : '') + ss, tx0 + 12, ty0 + (compactHud ? 28 : 32));
    }

    // Flag / SC badge (right side of header)
    g.textAlign = 'right';
    if (R.flag === 4) { g.fillStyle = '#f33'; g.fillText('RED', tx0 + towerW - 8, ty0 + (compactHud ? 14 : 16)); }
    else if (R.scPhase === 'vsc') { g.fillStyle = '#f90'; g.fillText('VSC', tx0 + towerW - 8, ty0 + (compactHud ? 14 : 16)); }
    else if (R.scPhase === 'yellow' || R.flag === 1) { g.fillStyle = '#fd0'; g.fillText('YEL', tx0 + towerW - 8, ty0 + (compactHud ? 14 : 16)); }
    else if (R.sc || R.scPhase === 'pit' || R.scPhase === 'track') { g.fillStyle = '#fc0'; g.fillText('SC', tx0 + towerW - 8, ty0 + (compactHud ? 14 : 16)); }
    else if (m.localY) { g.fillStyle = '#fd0'; g.fillText('LOC', tx0 + towerW - 8, ty0 + (compactHud ? 14 : 16)); }
    g.textAlign = 'left';

    // Thin divider under header
    box(tx0 + 6, ty0 + headerH - 4, towerW - 12, 1, 'rgba(255,255,255,0.12)');

    // Rows
    const ld = o[0];
    towerRows.forEach((c, i) => {
      const y = ty0 + headerH + i * rowH;
      const isMe = !!c.me;
      // Player highlight strip
      if (isMe) {
        g.fillStyle = 'rgba(255, 220, 0, 0.14)';
        g.fillRect(tx0 + 3, y - 2, towerW - 3, rowH);
      }
      // Team colour bar
      g.fillStyle = c.col || '#888';
      g.fillRect(tx0 + 6, y + 1, 3, rowH - 6);

      // Position
      const place = onGrid ? (c.gridPos || i + 1) : (c.rk + 1);
      g.fillStyle = isMe ? '#ffd700' : '#fff';
      g.font = 'bold ' + (compactHud ? 10 : 11) + 'px system-ui';
      g.fillText(String(place), tx0 + 14, y + rowH - 6);

      // Driver code
      g.font = (compactHud ? 10 : 11) + 'px system-ui';
      g.fillStyle = isMe ? '#ffd700' : '#eee';
      g.fillText(c.code || '???', tx0 + 32, y + rowH - 6);

      // Tyre letter
      const ti = c.t | 0, Ty = TYR[ti] || TYR[1];
      const letter = ['S', 'M', 'H', 'I', 'W'][ti] || '?';
      g.fillStyle = Ty.c;
      g.font = 'bold ' + (compactHud ? 9 : 10) + 'px system-ui';
      g.fillText(letter, tx0 + towerW - 52, y + rowH - 6);

      // Gap / interval / best
      g.textAlign = 'right';
      g.font = (compactHud ? 9 : 10) + 'px system-ui';
      let gapStr = '';
      if (onGrid) {
        gapStr = isMe ? 'YOU' : '';
      } else if (R.mode !== 'race') {
        gapStr = c.best ? fmt(c.best) : '–';
      } else if (c.dnf) {
        gapStr = 'DNF';
      } else if (c.pit || c.inPit) {
        gapStr = 'PIT';
      } else if (c.rk === 0) {
        gapStr = 'LEADER';
      } else if (ld && ld.D != null && c.D != null) {
        const gapD = ld.D - c.D;
        if (gapD >= L * 0.95) gapStr = '+' + Math.max(1, Math.floor(gapD / L + 0.02)) + 'L';
        else gapStr = '+' + (gapD / Math.max(280, (ld.v || 280))).toFixed(1);
      }
      g.fillStyle = isMe ? '#ffd700' : (c.rk === 0 ? '#0f0' : '#ccc');
      g.fillText(gapStr, tx0 + towerW - 8, y + rowH - 6);
      g.textAlign = 'left';
    });

    // Compact personal telemetry strip under the tower (LAST / BEST / tyre / flags)
    const teleY = ty0 + towerH + 6;
    box(tx0, teleY, towerW, teleH, 'rgba(0,0,0,0.72)');
    box(tx0, teleY, 3, teleH, '#e10600');

    g.font = (compactHud ? 9 : 10) + 'px system-ui';
    g.fillStyle = '#888';
    g.fillText('LAST', tx0 + 10, teleY + 11);
    g.fillText('BEST', tx0 + 72, teleY + 11);
    g.fillStyle = '#fff';
    g.font = 'bold ' + (compactHud ? 11 : 12) + 'px system-ui';
    g.fillText(m.last ? fmt(m.last) : '–', tx0 + 10, teleY + (compactHud ? 25 : 28));
    g.fillText(m.best ? fmt(m.best) : '–', tx0 + 72, teleY + (compactHud ? 25 : 28));

    // Tyre letter + wear
    {
      const ti = m.t | 0, Ty = TYR[ti] || TYR[1];
      const letter = ['S', 'M', 'H', 'I', 'W'][ti] || '?';
      const wear = Math.min(100, m.w || 0);
      const wearCol = wear > 85 ? '#f44' : wear > 65 ? '#f90' : wear > 40 ? '#fd3' : '#4d4';
      g.fillStyle = Ty.c;
      g.font = 'bold 10px system-ui';
      g.fillText(letter, tx0 + towerW - 28, teleY + 12);
      g.fillStyle = '#fff3';
      g.fillRect(tx0 + towerW - 36, teleY + 18, 28, 4);
      g.fillStyle = wearCol;
      g.fillRect(tx0 + towerW - 36, teleY + 18, 28 * (wear / 100), 4);
    }

    // Track limits / penalties / dirty air – single line under telemetry, still clear of widget
    const flagY = teleY + teleH + 12;
    if (flagY < widgetY - 4) {
      g.font = '10px system-ui';
      g.textAlign = 'left';
      let fx = tx0 + 4;
      if (m.tl || m.timePen || m.dtPen || m.sgPen || m.pen) {
        g.fillStyle = (m.dtPen || m.sgPen || m.timePen || m.pen) ? '#f66' : '#fc0';
        const penStr = 'TL ' + (m.tl || 0) +
          (m.timePen ? '  +' + m.timePen + 's' : '') +
          (m.dtPen ? '  DT×' + m.dtPen : '') +
          (m.sgPen ? '  SG×' + m.sgPen : '') +
          (m.pen ? '  +' + m.pen + 's' : '');
        g.fillText(penStr, fx, flagY);
        fx += g.measureText(penStr).width + 12;
      }
      if (dirtyAir(m) < 0.96) {
        g.fillStyle = '#f80';
        g.fillText('DIRTY AIR', fx, flagY);
      }
    }
  }

  // Garage debrief – right of the timing tower so it never covers it
  if (R.mode !== 'race' && m.garage) {
    const panelX = compactHud ? 8 : 210;
    const panelY = compactHud ? Math.min(widgetY - 180, 120) : 8;
    const pw = compactHud ? Math.min(300, w - 16) : 300;
    g.fillStyle = 'rgba(0,0,0,0.78)';
    g.fillRect(panelX, panelY, pw, 168);
    g.strokeStyle = '#e10600'; g.lineWidth = 2;
    g.strokeRect(panelX, panelY, pw, 168);
    g.fillStyle = '#fff'; g.font = 'bold 13px system-ui'; g.textAlign = 'left';
    g.fillText(R.mode === 'quali' ? tr('garageQuali') : tr('garagePractice'), panelX + 10, panelY + 18);
    g.font = '11px system-ui'; g.fillStyle = '#aaa';
    g.fillText(tr('leavePits'), panelX + 10, panelY + 34);
    g.fillStyle = '#8cf'; g.font = '12px system-ui';
    const tip = m.engTip || et('noLapsHud');
    const words = tip.split(' ');
    let line = '', ly = panelY + 52;
    for (const ww of words) {
      const test = line ? line + ' ' + ww : ww;
      if (g.measureText(test).width > pw - 20) { g.fillText(line, panelX + 10, ly); ly += 14; line = ww; }
      else line = test;
    }
    if (line) { g.fillText(line, panelX + 10, ly); ly += 14; }
    g.fillStyle = '#fff'; g.font = 'bold 11px system-ui';
    g.fillText(tr('lapTimes'), panelX + 10, ly + 6);
    g.font = '12px system-ui';
    const logs = (m.lapLog || []).slice().reverse().slice(0, 5);
    if (!logs.length) { g.fillStyle = '#888'; g.fillText(tr('noneYet'), panelX + 10, ly + 22); }
    else logs.forEach((e, i) => {
      const y = ly + 22 + i * 14;
      const delta = m.best && e.t ? e.t - m.best : 0;
      g.fillStyle = e.bad ? '#f66' : (Math.abs(delta) < 0.002 ? '#c6f' : '#eee');
      const tag = e.bad ? 'DEL' : (Math.abs(delta) < 0.002 ? 'PB' : '+' + delta.toFixed(2));
      const tyre = ['S', 'M', 'H', 'I', 'W'][e.tyre] || '?';
      g.fillText('L' + e.n + '  ' + fmt(e.t) + '  ' + tyre + '  ' + tag, panelX + 10, y);
    });
  }

  // Minimap (top-right only)
  const s = Math.min(mapW / (bb[1] - bb[0]), mapH / (bb[3] - bb[2]));
  box(mapX, mapY, mapW + 16, mapH + 16);
  g.setTransform(s * dpr, 0, 0, s * dpr, (mapX + 8 - bb[0] * s) * dpr, (mapY + 8 - bb[2] * s) * dpr);
  g.lineWidth = 5 / s; g.strokeStyle = '#ddd'; g.stroke(tp);
  g.lineWidth = 5 / s; g.strokeStyle = '#5a5a64'; g.stroke(pp);
  if (DRS_ZONES && DRS_ZONES.length) {
    g.strokeStyle = '#90EE90';
    g.lineWidth = 8 / s;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const z of DRS_ZONES) {
      g.beginPath();
      const len = Math.max(2, z.len | 0);
      for (let k = 0; k <= len; k++) {
        const idx = (z.i + k) % N;
        if (k === 0) g.moveTo(X[idx], Y[idx]);
        else g.lineTo(X[idx], Y[idx]);
      }
      g.stroke();
    }
  }
  if (R.replay && R.replayGhosts) {
    for (const gh of R.replayGhosts) {
      g.save();
      g.globalAlpha = 0.55;
      g.translate(gh.x, gh.y);
      g.rotate(gh.a || 0);
      exCar(g, gh.col || '#fff');
      g.globalAlpha = 1;
      g.restore();
    }
  }
  for (const c of R.cars) {
    g.fillStyle = c.me ? '#ff0' : c.col;
    g.beginPath(); g.arc(c.x, c.y, (c.me ? 7 : 4) / s, 0, 6.3); g.fill();
  }
  g.setTransform(dpr, 0, 0, dpr, 0, 0);

  // ── F1-style bottom telemetry bar (single strip, nothing overlaps it) ──
  {
    const [tempLo, tempHi] = TWIN[m.t];
    const tempColor = m.tyreT < tempLo ? '#6cf' : m.tyreT > tempHi ? '#f44' : '#4d4';
    const gear = m.gear || 1;
    const speedKmh = Math.round(m.v * SPEED_KMH_PER_UNIT);
    const throttle = Math.max(0, Math.min(1, m.thr || 0));
    const brake = Math.max(0, Math.min(1, m.brk || 0));
    const ti = m.t | 0, Ty = TYR[ti] || TYR[1];
    const tyreLetter = ['S', 'M', 'H', 'I', 'W'][ti] || '?';
    const wear = Math.min(100, m.w || 0);
    const wearCol = wear > 85 ? '#f44' : wear > 65 ? '#f90' : wear > 40 ? '#fd3' : '#4d4';
    const engineMode = ENGINE_MODE_SHORT_NAMES[ENGINE_MODE] || 'NORM';
    const drsStatus = m.drs ? 'DRS ON' : m.drsAvail ? 'DRS' : '';
    const drsColor = m.drs ? '#0f0' : m.drsAvail ? '#8f8' : '#555';
    let pitStatus = '';
    let pitColor = '#888';
    if (m.inPit) {
      pitColor = '#ff0';
      pitStatus = m.pitStopped
        ? (m.servingSG ? 'STOP-GO' : 'BOX')
        : 'PIT LANE';
    } else if (R.pitReq || m.dtPen > 0 || m.sgPen > 0) {
      pitColor = Math.floor(Date.now() / 300) % 2 ? '#f55' : '#ff0';
      pitStatus = m.sgPen ? 'SG' : m.dtPen ? 'DT' : 'PIT';
    }

    // Structured telemetry panel: rounded graphite housing, subtle inset and accent.
    g.beginPath();
    g.roundRect(barX, barY, barW, barH, 12);
    g.fillStyle = 'rgba(8,12,19,0.94)';
    g.fill();
    g.strokeStyle = 'rgba(190,205,225,0.22)';
    g.lineWidth = 1;
    g.stroke();
    g.beginPath();
    g.roundRect(barX + 1, barY + 1, barW - 2, barH - 2, 11);
    g.strokeStyle = 'rgba(255,255,255,0.045)';
    g.stroke();
    g.beginPath();
    g.roundRect(barX + 1, barY + 1, barW - 2, 3, [10,10,0,0]);
    g.fillStyle = '#e10600';
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.025)';
    g.fillRect(barX + 8, barY + barH - 5, barW - 16, 1);

    // Column widths (proportional)
    // [ GEAR+SPEED | PEDALS | ERS | TYRE | SECTORS | DRS/PIT ]
    const pad = 10;
    const c0 = barX + pad;                     // gear / speed
    const c1 = barX + barW * 0.24;             // pedals
    const c2 = barX + barW * 0.38;             // ERS
    const c3 = barX + barW * 0.52;             // tyre
    const c4 = barX + barW * 0.68;             // sectors
    const c5 = barX + barW * 0.84;             // DRS / pit / mode

    // Vertical dividers
    g.fillStyle = 'rgba(255,255,255,0.10)';
    for (const x of [c1 - 6, c2 - 6, c3 - 6, c4 - 6, c5 - 6]) {
      g.fillRect(x, barY + 10, 1, barH - 16);
    }

    // ── F1 steering-wheel style driver display ──
    // Shift LEDs use normalized engine speed as the available rev/load proxy.
    {
      const zoneW = c1 - c0 - 8;
      const cx = c0 + zoneW * 0.50;
      const ledCount = compactHud ? 9 : 11;
      const ledGap = compactHud ? 3 : 4;
      const ledW = Math.min(compactHud ? 7 : 9,
        (zoneW - 16 - (ledCount - 1) * ledGap) / ledCount);
      const ledTotal = ledCount * ledW + (ledCount - 1) * ledGap;
      const ledX = cx - ledTotal / 2;
      const ledY = barY + (compactHud ? 9 : 11);
      const rev = Math.max(0, Math.min(1, (m.v || 0) / Math.max(1, VT)));
      const lit = Math.round(rev * ledCount);

      for (let i = 0; i < ledCount; i++) {
        const x = ledX + i * (ledW + ledGap);
        const col = i < ledCount * 0.60 ? '#20d879'
          : i < ledCount * 0.82 ? '#f5c542' : '#f04444';
        g.beginPath();
        g.roundRect(x, ledY, ledW, compactHud ? 4 : 5, 2);
        g.fillStyle = i < lit ? col : 'rgba(255,255,255,0.13)';
        g.fill();
      }

      // Gear is the primary readout, as on a modern F1 steering wheel.
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#fff';
      g.font = '800 ' + (compactHud ? 25 : 31) + 'px system-ui';
      g.fillText(String(gear), cx, barY + (compactHud ? 39 : 47));

      g.fillStyle = '#aab6c5';
      g.font = '700 ' + (compactHud ? 7 : 8) + 'px system-ui';
      g.fillText('GEAR', cx, barY + (compactHud ? 54 : 64));

      // Large speed readout directly below the gear.
      g.fillStyle = '#f2f5f8';
      g.font = '700 ' + (compactHud ? 12 : 14) + 'px system-ui';
      g.fillText(speedKmh + ' KM/H', cx, barY + (compactHud ? 68 : 82));
      g.textBaseline = 'alphabetic';
      g.textAlign = 'left';
    }

    // ── Throttle / Brake bars (vertical, F1-style) ──
    {
      const bw = compactHud ? 10 : 14;
      const bh = barH - 28;
      const bxT = c1 + 8;
      const bxB = c1 + 8 + bw + 10;
      const by0 = barY + 14;
      // Throttle (green, bottom-up)
      box(bxT, by0, bw, bh, '#1a1a1a');
      const th = bh * throttle;
      box(bxT, by0 + bh - th, bw, th, '#2ecc71');
      // Brake (red, bottom-up)
      box(bxB, by0, bw, bh, '#1a1a1a');
      const br = bh * brake;
      box(bxB, by0 + bh - br, bw, br, '#e74c3c');
      g.font = '8px system-ui';
      g.fillStyle = '#888';
      g.textAlign = 'center';
      g.fillText('T', bxT + bw / 2, barY + barH - 6);
      g.fillText('B', bxB + bw / 2, barY + barH - 6);
      g.textAlign = 'left';
    }

    // ── ERS ──
    {
      g.font = (compactHud ? 9 : 10) + 'px system-ui';
      g.fillStyle = '#888';
      g.fillText('ERS', c2, barY + 18);
      g.fillStyle = m.ers > 20 ? '#0af' : '#f44';
      g.font = 'bold ' + (compactHud ? 16 : 20) + 'px system-ui';
      g.fillText(Math.round(m.ers) + '%', c2, barY + (compactHud ? 40 : 46));
      const ew = Math.min(90, barW * 0.12);
      box(c2, barY + (compactHud ? 50 : 58), ew, 6, '#1a1a1a');
      box(c2, barY + (compactHud ? 50 : 58), ew * (m.ers / 100), 6, m.ers > 20 ? '#0af' : '#f44');
      g.font = '9px system-ui';
      g.fillStyle = '#666';
      g.fillText(engineMode + ' ' + Math.ceil(fuelOf(R.me)) + 'kg', c2, barY + barH - 8);
    }

    // ── Tyre compound / temp / wear ──
    {
      g.fillStyle = Ty.c;
      g.fillRect(c3, barY + 14, 16, 16);
      g.strokeStyle = '#fff6'; g.lineWidth = 1;
      g.strokeRect(c3, barY + 14, 16, 16);
      g.fillStyle = '#fff';
      g.font = 'bold ' + (compactHud ? 14 : 16) + 'px system-ui';
      g.fillText(tyreLetter, c3 + 22, barY + 27);
      g.font = (compactHud ? 9 : 10) + 'px system-ui';
      g.fillStyle = tempColor;
      g.fillText(Math.round(m.tyreT) + '°C', c3, barY + (compactHud ? 44 : 50));
      const ww = Math.min(80, barW * 0.12);
      box(c3, barY + (compactHud ? 52 : 60), ww, 6, '#1a1a1a');
      box(c3, barY + (compactHud ? 52 : 60), ww * (wear / 100), 6, wearCol);
      g.fillStyle = '#888';
      g.font = '9px system-ui';
      g.fillText(Math.round(wear) + '% wear', c3, barY + barH - 8);
    }

    // ── Sectors ──
    {
      g.font = (compactHud ? 9 : 10) + 'px system-ui';
      g.fillStyle = '#888';
      g.fillText('SECTORS', c4, barY + 18);
      for (let si = 0; si < 3; si++) {
        const t = (m.secLast && m.secLast[si]) || (m.secT && m.secT[si]) || 0;
        const col = secColor(t, m.secBest && m.secBest[si], R.bestS && R.bestS[si]);
        g.fillStyle = col;
        g.font = 'bold ' + (compactHud ? 11 : 12) + 'px system-ui';
        g.fillText('S' + (si + 1) + ' ' + (t ? fmt(t) : '–'), c4, barY + 36 + si * (compactHud ? 12 : 14));
      }
    }

    // ── DRS / Pit / Damage ──
    {
      g.font = (compactHud ? 9 : 10) + 'px system-ui';
      g.fillStyle = '#888';
      g.fillText('STATUS', c5, barY + 18);
      if (drsStatus) {
        g.fillStyle = drsColor;
        g.font = 'bold ' + (compactHud ? 13 : 15) + 'px system-ui';
        g.fillText(drsStatus, c5, barY + (compactHud ? 38 : 42));
      } else {
        g.fillStyle = '#555';
        g.font = (compactHud ? 12 : 13) + 'px system-ui';
        g.fillText('DRS —', c5, barY + (compactHud ? 38 : 42));
      }
      if (pitStatus) {
        g.fillStyle = pitColor;
        g.font = 'bold ' + (compactHud ? 12 : 13) + 'px system-ui';
        g.fillText(pitStatus, c5, barY + (compactHud ? 54 : 60));
      }
      const dmg = m.dmg || 0;
      if (dmg > 5) {
        g.fillStyle = dmg > 60 ? '#f44' : dmg > 30 ? '#f90' : '#aaa';
        g.font = '9px system-ui';
        g.fillText('DMG ' + Math.round(dmg) + '%', c5, barY + barH - 8);
      }
    }
  }

  g.fillStyle = '#fff';
  g.textAlign = 'center';

  if (!R.go && R.mode === 'race' && !R.formation) {
    for (let k = 0; k < 5; k++) {
      g.fillStyle = k < Math.floor(R.lt / .9) ? '#f22' : '#411';
      g.beginPath(); g.arc(w / 2 - 60 + k * 30, 40, 12, 0, 6.3); g.fill();
    }
  } else if (R.go && R.t < 1.5 && R.mode === 'race') {
    g.fillStyle = '#4f4';
    g.font = 'bold 40px system-ui';
    g.fillText('GO!', w / 2, 60);
  } else if (R.go && R.t < 2.5 && R.mode !== 'race') {
    g.fillStyle = '#4af';
    g.font = 'bold 22px system-ui';
    g.fillText(R.mode === 'quali' ? 'QUALIFYING – leave pits when ready' : 'PRACTICE – leave pits when ready', w / 2, 52);
  }

  g.font = 'bold 14px system-ui';
  const msg = m.dnf ? '💥 DNF – car too damaged to continue'
    : m.fin ? 'FINISHED – P' + (m.rk + 1)
    : m.punc && !m.inPit ? '💥 PUNCTURE – box, box! Press P to arm the pit'
    : m.inPit && m.pitStopped && R.flag === 4 ? '🔴 RED FLAG – waiting in pits for restart'
    : m.garage ? (tyresReady(m) ? 'IN GARAGE – ✅ tyres ready (' + Math.round(m.tyreT) + '°C) · ↑ leave pits · B engineer debrief & lap times'
                                : '🔥 TYRES HEATING IN BLANKETS – ' + Math.round(m.tyreT) + '°C / ' + blanketTemp(m.t) + '°C · you leave when they are ready')
    : m.servingSG && m.pitStopped ? 'STOP-GO ' + Math.max(0, m.hold).toFixed(1) + 's at your box – crew cannot work'
    : m.servingTimePen && m.pitStopped ? 'TIME PENALTY ' + Math.max(0, m.hold).toFixed(1) + 's – crew waits'
    : m.servingDT || (m.inPit && m.dtPen && !m.sgPen) ? 'DRIVE-THROUGH – do not stop, exit the pit lane'
    : m.inPit && m.pitStopped ? 'PIT STOP ' + m.hold.toFixed(1) + 's – press 1 Soft · 2 Med · 3 Hard · 4 Inter · 5 Wet'
    : m.inPit && m.sgPen ? 'STOP-GO – stop at your team box for 10s (no crew)'
    : m.inPit ? 'PIT LANE – your box is the ' + (TM[m.team] ? TM[m.team][0] : '') + ' garage'
    : m.sgPen ? 'STOP-GO PENDING – pit armed · 10s at your team box'
    : m.dtPen ? 'DRIVE-THROUGH PENDING – pit armed · no stop'
    : R.flag === 4 && R.redPhase === 'stop' ? '🔴 RED FLAG – slow down, head to the pits'
    : R.flag === 4 ? '🔴 RED FLAG – race suspended, restart from pits soon'
    : R.scPhase === 'vsc' ? '🟠 VSC – delta speed, no overtaking until green'
    : R.scPhase === 'yellow' || R.flag === 1 ? '🟡 YELLOW FLAG – caution, no overtaking, prepare for SC'
    : R.scPhase === 'pit' ? (R.scPitT >= 1 ? 'SAFETY CAR waiting at pit exit for the leader – no overtaking' : 'SAFETY CAR leaving pits – form up, no overtaking')
    : R.scGone ? 'SC IN – restart at the line, hold your gap, no overtaking yet'
    : R.scIn ? 'SAFETY CAR IN THIS LAP – stay in formation, no overtaking'
    : R.scPhase === 'track' || R.sc ? 'SAFETY CAR – stay behind it, no overtaking'
    : m.localY ? '🟡 LOCAL YELLOW – debris ahead, lift and no overtaking in this zone'
    : R.flag === 3 || (R.flag > 0 && R.flag < 3) ? '🟢 GREEN FLAG – racing resumes'
    : m.surf === 1 ? (IS_SAND ? '🏜️ SAND TRAP – you will lose a lot of time' : '🪨 GRAVEL TRAP – you will lose a lot of time')
    : slip(m.t) > .3 && m.v > 40 * GAME_SPEED_FACTOR ? '🌧️ SLIPPING – wrong tyres for the rain, press P to pit for Inters/Wets'
    : m.blanket && m.v < 8 ? '🔥 TYRE BLANKETS ON – ' + Math.round(m.tyreT) + '°C · they come off when you roll out'
    : m.tyreT < TWIN[m.t][0] ? '❄️ TYRES COLD – weave left-right, brake hard and load them up to warm them'
    : m.tyreT > TWIN[m.t][1] ? '🔥 TYRES HOT – blistering, ease off or you lose the stint'
    : R.pitReq || m.dtPen ? 'PIT ARMED – drive into the pit lane (auto entry at the gate)'
    : m.w > 75 ? 'Tyres worn – press P to pit'
    : (m.dz && m.dz[0] > 55) ? '🔧 FRONT WING DAMAGED – understeer, box for a new wing'
    : (m.dz && m.dz[1] > 55) ? '🔧 REAR AERO DAMAGED – less traction'
    : m.dmg >= 85 ? '💥 CRITICAL DAMAGE – DNF imminent'
    : m.dmg > 70 ? '⚠️ Heavy damage – ease off or risk DNF'
    : '';
  if (msg) {
    const tw = g.measureText(msg).width + 20;
    box(w / 2 - tw / 2, w > 600 ? 88 : 100, tw, 26);
    g.fillStyle = '#fff';
    g.fillText(msg, w / 2, (w > 600 ? 88 : 100) + 18);
  }
  if (R.flyover) {
    g.textAlign = 'center';
    const phase = R.flyover.phase;
    if (phase === 'establish') {
      g.font = 'bold 20px system-ui';
      const title = R.flyover.circuitName || 'Grand Prix';
      const tw = g.measureText(title).width + 40;
      box(w / 2 - tw / 2, 40, tw, 52, '#000c');
      g.fillStyle = '#fff';
      g.fillText(title, w / 2, 62);
      g.font = '12px system-ui';
      g.fillStyle = '#aaa';
      g.fillText('Race open  ·  Space to skip', w / 2, 82);
    } else if (R.gridIntro && R.gridIntro.length) {
      // Lower-third style plate (Codemasters / broadcast)
      const d = R.gridIntro[0];
      const cardW = Math.min(340, w * 0.55);
      const x = w / 2 - cardW / 2;
      const y = h - 100;
      box(x, y, cardW, 56, d.me ? '#e10600dd' : '#0a0a12ee');
      g.fillStyle = d.col || '#fff';
      g.fillRect(x, y, 8, 56);
      g.textAlign = 'left';
      g.font = 'bold 26px system-ui';
      g.fillStyle = '#fff';
      g.fillText('P' + d.pos, x + 20, y + 36);
      g.font = 'bold 16px system-ui';
      g.fillStyle = d.me ? '#ffe0a0' : '#e8e8e8';
      const nm = d.name.length > 26 ? d.name.slice(0, 24) + '…' : d.name;
      g.fillText(nm, x + 88, y + 34);
      g.textAlign = 'center';
      g.font = '11px system-ui';
      g.fillStyle = '#777';
      g.fillText('Space / Enter – skip', w / 2, y - 8);
    } else {
      g.font = 'bold 15px system-ui';
      const title = (R.flyover.label || 'Circuit tour');
      const tw = g.measureText(title).width + 28;
      box(w / 2 - tw / 2, 28, tw, 40, '#000c');
      g.fillStyle = '#fff';
      g.fillText(title, w / 2, 48);
      g.font = '11px system-ui';
      g.fillStyle = '#888';
      g.fillText('Space / Enter – skip', w / 2, 62);
    }
  }
  if (R.noteT > 0 && R.note) {
    const ny = (w > 600 ? 88 : 100) + (msg ? 32 : 0);
    const isFia = !!R.noteFia || /FIA|DRIVE-THROUGH|STOP-GO|TRACK LIMITS|BLACK & WHITE|Stewards/i.test(R.note);
    const isPen = R.noteKind === 'penalty' || /^(\+5s|\+10s|FIA · \+)/.test(R.note);
    g.font = 'bold 13px system-ui';
    const badge = isFia ? 'FIA' : '';
    const badgeW = isFia ? 36 : 0;
    const tw = g.measureText(R.note).width + 24 + badgeW;
    box(w / 2 - tw / 2, ny, tw, 26, isPen ? '#8b0000ee' : isFia ? '#1a1a2eee' : '#000a');
    if (isFia) {
      // FIA mark – black/white badge
      g.fillStyle = '#fff';
      g.fillRect(w / 2 - tw / 2 + 6, ny + 5, 28, 16);
      g.fillStyle = '#111';
      g.font = 'bold 10px system-ui';
      g.textAlign = 'center';
      g.fillText('FIA', w / 2 - tw / 2 + 20, ny + 17);
      g.font = 'bold 13px system-ui';
      g.fillStyle = '#fff';
      g.fillText(R.note, w / 2 + badgeW / 2, ny + 18);
    } else {
      g.fillStyle = '#fff';
      g.fillText(R.note, w / 2, ny + 18);
    }
  }
  // Race engineer: voice only – small “on air” pill, no message text under the table
  if (R.engT > 0) {
    g.font = 'bold 11px system-ui';
    const base = (w > 600 ? 88 : 100) + (msg ? 32 : 0) + (R.noteT > 0 && R.note ? 28 : 0);
    box(w / 2 - 48, base, 96, 20, '#0a2030cc');
    g.fillStyle = Math.floor(Date.now() / 250) % 2 ? '#7fd0ff' : '#3a7a9a';
    g.fillText(tr('radio'), w / 2, base + 14);
  }
}
