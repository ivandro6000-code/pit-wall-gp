/* Fuel load and car mass: 768 kg minimum (car + driver, 2026) plus a 70 kg tank that empties as you race */
const CAR_MASS = 768, TANK = 70, FUEL_USE = [.85, 1, 1.15]; // Conservative, Normal, Push
const fuelOf = c => c.fuel ?? TANK;
const massK = c => (CAR_MASS + TANK / 2) / (CAR_MASS + fuelOf(c)); // 1 at half tank: below 1 heavy, above 1 light
const raceLaps = () => Math.max(5, (cfg && cfg[1]) || weekend.laps || 10);

const unfuelled = drive;
drive = function (dt) {
  unfuelled(dt);
  if (!R || !R.go || R.flag === 4) return;
  const perLap = TANK * .95 / raceLaps(), slow = R.sc || R.scPhase ? .45 : 1; // normal mode finishes with 5% spare
  for (const c of R.cars || []) {
    const me = c === R.me || c.me, car = me ? R.me : c;
    if (car.dnf || car.fin || car.garage) continue;
    const use = me ? FUEL_USE[ENGINE_MODE] ?? 1 : 1;
    car.fuel = Math.max(0, fuelOf(car) - Math.max(0, car.v || 0) * dt / L * perLap * use * slow);
  }
  const m = R.me, left = raceLaps() - Math.max(0, m.lapN || 0) + 1;
  if (R.mode === 'race' && m.lapN > 1 && !(R.fuelNote > R.t)) {
    if (m.fuel <= 0) { tlNote('⛽ Out of fuel – limping'); R.fuelNote = R.t + 20; }
    else if (m.fuel < (left - 1) * perLap * .98) { tlNote('⛽ Fuel short – go Conservative (K)'); R.fuelNote = R.t + 30; }
  }
};
