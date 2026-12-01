/* Mexico City: the track runs through a baseball stadium (the Foro Sol infield section) */
let STADIUM = null;
const STADIUM_CI = 19;   // Mexico – Mexico City

function buildStadium(ci) {
  STADIUM = null;
  if ((ci | 0) !== STADIUM_CI || !N || !X) return;
  // The stadium section is the last stretch of the lap (T12–T16): fit an ellipse round those samples
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (let i = Math.round(N * 0.8456); i <= Math.round(N * 0.951); i++) {
    const k = i % N;
    x0 = Math.min(x0, X[k]); x1 = Math.max(x1, X[k]);
    y0 = Math.min(y0, Y[k]); y1 = Math.max(y1, Y[k]);
  }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const rx = (x1 - x0) / 2 + 350, ry = (y1 - y0) / 2 + 350;
  const dr = Math.min(rx, ry) * 0.30;                       // diamond "radius" (home plate → 2nd base)
  STADIUM = { cx, cy, rx, ry, dx: cx - 80, dy: cy + ry * 0.5, dr, ring: 130 };

  // keep the trackside grandstands / trees / lamps out of the stadium footprint
  const S = STADIUM, inside = (x, y, pad) => ((x - S.cx) / (S.rx + pad)) ** 2 + ((y - S.cy) / (S.ry + pad)) ** 2 < 1;
  const keep = o => !inside(o.x, o.y, S.ring + 40);
  TREES = TREES.filter(keep); PICNICS = PICNICS.filter(keep); BUSHES = BUSHES.filter(keep);
  BUILDINGS = BUILDINGS.filter(keep); LAMPS = LAMPS.filter(keep); BOARDS = BOARDS.filter(keep);
  FLOWERS = FLOWERS.filter(keep); PALMS = PALMS.filter(keep);
  CROWD = CROWD.filter(Z => {
    const ok = !inside((Z.x0 + Z.x1) / 2, (Z.y0 + Z.y1) / 2, S.ring + 60);
    if (!ok && Z.cache) { Z.cache.width = Z.cache.height = 0; Z.cache = null; }
    return ok;
  });
}

// Ground layer – drawn BEFORE the track, so the road and its apron paint over it where the cars drive through
function drawStadiumGround(w, h, z) {
  const S = STADIUM; if (!S) return;
  const hx = w / z / 2, hy = h / z / 2, big = Math.max(S.rx, S.ry) + S.ring + 20;
  if (R.cx + hx < S.cx - big || R.cx - hx > S.cx + big || R.cy + hy < S.cy - big || R.cy - hy > S.cy + big) return;
  const night = IS_NIGHT;
  g.save();
  g.lineJoin = 'round';

  // outfield grass with mowing stripes
  g.beginPath(); g.ellipse(S.cx, S.cy, S.rx, S.ry, 0, 0, Math.PI * 2);
  g.fillStyle = night ? '#1f5a2a' : '#3f9a45'; g.fill();
  g.save(); g.clip();
  g.fillStyle = night ? '#1a4d24' : '#378a3d';
  for (let k = -14; k < 14; k += 2) g.fillRect(S.cx + k * 130, S.cy - S.ry, 130, S.ry * 2);
  g.restore();

  // warning track (dirt ring inside the wall)
  g.beginPath(); g.ellipse(S.cx, S.cy, S.rx - 38, S.ry - 38, 0, 0, Math.PI * 2);
  g.lineWidth = 76; g.strokeStyle = night ? '#6a4a30' : '#b98a5e'; g.stroke();

  // infield: dirt diamond, grass square inside, base lines, bases, mound
  const { dx, dy, dr } = S;
  const D = [[dx, dy + dr], [dx + dr, dy], [dx, dy - dr], [dx - dr, dy]];      // home, 1B, 2B, 3B
  g.beginPath(); g.arc(dx, dy, dr * 1.12, 0, Math.PI * 2);
  g.fillStyle = night ? '#6a4a30' : '#c4946a'; g.fill();                          // infield dirt
  g.beginPath(); g.moveTo(D[0][0], D[0][1]); for (let k = 1; k < 4; k++) g.lineTo(D[k][0], D[k][1]); g.closePath();
  g.fillStyle = night ? '#1f5a2a' : '#46a84c'; g.fill();                          // infield grass
  g.strokeStyle = '#fff'; g.lineWidth = 6; g.stroke();                             // base paths
  g.beginPath(); g.moveTo(dx, dy + dr); g.lineTo(dx + dr * 3.1, dy - dr * 2.1);    // foul lines
  g.moveTo(dx, dy + dr); g.lineTo(dx - dr * 3.1, dy - dr * 2.1);
  g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,.75)'; g.stroke();
  g.fillStyle = '#fff';
  for (let k = 1; k < 4; k++) g.fillRect(D[k][0] - 16, D[k][1] - 16, 32, 32);      // bases
  g.beginPath(); g.moveTo(D[0][0] - 17, D[0][1] - 12); g.lineTo(D[0][0] + 17, D[0][1] - 12);
  g.lineTo(D[0][0] + 17, D[0][1] + 4); g.lineTo(D[0][0], D[0][1] + 20); g.lineTo(D[0][0] - 17, D[0][1] + 4);
  g.closePath(); g.fill();                                                         // home plate
  g.beginPath(); g.arc(dx, dy + dr * 0.12, 44, 0, Math.PI * 2);
  g.fillStyle = night ? '#6a4a30' : '#c4946a'; g.fill();                           // pitcher's mound
  g.fillStyle = '#fff'; g.fillRect(dx - 13, dy + dr * 0.12 - 3, 26, 6);

  // outfield wall + the stands ring around it
  const rr = S.ring;
  g.beginPath(); g.ellipse(S.cx, S.cy, S.rx + 8, S.ry + 8, 0, 0, Math.PI * 2);
  g.lineWidth = 18; g.strokeStyle = night ? '#16161c' : '#23252e'; g.stroke();
  g.beginPath(); g.ellipse(S.cx, S.cy, S.rx + rr / 2 + 14, S.ry + rr / 2 + 14, 0, 0, Math.PI * 2);
  g.lineWidth = rr; g.strokeStyle = night ? '#2c3f68' : '#3b62a8'; g.stroke();     // lower tier (blue seats)
  g.lineWidth = rr * 0.42; g.strokeStyle = night ? '#6a3a3a' : '#c0504a'; g.stroke(); // upper tier (red seats)
  g.beginPath(); g.ellipse(S.cx, S.cy, S.rx + rr / 2 + 14, S.ry + rr / 2 + 14, 0, 0, Math.PI * 2);
  g.lineWidth = rr; g.setLineDash([7, 9]); g.strokeStyle = 'rgba(255,255,255,.22)'; g.stroke(); g.setLineDash([]); // seat rows
  g.beginPath(); g.ellipse(S.cx, S.cy, S.rx + rr + 20, S.ry + rr + 20, 0, 0, Math.PI * 2);
  g.lineWidth = 14; g.strokeStyle = night ? '#4a4a54' : '#9b9ba6'; g.stroke();      // outer concrete rim
  g.restore();
}

// Top layer – floodlight towers on the rim (drawn after the cars and the crowd)
function drawStadiumTop(w, h, z) {
  const S = STADIUM; if (!S) return;
  const hx = w / z / 2, hy = h / z / 2, big = Math.max(S.rx, S.ry) + S.ring + 60;
  if (R.cx + hx < S.cx - big || R.cx - hx > S.cx + big || R.cy + hy < S.cy - big || R.cy - hy > S.cy + big) return;
  g.save();
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4 + Math.PI / 8;
    const px = S.cx + Math.cos(a) * (S.rx + S.ring + 30), py = S.cy + Math.sin(a) * (S.ry + S.ring + 30);
    if (px < R.cx - hx - 60 || px > R.cx + hx + 60 || py < R.cy - hy - 60 || py > R.cy + hy + 60) continue;
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(px + 8, py + 10, 26, 18, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#5a5c66'; g.beginPath(); g.arc(px, py, 14, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#d8d8e0'; g.fillRect(px - 24, py - 10, 48, 20);
    g.fillStyle = IS_NIGHT ? '#fff8c8' : '#f4f0cc';
    for (let q = 0; q < 4; q++) for (let r = 0; r < 2; r++) g.fillRect(px - 21 + q * 11, py - 8 + r * 9, 8, 7);
  }
  g.restore();
}
