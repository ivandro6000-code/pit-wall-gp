/* Race setup, pit, SC/VSC, weather, engineer, penalties */
// ── Setup race ────────────────────────────────────────────────
function setup(ci, laps, tm, slot, ty0, mode) {
  mode = mode || 'race';
  build(ci);
  weekend.ci = ci; weekend.tm = tm; weekend.laps = laps;
  cfg = [ci, laps, tm, slot, ty0, mode];
  DEBRIS = []; TYRE_FX = []; SPRAY = []; RAIN_DROPS = [];
  const cars = [];

  const rainP = RAIN_CHANCE[ci] != null ? RAIN_CHANCE[ci] : 0.35;
  let wxIdx;
  if (mode !== 'race') {
    wxIdx = Math.random() < Math.max(0.75, 1 - rainP * 0.5) ? 0 : 1;
  } else {
    const r = Math.random();
    if (r < 1 - rainP * 0.85) wxIdx = 0;
    else if (r < 1 - rainP * 0.25) wxIdx = 1;
    else wxIdx = 2;
  }
  const weather = WX[wxIdx];

  // Team strength – full race pace, slight spread front to back (2026 order)
  // RBR, Ferrari, Mercedes, McLaren, Aston, Alpine, Williams, Racing Bulls, Haas, Audi, Cadillac
  const teamStr = [1.028, 1.022, 1.030, 1.025, 1.005, 0.998, 0.995, 0.992, 0.988, 0.985, 0.978];
  // The player's three-letter code must not match another driver's (e.g. "Hamza" -> HAM)
  let myCode = typeof playerCode === 'function' ? playerCode() : 'YOU';
  if (DRIVERS.some((d, i) => i !== tm * 2 + 1 && d[0] === myCode)) myCode = 'YOU';
  for (let k = 0; k < DRIVERS.length; k++) {
    const t = k >> 1;
    const me = k === tm * 2 + 1;
    const tr = DRIVER_TRAITS[DRIVERS[k][0]] || [0, .7, .7, 0, .8];
    const sk = me ? 1 : ((teamStr[t] || 0.98) + tr[0]) * (0.996 + Math.random() * 0.008);
    // AI always puts the right rubber on for the weather (never hards in the rain)
    let aiTyre;
    if (wxIdx === 2) aiTyre = 4;                         // heavy rain → full wet
    else if (wxIdx === 1) aiTyre = Math.random() < 0.15 ? 4 : 3; // light rain → inters (rarely wet)
    else if (mode === 'quali') aiTyre = 0;                // dry quali → soft
    else aiTyre = Math.random() * 3 | 0;                  // dry race → S/M/H
    cars.push({
      code: me ? myCode : DRIVERS[k][0],
      name: me ? ((typeof PROFILE !== 'undefined' && PROFILE.name) ? PROFILE.name : 'You') : DRIVERS[k][1],
      col: TM[t][1],
      team: t,
      skill: sk, q: sk + (Math.random() - 0.5) * 0.004, me,
      atk: me ? .8 : Math.max(.3, Math.min(1, (tr[1] + (Math.random() - .5) * .08) * DIFFS[AI_DIFF].agg)),
      def: me ? .8 : Math.max(.3, Math.min(1, (tr[2] + (Math.random() - .5) * .08) * DIFFS[AI_DIFF].agg)),
      brk: me ? 0 : Math.max(-1, Math.min(1, (tr[3] || 0) + (Math.random() - .5) * .12)),
      cons: me ? 1 : Math.max(.3, Math.min(1, (tr[4] == null ? .8 : tr[4]) + (Math.random() - .5) * .06)),
      lapF: 1,
      atkSide: 0, atkT: 0, defSide: 0, defT: 0, defOff: null, defMoves: 0, defTgt: null, drs: false,
      garageSlot: k % 2,
      v: 0, w: 0, t: me ? ty0 : aiTyre, tyreT: mode === 'race' ? blanketTemp(me ? ty0 : aiTyre) : 30, blanket: true,
      dmg: 0, best: 0, last: 0, ls: 0, lapN: 0,
      hold: 0, pit: 0, lp: -1, off: 0, lane: 0, tOff: 0, pl: 0,
      grain: 0, blister: 0
    });
  }

  // Car numbers: the player's choice (1–99); an AI driver with the same number gets the player's default seat number
  {
    const seat = NUMS[DRIVERS[tm * 2 + 1][0]];
    const mine = weekend.num >= 1 && weekend.num <= 99 ? weekend.num : seat;
    cars.forEach(c => {
      if (c.me) c.num = mine;
      else { c.num = NUMS[c.code]; if (c.num === mine) c.num = seat; }
    });
  }

  cars.forEach(c => {
    if (mode === 'race') {
      const l0 = [3, 5, 8, 5, 6][c.t] + (Math.random() * 2 | 0);
      c.pl = !c.me && l0 <= laps - 2 ? l0 : 0;
    } else c.pl = 0;
  });

  const me = cars.find(c => c.me);
  let g2;
  if (mode === 'race' && weekend.grid && weekend.grid.length) {
    // Start from qualifying order
    const byCode = {};
    cars.forEach(c => { byCode[c.code] = c; });
    g2 = weekend.grid.map(code => byCode[code]).filter(Boolean);
    cars.forEach(c => { if (!g2.includes(c)) g2.push(c); });
  } else {
    g2 = cars.filter(c => !c.me).sort((a, b) => b.q - a.q);
    const last = Math.max(0, g2.length); // insert index = last place among final grid
    g2.splice(Math.max(0, Math.min(last, slot | 0)), 0, me);
  }

  const isRace = mode === 'race';
  const boxFrac = () => PIT_BOX_IDX / Math.max(1, PPx.length - 1);

  GRID_SLOTS = [];
  g2.forEach((c, k) => {
    if (isRace) {
      const gridD = -(k + 1) * 40;
      c.D = gridD - L;
      c.lane = c.off = k % 2 ? 24 : -24;
      c.gridPos = k + 1; // 1 = pole
      [c.x, c.y, c.a] = at(c.D, c.off);
      c.garage = false;
      c.formed = false;
      c.formationBaseOff = c.off;
      GRID_SLOTS.push({ D: gridD, off: c.off, pos: k + 1, code: c.code, col: c.col, me: !!c.me });
    } else {
      c.gridPos = 0;
      // FP / Quali: each driver starts in their own nearby garage bay.
      const tPit = teamGarageFrac(c.team != null ? c.team : 0, c.garageSlot);
      c.garage = true;
      c.inPit = true;
      c.pitT = tPit;
      c.D = 0;
      c.v = 0;
      c.off = 0;
      c.lane = 0;
      // Stagger AI releases; the player's car auto-releases after a short pause.
      // Stagger releases so pit lane does not pack up; teammates get extra gap
      const teamMateBoost = (k % 2) * (6 + Math.random() * 8);
      c.releaseAt = c.me ? 3 : 5 + teamMateBoost + Math.random() * (mode === 'quali' ? 50 : 85);
      const p = garagePose(tPit, 0);                    // parked nose-in inside the bay
      c.x = p[0]; c.y = p[1]; c.a = p[2];
    }
  });

  Object.assign(me, {
    dmg: 0, vx: 0, vy: 0, nt: ty0 == 2 ? 1 : 2,
    // Race: lapN 0 on the grid behind the line; FP/Q: 0 from pits
    lapN: 0, lp0: 0, ls: 0, best: 0, last: 0,
    pi: 0,
    ers: 100, drs: false, drsAvail: false, gear: 1,
    inPit: !isRace, pitT: isRace ? 0 : boxFrac(),
    pitStopped: false, pitDone: !isRace, garage: !isRace,
    autoGarageRelease: !isRace, releaseAt: 3,
    tl: 0, pen: 0, tlOut: false, lapBad: false,
    punc: 0, pside: 1, pTyre: 0, spinT: 0, spinDir: 1,
    tw: [0, 0, 0, 0], dz: [0, 0, 0, 0], tyreT: isRace ? blanketTemp(ty0) : 30, blanket: true,
    crossedStart: false, // ignore S/F until we've actually started the first lap
    secT: [0, 0, 0], secBest: [0, 0, 0], secLast: [0, 0, 0],
    secI: 0, secClock: 0,
    dtPen: 0, sgPen: 0, timePen: 0, dtBy: 0,
    servingSG: false, servingDT: false, servingTimePen: false,
    grain: 0, blister: 0
  });
  me.team = tm;
  me.lapLog = [];
  me.engTip = '';
  me.showLaps = false;
  if (!isRace) {
    me.pitT = teamGarageFrac(tm, me.garageSlot);
    const p = garagePose(me.pitT, 0);
    me.x = p[0]; me.y = p[1]; me.a = p[2];
    me.D = 0; me.v = 0; me.vx = 0; me.vy = 0;
    me.engTip = mode === 'quali' ? et('tipQuali') : et('tipPractice');
  } else {
    // Keep grid distance (negative = behind the line) — don't rebuild D from lapN yet
    me.pi = Math.floor(((me.D % L + L) % L) / step) % N;
  }
  me.prev = me.pi;

  R = {
    cars, me, laps: isRace ? laps : 40,
    mode, // 'practice' | 'quali' | 'race'
    ci, // circuit index
    sessT: mode === 'practice' || mode === 'quali' ? 300 : 0, // 5 min FP & Quali
    t: 0, lt: 0,
    goT: isRace ? 4.8 + Math.random() * .8 : 0.4, // FP/Q: no race lights
    formation: isRace,
    adapt: 1, pm: null, // AI pace matching (ai.js)
    go: false,
    o: cars.slice(), pitReq: 0,
    sc: 0, scD: 0, scT: 0, flag: 0,
    scPhase: null,
    scPitT: 0,
    scX: 0, scY: 0, scA: 0,
    yellowT: 0,
    redT: 0,
    redPhase: null,
    redTotal: 0,
    scV: 145, scCatch: false, scGone: false, scIn: false, restartD: 0, scPitOut: false, skids: [], skT: 0, noDrsT: 0, note: '', noteT: 0,
    // No SC/red in practice or quali — first random incident is rare / late
    inc: isRace ? 90 + Math.random() * 120 : 1e9,
    cx: me.x, cy: me.y,
    z: Math.min(innerWidth, innerHeight) / 640,
    weather, wxIdx,
    wxTimer: 0,
    wxNextLap: isRace ? (15 + Math.floor(Math.random() * 6)) : 999, // next weather check after 15–20 laps
    wxLastLap: 0,
    eng: '', engT: 0, engCD: 4,
    bestS: [0, 0, 0], // session best sector times
    startSfx: false, goSfx: false
  };

  applySolo();
  $('#wxInd').textContent = weather.icon + ' ' + weatherName(wxIdx);
  const intro = mode === 'practice' ? et('introPractice') : mode === 'quali' ? et('introQuali') : et('introRace');
  setTimeout(() => eng(et('pre') + intro + et('wx', weatherName(wxIdx))), 600);
  lastDrs = false;
  Audio.init();
  Audio.resume();
  R.tyreSel = true; tsRender();
}

// ── Enter / exit pit ──────────────────────────────────────────
function enterPit() {
  const m = R.me;
  m.inPit = true;
  m.pitT = 0;
  m.pitStopped = false;
  m.pitLat = FAST_LAT;                                   // cars arrive in the fast lane
  m.servingSG = false;
  m.servingDT = false;
  m.pitDone = false;
  m.vx = m.vy = 0;
  m.v = 0;
  const p = pitAt(0);
  m.x = p[0]; m.y = p[1]; m.a = p[2];
  R.pitReq = 0;
  // Priority: stop-go must stop at YOUR team box; drive-through skips the box
  if (m.sgPen > 0) {
    tlNote('STOP-GO – stop at ' + TM[m.team][0] + ' box. Crew cannot work for 10s.');
    engSay('sgBox');
  } else if (m.dtPen > 0) {
    m.servingDT = true;
    m.pitDone = true; // do not stop – pure drive-through
    tlNote('DRIVE-THROUGH – pit lane limit, do not stop, exit.');
    engSay('dtGo');
  }
  Audio.sfx('pit');
}

function exitPit() {
  const m = R.me;
  m.tlOut = true;
  m.inPit = false;
  m.pitT = 0;
  m.pitStopped = false;
  if (m.servingDT && m.dtPen > 0) {
    m.dtPen--;
    m.servingDT = false;
    if (m.dtPen <= 0 && m.sgPen <= 0) m.dtBy = 0;
    tlNote('DRIVE-THROUGH SERVED' + (m.dtPen || m.sgPen ? ' – more penalties pending' : ''));
    engSay('dtServed');
  }
  m.servingSG = false;
  const [ex, ey, ea] = at(PN * step, PS * (W / 2 + 6));
  m.x = ex; m.y = ey; m.a = ea;
  m.vx = Math.cos(ea) * 70;
  m.vy = Math.sin(ea) * 70;
  m.v = 70;
}

const tlNote = s => { R.note = s; R.noteT = 4; R.noteFia = false; };
/** Steward / FIA notice – shows the FIA mark on the banner */
const fiaNote = (s, kind) => {
  R.note = s;
  R.noteT = kind === 'penalty' ? 5.5 : 4.5;
  R.noteFia = true;
  R.noteKind = kind || 'warn'; // 'warn' | 'penalty'
};
function speakEng(s) {
  try {
    if (!window.speechSynthesis) return;
    const text = String(s || '').replace(/^[^:：]{2,24}[:：]\s*/, '').trim();   // drop the "Engineer:" prefix in any language
    if (!text) return;
    const LC = { en: 'en', pt: 'pt', es: 'es', fr: 'fr', it: 'it', ru: 'ru' }[currentLanguage] || 'en';
    const u = new SpeechSynthesisUtterance(text);
    u.lang = LC;
    u.rate = 1.08;
    u.pitch = 0.92;
    u.volume = 1;
    const voices = speechSynthesis.getVoices() || [];
    const inLang = voices.filter(x => (x.lang || '').toLowerCase().startsWith(LC));
    const v = inLang.find(x => /male|daniel|george|google|microsoft|alex|thomas|luca|pablo|jorge|joao|ivan|pavel/i.test(x.name)) || inLang[0];
    if (v) u.voice = v;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  } catch (e) {}
}
// Engineer radio: voice only (no text under the table)
const eng = s => {
  R.eng = s;
  R.engT = 2.2; // short “on air” marker only
  speakEng(s);
};
// Warm up voices list (some browsers load async)
if (typeof speechSynthesis !== 'undefined') {
  speechSynthesis.getVoices();
  speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices();
}

// Retire a car: dnf + tow timer. kind = 'track' | 'barrier'
function retireCar(c, kind) {
  if (!c || c.dnf || c.fin) return;
  c.dnf = 1;
  c.v = Math.min(c.v || 0, 40);
  c.towT = 5 + Math.random() * 5; // seconds until recovery vehicle
  c.towed = false;
  c.hidden = false;
  c.towHide = 2.5;
  if (kind === 'track') {
    // leave nearly on the racing line so marshals need a red flag
    if (c.side == null) c.side = (Math.random() < 0.5 ? 1 : -1) * (10 + Math.random() * 20);
  } else {
    // hard into the wall
    if (c.side == null) {
      const sd = Math.random() < 0.5 ? 1 : -1, wi = c.D != null && step ? Math.round(c.D / step) : 0;
      c.side = sd * (wallLim(wi, sd) - Math.random() * 10);   // stopped against the barrier
    }
  }
  // Broken car always leaves black carbon / bodywork on (or near) the track
  const onLine = kind === 'track' || Math.random() < 0.4;
  const cx = c.x != null ? c.x : (X && X[0]) || 0;
  const cy = c.y != null ? c.y : (Y && Y[0]) || 0;
  const ca = c.a != null ? c.a : 0;
  spawnDebris(cx, cy, ca, 7 + (Math.random() * 5 | 0), 55 + Math.random() * 40, onLine);
  // trail of smaller bits along the path the car was taking
  if (c.D != null && L && step) {
    for (let k = 1; k <= 3; k++) {
      const [px, py] = at(c.D - k * 35, (c.off || 0) * (0.6 + Math.random() * 0.5));
      spawnDebris(px, py, ca + Math.PI, 2, 25, onLine && Math.random() < 0.5);
    }
  }
}

// Virtual Safety Car – delta speed limit, no SC car on track
function startVSC(reason) {
  if (!R || R.sc || R.scPhase || R.flag === 4) return;
  R.scPhase = 'vsc';
  R.sc = 0;
  R.flag = 1;
  R.vscT = 10 + Math.random() * 8; // marshal clean time
  R.localY = [];
  R._debSC = R.t;
  tlNote('🟠 VSC – ' + (reason || 'Virtual Safety Car deployed'));
}

// Full Safety Car path starts with yellow phase
function startSC(reason) {
  if (!R || R.sc || R.scPhase || R.flag === 4) return;
  R.flag = 1;
  R.scPhase = 'yellow';
  R.yellowT = 3.5 + Math.random() * 2;
  R.sc = 0;
  R.localY = [];
  R._debSC = R.t;
  tlNote('🟡 ' + (reason || 'Safety Car incoming'));
}

function setWeather(idx, why) {
  const prev = R.wxIdx;
  R.wxIdx = Math.max(0, Math.min(2, idx | 0));
  R.weather = WX[R.wxIdx];
  const el = $('#wxInd');
  if (el) el.textContent = R.weather.icon + ' ' + weatherName(R.wxIdx);
  if (prev === R.wxIdx) return;
  const names = [0, 1, 2].map(weatherName);
  eng(et('rc') + names[prev] + ' → ' + names[R.wxIdx] + (why ? ' – ' + why : ''));
  // AI reacts: box for wet tyres if rain hits, or risk slicks if it dries
  for (const c of R.cars) {
    if (c.me || c.dnf || c.fin) continue;
    if (R.wxIdx >= 1 && !TYR[c.t].wet) c.pl = Math.floor(c.D / L) + 1;
    if (R.wxIdx === 0 && TYR[c.t].wet) c.pl = Math.floor(c.D / L) + 1;
  }
}

function updateWeather(dt) {
  if (!R.go || R.flag === 4 || R.mode !== 'race') return;
  // Weather only re-evaluated every 15–20 leader laps (not constantly)
  const leader = R.o && R.o[0];
  if (!leader) return;
  const leaderLap = Math.max(0, Math.floor(Math.max(0, leader.D) / L));
  if (leaderLap < (R.wxNextLap || 15)) return;
  // Schedule next check 15–20 laps later
  R.wxNextLap = leaderLap + 15 + Math.floor(Math.random() * 6);
  R.wxLastLap = leaderLap;

  const rainP = (R.ci != null && RAIN_CHANCE[R.ci] != null) ? RAIN_CHANCE[R.ci] : 0.35;
  let next = R.wxIdx;
  const r = Math.random();
  // Bias toward staying the same so changes feel rare even on wet tracks
  if (R.wxIdx === 0) {
    const toLight = 0.04 + rainP * 0.22;
    const toHeavy = toLight + 0.01 + rainP * 0.06;
    next = r < 1 - toHeavy ? 0 : r < 1 - (toHeavy - toLight) ? 1 : 2;
  } else if (R.wxIdx === 1) {
    const toDry = 0.45 - rainP * 0.2;
    const toHeavy = 0.12 + rainP * 0.15;
    if (r < toDry) next = 0;
    else if (r < toDry + toHeavy) next = 2;
    else next = 1;
  } else {
    const toLight = 0.35 + (1 - rainP) * 0.2;
    const toDry = 0.12 + (1 - rainP) * 0.12;
    if (r < toDry) next = 0;
    else if (r < toDry + toLight) next = 1;
    else next = 2;
  }
  if (next !== R.wxIdx) {
    const why = next > R.wxIdx ? 'rain building over the circuit' : 'track is drying';
    setWeather(next, why);
  }
}

function engFeedback(m, entry) {
  if (!entry) return et('fbNone');
  if (entry.bad) return et('fbDeleted');
  const best = m.best || entry.t;
  const delta = entry.t - best;
  const tyre = TYR[entry.tyre] ? tyreName(entry.tyre) : '?';
  const secs = entry.sec || [0, 0, 0];
  let tip = '';
  if (delta < 0.002) tip = et('fbPB', fmt(entry.t), tyre);
  else if (delta < 0.15) tip = et('fbClose', fmt(entry.t), delta.toFixed(3));
  else if (delta < 0.4) tip = et('fbMid', fmt(entry.t), delta.toFixed(2));
  else tip = et('fbOff', fmt(entry.t), delta.toFixed(2));
  if (secs[0] && secs[1] && secs[2] && R.bestS) {
    const slow = [0, 1, 2].map(i => ({ i, d: secs[i] - (R.bestS[i] || secs[i]) })).sort((a, b) => b.d - a.d)[0];
    if (slow && slow.d > 0.08) tip += et('fbSector', slow.i + 1);
  }
  if (R.mode === 'quali' && R.wxIdx === 0 && entry.tyre > 0) tip += et('fbSoft');
  if (R.wxIdx >= 1 && entry.tyre < 3) tip += et('fbWet');
  if (R.wxIdx === 0 && entry.tyre >= 3) tip += et('fbDry');
  return tip;
}

function engineerTick(dt) {
  if (!R || !R.go || R.me.fin || R.me.dnf) return;
  if (R.engT > 0) R.engT -= dt;
  // One-shot “good luck” after the start / session release
  if (!R.goodLuckSaid && R.t > 0.4 && R.t < 8) {
    R.goodLuckSaid = true;
    const modeKey = R.mode === 'race' ? 'goodLuckRace' : R.mode === 'quali' ? 'goodLuckQuali' : 'goodLuckPractice';
    eng(et('pre') + (et(modeKey) || et('goodLuck') || 'Good luck – radio is open.'));
    R.engCD = 6;
    return;
  }
  R.engCD = (R.engCD || 0) - dt;
  if (R.engCD > 0) return;

  const m = R.me, lap = Math.max(0, Math.floor(m.D / L)), left = Math.max(0, R.laps - lap);
  const sl = slip(m.t);
  let msg = null;

  // Priority call-outs (race engineer style)
  if (R.scPhase === 'yellow' || R.flag === 1)
    msg = et('yellow');
  else if (R.scPhase === 'track' || R.sc)
    msg = et('sc');
  else if (R.flag === 4)
    msg = et('red');
  else if (m.punc)
    msg = et('punc');
  else if (sl > 0.4)
    msg = R.wxIdx === 2
      ? et('wetHeavy')
      : et('wetLight');
  else if (R.wxIdx === 0 && TYR[m.t].wet && m.w < 50)
    msg = et('dryWetTyre');
  else if (m.dz && m.dz[0] > 60)
    msg = et('fwDmg');
  else if (m.w >= (TYR[m.t].cliff || 70) + 8)
    msg = et('tyreCliff', TYR[m.t].n, Math.round(m.w));
  else if (m.w >= (TYR[m.t].cliff || 70) - 3 && left > 1)
    msg = et('tyreCliffWarn', TYR[m.t].n, Math.round(m.w));
  else if (m.w > 82)
    msg = et('tyreDone');
  else if (m.w > 68 && left > 2)
    msg = et('tyreWear', Math.round(m.w));
  else if (m.tyreT > TWIN[m.t][1] + 5)
    msg = et('tyreHot');
  else if (m.tyreT < TWIN[m.t][0] - 10 && R.t > 8)
    msg = et('tyreCold');
  else if (m.dmg > 55)
    msg = et('dmg');
  else if (m.sgPen > 0)
    msg = et('sgPend');
  else if (m.dtPen > 0)
    msg = et('dtPend');
  else if (m.timePen > 0)
    msg = et('tpPend', m.timePen);
  else if (m.tl >= 2)
    msg = et('tlWarn');
  else if (left === 2)
    msg = et('twoLaps');
  else if (left === 1)
    msg = et('lastLap');
  else if (m.ers < 20 && !R.sc)
    msg = et('ersLow');
  else if (R.t > 8) {
    // Gaps to car ahead / behind (distance → rough time at race pace)
    const ahead = m.rk > 0 ? R.o[m.rk - 1] : null;
    const behind = (R.o && m.rk < R.o.length - 1) ? R.o[m.rk + 1] : null;
    const gapA = ahead ? Math.max(0, ahead.D - m.D) : 0;
    const gapB = behind ? Math.max(0, m.D - behind.D) : 0;
    const secA = gapA / 55; // rough conversion for radio callouts
    const secB = gapB / 55;
    if (Math.random() < 0.45) {
      if (ahead && gapA > 0 && gapA < 400)
        msg = et('gapAhead', ahead.code || 'P' + m.rk, secA < 0.8 ? secA.toFixed(2) : secA.toFixed(1));
      else if (behind && gapB > 0 && gapB < 400)
        msg = et('gapBehind', behind.code || 'P' + (m.rk + 2), secB < 0.8 ? secB.toFixed(2) : secB.toFixed(1));
      else if (m.rk === 0) msg = et('leading');
      else if (gapA > 0 && gapA < 80) msg = et('drsClose');
      else if (Math.random() < 0.25) msg = engJoke();
      else msg = et('pPos', m.rk + 1);
    }
  }

  if (msg) {
    eng(et('pre') + msg);
    R.engCD = 10 + Math.random() * 8;
  } else {
    R.engCD = 3.5;
  }
}

// How badly the tyre is mismatched to the weather (0 = fine, 1 = ice skating)
function slip(ty) {
  if (!R || R.wxIdx === 0) return 0;
  // Slicks in the wet: very bad (soft worst). Inters handle light rain fully; only a bit loose in a downpour.
  if (!TYR[ty].wet) return R.wxIdx === 2 ? 1 : [1, 0.85, 0.7][ty];
  if (ty === 3) return R.wxIdx === 2 ? 0.12 : 0;   // inters: fine in light rain, slight slip in heavy
  return 0;                                         // full wets: designed for heavy rain
}
function dmgZone(m, lx, ly, amt) {   // 0 front wing/nose, 1 rear wing/diffuser, 2 left sidepod, 3 right sidepod
  const z = Math.abs(lx) > Math.abs(ly) ? (lx > 0 ? 0 : 1) : (ly > 0 ? 3 : 2);
  m.dz[z] = Math.min(100, (m.dz[z] || 0) + amt);
  // Front wing is sacrificial and easy to hurt; floor/side hits are rarer but nastier
  if (z === 0) m.dz[0] = Math.min(100, m.dz[0] + amt * 0.25);
}
// Zone effects mirrored from real F1: FW = front aero, RW = rear aero, sides = cooling + drag
function zoneFX(m) {
  const f = (m.dz && m.dz[0] || 0) / 100;
  const r = (m.dz && m.dz[1] || 0) / 100;
  const L = (m.dz && m.dz[2] || 0) / 100;
  const Rgt = (m.dz && m.dz[3] || 0) / 100;
  return {
    // Front wing damage → understeer, less front grip
    frontGrip: 1 - 0.45 * f,
    steerMul: 1 - 0.35 * f,
    // Rear wing / diffuser → less traction, snappy rear
    driveMul: 1 - 0.3 * r,
    rearGrip: 1 - 0.4 * r,
    // Sidepod damage → drag + mild pull toward the damaged side
    dragMul: 1 + 0.25 * (L + Rgt),
    pull: (Rgt - L) * 0.22,
    // Overall pace loss from aero
    topMul: 1 - 0.08 * f - 0.06 * r - 0.05 * (L + Rgt)
  };
}
const wearCol = v => v > 88 ? '#f33' : v > 70 ? '#f90' : v > 45 ? '#fd3' : '#4d4';
const dmgCol = v => v > 75 ? '#f33' : v > 45 ? '#f90' : v > 15 ? '#fd3' : '#8a97a0';
function carWidget(m, x, y) {
  box(x, y, 176, 100);
  const cx = x + 88, cy = y + 52;
  g.font = '10px system-ui'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#aaa'; g.textAlign = 'left'; g.fillText('TYRE LIFE', x + 8, y + 12);
  g.textAlign = 'right'; g.fillText('CAR', x + 168, y + 12);
  // body (zones coloured by damage)
  g.fillStyle = '#556'; g.fillRect(cx - 4, cy - 24, 8, 48);
  g.fillStyle = dmgCol(m.dz[0]); g.fillRect(cx - 14, cy - 32, 28, 5); g.fillRect(cx - 4, cy - 27, 8, 11);
  g.fillStyle = dmgCol(m.dz[1]); g.fillRect(cx - 12, cy + 25, 24, 5); g.fillRect(cx - 4, cy + 12, 8, 13);
  g.fillStyle = dmgCol(m.dz[2]); g.fillRect(cx - 10, cy - 14, 6, 26);
  g.fillStyle = dmgCol(m.dz[3]); g.fillRect(cx + 4, cy - 14, 6, 26);
  g.fillStyle = m.me ? '#fff' : '#ccc'; g.fillRect(cx - 2, cy - 6, 4, 8);
  // tyres FL FR RL RR with remaining-life numbers
  const pos = [[-24, -26], [16, -26], [-24, 10], [16, 10]];
  for (let q = 0; q < 4; q++) {
    const flat = m.punc && m.pTyre === q;
    const wv = flat ? 100 : Math.max(0, Math.min(100, m.w + m.tw[q]));
    const tx0 = cx + pos[q][0], ty0 = cy + pos[q][1];
    g.fillStyle = flat && Math.floor(Date.now() / 250) % 2 ? '#fff' : wearCol(wv);
    g.fillRect(tx0, ty0, 8, 16);
    g.fillStyle = '#fff'; g.textAlign = q % 2 ? 'left' : 'right';
    g.fillText(flat ? 'FLAT' : Math.round(100 - wv) + '%', q % 2 ? tx0 + 14 : tx0 - 6, ty0 + 11);
  }
  g.textAlign = 'left';
  g.fillStyle = '#aaa'; g.fillText('Dmg ' + Math.round(m.dmg) + '%', x + 8, y + 94);
}

function punct(c) {
  if (c.punc || c.inPit || c.dnf || c.fin) return;
  c.punc = 1; c.pside = Math.random() < .5 ? 1 : -1; c.pTyre = Math.random() * 4 | 0;
  if (c.me) { tlNote('💥 PUNCTURE – box, box! (P arms the pit)'); R.pitReq = 1; Audio.sfx('collision'); }
  else c.pl = Math.floor(c.D / L) + 1;   // AI dives into the pits at the next chance
}

// Nearest car on TRACK in front (dir=1) or behind (dir=-1) that is actually racing. Used outside races,
// where R.o is ordered by best lap and not by position. Returns a proxy whose D is unwrapped relative to c.
function nearestOnTrack(c, dir, skipFin) {
  let best = null, bg = 1e9;
  for (const o of R.cars) {
    if (o === c || o.pit || o.hold > 0 || o.inPit || o.dnf || o.garage || o.hidden || (skipFin && o.fin)) continue;
    const g = ((((o.D - c.D) * dir) % L) + L) % L;
    if (g < 0.5 || g > L * 0.5 || g >= bg) continue;
    bg = g; best = o;
  }
  if (!best) return null;
  const p = Object.create(best);
  p.D = c.D + dir * bg;
  return p;
}

// Nearest car ahead that is actually racing (skips pitting/stopped cars); the SC counts once it is in front
function ahead(c) {
  let a = null;
  if (R.mode !== 'race') a = nearestOnTrack(c, 1, false);
  else for (let k = c.rk - 1; k >= 0; k--) {
    const o = R.o[k];
    if (!o.pit && !(o.hold > 0) && !o.inPit && !o.dnf && !o.garage) { a = o; break; }
  }
  if (R.scPhase === 'track' && !R.scGone && R.scD > c.D && (!a || R.scD < a.D)) return { D: R.scD, v: R.scV };
  return a;
}

// Dirty air: loss of front grip when following closely (wake of the car ahead).
// Ground-effect era cars still lose significant front downforce in the turbulent
// wake; the penalty is strongest inside ~1 s and fades by ~2.5–3 s gap.
function dirtyAir(m) {
  if (!R || R.sc || R.scPhase || R.flag === 1 || R.flag === 4) return 1;
  const a = ahead(m);
  if (!a || a.D == null) return 1;
  const gap = a.D - m.D;
  if (gap <= 0 || gap > 220) return 1;
  // Full hit under ~0.5 s gap, measurable out to ~220 units
  const close = 1 - Math.min(1, gap / 220);
  // Up to ~32 % front-aero loss when glued to the car ahead
  return 1 - 0.32 * close * close;
}

// +5s / +10s time penalty: served at next pit stop BEFORE crew works, or added at finish
// FP / Quali: no time penalties – only lap invalidation is used elsewhere.
function issueTimePen(m, sec, reason) {
  if (R && R.mode !== 'race') {
    if (m.me) fiaNote('FIA · Warning – ' + reason + ' · lap time deleted', 'warn');
    if (m.me) m.lapBad = true;
    return;
  }
  m.timePen = (m.timePen || 0) + sec;
  const who = m.me ? 'YOU' : (m.code || 'AI');
  fiaNote('FIA · +' + sec + 's → ' + who + ' – ' + reason, 'penalty');
  if (m.me) engSay('timePenSet', sec);
  Audio.sfx('collision');
}
// Drive-through: enter pit lane, do not stop, exit (FIA-style)
function issueDT(m, reason) {
  if (R && R.mode !== 'race') {
    if (m.me) fiaNote('FIA · Warning – ' + reason + ' · lap time deleted', 'warn');
    if (m.me) m.lapBad = true;
    return;
  }
  m.dtPen = (m.dtPen || 0) + 1;
  m.dtBy = Math.floor(Math.max(0, m.D) / L) + 3;
  if (m.me) R.pitReq = 1;
  const who = m.me ? 'YOU' : (m.code || 'AI');
  fiaNote('FIA · DRIVE-THROUGH → ' + who + ' – ' + reason, 'penalty');
  if (m.me) engSay('dtSet');
  if (!m.me) m.pl = Math.floor(Math.max(0, m.D) / L) + 1;
  Audio.sfx('collision');
}
// Stop-go: stop at YOUR team box for 10s; crew cannot work (no tyres/wing)
function issueSG(m, reason) {
  if (R && R.mode !== 'race') {
    if (m.me) fiaNote('FIA · Warning – ' + reason + ' · lap time deleted', 'warn');
    if (m.me) m.lapBad = true;
    return;
  }
  m.sgPen = (m.sgPen || 0) + 1;
  m.dtBy = Math.floor(Math.max(0, m.D) / L) + 3;
  if (m.me) R.pitReq = 1;
  const who = m.me ? 'YOU' : (m.code || 'AI');
  fiaNote('FIA · STOP-GO 10s → ' + who + ' – ' + reason, 'penalty');
  if (m.me) engSay('sgSet');
  if (!m.me) { m.pl = Math.floor(Math.max(0, m.D) / L) + 1; m.sgAI = 10; }
  Audio.sfx('collision');
}

function sectorOf(D) {
  const along = ((D % L) + L) % L;
  return Math.min(2, Math.floor(along / (L / 3)));
}

function tickSectors(m) {
  if (!m.crossedStart || m.inPit || m.garage || !R.go) return;
  const sec = sectorOf(m.D);
  if (m.secI == null) { m.secI = sec; m.secClock = R.t; return; }
  if (sec === m.secI) return;
  // Completed sector m.secI (handle wrap 2→0 as lap sector 3 already timed on lap complete)
  if (sec === (m.secI + 1) % 3 || (m.secI === 2 && sec === 0)) {
    const st = R.t - (m.secClock || R.t);
    if (st > 0.4 && st < 120) {
      m.secT = m.secT || [0, 0, 0];
      m.secT[m.secI] = st;
      if (!m.secBest) m.secBest = [0, 0, 0];
      if (!m.secBest[m.secI] || st < m.secBest[m.secI]) m.secBest[m.secI] = st;
      if (!R.bestS) R.bestS = [0, 0, 0];
      if (!R.bestS[m.secI] || st < R.bestS[m.secI]) R.bestS[m.secI] = st;
    }
    if (m.secI === 2 && sec === 0) {
      // full lap sectors stored
      m.secLast = (m.secT || [0, 0, 0]).slice();
    }
  }
  m.secI = sec;
  m.secClock = R.t;
}

function secColor(t, bestPersonal, bestSession) {
  if (!t) return '#888';
  if (bestSession && t <= bestSession + 0.001) return '#c6f'; // purple – session best
  if (bestPersonal && t <= bestPersonal + 0.001) return '#4d4'; // green – personal best
  return '#fd3'; // yellow – slower
}


// ── Pre-race track flyover (important corners + grid) ─────────
/**
 * Pre-race package modelled on modern F1 games / broadcast opens:
 *  1) Establish – wide shot of the start/finish
 *  2) Grid walk – continuous camera dolly from pole to the back with name plates
 *  3) Circuit tour – smooth path around the track + landmarks
 *  4) Settle on the player’s grid slot before lights / formation
 */
function startTrackFlyover() {
  if (!R || !N || !X) return;
  if (typeof buildLandmarks === 'function' && (!LANDMARKS || !LANDMARKS.length)) {
    const ci = (typeof weekend !== 'undefined' && weekend.ci != null) ? weekend.ci : (R.ci | 0);
    try { buildLandmarks(ci | 0); } catch (e) {}
  }

  const byCode = {};
  if (R.cars) for (const c of R.cars) byCode[c.code] = c;

  // Grid in race order: pole (P1) → last  (F1 game / TV style)
  const slots = (typeof GRID_SLOTS !== 'undefined' && GRID_SLOTS.length)
    ? GRID_SLOTS.slice().sort((a, b) => a.pos - b.pos)
    : [];
  const gridDrivers = slots.map(s => {
    const car = byCode[s.code];
    const p = at(s.D, s.off || 0);
    return {
      pos: s.pos,
      code: s.code,
      name: (car && car.name) ? car.name : s.code,
      col: s.col || (car && car.col) || '#888',
      me: !!(s.me || (car && car.me)),
      x: p[0], y: p[1],
      D: s.D, off: s.off
    };
  });

  // Dense smooth circuit path
  const path = [];
  const samples = 56;
  for (let k = 0; k <= samples; k++) {
    const frac = k / samples;
    const i = Math.floor(frac * N) % N;
    path.push({
      x: X[i], y: Y[i],
      z: 0.88 + 0.1 * Math.sin(frac * Math.PI * 2)
    });
  }
  if (LANDMARKS && LANDMARKS.length) {
    for (const L of LANDMARKS) {
      let best = 0, bestD = 1e15;
      for (let k = 0; k < path.length; k++) {
        const d = (path[k].x - L.x) ** 2 + (path[k].y - L.y) ** 2;
        if (d < bestD) { bestD = d; best = k; }
      }
      const label = L.type ? String(L.type).replace(/^\w/, c => c.toUpperCase()) : 'Landmark';
      for (let s = -4; s <= 4; s++) {
        const idx = best + s;
        if (idx < 1 || idx >= path.length - 1) continue;
        const u = 1 - Math.abs(s) / 5;
        const blend = u * u * (3 - 2 * u) * 0.8;
        path[idx] = {
          x: path[idx].x + (L.x - path[idx].x) * blend,
          y: path[idx].y + (L.y - path[idx].y) * blend,
          z: path[idx].z + 0.32 * blend,
          label: s === 0 ? label : path[idx].label
        };
      }
    }
  }

  const circuitName = (typeof C !== 'undefined' && weekend && C[weekend.ci])
    ? C[weekend.ci][0]
    : 'Grand Prix';

  // Timings (broadcast-style, not rushed)
  const establishDur = 2.4;
  const perCar = 0.72;          // continuous dolly – time budget per grid slot
  const gridDur = Math.max(4, gridDrivers.length * perCar);
  const tourDur = 12;
  const settleDur = 2.2;

  // Start camera above pole / start line
  let sx = X[0], sy = Y[0];
  if (gridDrivers[0]) { sx = gridDrivers[0].x; sy = gridDrivers[0].y; }

  R.flyover = {
    t: 0,
    phase: 'establish', // establish → grid → tour → settle
    circuitName,
    gridDrivers,
    path,
    establishDur,
    gridDur,
    tourDur,
    settleDur,
    perCar,
    focusIdx: 0,
    sx, sy, sz: 0.7,
    label: circuitName
  };
  R.flyoverSkip = false;
  R.gridIntro = null;
  R.cx = sx; R.cy = sy; R.flyZ = 0.7;
  // Park every car on its painted grid box for the open (formation still uses D behind the line)
  if (R.cars && gridDrivers.length) {
    const byCode = {};
    for (const c of R.cars) byCode[c.code] = c;
    for (const d of gridDrivers) {
      const c = byCode[d.code];
      if (!c) continue;
      c.x = d.x; c.y = d.y;
      const ang = at(d.D, d.off || 0)[2];
      c.a = ang;
      c.v = 0; c.vx = 0; c.vy = 0;
      c.blanket = true;
      // Keep logical grid D for lights; visual matches the slot
      if (c.gridPos) {
        c.D = -c.gridPos * 40;
        c.off = d.off;
        c.lane = d.off;
      }
    }
  }
  if (typeof tlNote === 'function') tlNote('Race open – Space / Enter to skip');
}

function updateFlyover(dt) {
  if (!R || !R.flyover) return false;
  const f = R.flyover;
  if (R.flyoverSkip) {
    R.flyover = null; R.flyZ = null; R.gridIntro = null;
    return false;
  }
  f.t += dt;

  let targetX = f.sx, targetY = f.sy, targetZ = f.sz;
  let label = f.label;
  R.gridIntro = null;

  const ease = (t) => t * t * (3 - 2 * t);

  if (f.phase === 'establish') {
    // Wide establishing shot drifting slightly along the start straight
    const u = Math.min(1, f.t / f.establishDur);
    const i0 = 0;
    const i1 = Math.min(N - 1, Math.floor(N * 0.06));
    targetX = X[i0] + (X[i1] - X[i0]) * ease(u);
    targetY = Y[i0] + (Y[i1] - Y[i0]) * ease(u);
    targetZ = 0.65 + 0.1 * u;
    label = f.circuitName;
    if (f.t >= f.establishDur) { f.phase = 'grid'; f.t = 0; }
  }

  if (f.phase === 'grid') {
    const drivers = f.gridDrivers || [];
    if (!drivers.length) {
      f.phase = 'tour'; f.t = 0;
    } else {
      // Continuous parameter along the whole grid (no hard cuts)
      const u = Math.min(0.999, f.t / f.gridDur);
      const ue = ease(u);
      const fIdx = ue * (drivers.length - 1);
      const i = Math.min(drivers.length - 2, Math.floor(fIdx));
      const local = fIdx - i;
      const s = ease(local);
      const a = drivers[i], b = drivers[i + 1];
      targetX = a.x + (b.x - a.x) * s;
      targetY = a.y + (b.y - a.y) * s;
      targetZ = 1.5;
      // Focus card on the nearer driver
      const focus = s < 0.5 ? a : b;
      f.focusIdx = focus.pos - 1;
      R.gridIntro = [focus]; // single lower-third style plate
      label = 'P' + focus.pos + '  ' + focus.name;
      if (f.t >= f.gridDur) { f.phase = 'tour'; f.t = 0; R.gridIntro = null; }
    }
  }

  if (f.phase === 'tour') {
    const path = f.path || [];
    if (path.length < 2) { f.phase = 'settle'; f.t = 0; }
    else {
      const u = Math.min(1, f.t / f.tourDur);
      const ue = ease(u);
      const segF = ue * (path.length - 1);
      const i = Math.min(path.length - 2, Math.floor(segF));
      const local = segF - i;
      const s = ease(local);
      const a = path[i], b = path[i + 1];
      const p0 = path[Math.max(0, i - 1)];
      const p3 = path[Math.min(path.length - 1, i + 2)];
      const t2 = s * s, t3 = t2 * s;
      const cr = (q0, q1, q2, q3) =>
        0.5 * ((2 * q1) + (-q0 + q2) * s + (2 * q0 - 5 * q1 + 4 * q2 - q3) * t2 + (-q0 + 3 * q1 - 3 * q2 + q3) * t3);
      targetX = cr(p0.x, a.x, b.x, p3.x);
      targetY = cr(p0.y, a.y, b.y, p3.y);
      targetZ = (a.z || 1) + ((b.z || 1) - (a.z || 1)) * s;
      label = b.label || a.label || 'Circuit tour';
      if (u >= 1) { f.phase = 'settle'; f.t = 0; }
    }
  }

  if (f.phase === 'settle') {
    // Frame the player’s grid slot like the game handing control back
    const me = (f.gridDrivers || []).find(d => d.me) || (f.gridDrivers || [])[0];
    if (me) {
      targetX = me.x; targetY = me.y; targetZ = 1.35;
      label = me.me ? ('Your grid – P' + me.pos) : ('P' + me.pos + '  ' + me.name);
      R.gridIntro = [me];
    }
    if (f.t >= f.settleDur) {
      R.flyover = null; R.flyZ = null; R.gridIntro = null;
      return false;
    }
  }

  // Soft follow – broadcast crane feel (no snaps)
  const k = 1 - Math.exp(-dt * 2.6);
  f.sx += (targetX - f.sx) * k;
  f.sy += (targetY - f.sy) * k;
  f.sz += (targetZ - f.sz) * k;
  R.cx = f.sx;
  R.cy = f.sy;
  R.flyZ = f.sz;
  f.label = label;
  return true;
}

