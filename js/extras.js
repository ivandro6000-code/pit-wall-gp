/* Ghost car, podium, finish replay, tyre squeal and crowd cheer */
const EX = { lap: [], ls: null, ghost: null, key: '', dirty: false, race: null, frames: [], last: 0, ac: null, squeal: null, cheer: null };

function exNoise(ac, freq, q) {
  const buf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource(), f = ac.createBiquadFilter(), vol = ac.createGain();
  src.buffer = buf; src.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; vol.gain.value = 0;
  src.connect(f); f.connect(vol); vol.connect(ac.destination); src.start();
  return vol;
}
addEventListener('pointerdown', exAudio); addEventListener('keydown', exAudio);
function exAudio() {
  if (EX.ac) { if (EX.ac.state === 'suspended') EX.ac.resume(); return; }
  try { EX.ac = new AudioContext(); EX.squeal = exNoise(EX.ac, 1700, 9); EX.cheer = exNoise(EX.ac, 800, .6); } catch (e) {}
}
function exLevel(vol, v) { if (vol) vol.gain.setTargetAtTime(v, EX.ac.currentTime, .12); }

function exTick() {
  const live = typeof R !== 'undefined' && R && R.go && !R.shown && R.me;
  if (!live) { exLevel(EX.squeal, 0); exLevel(EX.cheer, 0); return; }
  const m = R.me;
  if (EX.race !== R) {
    EX.race = R; EX.lap = []; EX.frames = []; EX.roll = []; EX.clips = []; EX.wait = null; EX.pos = 0; EX.out = new Set(); EX.cool = 0; EX.ls = m.ls; EX.dirty = true; EX.last = 0;
    EX.key = 'pitwall-ghost-' + R.ci + '-' + TRACK_LENGTH_FACTOR;
    try { EX.ghost = JSON.parse(localStorage.getItem(EX.key)); } catch (e) { EX.ghost = null; }
  }
  if (m.ls !== EX.ls) { // a lap just ended
    if (!EX.dirty && m.last > 0 && m.last === m.best && (!EX.ghost || m.last < EX.ghost.time)) {
      EX.ghost = { time: m.last, p: EX.lap };
      try { localStorage.setItem(EX.key, JSON.stringify(EX.ghost)); } catch (e) {}
    }
    EX.lap = []; EX.ls = m.ls; EX.dirty = false;
  }
  if (m.inPit) EX.dirty = true;
  if (R.t - EX.last >= .05 || R.t < EX.last) {
    EX.last = R.t;
    if (m.ls != null) EX.lap.push([+(R.t - m.ls).toFixed(2), Math.round(m.x), Math.round(m.y), +m.a.toFixed(2)]);
    if (R.mode === 'race' && R.o) exHighlight(m);
    const lead = R.o && R.o[0];
    if (R.mode === 'race' && lead && !(lead.fin && R.t > lead.fin + 1)) {
      EX.frames.push(R.o.filter(c => !c.hidden).map(c => [c.x, c.y, c.a, c.col, c.code]));
      if (EX.frames.length > 80) EX.frames.shift();
    }
  }
  const speed = Math.hypot(m.vx || 0, m.vy || 0);
  const slip = speed > 120 && !m.inPit ? Math.abs(m.vy * Math.cos(m.a) - m.vx * Math.sin(m.a)) / speed : 0;
  exLevel(EX.squeal, slip > .12 ? Math.min(.09, (slip - .12) * .5) : 0);
  let near = 1e9;
  for (const Z of CROWD) { const p = crowdPoints(Z)[7]; near = Math.min(near, Math.hypot(p[0] - m.x, p[1] - m.y)); }
  exLevel(EX.cheer, near < 350 ? .07 * (1 - near / 350) : 0);
}

function exHighlight(m) {
  EX.roll.push(R.o.filter(c => !c.hidden).map(c => [c.x, c.y, c.a, c.col, c.code]));
  if (EX.roll.length > 70) EX.roll.shift();
  const note = (title, focus, rank) => { if (R.t > EX.cool && (!EX.wait || rank > EX.wait.rank)) EX.wait = { title, focus, rank, at: R.t + 1.5 }; };
  const pos = R.o.indexOf(m) + 1;
  if (EX.pos && pos < EX.pos && R.t > 8 && !m.inPit && !R.o[pos] ?.pit) note('OVERTAKE FOR P' + pos, m.code, 2);
  EX.pos = pos;
  for (const c of R.o) if (c.dnf && !EX.out.has(c)) { EX.out.add(c); note('CRASH: ' + c.code, c.code, 3); }
  const hit = R.o.find(c => Math.abs(c.kl || 0) > 90);
  if (hit) note('CONTACT: ' + hit.code, hit.code, 1);
  if (EX.wait && R.t >= EX.wait.at) exKeep();
}
function exKeep() {
  if (!EX.wait) return;
  EX.clips.push({ ...EX.wait, frames: EX.roll.slice() }); EX.wait = null; EX.cool = R.t + 5;
  if (EX.clips.length > 4) EX.clips.splice(EX.clips.indexOf(EX.clips.reduce((a, b) => b.rank < a.rank ? b : a)), 1);
}

const exCrowd = drawCrowd;
drawCrowd = function (w, h, z) {
  exCrowd(w, h, z);
  if (typeof R === 'undefined' || !R || EX.race !== R || !EX.ghost || !R.go || R.me.ls == null) return;
  const t = R.t - R.me.ls, q = EX.ghost.p, i = q.findIndex(s => s[0] >= t);
  if (i < 0) return;
  const b = q[i], a = q[i - 1] || b, k = b[0] > a[0] ? (t - a[0]) / (b[0] - a[0]) : 0;
  const x = a[1] + (b[1] - a[1]) * k, y = a[2] + (b[2] - a[2]) * k, hd = a[3] + Math.atan2(Math.sin(b[3] - a[3]), Math.cos(b[3] - a[3])) * k;
  g.save(); g.translate(x, y); g.rotate(hd);
  g.globalAlpha = .18; g.fillStyle = '#000'; g.fillRect(-CAR_LEN / 2 + 3, -CAR_WID / 2 + 4, CAR_LEN, CAR_WID);
  g.globalAlpha = .5; g.shadowColor = '#7fe7ff'; g.shadowBlur = 12; exCar(g, '#7fe7ff');
  g.restore();
  g.save(); g.fillStyle = '#7fe7ff'; g.font = 'bold 10px system-ui'; g.textAlign = 'center'; g.fillText('BEST ' + EX.ghost.time.toFixed(2), x, y - 16); g.restore();
};
const exDraw = draw;
draw = function (...args) { exShove(); exDraw(...args); exTick(); };
let exT = 0;
function exShove() { // a rival that was hit keeps moving for a moment
  if (typeof R === 'undefined' || !R || !R.cars) return;
  const dt = Math.min(.05, Math.max(0, R.t - exT)); exT = R.t;
  for (const c of R.cars) {
    if (c.me || c.dnf || !(c.kd || c.kl)) continue;
    c.D += c.kd * dt; c.off = Math.max(-W / 2 - 14, Math.min(W / 2 + 14, c.off + c.kl * dt));
    const fade = Math.exp(-4 * dt); c.kd *= fade; c.kl *= fade;
    if (Math.abs(c.kd) + Math.abs(c.kl) < 4) c.kd = c.kl = 0;
  }
}

const exResults = results;
results = function (...args) {
  exResults(...args);
  if (R.mode !== 'race') return;
  const top = R.o.slice(0, 3).filter(c => !c.dnf);
  if (!top.length) return;
  const gap = top[1] && top[0].fin && top[1].fin ? Math.abs(top[1].fin + (top[1].pen || 0) - top[0].fin - (top[0].pen || 0)) : 9;
  const step = i => top[i] ? `<div style="width:30%;text-align:center"><b>${top[i].code}</b><div style="height:${[90, 66, 48][i]}px;background:${top[i].col};border-radius:6px 6px 0 0;font:900 28px system-ui;color:#fff;text-shadow:0 1px 3px #000">${i + 1}</div></div>` : '';
  const confetti = Array.from({ length: 45 }, (_, i) => `<i style="position:absolute;top:-10px;left:${i * 2.2}%;width:6px;height:10px;background:${['#e10600', '#ffd166', '#00a3e0', '#fff'][i % 4]};animation:exfall ${2 + i % 5 * .4}s linear ${i % 9 * .2}s infinite"></i>`).join('');
  cd.insertAdjacentHTML('afterbegin', `<style>@keyframes exfall{to{transform:translateY(220px) rotate(540deg)}}</style>
    <div style="position:relative;overflow:hidden;padding-top:8px"><img src="logo.svg" alt="" style="display:block;width:180px;margin:0 auto 8px">
    <div style="display:flex;justify-content:center;align-items:flex-end;gap:6px">${step(1)}${step(0)}${step(2)}</div>${confetti}</div>
    <p class="m" style="text-align:center">${gap < .3 ? '📸 Photo finish! ' + gap.toFixed(3) + ' s' : 'Race highlights'} · tap the video for full screen</p>
    <canvas id="exReplay" width="480" height="240" style="width:100%;border-radius:8px;background:#35532f"></canvas>`);
  exKeep();
  exPlay(document.getElementById('exReplay'), [...EX.clips, { title: 'THE FINISH', frames: EX.frames.slice() }], X[0], Y[0]);
};
function exPlay(cv, frames, fx, fy) {
  if (!cv || !frames.length) return;
  const c = cv.getContext('2d'), start = performance.now();
  (function step(now) {
    if (!cv.isConnected) return;
    const f = frames[Math.floor(Math.max(0, now - start) / 150) % frames.length]; // slow motion
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 480, 240);
    c.setTransform(.6, 0, 0, .6, 240 - fx * .6, 120 - fy * .6);
    c.lineJoin = 'round'; c.strokeStyle = '#4a4a52'; c.lineWidth = W; c.stroke(tp);
    c.fillStyle = '#fff'; c.beginPath(); c.arc(fx, fy, 9, 0, 6.2832); c.fill();
    for (const [x, y, a, col, code] of f) {
      c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.fillRect(-CAR_LEN / 2, -CAR_WID / 2, CAR_LEN, CAR_WID); c.restore();
      c.fillStyle = '#fff'; c.font = '18px system-ui'; c.fillText(code, x + 14, y - 12);
    }
    requestAnimationFrame(step);
  })(start);
}
