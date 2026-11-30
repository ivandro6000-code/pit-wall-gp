/* F1 car, pit crew and safety car drawing */
// ── Draw F1 car (+x = forward) ────────────────────────────────
function car(c) {
  g.save();
  g.translate(c.x, c.y);
  g.rotate(c.a);
  const s = 0.75;
  g.scale(s, s);
  const dz = c.dz || [0, 0, 0, 0];
  const col = c.col || '#888';
  // subtle body shadow
  g.fillStyle = 'rgba(0,0,0,0.28)';
  g.beginPath();
  g.ellipse(0, 2, 20, 9, 0, 0, 6.3);
  g.fill();

  // ── Tyres (sidewall + rim) ──
  const drawTyre = (tx, ty, punct) => {
    g.fillStyle = '#0d0d0f';
    g.fillRect(tx, ty - 2.6, 8.2, 5.2);
    g.fillStyle = '#2a2a30';
    g.fillRect(tx + 1.5, ty - 1.4, 5.2, 2.8);
    g.fillStyle = '#555';
    g.beginPath(); g.arc(tx + 4.1, ty, 1.3, 0, 6.3); g.fill();
    if (punct) {
      g.strokeStyle = '#fb3'; g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(tx + 8, ty);
      g.lineTo(tx + 14 + Math.random() * 6, ty + (Math.random() - 0.5) * 5);
      g.stroke();
    }
  };
  drawTyre(5.5, -10.2, c.punc);
  drawTyre(-14.5, -10.2, false);
  drawTyre(5.5, 10.2, c.punc);
  drawTyre(-14.5, 10.2, false);

  // ── Floor / plank ──
  g.fillStyle = '#111';
  g.fillRect(-17, -9.5, 30, 19);

  // ── Sidepods + bargeboard hint ──
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(7, -7.2);
  g.lineTo(-11, -6.4);
  g.lineTo(-15, -3.2);
  g.lineTo(-15.5, 0);
  g.lineTo(-15, 3.2);
  g.lineTo(-11, 6.4);
  g.lineTo(7, 7.2);
  g.lineTo(9.5, 4.2);
  g.lineTo(9.5, -4.2);
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.18)';
  g.lineWidth = 0.9;
  g.beginPath();
  g.moveTo(6, -6.8); g.lineTo(-10, -5.9);
  g.moveTo(6, 6.8); g.lineTo(-10, 5.9);
  g.stroke();
  if (dz[2] > 35) { g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(-12, -7.2, 11, 5.5); }
  if (dz[3] > 35) { g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(-12, 1.7, 11, 5.5); }

  // ── Engine cover / airbox ──
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(-4, -4.2);
  g.lineTo(-14, -3.6);
  g.lineTo(-15, 0);
  g.lineTo(-14, 3.6);
  g.lineTo(-4, 4.2);
  g.lineTo(-2, 2.5);
  g.lineTo(-2, -2.5);
  g.closePath();
  g.fill();
  g.fillStyle = '#1a1a1e';
  g.fillRect(-11, -2.8, 7, 5.6);
  g.fillStyle = '#333';
  g.fillRect(-9.5, -1.6, 4, 3.2);

  // ── Nose ──
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(19.5, 0);
  g.lineTo(9, -3.4);
  g.lineTo(8, -2);
  g.lineTo(8, 2);
  g.lineTo(9, 3.4);
  g.closePath();
  g.fill();
  g.fillStyle = '#222';
  g.fillRect(17.5, -1.4, 2.5, 2.8);

  // ── Mirrors ──
  g.fillStyle = '#222';
  g.fillRect(4, -9.5, 3.5, 1.6);
  g.fillRect(4, 7.9, 3.5, 1.6);
  g.fillStyle = '#89c';
  g.globalAlpha = 0.5;
  g.fillRect(5, -9.2, 2, 1);
  g.fillRect(5, 8.2, 2, 1);
  g.globalAlpha = 1;

  // ── Halo ──
  g.fillStyle = '#1c1c20';
  g.beginPath();
  g.moveTo(-5.5, -3.2);
  g.lineTo(4.5, -3.2);
  g.lineTo(5.2, -2);
  g.lineTo(5.2, 2);
  g.lineTo(4.5, 3.2);
  g.lineTo(-5.5, 3.2);
  g.lineTo(-6.2, 2);
  g.lineTo(-6.2, -2);
  g.closePath();
  g.fill();
  g.fillStyle = '#6af';
  g.globalAlpha = 0.45;
  g.fillRect(-4, -2.2, 8, 4.4);
  g.globalAlpha = 1;
  g.fillStyle = '#2a2a30';
  g.fillRect(-1.2, -3.2, 2.4, 6.4);

  // ── Front wing ──
  if (dz[0] < 70) {
    const fwCol = dz[0] > 40 ? '#3a3a40' : col;
    g.fillStyle = fwCol;
    g.fillRect(18.2, -10.5, 4.2, 21);
    g.fillStyle = '#1a1a1e';
    g.fillRect(17.8, -11.2, 5.2, 1.8);
    g.fillRect(17.8, 9.4, 5.2, 1.8);
    g.fillStyle = fwCol;
    g.fillRect(20.5, -9, 2.2, 18);
    g.fillStyle = '#222';
    g.fillRect(22.2, -10.8, 1.4, 21.6);
    if (dz[0] > 50) {
      g.strokeStyle = '#fb3'; g.lineWidth = 1.1;
      g.beginPath(); g.moveTo(20, -9); g.lineTo(25, -13); g.stroke();
      g.beginPath(); g.moveTo(20, 9); g.lineTo(24, 12); g.stroke();
    }
  } else {
    g.fillStyle = '#333';
    g.fillRect(17.5, -3, 3.5, 6);
  }

  // ── Rear wing (DRS flap lifts when active) ──
  if (dz[1] < 75) {
    const rwCol = dz[1] > 40 ? '#3a3a40' : col;
    g.fillStyle = '#1a1a1e';
    g.fillRect(-18.5, -9.2, 2.6, 18.4);
    g.fillStyle = rwCol;
    g.fillRect(-21.5, -6.8, 5.5, 2.4);
    g.fillRect(-21.5, 4.4, 5.5, 2.4);
    const flapY = c.drs ? -9.2 : -6.2;
    g.fillStyle = c.drs ? 'rgb(26, 212, 26)' : rwCol;
    g.fillRect(-21.2, flapY, 5, 2.1);
    g.fillStyle = '#222';
    g.fillRect(-19.2, -5.5, 2.2, 11);
    if (dz[1] > 55) {
      g.strokeStyle = '#fb3'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(-20, -7); g.lineTo(-24, -11); g.stroke();
    }
  } else {
    g.fillStyle = '#333';
    g.fillRect(-18, -3, 3.5, 6);
  }

  // ── Number / roundel ──
  g.fillStyle = '#fff';
  g.beginPath(); g.arc(-1, 0, 2.6, 0, 6.3); g.fill();
  g.fillStyle = '#111';
  g.font = 'bold 3.2px system-ui';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText((c.code || '??').slice(0, 2), -1, 0.2);

  // ── Player highlight + DRS ring ──
  if (c.me) {
    g.strokeStyle = '#ff0';
    g.lineWidth = 2.1;
    g.beginPath(); g.arc(0, 0, 25, 0, 6.3); g.stroke();
    if (c.drs) {
      g.strokeStyle = '#0f0';
      g.lineWidth = 1.7;
      g.beginPath(); g.arc(0, 0, 29, 0, 6.3); g.stroke();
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
        { x: 14, y: -18, role: 'gun' },
        { x: 14, y: 18, role: 'gun' },
        { x: -12, y: -18, role: 'gun' },
        { x: -12, y: 18, role: 'gun' },
        { x: 22, y: 0, role: 'wing' },
        { x: -22, y: 0, role: 'rear' },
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
  const s = 0.70;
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
