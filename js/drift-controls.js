/* Drift-style player controls with auto-throttle on desktop and manual pedals on touch devices. */
const standardDrive = drive;
const manualTouchPedals = matchMedia('(pointer: coarse)').matches;

drive = function driftDrive(dt) {
  const car = R && R.me;
  if (!car || car.inPit || car.garage || car.dnf) {
    return standardDrive(dt);
  }

  // Keep the original desktop auto-throttle, but let touch players control both pedals.
  if (!manualTouchPedals && !keys.down) keys.up = 1;

  standardDrive(dt);

  const speed = Math.hypot(car.vx, car.vy);
  const steering = ((keys.right ? 1 : 0) - (keys.left ? 1 : 0)) * steeringSensitivityMultiplier();
  if (speed > 35) {
    const fx = Math.cos(car.a), fy = Math.sin(car.a);
    const nx = -fy, ny = fx;

    // Preserve forward momentum and accumulate sideways velocity while steering.
    car._driftLat = (car._driftLat || 0) + steering * speed * 0.16 * dt;
    car._driftLat *= steering ? Math.exp(-0.10 * dt) : Math.exp(-2.8 * dt);
    const speedLimit = 80 + speed * 0.34;
    car._driftLat = Math.max(-speedLimit, Math.min(speedLimit, car._driftLat));

    let forward = car.vx * fx + car.vy * fy;
    forward = Math.max(speed * 0.82, forward);

    car.vx = forward * fx + car._driftLat * nx;
    car.vy = forward * fy + car._driftLat * ny;
    car.v = Math.hypot(car.vx, car.vy);
    car.slide = Math.abs(car._driftLat);

    // Steering remains active around the drift rather than asking the car to grip and straighten.
    car.a += steering * 0.45 * dt * Math.min(1.15, speed / 180);
  } else {
    car._driftLat = 0;
  }
};

const driveHints = manualTouchPedals ? {
  en: 'GAS to accelerate · BRAKE to slow down · ←→/AD steer and drift · P pit · 1–5 tyres · F DRS · E ERS.',
  pt: 'GAS acelera · BRAKE trava · ←→/AD virar e derrapar · P box · 1–5 pneus · F DRS · E ERS.',
  es: 'GAS acelera · BRAKE frena · ←→/AD gira y derrapa · P boxes · 1–5 neumáticos · F DRS · E ERS.',
  fr: 'GAS accélère · BRAKE freine · ←→/AD tourne et dérape · P stands · 1–5 pneus · F DRS · E ERS.',
  it: 'GAS accelera · BRAKE frena · ←→/AD sterza e derapa · P pit · 1–5 gomme · F DRS · E ERS.',
  ru: 'GAS газ · BRAKE тормоз · ←→/AD поворот и дрифт · P пит-стоп · 1–5 шин · F DRS · E ERS.'
} : {
  en: 'Auto-throttle · ←→/AD steer and drift · P pit · 1–5 tyres · F DRS · E ERS.',
  pt: 'Aceleração automática · ←→/AD virar e derrapar · P box · 1–5 pneus · F DRS · E ERS.',
  es: 'Aceleración automática · ←→/AD girar y derrapar · P boxes · 1–5 neumáticos · F DRS · E ERS.',
  fr: 'Accélération automatique · ←→/AD tourner et déraper · P stands · 1–5 pneus · F DRS · E ERS.',
  it: 'Accelerazione automatica · ←→/AD sterza e derapa · P pit · 1–5 gomme · F DRS · E ERS.',
  ru: 'Автоматический разгон · ←→/AD поворот и дрифт · P пит-стоп · 1–5 шин · F DRS · E ERS.'
};
for (const [language, hint] of Object.entries(driveHints)) {
  if (I18N[language]) I18N[language].driveHelp = hint;
}
