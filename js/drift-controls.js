/* Drift-style player controls: no brake input, full throttle, and steering-induced oversteer. */
const standardDrive = drive;

drive = function driftDrive(dt) {
  const car = R && R.me;
  if (!car || car.inPit || car.garage || car.dnf) {
    return standardDrive(dt);
  }

  // This mode never uses a brake. Throttle is automatic and steering creates the slide.
  keys.down = 0;
  keys.up = 1;
  car.brk = 0;
  car.thr = 1;

  standardDrive(dt);

  const speed = Math.hypot(car.vx, car.vy);
  const steering = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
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

// Remove the brake control and make the help text match the steering/drift mode.
const brakeButton = document.querySelector('#tc [data-k="down"]');
if (brakeButton) brakeButton.remove();

const driveHints = {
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
