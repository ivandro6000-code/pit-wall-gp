/* AI racecraft: attacking, defending, slipstream and DRS */
// Nearest car behind that is actually racing
function behindRacing(c) {
  for (let k = c.rk + 1; k < R.o.length; k++) {
    const o = R.o[k];
    if (!o.pit && !(o.hold > 0) && !o.inPit && !o.dnf && !o.garage && !o.fin) return o;
  }
  return null;
}

// Returns the target speed for car c and sets c.tOff (lateral target).
//   t   – speed the car could do on its own (corner profile × tyres × skill …)
//   i   – track sample under the car
function aiRacecraft(c, t, i, dt) {
  const lim = W / 2 - 14;                       // keep the car body on the tarmac
  const clampOff = o => Math.max(-lim, Math.min(lim, o));
  let tOff = c.lane;
  c.drs = false;
  if (c.atkT > 0) c.atkT -= dt;
  if (c.defT > 0) c.defT -= dt;

  // ── Defence: cover the line of the car that is closing from behind ──────────
  const b = behindRacing(c);
  let defending = false;
  if (b && Math.abs(b.off || 0) < W / 2 + 14) {
    const gb = c.D - b.D;
    // only worth defending against a car that is close and not slower
    if (gb > 6 && gb < 75 && b.v > c.v - 25) {
      const lat = (b.off || 0) - (c.off || 0);
      // react after a delay – sharper drivers (high def) answer sooner
      if (c.defT <= 0 && Math.abs(lat) > 4) { c.defSide = lat > 0 ? 1 : -1; c.defT = 0.35 + (1 - c.def) * 1.1; }
      if (c.defSide) {
        // move across towards the attacker's line; strength grows with defence skill
        const cover = clampOff(b.off + c.defSide * 6);
        tOff = (c.lane + (cover - c.lane) * (0.45 + 0.55 * c.def));
        defending = true;
      }
    } else if (gb >= 75) c.defSide = 0;
  } else c.defSide = 0;
  // defenders brake a touch later while protecting the position
  if (defending) t *= 1 + 0.01 * c.def;

  // ── Attack: set up a pass on the car ahead ─────────────────────────────────
  const a = ahead(c);
  if (a && a.D != null && a.off != null && Math.abs(a.off) < W / 2 + 14) {
    const gp = a.D - c.D;
    if (gp > 0 && gp < 130) {
      const lat = Math.abs((a.off || 0) - (c.off || 0));
      const faster = t > a.v * 0.995;
      // slipstream behind a car ahead
      if (gp < 120 && lat < 34) t *= 1 + 0.03 * (1 - gp / 120);
      // DRS: within ~1 s on a DRS straight (not in the first laps, not while defending)
      if (gp < 70 && inDRSZone(i) && R.t > 25 && !(R.sc || R.scPhase || R.flag)) {
        c.drs = true;
        t *= 1.05;
      }
      // choose a side: the one with more room, switch if it gets covered
      if (gp < 100 && (faster || gp < 55)) {
        const room = a.off >= 0 ? -1 : 1;
        if (!c.atkSide || (c.atkT <= 0 && Math.abs(c.off - (a.off + c.atkSide * 28)) < 6 && lat < 16)) {
          // blocked: swap sides with a reaction time set by attacking skill
          c.atkSide = c.atkSide ? -c.atkSide : room;
          c.atkT = 0.3 + (1 - c.atk) * 1.2;
        } else if (c.atkT <= 0 && c.atkSide !== room && lat > 20) {
          c.atkSide = room; c.atkT = 1.0;
        }
        tOff = clampOff(a.off + c.atkSide * 28);
      } else if (gp >= 100) c.atkSide = 0;

      // speed: follow when blocked, go through once there is a car's width of clearance
      if (gp < 45 && lat < 18) {
        t = Math.min(t, a.v * (0.94 + 0.04 * c.atk) + 6);                  // stuck behind
      } else if (gp < 45 && lat >= 18) {
        // alongside – commitment wins the run to the corner
        t *= 1 + 0.012 * Math.max(0, c.atk - (a.def || 0.7) + 0.3);
      }
      if (gp < 14) t = Math.min(t, a.v * 0.96);                              // never ram the car ahead
    } else if (gp >= 130) c.atkSide = 0;
  } else c.atkSide = 0;

  c.tOff = tOff;
  return t;
}

// ── Pace matching: the AI field runs at the same speed as the player ────────────
// R.pm = smoothed fraction of the ideal speed profile the player is really driving
// (only counted in clean air, on the tarmac, under green flag). The AI target speed is
// then scaled so the *average* AI car does the same fraction. Team / driver differences
// stay on top of that, so the order is still VER … BOR, just at your level.
const AI_REF = 0.965;   // measured: average AI car at adapt = 1 drives ~96.5 % of the V profile
function trackPlayerPace(dt) {
  const m = R.me;
  if (R.mode !== 'race' || !m || m.dnf || m.inPit || m.garage || m.pitStopped || !R.go) return;
  if (R.t < 20 || R.sc || R.scPhase || R.flag || m.spinT > 0 || m.punc) return;
  if (Math.abs(m.off || 0) > W / 2 - 4) return;                 // off the track doesn't count
  const a = ahead(m);                                            // stuck in traffic doesn't count either
  if (a && a.D != null && a.D - m.D > 0 && a.D - m.D < 220) return;
  const r = Math.min(1.15, (m.v || 0) / Math.max(80, V[m.pi || 0]));
  R.pm = R.pm == null ? r : R.pm + (r - R.pm) * Math.min(1, dt / 25);
}
function aiPaceAdapt() {
  if (R.mode !== 'race' || R.pm == null) return 1;
  return Math.max(0.78, Math.min(1.06, R.pm / AI_REF));
}
