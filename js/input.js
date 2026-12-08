/* Keyboard and touch input */
// ── Input ─────────────────────────────────────────────────────
const km = { ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' };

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
  const k = km[e.key];
  if (k) { keys[k] = 1; e.preventDefault(); }
  else if (R) {
    if (R.tyreSel && (e.key === 'Enter' || e.key === ' ')) { tsGo(); e.preventEvent(); return; }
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
    if (e.key == 'c' || e.key == 'C') { DYNCAM = !DYNCAM; tlNote('Dynamic camera ' + (DYNCAM ? 'ON' : 'OFF') + '  (C)'); }
    if (e.key == 'p') R.pitReq = !R.pitReq;
    if (e.key == 'f' && R.me.drsAvail) R.me.drs = !R.me.drs;
    if ((e.key == 'b' || e.key == 'B') && R.me && R.mode !== 'race') {
      if (R.me.garage || (R.me.inPit && R.me.pitStopped)) keys.lapBoard = 1;
      else eng(et('pre') + (R.me.engTip || et('boxDebrief')));
    }
    if (e.key == 'e') keys.ers = 1;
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
  if (e.key == 'e') keys.ers = 0;
});

document.querySelectorAll('#tc button').forEach(b => {
  const k = b.dataset.k;
  b.onpointerdown = e => {
    e.preventDefault();
    Audio.resume();
    if (k == 'pit') { if (R) R.pitReq = !R.pitReq; }
    else if (k == 'drs') { if (R && R.me.drsAvail) R.me.drs = !R.me.drs; }
    else if (k == 'ers') { keys.ers = 1; }
    else keys[k] = 1;
  };
  b.onpointerup = b.onpointercancel = b.onpointerleave = () => {
    if (k == 'ers') keys.ers = 0;
    else if (k != 'pit' && k != 'drs') keys[k] = 0;
  };
});
