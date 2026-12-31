/* Results, menu and tyre selection UI */
// ── Results ───────────────────────────────────────────────────
let currentUiScreen = 'menu';

function results() {
  currentUiScreen = 'results';
  R.shown = 1;
  Audio.stopEngine();
  if (typeof finishCareerRace === 'function') finishCareerRace();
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
  if (typeof finishCareerRace === 'function') finishCareerRace();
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
    const champ = typeof CAREER !== 'undefined' && CAREER.active;
    if (isQ) {
      if (champ) CAREER.phase = 'race';
      setup(weekend.ci, weekend.laps, weekend.tm, 0, 0, 'race');
    } else {
      // practice → quali
      if (champ) CAREER.phase = 'quali';
      setup(weekend.ci, weekend.laps, weekend.tm, 9, 0, 'quali');
    }
    if (champ && typeof saveCareer === 'function') saveCareer();
  };
  $('#mn').onclick = () => {
    if (typeof CAREER !== 'undefined') { CAREER.active = false; CAREER.phase = null; saveCareer(); }
    menu();
  };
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
function tsPick(i) { R.me.t = R.me.nt = i; R.me.w = 0; R.me.grain = 0; R.me.blister = 0; R.me.tyreT = R.mode === 'race' ? blanketTemp(i) : 30; R.me.blanket = true; tsRender(); }
function tsGo() {
  R.tyreSel = false;
  tsRender();
  if (R.mode === 'race' && typeof startTrackFlyover === 'function') startTrackFlyover();
}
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
  // Flyover still runs after skipping the formation lap
  if (typeof startTrackFlyover === 'function') startTrackFlyover();
}


// ── Driver customization (player only) ───────────────────────
function driverCustomize(opts) {
  opts = opts || {};
  const fromSettings = !!opts.fromSettings;
  currentUiScreen = 'driverCustomize';
  Audio.stopEngine();
  ov.style.display = 'flex';
  if (typeof applyPlayerIdentity === 'function') applyPlayerIdentity();
  const name = (PROFILE && PROFILE.name) || 'Driver';
  const num = (PROFILE && PROFILE.number) || 99;
  const team = (PROFILE && PROFILE.team != null) ? PROFILE.team : 3;
  cd.innerHTML = `
    <h1>${tr('driverCustomize') || 'Your driver'}</h1>
    <p class="m">${tr('driverCustomizeHelp') || 'Set your name, race number and team. This only affects your car.'}</p>
    <label>${tr('driverName') || 'Driver name'}
      <input id="dcName" type="text" maxlength="24" value="${String(name).replace(/"/g, '&quot;')}">
    </label>
    <label>${tr('playerNumber') || 'Number'}
      <input id="dcNum" type="number" min="1" max="99" value="${num}">
    </label>
    <label>${tr('team') || 'Team'}
      <select id="dcTeam">${TM.map((tm, i) =>
        `<option value="${i}"${i === team ? ' selected' : ''}>${tm[0]}</option>`
      ).join('')}</select>
    </label>
    <button class="go" id="dcSave">${tr('saveDriver') || 'Save & continue'}</button>
    ${fromSettings ? `<button type="button" id="dcCancel">${tr('close') || 'Close'}</button>` : ''}
  `;
  const save = () => {
    const n = ($('#dcName').value || 'Driver').trim().slice(0, 24) || 'Driver';
    const number = Math.max(1, Math.min(99, +$('#dcNum').value || 99));
    const teamIdx = Math.max(0, Math.min(TM.length - 1, +$('#dcTeam').value | 0));
    saveProfile({
      ...(PROFILE || {}),
      name: n,
      number,
      team: teamIdx,
      customized: true
    });
    weekend.tm = teamIdx;
    weekend.num = number;
    if (fromSettings) {
      // Rebuild menu under the settings panel so closing settings never leaves a blank green screen
      menu();
      $('#settingsOv').style.display = 'flex';
      renderSettings();
    } else {
      menu();
    }
  };
  $('#dcSave').onclick = save;
  const cancel = $('#dcCancel');
  if (cancel) cancel.onclick = () => {
    // Always restore the main menu card, then reopen settings on top
    menu();
    $('#settingsOv').style.display = 'flex';
    renderSettings();
  };
}


/** Ensure the main menu overlay is visible when not in an active session. */
function ensureMenuVisible() {
  const racing = R && R.go && !R.shown && ov.style.display === 'none';
  if (racing) return;
  if (currentUiScreen === 'driverCustomize') return;
  // If the race overlay is hidden and we are not mid-race, show the menu again
  if (ov.style.display === 'none' || !ov.style.display) {
    if (typeof PROFILE !== 'undefined' && PROFILE && !PROFILE.customized) {
      driverCustomize();
    } else {
      menu();
    }
  } else if (currentUiScreen === 'menu' && !cd.innerHTML) {
    menu();
  }
}

function menu() {
  if (typeof PROFILE !== 'undefined' && PROFILE && !PROFILE.customized) {
    driverCustomize();
    return;
  }
  if (typeof applyPlayerIdentity === 'function') applyPlayerIdentity();
  const formState = currentUiScreen === 'menu' && $('#sc')
    ? { ci: +$('#sc').value, laps: $('#sl').value, tm: +$('#st').value, slot: +$('#sg').value, num: +$('#sn').value, diff: +$('#sd').value }
    : null;
  currentUiScreen = 'menu';
  Audio.stopEngine();
  ov.style.display = 'flex';
  const ci = formState ? formState.ci : weekend.ci;
  const tm = formState ? formState.tm : ((PROFILE && PROFILE.team != null) ? PROFILE.team : weekend.tm);
  const laps = formState ? formState.laps : (weekend.laps || 5);
  const slot = formState ? formState.slot : 9;
  if (formState) { weekend.num = formState.num | 0; AI_DIFF = formState.diff; }

  const profileName = (typeof PROFILE !== 'undefined' && PROFILE && PROFILE.name) ? PROFILE.name : 'Driver';
  const provider = (typeof PROFILE !== 'undefined' && PROFILE && PROFILE.provider) ? PROFILE.provider : 'guest';
  const nextName = (typeof CAREER !== 'undefined' && C[CAREER.round % C.length]) ? C[CAREER.round % C.length][0] : '—';
  const careerPts = (typeof CAREER !== 'undefined') ? CAREER.points : 0;
  const careerWins = (typeof CAREER !== 'undefined') ? CAREER.wins : 0;
  const themeLabel = (typeof THEME !== 'undefined' && THEME === 'light')
    ? (tr('themeDark') || 'Dark mode')
    : (tr('themeLight') || 'Light mode');

  cd.innerHTML = `
    <h1><img src="logo.svg" alt="${tr('title')}" style="display:block;width:100%;max-width:420px;margin:0 auto"></h1>
    <p class="m">${tr('intro')}</p>

    <div class="auth-row">
      <span class="m">${tr('signedInAs') || 'Signed in as'} <b id="profileName">${profileName}</b>
        <small>(${provider})</small></span>
      <button type="button" id="btnGoogle" class="btn-google">${tr('signInGoogle') || 'Sign in with Google'}</button>
    </div>

    <div id="panelRace" class="mode-panel">
      <label>${tr('circuit')}<select id=sc>${C.map((c, i) => `<option value=${i}${i === ci ? ' selected' : ''}>${i + 1}. ${c[0]}</option>`).join('')}</select></label>
      <label>${tr('laps')}<input id=sl type=number min=1 max=200 value=${laps}></label>
      <label>${tr('team')}<select id=st>${TM.map((t, i) => `<option value=${i}${i === tm ? ' selected' : ''}>${t[0]}</option>`).join('')}</select></label>
      <label>${tr('grid')}<select id=sg>
        <option value=0${slot === 0 ? ' selected' : ''}>${tr('pole')}</option>
        <option value=9${slot === 9 ? ' selected' : ''}>P10</option>
        <option value=19${slot === 19 ? ' selected' : ''}>P20</option>
      </select></label>
      <label>${tr('playerNumber')}<input id=sn type=number min=1 max=99 value=${(PROFILE && PROFILE.number) || weekend.num || NUMS[DRIVERS[tm * 2 + 1][0]]}></label>
      <label>${tr('difficulty')}<select id=sd>${DIFFS.map((d, i) => `<option value=${i}${i === AI_DIFF ? ' selected' : ''}>${tr(d.k)}</option>`).join('')}</select></label>
      <button class=go id=fp>${tr('practiceTime')}</button>
      <button class=go id=qu style="background:#335">${tr('qualifyingTime')}</button>
      <button class=go id=gb style="background:#070">${tr('race')}</button><button class=go id=tt style="background:#7a2bbf">Time Trial (solo, no time limit)</button><button class=go id=so style="background:#0a6a8a">Solo Race (no rivals)</button>
    </div>

    <p class="m"><b>${tr('drive')}</b> <span id=driveHelp>${tr('driveHelp')}</span></p>`;

  const cf = $('#champFormat');
  if (cf && typeof CAREER !== 'undefined') {
    cf.value = CAREER.format || 'race';
    const help = $('#champFormatHelp');
    const updateHelp = () => {
      if (!help) return;
      if (cf.value === 'race') help.textContent = tr('champRaceOnlyHelp') || 'No qualifying – you start last on the grid.';
      else if (cf.value === 'quali_race') help.textContent = tr('champQualiRaceHelp') || 'Qualifying sets the grid, then the race.';
      else help.textContent = tr('champFullHelp') || 'Practice, then qualifying, then the race.';
    };
    updateHelp();
    cf.onchange = updateHelp;
  }

  const start = mode => {
    Audio.init();
    Audio.resume();
    const v = id => +$('#' + id).value;
    AI_DIFF = Math.max(0, Math.min(DIFFS.length - 1, v('sd') | 0));
    localStorage.setItem('pitwall-ai-diff', AI_DIFF);
    { const n = Math.max(1, Math.min(99, v('sn') | 0)), seat = NUMS[DRIVERS[v('st') * 2 + 1][0]]; weekend.num = n === seat ? 0 : n; }
    localStorage.setItem('pitwall-number', weekend.num);
    weekend.ci = v('sc'); weekend.tm = v('st'); weekend.laps = Math.max(1, Math.min(200, v('sl') | 0 || 5));
    weekend.grid = null; // a new session from the menu uses the grid selector, not an old qualifying result
    if (typeof CAREER !== 'undefined') { CAREER.active = false; saveCareer(); }
    ov.style.display = 'none';
    setup(v('sc'), weekend.laps, v('st'), weekend.solo ? 0 : v('sg'), mode === 'quali' || weekend.solo === 'tt' ? 0 : 1, mode);
  };
  $('#fp').onclick = () => { weekend.solo = null; weekend.grid = null; start('practice'); };
  $('#tt').onclick = () => { weekend.solo = 'tt'; start('practice'); };
  $('#so').onclick = () => { weekend.solo = 'solo'; start('race'); };
  $('#qu').onclick = () => { weekend.solo = null; start('quali'); };
  $('#gb').onclick = () => { weekend.solo = null; start('race'); };

  const cg = $('#careerGo');
  if (cg) cg.onclick = () => {
    const st = $('#stChamp'); const sd = $('#sdChamp');
    if (st) weekend.tm = +st.value;
    if (sd) { AI_DIFF = +sd.value; localStorage.setItem('pitwall-ai-diff', AI_DIFF); }
    weekend.solo = null;
    startCareerRace();
  };
  const cr = $('#careerReset');
  if (cr) cr.onclick = () => {
    if (confirm(tr('careerResetConfirm') || 'Reset championship progress?')) {
      CAREER = { active: false, round: 0, points: 0, wins: 0, podiums: 0, team: weekend.tm | 0, results: [] };
      saveCareer(); menu();
    }
  };

  const sg = $('#btnGoogle');
  if (sg) sg.onclick = (e) => { e.preventDefault(); tryGoogleSignIn(); };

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
    if ($('#themeSelect')) {
    if ($('#themeLabel')) $('#themeLabel').textContent = tr('theme') || 'Theme';
    if ($('#themeHelp')) $('#themeHelp').textContent = tr('themeHelp') || 'Dark or light interface';
    $('#themeSelect').value = (typeof THEME !== 'undefined' ? THEME : 'dark');
  }
  if ($('#mapScaleLabel')) {
    $('#mapScaleLabel').textContent = tr('mapScale') || tr('largerView') || 'Map scale';
    $('#mapScaleHelp').textContent = tr('mapScaleHelp') || tr('largerViewHelp') || '';
    $('#mapScale').value = MAP_SCALE_PCT;
    $('#mapScaleValue').textContent = MAP_SCALE_PCT + '%';
  }
  if ($('#controlsTitle')) {
    $('#controlsTitle').textContent = tr('controls');
    $('#controlsHelp').textContent = tr('controlsHelp');
    $('#controlsReset').textContent = tr('controlsReset');
    renderControlsList();
  }
  $('#languageSelect').innerHTML = LANGUAGES
    .map(language => `<option value="${language.code}">${language.name}</option>`)
    .join('');
  $('#languageSelect').value = currentLanguage;

  if ($('#btnEditDriver')) {
    $('#btnEditDriver').textContent = tr('editDriver') || 'Edit driver';
  }}

function prettyKey(k) {
  if (!k) return '—';
  const map = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', ' ': 'Space' };
  return map[k] || (k.length === 1 ? k.toUpperCase() : k);
}

function renderControlsList() {
  const list = $('#controlsList');
  if (!list || typeof CONTROL_MAP === 'undefined') return;
  const order = ['up', 'down', 'left', 'right', 'ers', 'pit', 'drs', 'camera'];
  const labelKey = {
    up: 'controlThrottle', down: 'controlBrake', left: 'controlLeft', right: 'controlRight',
    ers: 'controlErs', pit: 'controlPit', drs: 'controlDrs', camera: 'controlCamera'
  };
  list.innerHTML = order.map(action => {
    const label = tr(labelKey[action]) || (CONTROL_LABELS && CONTROL_LABELS[action]) || action;
    return `<div class="control-row" data-action="${action}">
      <span>${label}</span>
      <button type="button" data-bind="${action}">${prettyKey(CONTROL_MAP[action])}</button>
    </div>`;
  }).join('');
  list.querySelectorAll('button[data-bind]').forEach(btn => {
    btn.onclick = () => startControlListen(btn);
  });
}

let controlListenBtn = null;
let controlListenHandler = null;
function startControlListen(btn) {
  if (controlListenBtn) {
    controlListenBtn.classList.remove('listening');
    controlListenBtn.textContent = prettyKey(CONTROL_MAP[controlListenBtn.dataset.bind]);
  }
  controlListenBtn = btn;
  btn.classList.add('listening');
  btn.textContent = tr('pressKey') || 'Press a key…';
  if (controlListenHandler) removeEventListener('keydown', controlListenHandler, true);
  controlListenHandler = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const key = e.key;
    if (key === 'Escape') {
      btn.classList.remove('listening');
      btn.textContent = prettyKey(CONTROL_MAP[btn.dataset.bind]);
      controlListenBtn = null;
      removeEventListener('keydown', controlListenHandler, true);
      controlListenHandler = null;
      return;
    }
    if (['Shift', 'Control', 'Alt', 'Meta'].includes(key)) return;
    setControlBinding(btn.dataset.bind, key);
    btn.classList.remove('listening');
    controlListenBtn = null;
    removeEventListener('keydown', controlListenHandler, true);
    controlListenHandler = null;
    renderControlsList();
  };
  addEventListener('keydown', controlListenHandler, true);
}

renderSettings();
$('#settingsBtn').onclick = () => {
  // Never leave a blank green page under settings
  if (ov.style.display === 'none' && !(R && R.go && !R.shown)) {
    ensureMenuVisible();
  }
  renderSettings();
  $('#settingsOv').style.display = 'flex';
  const lang = $('#languageSelect');
  if (lang) lang.focus();
};
$('#settingsClose').onclick = () => {
  $('#settingsOv').style.display = 'none';
  // Closing settings must not leave only the green canvas
  if (!(R && R.go && !R.shown)) ensureMenuVisible();
};

$('#btnEditDriver') && ($('#btnEditDriver').onclick = () => {
  $('#settingsOv').style.display = 'none';
  driverCustomize({ fromSettings: true });
});


$('#themeSelect') && ($('#themeSelect').onchange = () => {
  applyTheme($('#themeSelect').value);
});
$('#mapScale') && ($('#mapScale').oninput = $('#mapScale').onchange = () => {
  setMapScale($('#mapScale').value);
  if ($('#mapScaleValue')) $('#mapScaleValue').textContent = MAP_SCALE_PCT + '%';
});
$('#controlsReset') && ($('#controlsReset').onclick = () => {
  resetControlMap();
  renderControlsList();
});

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
