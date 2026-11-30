/* Keyboard and touch input */
// ── Input ─────────────────────────────────────────────────────
const km = { ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' };

addEventListener('keydown', e => {
  Audio.resume();
  const k = km[e.key];
  if (k) { keys[k] = 1; e.preventDefault(); }
  else if (R) {
    if (R.tyreSel && (e.key === 'Enter' || e.key === ' ')) { tsGo(); e.preventDefault(); return; }
    if ((e.key === 'Escape' || e.key === 'Esc') && R.mode !== 'race' && R.go && !R.shown) {
      sessionResults(); e.preventDefault(); return;
    }
    if (e.key == 'c' || e.key == 'C') { DYNCAM = !DYNCAM; tlNote('Dynamic camera ' + (DYNCAM ? 'ON' : 'OFF') + '  (C)'); }
    if (e.key == 'p') R.pitReq = !R.pitReq;
    if (e.key == 'f' && R.me.drsAvail) R.me.drs = !R.me.drs;
    if ((e.key == 'l' || e.key == 'L') && R.me && R.mode !== 'race') {
      if (R.me.garage || (R.me.inPit && R.me.pitStopped)) keys.lapBoard = 1;
      else eng('Engineer: ' + (R.me.engTip || 'Box for a full debrief and lap list.'));
    }
    if (e.key == 'e') keys.ers = 1;
    if ('12345'.includes(e.key) && e.key) {
      const ty = +e.key - 1;
      if (R.tyreSel) { tsPick(ty); return; }
      R.me.nt = ty;
      // Before race start, also set the starting compound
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
