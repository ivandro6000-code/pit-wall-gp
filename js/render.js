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
  const stripe = 30;
  g.lineCap = 'butt'; g.lineJoin = 'round';
  g.lineWidth = W + 2 * kw;
  g.setLineDash([]); g.strokeStyle = CURB_A; g.stroke(tp);
  g.setLineDash([stripe, stripe]); g.strokeStyle = CURB_B; g.stroke(tp);
  g.setLineDash([]);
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

// ── Main draw ─────────────────────────────────────────────────
function draw() {
  const w = innerWidth, h = innerHeight;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  // Background: night / street grey / desert sand / daytime grass
  if (IS_NIGHT) g.fillStyle = IS_STREET ? '#1a1c24' : (IS_SAND ? '#1a1610' : '#0e1a12');
  else if (IS_SAND) g.fillStyle = IS_STREET ? '#6a6358' : '#c2a56a'; // sandy desert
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
  R.cx += (m.x + (ax - m.x) * lead - R.cx) * .12;
  R.cy += (m.y + (ay - m.y) * lead - R.cy) * .12;
  R.z += (Math.max(1.76, (Math.min(w, h) / 640) * VIEW_SCALE) * (1 - .3 * (m.v || 0) / VT) * (1 - CAM.out * R.camK) - R.z) * .05;
  const z = R.z;
  const fxNow = performance.now(), fdt = Math.min(.05, TYRE_FX_T ? (fxNow - TYRE_FX_T) / 1000 : 0); TYRE_FX_T = fxNow;
  const shx = (Math.random() - .5) * TYRE_SHAKE, shy = (Math.random() - .5) * TYRE_SHAKE; TYRE_SHAKE *= Math.pow(.02, fdt);
  g.setTransform(z * dpr, 0, 0, z * dpr, (w / 2 - R.cx * z + shx) * dpr, (h / 2 - R.cy * z + shy) * dpr);

  g.lineJoin = 'round';
  drawStadiumGround(w, h, z);   // Mexico stadium floor + stands (under the track)
  if (IS_STREET) {
    // Tight urban barriers – walls close to the road, grey asphalt apron
    g.lineWidth = W + 70; g.strokeStyle = IS_NIGHT ? '#3a3e48' : (IS_SAND ? '#7a7060' : '#6a6e78'); g.stroke(tp);
    g.lineWidth = W + 52; g.strokeStyle = IS_NIGHT ? '#2a2e36' : (IS_SAND ? '#5a5448' : '#4a4e56'); g.stroke(tp);
    // Paved run-off outside corners
    if (RPT) {
      g.lineWidth = RUN_OUT - RUN_IN; g.lineJoin = 'round';
      g.strokeStyle = IS_NIGHT ? '#50545e' : '#575b65'; g.stroke(RPT);
    }
    g.lineJoin = 'round';
    g.lineWidth = W + 10; g.strokeStyle = IS_NIGHT ? '#9aa0aa' : '#c8ccd4'; g.stroke(tp);
    drawKerbs(KERB_W);
    g.lineJoin = 'round';
    g.lineWidth = W; g.strokeStyle = IS_NIGHT ? '#2a2c34' : '#3c3c44'; g.stroke(tp);
  } else {
    // Permanent circuit: floodlit apron, run-off band, wall, then kerbs + asphalt
    g.lineWidth = W + 2 * (WALL_OUT + 4); g.strokeStyle = IS_NIGHT ? (IS_SAND ? '#2a2418' : '#14301a') : (IS_SAND ? '#c2a56a' : '#2b6431'); g.stroke(tp);
    g.lineWidth = RUN_OUT - RUN_IN; g.lineJoin = 'round';
    // Paved run-off uses a lighter asphalt shade than the track surface.
    g.strokeStyle = IS_NIGHT ? '#50545e' : '#575b65'; g.stroke(RPT);
    drawBypass();
    drawWalls();
    drawKerbs(KERB_W);
    g.lineJoin = 'round';
    g.lineWidth = W; g.strokeStyle = IS_NIGHT ? '#2a2c34' : '#3c3c44'; g.stroke(tp);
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

  g.lineWidth = 80; g.strokeStyle = '#ccd'; g.stroke(pp);
  g.lineWidth = 72; g.strokeStyle = '#5a5a64'; g.stroke(pp);
  // Two lanes: fast lane (track side) to drive through, working lane (garage side) to stop at the boxes
  g.setLineDash([18, 14]); g.lineWidth = 1.8; g.strokeStyle = '#e9e9f2'; g.stroke(pp); g.setLineDash([]);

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
  // Night: cooler floodlight wash + slight vignette
  if (IS_NIGHT) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = 'rgba(25,40,80,0.22)';
    g.fillRect(0, 0, w, h);
    // soft vignette
    const grd = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.75);
    grd.addColorStop(0, 'rgba(0,0,0,0)');
    grd.addColorStop(1, 'rgba(0,0,10,0.35)');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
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

  // Grid place boxes (visible on formation / before lights) – place number only
  if (R.mode === 'race' && GRID_SLOTS.length && (!R.go || R.t < 8)) {
    for (const s of GRID_SLOTS) {
      const [gx, gy, ga] = at(s.D, s.off);
      if (Math.abs(gx - m.x) > w / z + 80 || Math.abs(gy - m.y) > h / z + 80) continue;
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
  // (prevents random "car on top of car" look when they briefly overlap)
  const drawCars = R.cars
    .filter(c => !c.hidden && Math.abs(c.x - m.x) < w / z && Math.abs(c.y - m.y) < h / z)
    .sort((a, b) => (a.D || 0) - (b.D || 0));

  for (const c of drawCars) {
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
  g.setTransform(dpr, 0, 0, dpr, 0, 0);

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
  const statusW = compactHud ? w - 16 : w - 344;
  const statusX = compactHud ? 8 : 336;
  const statusH = compactHud ? 82 : 100;
  const statusY = compactHud ? h - 162 : h - 116;
  const widgetY = compactHud ? Math.max(8, statusY - 106) : statusY;
  const mapW = compactHud ? Math.min(120, Math.max(72, w - 224)) : 120;
  const mapH = Math.round(mapW * .7);
  const mapX = compactHud ? w - 8 - mapW - 16 : 192;
  const mapY = widgetY + Math.round((100 - mapH - 16) / 2);

  box(8, 8, 176, 160);
  g.fillStyle = '#fff';
  g.font = 'bold 26px system-ui';
  if (R.mode === 'race' && !R.go && m.gridPos) {
    g.fillText('GRID P' + m.gridPos, 16, 38);
  } else {
    g.fillText('P' + (m.rk + 1) + '/20', 16, 38);
  }
  g.font = '13px system-ui';
  if (R.mode === 'race') {
    // Lap 1 until you've completed a full racing lap (D reaches L)
    const lapShow = Math.min(R.laps, Math.max(1, Math.floor(Math.max(0, m.D) / L) + 1));
    if (!R.go) g.fillText(R.formation ? tr('formationLap') : tr('gridSoon'), 16, 58);
    else g.fillText(tr('lap') + ' ' + lapShow + '/' + R.laps, 16, 58);
  }
  else {
    const mm = Math.floor(Math.max(0, R.sessT) / 60), ss = Math.floor(Math.max(0, R.sessT) % 60);
    g.fillText((R.mode === 'quali' ? tr('qualifying') : tr('practice')) + ' ' + mm + ':' + (ss < 10 ? '0' : '') + ss, 16, 58);
  }

  g.fillStyle = R.weather.icon === '☀️' ? '#ff0' : '#6ab0ff';
  g.fillText(R.weather.icon + ' ' + weatherName(R.wxIdx) + (IS_NIGHT ? '  🌙 ' + tr('night') : ''), 16, 76);
  // Live flag status
  if (R.flag === 4) { g.fillStyle = '#f33'; g.fillText('🔴 RED', 110, 76); }
  else if (R.scPhase === 'vsc') { g.fillStyle = '#f90'; g.fillText('🟠 VSC', 110, 76); }
  else if (R.scPhase === 'yellow' || R.flag === 1) { g.fillStyle = '#fd0'; g.fillText('🟡 YELLOW', 110, 76); }
  else if (R.sc || R.scPhase === 'pit' || R.scPhase === 'track') { g.fillStyle = '#fc0'; g.fillText('SC', 110, 76); }
  else if (m.localY) { g.fillStyle = '#fd0'; g.fillText('🟡 LOCAL', 110, 76); }
  else if (R.flag === 3 || (R.flag > 0 && R.flag < 1)) { g.fillStyle = '#0f0'; g.fillText('🟢 GREEN', 110, 76); }

  g.fillStyle = '#fff';
  g.fillText(tr('last') + ' ' + (m.last ? fmt(m.last) : '–') + '  ' + tr('best') + ' ' + (m.best ? fmt(m.best) : '–'), 16, 98);

  if (R.mode !== 'race' && m.garage) {
    const panelX = 16, panelY = 200, pw = 300;
    g.fillStyle = 'rgba(0,0,0,0.72)';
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
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (g.measureText(test).width > pw - 20) { g.fillText(line, panelX + 10, ly); ly += 14; line = w; }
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
  // Sector times S1 S2 S3 (purple = session best, green = PB, yellow = off)
  {
    const sx = 16, sy = 136;
    g.font = '11px system-ui';
    for (let s = 0; s < 3; s++) {
      const t = (m.secLast && m.secLast[s]) || (m.secT && m.secT[s]) || 0;
      const col = secColor(t, m.secBest && m.secBest[s], R.bestS && R.bestS[s]);
      g.fillStyle = col;
      g.fillText('S' + (s + 1) + ' ' + (t ? fmt(t) : '–'), sx + s * 58, sy);
    }
    g.fillStyle = '#666';
    g.fillText(tr('sectors'), sx + 178, sy);
  }
  g.fillStyle = (m.dtPen || m.sgPen || m.timePen) ? '#f66' : m.pen ? '#f66' : m.tl ? '#fc0' : '#aaa';
  g.fillText('TL ' + m.tl +
    (m.timePen ? '  +' + m.timePen + 's' : '') +
    (m.dtPen ? '  DT×' + m.dtPen : '') +
    (m.sgPen ? '  SG×' + m.sgPen : '') +
    (m.pen ? '  fin+' + m.pen + 's' : ''), 16, 116);
  if (dirtyAir(m) < 0.96) {
    g.fillStyle = '#f80';
    g.fillText('DIRTY AIR', 16, 156);
  }
  const s = Math.min(mapW / (bb[1] - bb[0]), mapH / (bb[3] - bb[2]));
  box(mapX, mapY, mapW + 16, mapH + 16);
  g.setTransform(s * dpr, 0, 0, s * dpr, (mapX + 8 - bb[0] * s) * dpr, (mapY + 8 - bb[2] * s) * dpr);
  g.lineWidth = 5 / s; g.strokeStyle = '#ddd'; g.stroke(tp);
  g.lineWidth = 5 / s; g.strokeStyle = '#5a5a64'; g.stroke(pp);
  // DRS zones – light green segments on the minimap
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
  for (const c of R.cars) {
    g.fillStyle = c.me ? '#ff0' : c.col;
    g.beginPath(); g.arc(c.x, c.y, (c.me ? 7 : 4) / s, 0, 6.3); g.fill();
  }
  g.setTransform(dpr, 0, 0, dpr, 0, 0);

  carWidget(m, 8, widgetY);

  box(statusX, statusY, statusW, statusH, '#000b');
  const topColW = statusW / 4;
  const bottomColW = statusW / 3;
  const [tempLo, tempHi] = TWIN[m.t];
  const tempColor = m.tyreT < tempLo ? '#6cf' : m.tyreT > tempHi ? '#f44' : '#4d4';
  const tempState = m.tyreT < tempLo ? tr('cold') : m.tyreT > tempHi ? tr('hot') : tr('inWindow');
  const gear = m.gear || 1;
  const shiftSpeed = TRANSMISSION_MODE === 'manual' ? GEAR_UPSHIFT_SPEED_KMH[gear - 1] : 0;
  const shiftHint = shiftSpeed && m.v * SPEED_KMH_PER_UNIT >= shiftSpeed - 20 ? ' ↑' : '';
  const engineMode = ENGINE_MODE_SHORT_NAMES[ENGINE_MODE] || 'NORM';
  const engineGear = compactHud
    ? engineMode + ' ' + (TRANSMISSION_MODE === 'manual' ? 'M' : 'A') + ' G' + gear + shiftHint
    : engineMode + ' · ' + (TRANSMISSION_MODE === 'manual' ? 'MAN' : 'AUTO') + ' G' + gear + shiftHint;

  const rowOneLabelY = statusY + (compactHud ? 13 : 19);
  const rowOneValueY = statusY + (compactHud ? 29 : 41);
  const rowTwoLabelY = statusY + (compactHud ? 47 : 61);
  const rowTwoValueY = statusY + (compactHud ? 63 : 82);
  const labelFont = compactHud ? '8px system-ui' : '10px system-ui';
  const valueFont = compactHud ? 'bold 10px system-ui' : 'bold 13px system-ui';

  const rowDividerY = statusY + (compactHud ? 39 : 50);
  for (let col = 1; col < 4; col++) {
    box(statusX + topColW * col, statusY + 6, 1, rowDividerY - statusY - 6, '#fff2');
  }
  for (let col = 1; col < 3; col++) {
    box(statusX + bottomColW * col, rowDividerY, 1, statusY + statusH - rowDividerY - 6, '#fff2');
  }
  box(statusX + 8, rowDividerY, statusW - 16, 1, '#fff2');

  g.font = labelFont;
  g.fillStyle = '#aaa';
  g.fillText('SPEED', statusX + 10, rowOneLabelY);
  g.fillText('TYRE TEMP', statusX + topColW + 10, rowOneLabelY);
  g.fillText('GEAR / MODE', statusX + topColW * 2 + 10, rowOneLabelY);
  g.fillText('PEDALS', statusX + topColW * 3 + 10, rowOneLabelY);
  g.font = valueFont;
  g.fillStyle = '#fff';
  g.fillText(Math.round(m.v * SPEED_KMH_PER_UNIT) + ' km/h', statusX + 10, rowOneValueY, topColW - 20);
  g.fillStyle = tempColor;
  g.fillText(Math.round(m.tyreT) + '°C' + (compactHud ? '' : ' ' + tempState), statusX + topColW + 10, rowOneValueY, topColW - 20);
  g.fillStyle = '#ddd';
  g.fillText(engineGear, statusX + topColW * 2 + 10, rowOneValueY, topColW - 20);

  const pedalCellX = statusX + topColW * 3;
  const pedalLabelX = pedalCellX + 9;
  const pedalBarX = pedalCellX + 31;
  const pedalBarW = topColW - 41;
  const pedalBarH = compactHud ? 4 : 5;
  const throttleY = statusY + (compactHud ? 18 : 27);
  const brakeY = statusY + (compactHud ? 28 : 38);
  const throttle = Math.max(0, Math.min(1, m.thr || 0));
  const brake = Math.max(0, Math.min(1, m.brk || 0));
  g.font = '8px system-ui';
  g.fillStyle = '#fff9';
  g.fillText('T', pedalLabelX, throttleY + pedalBarH);
  g.fillText('B', pedalLabelX, brakeY + pedalBarH);
  box(pedalBarX, throttleY, pedalBarW, pedalBarH, '#fff3');
  box(pedalBarX, throttleY, pedalBarW * throttle, pedalBarH, '#4d4');
  box(pedalBarX, brakeY, pedalBarW, pedalBarH, '#fff3');
  box(pedalBarX, brakeY, pedalBarW * brake, pedalBarH, '#f44');

  const drsStatus = m.drs ? 'ACTIVE' : m.drsAvail ? 'READY' : '—';
  const drsColor = m.drs || m.drsAvail ? '#0f0' : '#777';
  let pitStatus = tr('pitOff');
  let pitColor = '#888';
  if (m.inPit) {
    pitColor = '#ff0';
    pitStatus = m.pitStopped
      ? (m.servingSG ? 'STOP-GO ' + Math.max(0, m.hold).toFixed(1) + 's' : 'CHOOSE TYRE 1-5 → ' + TYR[m.nt].n)
      : 'IN PIT LANE';
  } else if (R.pitReq || m.dtPen > 0 || m.sgPen > 0) {
    pitColor = Math.floor(Date.now() / 300) % 2 ? '#f55' : '#ff0';
    pitStatus = m.sgPen ? 'PIT ARMED · STOP-GO' : m.dtPen ? 'PIT ARMED · DRIVE-THRU' : 'PIT ARMED';
  }
  if (compactHud) {
    pitStatus = m.inPit
      ? m.pitStopped ? (m.servingSG ? 'STOP-GO ' + Math.max(0, m.hold).toFixed(1) + 's' : 'CHOOSE TYRE') : 'IN PIT'
      : R.pitReq || m.dtPen > 0 || m.sgPen > 0 ? (m.sgPen ? 'ARMED · SG' : m.dtPen ? 'ARMED · DT' : 'ARMED')
      : 'OFF (P)';
  }

  g.font = labelFont;
  g.fillStyle = '#aaa';
  g.fillText('DRS', statusX + 10, rowTwoLabelY);
  g.fillText('ERS', statusX + bottomColW + 10, rowTwoLabelY);
  g.fillText('PIT', statusX + bottomColW * 2 + 10, rowTwoLabelY);
  g.font = valueFont;
  g.fillStyle = drsColor;
  g.fillText(drsStatus, statusX + 10, rowTwoValueY, bottomColW - 20);
  g.fillStyle = '#0af';
  g.fillText(Math.round(m.ers) + '%', statusX + bottomColW + 10, rowTwoValueY, bottomColW - 20);
  const ersBarX = statusX + bottomColW + 10;
  const ersBarY = statusY + (compactHud ? 69 : 88);
  const ersBarW = bottomColW - 20;
  box(ersBarX, ersBarY, ersBarW, 4, '#fff4');
  box(ersBarX, ersBarY, ersBarW * m.ers / 100, 4, m.ers > 20 ? '#0af' : '#f44');
  g.fillStyle = pitColor;
  g.fillText(pitStatus, statusX + bottomColW * 2 + 10, rowTwoValueY, bottomColW - 20);
  g.font = '13px system-ui';

  g.fillStyle = '#fff';

  // Before lights: show starting grid order; after: race order
  const onGrid = R.mode === 'race' && !R.go;
  const rows = onGrid
    ? R.cars.slice().sort((a, b) => (a.gridPos || 99) - (b.gridPos || 99)).slice(0, 8)
    : o.slice(0, 8);
  if (!onGrid && m.rk >= 8) rows.push(m);
  else if (onGrid && m.gridPos > 8) rows.push(m);
  box(w - 188, 8, 180, rows.length * 18 + 20);
  g.font = 'bold 11px system-ui';
  g.fillStyle = '#aaa';
  g.fillText(onGrid ? tr('startingGrid') : tr('order'), w - 174, 18);
  g.font = '12px system-ui';
  rows.forEach((c, i) => {
    const y = 34 + i * 18, ld = o[0];
    g.fillStyle = c.col;
    g.fillRect(w - 182, y - 9, 4, 12);
    g.fillStyle = c.me ? '#ff0' : '#fff';
    const place = onGrid ? (c.gridPos || i + 1) : (c.rk + 1);
    g.fillText(place + ' ' + c.code, w - 174, y + 1);
    // Tyre compound letter (S/M/H/I/W)
    const ti = c.t | 0, Ty = TYR[ti] || TYR[1];
    const letter = ['S', 'M', 'H', 'I', 'W'][ti] || '?';
    g.fillStyle = Ty.c;
    g.font = 'bold 11px system-ui';
    g.fillText(letter, w - 98, y + 1);
    g.font = '12px system-ui';
    g.textAlign = 'right';
    g.fillStyle = c.me ? '#ff0' : '#fff';
    g.fillText(
      onGrid
        ? (c.me ? 'YOU' : '')
        : R.mode !== 'race'
          ? (c.best ? fmt(c.best) : '–')
          : c.dnf ? 'DNF' : c.rk ? (
              (ld.D - c.D) >= L * 0.95
                ? '+' + Math.max(1, Math.floor((ld.D - c.D) / L + 0.02)) + 'L'
                : '+' + ((ld.D - c.D) / 330).toFixed(1)
            ) : (c.pit || c.inPit ? 'PIT' : ''),
      w - 14, y + 1
    );
    g.textAlign = 'left';
  });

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
  if (R.noteT > 0 && R.note) {
    const ny = (w > 600 ? 88 : 100) + (msg ? 32 : 0), tw = g.measureText(R.note).width + 20;
    box(w / 2 - tw / 2, ny, tw, 24, /^(\+5s|⚑)/.test(R.note) ? '#c00c' : '#000a');
    g.fillStyle = '#fff';
    g.fillText(R.note, w / 2, ny + 17);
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
