/* Player driving physics and formation lap */
// Stewards: an AI car moving over onto the player near the edge and forcing him wide is penalised
function aiPushedPlayer(m, c) {
  if (R.mode !== 'race' || !R.go || R.flag === 4 || R.t < (c.pcd || 0)) return;
  if (Math.abs(m.D - c.D) > 40) return;
  const toward = ((m.off || 0) - (c.off || 0)) * (c.latV || 0);        // AI moving toward the player's side
  if (Math.abs(m.off || 0) > W / 2 - 6 && Math.abs(c.off || 0) < Math.abs(m.off || 0) && toward > 20) {
    c.pcd = R.t + 8;
    issueTimePen(c, 5, c.code + ' pushed a car off the track');
    fiaNote('FIA · Stewards: ' + c.code + ' pushed you wide – penalty', 'penalty');
  }
}

// ── Player driving physics ────────────────────────────────────
function drive(dt) {
  let m = R.me, k = keys, T = TYR[m.t], f = tfc(m.w, m.t), d = near(m);
  const wx = R.weather;
  const sl = slip(m.t);
  const tg = tyreGrip(m.tyreT, m.t, m);
  const gripMul = wx.grip * (m.punc ? .65 : 1) * (1 - .45 * sl) * tg * Math.sqrt(massK(m));

  if (m.inPit) {
    // Garage: parked until the session release timer or driver input.
    if (m.garage) {
      m.vx = m.vy = 0; m.v = 0;
      if (m.gEnter) {                                   // rolling back into the bay after a stop
        const e = m.gEnter, q = garagePose(m.pitT, 0);
        e.u = Math.min(1, e.u + dt / 1.8);
        const s = smooth01(e.u);
        m.x = e.x + (q[0] - e.x) * s; m.y = e.y + (q[1] - e.y) * s; m.a = angLerp(e.a, q[2], s);
        m.v = 6 * (1 - s);
        if (e.u >= 1) m.gEnter = null;
      } else {
        const p = garagePose(m.pitT || 0.45, 0);        // parked nose-in, tyres in blankets
        m.x = p[0]; m.y = p[1]; m.a = p[2];
      }
      // ↑ / W releases you down the pit lane
      if (k.lapBoard) {
        m.showLaps = !m.showLaps;
        keys.lapBoard = 0;
        m.engTip = engFeedback(m, m.lapLog && m.lapLog.length ? m.lapLog[m.lapLog.length - 1] : null);
        eng(et('pre') + (m.engTip || et('noLaps')));
      }
      if (!m.gEnter && (k.up || (m.autoGarageRelease && R.t >= m.releaseAt))) {
        if (!tyresReady(m)) {
          // New tyres must be heated in the blankets before the car leaves the box
          if (!(m.rdyNoteT > R.t)) { tlNote('Tyres still in the blankets – ' + Math.round(m.tyreT) + '°C / ' + blanketTemp(m.t) + '°C'); m.rdyNoteT = R.t + 2.5; }
        } else if (typeof pitExitBlocked === 'function' && pitExitBlocked(m)) {
          if (!(m.exitBlockNoteT > R.t)) {
            tlNote('Hold – car in the pit lane, wait to exit');
            m.exitBlockNoteT = R.t + 2.5;
          }
          // auto-release retries shortly
          if (m.autoGarageRelease) m.releaseAt = R.t + 0.7;
        } else {
          m.garage = false;
          m.autoGarageRelease = false;
          m.pitDone = true;
          m.pitStopped = false;
          m.showLaps = false;
          m.blanket = false;                            // blankets come off, the car drives out of the garage
          m.gF = m.pitT || 0.45; m.gU = 0;
          tlNote('Leaving the garage – respect the pit lane speed');
          engSay('clear');
        }
      }
      heatTyre(m, dt, 0, 0, false, false, true);
      Audio.setEngine(0, false);
      return;
    }
    if (m.pitStopped) {
      m.hold -= dt;
      m.vx = m.vy = 0;
      m.v = 0;
      if (m.hold <= 0) {
        if (m.servingSG) {
          m.sgPen = Math.max(0, (m.sgPen || 1) - 1);
          if (m.sgPen <= 0 && m.dtPen <= 0) m.dtBy = 0;
          m.servingSG = false;
          m.pitStopped = false;
          m.pitDone = true;
          tlNote('STOP-GO SERVED – leave the pits' + (m.sgPen || m.dtPen ? ' (more pending)' : ''));
          engSay('sgDone');
        } else if (m.servingTimePen) {
          // Time penalty served – crew may now work
          const served = m.timePen || 0;
          m.timePen = 0;
          m.servingTimePen = false;
          m.hold = 3.2 + m.dmg * .04;
          if (m.nt === undefined) m.nt = m.t === 2 ? 1 : 2;
          tlNote('+' + served + 's SERVED – crew working now');
          engSay('tpDone');
        } else {
          // Normal stop: crew works – tyres + front wing
          m.punc = 0; m.t = m.nt;
          m.w = 0; m.tyreT = pitTyreTemp(m.t);   // fresh set straight out of the blankets: already preheated
          m.grain = 0; m.blister = 0;
          tlNote('Fresh tyres from the blankets – preheated, ' + Math.round(m.tyreT) + '°C, ready to go');
          m.tw = [0, 0, 0, 0];
          if (m.dz) {
            m.dz[0] = 0;
            m.dz[1] *= 0.7;
            m.dz[2] *= 0.75;
            m.dz[3] *= 0.75;
          }
          m.dmg = Math.max(m.dz[1], m.dz[2], m.dz[3], m.dmg * 0.45);
          m.pitStopped = false;
          m.pitDone = true;
          // FP / Quali: stay in the box for debrief
          if (R.mode !== 'race') {
            m.garage = true;
            m.pitT = teamGarageFrac(m.team, m.garageSlot);   // roll into our own bay …
            m.gEnter = { x: m.x, y: m.y, a: m.a, u: 0 };
            m.blanket = true;                                // … and the set sits in the blankets while we debrief
            m.pitDone = false;
            m.showLaps = true;
            m.engTip = engFeedback(m, m.lapLog && m.lapLog.length ? m.lapLog[m.lapLog.length - 1] : null);
            engSay('inBox', m.engTip || et('inBoxDef'));
            tlNote('IN GARAGE – L = lap times · ↑ = leave pits');
          }
        }
      }
      heatTyre(m, dt, 0, 0, false, false, true);
      Audio.setEngine(0, false);
      return;
    }

    // Driving out of the bay onto the pit lane (FP / Quali)
    if (m.gU != null && m.gU < 1) {
      const blocked = typeof pitExitBlocked === 'function' && pitExitBlocked(m);
      const exitT = blocked ? GARAGE_EXIT_T * 1.85 : GARAGE_EXIT_T;
      m.gU = Math.min(1, m.gU + dt / exitT);
      const p = garagePose(m.gF, m.gU);
      m.x = p[0]; m.y = p[1]; m.a = p[2];
      m.v = (blocked ? 16 : 34) * GAME_SPEED_FACTOR;
      m.vx = Math.cos(m.a) * m.v; m.vy = Math.sin(m.a) * m.v;
      if (m.gU >= 1) { m.pitT = m.gF + GARAGE_FWD / Math.max(1, PLEN); m.gU = null; m.pitLat = WORK_LAT; }
      heatTyre(m, dt, m.v, 0, false, false, true);
      Audio.setEngine(m.v, true);
      return;
    }

    // Slow zone covers the full garage strip; only entry/exit allow higher speed
    let speed = PIT_SPEED;
    // Yield to cars ahead in the pit lane (FP/Q traffic – no overlapping)
    if (R.mode !== 'race' && typeof pitAheadGap === 'function') {
      const gap = pitAheadGap(m);
      if (gap < 0.045) {
        const k = Math.max(0, gap / 0.045);
        speed *= k * k * 0.85;
        if (gap < 0.018) speed = Math.min(speed, 12 * GAME_SPEED_FACTOR);
        if (!(m.pitYieldNoteT > R.t) && gap < 0.03) {
          tlNote('Yielding in pit lane – car ahead');
          m.pitYieldNoteT = R.t + 4;
        }
      } else if (gap < 0.08) {
        speed *= 0.6 + 0.4 * ((gap - 0.045) / 0.035);
      }
    }
    if (pitManual) { // throttle and brake are yours; the limiter caps the speed
      const top = speed;
      m.pitV = Math.max(0, Math.min(top, (m.pitV ?? m.v) + (keys.up ? 90 : keys.down ? -220 : -25) * dt));
      speed = m.pitV;
    }
    speed = pitQueue(m, speed);
    m.pitT += dt * speed / PLEN;
    if (m.pitT >= 1) { exitPit(); return; }
    // Two lanes: drive through in the FAST lane, move over to the WORKING lane only to stop at your box
    if (m.pitLat == null) m.pitLat = FAST_LAT;
    const boxAt = myBoxFrac();
    const wantWork = !m.pitDone && !m.servingDT && m.pitT >= boxAt - 120 / Math.max(1, PLEN);
    const latTarget = wantWork ? WORK_LAT : FAST_LAT;
    if (pitManual) m.pitLat = Math.max(Math.min(FAST_LAT, WORK_LAT), Math.min(Math.max(FAST_LAT, WORK_LAT), m.pitLat + ((keys.right ? 1 : 0) - (keys.left ? 1 : 0)) * PS * 30 * dt));
    else m.pitLat += Math.max(-30 * dt, Math.min(30 * dt, latTarget - m.pitLat));
    const p = pitLaneAt(m.pitT, m.pitLat);
    m.x = p[0]; m.y = p[1]; m.a = p[2];
    m.vx = Math.cos(m.a) * speed;
    m.vy = Math.sin(m.a) * speed;
    m.v = speed;

    // Stop only at YOUR team's garage
    const boxT = myBoxFrac();
    if (!m.pitStopped && !m.pitDone && !m.servingDT && (!pitManual || Math.abs(m.pitLat - WORK_LAT) < 8) && m.pitT >= boxT && m.pitT < boxT + 0.05) {
      m.pitStopped = true;
      m.pitT = boxT;                                    // stop exactly on the box centre
      m.pitLat = WORK_LAT;
      { const bp = pitLaneAt(boxT, WORK_LAT); m.x = bp[0]; m.y = bp[1]; m.a = bp[2]; }
      m.vx = m.vy = 0;
      m.v = 0;
      if (m.sgPen > 0) {
        m.servingSG = true;
        m.servingTimePen = false;
        m.hold = 10;
        tlNote('STOP-GO at ' + TM[m.team][0] + ' – hold 10.0s · crew stands down');
      } else if (m.timePen > 0) {
        // FIA: wait the time penalty first, THEN crew may touch the car
        m.servingSG = false;
        m.servingTimePen = true;
        m.hold = m.timePen;
        tlNote('TIME PENALTY – hold ' + m.timePen.toFixed(0) + 's before crew works');
      } else {
        m.servingSG = false;
        m.servingTimePen = false;
        m.hold = 3.2 + m.dmg * .04;
        if (m.nt === undefined) m.nt = m.t === 2 ? 1 : 2;
      }
      Audio.sfx('pit');
    }
    heatTyre(m, dt, m.v, 0, false, false, true);
    Audio.setEngine(m.v, false);
    return;
  }

  // Terminal damage – car is done, then towed
  if (m.dnf) {
    m.vx *= Math.exp(-dt * 2);
    m.vy *= Math.exp(-dt * 2);
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    m.v = Math.hypot(m.vx, m.vy);
    near(m);
    m.D = m.lapN * L + m.pi * step;
    if (m.side != null) {
      m.off += Math.max(-40 * dt, Math.min(40 * dt, m.side - m.off));
      [m.x, m.y] = [X[m.pi] - ty[m.pi] * m.off, Y[m.pi] + tx[m.pi] * m.off];
    }
    m.towT = (m.towT == null ? 7 : m.towT) - dt;
    if (m.towT <= 0 && !m.towed) {
      m.towed = true;
      tlNote('🚛 Recovery vehicle – your car is being towed');
    }
    Audio.setEngine(m.v * 0.3, false);
    return;
  }

  let lane = 0;
  const on = d < W / 2 + 4, ok = !m.fin;
  const sf = on ? -1 : surfAt(m), surfK = 1; // run-off speed is capped in runoff.js
  m.surf = sf;

  const localY = inLocalYellow(m.pi);
  m.localY = localY;
  m.drsAvail = inDRSZone(m.pi) && !R.sc && !R.scPhase && R.flag !== 1 && R.flag !== 4 && R.scPhase !== 'vsc' && !localY && on && R.wxIdx !== 2 && R.t >= R.noDrsT;
  if (!m.drsAvail) m.drs = false;
  if (m.drs && !lastDrs) Audio.sfx('drs');
  lastDrs = m.drs;

  let fx = Math.cos(m.a), fy = Math.sin(m.a);
  let fw = m.vx * fx + m.vy * fy;
  if (TRANSMISSION_MODE === 'auto') m.gear = gearForSpeed(fw);
  else m.gear = Math.max(1, Math.min(GEAR_COUNT, (m.gear || 1) | 0));

  // Pedals are progressive, not on/off switches: pressure builds while the key is held
  // and bleeds off when released (brake bites quickly, throttle tips in more gently).
  const pilot = ok ? scPilot(m) : null;
  if (pilot) { k = pilot; Object.assign(pilot, { x: m.x, y: m.y, v: m.v }); }
  m.brk = ok && k.down ? Math.min(1, (m.brk || 0) + dt / BRAKE.ramp) : Math.max(0, (m.brk || 0) - dt / BRAKE.release);
  m.thr = ok && k.up ? Math.min(1, (m.thr || 0) + dt / BRAKE.tipIn) : Math.max(0, (m.thr || 0) - dt / BRAKE.lift);

  // Cold tyres understeer; hot / worn / low-grip oversteer more
  const [loT, hiT] = TWIN[m.t];
  const coldU = m.tyreT < loT ? Math.min(1, (loT - m.tyreT) / 40) : 0;
  const hotU = m.tyreT > hiT ? Math.min(1, (m.tyreT - hiT) / 25) : 0;
  const zfx = zoneFX(m);
  const dirty = dirtyAir(m); // < 1 when following closely
  const st = pilot ? pilot.st : ok && !(m.spinT > 0)
    ? ((k.right ? 1 : 0) - (k.left ? 1 : 0)) * Math.min(1, steeringSensitivityMultiplier())
    : 0;
  // Steering: slower when cold, front-wing damaged, or in dirty air
  // Milder speed falloff so the car still rotates at race pace
  // Steering wheel → front wheel angle (rate limited, self-centres), then bicycle-model yaw
  // Real-F1 style: the road-wheel lock is limited by (a) the mechanical rack limit and (b) what the tyres can
  // actually use at this speed. The grip-limited angle is the kinematic angle that produces exactly yawMax
  // (tan δ = yaw·WB / v), so it falls ~1/v: big wheel angles in hairpins, a few degrees at high speed.
  const lowSpeedSteer = lowSpeedSteerMultiplier(fw);
  const gripAcc = 1.22 * GAME_SPEED_FACTOR * GAME_SPEED_FACTOR * lowSpeedSteer * latBase(fw) * T.g * gripMul * (1 - 0.20 * coldU - 0.10 * hotU) *
    (0.62 * zfx.frontGrip * dirty + 0.38 * zfx.rearGrip) * (on || sf === 2 ? 1 : 0.45) * (1 - STEER_BRAKE_GRIP_LOSS * m.brk);
  const boost = pilot ? 0 : Math.max(0, STEERING_SENSITIVITY / 100 - 1); // 0 at 100%, 2 at 300%
  const yawMax = (1 + .3 * boost) * gripAcc / Math.max(34 * GAME_SPEED_FACTOR, Math.abs(fw) * 0.95);
  const yawK = (.82 + .12 * f) * gripMul * zfx.frontGrip * dirty;
  const gripLock = Math.atan(yawMax * WB_EFF / (Math.max(Math.abs(fw), 1) * Math.max(yawK, 0.05)));
  const lock = Math.min(STEER_LOCK_MAX * lowSpeedSteer, STEER_OVERLOCK * gripLock) * zfx.steerMul * (1 - 0.25 * coldU + 0.1 * hotU);
  // Keyboard → progressive "wheel" input (a real wheel is analogue): ramps in, self-centres a bit faster.
  const stTgt = Math.max(-1, Math.min(1, st));
  const inRate = (Math.abs(stTgt) > Math.abs(m.stIn || 0) && stTgt * (m.stIn || 0) >= 0 ? (2.4 + 6 * Math.abs(m.stIn || 0)) * (1 + 1.5 * boost) : // gentle at first, so taps make small corrections
    STEER_INPUT_RELEASE) * dt;
  m.stIn = (m.stIn || 0) + Math.max(-inRate, Math.min(inRate, stTgt - (m.stIn || 0)));
  const tgtSteer = m.stIn * lock * (1 + .3 * boost);
  const sRate = (Math.abs(tgtSteer) > Math.abs(m.steer || 0) && tgtSteer * (m.steer || 0) >= 0 ? 2.6 : 4.2) * dt;
  m.steer = (m.steer || 0) + Math.max(-sRate, Math.min(sRate, tgtSteer - (m.steer || 0)));
  // Bias toward front grip so the car pushes (understeers) before the rear steps out
  // Over-driving the grip-limited angle (up to STEER_OVERLOCK) is clamped here → understeer / push
  let yaw = (fw / WB_EFF) * Math.tan(m.steer) * yawK;
  if (Math.abs(yaw) > yawMax) {
    yaw = Math.sign(yaw) * yawMax;
    m.under = (m.under || 0) + dt;
    if (m.under > 0.55 && !(m.underNoteT > R.t)) { tlNote('⚠️ UNDERSTEER – brake earlier / less lock'); m.underNoteT = R.t + 6; }
  } else m.under = 0;
  m.a += yaw * dt +
         m.dmg * .0012 * dt * Math.min(1, Math.abs(fw) / (100 * GAME_SPEED_FACTOR)) +
         zfx.pull * dt * Math.min(1, Math.abs(fw) / (120 * GAME_SPEED_FACTOR)); // damaged sidepod pulls the car

  // Slicks in the rain: twitchy rear, oversteer, and a spin if you push it. Flat tyre: pulls to one side
  // Rain drift: braking while turning on a wet track unloads the rear and the car can slide wide.
  if (R.wxIdx > 0 && ok && m.v > 50 * GAME_SPEED_FACTOR && k.down && Math.abs(st) > 0.15) {
    const wetFactor = R.wxIdx === 2 ? 1.35 : 0.9;
    const slickPenalty = TYR[m.t].wet ? 0.35 : 1.15;
    const brakeSteer = Math.min(1, Math.abs(st)) * Math.min(1, m.v / (180 * GAME_SPEED_FACTOR));
    const driftKick = wetFactor * slickPenalty * brakeSteer * (0.55 + 0.45 * (1 - gripMul));
    m.a += Math.sign(st || 1) * driftKick * 2.8 * dt;
    // Bleed some speed as the rear steps out
    m.vx *= Math.exp(-dt * 0.35 * driftKick * GAME_SPEED_FACTOR);
    m.vy *= Math.exp(-dt * 0.35 * driftKick * GAME_SPEED_FACTOR);
    if (!(m.rainDriftNoteT > R.t) && driftKick > 0.55) {
      tlNote(R.wxIdx === 2 ? '💦 RAIN DRIFT – ease brake mid-corner' : '💧 Wet slide – trail brake gently');
      m.rainDriftNoteT = R.t + 5;
    }
    // Chance of a full spin if over-committed on slicks in heavy rain
    if (!TYR[m.t].wet && R.wxIdx === 2 && driftKick > 0.85 && Math.random() < 0.28 * dt) {
      m.spinT = 0.9; m.spinDir = Math.sign(st || 1); m.spinRate = 5.5 + 1.5 * driftKick;
      tlNote('💥 SPUN – braking + turning in the wet');
    }
  }
  if (m.spinT > 0) {
    // Realistic spin: angular rate decays with remaining energy; counter-steer and
    // lifting the throttle shorten the spin, while more throttle prolongs it.
    // Velocity bleeds more slowly so the car continues to slide rather than stopping dead.
    const spinSpd = Math.hypot(m.vx, m.vy);
    const spinRate0 = m.spinRate != null ? m.spinRate : 5.5;
    // Counter-steer against the spin direction reduces residual rotation
    const counterSpin = st * m.spinDir < 0 ? Math.abs(st) : 0;
    const thrKeep = Math.max(0, (m.thr || 0) - 0.15);          // power on keeps the rear loose
    const decay = 1.15 + 2.4 * counterSpin + 0.55 * (1 - (m.thr || 0));
    m.spinT = Math.max(0, m.spinT - dt * decay);
    // Instantaneous rate falls as the timer drains and as speed drops
    const rate = spinRate0 * Math.min(1, m.spinT / 0.85) * (0.45 + 0.55 * Math.min(1, spinSpd / (90 * GAME_SPEED_FACTOR)));
    m.spinRate = rate;
    m.a += m.spinDir * rate * (1 + 0.35 * thrKeep) * dt;
    // Kinetic friction while spinning: slower bleed than the old hard stop
    const bleed = 0.55 + 0.35 * counterSpin;                   // counter-steer scrubs more speed
    m.vx *= Math.exp(-dt * bleed * GAME_SPEED_FACTOR);
    m.vy *= Math.exp(-dt * bleed * GAME_SPEED_FACTOR);
    if (m.spinT <= 0) { m.spinRate = 0; m.badSlipT = 0; }
  } else {
    m.spinRate = 0;
    if (sl > 0 && ok && m.v > 60 * GAME_SPEED_FACTOR) {
      // Twitch scales with slip; inters (low slip) barely twitch, slicks spin easily
      m.a += (Math.sin(R.t * 7.3) + Math.sin(R.t * 3.1 + 1)) * sl * .38 * (k.up ? 1 : .3) * dt * Math.min(1, fw / (120 * GAME_SPEED_FACTOR));
      m.a += st * sl * .55 * dt * Math.min(1, fw / (220 * GAME_SPEED_FACTOR));
      // Less random, needs clear over-commitment (steering + speed + throttle)
      if (sl > 0.30 && Math.random() < sl * .12 * dt * (Math.abs(st) * fw / (280 * GAME_SPEED_FACTOR) + (k.up ? .15 : 0))) {
        m.spinT = 0.95; m.spinDir = st || (Math.random() < .5 ? 1 : -1); m.spinRate = 5.2 + 2.0 * sl;
        tlNote(TYR[m.t].wet ? '💦 SLIDE – too much in the wet' : '💥 SPIN – slicks in the rain!');
      }
    }
    // Overheated rears can snap if you ask for too much yaw – slightly less trigger-happy
    if (hotU > 0.45 && ok && Math.abs(st) > 0.35 && m.v > 130 * GAME_SPEED_FACTOR && Math.random() < hotU * 0.08 * dt * Math.abs(st)) {
      m.spinT = 0.65; m.spinDir = st; m.spinRate = 4.0 + 2.5 * hotU;
      tlNote('🔥 SNAP OVERSTEER – tyres too hot');
    }
    if (m.punc && ok) m.a += m.pside * .35 * dt * Math.min(1, Math.abs(fw) / (100 * GAME_SPEED_FACTOR));
  }

  fx = Math.cos(m.a); fy = Math.sin(m.a);
  fw = m.vx * fx + m.vy * fy;
  let lat = -m.vx * fy + m.vy * fx;

  // ── Spin model: rear grip budget, power / lift-off oversteer, kerbs, aquaplaning drift, counter-steer ──
  {
    const spd = Math.abs(fw);
    // how much grip the rear axle has left: cold / hot / worn / wet / damaged / off-line all lower it
    const rg = Math.max(0.28, Math.min(1.25, gripMul * T.g * (1 - 0.22 * coldU - 0.08 * hotU) * zfx.rearGrip * (on || sf === 2 ? 1 : 0.55)));
    const steerAmt = Math.min(1, Math.abs(m.steer || 0) / 0.18);
    const dirYaw = Math.sign(m.steer || st || 1);
    let kick = 0;                                         // extra yaw rate (rad/s) when the rear steps out
    // 1) Power oversteer: reduced – needs more throttle + less rear grip before it steps out
    if (ok && m.thr > 0.70 && steerAmt > 0.35 && spd < 280 * GAME_SPEED_FACTOR && spd > 30 * GAME_SPEED_FACTOR) {
      const over = m.thr * steerAmt * Math.max(0, 1 - spd / (280 * GAME_SPEED_FACTOR)) * Math.max(0, 1.05 - rg);
      if (over > 0.32) { kick += dirYaw * (over - 0.32) * 2.0; if (!(m.pwrNoteT > R.t)) { tlNote('⚠️ OVERSTEER – too much throttle, ease the power'); m.pwrNoteT = R.t + 7; } }
    }
    // 2) Lifting or braking mid-corner (snap oversteer) – less sensitive
    const lift = ((m.prevThr || 0) - m.thr) / Math.max(dt, 1e-3);
    m.prevThr = m.thr;
    if (!(m.looseT > 0) && !(m.looseCD > R.t) && ok && spd > 190 * GAME_SPEED_FACTOR && steerAmt > 0.4 && (lift > 8 || m.brk > 0.75)) { m.looseT = 0.55; m.looseCD = R.t + 1.8; }
    // 3) Kerbs unload a wheel – rarer / milder
    if (!(m.looseT > 0) && !(m.looseCD > R.t) && sf === 2 && spd > 220 * GAME_SPEED_FACTOR && steerAmt > 0.4 && Math.random() < 0.28 * dt) { m.looseT = 0.4; m.looseCD = R.t + 2.2; }
    if (m.looseT > 0) { m.looseT -= dt; kick += dirYaw * 0.9 * (m.looseT / 0.55) * Math.max(0.2, 1.2 - rg); }
    // 4) Rain: sudden aquaplaning drift – the car slides sideways while grip is gone
    if (R.wxIdx >= 1 && on && spd > 140 * GAME_SPEED_FACTOR && !(m.driftT > 0) && !(m.spinT > 0) && !R.sc && !R.scPhase) {
      const rate = R.wxIdx * 0.05 * (spd / (300 * GAME_SPEED_FACTOR)) * (1 + 3 * sl) * (T.wet ? 0.7 : 1);
      if (Math.random() < rate * dt) {
        m.driftT = 0.9 + Math.random() * 0.8; m.driftDir = Math.random() < 0.5 ? -1 : 1;
        tlNote('💧 AQUAPLANING – car is drifting, ease off and counter-steer');
      }
    }
    if (m.driftT > 0) { m.driftT -= dt; kick += (m.driftDir || 1) * 1.1 * Math.min(1, m.driftT / 0.5); }
    m.driftK = m.driftT > 0 ? 0.35 : Math.min(1, (m.driftK == null ? 1 : m.driftK) + dt * 2.5);   // grip multiplier while drifting
    if (m.spinT > 0 || !ok) kick = 0;
    m.a += kick * dt;
    // 5) Slip angle (nose vs direction of travel): countered steering saves it, ignoring it spins the car.
    // Threshold is progressive: mild slides are recoverable; only sustained high slip without
    // correction tips into a full spin. Counter-steer and reduced throttle clear the timer faster.
    const slipA = Math.atan2(lat, Math.max(30, spd));
    m.slipA = slipA;
    const absSlip = Math.abs(slipA);
    const counter = st * Math.sign(slipA) > 0 ? Math.abs(st) : 0;
    const excess = Math.max(0, absSlip - 0.42);                 // start noticing past ~24°
    if (spd > 95 * GAME_SPEED_FACTOR && excess > 0 && !(m.spinT > 0) && ok) {
      // Build-up scales with how far past the limit we are; counter-steer bleeds it off quickly
      const build = excess * (1.1 + 0.9 * (m.thr || 0)) * (1 - 0.75 * counter);
      m.badSlipT = (m.badSlipT || 0) + dt * (counter > 0.2 ? -2.8 * counter : build);
      if (m.badSlipT < 0) m.badSlipT = 0;
      // Need sustained excess (~0.32 s at moderate slide, less at extreme) before full spin
      const spinNeed = Math.max(0.22, 0.42 - 0.25 * excess);
      if (m.badSlipT > spinNeed) {
        m.spinT = 0.75 + Math.min(0.55, excess * 0.7);
        m.spinDir = -Math.sign(slipA);
        m.spinRate = 4.2 + Math.min(4.5, excess * 6);
        m.badSlipT = 0;
        tlNote('🌀 SPIN – lost the rear');
      }
    } else {
      m.badSlipT = Math.max(0, (m.badSlipT || 0) - dt * 1.6);
    }
  }

  let ersBoost = 1;
  if (k.ers && m.ers > 0 && ok) {
    ersBoost = 1.14;
    m.ers = Math.max(0, m.ers - 18 * dt);
  }

  // Drive force limited by rear grip (cold / wet / worn / rear damage = wheelspin feel)
  const driveGrip = Math.max(0.45, gripMul * T.g * (1 - 0.25 * coldU) * zfx.rearGrip);
  let gearPower = 1;
  if (TRANSMISSION_MODE === 'manual') {
    const gear = m.gear - 1;
    const shiftSpeed = GEAR_UPSHIFT_SPEED_KMH[gear];
    gearPower = MANUAL_GEAR_POWER[gear];
    if (shiftSpeed) {
      const speedKmh = Math.abs(fw) * SPEED_KMH_PER_UNIT;
      gearPower *= Math.max(0, Math.min(1, (shiftSpeed - speedKmh) / 20));
    }
  }
  const engineModePower = ENGINE_MODE_POWER[ENGINE_MODE] || 1;
  // Base power (no ERS) is used for drag so deploying ERS actually raises top speed
  const basePower = 310 * GAME_SPEED_FACTOR * T.p * (.72 + .28 * f) * (1 - .004 * m.dmg) * driveGrip * zfx.driveMul * surfK * (m.punc ? 0.55 : 1);
  const power = basePower * ersBoost * engineModePower * gearPower * (fuelOf(m) > 0 ? 1 : .4);
  const mk = massK(m); // heavier car: slower to gain and lose speed
  if (ok) fw += power * m.thr * (1 - m.brk) * dt * mk;
  // Aero drag ~ v². Tuned so full-throttle + DRS asymptotes near this track's real F1 top speed.
  // Without DRS you sit a bit lower; dirty air / wing damage add drag. No hard speed ceiling.
  // dragK uses basePower so ERS is a real push at high speed instead of cancelling itself.
  const vRef = Math.max(80, VT * zfx.topMul * (0.94 + 0.06 * dirty) * (0.97 + 0.03 * tg));
  const dragK = (basePower * 0.92) / (vRef * vRef) * zfx.dragMul * (m.drs ? 0.78 : 1.0);
  const aeroDrag = fw * Math.abs(fw) * dragK;
  fw -= aeroDrag * mk * dt * (1 - 0.7 * (m.brk || 0));   // on the brakes, the brakes dominate
  if (m.brk > 0 && fw > 0) {
    // Braking force = tyre grip + aero downforce. Downforce grows with v², so a car at
    // 300 km/h brakes far harder than one at 60 km/h, which needs a real distance to stop.
    const vr = Math.min(1.3, fw / (385 * GAME_SPEED_FACTOR));
    // Restore the aero drag removed above as brake pressure rises, preserving the target stop times.
    let dec = Math.max(0, BRAKE.low + BRAKE.aero * vr * vr - 0.3 * aeroDrag) * GAME_SPEED_FACTOR * GAME_SPEED_FACTOR;
    dec *= Math.min(1.1, T.g * gripMul * (.6 + .4 * f));          // wet / cold / worn tyres brake worse
    dec *= (on || sf === 2) ? 1 : .5;                              // off the tarmac = less bite
    dec *= 1 - BRAKE.turn * Math.abs(st);                          // friction circle: braking while turning
    dec *= BRAKE_SCALE * Math.sqrt(mk);                                             // player setting
    dec *= 1 - .003 * Math.min(60, m.dmg || 0);                    // damage hurts brakes a little
    fw = Math.max(0, fw - dec * m.brk * dt);
  }
  m.onByp = onBypass(m);
  if (m.onByp) {   // escape road: tarmac grip, but you must not gain time on the chicane
    const cap = BYPASS_MAX_SPEED * GAME_SPEED_FACTOR;
    if (fw > cap) fw = Math.max(cap, fw - 1200 * GAME_SPEED_FACTOR * GAME_SPEED_FACTOR * dt);
    if (!m.bypNote && ok) { m.bypNote = true; tlNote('🛣️ BYPASS ROAD – speed limited, rejoin safely'); }
  } else m.bypNote = false;
  if (!on && !m.onByp) fw -= fw * [.2, 0, 0][sf] * dt;

  // Past the kerb every surface costs speed. Gravel is handled above; limits here are in km/h.
  if (!on && !m.onByp) {
    const cap = (sf ? 200 : IS_STREET ? 130 : 200) / SPEED_KMH_PER_UNIT;
    if (fw > cap) fw = Math.max(cap, Math.min(fw, m.v) - (!sf && IS_STREET ? 420 : 40) * GAME_SPEED_FACTOR * dt / SPEED_KMH_PER_UNIT);
  }

  // Flag / SC / local yellow speed limits
  if (R.flag === 4) {
    // Red flag – come to a stop
    fw = Math.max(0, fw - 900 * GAME_SPEED_FACTOR * GAME_SPEED_FACTOR * dt);
  } else if (R.scPhase === 'vsc') {
    // VSC delta – slower than race, faster than full SC
    if (fw > 195 * GAME_SPEED_FACTOR) fw = Math.max(195 * GAME_SPEED_FACTOR, fw - 750 * GAME_SPEED_FACTOR * GAME_SPEED_FACTOR * dt);
  } else if (R.flag === 1 || R.scPhase === 'yellow') {
    // Full-course yellow – no racing, slow down
    if (fw > 160 * GAME_SPEED_FACTOR) fw = Math.max(160 * GAME_SPEED_FACTOR, fw - 900 * GAME_SPEED_FACTOR * GAME_SPEED_FACTOR * dt);
  } else if (R.sc || R.scPhase === 'track' || R.scPhase === 'pit') {
    const a = ahead(m), gp = a ? a.D - m.D : 999;
    const cap = gp < 400 ? Math.max(25 * GAME_SPEED_FACTOR, Math.min(260 * GAME_SPEED_FACTOR, a.v + (gp - 70) * 1.2)) : (R.scPhase === 'pit' || (a && gp < L * .8) ? 260 : 165) * GAME_SPEED_FACTOR;
    if (fw > cap) fw = Math.max(cap, fw - 1200 * GAME_SPEED_FACTOR * GAME_SPEED_FACTOR * dt);
  } else if (localY) {
    // Local yellow – lift in the debris zone, no overtaking through it
    if (fw > 200 * GAME_SPEED_FACTOR) fw = Math.max(200 * GAME_SPEED_FACTOR, fw - 700 * GAME_SPEED_FACTOR * GAME_SPEED_FACTOR * dt);
  }
  // Lateral grip ceiling – front-biased so the car understeers before oversteering
  const latGrip = (1 + .3 * boost) * GAME_SPEED_FACTOR * (m.driftK == null ? 1 : m.driftK) * (on || sf === 2 ? 9.0 : 4.0) * (.55 + .45 * f) * T.g * gripMul *
    (1 - 0.20 * coldU - 0.08 * hotU) * (0.62 * zfx.frontGrip * dirty + 0.38 * zfx.rearGrip);
  // Cornering grip: trail-braking allowed; heavy combined load still scrubs.
  // When the demand exceeds available grip the tyres switch to kinetic friction (~70–80 % of peak),
  // so the car slides progressively instead of snapping back to the grip limit.
  {
    const aero = Math.abs(fw);
    let aMax = latBase(aero) * GAME_SPEED_FACTOR * GAME_SPEED_FACTOR * T.g * gripMul * (1 - 0.20 * coldU - 0.10 * hotU) *
      (0.62 * zfx.frontGrip * dirty + 0.38 * zfx.rearGrip) * (on || sf === 2 ? 1 : 0.45) * (m.driftK == null ? 1 : m.driftK) * (m.looseT > 0 ? 0.80 : 1);
    aMax *= LAT_GRIP_MARGIN * (1 + .45 * boost);                           // the yaw limit (yawMax) asks for ≈1.22× base grip: keep the slide threshold above it
    if (aero > 80) aMax *= 1 - STEER_BRAKE_GRIP_LOSS * m.brk;   // same loss as in yawMax → trail-braking stays gripped
    if (ok && k.up && aero < 150) aMax *= 0.93;       // milder power-on oversteer
    const absLat = Math.abs(lat);
    const demand = absLat * latGrip;                    // how hard the tyres would pull if fully gripped
    const peak = aMax;
    // Kinetic friction once sliding: lower restoring force so the car keeps sliding
    const kinetic = peak * (0.72 + 0.08 * Math.min(1, gripMul));
    const sliding = absLat > 22 * GAME_SPEED_FACTOR && demand > peak;
    const limit = sliding ? kinetic : peak;
    const want = absLat * (1 - Math.exp(-dt * (sliding ? latGrip * 0.55 : latGrip)));
    const cut = Math.min(want, limit * dt);
    lat -= Math.sign(lat || 1) * cut;
    m.slide = Math.abs(lat);
    // Speed scrub while sliding (friction circle): stronger when deeply over the limit
    if (sliding) {
      const over = Math.min(1.5, (demand - peak) / Math.max(peak, 1));
      fw -= fw * (0.18 + 0.28 * over) * dt;
    }
  }
  // Soft clamp – still allow meaningful slides before hard cap
  const maxLat = 195 * GAME_SPEED_FACTOR * T.g * gripMul * (1 - 0.22 * coldU);
  if (Math.abs(lat) > maxLat) lat *= maxLat / Math.abs(lat);

  const w0 = m.w;
  const trackWear = (R.ci != null && TRACK_WEAR[R.ci] != null) ? TRACK_WEAR[R.ci] : 1;
  m.w = Math.min(100, m.w + (140 / (T.life * L / 300)) * GAME_SPEED_FACTOR * dt * (1.2 * Math.abs(fw) / VT + Math.abs(lat) / 220) * wx.wear *
         ((R.sc || R.scPhase) ? .4 : 1) * (R.wxIdx === 0 && T.wet ? 2.2 : 1) * trackWear);
  { // fronts wear on the brakes, rears on the throttle, the outside tyres in corners
    const dw = m.w - w0, ld = [[1, 1], [1, -1], [0, 1], [0, -1]];
    for (let q = 0; q < 4; q++) {
      m.tw[q] += dw * (.8 * ld[q][1] * st + .4 * (ld[q][0] ? (k.down ? 1 : -.2) : (k.up ? .6 : -.2)));
      m.tw[q] = Math.max(-12, Math.min(12, m.tw[q]));
    }
  }
  if (m.punc) { m.w = Math.min(100, m.w + 5 * dt); m.dmg = Math.min(99, m.dmg + .3 * dt); }
  else if (ok && !m.fin && Math.random() < (m.w > 88 ? .015 * (m.w - 88) / 12 : 0) * dt) punct(m);
  // Engine mode reliability: Push mode stresses the power unit; rare minor damage accumulates
  if (ok && R.mode === 'race' && ENGINE_MODE === 2 && !m.inPit && !m.garage && m.thr > 0.6) {
    if (Math.random() < 0.0009 * dt) {
      m.dmg = Math.min(99, (m.dmg || 0) + 0.8 + Math.random() * 1.5);
      if (!(m.engWearNote > R.t)) {
        tlNote('⚠️ ENGINE – Push mode stressing the PU');
        m.engWearNote = R.t + 25;
      }
    }
  }
  { // Weave detector: how hard and how fast the wheel is being swung left-right (not steady cornering)
    const sr = Math.abs((m.stIn || 0) - (m.stInPrev || 0)) / Math.max(dt, 1e-3);
    m.stInPrev = m.stIn || 0;
    const wvT = Math.min(1, sr / 3);
    m.wv = (m.wv || 0) + (wvT - (m.wv || 0)) * Math.min(1, dt * 2.5);
  }
  heatTyre(m, dt, fw, lat, m.brk > .15 ? m.brk : 0, m.thr > .3, false, m.wv);
  m.vx = fw * fx - lat * fy;
  m.vy = fw * fy + lat * fx;
  m.x += m.vx * dt;
  m.y += m.vy * dt;
  if (pilot) scMove(m, pilot, dt);
  { // Tyre traces: slides, spins, heavy braking, and dirt tracks when off the tarmac
    const lock = m.brk > .6 && fw > 230 * GAME_SPEED_FACTOR && on, slide = Math.abs(lat) > 30 * GAME_SPEED_FACTOR, spin = m.spinT > 0 || (sl > 0 && Math.abs(lat) > 40 * GAME_SPEED_FACTOR);
    const dirt = !on && sf !== 2 && fw > 30 * GAME_SPEED_FACTOR;
    if ((lock || slide || spin || dirt) && R.t - R.skT > .03) {
      R.skT = R.t; R.skids.push([m.x, m.y, m.a, R.t, dirt ? (sf === 1 ? 2 : 1) : 0]);
      if (R.skids.length > 2500) R.skids.shift();
    }
  }

  if (!(k.ers && m.ers > 0)) {
    m.ers = Math.min(100, m.ers + ((R.sc || R.scPhase) ? 12 : 4) * dt);
  }

  // Barrier = band around the centre-line, same shape as the drawn barrier.
  // Use the *perpendicular* offset (track normal) rather than pure radial distance
  // from the nearest sample. Radial tests misfire in tight hairpins and where
  // parallel sections fold close together (Baku, Suzuka, Monaco).
  {
    near(m);
    const j = m.pi, entryI0 = (N - PN) % N;
    // Signed lateral offset in track coordinates (same formula as m.off later)
    const offNow = (m.x - X[j]) * -ty[j] + (m.y - Y[j]) * tx[j];
    const sgn = offNow >= 0 ? 1 : -1;
    const pitGate = (R.pitReq || m.dtPen > 0 || m.sgPen > 0) && !m.inPit && offNow * PS > 0 && (j - entryI0 + N + 6) % N < 52;
    const lim = pitGate ? W / 2 + 88 : wallLim(j, sgn);   // wall face (or tyre stack) minus half a car
    if (Math.abs(offNow) > lim) {
      // Push back along the local track normal (perpendicular to centre-line)
      const excess = Math.abs(offNow) - lim;
      const nx = -ty[j] * sgn, ny = tx[j] * sgn;   // outward unit normal
      m.x -= nx * excess; m.y -= ny * excess;
      const vo = m.vx * nx + m.vy * ny;
      if (vo > 0) {
        m.vx -= nx * vo * 1.6; m.vy -= ny * vo * 1.6;
        // Tyre barriers soak up the impact: softer bounce, much less damage
        const soft = TYRE_S[j] && TYRE_S[j] === sgn;
        if (soft) { m.vx += nx * vo * .9; m.vy += ny * vo * .9; }
        const hit = (vo * .08 + (vo > 120 ? 8 : 0)) * (soft ? .35 : 1);
        if (vo > 30) addDent(m.x + nx * CAR_HW, m.y + ny * CAR_HW, Math.atan2(ty[j], tx[j]), vo, typeof barrierTypeAt === 'function' ? barrierTypeAt(j, sgn) : (soft ? 2 : 0));
        m.dmg = Math.min(100, m.dmg + hit * [.6, 1, 1.1][Math.min(2, AI_DIFF)]);
        if (vo > (soft ? 330 : 250) + (AI_DIFF === 0 ? 100 : 0)) m.dmg = Math.max(m.dmg, 90); // huge crash: out
        dmgZone(m, nx * Math.cos(m.a) + ny * Math.sin(m.a), -nx * Math.sin(m.a) + ny * Math.cos(m.a), hit * 2.2);
        if (soft && vo > 15) { tyreImpact(m.x, m.y, nx, ny, vo); if (vo > 25) Audio.sfx('tyre'); }
        else if (vo > 35) Audio.sfx('collision');
        // Hard barrier contact leaves bodywork / carbon on (or near) the track
        if (vo > 55 && hit > 2.5 && R.t - (m._debT || 0) > 0.6) {
          m._debT = R.t;
          const amt = Math.min(10, 3 + Math.floor(vo / 40) + (soft ? 0 : 2));
          // some pieces bounce back onto the racing line
          const forceLine = !soft && vo > 90 && Math.random() < 0.45;
          spawnDebris(m.x - nx * 8, m.y - ny * 8, m.a + Math.PI, amt, vo * 0.55, forceLine);
          if (forceLine) tlNote('Debris on track');
        }
      }
      m.vx *= .8; m.vy *= .8;
    }
  }

  // Gravel / sand: scrape off small debris when sliding hard off-track
  if (m.surf === 1 && m.v > 70 * GAME_SPEED_FACTOR && Math.random() < 0.08 * dt * (m.v / (100 * GAME_SPEED_FACTOR)) && R.t - (m._debT || 0) > 1.2) {
    m._debT = R.t;
    spawnDebris(m.x, m.y, m.a + Math.PI, 2 + (Math.random() * 3 | 0), m.v * 0.25, Math.random() < 0.25);
  }

  // Car-to-car collisions – separate on contact, damage only from real impacts
  for (const c of R.cars) {
    if (c.me || c.dnf) continue;
    const dx = m.x - c.x, dy = m.y - c.y, e = Math.hypot(dx, dy);
    // Car-shaped hit-box: ellipse of the combined car sizes in the other car's frame (long nose-to-tail, narrow side-to-side)
    const ca = Math.cos(c.a), sa = Math.sin(c.a);
    const lx = dx * ca + dy * sa, ly = -dx * sa + dy * ca;
    const q = Math.hypot(lx / (CAR_LEN * 0.95), ly / (CAR_WID * 1.0));
    const rad = e / Math.max(q, 1e-6);
    if (q < 1 && e > 0.1) {
      const nx = dx / e, ny = dy / e;
      // Strong separation so cars don't stay stacked on top of each other
      const push = (rad - e) * 1.05;
      m.x += nx * push * 0.45;
      m.y += ny * push * 0.45;
      const ti = ((Math.round(c.D / step) % N) + N) % N;
      const along = -(nx * tx[ti] + ny * ty[ti]), across = nx * ty[ti] - ny * tx[ti];
      c.D += along * push * 0.6;
      c.off = Math.max(-W / 2 - 14, Math.min(W / 2 + 14, (c.off || 0) + across * push * 0.6));
      // Closing speed along the contact normal (positive = moving into each other)
      const cvx = m.vx - (Math.cos(c.a) * c.v);
      const cvy = m.vy - (Math.sin(c.a) * c.v);
      const closing = -(cvx * nx + cvy * ny);
      const sideRub = Math.abs((-cvx * ny + cvy * nx));

      // Always a bit of drag while overlapping
      m.vx *= 0.97; m.vy *= 0.97;
      c.v *= 0.98;

      // Impulse only when actually colliding (not just resting against each other)
      const firstHit = R.t - (c.hitT || -9) > 0.35;
      if (firstHit) aiPushedPlayer(m, c);
      if (closing > 12 && firstHit) {
        const strength = Math.min(1.4, closing / 180);
        // Bounce both along the normal
        m.vx += nx * closing * 0.22;
        c.kd = along * closing * 0.6; c.kl = across * Math.max(closing, 60) * 0.9;
        m.vy += ny * closing * 0.22;
        c.v = Math.max(20, c.v - closing * 0.35);
        {   // a hit on the rear / corner turns the car; a big one from behind spins it
          const fa = -(dx * Math.cos(m.a) + dy * Math.sin(m.a)) / e, fl = -(-dx * Math.sin(m.a) + dy * Math.cos(m.a)) / e;
          const rear = fa < -0.25, sgn = -Math.sign(fl || 1);
          if (closing > 60 && !(m.spinT > 0)) {
            m.a += sgn * Math.min(0.5, closing * 0.003) * (rear ? 1.6 : 0.5);
            if (rear && closing > 120 && Math.random() < Math.min(0.85, (closing - 100) / 160)) { m.spinT = 0.95; m.spinDir = sgn; m.spinRate = 4.8 + Math.min(3.5, (closing - 100) / 50); tlNote('🌀 SPUN – hit from behind'); }
          }
          if (m.D - c.D < -15 && closing > 110 && !(c.spin > 0) && Math.random() < 0.5) { c.spin = 1.1; c.sa = 0; }   // you rear-ended the AI
        }

        // Damage scales with closing speed² – light taps do almost nothing
        let hitDmg = 0;
        if (closing > 55) hitDmg = (closing - 55) * 0.12;
        if (closing > 110) hitDmg += (closing - 110) * 0.25;
        if (closing > 160) hitDmg += (closing - 160) * 0.35;
        hitDmg = Math.min(28, hitDmg);

        if (hitDmg > 0.5) {
          m.dmg = Math.min(100, m.dmg + hitDmg);
          dmgZone(m, -(dx * Math.cos(m.a) + dy * Math.sin(m.a)) / e,
                     -(-dx * Math.sin(m.a) + dy * Math.cos(m.a)) / e, hitDmg * 1.6);
          c.dmg = Math.min(100, (c.dmg || 0) + hitDmg * 0.85);
          if (closing > 40) Audio.sfx('collision');
          if (hitDmg > 6 && closing > 80) {
            spawnDebris((m.x + c.x) / 2, (m.y + c.y) / 2, m.a, 2 + (hitDmg / 5 | 0), closing * 0.3, Math.random() < 0.5);
          }
        }

        // Only a truly violent hit can retire a car (rare) – DNF only with 85%+ damage
        if (closing > 220) m.dmg = Math.max(m.dmg, 90);
        if (closing > 220 && !c.dnf) {
          c.dmg = Math.max(c.dmg || 0, 85 + Math.random() * 15);
          retireCar(c, Math.abs(c.off || 0) > W / 2 + 8 ? 'barrier' : 'track');
          tlNote('💥 ' + c.code + ' out – heavy impact');
        }

        if (R.go && R.flag !== 4 && closing > 100) stewardCall(m, c, closing);
        c.hitT = R.t;
      } else if (sideRub > 40 && firstHit) {
        // Side-by-side rub – almost no damage, just a shove
        c.off += ((c.off - m.off) >= 0 ? 1 : -1) * 8;
        c.hitT = R.t;
      }
    }
  }

  // Player DNF only at heavy structural damage (85–100%)
  if (m.dmg >= 85 && !m.dnf && !m.fin) {
    const kind = Math.abs(m.off || 0) > W / 2 + 10 ? 'barrier' : 'track';
    retireCar(m, kind);
    m.vx *= 0.3; m.vy *= 0.3;
    m.v = Math.hypot(m.vx, m.vy);
    if (R.mode === 'race' && R.flag !== 4 && !R.sc && !R.scPhase) {
      if (kind === 'track') {
        R.flag = 4; R.redPhase = 'stop'; R.redTotal = 12; R.redT = 12; R.sc = 0; R.scPhase = null;
        tlNote('🔴 RED FLAG – car stopped on track');
      } else {
        // Barrier – usually VSC; full SC if more messy
        if (Math.random() < 0.4) startSC('Car in the barriers – SC incoming');
        else startVSC('Car in the barriers');
      }
    }
  }

  // Auto pit entry when armed (P or stop-go) – same as before: reach the entry / drive onto the lane
  if ((R.pitReq || m.dtPen > 0 || m.sgPen > 0) && !m.inPit && !m.garage) {
    const entryI = (N - PN) % N;
    const dEntry = Math.min(
      Math.hypot(m.x - X[entryI], m.y - Y[entryI]),
      Math.hypot(m.x - PPx[0], m.y - PPy[0])
    );
    const ri = (m.pi - entryI + N) % N;
    if (dEntry < 110 || (ri < 55 && m.off * PS > W / 2 + 4)) {
      enterPit();
      return;
    }
  }

  const i = m.pi;
  // Start/finish crossings: first pass only arms timing (grid → lap 1). Later passes add a lap.
  // Never +1 lapN on the opening start-line cross — that put you a full lap ahead in the order.
  const canCross = R.go && !m.inPit && !m.garage && m.v > 20 * GAME_SPEED_FACTOR && (R.mode !== 'race' || R.t > 0.8);
  if (canCross && m.prev > N * .75 && i < N * .25) {
    if (!m.crossedStart) {
      m.crossedStart = true;
      m.ls = R.t;
      m.secClock = R.t;
      m.secI = 0;
    } else {
      m.lapN++;
    }
  } else if (canCross && m.crossedStart && m.prev < N * .25 && i > N * .75 && m.lapN > 0) {
    m.lapN--;
  }
  m.prev = i;

  // Race distance from lap count + track position
  {
    const along = i * step;
    let nd = m.lapN * L + along;
    // Still on the grid / behind the line before first S/F cross
    if (R.mode === 'race' && !m.crossedStart && m.lapN === 0 && i > N * 0.5) {
      nd = along - L;
    }
    m.D = nd;
  }
  m.off = (m.x - X[i]) * -ty[i] + (m.y - Y[i]) * tx[i];
  m.v = Math.hypot(m.vx, m.vy);
  if (TRANSMISSION_MODE === 'auto') m.gear = gearForSpeed(m.v);

  // Track limits: judged when the car rejoins, and only punished if the trip off track gained something
  const racing = !R.sc && !R.scPhase && R.flag !== 1 && R.flag !== 4;
  const out = Math.abs(m.off) > W / 2 + 14 && !m.onByp;
  let gained = false;
  if (out) {
    if (!m.tlOut) { m.tlOut = true; m.tlRef = m.v > 60 * GAME_SPEED_FACTOR ? { D: m.D, i, v: m.v, x: m.x, y: m.y, path: 0, off: m.off } : null; }
    const e = m.tlRef;
    if (e) { e.path += Math.hypot(m.x - e.x, m.y - e.y); e.x = m.x; e.y = m.y; }
    if (!racing || R.pitReq || m.fin || m.dnf) m.tlRef = null;
  } else if (m.tlOut) {
    m.tlOut = false;
    const e = m.tlRef; m.tlRef = null;
    if (e && racing && e.path > 15) { // ignore one-frame flickers
      const turn = Math.atan2(tx[e.i] * ty[i] - ty[e.i] * tx[i], tx[e.i] * tx[i] + ty[e.i] * ty[i]);
      const shortcut = m.D - e.D > (e.path + Math.hypot(m.x - e.x, m.y - e.y)) * 1.03 + 4;
      const ranWide = Math.abs(turn) > .25 && turn * e.off < 0 && m.v >= e.v * .97; // outside of a corner, no speed lost
      gained = shortcut || ranWide;
    }
  }
  if (gained) {
    m.tl++; m.lapBad = true;
    // FP / Quali: only delete the lap – no time penalties or drive-throughs
    if (R.mode !== 'race') {
      fiaNote('FIA · TRACK LIMITS – warning · lap time deleted', 'warn');
    } else if (m.tl <= 2) {
      fiaNote('FIA · TRACK LIMITS – warning ' + m.tl + '/3 · lap time deleted', 'warn');
    } else if (m.tl == 3) {
      fiaNote('FIA · BLACK & WHITE FLAG – next breach = +5s', 'warn');
    } else if (R.t > (m.pcd || 0)) {
      m.pcd = R.t + 4;
      if (m.tl === 4) issueTimePen(m, 5, 'track limits');
      else if (m.tl === 5) issueTimePen(m, 10, 'track limits');
      else issueDT(m, 'repeated track limits');
    }
  }

  tickSectors(m);

  // Lap times: first crossing of S/F after the start is the beginning of lap 1 timing, not a completed lap
  const lp = Math.max(0, Math.floor(Math.max(0, m.D) / L));
  if (lp > m.lp0) {
    m.lp0 = lp;
    if (lp >= 1 && m.crossedStart) {
      m.last = R.t - m.ls;
      m.ls = R.t;
      const wasBad = !!m.lapBad;
      if (!wasBad) m.best = m.best ? Math.min(m.best, m.last) : m.last;
      m.lapBad = false;
      // close sector 3 timing if needed
      m.secLast = (m.secT || [0, 0, 0]).slice();
      m.secI = 0;
      m.secClock = R.t;
      if (R.mode !== 'race') {
        const entry = {
          t: m.last, tyre: m.t, bad: wasBad,
          sec: (m.secLast || [0, 0, 0]).slice(),
          n: (m.lapLog ? m.lapLog.length : 0) + 1
        };
        if (!m.lapLog) m.lapLog = [];
        m.lapLog.push(entry);
        if (m.lapLog.length > 12) m.lapLog.shift();
        m.engTip = engFeedback(m, entry);
        eng(et('pre') + m.engTip);
      }
      // Unserved pit penalties → time added after deadline
      const pending = (m.dtPen || 0) + (m.sgPen || 0);
      if (pending > 0 && m.dtBy > 0 && lp >= m.dtBy && !m.inPit) { // not while you are in the pits serving it
        m.pen = (m.pen || 0) + 20 * pending;
        tlNote('+' + (20 * pending) + 's – pit penalty not served in time');
        m.dtPen = 0; m.sgPen = 0; m.dtBy = 0; m.servingSG = false; m.servingDT = false;
      }
    } else {
      m.ls = R.t;
      m.secClock = R.t;
      m.secI = 0;
    }
  }

  if (R.mode === 'race' && !m.fin && m.D >= R.laps * L) {
    // Unserved time penalties add to finishing time (FIA-style)
    if (m.timePen > 0) {
      m.pen = (m.pen || 0) + m.timePen;
      tlNote('+' + m.timePen + 's added at finish (unserved time penalty)');
      m.timePen = 0;
    }
    m.fin = R.t;
    R.end = R.t + 2.5;
    Audio.sfx('finish');
  }

  // Engine sound
  const throttle = !!(k.up && ok);
  const rpmBoost = (m.drs ? 1.15 : 1) * (ersBoost > 1 ? 1.1 : 1);
  Audio.setEngine(m.v, throttle, rpmBoost);
}

function formationLap(dt) {
  const pace = Math.min(240, Math.max(180, VT * 0.62));
  let complete = true;
  for (const c of R.cars) {
    if (c.formed) continue;
    const targetD = -c.gridPos * 40;
    const progress = Math.max(0, Math.min(1, (c.D - (targetD - L)) / L));
    const weavePhase = progress * Math.PI * 8;
    const weave = Math.sin(weavePhase) * Math.sin(progress * Math.PI);
    const along = ((c.D % L) + L) % L;
    const i = Math.floor(along / step) % N;
    const cornerLoad = Math.max(0, (VT - V[i]) / VT);
    c.D = Math.min(targetD, c.D + pace * dt);
    c.v = c.D >= targetD ? 0 : pace;
    c.off = c.formationBaseOff + weave * 22;
    heatTyre(c, dt, pace, cornerLoad * 120 + Math.abs(Math.cos(weavePhase) * 22), cornerLoad > 0.15, true, false,
             0.85 * (0.45 + 0.55 * Math.abs(Math.cos(weavePhase))) * Math.min(1, 3 * Math.sin(progress * Math.PI)));
    if (c.D >= targetD) {
      c.D = targetD;
      c.v = 0;
      c.off = c.formationBaseOff;
      c.formed = true;
    } else {
      complete = false;
    }
    [c.x, c.y, c.a] = at(c.D, c.off);
  }
  if (complete) R.formation = false;
}
