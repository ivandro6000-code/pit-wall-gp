/* Drift-style driving controls: automatic throttle, no service brake, and speed-preserving slides. */
const standardDrive = drive;
drive = function driftDrive(dt) {
  const car = R && R.me;
  if (!car || car.inPit || car.garage || car.dnf) return standardDrive(dt);

  const speedBefore = Math.hypot(car.vx, car.vy);
  // Keep the car on throttle; down/S is intentionally no longer a brake input.
  keys.down = 0;
  keys.up = 1;
  car.brk = 0;

  standardDrive(dt);

  // Steering can induce a controlled slide. Recover part of the grip-scrubbed speed
  // while sliding so the player can steer through corners instead of braking.
  const speedAfter = Math.hypot(car.vx, car.vy);
  const steering = (keys.left ? 1 : 0) !== (keys.right ? 1 : 0);
  if (steering && speedBefore > 0 && speedAfter < speedBefore && car.slide > 12) {
    const recovered = Math.min(speedBefore - speedAfter, Math.abs(car.slide) * 0.35);
    const speed = speedAfter + recovered;
    const scale = speed / Math.max(1, speedAfter);
    car.vx *= scale;
    car.vy *= scale;
    car.v = speed;
  }
};

// Remove the brake button from touch controls and refresh the driving hints.
const brakeButton = document.querySelector('#tc [data-k="down"]');
if (brakeButton) brakeButton.remove();
const driveHints = {
  en: '↑/W auto-throttle · ←→/AD steer and drift · P pit · 1–5 tyres · F DRS · E ERS. Esc ends practice/quali early.',
  pt: 'Aceleração automática · ←→/AD virar e derrapar · P box · 1–5 pneus · F DRS · E ERS. Esc encerra treino/classificação.',
  es: 'Aceleración automática · ←→/AD girar y derrapar · P boxes · 1–5 neumáticos · F DRS · E ERS. Esc termina práctica/clasificación.',
  fr: 'Accélération automatique · ←→/AD tourner et déraper · P stands · 1–5 pneus · F DRS · E ERS. Échap termine les essais/qualifications.',
  it: 'Accelerazione automatica · ←→/AD sterza e derapa · P pit · 1–5 gomme · F DRS · E ERS. Esc termina prove/qualifiche.',
  ru: 'Автоматический разгон · ←→/AD поворот и дрифт · P пит-стоп · 1–5 шины · F DRS · E ERS. Esc завершает тренировку/квалификацию.'
};
for (const [language, hint] of Object.entries(driveHints)) {
  if (I18N[language]) I18N[language].driveHelp = hint;
}
