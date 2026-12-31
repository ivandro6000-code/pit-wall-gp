/* Tyre wear, temperature and grip model */
// grip/pace vs wear: gentle until the compound's cliff, then it drops away fast (soft first, hard last)
const tfc = (w, t) => { const c = TYR[t].cliff; return w < c ? 1 - .08 * Math.pow(w / c, 1.35) : Math.max(0.52, 1 - .08 - .48 * Math.pow((w - c) / Math.max(1, 100 - c), 1.15)); };
// Working windows °C [lo, hi] – wider so normal pace stays in range
const TWIN = [[85, 115], [90, 120], [95, 128], [65, 100], [35, 75]];
// Softs still heat a bit faster than hards, but not aggressively
const THEAT = [0.92, 0.88, 0.82, 0.86, 0.80];
function tyreGrip(temp, t, car) {
  const [lo, hi] = TWIN[t];
  const peak = lo + (hi - lo) * 0.55;
  let g;
  if (temp < lo) {
    const u = (lo - temp) / 50;
    g = Math.max(0.55, 1 - 0.45 * u * u);
  } else if (temp > hi) {
    // Mild loss just above window; only bites hard when well over
    const u = (temp - hi) / 40;
    g = Math.max(0.7, 1 - 0.12 * u - 0.12 * u * u);
  } else {
    const span = (hi - lo) * 0.5;
    const d = (temp - peak) / span;
    g = 1 - 0.03 * d * d;
  }
  // Graining (temporary) and blistering (lasting) reduce usable grip
  if (car) {
    if (car.grain > 0) g *= 1 - 0.18 * Math.min(1, car.grain);
    if (car.blister > 0) g *= 1 - car.blister;
  }
  return g;
}
// Tyre blankets: fresh sets sit in warmers before they are fitted, so they go on already warm –
// but still a little under the working window, like real F1 (blankets ~70 °C, the window starts higher).
// The out-lap / formation lap has to finish the job (weave, brake, load them up).
const blanketTemp = t => TWIN[t][0] - 8;
// Pit-stop sets come out of the blankets already inside their working window – no cold out-lap after a stop
const pitTyreTemp = t => TWIN[t][0] + (TWIN[t][1] - TWIN[t][0]) * 0.4;
const BLANKET_RATE = 5.5;                                   // °C per second while a set heats in the blankets
const tyresReady = c => (c.tyreT == null ? 99 : c.tyreT) >= blanketTemp(c.t | 0) - 1.5;
// Weaving: sideways load scrubs the tread and heats the surface. Peak extra heat input at full weave.
const WEAVE_HEAT = 6.0;
// Braking: friction on the tread scales with brake pressure and speed (true/false from the AI counts as full pressure)
const BRAKE_HEAT = 11.0;
function tyreAmb() {
  // Cooler ambient so equilibrium sits mid-window, not above it
  return [40, 22, 15][R.wxIdx] + (R.wxIdx === 0 ? 2 * Math.sin((R.t || 0) * 0.01) : 0);
}
function heatTyre(c, dt, fw, lat, brake, throttle, inPit, weave) {
  const t = c.t | 0;
  const [lo, hi] = TWIN[t];
  const amb = tyreAmb();
  const speed = Math.abs(fw || c.v || 0);
  // Blankets on: while the car sits still in the garage / on the grid the tyres hold blanket temperature.
  // They come off the moment the car rolls (speed > 8) and from then on the tyres cool normally.
  if (c.blanket) {
    if (speed > 8) c.blanket = false;
    else {
      const bt = blanketTemp(t), cur = c.tyreT == null ? bt : c.tyreT;
      c.tyreT = cur < bt ? Math.min(bt, cur + BLANKET_RATE * dt) : Math.max(bt, cur - 3 * dt);
      return;
    }
  }
  // Reduced heat input – normal racing stays inside the window; only sustained sliding /
  // heavy braking / full-throttle high-speed work builds significant excess temp
  const latLoad = Math.min(1.4, Math.abs(lat || 0) / 130);
  const roll = speed / VT;
  const heatIn = THEAT[t] * (
    latLoad * latLoad * 6.5 +
    BRAKE_HEAT * Math.max(0, Math.min(1, +brake || 0)) * Math.min(1, speed / 240) +
    (throttle ? 1.9 : 0) * roll +
    roll * roll * 1.5 +
    // Weaving (alternating steering at speed) – real-F1 style tyre warming
    WEAVE_HEAT * Math.max(0, Math.min(1, weave || 0)) * Math.min(1, speed / (0.35 * VT))
  );
  const air = 1.15 + 3.1 * Math.min(1, speed / VT);
  const rainCool = [1, 1.55, 2.1][R.wxIdx];
  // Parked in the box the tyres lose heat fast; rolling down the pit lane on fresh rubber they hold it better
  const pitCool = inPit ? (speed > 8 ? 0.25 : 3.8) : 1;
  const scCool = (R.sc || R.scPhase) ? 1.6 : 1;
  const cool = (0.95 + air) * rainCool * pitCool * scCool;
  c.tyreT = (c.tyreT == null ? 70 : c.tyreT) + (heatIn - cool * Math.max(0.22, (c.tyreT - amb) / 50)) * dt;
  c.tyreT = Math.max(18, Math.min(145, c.tyreT));

  // ── Graining (cold + high lateral load) ─────────────────────
  // When the surface is still below the working window and the car is
  // loaded, rubber tears in small grains. Extra wear + temporary grip
  // penalty that fades once the tyre is fully up to temperature.
  if (c.tyreT < lo - 4 && latLoad > 0.35 && !inPit) {
    const grain = (lo - c.tyreT) / 30 * latLoad;
    c.w = Math.min(100, (c.w || 0) + grain * 0.012 * dt);
    c.grain = Math.min(1, (c.grain || 0) + grain * 0.35 * dt);
  } else {
    c.grain = Math.max(0, (c.grain || 0) - 0.18 * dt); // cleans once warm
  }

  // ── Blistering (sustained overheat) ─────────────────────────
  // Prolonged time well above the window cooks the tread → permanent
  // wear acceleration and a small lasting grip deficit (c.blister).
  if (c.tyreT > hi + 10 && !inPit) {
    const over = (c.tyreT - hi) / 25;
    c.w = Math.min(100, (c.w || 0) + over * 0.018 * dt);
    c.blister = Math.min(0.22, (c.blister || 0) + over * 0.006 * dt);
  }
}

// Lateral grip vs speed = mechanical grip + downforce, and downforce grows with v².
// Real F1: ~2 g in slow corners (mostly mechanical), 5–6 g flat-out in fast ones, i.e. top:low ≈ 2.75.
// Raised base so normal cornering holds the line without excessive drift; still allows slides when pushed.
// Uses VT (per-track top speed) so low-VT circuits like Monaco, which run big wings, get more grip per km/h.
const latBase = v => 148 * (1 + 1.85 * Math.pow(Math.min(1.3, Math.abs(v) / VT), 2));
