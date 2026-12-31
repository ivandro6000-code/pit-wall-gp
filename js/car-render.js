/* F1 car, pit crew and safety car drawing */
// ── Draw F1 car (+x = forward) ────────────────────────────────
// Drawn in metres, then scaled by UM and CAR_SCALE to make the car smaller relative to the track.
function car(c) {
  g.save();
  g.translate(c.x, c.y);
  g.rotate(c.a);
  g.scale(UM * CAR_SCALE, UM * CAR_SCALE);
  const dz = c.dz || [0, 0, 0, 0];
  const lv = LIVERY[c.team] || { body: c.col || '#888', alt: '#222', acc: '#fff', wing: c.col || '#888' };
  const rect = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
  const poly = (pts, f) => {
    g.fillStyle = f; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < pts.length; k++) g.lineTo(pts[k][0], pts[k][1]);
    g.closePath(); g.fill();
  };
  // symmetric shape: half = points on the +y side from front to back
  const sym = (half, f) => poly(half.concat(half.slice().reverse().map(p => [p[0], -p[1]])), f);

  // Soft multi-layer penumbra shadow (AO contact + directional soft shadow)
  const shLayers = [
    [0.28, 0.32, 3.25, 1.28, 0.06],
    [0.18, 0.22, 3.05, 1.16, 0.09],
    [0.10, 0.14, 2.88, 1.06, 0.12],
    [0.02, 0.06, 2.70, 0.96, 0.16],
    [-0.04, 0.02, 2.50, 0.86, 0.20]
  ];
  for (const [ox, oy, rx, ry, al] of shLayers) {
    g.fillStyle = 'rgba(0,0,0,' + al + ')';
    g.beginPath(); g.ellipse(ox, oy, rx, ry, 0, 0, 6.3); g.fill();
  }

  // ── Tyres: front axle x=+1.55 (0.305 wide), rear axle x=-1.95 (0.405 wide) ──
  const tyre = (cx, cy, len, wid, punct, rot) => {
    g.save(); g.translate(cx, cy); g.rotate(rot || 0); g.translate(-cx, -cy);
    rect(cx - len / 2, cy - wid / 2, len, wid, '#0d0d0f');
    rect(cx - len / 2 + 0.07, cy - wid / 2 + 0.04, len - 0.14, wid - 0.08, '#24242a');
    g.restore();
    if (punct) {
      g.strokeStyle = '#fb3'; g.lineWidth = 0.15;
      g.beginPath(); g.moveTo(cx + len / 2, cy);
      g.lineTo(cx + len / 2 + 0.6 + Math.random() * 0.8, cy + (Math.random() - 0.5) * 0.7); g.stroke();
    }
  };
  const sa = Math.max(-0.6, Math.min(0.6, c.steer || 0));   // front wheels visibly steer
  tyre(1.55, -0.83, 0.70, 0.305, c.punc, sa); tyre(1.55, 0.83, 0.70, 0.305, c.punc, sa);
  tyre(-1.95, -0.80, 0.72, 0.405, false); tyre(-1.95, 0.80, 0.72, 0.405, false);
  // Tyre blankets while the car is parked in the garage / on the grid: dark covers that glow as the tyres heat up
  if (c.blanket && (c.v || 0) < 8) {
    const bt = blanketTemp(c.t | 0), cur = c.tyreT == null ? bt : c.tyreT;
    const f = Math.max(0, Math.min(1, (cur - 25) / (bt - 25)));
    const hot = 'rgb(' + Math.round(70 + 185 * f) + ',' + Math.round(70 + 55 * f) + ',' + Math.round(75 - 45 * f) + ')';
    const cover = (cx, cy, len, wid) => {
      rect(cx - len / 2 - 0.1, cy - wid / 2 - 0.08, len + 0.2, wid + 0.16, '#0d0d10');
      rect(cx - len / 2 - 0.03, cy - wid / 2 - 0.01, len + 0.06, wid + 0.02, hot);
    };
    cover(1.55, -0.83, 0.70, 0.305); cover(1.55, 0.83, 0.70, 0.305);
    cover(-1.95, -0.80, 0.72, 0.405); cover(-1.95, 0.80, 0.72, 0.405);
  }
  // wheel arms
  rect(1.5, -0.7, 0.08, 0.5, '#1a1a1e'); rect(1.5, 0.2, 0.08, 0.5, '#1a1a1e');
  rect(-2.0, -0.7, 0.08, 0.5, '#1a1a1e'); rect(-2.0, 0.2, 0.08, 0.5, '#1a1a1e');

  // ── Floor / plank ──
  sym([[1.3, 0.62], [0.9, 0.78], [-1.7, 0.78], [-2.1, 0.5]], '#141519');

  // ── Sidepods + engine cover (main livery colour) ──
  sym([[1.35, 0.27], [0.7, 0.34], [0.35, 0.6], [-0.5, 0.64], [-1.4, 0.52], [-1.9, 0.3], [-2.45, 0.12]], lv.body);
  // second colour: nose-tip band, engine-cover stripe, sidepod flash
  rect(-2.4, -0.07, 2.2, 0.14, lv.alt);
  poly([[0.1, 0.62], [-0.9, 0.64], [-0.9, 0.5], [0.1, 0.5]], lv.alt);
  poly([[0.1, -0.62], [-0.9, -0.64], [-0.9, -0.5], [0.1, -0.5]], lv.alt);
  // accent line (sponsor colour) along the sidepod edge
  g.strokeStyle = lv.acc; g.lineWidth = 0.06;
  g.beginPath(); g.moveTo(0.3, -0.58); g.lineTo(-1.3, -0.5); g.moveTo(0.3, 0.58); g.lineTo(-1.3, 0.5); g.stroke();
  // sidepod inlets
  rect(0.4, -0.5, 0.14, 0.2, '#0b0b0d'); rect(0.4, 0.3, 0.14, 0.2, '#0b0b0d');
  if (dz[2] > 35) { g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(-1.4, -0.62, 1.5, 0.5); }
  if (dz[3] > 35) { g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(-1.4, 0.12, 1.5, 0.5); }

  // ── Nose cone ──
  poly([[2.45, 0], [2.3, 0.11], [1.3, 0.27], [1.3, -0.27], [2.3, -0.11]], lv.body);
  poly([[2.45, 0], [2.3, 0.11], [1.95, 0.16], [1.95, -0.16], [2.3, -0.11]], lv.alt);

  // ── Cockpit: helmet, halo, airbox ──
  rect(-0.95, -0.17, 0.75, 0.34, '#0e0f12');                 // airbox
  g.fillStyle = '#e8e8ec'; g.beginPath(); g.arc(0.35, 0, 0.17, 0, 6.3); g.fill();   // helmet
  rect(0.3, -0.1, 0.1, 0.2, lv.acc);
  g.strokeStyle = '#26262c'; g.lineWidth = 0.09;             // halo
  g.beginPath(); g.moveTo(0.1, -0.3); g.lineTo(0.95, -0.06); g.moveTo(0.1, 0.3); g.lineTo(0.95, 0.06);
  g.moveTo(0.1, -0.3); g.lineTo(0.1, 0.3); g.stroke();
  // mirrors
  rect(0.85, -0.78, 0.2, 0.12, '#1a1a1e'); rect(0.85, 0.66, 0.2, 0.12, '#1a1a1e');

  // ── Front wing: 2.0 m wide ──
  if (dz[0] < 70) {
    const fw = dz[0] > 40 ? '#3a3a40' : lv.wing;
    rect(2.15, -1.0, 0.6, 2.0, '#141519');
    rect(2.2, -0.96, 0.5, 1.92, fw);
    rect(2.52, -0.96, 0.2, 1.92, lv.alt === '#ffffff' ? lv.acc : lv.alt);
    rect(2.12, -1.03, 0.66, 0.08, '#101114'); rect(2.12, 0.95, 0.66, 0.08, '#101114');   // endplates
    rect(2.3, -0.08, 0.3, 0.16, '#202026');                                               // nose pylon
    if (dz[0] > 50) {
      g.strokeStyle = '#fb3'; g.lineWidth = 0.1;
      g.beginPath(); g.moveTo(2.6, -0.9); g.lineTo(3.2, -1.4); g.moveTo(2.6, 0.9); g.lineTo(3.1, 1.3); g.stroke();
    }
  } else {
    rect(2.2, -0.15, 0.4, 0.3, '#333');
  }

  // ── Rear wing: 0.95 m wide, DRS flap opens (green) ──
  if (dz[1] < 75) {
    const rw = dz[1] > 40 ? '#3a3a40' : lv.wing;
    rect(-2.4, -0.1, 0.7, 0.2, '#16171b');                                                // crash structure / beam
    rect(-2.78, -0.5, 0.42, 1.0, '#141519');
    rect(-2.74, -0.46, 0.34, 0.92, rw);
    const fy = c.drs ? -0.58 : -0.46;                                                     // DRS flap
    rect(-2.78, fy, 0.18, c.drs ? 1.16 : 0.92, c.drs ? 'rgb(26, 212, 26)' : lv.acc);
    rect(-2.82, -0.54, 0.5, 0.06, '#101114'); rect(-2.82, 0.48, 0.5, 0.06, '#101114');    // endplates
    if (dz[1] > 55) {
      g.strokeStyle = '#fb3'; g.lineWidth = 0.1;
      g.beginPath(); g.moveTo(-2.7, -0.5); g.lineTo(-3.3, -1.1); g.stroke();
    }
  } else {
    rect(-2.4, -0.2, 0.5, 0.4, '#333');
  }

  // ── Gloss / specular (roughness-aware, tinted by HDRI sun) ──
  {
    g.save();
    g.globalCompositeOperation = 'lighter';
    const env = (typeof HDRI !== 'undefined' && HDRI.sample) ? HDRI.sample() : null;
    const [sr, sg, sb] = env ? env.sun : [255, 255, 255];
    // Smooth paint ≈ low roughness → stronger, tighter highlight
    const wet = (typeof R !== 'undefined' && R && R.wxIdx > 0) ? R.wxIdx : 0;
    const rough = IS_NIGHT ? 0.7 : (wet ? 0.25 : 0.4); // 0 smooth … 1 rough
    const peak = (0.22 * (1 - rough * 0.7)) * (IS_NIGHT ? 0.35 : 1);
    const gloss = g.createLinearGradient(-2.2, -0.55, 1.8, 0.35);
    gloss.addColorStop(0, 'rgba(' + sr + ',' + sg + ',' + sb + ',0)');
    gloss.addColorStop(0.35, 'rgba(' + sr + ',' + sg + ',' + sb + ',' + peak + ')');
    gloss.addColorStop(0.55, 'rgba(' + sr + ',' + sg + ',' + sb + ',' + (peak * 0.4) + ')');
    gloss.addColorStop(1, 'rgba(' + sr + ',' + sg + ',' + sb + ',0)');
    g.fillStyle = gloss;
    g.beginPath();
    g.moveTo(1.3, -0.22); g.lineTo(0.6, -0.32); g.lineTo(-0.4, -0.55); g.lineTo(-1.6, -0.42);
    g.lineTo(-1.6, -0.18); g.lineTo(-0.4, -0.28); g.lineTo(0.6, -0.12); g.lineTo(1.3, -0.05);
    g.closePath(); g.fill();
    // Ambient sky reflection (broad, soft – high roughness lobe)
    if (!IS_NIGHT && env) {
      const [ar, ag, ab] = env.rgb;
      g.fillStyle = 'rgba(' + ar + ',' + ag + ',' + ab + ',' + (0.04 + env.strength * 0.25) + ')';
      g.beginPath();
      g.ellipse(-0.4, -0.35, 1.4, 0.22, -0.2, 0, 6.3); g.fill();
    }
    // Nose tip specular (tight when smooth)
    g.fillStyle = 'rgba(' + sr + ',' + sg + ',' + sb + ',' + (0.18 * (1 - rough * 0.5)) + ')';
    g.beginPath(); g.ellipse(2.15, -0.04, 0.35 * (1 - rough * 0.2), 0.07, -0.15, 0, 6.3); g.fill();
    if (dz[0] < 70) {
      g.fillStyle = 'rgba(' + sr + ',' + sg + ',' + sb + ',0.12)';
      g.fillRect(2.22, -0.92, 0.42, 0.05);
    }
    if (dz[1] < 75) {
      g.fillStyle = 'rgba(' + sr + ',' + sg + ',' + sb + ',0.10)';
      g.fillRect(-2.72, -0.48, 0.28, 0.04);
    }
    g.restore();
  }

  // ── Race number on the engine cover ──
  const num = c.num != null ? c.num : (NUMS[c.code] != null ? NUMS[c.code] : '');
  g.save();
  g.fillStyle = (lv.body === '#f4f6fb' || lv.body === '#f3f4f6' || lv.body === '#c9cdd1' || lv.body === '#52e252') ? '#111' : '#fff';
  g.font = (String(num).length > 1 ? 'bold 0.36px' : 'bold 0.42px') + ' system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(num), -1.25, 0.28);
  g.restore();

  // ── Player highlight + DRS ring ──
  if (c.me) {
    g.strokeStyle = '#ff0'; g.lineWidth = 0.28;
    g.beginPath(); g.arc(0, 0, 3.6, 0, 6.3); g.stroke();
    if (c.drs) {
      g.strokeStyle = '#0f0'; g.lineWidth = 0.22;
      g.beginPath(); g.arc(0, 0, 4.1, 0, 6.3); g.stroke();
    }
  }
  g.restore();
}

// Pit crew: idle by the garage, swarm the car during a stop (standDown = penalty, no work)
function drawPitCrew(side, col, busy, standDown) {
  const bob = busy ? Math.sin(Date.now() / 90) * 1.5 : 0;
  const crew = busy
    ? [
        // around the car: FL, FR, RL, RR, front wing, rear, traffic light / jack
        { x: 12, y: -18, role: 'gun' },
        { x: 12, y: 18, role: 'gun' },
        { x: -15, y: -18, role: 'gun' },
        { x: -15, y: 18, role: 'gun' },
        { x: 26, y: 0, role: 'wing' },
        { x: -26, y: 0, role: 'rear' },
        { x: 2, y: -24, role: 'jack' },
        { x: 2, y: 24, role: 'jack' },
        { x: 0, y: side * 36, role: 'lollipop' }
      ]
    : [
        // waiting line by the garage
        { x: -20, y: side * 40, role: 'wait' },
        { x: -8, y: side * 40, role: 'wait' },
        { x: 4, y: side * 40, role: 'wait' },
        { x: 16, y: side * 40, role: 'wait' },
        { x: -14, y: side * 48, role: 'wait' },
        { x: 0, y: side * 48, role: 'wait' },
        { x: 14, y: side * 48, role: 'wait' }
      ];
  for (let i = 0; i < crew.length; i++) {
    const p = crew[i];
    const by = (busy && p.role !== 'lollipop' ? bob * ((i % 2) ? 1 : -1) : 0);
    // Body
    g.fillStyle = standDown ? '#666' : col;
    g.beginPath();
    g.arc(p.x, p.y - 5 + by, 3.4, 0, 6.3);
    g.fill();
    g.fillRect(p.x - 2.6, p.y - 2 + by, 5.2, 9);
    // Legs
    g.fillStyle = '#222';
    g.fillRect(p.x - 2.4, p.y + 6 + by, 2, 5);
    g.fillRect(p.x + 0.4, p.y + 6 + by, 2, 5);
    // Helmet visor
    g.fillStyle = '#111';
    g.fillRect(p.x - 2, p.y - 6 + by, 4, 1.6);
    // Tools
    if (busy && !standDown) {
      if (p.role === 'gun') {
        g.fillStyle = '#ccc';
        g.fillRect(p.x - 1, p.y - 1 + by, 8, 2.2);
        g.fillStyle = '#f80';
        g.beginPath(); g.arc(p.x + 8, p.y + by, 2.2, 0, 6.3); g.fill();
      } else if (p.role === 'wing' || p.role === 'rear') {
        g.fillStyle = '#ddd';
        g.fillRect(p.x - 3, p.y + 2 + by, 6, 2);
      } else if (p.role === 'lollipop') {
        g.strokeStyle = '#aaa';
        g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(p.x, p.y + 8); g.lineTo(p.x, p.y - 10); g.stroke();
        g.fillStyle = Math.floor(Date.now() / 200) % 2 ? '#0c0' : '#c00';
        g.beginPath(); g.arc(p.x, p.y - 12, 4, 0, 6.3); g.fill();
      }
    }
  }
  // “STAND DOWN” when serving a penalty
  if (standDown) {
    g.fillStyle = '#f66';
    g.font = 'bold 8px system-ui';
    g.textAlign = 'center';
    g.fillText('CREW STANDS DOWN', 0, side * 22);
  } else if (busy) {
    g.fillStyle = '#8f8';
    g.font = 'bold 8px system-ui';
    g.textAlign = 'center';
    g.fillText('PIT STOP', 0, side * 22);
  }
}

// ── Safety Car: road GT silhouette + light bar (not an F1 car) ─
function drawSC(x, y, a) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  const s = 0.80;
  g.scale(s, s);
  // Tyres
  g.fillStyle = '#111';
  g.fillRect(8, -11, 7, 4); g.fillRect(-14, -11, 7, 4);
  g.fillRect(8, 7, 7, 4); g.fillRect(-14, 7, 7, 4);
  // Body – silver GT
  g.fillStyle = '#c5c9ce';
  g.beginPath();
  g.moveTo(16, 0);
  g.lineTo(12, -6); g.lineTo(-8, -7); g.lineTo(-15, -5); g.lineTo(-16, 0);
  g.lineTo(-15, 5); g.lineTo(-8, 7); g.lineTo(12, 6); g.closePath();
  g.fill();
  // Dark windows / roof
  g.fillStyle = '#2a2e35';
  g.beginPath();
  g.moveTo(6, -4.5); g.lineTo(-6, -5); g.lineTo(-8, -3); g.lineTo(-8, 3); g.lineTo(-6, 5); g.lineTo(6, 4.5); g.closePath();
  g.fill();
  // Orange FIA stripe
  g.fillStyle = '#e65c00';
  g.fillRect(-10, -7.2, 14, 1.6);
  g.fillRect(-10, 5.6, 14, 1.6);
  // Roof light bar (flashes)
  const flash = Math.floor(Date.now() / 140) % 2;
  g.fillStyle = '#111';
  g.fillRect(-4, -2.2, 8, 4.4);
  g.fillStyle = flash ? '#ff9a00' : '#ffe566';
  g.fillRect(-3.2, -1.6, 2.8, 3.2);
  g.fillStyle = flash ? '#ffe566' : '#ff9a00';
  g.fillRect(0.4, -1.6, 2.8, 3.2);
  // Headlights
  g.fillStyle = '#fff8c8';
  g.fillRect(14, -4.5, 2.2, 2.2);
  g.fillRect(14, 2.3, 2.2, 2.2);
  // SC label
  g.fillStyle = '#111';
  g.font = 'bold 5px system-ui';
  g.textAlign = 'center';
  g.fillText('SC', 2, 1.5);
  g.restore();
}
