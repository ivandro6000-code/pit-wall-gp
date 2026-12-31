/* Recovery: marshals run to a retired car and a crane lifts it away */
const exRetire = retireCar;
retireCar = function (c, kind) {
  if (!c || c.dnf || c.fin) return;
  exRetire(c, kind);
  c.towT = 999; c.outAt = R.t; // leave time for the marshals and crane to arrive
};
const exBox = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
const exDisc = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); };
// a top-down F1 car, nose towards +x
function exCar(c, col) {
  const l = CAR_LEN, w = CAR_WID;
  for (const x of [-.36, .24]) for (const y of [-.5, .26]) { exBox(c, l * x, w * y, l * .18, w * .24, '#111'); exBox(c, l * x + l * .04, w * y + w * .08, l * .1, w * .07, '#444'); }
  exBox(c, -l * .5, -w * .34, l * .09, w * .68, '#222'); exBox(c, l * .42, -w * .46, l * .08, w * .92, col);
  c.fillStyle = col; c.beginPath();
  c.moveTo(-l * .44, -w * .14); c.lineTo(-l * .18, -w * .3); c.lineTo(l * .08, -w * .27); c.lineTo(l * .18, -w * .1); c.lineTo(l * .46, -w * .05);
  c.lineTo(l * .46, w * .05); c.lineTo(l * .18, w * .1); c.lineTo(l * .08, w * .27); c.lineTo(-l * .18, w * .3); c.lineTo(-l * .44, w * .14); c.fill();
  exBox(c, -l * .42, -w * .03, l * .3, w * .06, '#ffffff55'); exBox(c, -l * .08, -w * .13, l * .22, w * .26, '#15151e'); exDisc(c, 0, 0, w * .09, '#fff');
}
function exMarshal(c, x, y, a, step) {
  c.save(); c.translate(x, y); c.rotate(a);
  exDisc(c, 3, 4, 7, '#0004'); exBox(c, step, -6, 6, 4, '#222'); exBox(c, -step, 2, 6, 4, '#222');
  exBox(c, -4, -8, 8, 16, '#ff6a00'); exBox(c, -1, -8, 2, 16, '#f4f4f4'); exBox(c, 1, -10, 9, 3, '#ff6a00'); exBox(c, 1, 7, 9, 3, '#ff6a00');
  exDisc(c, 0, 0, 4.5, '#fff'); c.restore();
}
// a free spot beside the barrier, away from grandstands, fans, shops and the paddock
function craneSpot(i, s) {
  const taken = [];
  for (const Z of CROWD) taken.push(...crowdPoints(Z));
  for (const o of [...SHOPS, ...PADDOCK, ...LANDMARKS]) if (o.x != null) taken.push([o.x, o.y]);
  let best = null, score = -1;
  for (const side of [s, -s]) for (const shift of [0, 8, -8, 16, -16, 26, -26]) for (const extra of [30, 60]) {
    const j = (i + shift + N) % N, o = (W / 2 + WALL_OUT + extra) * side, x = X[j] - ty[j] * o, y = Y[j] + tx[j] * o;
    let gap = 1e9;
    for (const p of taken) gap = Math.min(gap, Math.hypot(p[0] - x, p[1] - y));
    if (gap > 90) return [x, y];
    if (gap > score) { score = gap; best = [x, y]; }
  }
  return best;
}
function drawRescue() {
  if (!R || !R.o || !N) return;
  const ease = (t, a, b) => { const v = Math.min(1, Math.max(0, (t - a) / (b - a))); return v * v * (3 - 2 * v); };
  for (const c of R.o) {
    if (!c.dnf || c.outAt == null) continue;
    const t = R.t - c.outAt;
    if (t >= 7) c.hidden = true; // from here the car hangs on the crane
    if (t > 17) continue;
    if (c.wreck == null) {
      let i = 0, best = 1e18;
      for (let j = 0; j < N; j += 2) { const d = (X[j] - c.x) ** 2 + (Y[j] - c.y) ** 2; if (d < best) { best = d; i = j; } }
      c.wreck = i;
    }
    if (t < 7) c.rest = [c.x, c.y, c.a];
    const i = c.wreck, [x, y, a] = c.rest, s = (x - X[i]) * -ty[i] + (y - Y[i]) * tx[i] >= 0 ? 1 : -1;
    const [bx, by] = c.park || (c.park = craneSpot(i, s));
    const away = 150 * (1 - ease(t, .5, 4.5)) + 200 * ease(t, 12, 17);
    const kx = bx - tx[i] * away, ky = by - ty[i] * away, lift = ease(t, 7, 9), swing = ease(t, 9, 11.5);
    // where the hanging car is: from where it stopped, over the barrier, onto the truck bed
    const hx = x + (kx - x) * swing, hy = y + (ky - y) * swing;
    const reach = ease(t, 4.5, 6.5), ex = kx + (hx - kx) * reach, ey = ky + (hy - ky) * reach;
    g.save(); g.translate(kx, ky); g.rotate(Math.atan2(ty[i], tx[i])); g.scale(.55, .55);
    exBox(g, -52, -20, 118, 50, '#0004');
    for (const wx of [-42, -20, 30]) { exBox(g, wx, -27, 16, 8, '#111'); exBox(g, wx, 19, 16, 8, '#111'); }
    if (away < 2) for (const wx of [-50, 42]) for (const wy of [-36, 26]) { exBox(g, wx + 2, Math.min(wy, -22) < wy ? 18 : wy, 4, 18, '#666'); exBox(g, wx - 3, wy, 14, 10, '#888'); }
    exBox(g, -55, -22, 82, 44, '#d99e00'); exBox(g, -51, -18, 74, 36, '#565a62');
    exBox(g, 28, -21, 30, 42, '#f2b705'); exBox(g, 46, -18, 9, 36, '#8fd0ff'); exBox(g, 32, -18, 10, 5, '#8fd0ff'); exBox(g, 32, 13, 10, 5, '#8fd0ff');
    exDisc(g, 36, 0, 5, Math.floor(R.t * 6) % 2 ? '#ff8000' : '#fff3b0');
    g.restore();
    if (t >= 7) {
      g.save(); g.translate(hx + 30 * lift * (1 - ease(t, 11.5, 12)), hy + 36 * lift * (1 - ease(t, 11.5, 12))); g.rotate(a);
      g.globalAlpha = .35; exBox(g, -CAR_LEN / 2, -CAR_WID / 2, CAR_LEN, CAR_WID, '#000'); g.restore();
      const size = 1 + .35 * lift * (1 - ease(t, 11.5, 12));
      g.save(); g.translate(hx, hy); g.rotate(a + Math.sin(t * 3) * .12 * lift * (1 - ease(t, 11.5, 12))); g.scale(size, size); exCar(g, c.col); g.restore();
    }
    // boom, cable, hook and straps
    if (reach > 0 && t < 12) {
      g.lineCap = 'round';
      for (const [w, f] of [[7, '#8a6500'], [4, '#ffc61a']]) { g.lineWidth = w; g.strokeStyle = f; g.beginPath(); g.moveTo(kx, ky); g.lineTo(ex, ey); g.stroke(); }
      exDisc(g, kx, ky, 7, '#333'); exDisc(g, ex, ey, 5, '#222');
      if (t > 6.3) { g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); for (const d of [-.3, .3]) { g.moveTo(ex, ey); g.lineTo(hx + Math.cos(a) * CAR_LEN * d, hy + Math.sin(a) * CAR_LEN * d); } g.stroke(); }
    }
    const run = ease(t, .5, 3.5) * (1 - ease(t, 9, 12));
    for (let k = 0; k < 3; k++) {
      const gx = x + Math.cos(a + k * 2.1 + .8) * CAR_LEN * .62, gy = y + Math.sin(a + k * 2.1 + .8) * CAR_LEN * .62;
      const sx = bx + (k - 1) * 22, sy = by, moving = run > 0 && run < 1;
      exMarshal(g, sx + (gx - sx) * run, sy + (gy - sy) * run, moving ? Math.atan2(gy - sy, gx - sx) : Math.atan2(y - gy, x - gx), moving ? Math.sin(R.t * 12 + k * 2) * 5 : 0);
    }
  }
}
const exMarshals = drawMarshals;
drawMarshals = function (w, h, z) { exMarshals(w, h, z); drawRescue(); };

/* Broadcast-style finish replay: smooth motion, following camera, detailed cars */
exPlay = function (cv, clips, fx, fy) {
  clips = clips.filter(q => q.frames.length > 1);
  if (!cv || !clips.length) return;
  cv.onclick = () => document.fullscreenElement ? document.exitFullscreen() : cv.requestFullscreen?.();
  let idx = 0, frames = clips[0].frames, begun = performance.now();
  cv.width = 1920; cv.height = 1080; cv.style.objectFit = 'contain'; cv.style.background = '#46603a';
  const c = cv.getContext('2d');
  let cam = null;
  const line = (w, f, dash) => { c.lineWidth = w; c.strokeStyle = f; c.setLineDash(dash || []); c.stroke(tp); };
  (function step(now) {
    if (!cv.isConnected) return;
    if ((now - begun) / 150 >= frames.length - 1) { idx = (idx + 1) % clips.length; frames = clips[idx].frames; begun = now; cam = null; }
    const at_ = Math.min(Math.max(0, now - begun) / 150, frames.length - 1.001), n = Math.floor(at_), k = at_ - n;
    const cars = frames[n].map(p => {
      const q = frames[n + 1].find(v => v[4] === p[4]) || p, da = Math.atan2(Math.sin(q[2] - p[2]), Math.cos(q[2] - p[2]));
      return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + da * k, p[3], p[4]];
    });
    const near = cars.reduce((b, v) => Math.hypot(v[0] - fx, v[1] - fy) < Math.hypot(b[0] - fx, b[1] - fy) ? v : b);
    const star = cars.find(v => v[4] === clips[idx].focus);
    const tgt = star || Math.hypot(near[0] - fx, near[1] - fy) > 350 ? [(star || near)[0], (star || near)[1]] : [(near[0] + fx) / 2, (near[1] + fy) / 2];
    cam = cam && k < 1 && at_ > .3 ? [cam[0] + (tgt[0] - cam[0]) * .06, cam[1] + (tgt[1] - cam[1]) * .06] : tgt;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 1920, 1080);
    const zm = 3.4 + .7 * Math.sin(Math.PI * at_ / frames.length);
    c.setTransform(zm, 0, 0, zm, 960 - cam[0] * zm, 540 - cam[1] * zm);
    // grass tufts fixed to the ground, so the camera movement reads clearly
    for (let a = Math.floor((cam[0] - 320) / 40); a < (cam[0] + 320) / 40; a++)
      for (let b = Math.floor((cam[1] - 200) / 40); b < (cam[1] + 200) / 40; b++) {
        const h = Math.abs(Math.imul(a, 73856093) ^ Math.imul(b, 19349663));
        exDisc(c, a * 40 + h % 37, b * 40 + (h >> 7) % 37, 3 + h % 9, h % 3 ? '#00000018' : '#ffffff10');
      }
    c.lineJoin = 'round';
    line(W + 90, '#8f8a7c'); c.lineWidth = W + 24; c.strokeStyle = '#f2f2f2'; c.stroke(kerbPath()); c.strokeStyle = '#d52b1e'; c.setLineDash([26, 26]); c.stroke(kerbPath()); c.setLineDash([]); line(W + 6, '#f2f2f2'); line(W - 4, '#45464c'); line(W * .45, '#00000018');
    const i0 = 0, ang = Math.atan2(ty[i0], tx[i0]);
    c.save(); c.translate(fx, fy); c.rotate(ang);
    for (let j = 0; j < 14; j++) for (let m = 0; m < 2; m++) exBox(c, -10 + m * 10, -W / 2 + j * W / 14, 10, W / 14, (j + m) % 2 ? '#111' : '#fff');
    c.restore();
    for (const T of TREES) if (Math.abs(T.x - cam[0]) < 320 && Math.abs(T.y - cam[1]) < 200) { const r = T.r || 14; exDisc(c, T.x + 6, T.y + 8, r, '#0004'); exDisc(c, T.x, T.y, r, '#2c5a31'); exDisc(c, T.x - r * .25, T.y - r * .25, r * .6, '#3f7a42'); }
    let pace = 0;
    for (const [x, y, a, col, code] of cars) { // rubber and smoke where a car is sliding
      let prev = null, old = null;
      for (let j = Math.max(0, n - 14); j <= n; j++) {
        const s = frames[j].find(v => v[4] === code); if (!s) continue;
        if (prev) {
          const dx = s[0] - prev[0], dy = s[1] - prev[1], d = Math.hypot(dx, dy), slide = d > 2 && Math.abs(Math.atan2(Math.sin(s[2] - Math.atan2(dy, dx)), Math.cos(s[2] - Math.atan2(dy, dx)))) > .12;
          if (slide) for (const side of [-3.5, 3.5]) { c.strokeStyle = '#0007'; c.lineWidth = 2; c.beginPath(); c.moveTo(prev[0] - Math.sin(prev[2]) * side, prev[1] + Math.cos(prev[2]) * side); c.lineTo(s[0] - Math.sin(s[2]) * side, s[1] + Math.cos(s[2]) * side); c.stroke(); }
          if (slide && j > n - 6) exDisc(c, s[0], s[1], 4 + (n - j) * 2, 'rgba(220,220,220,' + (.3 - (n - j) * .045) + ')');
        }
        old = prev; prev = s;
      }
      if (old && code === (clips[idx].focus || near[4])) pace = Math.hypot(prev[0] - old[0], prev[1] - old[1]) / .05 * SPEED_KMH_PER_UNIT;
    }
    for (const [x, y, a, col, code] of cars) {
      c.save(); c.translate(x + 5, y + 7); c.rotate(a); exBox(c, -CAR_LEN / 2, -CAR_WID * .4, CAR_LEN, CAR_WID * .8, '#0005'); c.restore();
      c.save(); c.translate(x, y); c.rotate(a); exCar(c, col); c.restore();
      exBox(c, x + 12, y - 30, 40, 16, '#15151ecc'); c.fillStyle = '#fff'; c.font = 'bold 12px system-ui'; c.fillText(code, x + 18, y - 18);
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    const v = c.createRadialGradient(960, 540, 480, 960, 540, 1150); v.addColorStop(0, '#0000'); v.addColorStop(1, '#0008'); exBox(c, 0, 0, 1920, 1080, v); exBox(c, 0, 0, 1920, 70, '#000'); exBox(c, 0, 1010, 1920, 70, '#000');
    c.fillStyle = '#fff'; c.font = 'bold 34px system-ui'; c.fillText((clips[idx].focus || near[4]) + '   ' + Math.round(pace) + ' km/h', 48, 1058); c.setTransform(2, 0, 0, 2, 0, 0);
    exBox(c, 24, 22, 430, 42, '#15151edd'); exDisc(c, 46, 43, 8, Math.floor(now / 500) % 2 ? '#e10600' : '#600');
    c.fillStyle = '#fff'; c.font = 'bold 22px system-ui'; c.fillText('REPLAY  ' + clips[idx].title + '  ' + (idx + 1) + '/' + clips.length, 64, 51);
    requestAnimationFrame(step);
  })(begun);
};
