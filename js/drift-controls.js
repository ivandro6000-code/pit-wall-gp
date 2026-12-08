/* Drift-style player controls with optional automatic throttle. */
const standardDrive = drive;
// Set to true to bring back the arcade drift layer on top of the real-F1 steering model.
const DRIFT_ASSIST = false;

drive = function driftDrive(dt) {
  const car = R && R.me;
  if (!car || car.inPit || car.garage || car.dnf) {
    return standardDrive(dt);
  }

  if (AUTO_THROTTLE) keys.up = keys.down ? 0 : 1;

  standardDrive(dt);
  if (!DRIFT_ASSIST) return;   // real-F1 handling: no artificial sideways velocity

  const speed = Math.hypot(car.vx, car.vy);
  const steering = ((keys.right ? 1 : 0) - (keys.left ? 1 : 0)) * steeringSensitivityMultiplier();
  if (speed > 35 * GAME_SPEED_FACTOR) {
    const fx = Math.cos(car.a), fy = Math.sin(car.a);
    const nx = -fy, ny = fx;

    // Everything below scales with steerFactor(speed): full effect at low speed, much less at high speed.
    const sf = steerFactor(speed);

    // Preserve forward momentum and accumulate sideways velocity while steering.
    car._driftLat = (car._driftLat || 0) + steering * speed * sf * 0.16 * 4 * dt;
    car._driftLat *= steering ? Math.exp(-0.10 * dt) : Math.exp(-2.8 * dt);
    const speedLimit = 20 + 120 * sf;
    car._driftLat = Math.max(-speedLimit, Math.min(speedLimit, car._driftLat));

    let forward = car.vx * fx + car.vy * fy;
    forward = Math.max(speed * 0.82, forward);

    car.vx = forward * fx + car._driftLat * nx;
    car.vy = forward * fy + car._driftLat * ny;
    car.v = Math.hypot(car.vx, car.vy);
    car.slide = Math.abs(car._driftLat);

    // Steering remains active around the drift rather than asking the car to grip and straighten.
    car.a += steering * 0.45 * sf * dt;
  } else {
    car._driftLat = 0;
  }
};

const driveHints = {
  automatic: {
    en: 'Auto-throttle · ←→/AD steer · K/L engine mode · H/J manual gears · M gearbox · P pit · 1–5 tyres · F DRS · E ERS.',
    pt: 'Aceleração automática · ←→/AD virar · K/L modo do motor · H/J marchas manuais · M câmbio · P box · 1–5 pneus · F DRS · E ERS.',
    es: 'Aceleración automática · ←→/AD girar · K/L modo de motor · H/J marchas manuales · M cambio · P boxes · 1–5 neumáticos · F DRS · E ERS.',
    fr: 'Accélération automatique · ←→/AD tourner · K/L mode moteur · H/J vitesses manuelles · M boîte · P stands · 1–5 pneus · F DRS · E ERS.',
    it: 'Accelerazione automatica · ←→/AD sterza · K/L modalità motore · H/J marce manuali · M cambio · P pit · 1–5 gomme · F DRS · E ERS.',
    ru: 'Автоматический разгон · ←→/AD поворот · K/L режим двигателя · H/J ручные передачи · M коробка · P пит-стоп · 1–5 шин · F DRS · E ERS.'
  },
  manual: {
    en: 'GAS/↑/W accelerate · BRAKE/↓/S brake · ←→/AD steer · K/L engine mode · H/J shift · M auto/manual · P pit · 1–5 tyres · F DRS · E ERS.',
    pt: 'GAS/↑/W acelera · BRAKE/↓/S freia · ←→/AD virar · K/L modo do motor · H/J marchas · M automático/manual · P box · 1–5 pneus · F DRS · E ERS.',
    es: 'GAS/↑/W acelera · BRAKE/↓/S frena · ←→/AD girar · K/L modo de motor · H/J marchas · M automático/manual · P boxes · 1–5 neumáticos · F DRS · E ERS.',
    fr: 'GAS/↑/W accélère · BRAKE/↓/S freine · ←→/AD tourne · K/L mode moteur · H/J vitesses · M auto/manuel · P stands · 1–5 pneus · F DRS · E ERS.',
    it: 'GAS/↑/W accelera · BRAKE/↓/S frena · ←→/AD sterza · K/L modalità motore · H/J marce · M automatico/manuale · P pit · 1–5 gomme · F DRS · E ERS.',
    ru: 'GAS/↑/W газ · BRAKE/↓/S тормоз · ←→/AD поворот · K/L режим двигателя · H/J передачи · M авто/ручной · P пит-стоп · 1–5 шин · F DRS · E ERS.'
  }
};
function updateDriveHints() {
  const hints = AUTO_THROTTLE ? driveHints.automatic : driveHints.manual;
  for (const [language, hint] of Object.entries(hints)) {
    if (I18N[language]) I18N[language].driveHelp = hint;
  }
}
updateDriveHints();
