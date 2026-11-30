/* Results, menu and tyre selection UI */
// ── Results ───────────────────────────────────────────────────
function results() {
  R.shown = 1;
  Audio.stopEngine();
  const o = R.o, l = o[0];
  cd.innerHTML = '<h1>🏆 Race Results</h1><table>' +
    o.map((c, i) => {
      let timeCell;
      if (c.dnf) {
        timeCell = 'DNF';
      } else if (i === 0) {
        timeCell = fmt(l.fin ? l.fin + (l.pen || 0) : R.t);
      } else {
        timeCell = '+' + ((c.fin && l.fin ? (c.fin + (c.pen || 0)) - (l.fin + (l.pen || 0)) : (l.D - c.D) / 300).toFixed(1)) + 's';
      }
      return `<tr${c.me ? ' class=me' : ''}><td>${i + 1}<td><i style="background:${c.col}"></i>${c.code}${c.pen ? ' <small>+' + c.pen + 's pen</small>' : ''}<td>${timeCell}`;
    }).join('') + '</table>' +
    '<button class=go id=ra>Race again</button><button id=mn style="width:100%">Menu</button>';
  ov.style.display = 'flex';
  $('#ra').onclick = () => { ov.style.display = 'none'; setup(cfg[0], cfg[1], cfg[2], cfg[3], cfg[4], 'race'); };
  $('#mn').onclick = menu;
}

function sessionResults() {
  R.shown = 1;
  Audio.stopEngine();
  const o = R.o.slice().sort((a, b) => (a.best || 1e9) - (b.best || 1e9));
  const isQ = R.mode === 'quali';
  if (isQ) {
    weekend.grid = o.map(c => c.code);
    weekend.qualiBest = o.map(c => ({ code: c.code, best: c.best || 0 }));
  }
  const title = isQ ? '🏁 Qualifying Results' : '🔧 Practice Results';
  const pole = o[0];
  const myGrid = isQ ? (o.findIndex(c => c.me) + 1) : 0;
  cd.innerHTML = `<h1>${title}</h1>` +
    (isQ && pole
      ? `<p class=m>Pole: <b>${pole.code}</b>${pole.best ? ' – ' + fmt(pole.best) : ''}. ` +
        (myGrid ? `You start the race from <b>P${myGrid}</b>.` : '') + `</p>`
      : `<p class=m>Your best: <b>${R.me.best ? fmt(R.me.best) : '–'}</b></p>`) +
    '<table><tr style="opacity:.7"><td>Grid<td>Driver<td>Best' +
    o.map((c, i) =>
      `<tr${c.me ? ' class=me' : ''}><td>P${i + 1}<td><i style="background:${c.col}"></i>${c.code}<td>${c.best ? fmt(c.best) : '–'}`
    ).join('') + '</table>' +
    (isQ
      ? '<button class=go id=nx>Start race from this grid</button><button id=mn style="width:100%">Menu</button>'
      : '<button class=go id=nx>Go to Qualifying</button><button id=mn style="width:100%">Menu</button>');
  ov.style.display = 'flex';
  $('#nx').onclick = () => {
    ov.style.display = 'none';
    if (isQ) setup(weekend.ci, weekend.laps, weekend.tm, 0, 0, 'race');
    else setup(weekend.ci, weekend.laps, weekend.tm, 9, 0, 'quali');
  };
  $('#mn').onclick = menu;
}

// ── Menu ──────────────────────────────────────────────────────
const cd = $('#cd'), ov = $('#ov');

function tsRender() {
  const el = $('#ts'), m = R.me;
  el.style.display = R.tyreSel ? 'block' : 'none';
  if (!R.tyreSel) return;
  const hint = R.wxIdx === 0 ? 'Dry track' : R.wxIdx === 1 ? 'Wet track, drizzle falling' : 'Standing water, heavy rain';
  const sess = R.mode === 'practice' ? 'Free Practice' : R.mode === 'quali' ? 'Qualifying' : 'Race';
  el.innerHTML = `<div style="font-weight:700;margin-bottom:4px">${sess} · ${R.weather.icon} ${R.weather.n} – ${hint}</div>` +
    `<div style="margin-bottom:8px;opacity:.75;font-size:12px">Slicks (Soft/Med/Hard) for dry · Inter for light rain · Wet for heavy rain.<br>Choose compound (keys 1–5). Soft is usually best in quali when dry.</div>` +
    TYR.map((t, i) => `<button data-t=${i} style="margin:2px;padding:8px 10px;${m.t === i ? 'outline:3px solid #fff;' : ''}"><i style="background:${t.c}"></i>${i + 1} ${t.n}</button>`).join('') +
    `<br><button class=go id=tsgo style="margin-top:8px">${sess === 'Race' ? 'Confirm – formation lap (Enter)' : 'Confirm – start (Enter)'}</button>` +
    (sess === 'Race' ? `<button id=tsskip style="width:100%;margin-top:2px">Skip formation lap · tyres warmed</button>` : '');
  el.querySelectorAll('button[data-t]').forEach(b => b.onclick = () => tsPick(+b.dataset.t));
  $('#tsgo').onclick = tsGo;
  const skip = $('#tsskip');
  if (skip) skip.onclick = tsSkipFormation;
}
function tsPick(i) { R.me.t = R.me.nt = i; R.me.w = 0; R.me.tyreT = TWIN[i][0] + 5; tsRender(); }
function tsGo() { R.tyreSel = false; tsRender(); }
function tsSkipFormation() {
  if (R.mode !== 'race' || !R.formation) return;
  for (const c of R.cars) {
    const [lo, hi] = TWIN[c.t];
    c.tyreT = lo + (hi - lo) * 0.55;
    // Put every car on its grid slot, exactly where the formation lap would have left it.
    // (Cars start a lap behind the grid; without this the AI stayed a full lap back and the
    // player was "a lap ahead" the moment the lights went out.)
    c.D = -c.gridPos * 32;
    c.v = 0; c.vx = 0; c.vy = 0;
    c.off = c.formationBaseOff;
    c.formed = true;
    [c.x, c.y, c.a] = at(c.D, c.off);
  }
  R.me.pi = Math.floor(((R.me.D % L + L) % L) / step) % N;
  R.me.prev = R.me.pi;
  R.formation = false;
  R.tyreSel = false;
  R.lt = 0;
  tsRender();
}

function menu() {
  Audio.stopEngine();
  ov.style.display = 'flex';
  const gridNote = weekend.grid
    ? `<p class=m>Last quali grid saved – race can start from that order.</p>`
    : '';
  cd.innerHTML = `
    <h1>🏁 Pit Wall GP – 2025</h1>
    <p class=m>Practice → Qualifying → Race. Changing weather, AI engineer, pits and 5 compounds.</p>
    ${gridNote}
    <label>Circuit<select id=sc>${C.map((c, i) => `<option value=${i}${i === weekend.ci ? ' selected' : ''}>${i + 1}. ${c[0]}</option>`).join('')}</select></label>
    <label>Race laps (1–200)<input id=sl type=number min=1 max=200 value=${weekend.laps || 5}></label>
    <label>Your team<select id=st>${TM.map((t, i) => `<option value=${i}${i === weekend.tm ? ' selected' : ''}>${t[0]}</option>`).join('')}</select></label>
    <label>Grid if no quali<select id=sg><option value=0>Pole<option value=9 selected>P10<option value=19>P20</select></label>
    <button class=go id=fp>Free Practice (5 min)</button>
    <button class=go id=qu style="background:#335">Qualifying (5 min)</button>
    <button class=go id=gb style="background:#070">Race</button>
    <p class=m><b>Weekend:</b> Practice to learn the track · Quali sets the grid · Race uses that grid (or the start slot if you skip quali).<br>
    <b>Drive:</b> ↑/W gas · ↓/S brake · ←→/AD steer · <b>P</b> pit · <b>1–5</b> tyres · <b>F</b> DRS · <b>E</b> ERS. Esc ends practice/quali early.</p>`;
  const start = mode => {
    Audio.init();
    Audio.resume();
    const v = id => +$('#' + id).value;
    weekend.ci = v('sc'); weekend.tm = v('st'); weekend.laps = Math.max(1, Math.min(200, v('sl') | 0 || 5));
    if (mode !== 'race') weekend.grid = null; // new FP/quali clears old grid for this run only if starting FP; actually keep grid if going race
    ov.style.display = 'none';
    setup(v('sc'), weekend.laps, v('st'), v('sg'), mode === 'quali' ? 0 : 1, mode);
  };
  $('#fp').onclick = () => { weekend.grid = null; start('practice'); };
  $('#qu').onclick = () => start('quali');
  $('#gb').onclick = () => start('race');
}
