
// ── Short onboard-style replay buffer (used on red flag) ──────
const REPLAY_MAX = 90; // ~3s at 30fps samples
function pushReplayFrame() {
  if (!R || !R.go || R.flag === 4 || R.replay) return;
  if (!R.replayBuf) R.replayBuf = [];
  const snap = R.cars.map(c => ({
    code: c.code, x: c.x, y: c.y, a: c.a, off: c.off, D: c.D, v: c.v, col: c.col, me: !!c.me
  }));
  R.replayBuf.push({ t: R.t, camX: R.cx, camY: R.cy, cars: snap });
  if (R.replayBuf.length > REPLAY_MAX) R.replayBuf.shift();
}
function startRedFlagReplay() {
  if (!R || !R.replayBuf || R.replayBuf.length < 10) return;
  R.replay = {
    frames: R.replayBuf.slice(),
    i: 0,
    t: 1.8 // play for up to ~this many seconds of wall time scaled
  };
  R.replayBuf = [];
  tlNote('▶ Red flag – replaying the incident');
  if (typeof eng === 'function') eng((typeof et === 'function' ? et('pre') : 'Engineer: ') + 'Red flag. Replaying the incident.');
}
function tickReplay(dt) {
  if (!R || !R.replay) return false;
  const rp = R.replay;
  rp.i += Math.max(1, Math.floor(dt * 28));
  if (rp.i >= rp.frames.length) {
    R.replay = null;
    return false;
  }
  const f = rp.frames[Math.min(rp.i, rp.frames.length - 1)];
  R.cx = f.camX; R.cy = f.camY;
  // Ghost positions for render: stash on R.replayGhosts
  R.replayGhosts = f.cars;
  return true;
}

/* Main simulation update (AI, race control, collisions) */
// ── Update loop ──────────────────────────────────────────────

/** FP/Quali pit-lane traffic: gap to nearest car ahead along the pit lane (by pitT). */
function pitAheadGap(self) {
  if (!R || !R.cars) return 999;
  let best = 999;
  const myT = self.pitT || 0;
  for (const o of R.cars) {
    if (o === self || o.dnf || o.hidden) continue;
    if (!o.inPit || o.garage) continue;
    // still in garage animation counts as blocking the bay merge zone
    const oT = o.pitT != null ? o.pitT : (o.gF != null ? o.gF : -1);
    if (oT < 0) continue;
    let d = oT - myT;
    if (d <= 0.002) continue; // behind or alongside
    if (d < best) best = d;
  }
  return best;
}

/** True if the pit-lane merge zone in front of this garage is occupied. */
function pitExitBlocked(self) {
  if (!R || !R.cars) return false;
  const myBay = self.pitT != null ? self.pitT : (self.gF != null ? self.gF : 0.45);
  for (const o of R.cars) {
    if (o === self || o.dnf || o.hidden) continue;
    if (!o.inPit || o.garage) continue;
    // car currently pulling out of a nearby bay
    if (o.gU != null && o.gU < 1) {
      const bay = o.gF != null ? o.gF : 0.45;
      if (Math.abs(bay - myBay) < 0.06) return true;
    }
    const oT = o.pitT != null ? o.pitT : -1;
    if (oT < 0) continue;
    // someone in the fast/work lane right in front of our door
    if (oT >= myBay - 0.02 && oT <= myBay + 0.10) return true;
  }
  return false;
}

function upd(dt) {
  if (R && R.replay) {
    if (tickReplay(dt)) return; // freeze sim while incident replay plays
  }
  if (R && R.flyover) {
    updateFlyover(dt);
    // Hold the field still during the flyover
    return;
  }
  if (!R.go) {
    if (R.formation && !R.tyreSel) {
      formationLap(dt);
    } else if (R.formation) {
      R.lt = 0;
    } else {
      R.lt += dt;
      if (R.tyreSel) R.lt = 0;   // lights wait until you've picked your tyres
      if (!R.startSfx && R.lt > 0.2) {
        R.startSfx = true;
        Audio.sfx('start');
      }
      if (R.lt > R.goT) {
        R.go = true;
        if (!R.goSfx) {
          R.goSfx = true;
          Audio.sfx('go');
        }
      }
    }
  } else {
    R.t += dt;
    if (R.noteT > 0) R.noteT -= dt;
    updateWeather(dt);
    engineerTick(dt);

    // Practice / Quali session clock
    if (R.mode !== 'race' && R.sessT > 0) {
      R.sessT -= dt;
      if (R.sessT <= 0) {
        R.sessT = 0;
        if (!R.shown) sessionResults();
      }
    }

    // ── Flag / Safety Car state machine ──────────────────────
    if (R.flag === 4) {
      // RED FLAG procedure:
      //  redPhase: 'stop' → cars slow & head to pits
      //            'pits' → everyone in pit lane / held
      //            then restart in race order from pit exit
      if (!R.redPhase) {
        R.redPhase = 'stop';
        startRedFlagReplay();
      }
      R.redT -= dt;

      if (R.redPhase === 'stop') {
        // Force all active cars toward pit entry / into pits
        for (const c of R.cars) {
          if (c.dnf || c.fin) continue;
          if (!c.me) {
            // AI: drive to pit entry then into pits
            if (!c.redInPit) {
              c.pit = 1;
              // slow them hard
              c.v = Math.min(c.v, 80);
              const s = (c.D % L + L) % L;
              const j = Math.floor(s / step) % N;
              const jRel = j > N / 2 ? j - N : j;
              if (jRel < 0 && jRel >= -40) {
                c.redInPit = true;
                c.v = 0;
                c.hold = 99;
              }
            }
          }
        }
        // Player is guided by speed limit; after a few seconds move to pits phase
        if (R.redT < (R.redTotal || 12) - 5) {
          R.redPhase = 'pits';
          // Put player in pit if not already
          if (!R.me.inPit && !R.me.fin && !R.me.dnf) {
            enterPit();
            R.me.pitStopped = true;
            R.me.hold = 99;
          }
          for (const c of R.cars) {
            if (c.me || c.dnf || c.fin) continue;
            c.redInPit = true;
            c.v = 0;
            c.hold = 99;
            c.pit = 2;
          }
        }
      }

      if (R.redT <= 0) {
        // RESTART: line cars up in current race order at pit exit spacing
        const order = R.cars.filter(c => !c.dnf && !c.fin).sort((a, b) => b.D - a.D);
        const baseD = Math.floor(R.me.D / L) * L + 50 * step; // restart near pit exit, same lap
        order.forEach((c, i) => {
          c.D = baseD - i * 55;
          c.off = i % 2 ? 40 : -40;
          c.lane = c.off;
          c.v = 0;
          c.hold = 0;
          c.pit = 0;
          c.redInPit = false;
          c.dmg = Math.max(0, (c.dmg || 0) * 0.35); c.punc = 0; // partial repair under red
          c.w = Math.min(c.w, 40);
          [c.x, c.y, c.a] = at(c.D, c.off);
        });
        // Player out of pit
        const m = R.me;
        m.inPit = false;
        m.pitStopped = false;
        m.pitT = 0;
        m.vx = 0; m.vy = 0;
        m.v = 0;
        m.dmg = Math.max(0, m.dmg * 0.35); m.punc = 0; m.dz = m.dz.map(v => v * .35);
        m.w = Math.min(m.w, 40);
        const rank = order.indexOf(m);
        if (rank >= 0) {
          m.D = baseD - rank * 28;
          m.off = rank % 2 ? 20 : -20;
          [m.x, m.y, m.a] = at(m.D, m.off);
          m.pi = Math.floor(((m.D % L + L) % L) / step) % N;
          m.prev = m.pi;
        }

        R.flag = 3; // green
        R.sc = 0;
        R.scPhase = null;
        R.redPhase = null;
        R.inc = R.t + 140 + Math.random() * 120; // next incident rare
      }
    } else if (R.scPhase === 'vsc') {
      // Virtual Safety Car – delta limit, no car on track; ends when marshals finish
      R.vscT = (R.vscT || 12) - dt;
      if (DEBRIS.length) {
        for (let k = DEBRIS.length - 1; k >= 0; k--) {
          if (DEBRIS[k].onTrack) {
            DEBRIS[k].life -= dt * 3;
            if (Math.random() < 0.55 * dt) DEBRIS[k].onTrack = false;
          }
        }
      }
      const debrisLeft = DEBRIS.filter(d => d.onTrack).length;
      if (R.vscT <= 0 || (debrisLeft === 0 && R.vscT < 4)) {
        R.scPhase = null;
        R.sc = 0;
        R.flag = 3;
        R.noDrsT = R.t + 20;
        R.inc = R.t + 100 + Math.random() * 90;
        for (const d of DEBRIS) if (d.onTrack) { d.onTrack = false; d.life = Math.min(d.life, 3); }
        tlNote('🟢 VSC ENDING – green flag, racing resumes');
      }
    } else if (R.scPhase === 'yellow') {
      // Yellow first – field slows, marshals clear; then SC is waved out of the pits
      R.yellowT -= dt;
      if (R.yellowT <= 0) {
        R.scPhase = 'pit';
        R.scPitT = 0;
        R.flag = 2;
        R.sc = 1;
        const p0 = pitAt(0);
        R.scX = p0[0]; R.scY = p0[1]; R.scA = p0[2];
        R.scD = PN * step;
        // Duration = marshal clean-up time (debris / incident), not a forced extra lap
        const debrisOn = DEBRIS.filter(d => d.onTrack).length;
        R.scT = 9 + Math.min(12, debrisOn * 1.2) + Math.random() * 5; // ~9–26s
        R.scCatch = true;
        R.scGone = false; R.scIn = false; R.scPitOut = false;
        R.scWaitExt = 0; // how many times we've extended for bunching
        tlNote('SAFETY CAR deployed – leaving the pit lane');
      }
    } else if (R.scPhase === 'pit') {
      // SC rolls down the pit lane (~80 km/h) then waits at pit exit for the leader
      R.scPitT = Math.min(1, R.scPitT + dt * 120 / PLEN);
      if (R.scPitT >= 1) {
        const ld = R.o.find(c => !c.dnf && !c.fin) || R.me;
        const dist = (((PN * step - ld.D) % L) + L) % L;
        const pp = pitAt(1); R.scX = pp[0]; R.scY = pp[1]; R.scA = pp[2];
        // Pull out just ahead of the leader once they're close
        if (dist < 700 || dist > L - 200) {
          R.scPhase = 'track';
          R.scD = ld.D + Math.min(320, Math.max(180, dist < 700 ? dist : 220));
          R.scV = 55 * GAME_SPEED_FACTOR;
          R.scCatch = true;
          const [ex, ey, ea] = at(R.scD, 0);
          R.scX = ex; R.scY = ey; R.scA = ea;
          tlNote('SAFETY CAR ahead of the leader – no overtaking, form up');
        }
      } else {
        const p = pitAt(R.scPitT);
        R.scX = p[0]; R.scY = p[1]; R.scA = p[2];
      }
    } else if (R.scPhase === 'track' || R.sc) {
      // SC on track: slow, steady pace; field packs up behind
      const ld = R.o.find(c => !c.dnf && !c.fin) || R.me;
      if (!R.scGone) {
        // Target SC pace ~120–140 game units (well below race speed). Faster only when "SC in this lap".
        const target = (R.scIn ? 185 : 125) * GAME_SPEED_FACTOR;
        if (R.scV < target) R.scV = Math.min(target, R.scV + 35 * GAME_SPEED_FACTOR * dt);
        else R.scV = Math.max(target, R.scV - 25 * GAME_SPEED_FACTOR * dt);
        // If the leader is catching the SC, hold or slightly lift to stay ahead
        const gap = R.scD - ld.D;
        if (!R.scIn && gap < 90) R.scV = Math.min(R.scV, ld.v * 0.95 + 15 * GAME_SPEED_FACTOR);
        if (!R.scIn && gap > 400) R.scV = Math.min(target + 20 * GAME_SPEED_FACTOR, R.scV + 15 * GAME_SPEED_FACTOR * dt); // don't get lost up the road
        R.scD += R.scV * dt;

        if (R.scCatch && gap > 100) {
          R.scCatch = false;
          tlNote('SAFETY CAR controls the field – stay in single file');
        }
        // Marshals clean faster while SC is out
        if (DEBRIS.length) {
          for (let k = DEBRIS.length - 1; k >= 0; k--) {
            if (DEBRIS[k].onTrack) {
              DEBRIS[k].life -= dt * 2.5;
              if (Math.random() < 0.5 * dt) DEBRIS[k].onTrack = false;
            }
          }
        }
        if (!R.scCatch && !R.scIn) {
          R.scT -= dt;
          const tail = R.o.filter(c => !c.dnf && !c.fin);
          const spread = tail.length > 1 ? tail[0].D - tail[Math.min(9, tail.length - 1)].D : 0;
          const debrisLeft = DEBRIS.filter(d => d.onTrack).length;
          // SC in when clean-up timer is done. Only one short wait if the pack is still very spread.
          if (R.scT <= 0) {
            if (spread < L * 0.7 || debrisLeft === 0 || (R.scWaitExt || 0) >= 1) {
              R.scIn = true;
              tlNote('SAFETY CAR IN THIS LAP – hold formation to the line');
            } else {
              R.scWaitExt = (R.scWaitExt || 0) + 1;
              R.scT = 5; // one short extension only – no forced extra full lap
            }
          }
        }
        const sm = (R.scD % L + L) % L, ent = (N - PN) * step;
        if (R.scIn && sm >= ent && sm < ent + step * 8) {
          R.scGone = true; R.scPitOut = true; R.scPitT = 0;
          // Green at the *leader's* next start/finish – not a full extra lap from SC position
          const along = ((ld.D % L) + L) % L;
          R.restartD = ld.D + (L - along) + 2; // next S/F for the leader
          // If leader is already very close to the line, green almost immediately
          if (along > L * 0.92) R.restartD = ld.D + (L - along) + 2;
          tlNote('SC in the pits – green when the leader crosses the line');
        }
        const [sx, sy, sa] = at(R.scD, 0);
        R.scX = sx; R.scY = sy; R.scA = sa;
      } else {
        if (R.scPitOut) {
          R.scPitT += dt * 140 / PLEN;
          if (R.scPitT >= 1) R.scPitOut = false;
          else { const pp = pitAt(R.scPitT); R.scX = pp[0]; R.scY = pp[1]; R.scA = pp[2]; }
        }
        if (ld.D >= R.restartD) {
          R.sc = 0; R.scPhase = null; R.scGone = false; R.scIn = false;
          R.scPitOut = false; R.noDrsT = R.t + 25;
          R.flag = 3;
          R.inc = R.t + 130 + Math.random() * 100;
          // Finish clearing leftover on-track debris
          for (const d of DEBRIS) if (d.onTrack) { d.onTrack = false; d.life = Math.min(d.life, 4); }
          tlNote('🟢 GREEN FLAG – racing resumes');
        }
      }
    } else {
      if (R.flag === 3) {
        R.flag -= dt * 0.35; // short green-flag message
        if (R.flag < 0) R.flag = 0;
      }

      // ── Debris physics + local yellow / SC ──
      // Local yellow on the sector with debris if the zone is empty.
      // Full SC only if cars are already in / approaching that zone.
      {
        if (!R.localY) R.localY = []; // [{i, life}] track-sample centres of local yellows
        const clusters = Object.create(null); // sample index → count of on-line debris
        for (let k = DEBRIS.length - 1; k >= 0; k--) {
          const d = DEBRIS[k];
          d.life -= dt;
          if (d.life <= 0) { DEBRIS.splice(k, 1); continue; }
          if (!d.settled) {
            d.x += d.vx * dt; d.y += d.vy * dt;
            d.a += d.av * dt;
            d.vx *= Math.pow(0.15, dt); d.vy *= Math.pow(0.15, dt); d.av *= Math.pow(0.2, dt);
            if (Math.hypot(d.vx, d.vy) < 8) { d.settled = true; d.vx = d.vy = d.av = 0; }
          }
          if (d.onTrack) {
            let best = 1e18, bi = 0;
            for (let i = 0; i < N; i += 3) {
              const q = (d.x - X[i]) * (d.x - X[i]) + (d.y - Y[i]) * (d.y - Y[i]);
              if (q < best) { best = q; bi = i; }
            }
            const off = Math.sqrt(best);
            if (off < W / 2 + 14) {
              d.si = bi;
              clusters[bi] = (clusters[bi] || 0) + 1;
            } else {
              d.onTrack = false;
              d.si = null;
            }
          }
        }

        // Merge nearby sample hits into zone centres
        const zoneIs = Object.keys(clusters).map(Number).filter(i => clusters[i] >= 2);
        zoneIs.sort((a, b) => a - b);
        const zones = [];
        for (const i of zoneIs) {
          const last = zones[zones.length - 1];
          if (last != null && Math.min((i - last + N) % N, (last - i + N) % N) < 18) continue;
          zones.push(i);
        }

        // Refresh local yellow list from active zones (no full-course flag yet)
        if (R.mode === 'race' && R.go && !R.sc && !R.scPhase && R.flag !== 1 && R.flag !== 4) {
          const nextLocal = [];
          let escalated = false;
          for (const zi of zones) {
            // Is anyone in / approaching this zone? (within ~0.12 lap ahead or 0.04 behind)
            let occupied = false;
            for (const c of R.cars) {
              if (c.dnf || c.fin || c.hidden) continue;
              const ci = Math.floor(((c.D % L + L) % L) / step) % N;
              const ahead = (zi - ci + N) % N;
              const behind = (ci - zi + N) % N;
              if (ahead < Math.floor(N * 0.12) || behind < Math.floor(N * 0.04)) {
                occupied = true;
                break;
              }
            }
            if (occupied && clusters[zi] >= 3 && R.t - (R._debSC || 0) > 18) {
              // Moderate debris → VSC; heavy pile → full SC
              const amt = clusters[zi];
              if (amt >= 7 || Math.random() < 0.35) startSC('Debris on track – SC incoming');
              else startVSC('Debris on track');
              escalated = true;
              break;
            }
            // Empty zone → local yellow only
            if (!occupied) {
              nextLocal.push({ i: zi, life: 12 });
              if (!(R._localNote && R.t - R._localNote < 8)) {
                R._localNote = R.t;
                tlNote('🟡 Local yellow – debris, zone clear');
              }
            }
          }
          if (!escalated) {
            // keep existing local yellows that still have debris, refresh life
            for (const z of R.localY) {
              if (zones.some(zi => Math.min((zi - z.i + N) % N, (z.i - zi + N) % N) < 20)) {
                z.life = Math.max(z.life, 8);
                if (!nextLocal.some(n => Math.min((n.i - z.i + N) % N, (z.i - n.i + N) % N) < 20))
                  nextLocal.push(z);
              }
            }
            R.localY = nextLocal;
          }
        } else {
          // Under SC/red/green-only: age out local yellows
          for (let k = (R.localY || []).length - 1; k >= 0; k--) {
            R.localY[k].life -= dt;
            if (R.localY[k].life <= 0) R.localY.splice(k, 1);
          }
        }

        // Age local yellows always
        for (let k = (R.localY || []).length - 1; k >= 0; k--) {
          R.localY[k].life -= dt * 0.15;
          if (R.localY[k].life <= 0) R.localY.splice(k, 1);
        }

        // Under SC / red, marshals clear on-track debris faster
        if ((R.sc || R.scPhase || R.flag === 4) && DEBRIS.length) {
          for (let k = DEBRIS.length - 1; k >= 0; k--) {
            if (DEBRIS[k].onTrack && Math.random() < 0.4 * dt) {
              DEBRIS[k].life = Math.min(DEBRIS[k].life, 2 + Math.random() * 3);
              DEBRIS[k].onTrack = false;
            }
          }
        }
        // Local yellow: slow clear while zone stays empty
        if ((R.localY || []).length && DEBRIS.length) {
          for (let k = DEBRIS.length - 1; k >= 0; k--) {
            if (DEBRIS[k].onTrack && Math.random() < 0.12 * dt) {
              DEBRIS[k].life = Math.min(DEBRIS[k].life, 5 + Math.random() * 4);
            }
          }
        }
      }

      // Trigger next incident (rare). Location decides flag:
      // car stopped ON TRACK → red flag; car in BARRIERS → safety car
      if (R.t > R.inc) {
        const p = R.cars.filter(c => !c.me && !c.dnf && !c.pit && !c.fin && c.D > 0);
        if (p.length) {
          const c = p[Math.random() * p.length | 0];
          // 30% on racing line (red), 70% in the wall (SC)
          const onTrack = Math.random() < 0.30;
          if (onTrack) {
            c.side = (Math.random() < 0.5 ? 1 : -1) * (8 + Math.random() * 18); // still on asphalt
            c.dmg = Math.max(c.dmg || 0, 85 + Math.random() * 15);
            retireCar(c, 'track');
            R.flag = 4;
            R.redPhase = 'stop';
            R.redTotal = 12 + Math.random() * 5;
            R.redT = R.redTotal;
            R.sc = 0;
            R.scPhase = null;
            tlNote('🔴 RED FLAG – ' + c.code + ' stopped on track');
          } else {
            c.side = (Math.random() < 0.5 ? 1 : -1) * (W / 2 + 20 + Math.random() * 25);
            c.dmg = Math.max(c.dmg || 0, 85 + Math.random() * 15);
            retireCar(c, 'barrier');
            if (Math.random() < 0.45) startSC(c.code + ' in the barriers – SC incoming');
            else startVSC(c.code + ' in the barriers');
          }
        }
        R.inc = R.t + 999; // only one spontaneous incident unless SC/red reschedules
      }
    }

    for (const c of R.cars) {
      if (c.me) continue;

      if (c.dnf) {
        c.drs = false;
        // Slow to a stop, drift toward incident side, then tow away
        c.v = Math.max(0, c.v - 280 * GAME_SPEED_FACTOR * GAME_SPEED_FACTOR * dt);
        if (c.side != null) {
          c.off += Math.max(-55 * GAME_SPEED_FACTOR * dt, Math.min(55 * GAME_SPEED_FACTOR * dt, c.side - c.off));
        }
        c.D += c.v * dt;
        [c.x, c.y, c.a] = at(c.D, c.off);
        c.towT = (c.towT == null ? 6 + Math.random() * 4 : c.towT) - dt;
        if (c.towT <= 0 && !c.towed) {
          c.towed = true;
          // Tow: slide further off and hide past the barrier
          c.off = (c.off >= 0 ? 1 : -1) * (W / 2 + WALL_OUT + 8 + Math.random() * 20);
          [c.x, c.y, c.a] = at(c.D, c.off);
          c.v = 0;
          tlNote('🚛 ' + c.code + ' being towed away');
        }
        // Fully removed from view after tow
        if (c.towed) {
          c.towHide = (c.towHide == null ? 2.5 : c.towHide) - dt;
          if (c.towHide <= 0) c.hidden = true;
        }
        continue;
      }

      // FP / Quali: wait in the garage, then roll down pit lane when released.
      // Do not leave the bay if the merge zone is occupied – hold and yield.
      if (c.garage) {
        c.v = 0;
        const p = garagePose(c.pitT || 0.45, 0);        // parked nose-in, tyres heating in the blankets
        c.x = p[0]; c.y = p[1]; c.a = p[2];
        heatTyre(c, dt, 0, 0, false, false, true);
        if (R.t >= (c.releaseAt || 0) && tyresReady(c)) {
          if (pitExitBlocked(c)) {
            // Wait for clear pit lane / teammate exit – stagger naturally
            c.releaseAt = R.t + 0.6 + Math.random() * 0.8;
          } else {
            c.garage = false;
            c.inPit = true;
            c.blanket = false;
            c.gF = c.pitT || 0.45; c.gU = 0;              // drive out of the garage
          }
        }
        continue;
      }

      if (c.inPit && R.mode !== 'race' && c.gU != null && c.gU < 1) {
        // Slow the exit roll if another car is already in the merge zone
        const blocked = pitExitBlocked(c);
        const exitRate = blocked ? GARAGE_EXIT_T * 1.85 : GARAGE_EXIT_T;
        c.gU = Math.min(1, c.gU + dt / exitRate);
        const p = garagePose(c.gF, c.gU);
        c.x = p[0]; c.y = p[1]; c.a = p[2];
        c.v = (blocked ? 16 : 34) * GAME_SPEED_FACTOR;
        if (c.gU >= 1) { c.pitT = c.gF + GARAGE_FWD / Math.max(1, PLEN); c.gU = null; c.pitLat = WORK_LAT; }
        continue;
      }

      if (c.inPit && R.mode !== 'race') {
        let speed = PIT_SPEED;
        // Keep a clear gap to the car ahead in the pit lane – no overlapping
        const gap = pitAheadGap(c);
        const minGap = 0.045; // ~ fraction of pit lane (~ spacing of one car + buffer)
        if (gap < minGap) {
          // Scale speed down hard when too close; full stop if almost touching
          const k = Math.max(0, gap / minGap);
          speed *= k * k * 0.85;
          if (gap < 0.018) speed = Math.min(speed, 12 * GAME_SPEED_FACTOR);
        } else if (gap < minGap * 1.8) {
          speed *= 0.55 + 0.45 * ((gap - minGap) / (minGap * 0.8));
        }
        c.pitT += dt * speed / PLEN;
        c.v = speed;
        if (c.pitT >= 1) {
          c.inPit = false;
          c.pitT = 0;
          c.D = PN * step + 20 + Math.random() * 80;
          c.off = PS * (W / 2 + 10);
          c.v = 70 * GAME_SPEED_FACTOR;
          [c.x, c.y, c.a] = at(c.D, c.off);
        } else {
          if (c.pitLat == null) c.pitLat = FAST_LAT;
          c.pitLat += Math.max(-30 * dt, Math.min(30 * dt, FAST_LAT - c.pitLat));   // leave the working lane, merge into the fast lane
          const p = pitLaneAt(c.pitT, c.pitLat);
          c.x = p[0]; c.y = p[1]; c.a = p[2];
        }
        continue;
      }

      if (c.hold > 0) {
        c.hold -= dt;
        c.v = 0;
        c.drs = false;
        if (c.hold <= 0) {
          // Pit strategy matches weather – never slicks in the rain, never inters/wets in the dry
          c.t = R.wxIdx === 2 ? 4
              : R.wxIdx === 1 ? (Math.random() < 0.2 ? 4 : 3)
              : (Math.random() * 3 | 0);
          c.w = 0; c.grain = 0; c.blister = 0; c.tyreT = pitTyreTemp(c.t); c.punc = 0; c.spin = 0; c.sa = 0;
          c.pl += [3, 5, 8, 5, 6][c.t] + (Math.random() * 2 | 0);
          if (c.pl > R.laps - 2) c.pl = 0;
        }
        continue;
      }

      const s = (c.D % L + L) % L;
      const i = Math.floor(s / step) % N;
      const j = i > N / 2 ? i - N : i;
      const lap = Math.floor(c.D / L);

      // Damage slows AI (same idea as player); DNF at 85%+ damage
      if ((c.dmg || 0) >= 85 && !c.dnf && !c.fin) {
        const kind = Math.abs(c.off || 0) > W / 2 + 10 ? 'barrier' : 'track';
        retireCar(c, kind);
        tlNote('💥 ' + c.code + ' out – car too damaged');
        continue;
      }
      const dmgMul = 1 - 0.004 * (c.dmg || 0);
      // Base ideal from track envelope, then realistic corner look-ahead (ai.js)
      let baseIdeal = V[i] * c.skill * TYR[c.t].p * tfc(c.w, c.t) * tyreGrip(c.tyreT || 90, c.t, c) * R.weather.grip * dmgMul * Math.sqrt(massK(c));
      baseIdeal *= R.adapt * DIFFS[AI_DIFF].pace;
      baseIdeal *= c.lapF || 1;
      const corner = (typeof aiCornerTarget === 'function') ? aiCornerTarget(c, i, baseIdeal) : null;
      let t = corner ? corner.speed : baseIdeal;
      // AI ERS: deploy when attacking, defending a close gap, or on long straights with battery left
      if (c.ers == null) c.ers = 100;
      const straight = V[i] > (V[(i + N - 4) % N] * 0.98) && V[i] > 260 && !(c._cornerPhase === 'entry' || c._cornerPhase === 'mid');
      const wantErs = !c.pit && c.ers > 8 && !(R.sc || R.scPhase || R.flag) && (
        (c.atkSide && c.ers > 15) || (straight && c.ers > 25) || ((c.defOff != null) && c.ers > 30 && Math.random() < 0.4)
      );
      if (wantErs) {
        c.ersOn = true;
        t *= 1.10;
        c.ers = Math.max(0, c.ers - 16 * dt);
      } else {
        c.ersOn = false;
        c.ers = Math.min(100, c.ers + ((R.sc || R.scPhase) ? 10 : 3.5) * dt);
      }
      // Lock-ups: only very brave + inconsistent drivers who are still way over the planned speed in a heavy brake zone
      {
        const shed = Math.max(0, (V[i] - V[(i + 6) % N]) / Math.max(1, V[i]));
        const bk = c.brk || 0;
        if (bk > 0.5 && shed > 0.22 && c.v > t * 1.12 && !(c.spin > 0) && !c.punc &&
            Math.random() < 0.003 * bk * (1 - (c.cons == null ? .8 : c.cons)) * (R.wxIdx ? 2 : 1) * dt) {
          c.spin = .7 + Math.random() * .9; c.spinDir = Math.random() < .5 ? -1 : 1; c.sa = 0;
        }
      }
      // Manage pace for tyre temp before applying speed
      if ((c.tyreT || 90) > TWIN[c.t][1] + 4) t *= 0.94;
      if ((c.tyreT || 90) < TWIN[c.t][0] - 8) t *= 0.9;
      const sl = slip(c.t);
      t *= 1 - .18 * sl;
      if (c.punc) t *= .55;
      else if (!c.pit && Math.random() < (c.w > 90 ? .01 * (c.w - 90) / 10 : 0) * dt) punct(c);
      if (c.spin > 0) {
        c.spin -= dt; c.sa += (c.spinDir || 1) * (5 + 4 * Math.min(1, c.spin)) * GAME_SPEED_FACTOR * dt; t = Math.min(t, 40 * GAME_SPEED_FACTOR);
        if (R.t - R.skT > .04) { R.skT = R.t; R.skids.push([c.x, c.y, c.a]); if (R.skids.length > 700) R.skids.shift(); }
        if (c.spin <= 0) c.sa = 0;
      } else if (sl && !c.pit && c.v > 150 * GAME_SPEED_FACTOR && V[i] < 300 * GAME_SPEED_FACTOR && Math.random() < sl * .02 * dt) { c.spin = 1.1 + Math.random(); c.spinDir = Math.random() < .5 ? -1 : 1; c.sa = 0; }
      if (!(c.spin > 0)) {   // rain: occasional aquaplaning drift (brief speed loss, nose wobbles, car slides wide)
        if (R.wxIdx >= 1 && !c.pit && c.v > 140 * GAME_SPEED_FACTOR && !(c.drift > 0) && !(R.sc || R.scPhase) &&
            Math.random() < R.wxIdx * 0.012 * (1 + 3 * sl) * (1 - 0.6 * (c.cons == null ? 0.8 : c.cons)) * dt) {
          c.drift = 1.2; c.driftDir = Math.random() < 0.5 ? -1 : 1;
        }
        if (c.drift > 0) {
          c.drift -= dt; t *= 0.9;
          c.sa = c.driftDir * 0.32 * Math.sin(Math.PI * Math.max(0, c.drift) / 1.2);
          c.off = Math.max(-W / 2 - 4, Math.min(W / 2 + 4, c.off + c.driftDir * 16 * GAME_SPEED_FACTOR * dt));
        } else c.sa = 0;
      }
      const tFree = t; // speed with no flag or traffic
      if (R.flag === 4) {
        t = 0; // red flag – stop
      } else if (R.scPhase === 'vsc') {
        t = Math.min(t, 195 * GAME_SPEED_FACTOR); // VSC delta
      } else if (R.flag === 1 || R.scPhase === 'yellow') {
        t = Math.min(t, 150 * GAME_SPEED_FACTOR);
      } else if (R.sc || R.scPhase === 'track' || R.scPhase === 'pit') {
        // before the SC is out the field runs a 'delta' pace; cars far behind the queue may hurry up to close the gap
      const aa = ahead(c);
      t = Math.min(t, (R.scPhase === 'pit' ? 260 : aa && aa.D - c.D > 450 && aa.D - c.D < L * .8 ? 260 : 155) * GAME_SPEED_FACTOR);
      } else if (inLocalYellow(i)) {
        t = Math.min(t, 210 * GAME_SPEED_FACTOR); // local yellow – lift through the debris sector
      }
      const noPass = R.flag !== 4 && (R.flag === 1 || R.sc || R.scPhase || inLocalYellow(i));
      if (noPass && !c.pit) {
        const a = ahead(c);
        if (a) {
          const gp = a.D - c.D, dg = R.flag === 1 ? 130 : 80;
          if (gp < 400) t = Math.min(t, Math.max(0, a.v + (gp - dg) * 1.2 * GAME_SPEED_FACTOR));
        }
      }
      if (c.pl && !c.pit && lap == c.pl - 1 && j < 0 && j >= -(PN - 10)) {
        c.pit = 1;
        c.jBox = Math.round(-PN + teamBoxFrac(c.team != null ? c.team : 0) * (PPx.length - 1));   // stop at OUR team's box
        c.laneL = FAST_LAT;                                                                       // arrive in the fast lane
      }
      if (c.pit == 1 && c.jBox != null && j >= c.jBox) { c.hold = 2.5; c.pit = 2; c.v = 0; c.lp = lap; continue; }
      c.lp = lap;

      if (c.pit) {
        c.drs = false;
        t = Math.min(t, PIT_SPEED); c.v = Math.min(c.v, PIT_SPEED);
        if (c.pit == 1 && c.jBox != null) t = Math.min(t, Math.max(18 * GAME_SPEED_FACTOR, Math.sqrt(520 * Math.max(0, (c.jBox - j) * step))));
        if (!(c.hold > 0)) { t = pitQueue(c, t); c.v = Math.min(c.v, t); }
        // Two lanes: fast lane to drive through, working lane to stop at the box, back to the fast lane to leave
        const wantWork = (c.pit == 1 && c.jBox != null && j >= c.jBox - 6) || (c.pit == 2 && c.hold > 0);
        if (c.laneL == null) c.laneL = FAST_LAT;
        c.laneL += Math.max(-30 * dt, Math.min(30 * dt, (wantWork ? WORK_LAT : FAST_LAT) - c.laneL));
        const base = pOff(j), fade = Math.min(1, Math.abs(base) / (W / 2 + 62));
        const offT = base + PS * c.laneL * fade;
        c.off += Math.max(-140 * dt, Math.min(140 * dt, offT - c.off));
        if (c.pit == 2 && j >= PN - 10) c.pit = 0;
      } else {
        // Racing line from realistic corner model (outside → apex → outside)
        // with a small stable personal bias already baked into corner.off
        {
          const edge = W / 2 - 14;
          if (corner && corner.off != null) {
            c.lane = Math.max(-edge, Math.min(edge, corner.off));
          } else {
            const cons = c.cons == null ? 0.8 : c.cons;
            c.lane = Math.max(-edge, Math.min(edge, RLINE[i] * (0.55 + 0.45 * cons)));
          }
          // Occasional minor line tweak over a stint (not every corner)
          if (c.lineStyleT == null) c.lineStyleT = 30 + Math.random() * 40;
          c.lineStyleT -= dt;
          if (c.lineStyleT <= 0) {
            c.lineBias = Math.max(-0.55, Math.min(0.55, (c.lineBias || 0) + (Math.random() - 0.5) * 0.2));
            c.lineStyleT = 25 + Math.random() * 45;
          }
        }
        // Hold the line more tightly mid-corner; allow freer movement on straights / defence
        const phaseHold = c._cornerPhase === 'mid' ? 0.92 : c._cornerPhase === 'entry' ? 0.85 : 1;
        c.tOff = noPass ? c.lane * 0.5 : c.lane * phaseHold + (c.lane * (1 - phaseHold));
        // Racecraft: attack / defend / slipstream / DRS (js/ai.js) – replaces the old
        // 'trail the car ahead at 96 % speed' rule that stopped AI cars from ever overtaking.
        if (!noPass) t = aiRacecraft(c, t, i, dt);
        else c.drs = false;   // no DRS under SC / yellow
        t = aiSpace(c, t, dt, tFree);
        // Avoid the player while sharing the racing line / close alongside.
        // If the player is off-track / gravel, AI keep racing — do not park behind them.
        const me = R.me;
        if (me && !me.dnf && !me.inPit && !c.me) {
          const playerOnTrack = Math.abs(me.off || 0) < W / 2 + 12;
          const gapMe = me.D - c.D;
          const lat = Math.abs((me.off || 0) - (c.off || 0));
          // The player is an ordinary car for aiRacecraft (attack / defend / gap keeping), so this block is
          // only a safety net: never run up the player's gearbox on the SAME line. A car on another line
          // (lat >= 20) is free to race and pass – the old cap (lat < 50) glued AI to the player forever.
          if (playerOnTrack && gapMe > 0 && gapMe < 100 && lat < 20) {
            if (me.v < c.v - 12 * GAME_SPEED_FACTOR || gapMe < 60) t = Math.min(t, Math.max(55 * GAME_SPEED_FACTOR, me.v + gapMe * 1.15 * GAME_SPEED_FACTOR));
          }
          // Side-by-side with player: actively create lateral space
          if (playerOnTrack && Math.abs(gapMe) < 28 && lat < 12) {
            const prefer = (c.off || 0) >= (me.off || 0) ? 1 : -1;
            c.tOff = Math.max(-W / 2 + 10, Math.min(W / 2 - 10, (c.off || 0) + prefer * 14));
          }
        }
        // Smooth lateral motion: ease toward the target line with limited sideways acceleration.
        // Mid-corner: reduce authority so they hold the apex instead of darting.
        // Straights / defence: allow quicker moves for racecraft.
        const phase = c._cornerPhase || 'straight';
        const latScale = phase === 'mid' ? 0.55 : phase === 'entry' ? 0.72 : phase === 'exit' ? 0.85 : 1.0;
        const latMax = Math.min(72 * GAME_SPEED_FACTOR * latScale, Math.max(10 * GAME_SPEED_FACTOR, c.v * 0.22 * latScale));
        const err = c.tOff - c.off;
        const ACC = (phase === 'mid' ? 70 : phase === 'entry' ? 85 : 100) * GAME_SPEED_FACTOR * GAME_SPEED_FACTOR;
        const lim = Math.min(latMax, Math.sqrt(2 * ACC * Math.abs(err)) + 1);
        const want = Math.max(-lim, Math.min(lim, err * (phase === 'mid' ? 1.6 : 2.2) * GAME_SPEED_FACTOR));
        c.latV = (c.latV || 0) + Math.max(-ACC * dt, Math.min(ACC * dt, want - (c.latV || 0)));
        c.off += c.latV * dt;
      }

      const prevV = c.v;
      // Asymmetric accel / brake so corner entry is a smooth lift→brake, exit is progressive throttle
      // (matches real racing games rather than a single hard clamp toward V[i])
      const phase = c._cornerPhase || 'straight';
      let accelCap = (c.drs ? 300 : 250) * GAME_SPEED_FACTOR;
      c._acc = (c._acc ?? 1) + ((phase === 'exit' ? .88 : phase === 'mid' ? .55 : 1) - (c._acc ?? 1)) * Math.min(1, dt * 5);
      accelCap *= massK(c) * c._acc * (1.4 - .8 * Math.min(1, c.v / VT));          // build throttle gradually out of the corner
      let brakeCap = 580 * GAME_SPEED_FACTOR * GAME_SPEED_FACTOR;
      if (phase === 'entry') brakeCap = 640 * GAME_SPEED_FACTOR * GAME_SPEED_FACTOR;
      if (R.wxIdx === 1) brakeCap *= 0.85;
      if (R.wxIdx === 2) brakeCap *= 0.68;
      const dv = t - c.v;
      if (dv >= 0) c.v += Math.min(accelCap * dt, dv);
      else c.v += Math.max(-brakeCap * dt, dv);
      // Hard braking leaves black rubber on the track (all cars)
      const braking = prevV - c.v > 160 * GAME_SPEED_FACTOR * dt && c.v > 80 * GAME_SPEED_FACTOR && !c.pit && Math.abs(c.off || 0) < W / 2 + 8;
      const locking = prevV - c.v > 320 * GAME_SPEED_FACTOR * dt && c.v > 120 * GAME_SPEED_FACTOR;
      if ((braking || locking || (c.spin > 0)) && R.t - (c._skT || 0) > 0.04) {
        c._skT = R.t;
        R.skT = R.t;
        R.skids.push([c.x, c.y, c.a, R.t, 0]);
        if (R.skids.length > 2500) R.skids.shift();
      }
      const prevLap = Math.floor(Math.max(0, c.D) / L);
      c.D += c.v * dt / lineRatio(c);
      const newLap = Math.floor(Math.max(0, c.D) / L);
      if (newLap > prevLap) {
        if (prevLap >= 1) {
          // Approximate AI lap from average pace this lap
          const lt = L / Math.max(80, c.v * 0.92 + V[i] * 0.08);
          c.last = lt * (0.97 + Math.random() * 0.04);
          if (!c.best || c.last < c.best) c.best = c.last;
        }
        c.ls = R.t;
        c.lapF = 1 + (Math.random() - .5) * 0.06 * (1 - (c.cons == null ? .8 : c.cons));   // new lap, new pace form
      }
      {
        const trackWear = (R.ci != null && TRACK_WEAR[R.ci] != null) ? TRACK_WEAR[R.ci] : 1;
        c.w = Math.min(100, c.w + (140 / (TYR[c.t].life * L / 300)) * GAME_SPEED_FACTOR * dt * 1.4 * c.v / VT * R.weather.wear * ((R.sc || R.scPhase) ? .4 : 1) * trackWear);
      }
      {
        const cornerLoad = Math.max(0, (V[i] < VT * 0.75 ? (VT - V[i]) / VT : 0));
        heatTyre(c, dt, c.v, cornerLoad * 90, braking, c.v > 80 * GAME_SPEED_FACTOR, !!c.pit);
      }
      steer(c, dt);
      [c.x, c.y, c.a] = at(c.D, c.off);
      {   // nose points along the actual path (tangent + sideways drift), not just along the track
        const want = Math.max(-.5, Math.min(.5, Math.atan2(c.side_v || 0, Math.max(c.v, 30))));
        c.hd = (c.hd || 0) + (want - (c.hd || 0)) * Math.min(1, dt * 7);
        c.offPrev = c.off;
        c.a += c.hd;
      }
      c.a += c.sa || 0;
      {   // front-wheel angle for drawing: from the car's actual yaw rate
        let da = c.a - (c.pa == null ? c.a : c.pa);
        da = Math.atan2(Math.sin(da), Math.cos(da));
        const st2 = c.spin > 0 ? 0 : Math.atan(WB_EFF * (da / Math.max(dt, 1e-3)) / Math.max(c.v, 40));
        c.steer = (c.steer || 0) + (Math.max(-0.5, Math.min(0.5, st2)) - (c.steer || 0)) * Math.min(1, dt * 12);
        c.pa = c.a;
      }
      if (R.mode === 'race' && !c.fin && c.D >= R.laps * L) {
        if (c.timePen > 0) {
          c.pen = (c.pen || 0) + c.timePen;
          c.timePen = 0;
        }
        c.fin = R.t;
      }
    }

    // ── AI ↔ AI separation (track-space) ─────────────────────────
    // Cars live on (D, off). World pushes get overwritten every frame, so we
    // enforce minimum gaps on those two parameters and also slow the trailing car.
    {
      const lim = W / 2 + 4;
      const list = R.cars.filter(c => !c.me && !c.dnf && !c.hidden && !c.garage && !c.pit && !(c.hold > 0));
      // Sort by track distance so we can treat "ahead / behind" consistently
      list.sort((a, b) => b.D - a.D);

      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        for (let j = i + 1; j < list.length; j++) {
          const b = list[j]; // b is behind a (lower D)
          const dD = a.D - b.D;
          if (dD > 45) break; // further cars are sorted, so we can stop
          if (dD < 0.5) continue;

          const dOff = (a.off || 0) - (b.off || 0);
          const absOff = Math.abs(dOff);

          // Too close longitudinally and not far enough apart laterally
          if (dD < CAR_LEN * 0.95 && absOff < CAR_WID * 1.3) {
            // 1) Lateral push – stronger when almost on top of each other
            const need = CAR_WID * 1.15 - absOff;
            if (need > 0) {
              const dir = dOff >= 0 ? 1 : -1;
              // Prefer pushing the trailing car (b) more so the leader keeps its line
              const pushA = need * 0.25;
              const pushB = need * 0.7;
              a.off = Math.max(-lim, Math.min(lim, (a.off || 0) + dir * pushA));
              b.off = Math.max(-lim, Math.min(lim, (b.off || 0) - dir * pushB));
            }

            // 2) Longitudinal: slow the car behind when overlapping
            if (dD < CAR_LEN * 0.5 && absOff < CAR_WID * 0.9) {
              b.v = Math.min(b.v, a.v * 0.92 + dD * 0.8);
            }
            if (dD < CAR_LEN * 1.08 && absOff < CAR_WID * 0.8) {
              // Force a small gap along the track (nose-to-tail ≈ 0.2 car length)
              b.D = Math.max(b.D - 30 * dt, Math.min(b.D, a.D - CAR_LEN * 1.08));
              b.v = Math.min(b.v, a.v * 0.88);
            }
          }

          // Real heavy overlap → light damage (only occasionally so packs don't explode)
          if (dD < CAR_LEN * 0.4 && absOff < CAR_WID * 0.5 && R.t - (b.hitT || 0) > 0.8) {
            const hit = (CAR_LEN * 0.4 - dD) + (CAR_WID * 0.5 - absOff);
            if (hit > 8) {
              a.dmg = Math.min(100, (a.dmg || 0) + 0.9);
              b.dmg = Math.min(100, (b.dmg || 0) + 1.4);
              b.hitT = a.hitT = R.t;
            }
          }

          [a.x, a.y, a.a] = at(a.D, a.off);
          [b.x, b.y, b.a] = at(b.D, b.off);
        }
      }
    }

    drive(dt);
    trackPlayerPace(dt);
    R.adapt = aiPaceAdapt();
  }

  R.o = R.cars.slice().sort((a, b) => {
    if (R.mode !== 'race') {
      // Practice / Quali: order by best lap (no time = last)
      const ab = a.best || 1e9, bb = b.best || 1e9;
      if (ab !== bb) return ab - bb;
      return (b.D || 0) - (a.D || 0);
    }
    if (a.dnf && b.dnf) return (b.D || 0) - (a.D || 0);
    if (a.dnf) return 1;
    if (b.dnf) return -1;
    if (a.fin && b.fin) return (a.fin + (a.pen || 0)) - (b.fin + (b.pen || 0));
    if (a.fin) return -1;
    if (b.fin) return 1;
    return b.D - a.D;
  });
  R.o.forEach((c, i) => c.rk = i);

  // Lap / unlap messages relative to the race leader
  if (R.go && R.mode === 'race' && R.o.length > 1) {
    const leader = R.o[0];
    if (leader && !leader.dnf && !leader.fin) {
      for (const c of R.o) {
        if (c === leader || c.dnf || c.fin) continue;
        // How many full laps this car is behind the leader
        const lapsDown = Math.max(0, Math.floor((leader.D - c.D) / L + 0.001));
        const prev = c._lapsDown | 0;
        if (lapsDown === prev) continue;
        c._lapsDown = lapsDown;

        if (lapsDown > prev && lapsDown >= 1) {
          // Newly lapped (or put another lap down)
          if (leader.me) {
            tlNote('LAPPED ' + c.code + ' – they are +' + lapsDown + 'L');
          } else if (c.me) {
            tlNote('LAPPED by ' + leader.code + ' – you are +' + lapsDown + 'L');
          }
        } else if (lapsDown < prev) {
          // Unlapped under SC / catch-up – announce the recovery
          if (lapsDown === 0) {
            if (c.me) {
              tlNote(c.code + ' UNLAPPED – back on the lead lap');
            } else if (leader.me) {
              tlNote(c.code + ' unlapped himself – back on the lead lap');
            } else {
              tlNote(c.code + ' unlapped himself');
            }
          } else {
            // Still lapped, but gained a lap back
            if (c.me || leader.me) {
              tlNote(c.code + ' unlapped – now +' + lapsDown + 'L');
            }
          }
        }
      }
    }
  }

  if (R.end && R.t > R.end && !R.shown) results();
}
