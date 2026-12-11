/* Intro: tap → red lights out → driver with goat shadow → track flyover → radio briefing → menu */
Object.assign(I18N.en, {
  introTap: 'Tap or press any key to start', introSkip: 'Skip intro',
  introGoat: 'Greatest of all time?', introRadio1: 'Radio check… loud and clear.',
  introRadio2: 'Welcome, champ.', introRadio3: 'You are the next one. Let’s go racing.'
});
const Intro = (() => {
  let el, c, x, ac, raf, done, onEnd, t0, phase;
  const beep = (f, d) => { if (!ac) return; const o = ac.createOscillator(), v = ac.createGain();
    o.frequency.value = f; o.type = 'square'; v.gain.setValueAtTime(.12, ac.currentTime);
    v.gain.exponentialRampToValueAtTime(.001, ac.currentTime + d); o.connect(v).connect(ac.destination); o.start(); o.stop(ac.currentTime + d); };
  const radio = () => { if (!ac) return; const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * .15, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * .08; n.buffer = b; n.connect(ac.destination); n.start(); };
  function finish() { if (done) return; done = 1; cancelAnimationFrame(raf); removeEventListener('keydown', key);
    el.classList.add('out'); document.body.classList.remove('intro-on'); setTimeout(() => el.remove(), 500); localStorage.setItem('pitwall-intro-seen', 1); onEnd(); }
  function key(e) { if (phase === 'tap') begin(); else if (e.key === 'Escape') finish(); }
  function begin() { phase = 'run'; t0 = performance.now(); try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
    el.querySelector('.intro-tap').remove(); frame(t0); }
  function lights(s, w, h) { const n = Math.min(5, Math.floor(s / .8) + 1), out = s > 4.6, r = Math.min(w / 16, 34);
    if (!lights.n) lights.n = 0; if (n > lights.n && !out) { lights.n = n; beep(440, .18); } if (out && !lights.o) { lights.o = 1; beep(880, .5); }
    for (let i = 0; i < 5; i++) { const cx = w / 2 + (i - 2) * r * 2.6, cy = h * .4;
      x.fillStyle = '#15161a'; x.fillRect(cx - r * 1.2, cy - r * 2.6, r * 2.4, r * 5.2);
      for (const dy of [-1.2, 1.2]) { x.beginPath(); x.arc(cx, cy + dy * r, r * .85, 0, 7);
        x.fillStyle = !out && i < n ? '#ff1e1e' : '#3a0c0c'; x.shadowColor = '#f00'; x.shadowBlur = !out && i < n ? 30 : 0; x.fill(); } }
    x.shadowBlur = 0; if (out) txt('LIGHTS OUT', w / 2, h * .72, 900, Math.min(w / 9, 72), '#fff', Math.min(1, (s - 4.6) * 3)); }
  function txt(s, X0, Y0, wt, sz, col, a = 1) { x.globalAlpha = a; x.fillStyle = col; x.font = `italic ${wt} ${sz}px system-ui,sans-serif`; x.textAlign = 'center'; x.fillText(s, X0, Y0); x.globalAlpha = 1; }
  function driver(s, w, h) { const k = Math.min(w, h * .9) / 420, fx = w / 2, fy = h + 50 * k, a = Math.min(1, s * 2);
    x.fillStyle = '#8a8d93'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#7b7e84'; x.fillRect(0, 0, w, h);
    x.globalAlpha = a; x.save(); x.translate(w * .5 + 120 * k, h * .86); x.fillStyle = '#000'; goat(k * 1.5); x.restore();
    x.save(); x.translate(fx, fy - Math.abs(Math.sin(s * 6)) * 6 * k); x.scale(k, k); x.lineWidth = 5; x.strokeStyle = '#111';
    const blob = (f, fn) => { x.fillStyle = f; x.beginPath(); fn(); x.fill(); x.stroke(); };
    blob('#f4f4f6', () => x.roundRect(-46, -160, 92, 110, 30));
    blob('#e10600', () => x.rect(-46, -120, 92, 16));
    blob('#f4f4f6', () => { x.roundRect(-150, -158, 108, 26, 13); x.roundRect(42, -158, 108, 26, 13); });
    blob('#2b2f3a', () => { x.arc(-158, -145, 15, 0, 7); x.moveTo(173, -145); x.arc(158, -145, 15, 0, 7); });
    blob('#f4f4f6', () => x.arc(0, -215, 58, 0, 7));
    blob('#e10600', () => x.rect(-56, -250, 112, 12));
    blob('#1b1d24', () => x.roundRect(-46, -232, 92, 30, 14));
    x.fillStyle = '#fff'; x.beginPath(); x.ellipse(-22, -220, 10, 5, 0, 0, 7); x.fill();
    x.restore(); x.globalAlpha = 1; const ts = Math.min(w / 7, 96); txt('PIT WALL', w / 2, h * .13, 900, ts, '#111', Math.min(1, s * 2)); txt('GP', w / 2, h * .13 + ts * .95, 900, ts, '#e10600', Math.min(1, s * 2)); txt(tr('introGoat'), w / 2, h * .96, 800, Math.min(w / 16, 34), '#111', Math.max(0, Math.min(1, s - .8))); }
  function goat(k) { x.scale(k, k); x.beginPath(); x.ellipse(0, -110, 85, 40, 0, 0, 7); x.fill();
    for (const lx of [-60, -35, 35, 60]) x.fillRect(lx, -80, 12, 80); x.beginPath(); x.ellipse(105, -165, 30, 20, -.5, 0, 7); x.fill();
    x.fillRect(80, -160, 25, 50); x.beginPath(); x.moveTo(95, -180); x.quadraticCurveTo(70, -250, 50, -215); x.lineTo(90, -175); x.fill();
    x.beginPath(); x.moveTo(125, -150); x.lineTo(118, -120); x.lineTo(132, -145); x.fill(); x.fillRect(-92, -125, 12, 20); }
  function flyover(s, w, h, main) { if (!X || !N) return; const p = Math.min(1, s / 6), i = Math.floor(p * N * .7) % N;
    const z = (Math.min(w, h) / 640) * (2.6 - 1.4 * Math.sin(Math.PI * p)), cx = X[i], cy = Y[i];
    if (main) { const G = g, R0 = R; R = { cx, cy, wxIdx: 0, cars: [] };
      try { G.setTransform(z * dpr, 0, 0, z * dpr, (w / 2 - cx * z) * dpr, (h / 2 - cy * z) * dpr);
        try { drawStadiumGround(w, h, z); } catch (e) {}
        G.lineJoin = 'round'; G.lineWidth = W + 40; G.strokeStyle = '#3c6e3a'; G.stroke(tp);
        G.lineWidth = W; G.strokeStyle = '#3a3d44'; G.stroke(tp);
        for (const f of [drawScenery, drawCrowd, drawStadiumTop]) try { f(w, h, z); } catch (e) {}
        for (let n = 0; n < 10; n++) { const q = Math.floor(i + 40 - n * 9 + N) % N, q2 = (q + 2) % N, off = (n % 2 ? 1 : -1) * W * .18;
          const ang = Math.atan2(Y[q2] - Y[q], X[q2] - X[q]), c = { x: X[q] - Math.sin(ang) * off, y: Y[q] + Math.cos(ang) * off, a: ang, team: n % TM.length, col: TM[n % TM.length][1], code: '', num: 0, dz: [0, 0, 0, 0] };
          try { car(c); } catch (e) {} } } finally { R = R0; } return; }
    x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(0, 0, w, h * .12); x.fillRect(0, h * .88, w, h * .12);
    txt('PIT WALL GP', w / 2, h * .1, 900, Math.min(w / 10, 64), '#fff', Math.min(1, s * 1.5)); }
  function briefing(s, w, h) { const lines = [tr('introRadio1'), tr('introRadio2'), tr('introRadio3')], sz = Math.min(w / 22, 26);
    x.fillStyle = 'rgba(10,12,20,.85)'; x.fillRect(w * .08, h * .3, w * .84, h * .4); x.fillStyle = '#ff1e1e'; x.fillRect(w * .08, h * .3, 6, h * .4);
    x.textAlign = 'left'; x.font = `700 ${sz * .8}px system-ui,sans-serif`; x.fillStyle = '#ffd400'; x.fillText('📻 Race engineer', w * .12, h * .36);
    x.font = `600 ${sz}px system-ui,sans-serif`; x.fillStyle = '#fff';
    lines.forEach((l, k) => { const st = k * 1.6; if (s < st) return; if (!briefing[k]) { briefing[k] = 1; radio(); }
      x.fillText(l.slice(0, Math.floor((s - st) * 30)), w * .12, h * .44 + k * sz * 1.7); }); }
  function frame(now) { raf = requestAnimationFrame(frame); const s = (now - t0) / 1000, w = innerWidth, h = innerHeight;
    c.width = w * dpr; c.height = h * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); const fly = s >= 8.6; el.style.background = fly ? 'transparent' : '#07080c';
    if (fly) { x.clearRect(0, 0, w, h); flyover(Math.min(6, s - 8.6), w, h, 1); } else { x.fillStyle = '#07080c'; x.fillRect(0, 0, w, h); }
    if (s < 5.6) lights(s, w, h); else if (s < 8.6) driver(s - 5.6, w, h); else if (s < 14.6) flyover(s - 8.6, w, h);
    else if (s < 21.5) { flyover(6, w, h); briefing(s - 14.6, w, h); } else finish(); }
  function play(cb) { onEnd = cb; document.body.classList.add('intro-on'); ov.style.display = 'none'; el = document.createElement('div'); el.id = 'intro';
    el.innerHTML = `<canvas></canvas><button class="intro-tap" type="button">${tr('introTap')}</button><button class="intro-skip" type="button">${tr('introSkip')}</button>`;
    document.body.appendChild(el); c = el.querySelector('canvas'); x = c.getContext('2d'); phase = 'tap';
    el.querySelector('.intro-tap').onclick = begin; el.querySelector('.intro-skip').onclick = finish; addEventListener('keydown', key); }
  return { play };
})();
