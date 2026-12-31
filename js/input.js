/* Keyboard and touch input */
// ── Input ─────────────────────────────────────────────────────
// Remappable primary actions. Secondary keys (WASD / arrows) stay as defaults unless rebound.
const DEFAULT_CONTROLS = {
  up: 'ArrowUp',
  down: 'ArrowDown',
  left: 'ArrowLeft',
  right: 'ArrowRight',
  ers: 'e',
  pit: 'p',
  drs: 'f',
  camera: 'c'
};
const CONTROL_LABELS = {
  up: 'Throttle',
  down: 'Brake',
  left: 'Steer left',
  right: 'Steer right',
  ers: 'ERS',
  pit: 'Pit request',
  drs: 'DRS',
  camera: 'Dynamic camera'
};
function loadControlMap() {
  try {
    const raw = localStorage.getItem('pitwall-controls');
    if (!raw) return { ...DEFAULT_CONTROLS };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_CONTROLS, ...parsed };
  } catch (e) { return { ...DEFAULT_CONTROLS }; }
}
let CONTROL_MAP = loadControlMap();
function saveControlMap() {
  localStorage.setItem('pitwall-controls', JSON.stringify(CONTROL_MAP));
  rebuildKm();
}
function resetControlMap() {
  CONTROL_MAP = { ...DEFAULT_CONTROLS };
  saveControlMap();
}
function setControlBinding(action, key) {
  if (!DEFAULT_CONTROLS.hasOwnProperty(action) || !key) return false;
  // Clear this key from other actions
  for (const a of Object.keys(CONTROL_MAP)) {
    if (CONTROL_MAP[a] === key) CONTROL_MAP[a] = DEFAULT_CONTROLS[a];
  }
  CONTROL_MAP[action] = key;
  saveControlMap();
  return true;
}
let km = {};
function rebuildKm() {
  km = {
    // Always keep classic WASD as secondary unless they conflict with a custom bind role is OK
    w: 'up', s: 'down', a: 'left', d: 'right'
  };
  // Primary bindings from CONTROL_MAP
  for (const [action, key] of Object.entries(CONTROL_MAP)) {
    if (action === 'up' || action === 'down' || action === 'left' || action === 'right') {
      km[key] = action;
    }
  }
  // Legacy dual: if primary is arrow, also keep wasd already set
  if (CONTROL_MAP.up && CONTROL_MAP.up !== 'w') km[CONTROL_MAP.up] = 'up';
  if (CONTROL_MAP.down && CONTROL_MAP.down !== 's') km[CONTROL_MAP.down] = 'down';
  if (CONTROL_MAP.left && CONTROL_MAP.left !== 'a') km[CONTROL_MAP.left] = 'left';
  if (CONTROL_MAP.right && CONTROL_MAP.right !== 'd') km[CONTROL_MAP.right] = 'right';
}
rebuildKm();

function changeEngineMode(delta) {
  const next = Math.max(0, Math.min(ENGINE_MODE_NAMES.length - 1, ENGINE_MODE + delta));
  if (next === ENGINE_MODE) return;
  ENGINE_MODE = next;
  localStorage.setItem('pitwall-engine-mode', String(ENGINE_MODE));
  if (R && R.go && !R.shown) tlNote('Engine mode: ' + ENGINE_MODE_NAMES[ENGINE_MODE].toUpperCase() + ' (K/L)');
}

function shiftPlayerGear(delta) {
  if (!R || !R.me || TRANSMISSION_MODE !== 'manual') return;
  const gear = Math.max(1, Math.min(GEAR_COUNT, (R.me.gear || 1) + delta));
  if (gear === R.me.gear) return;
  R.me.gear = gear;
  if (R.go && !R.shown) tlNote('Gear ' + gear + ' · H up / J down');
}

addEventListener('keydown', e => {
  Audio.resume();
  // Leave typing and arrow keys to form fields (driver name, menus, sliders)
  if (e.target && e.target.matches && e.target.matches('input, select, textarea')) return;
  if (R && R.flyover && (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape')) {
    R.flyoverSkip = true; e.preventDefault(); return;
  }
  const k = km[e.key];
  if (k) { keys[k] = 1; e.preventDefault(); }
  else if (R) {
    if (R.tyreSel && (e.key === 'Enter' || e.key === ' ')) { tsGo(); e.preventDefault(); return; }
    if ((e.key === 'Escape' || e.key === 'Esc') && R.mode !== 'race' && R.go && !R.shown) {
      sessionResults(); e.preventDefault(); return;
    }
    const targetTag = e.target && e.target.tagName;
    const editingControl = targetTag === 'INPUT' || targetTag === 'SELECT' || targetTag === 'TEXTAREA';
    if (R.me && !R.shown && !e.repeat && !editingControl) {
      const key = e.key.toLowerCase();
      if (key === 'k') { changeEngineMode(-1); e.preventDefault(); }
      else if (key === 'l') { changeEngineMode(1); e.preventDefault(); }
      else if (key === 'h') { shiftPlayerGear(1); e.preventDefault(); }
      else if (key === 'j') { shiftPlayerGear(-1); e.preventDefault(); }
      else if (key === 'm') { setTransmissionMode(TRANSMISSION_MODE === 'manual' ? 'auto' : 'manual'); e.preventDefault(); }
    }
    const keyRaw = e.key;
    const keyLow = keyRaw.length === 1 ? keyRaw.toLowerCase() : keyRaw;
    if (keyRaw === CONTROL_MAP.camera || keyLow === CONTROL_MAP.camera) {
      DYNCAM = !DYNCAM; tlNote('Dynamic camera ' + (DYNCAM ? 'ON' : 'OFF') + '  (' + CONTROL_MAP.camera + ')');
    }
    if (keyRaw === CONTROL_MAP.pit || keyLow === CONTROL_MAP.pit) R.pitReq = !R.pitReq;
    if ((keyRaw === CONTROL_MAP.drs || keyLow === CONTROL_MAP.drs) && R.me.drsAvail) R.me.drs = !R.me.drs;
    if ((e.key == 'b' || e.key == 'B') && R.me && R.mode !== 'race') {
      if (R.me.garage || (R.me.inPit && R.me.pitStopped)) keys.lapBoard = 1;
      else eng(et('pre') + (R.me.engTip || et('boxDebrief')));
    }
    if (keyRaw === CONTROL_MAP.ers || keyLow === CONTROL_MAP.ers) keys.ers = 1;
    if ('12345'.includes(e.key) && e.key) {
      const ty = +e.key - 1;
      if (R.tyreSel) { tsPick(ty); return; }
      R.me.nt = ty;
      if (!R.go) {
        R.me.t = ty;
        R.me.w = 0;
      }
    }
  }
});
addEventListener('keyup', e => {
  const k = km[e.key];
  if (k) keys[k] = 0;
  const keyLowUp = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (e.key === CONTROL_MAP.ers || keyLowUp === CONTROL_MAP.ers) keys.ers = 0;
});

document.querySelectorAll('#tc button').forEach(b => {
  const k = b.dataset.k;
  b.onpointerdown = e => {
    e.preventDefault();
    Audio.resume();
    if (k === 'pit') { if (R) R.pitReq = !R.pitReq; }
    else if (k === 'drs') { if (R && R.me.drsAvail) R.me.drs = !R.me.drs; }
    else if (k === 'ers') { keys.ers = 1; }
    else keys[k] = 1;
  };
  b.onpointerup = b.onpointercancel = b.onpointerleave = () => {
    if (k === 'ers') keys.ers = 0;
    else if (k != 'pit' && k != 'drs') keys[k] = 0;
  };
});
