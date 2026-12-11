/* Results, menu and tyre selection UI */
// ── Results ───────────────────────────────────────────────────
let currentUiScreen = 'menu';

function results() {
  currentUiScreen = 'results';
  R.shown = 1;
  Audio.stopEngine();
  const o = R.o, l = o[0];
  cd.innerHTML = `<h1>${tr('raceResults')}</h1><table>` +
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
    `<button class=go id=ra>${tr('raceAgain')}</button><button id=mn style="width:100%">${tr('menu')}</button>`;
  ov.style.display = 'flex';
  $('#ra').onclick = () => { ov.style.display = 'none'; setup(cfg[0], cfg[1], cfg[2], cfg[3], cfg[4], 'race'); };
  $('#mn').onclick = menu;
}

function sessionResults() {
  currentUiScreen = 'sessionResults';
  R.shown = 1;
  Audio.stopEngine();
  const o = R.o.slice().sort((a, b) => (a.best || 1e9) - (b.best || 1e9));
  const isQ = R.mode === 'quali';
  if (isQ) {
    weekend.grid = o.map(c => c.code);
    weekend.qualiBest = o.map(c => ({ code: c.code, best: c.best || 0 }));
  }
  const title = isQ ? tr('qualifyingResults') : tr('practiceResults');
  const pole = o[0];
  const myGrid = isQ ? (o.findIndex(c => c.me) + 1) : 0;
  cd.innerHTML = `<h1>${title}</h1>` +
    (isQ && pole
      ? `<p class=m>${tr('pole')}: <b>${pole.code}</b>${pole.best ? ' – ' + fmt(pole.best) : ''}. ` +
        (myGrid ? `${tr('startPosition')} <b>P${myGrid}</b>.` : '') + `</p>`
      : `<p class=m>${tr('yourBest')} <b>${R.me.best ? fmt(R.me.best) : '–'}</b></p>`) +
    `<table><tr style="opacity:.7"><td>${tr('grid')}<td>${tr('driver')}<td>${tr('best')}` +
    o.map((c, i) =>
      `<tr${c.me ? ' class=me' : ''}><td>P${i + 1}<td><i style="background:${c.col}"></i>${c.code}<td>${c.best ? fmt(c.best) : '–'}`
    ).join('') + '</table>' +
    (isQ
      ? `<button class=go id=nx>${tr('startFromGrid')}</button><button id=mn style="width:100%">${tr('menu')}</button>`
      : `<button class=go id=nx>${tr('goQualifying')}</button><button id=mn style="width:100%">${tr('menu')}</button>`);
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
  currentUiScreen = R.tyreSel ? 'tyres' : 'game';
  el.style.display = R.tyreSel ? 'block' : 'none';
  if (!R.tyreSel) return;
  const hint = R.wxIdx === 0 ? tr('dryTrack') : R.wxIdx === 1 ? tr('wetTrack') : tr('heavyRain');
  const sess = R.mode === 'practice' ? tr('practice') : R.mode === 'quali' ? tr('qualifying') : tr('race');
  el.innerHTML = `<div style="font-weight:700;margin-bottom:4px">${sess} · ${R.weather.icon} ${weatherName(R.wxIdx)} – ${hint}</div>` +
    `<div style="margin-bottom:8px;opacity:.75;font-size:12px">${tr('dryTyreHint')}<br>${tr('chooseCompound')}</div>` +
    TYR.map((t, i) => `<button data-t=${i} style="margin:2px;padding:8px 10px;${m.t === i ? 'outline:3px solid #fff;' : ''}"><i style="background:${t.c}"></i>${i + 1} ${tyreName(i)}</button>`).join('') +
    `<br><button class=go id=tsgo style="margin-top:8px">${R.mode === 'race' ? tr('confirmFormation') : tr('confirmStart')}</button>` +
    (R.mode === 'race' ? `<button id=tsskip style="width:100%;margin-top:2px">${tr('skipFormation')}</button>` : '');
  el.querySelectorAll('button[data-t]').forEach(b => b.onclick = () => tsPick(+b.dataset.t));
  $('#tsgo').onclick = tsGo;
  const skip = $('#tsskip');
  if (skip) skip.onclick = tsSkipFormation;
}
function tsPick(i) { R.me.t = R.me.nt = i; R.me.w = 0; R.me.tyreT = R.mode === 'race' ? blanketTemp(i) : 30; R.me.blanket = true; tsRender(); }
function tsGo() { R.tyreSel = false; tsRender(); }
function tsSkipFormation() {
  if (R.mode !== 'race' || !R.formation) return;
  for (const c of R.cars) {
    const [lo, hi] = TWIN[c.t];
    c.tyreT = lo + (hi - lo) * 0.55; c.blanket = false;
    // Put every car on its grid slot, exactly where the formation lap would have left it.
    // (Cars start a lap behind the grid; without this the AI stayed a full lap back and the
    // player was "a lap ahead" the moment the lights went out.)
    c.D = -c.gridPos * 40;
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
  const formState = currentUiScreen === 'menu' && $('#sc')
    ? { ci: +$('#sc').value, laps: $('#sl').value, tm: +$('#st').value, slot: +$('#sg').value, num: +$('#sn').value, diff: +$('#sd').value }
    : null;
  currentUiScreen = 'menu';
  Audio.stopEngine();
  ov.style.display = 'flex';
  const ci = formState ? formState.ci : weekend.ci;
  const tm = formState ? formState.tm : weekend.tm;
  const laps = formState ? formState.laps : (weekend.laps || 5);
  const slot = formState ? formState.slot : 9;
  if (formState) { weekend.num = formState.num | 0; AI_DIFF = formState.diff; }
  const gridNote = weekend.grid
    ? `<p class=m>${tr('lastGrid')}</p>`
    : '';
  cd.innerHTML = `
    <h1>${tr('title')}</h1>
    <p class=m>${tr('intro')}</p>
    ${gridNote}
    <label>${tr('circuit')}<select id=sc>${C.map((c, i) => `<option value=${i}${i === ci ? ' selected' : ''}>${i + 1}. ${c[0]}</option>`).join('')}</select></label>
    <label>${tr('laps')}<input id=sl type=number min=1 max=200 value=${laps}></label>
    <label>${tr('team')}<select id=st>${TM.map((t, i) => `<option value=${i}${i === tm ? ' selected' : ''}>${t[0]}</option>`).join('')}</select></label>
    <label>${tr('grid')}<select id=sg><option value=0${slot === 0 ? ' selected' : ''}>${tr('pole')}<option value=9${slot === 9 ? ' selected' : ''}>P10<option value=19${slot === 19 ? ' selected' : ''}>P20</select></label>
    <label>${tr('playerNumber')}<input id=sn type=number min=1 max=99 value=${weekend.num || NUMS[DRIVERS[tm * 2 + 1][0]]}></label>
    <label>${tr('difficulty')}<select id=sd>${DIFFS.map((d, i) => `<option value=${i}${i === AI_DIFF ? ' selected' : ''}>${tr(d.k)}</option>`).join('')}</select></label>
    <button class=go id=fp>${tr('practiceTime')}</button>
    <button class=go id=qu style="background:#335">${tr('qualifyingTime')}</button>
    <button class=go id=gb style="background:#070">${tr('race')}</button>
    <p class=m><b>${tr('weekend')}</b> ${tr('weekendHelp')}<br>
    <b>${tr('drive')}</b> <span id=driveHelp>${tr('driveHelp')}</span></p>`;
  const start = mode => {
    Audio.init();
    Audio.resume();
    const v = id => +$('#' + id).value;
    AI_DIFF = Math.max(0, Math.min(DIFFS.length - 1, v('sd') | 0));
    localStorage.setItem('pitwall-ai-diff', AI_DIFF);
    { const n = Math.max(1, Math.min(99, v('sn') | 0)), seat = NUMS[DRIVERS[v('st') * 2 + 1][0]]; weekend.num = n === seat ? 0 : n; }
    localStorage.setItem('pitwall-number', weekend.num);
    weekend.ci = v('sc'); weekend.tm = v('st'); weekend.laps = Math.max(1, Math.min(200, v('sl') | 0 || 5));
    if (mode !== 'race') weekend.grid = null; // new FP/quali clears old grid for this run only if starting FP; actually keep grid if going race
    ov.style.display = 'none';
    setup(v('sc'), weekend.laps, v('st'), v('sg'), mode === 'quali' ? 0 : 1, mode);
  };
  $('#fp').onclick = () => { weekend.grid = null; start('practice'); };
  $('#qu').onclick = () => start('quali');
  $('#gb').onclick = () => start('race');
}

function renderLocalizedUi() {
  if (currentUiScreen === 'menu') menu();
  else if (currentUiScreen === 'results') results();
  else if (currentUiScreen === 'sessionResults') sessionResults();
  else if (currentUiScreen === 'tyres') tsRender();
}

function renderSettings() {
  $('#settingsTitle').textContent = tr('settings');
  $('#languageLabel').textContent = tr('language');
  $('#settingsClose').textContent = tr('close');
  $('#settingsDifficultyLabel').textContent = tr('difficulty');
  $('#settingsDifficulty').innerHTML = DIFFS
    .map((difficulty, index) => `<option value="${index}">${tr(difficulty.k)}</option>`)
    .join('');
  const menuDifficulty = $('#sd');
  $('#settingsDifficulty').value = currentUiScreen === 'menu' && menuDifficulty
    ? menuDifficulty.value
    : AI_DIFF;
  $('#automaticThrottleLabel').textContent = tr('automaticThrottle');
  $('#automaticThrottleHelp').textContent = tr('automaticThrottleHelp');
  $('#automaticThrottle').checked = AUTO_THROTTLE;
  $('#transmissionModeLabel').textContent = tr('transmissionMode');
  $('#transmissionModeHelp').textContent = tr('transmissionModeHelp');
  $('#transmissionMode').innerHTML =
    `<option value="auto">${tr('transmissionAuto')}</option>` +
    `<option value="manual">${tr('transmissionManual')}</option>`;
  $('#transmissionMode').value = TRANSMISSION_MODE;
  $('#racingLineLabel').textContent = tr('racingLine');
  $('#racingLineHelp').textContent = tr('racingLineHelp');
  $('#racingLineSelect').innerHTML =
    `<option value="off">${tr('racingLineOff')}</option>` +
    `<option value="corners">${tr('racingLineCorners')}</option>` +
    `<option value="full">${tr('racingLineFull')}</option>`;
  $('#racingLineSelect').value = RACING_LINE_MODE;
  $('#steeringSensitivityLabel').textContent = tr('steeringSensitivity');
  $('#steeringSensitivityHelp').textContent = tr('steeringSensitivityHelp');
  $('#steeringSensitivity').min = STEERING_SENSITIVITY_MIN;
  $('#steeringSensitivity').max = STEERING_SENSITIVITY_MAX;
  $('#steeringSensitivity').value = STEERING_SENSITIVITY;
  $('#steeringSensitivityValue').textContent = `${STEERING_SENSITIVITY}%`;
  $('#languageSelect').innerHTML = LANGUAGES
    .map(language => `<option value="${language.code}">${language.name}</option>`)
    .join('');
  $('#languageSelect').value = currentLanguage;
}

renderSettings();
$('#settingsBtn').onclick = () => {
  renderSettings();
  $('#settingsOv').style.display = 'flex';
  $('#languageSelect').focus();
};
$('#settingsClose').onclick = () => { $('#settingsOv').style.display = 'none'; };
$('#languageSelect').onchange = event => {
  setLanguage(event.target.value);
  renderSettings();
  renderLocalizedUi();
};
$('#settingsDifficulty').onchange = event => {
  const value = Number(event.currentTarget.value);
  AI_DIFF = Math.max(0, Math.min(DIFFS.length - 1, value | 0));
  localStorage.setItem('pitwall-ai-diff', String(AI_DIFF));
  const menuDifficulty = $('#sd');
  if (menuDifficulty) menuDifficulty.value = String(AI_DIFF);
};
$('#automaticThrottle').onchange = event => {
  AUTO_THROTTLE = event.currentTarget.checked;
  localStorage.setItem('pitwall-auto-throttle', String(AUTO_THROTTLE));
  updateDriveHints();
  const driveHelp = $('#driveHelp');
  if (driveHelp) driveHelp.textContent = tr('driveHelp');
};
$('#transmissionMode').onchange = event => {
  setTransmissionMode(event.currentTarget.value);
  updateDriveHints();
  const driveHelp = $('#driveHelp');
  if (driveHelp) driveHelp.textContent = tr('driveHelp');
};
$('#racingLineSelect').onchange = event => {
  const mode = event.target.value === 'corners' || event.target.value === 'full' ? event.target.value : 'off';
  RACING_LINE_MODE = mode;
  SHOW_RACING_LINE = mode !== 'off';
  localStorage.setItem('pitwall-racing-line', mode);
};
$('#steeringSensitivity').oninput = event => {
  const value = event.currentTarget.valueAsNumber;
  if (!Number.isFinite(value)) return;
  STEERING_SENSITIVITY = Math.max(STEERING_SENSITIVITY_MIN, Math.min(STEERING_SENSITIVITY_MAX, value));
  $('#steeringSensitivityValue').textContent = `${STEERING_SENSITIVITY}%`;
  localStorage.setItem('pitwall-steering-sensitivity', String(STEERING_SENSITIVITY));
};
