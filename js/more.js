/* Delayed stewarding, give the place back, mistakes under pressure, tutorial */
let moreRace = null, morePos = 0, giveBack = null, moreT = 0;
function moreTick() {
  if (typeof R === 'undefined' || !R || !R.go || R.shown || R.mode !== 'race' || !R.me) return;
  const m = R.me, pos = R.o.indexOf(m) + 1;
  if (moreRace !== R) { moreRace = R; morePos = pos; giveBack = null; moreT = R.t; }
  for (const k of R.cases || []) {
    if (!k.told && R.t >= k.investigate) { k.told = true; fiaNote('FIA · Under investigation – ' + k.codes, 'warn'); }
    if (!k.done && R.t >= k.decide) { k.done = true; stewardDecide(k); }
  }
  // gained a place while off the track: hand it back within 10 s
  const passed = R.o[pos];
  if (!giveBack && pos < morePos && passed && !passed.dnf && !passed.inPit && !m.inPit && R.flag !== 4 && Math.abs(m.off) > W / 2 + 8) {
    giveBack = { car: passed, until: R.t + 10 };
    fiaNote('FIA · Pass off track – give the place back to ' + passed.code + ' within 10 s', 'warn');
  }
  if (giveBack) {
    if (giveBack.car.D > m.D || giveBack.car.dnf) { giveBack = null; fiaNote('FIA · Place returned – no further action', 'warn'); }
    else if (R.t > giveBack.until) { giveBack = null; issueTimePen(m, 5, 'leaving the track and gaining an advantage'); }
  }
  morePos = pos;
  // rivals with low consistency crack when someone is right behind them
  if (R.t - moreT >= 1 || R.t < moreT) {
    moreT = R.t;
    R.o.forEach((c, i) => {
      const behind = R.o[i + 1];
      if (c.me || c.dnf || c.inPit || !behind || c.D - behind.D > 90) return;
      if (Math.random() < (1 - c.cons) * .08) c.v *= .78;
    });
  }
}
const moreDraw = draw;
draw = function (...args) { moreDraw(...args); moreTick(); };
const moreResults = results;
results = function (...args) { // open cases are decided after the flag
  if (R.mode === 'race' && R.cases) {
    for (const k of R.cases) if (!k.done) { k.done = true; stewardDecide(k, true); }
  }
  if (R.mode === 'race') classify();
  moreResults(...args);
};

function classify() { // cars still running get a projected finish time, so penalties can drop you behind them
  for (const c of R.o) {
    if (c.dnf) continue;
    if (!c.fin) {
      const left = Math.max(0, R.laps * L - c.D);
      c.lapsDown = Math.floor(left / L);
      c.fin = R.t + (left % L) / Math.max(300, c.v || 0);
    } else if (c.lapsDown == null) c.lapsDown = Math.max(0, Math.round((R.laps * L - c.D) / L));
  }
  const key = c => c.fin + (c.pen || 0);
  R.o.sort((a, b) => (a.dnf ? 1 : 0) - (b.dnf ? 1 : 0) || (a.dnf ? b.D - a.D : a.lapsDown - b.lapsDown || key(a) - key(b)));
}

function tutorial() {
  const pages = [
    ['Driving', 'Arrow keys steer, accelerate and brake. Brake before the corner, then turn in. On a phone, use the on-screen controls.'],
    ['Pit stops', 'Press P (or the pit button) to call a stop, then take the pit entry. The limit is 80 km/h.'],
    ['Penalties', 'Incidents are noted, investigated, then decided. If you pass off the track, give the place back within 10 seconds.'],
    ['Difficulty', 'Easier levels mean less damage and more lenient stewards. Change it on the race menu.']
  ];
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;inset:0;z-index:999;display:flex;align-items:center;justify-content:center;background:#000b;padding:16px';
  let i = 0;
  const show = () => {
    d.innerHTML = `<div style="max-width:380px;background:#15151e;color:#fff;border:3px solid #e10600;border-radius:14px;padding:20px;font:16px/1.5 system-ui"><h2 style="margin:0 0 8px">${pages[i][0]}</h2><p>${pages[i][1]}</p><button id="tuNext">${i < pages.length - 1 ? 'Next' : 'Race!'}</button> <button id="tuSkip">Skip</button></div>`;
    const end = () => { d.remove(); try { localStorage.setItem('pitwall-tutorial', '1'); } catch (e) {} };
    d.querySelector('#tuNext').onclick = () => { if (++i < pages.length) show(); else end(); };
    d.querySelector('#tuSkip').onclick = end;
  };
  show(); document.body.appendChild(d);
}
try { if (!localStorage.getItem('pitwall-tutorial')) addEventListener('load', tutorial); } catch (e) {}
