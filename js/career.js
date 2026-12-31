/* Career mode + local profile (optional Google sign-in when client id is set) */
const GOOGLE_CLIENT_ID = localStorage.getItem('pitwall-google-client-id') || ''; // set your OAuth client id to enable real Google

function defaultProfile() {
  return {
    name: 'Driver',
    provider: 'guest',
    id: 'guest',
    number: 99,
    team: 3,          // McLaren by default
    customized: false
  };
}
function loadProfile() {
  try {
    const p = JSON.parse(localStorage.getItem('pitwall-profile') || 'null');
    if (!p) return defaultProfile();
    return {
      ...defaultProfile(),
      ...p,
      number: Math.max(1, Math.min(99, (p.number | 0) || 99)),
      team: Math.max(0, Math.min((typeof TM !== 'undefined' ? TM.length : 11) - 1, p.team | 0))
    };
  } catch (e) {
    return defaultProfile();
  }
}
function saveProfile(p) {
  localStorage.setItem('pitwall-profile', JSON.stringify(p));
  PROFILE = p;
  // Keep weekend in sync for race setup
  if (typeof weekend !== 'undefined') {
    weekend.tm = PROFILE.team | 0;
    weekend.num = PROFILE.number | 0;
  }
}
let PROFILE = loadProfile();

function playerCode() {
  const n = (PROFILE && PROFILE.name) ? String(PROFILE.name).trim() : 'YOU';
  const letters = n.replace(/[^a-zA-Z]/g, '').toUpperCase();
  if (letters.length >= 3) return letters.slice(0, 3);
  if (letters.length > 0) return (letters + 'XXX').slice(0, 3);
  return 'YOU';
}
function applyPlayerIdentity() {
  if (typeof weekend === 'undefined' || !PROFILE) return;
  weekend.tm = PROFILE.team | 0;
  weekend.num = PROFILE.number | 0;
}

function loadCareer() {
  try {
    const c = JSON.parse(localStorage.getItem('pitwall-career') || 'null');
    if (c && typeof c.round === 'number') return c;
  } catch (e) {}
  return {
    active: false,
    round: 0,           // index into C[]
    points: 0,
    wins: 0,
    podiums: 0,
    team: 3,            // default McLaren
    format: 'race',     // 'race' | 'quali_race' | 'full'
    phase: null,        // within a weekend: 'practice' | 'quali' | 'race'
    results: []         // {ci, pos, pts}
  };
}
function saveCareer() {
  localStorage.setItem('pitwall-career', JSON.stringify(CAREER));
}
let CAREER = loadCareer();

const F1_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];

function careerPts(pos) {
  if (pos < 0 || pos >= F1_POINTS.length) return 0;
  return F1_POINTS[pos];
}

function startCareerRace() {
  CAREER.active = true;
  if (weekend && weekend.tm != null) CAREER.team = weekend.tm;
  const teamSel = document.getElementById('stChamp');
  if (teamSel) CAREER.team = +teamSel.value || CAREER.team;
  const fmtSel = document.getElementById('champFormat');
  if (fmtSel) CAREER.format = fmtSel.value || 'race';
  if (!CAREER.format) CAREER.format = 'race';
  saveCareer();

  const ci = CAREER.round % C.length;
  weekend.ci = ci;
  weekend.tm = CAREER.team;
  weekend.laps = Math.max(8, Math.min(20, (C[ci][1] | 0) || 12));
  weekend.grid = null;
  AI_DIFF = Math.max(AI_DIFF, 1);

  const fmt = CAREER.format;
  let mode = 'race';
  let slot = 99; // race-only → start last
  if (fmt === 'full') {
    CAREER.phase = 'practice';
    mode = 'practice';
    slot = 9;
  } else if (fmt === 'quali_race') {
    CAREER.phase = 'quali';
    mode = 'quali';
    slot = 9;
  } else {
    CAREER.phase = 'race';
    mode = 'race';
    slot = 99; // just race → last on the grid
    weekend.grid = null;
  }
  saveCareer();
  ov.style.display = 'none';
  setup(ci, weekend.laps, CAREER.team, slot, mode === 'quali' ? 0 : 1, mode);
}

function finishCareerRace() {
  if (!CAREER.active || !R || !R.o) return;
  const fmt = CAREER.format || 'race';

  // Multi-session championship weekend: chain practice → quali → race
  if (R.mode === 'practice' && (fmt === 'full')) {
    CAREER.phase = 'quali';
    saveCareer();
    return; // sessionResults UI will offer continue; we auto-hook there
  }
  if (R.mode === 'quali' && (fmt === 'full' || fmt === 'quali_race')) {
    CAREER.phase = 'race';
    saveCareer();
    return;
  }

  // Race finished → score points and advance round
  if (R.mode !== 'race') return;
  const pos = R.o.findIndex(c => c.me);
  const pts = careerPts(pos);
  CAREER.points += pts;
  if (pos === 0) CAREER.wins++;
  if (pos >= 0 && pos < 3) CAREER.podiums++;
  CAREER.results.push({ ci: weekend.ci, pos, pts, format: fmt });
  CAREER.round = (CAREER.round + 1) % C.length;
  CAREER.phase = null;
  CAREER.active = false;
  saveCareer();
}

function careerSummaryHtml() {
  const next = C[CAREER.round % C.length];
  return `<div class="career-box">
    <h2>${tr('career') || 'Career'}</h2>
    <p class="m">${tr('signedInAs') || 'Signed in as'} <b>${PROFILE.name}</b> (${PROFILE.provider})</p>
    <p><b>${CAREER.points}</b> pts · ${CAREER.wins} wins · ${CAREER.podiums} podiums</p>
    <p class="m">${tr('nextRound') || 'Next'}: ${next ? next[0] : '—'}</p>
    <button class="go" id="careerGo">${tr('careerRace') || 'Career race'}</button>
    <button id="careerReset" type="button">${tr('careerReset') || 'Reset career'}</button>
  </div>`;
}

function promptLocalSignIn() {
  const name = (prompt(tr('enterName') || 'Driver name', PROFILE.name || 'Driver') || '').trim();
  if (!name) return;
  saveProfile({ ...PROFILE, name, provider: 'local', id: 'local-' + name.toLowerCase().replace(/\s+/g, '-') });
  if (typeof menu === 'function') menu();
}

function tryGoogleSignIn() {
  if (!GOOGLE_CLIENT_ID) {
    // Pure browser build: no OAuth client id yet – collect a display name and mark as Google-style local
    const name = (prompt(tr('enterName') || 'Name for your Google profile', (PROFILE && PROFILE.name) || '') || '').trim();
    if (!name) return;
    saveProfile({ ...PROFILE, name, provider: 'google', id: 'google-local-' + name.toLowerCase().replace(/\s+/g, '-'), customized: PROFILE.customized });
    if (typeof menu === 'function') menu();
    return;
  }
  // Load Google Identity Services and prompt
  if (!window.google || !google.accounts) {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.onload = () => tryGoogleSignIn();
    document.head.appendChild(s);
    return;
  }
  google.accounts.id.initialize({
    client_id: GOOGLE_CLIENT_ID,
    callback: (resp) => {
      try {
        const payload = JSON.parse(atob(resp.credential.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
        saveProfile({ ...PROFILE, name: payload.name || payload.email || 'Google driver', provider: 'google', id: payload.sub || 'google' });
        if (typeof menu === 'function') menu();
      } catch (e) {
        promptLocalSignIn();
      }
    }
  });
  google.accounts.id.prompt();
}


/* Theme: dark / light */
function loadTheme() {
  const saved = localStorage.getItem('pitwall-theme');
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}
function applyTheme(mode) {
  const m = mode === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', m);
  localStorage.setItem('pitwall-theme', m);
  THEME = m;
}
let THEME = loadTheme();
applyTheme(THEME);
function toggleTheme() {
  applyTheme(THEME === 'dark' ? 'light' : 'dark');
}
