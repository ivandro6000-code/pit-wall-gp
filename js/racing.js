/* Flowing water, pit limits per track, manual pit driving, pit queueing, tyre keys, smarter AI */
let pitManual = (() => { try { return localStorage.getItem('pitwall-pitdrive') === '1'; } catch (e) { return false; } })();
(() => {
  const box = document.getElementById('pitDrive'); if (!box) return;
  box.checked = pitManual;
  box.onchange = () => { pitManual = box.checked; try { localStorage.setItem('pitwall-pitdrive', pitManual ? '1' : '0'); } catch (e) {} };
})();

// game choice: tight city lanes are 60, fast open circuits 100, the rest 80 km/h
const pitKmh = ci => STREET_IDS_SLOW(ci) ? 60 : TRACK_TOP_KMH[ci] >= 340 ? 100 : 80;
const STREET_IDS_SLOW = ci => PLACES[ci] === 'city';
const baseDrive = drive;
drive = function (dt) { PIT_SPEED = pitKmh(WORLD_CI) / 0.78; baseDrive(dt); };

// distance to a moving car just ahead in the same pit lane: you queue behind it, you cannot drive through it
function pitQueue(self, speed) {
  for (const o of [R.me, ...(R.cars || []), ...(R.o || [])]) {
    if (!o || o === self || o.dnf || o.hidden || o.garage || !(o.inPit || o.pit) || o.hold > 0 || o.pitStopped && !o.v) continue;
    const dx = o.x - self.x, dy = o.y - self.y, along = dx * Math.cos(self.a) + dy * Math.sin(self.a), side = Math.abs(dy * Math.cos(self.a) - dx * Math.sin(self.a));
    if (along > 0 && along < 48 && side < 9) speed = Math.min(speed, along < 32 ? (o.v || 0) * .8 : o.v || 0);
  }
  return speed;
}

// signed shortest distance along the lap
function lapGap(d) { return ((d % L) + L * 1.5) % L - L / 2; }
// in races, AI look at the car physically in front, lapped or not
const rankAhead = ahead;
ahead = function (c) {
  if (c.me || R.mode !== 'race') return rankAhead(c);
  const a = nearestOnTrack(c, 1, false), sc = R.scPhase === 'track' && !R.scGone && R.scD > c.D;
  return sc && (!a || R.scD < a.D) ? { D: R.scD, v: R.scV } : a;
};
behindRacing = function (c) { return nearestOnTrack(c, -1, true); };

// pass a stopped player under any flag but red, and keep more than a car length behind others
function aiSpace(c, t, dt, free) {
  const me = R.me, k = GAME_SPEED_FACTOR;
  c.boxed = false;
  if (R.go && R.t > 8 && R.flag !== 4 && me && !me.dnf && !me.inPit && !me.garage && me.v < 45 * k && Math.abs(me.off || 0) < W / 2 + 10) {
    const along = lapGap(me.D - c.D);
    if (along > -40 && along < 700) {
      const lim = W / 2 - 8, mine = me.off || 0;
      // chosen once and kept: the wider side, or alternate cars when both sides are wide
      if (!c.goSide) c.goSide = Math.abs(mine) + 28 <= lim && c.rk % 2 ? (mine > 0 ? 1 : -1) : (mine > 0 ? -1 : 1);
      c.tOff = Math.max(-lim, Math.min(lim, mine + c.goSide * 28));
      const clear = Math.abs(c.off - mine) > 19 || along < 0;
      c.boxed = !clear && along < 70;
      let v = Math.min(free, Math.sqrt((150 * k) ** 2 + 500 * k * k * Math.max(0, along - 60)));
      if (!clear) v = Math.min(v, Math.max(30 * k, (along - 40) * 1.2 * k));
      for (const o of R.cars) { // follow the car in front in the same file
        if (o === c || o === me || o.dnf || o.hidden || o.pit || o.inPit || Math.abs((o.off || 0) - c.off) > 13) continue;
        const gap = lapGap(o.D - c.D);
        if (gap > 0 && gap < CAR_LEN * 2.5) v = Math.min(v, Math.max(20 * k, o.v + (gap - CAR_LEN * 1.15) * 2.2));
      }
      return v;
    }
  }
  c.goSide = 0;
  const a = ahead(c);
  if (a && Math.abs((a.off || 0) - c.off) < 14) {
    const gap = a.D - c.D, safe = CAR_LEN * 1.15, closing = Math.max(0, c.v - a.v);
    if (gap < safe + 20 + closing * .5) t = Math.min(t, Math.max(0, a.v + (gap - safe) * 2.2));
  }
  return t;
}

// a car can only move sideways as fast as its forward speed allows
function steer(c, dt) {
  const prev = c.po ?? c.off;
  let d = c.off - prev;
  if (Math.abs(d) < 25 && dt > 0) { // bigger jumps are resets, not steering
    const max = Math.max(c.v * (c.pit ? 1.1 : .55), c.boxed ? 18 : 0) * dt;
    d = Math.max(-max, Math.min(max, d));
    c.off = prev + d;
    c.side_v = d / dt;
  } else c.side_v = 0;
  c.po = c.off;
}
// how much longer or shorter this line is than the centre of the road
function lineRatio(c) {
  if (c.pit) return 1;
  const a = at(c.D, 0), b = at(c.D + 16, 0), p = at(c.D, c.off), q = at(c.D + 16, c.off);
  const r = Math.hypot(q[0] - p[0], q[1] - p[1]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1);
  return Math.max(.88, Math.min(1.12, r || 1));
}

addEventListener('keydown', e => {
  if (!R || !R.me || !/^[1-5]$/.test(e.key) || e.repeat || e.target.matches?.('input, select, textarea')) return;
  if (!R.pitReq && !(R.me.inPit && !R.me.pitStopped)) return;
  R.me.nt = +e.key - 1;
  tlNote('Next tyres: ' + ['SOFT', 'MEDIUM', 'HARD', 'INTER', 'WET'][R.me.nt]);
});

// water: two wave layers drifting with the wind, a slow swell and moving glints
const GLINTS = makeTile(160, x => {
  x.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const a = 12 + (i * 67) % 136, b = 12 + (i * 41) % 136, l = 3 + i % 7;
    x.strokeStyle = i % 4 ? 'rgba(200,235,255,.22)' : 'rgba(255,255,255,.5)'; x.lineWidth = i % 4 ? 1.4 : .9;
    x.beginPath(); x.moveTo(a - l, b); x.quadraticCurveTo(a, b - 2.5, a + l, b); x.stroke();
  }
});
const flatWater = waterFill;
waterFill = function (paint) {
  flatWater(paint);
  const p = fillOf(GLINTS), t = performance.now() / 1000;
  for (const [drift, s, ph] of [[9, 1, 0], [-5, 1.6, 2]]) {
    p.setTransform(new DOMMatrix().translate(WIND.dx + t * drift + Math.sin(t * .8 + ph) * 5, WIND.dy + t * drift * .4 + Math.cos(t * .6 + ph) * 4).scale(s, s * (1 + .08 * Math.sin(t + ph))));
    g.save(); g.globalAlpha *= .55 + .25 * Math.sin(t * 1.3 + ph); g.fillStyle = p; paint(); g.restore();
  }
};

// called inside a clip or along a shore path: deep water stays dark, the edge turns shallow and foamy
function bankEdge(path, night) {
  const t = performance.now() / 1000;
  g.save(); g.lineJoin = g.lineCap = 'round';
  for (const [w, col] of [[52, 'rgba(70,160,160,.18)'], [30, 'rgba(95,180,165,.25)'], [14, 'rgba(180,190,140,.45)']]) {
    g.lineWidth = w; g.strokeStyle = night ? 'rgba(60,110,130,.14)' : col; g.stroke(path);
  }
  g.strokeStyle = night ? 'rgba(200,220,240,.25)' : 'rgba(255,255,255,.65)';
  for (const [w, dash, speed] of [[5 + Math.sin(t * 1.6) * 2, [9, 7, 3, 11], 4], [11 + Math.sin(t * 1.1) * 4, [3, 17], -3]]) {
    g.lineWidth = w; g.globalAlpha = w > 8 ? .35 : .8; g.setLineDash(dash); g.lineDashOffset = t * speed; g.stroke(path);
  }
  g.restore();
}
function shoreInside(area, rule, night) { g.save(); g.clip(area, rule); bankEdge(area, night); g.restore(); }

// three wide at most in corners, and ease off early for a pile-up ahead
const openRoad = aiSpace;
aiSpace = function (c, t, dt, free) {
  t = openRoad(c, t, dt, free);
  if (!R.go || R.t < 8 || R.flag === 4) return t;
  const k = GAME_SPEED_FACTOR, i = Math.floor(((c.D % L) + L) % L / step) % N;
  const corner = (c._cornerPhase && c._cornerPhase !== 'straight') || V[(i + 14) % N] < VT * .8;
  let beside = 0, slowest = Infinity, trouble = 0, near = Infinity;
  for (const o of R.cars) {
    if (o === c || o.hidden || o.towed || o.garage || o.pit || o.inPit || Math.abs(o.off || 0) > W / 2 + 8) continue;
    const gap = lapGap(o.D - c.D);
    // alongside and ahead of us (a dead heat goes to the better-placed car)
    if (!o.dnf && Math.abs(o.off - c.off) < 64 && gap < CAR_LEN * 1.2 && (gap > 1 || (gap > -1 && o.rk < c.rk))) { beside++; slowest = Math.min(slowest, o.v); }
    if (gap > 0 && gap < 500 && (o.dnf || o.spin > 0 || o.spinT > 0 || o.v < c.v * .55)) { trouble += o.dnf || o.spin > 0 || o.spinT > 0 ? 2 : 1; near = Math.min(near, gap); }
  }
  if (corner && beside >= 3) t = Math.min(t, Math.max(40 * k, slowest * .9)); // would be fourth: tuck in behind
  if (trouble >= 2) t = Math.min(t, Math.sqrt((90 * k) ** 2 + 450 * k * k * Math.max(0, near - 70)));
  return t;
};
