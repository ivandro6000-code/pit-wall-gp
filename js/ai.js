/* AI driving – racecraft
 *
 *  1. Car ahead / car behind only (by track position in every session type)
 *  2. Defend once or twice (no weaving) / attack on the free side
 *  3. Slipstream + DRS; never ram – gap keeping ALWAYS applies, even while defending
 *  4. Personality: attack / defence / braking bravery / consistency  (see DRIVER_TRAITS in data.js)
 *  5. Light tyre save when leading
 */

function behindRacing(c) {
  if (R.mode !== 'race') return nearestOnTrack(c, -1, true);
  for (let k = c.rk + 1; k < R.o.length; k++) {
    const o = R.o[k];
    if (!o.pit && !(o.hold > 0) && !o.inPit && !o.dnf && !o.garage && !o.fin) return o;
  }
  return null;
}

/** Free lateral room on one side of ref (to the nearest car or the track edge) within maxDist along-track.
 *  `self` (the attacker) is never counted as an obstacle. */
function freeSide(ref, side, maxDist, self) {
  const edge = W / 2 - 8;
  let best = Math.max(0, side > 0 ? edge - (ref.off || 0) : edge + (ref.off || 0));
  for (const o of R.cars) {
    if (o === ref || o === self || o.dnf || o.hidden || o.garage || o.pit || o.hold > 0) continue;
    if (Math.abs(lapGap(o.D - ref.D)) > maxDist) continue;
    const dOff = (o.off || 0) - (ref.off || 0);
    if (side > 0 && dOff > 0) best = Math.min(best, dOff);
    if (side < 0 && dOff < 0) best = Math.min(best, -dOff);
  }
  return best;
}


/**
 * Racing room & priority (applies to every car, the player included as a neighbour).
 *  - The car whose nose is ahead has priority on its line; the car behind yields (moves away, or lifts if there is no room).
 *  - Nobody steers INTO a car that is alongside.
 *  - Max ~2 wide: when 3+ cars are abreast the rearmost one lifts and tucks in behind.
 * @returns {{t:number,tOff:number}}
 */
function racingRoom(c, t, tOff) {
  const lim = W / 2 - 12, cOff = c.off || 0;
  const ROOM = 24;                         // lateral centre-to-centre distance that counts as 'space'
  let abreast = 0, rear = true, grpV = 0;
  for (const o of R.cars) {
    if (o === c || o.dnf || o.hidden || o.garage || o.pit || o.hold > 0 || o.inPit) continue;
    const dD = lapGap(o.D - c.D);
    if (dD > 30 || dD < -30) continue;
    const dl = (o.off || 0) - cOff, adl = Math.abs(dl);
    if (adl > 56) continue;
    abreast++; grpV += o.v || 0;
    if (dD < -1.5) rear = false;           // someone in this group is further back than us
    if (adl >= ROOM + 6) continue;

    // never steer into a car that is alongside
    if (Math.abs(dD) < 22 && (tOff - cOff) * dl > 0) tOff = cOff;

    // priority: nose ahead wins, a dead heat goes to the better-placed car
    const theyHavePriority = dD > 1.5 || (Math.abs(dD) <= 1.5 && (o.rk != null && c.rk != null ? o.rk < c.rk : false));
    if (theyHavePriority && adl < ROOM) {
      const away = dl >= 0 ? -1 : 1;
      const want = cOff + away * (ROOM - adl + 3);
      if (Math.abs(want) <= lim + 2) tOff = Math.max(-lim, Math.min(lim, want));   // make room
      else t = Math.min(t, (o.v || t) * 0.92);                                     // no room → drop back
      if (Math.abs(dD) < 10) t = Math.min(t, (o.v || t) * 0.97 + 2);
    }
  }
  // 3+ wide → the rearmost car must not stay in the line-up
  if (abreast >= 2 && rear) t = Math.min(t, (grpV / abreast) * 0.93);
  return { t, tOff };
}

/** Is the lateral position `off` occupied by another car (not `skip`) just beside / ahead of c? */
function lineBlocked(c, off, skip) {
  for (const o of R.cars) {
    if (o === c || o === skip || o.dnf || o.hidden || o.garage || o.pit || o.hold > 0 || o.inPit) continue;
    const dD = lapGap(o.D - c.D);
    if (dD < -18 || dD > 36) continue;
    if (Math.abs((o.off || 0) - off) < 22) return true;
  }
  return false;
}

/**
 * Main racecraft.
 * @param {object} c  car
 * @param {number} t  unconstrained target speed
 * @param {number} i  track sample index
 * @param {number} dt
 * @returns {number} adjusted target speed
 */
function aiRacecraft(c, t, i, dt) {
  const lim = W / 2 - 12;
  const clamp = o => Math.max(-lim, Math.min(lim, o));
  const cOff = c.off || 0;

  if (c.atkT > 0) c.atkT -= dt;
  if (c.defT > 0) c.defT -= dt;
  c.drs = false;

  // Sticky targets: cars running nose-to-nose swap rank every frame, which used to flip the whole
  // attack/defence state each frame (side-to-side chatter, steering across the other car's nose).
  const keepTgt = (cur, fresh, dir) => {
    if (!cur || !fresh || cur === fresh || (cur.code && cur.code === fresh.code)) return fresh;
    if (cur.dnf || cur.pit || cur.inPit || cur.hold > 0 || cur.garage || cur.hidden) return fresh;
    const g = (cur.D - c.D) * dir;                       // + = still in the direction we are looking
    return g > -12 && g < 160 ? cur : fresh;
  };
  const a = c.tgtA = keepTgt(c.tgtA, ahead(c), 1);
  const b = c.tgtB = keepTgt(c.tgtB, behindRacing(c), -1);

  let tOff = c.lane || 0;
  let defending = false, defLine = 0;
  let attacking = false, atkLine = 0, gpA = 999;

  // ── Defence: cover the attacker's line, hold it into the corner (realistic blocking) ──
  // Strong defenders get more position switches and react sooner; weak ones leave gaps.
  if (b !== c.defTgt && !(b && c.defTgt && b.code && b.code === c.defTgt.code)) {
    c.defTgt = b; c.defMoves = 0; c.defOff = null;
  }
  if (b && Math.abs(b.off || 0) < W / 2 + 16) {
    const gapB = c.D - b.D;
    const closing = (b.v || 0) - (c.v || 0);
    const threatWindow = closing > 12 ? 140 : 95;   // react earlier when closing fast
    const maxMoves = 3 + Math.floor((c.def || 0.7) * 2); // 3–5 moves depending on defence skill
    if (gapB > 2 && gapB < threatWindow && b.v > c.v - 40) {
      // Prefer covering the attacker's CURRENT offset, then the inside for the next corner
      const a0 = (i + N - 3) % N, b0 = (i + 5) % N;
      const cr = (typeof tx !== 'undefined') ? (tx[a0] * ty[b0] - ty[a0] * tx[b0]) : 0;
      const insideSign = cr > 0 ? -1 : 1; // rough inside of upcoming bend
      const attackerOff = b.off || 0;
      // Re-cover when attacker switches sides or first engage
      const needMove = c.defOff == null || Math.abs(attackerOff - (c.defOff || 0)) > 14;
      if (c.defT <= 0 && (c.defMoves || 0) < maxMoves && needMove) {
        const strength = 0.72 + 0.28 * (c.def || 0.7); // high-def almost fully covers
        // Blend: cover attacker, with a bias to the inside of the next corner when close
        let cover = (c.lane || 0) + (attackerOff - (c.lane || 0)) * strength;
        if (gapB < 55 && Math.abs(cr) > 0.06) {
          cover = cover * 0.55 + (attackerOff * 0.25 + insideSign * 16 * strength) * 0.45;
        }
        c.defOff = clamp(cover);
        c.defMoves = (c.defMoves || 0) + 1;
        c.defT = 0.22 + (1 - (c.def || 0.7)) * 0.85; // better defenders react faster
      }
      if (c.defOff != null) {
        defending = true; defLine = c.defOff;
        // Slightly hold speed when defending hard (don't open the door by lifting early)
        t *= 1 + 0.018 * (c.def || 0.7);
      }
    } else if (gapB >= threatWindow) {
      c.defMoves = 0; c.defOff = null;
    }
  } else {
    c.defMoves = 0; c.defOff = null;
  }

  // ── Car ahead: slipstream / DRS / attack line / gap keeping ────────────
  if (a && a.D != null) {
    const gp = a.D - c.D;
    const aOff = a.off || 0;
    const lat = Math.abs(aOff - cOff);
    const foll = 1 + (1 - c.atk) * 0.6;                 // timid drivers keep more room
    gpA = gp;

    if (gp > -12 && gp < 150 && a.off != null && Math.abs(aOff) < W / 2 + 16) {
      const faster = t > a.v * 0.99;

      if (gp > 0 && gp < 130 && lat < 38) t *= 1 + 0.04 * (1 - gp / 130);

      // DRS (works while defending too)
      if (gp > 0 && gp < 105 && inDRSZone(i) && R.t >= (R.noDrsT || 18) &&
          !(R.sc || R.scPhase || R.flag === 1 || R.flag === 4) && R.wxIdx !== 2) {
        c.drs = true;
        t *= 1.11;
      }

      if (gp < 115 && (faster || gp < 65 || (gp < 12 && c.atkSide))) {
        attacking = true;
        const leftFree  = freeSide(a, -1, 60, c);
        const rightFree = freeSide(a,  1, 60, c);
        const bias = (1.6 - c.atk) * 5;
        // Hysteresis: stay on the chosen side unless the other is clearly better
        const keep = c.atkSide ? 8 : 0;
        let wantSide;
        if (c.atkSide === -1)      wantSide = rightFree > leftFree + bias + keep ? 1 : -1;
        else if (c.atkSide === 1)  wantSide = leftFree > rightFree + bias + keep ? -1 : 1;
        else                       wantSide = leftFree > rightFree + bias ? -1 : 1;

        // Already next to / nearly alongside → stay on the side we are on (never steer across the other car)
        if (gp < 45 && lat > 10) {
          const cur = cOff >= aOff ? 1 : -1;
          if (cur === 1 ? rightFree > 14 : leftFree > 14) wantSide = cur;
        }
        if (!c.atkSide) {
          c.atkSide = wantSide;
          c.atkT = 0.18 + (1 - c.atk) * 0.95;
        } else if (gp < 45 && lat > 10 && c.atkSide !== wantSide) {
          c.atkSide = wantSide;                          // fix a wrong side immediately when nose-to-nose
        } else if (c.atkT <= 0 && c.atkSide !== wantSide && lat > 17) {
          c.atkSide = wantSide;
          c.atkT = 0.55 + (1 - c.atk) * 0.45;
        }
        atkLine = clamp(aOff + c.atkSide * 24);

        if (gp < 46 && lat < 14) {
          t = Math.min(t, a.v * (0.92 + 0.06 * c.atk) + 4);          // wait for the gap
        } else if (gp < 50 && lat >= 15) {
          const edge = Math.max(0, c.atk - (a.def || 0.7) + 0.3);
          t *= 1 + 0.018 * edge + 0.01 * Math.max(0, c.brk || 0);    // brave drivers dive harder
          if (gp < 26 && faster) t *= 1 + 0.012 * c.atk;
        }
      } else if (gp >= 115) {
        c.atkSide = 0;
      }
    } else {
      c.atkSide = 0;
    }

    // Gap keeping – ALWAYS on, only for cars sharing the same line (a car alongside may pass)
    if (gp > 0 && lat < 17) {
      if (gp < 17 * foll) t = Math.min(t, a.v * 0.94);
      if (gp < 10 * foll) t = Math.min(t, a.v * 0.88);
    }
  } else {
    c.atkSide = 0;
  }

  // Don't commit to a passing line that another car already occupies – stay behind and wait for space
  if (attacking && a && lineBlocked(c, atkLine, a)) {
    attacking = false;
    t = Math.min(t, a.v * 0.98 + 2);
  }

  // ── Choose the line ──────────────────────────────────────────
  // An overtake in progress beats defending; otherwise cover the attacker behind.
  if (attacking && (!defending || gpA < 60)) tOff = atkLine;
  else if (defending) tOff = defLine;

  // ── Racing room / priority (never squeeze, never 3-4 wide) ─────
  const rr = racingRoom(c, t, tOff);
  t = rr.t; tOff = rr.tOff;

  // Tyre save when leading cleanly
  if (!a && c.rk === 0 && R.mode === 'race' && !(R.sc || R.scPhase || R.flag)) {
    const hot = (c.tyreT || 90) > (typeof TWIN !== 'undefined' ? TWIN[c.t][1] + 2 : 105);
    const worn = (c.w || 0) > 58;
    if (hot || worn) t *= 0.982;
  }

  // ── Aggressive moves: an eager AI may squeeze the player toward the edge – stewards punish it if the player is forced off ──
  const mp = R.me;
  if (mp && R.mode === 'race' && R.go && !mp.dnf && !mp.inPit && !mp.garage && !c.pit && !(R.sc || R.scPhase || R.flag)) {
    const dD = c.D - mp.D, lg = (mp.off || 0) - cOff;
    if (c.sqT > 0) {
      c.sqT -= dt;
      tOff = (mp.off || 0) - Math.sign(c.sqSide || 1) * CAR_WID * 0.7;     // move over onto the player
      if (Math.abs(mp.off || 0) > W / 2 + 1) c.sqHit = true;
      if (c.sqT <= 0 && c.sqHit) { issueTimePen(c, 5, c.code + ' forced a car off the track'); c.sqHit = false; }
    } else if (!(c.sqCD > R.t) && Math.abs(dD) < 26 && Math.abs(lg) > 10 && Math.abs(lg) < 45 && c.atk > 0.7 &&
               Math.random() < 0.06 * c.atk * dt) {
      c.sqT = 0.9; c.sqSide = Math.sign(lg) || 1; c.sqHit = false; c.sqCD = R.t + 30;
    }
  }

  // ── Mistakes: now and then an AI car runs wide / off the track ──
  if (R.mode === 'race' && R.go && !c.pit && !(R.sc || R.scPhase || R.flag)) {
    if (c.excT > 0) {
      c.excT -= dt;
      tOff = c.excSide * (W / 2 + 12);                                  // beyond the white line
      t = Math.min(t, Math.max(110 * GAME_SPEED_FACTOR, (V[i] || 200 * GAME_SPEED_FACTOR) * 0.5));
    } else {
      if (c.v > 120 && V[i] < 280 && !(c.spin > 0) && !(c.drift > 0) && !(c.excCD > R.t)) {
        const a0 = (i + N - 4) % N, b0 = (i + 4) % N;
        const cr = tx[a0] * ty[b0] - ty[a0] * tx[b0];
        const rate = 0.02 * (1.15 - (c.cons == null ? 0.8 : c.cons)) * (1 + Math.max(0, c.brk || 0)) * (R.wxIdx ? 2.5 : 1) * (1 + (c.w || 0) / 100);
        if (Math.abs(cr) > 0.08 && Math.random() < rate * dt) {
          c.excT = 1.6 + Math.random() * 1.2; c.excSide = -Math.sign(cr); c.excCD = R.t + 45;   // outside of the corner
          tlNote(c.code + ' runs wide!');
        }
      }
      if (Math.abs(c.off || 0) > W / 2 + 2) t = Math.min(t, 150);       // rejoining slowly
    }
  }

  c.tOff = tOff;
  return t;
}

// ── Realistic cornering (look-ahead braking + phase-aware line) ─
// Inspired by how modern racing games (F1 series, iRacing-style AI,
// Assetto Corsa) drive: read the track ahead, brake to a planned apex
// speed, trail a little on entry, open the radius on exit, and never
// snap laterally mid-corner.
//
// Returns { speed, off } – target speed and lateral offset for this frame.
function aiCornerTarget(c, i, baseSpeed) {
  const gs = GAME_SPEED_FACTOR;
  const bk = c.brk == null ? 0 : c.brk;          // bravery: + late brake, − early
  const cons = c.cons == null ? 0.8 : c.cons;    // consistency → cleaner line
  const edge = W / 2 - 14;

  // 1) Look-ahead: find the slowest ideal speed in the next ~1.6–2.2 s of track
  //    and the sample where it occurs (approx apex of the next problem).
  const lookSamples = Math.max(10, Math.min(48, Math.round(N * 0.07)));
  let minV = V[i], minAt = 0, sumV = 0;
  for (let k = 1; k <= lookSamples; k++) {
    const idx = (i + k) % N;
    const vv = V[idx];
    sumV += vv;
    if (vv < minV) { minV = vv; minAt = k; }
  }
  const avgAhead = sumV / lookSamples;
  const vNow = Math.max(40 * gs, c.v || baseSpeed);
  const distToMin = minAt * step;

  // Classify phase from curvature trend (V drops = entry, V rises = exit)
  const vBehind = V[(i + N - 6) % N];
  const vAhead3 = V[(i + 3) % N];
  const vAhead8 = V[(i + 8) % N];
  const isEntry = vAhead3 < V[i] * 0.97 || vAhead8 < V[i] * 0.94;
  const isExit  = V[i] < vBehind * 0.98 && vAhead8 > V[i] * 1.02;
  const isMid   = !isEntry && !isExit && V[i] < VT * 0.78;

  // 2) Planned apex speed – bravery moves the target a little
  //    (brave drivers carry more; cautious ones leave margin)
  let apexV = minV * (1 + 0.06 * bk) * (0.97 + 0.03 * cons);
  apexV = Math.max(70 * gs, Math.min(VT, apexV));

  // 3) Required deceleration to hit apexV by the slowest point
  //    a = (v² − u²) / (2s). Cap to realistic brake G so they don't dive-bomb.
  let target = baseSpeed;
  if (distToMin > step * 2 && vNow > apexV) {
    const needDec = (vNow * vNow - apexV * apexV) / (2 * Math.max(distToMin, step * 2));
    // Dry peak ~250–280 u/s² in this scale; wet less; brave allows slightly higher
    const maxDec = (230 + 40 * Math.max(0, bk)) * gs * gs * (R.wxIdx === 0 ? 1 : R.wxIdx === 1 ? 0.82 : 0.65);
    if (needDec > maxDec * 0.35) {
      // In the braking zone: target the speed we can still make if we brake now
      const reachable = Math.sqrt(Math.max(0, apexV * apexV + 2 * maxDec * distToMin));
      target = Math.min(baseSpeed, reachable);
      // Trail-brake: as we get close to the apex, ease off the hard target
      // so the car rotates instead of locking up and understeering wide
      if (minAt < 10) {
        const trail = minAt / 10;
        target = target * (0.55 + 0.45 * trail) + apexV * (0.45 * (1 - trail));
      }
    }
  }

  // 4) Exit: open throttle progressively – never jump from apex speed to full
  if (isExit) {
    const open = Math.min(1, (vAhead8 - V[i]) / Math.max(40 * gs, VT * 0.15));
    const exitTarget = V[i] * (0.92 + 0.10 * open) * (1 + 0.03 * Math.max(0, bk));
    target = Math.max(target, Math.min(baseSpeed, exitTarget));
  }

  // 5) Mid-corner: prioritise stability – hold near ideal, small margin
  if (isMid) {
    target = Math.min(target, V[i] * (0.96 + 0.03 * cons));
  }

  // 6) Smooth the target so speed doesn't oscillate sample-to-sample
  //    (this is what made corners look "strange" – V[i] alone is noisy)
  if (c._aiSpd == null) c._aiSpd = target;
  const maxRise = (isExit ? 220 : 140) * gs * gs;   // throttle build-up
  const maxDrop = (isEntry ? 320 : 200) * gs * gs;  // brake bite
  // dt is not passed here; approximate with a soft exponential toward target
  const blend = isEntry ? 0.22 : isExit ? 0.14 : 0.10;
  const f = Math.min(3, Math.max(.1, (R.t - (c._ct ?? R.t - 1 / 60)) * 60)); c._ct = R.t;
  let next = c._aiSpd + (target - c._aiSpd) * (1 - Math.pow(1 - blend, f));
  // Absolute rate caps relative to previous target
  next = Math.max(c._aiSpd - maxDrop * 0.05 * f / 3, Math.min(c._aiSpd + maxRise * 0.05 * f / 3, next));
  c._aiSpd = next;
  target = next;

  // 7) Phase-aware racing line (classic outside → apex → outside)
  //    RLINE already encodes this; we weight it by phase and personality.
  let line = (typeof RLINE !== 'undefined' && RLINE[i] != null) ? RLINE[i] : 0;
  // On entry, bias slightly more outside so the apex approach is clean
  if (isEntry) {
    const a0 = (i + N - 3) % N, b0 = (i + 6) % N;
    const cr = (typeof tx !== 'undefined') ? (tx[a0] * ty[b0] - ty[a0] * tx[b0]) : 0;
    const outside = cr > 0 ? -1 : 1; // opposite of apex side
    line = line * 0.85 + outside * edge * 0.12;
  }
  // Mid: commit to the geometric apex
  if (isMid) line *= 1.05;
  // Exit: open the radius (move toward outside) for traction
  if (isExit) {
    const a0 = (i + N - 2) % N, b0 = (i + 5) % N;
    const cr = (typeof tx !== 'undefined') ? (tx[a0] * ty[b0] - ty[a0] * tx[b0]) : 0;
    const outside = cr > 0 ? -1 : 1;
    line = line * 0.7 + outside * edge * 0.18;
  }

  // Personal bias (stable per driver) – subtle, not wild
  if (c.lineBias == null) {
    c.lineBias = ((c.atk || 0.7) - 0.55) * 0.55 + (Math.random() - 0.5) * 0.35;
    c.lineBias = Math.max(-0.55, Math.min(0.55, c.lineBias));
  }
  line += c.lineBias * edge * 0.10;
  // Consistency keeps them nearer the ideal line
  line *= 0.55 + 0.45 * cons;
  line = Math.max(-edge, Math.min(edge, line));

  // Store phase for other systems (defence prefers holding line mid-corner)
  c._cornerPhase = isEntry ? 'entry' : isExit ? 'exit' : isMid ? 'mid' : 'straight';

  return { speed: Math.max(40 * gs, target), off: line };
}

// ── Pace matching (gentle) ────────────────────────────────────
const AI_REF = 0.965;
function trackPlayerPace(dt) {
  const m = R.me;
  if (R.mode !== 'race' || !m || m.dnf || m.inPit || m.garage || m.pitStopped || !R.go) return;
  if (R.t < 18 || R.sc || R.scPhase || R.flag || m.spinT > 0 || m.punc) return;
  if (Math.abs(m.off || 0) > W / 2 - 4) return;
  const a = ahead(m);
  if (a && a.D != null && a.D - m.D > 0 && a.D - m.D < 220) return;
  const r = Math.min(1.12, (m.v || 0) / Math.max(80, V[m.pi || 0]));
  R.pm = R.pm == null ? r : R.pm + (r - R.pm) * Math.min(1, dt / 40);
}
function aiPaceAdapt() {
  if (R.mode !== 'race' || R.pm == null) return 1;
  // Match the player's shown pace tightly so AI stays raceable
  return Math.max(0.92, Math.min(1.05, R.pm / AI_REF));
}
