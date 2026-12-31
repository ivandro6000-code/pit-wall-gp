/* 2.1D: tall things lean away from the middle of the screen, so they shift as you drive */
function lean(x, y, h) { return [(x - R.cx) * h * .0011 - h * .12, (y - R.cy) * h * .0011 - h * .45]; }
const flatStatic = drawStatic;
drawStatic = function (S) { // grandstands: a darker base under a raised top tier
  const [dx, dy] = lean((S.x0 + S.x1) / 2, (S.y0 + S.y1) / 2, 22);
  g.save(); g.globalAlpha *= .45; flatStatic(S); g.restore();
  g.save(); g.translate(dx, dy); flatStatic(S); g.restore();
};

/* Surface detail: procedural noise (value + FBM), textured surfaces, car shadows */

// ── Procedural noise ─────────────────────────────────────────
// Hash / value noise / fractal Brownian motion for seamless tileable textures.
const Noise = (() => {
  // Integer hash → [0,1)
  const hash = (x, y) => {
    let n = (x * 374761393 + y * 668265263) | 0;
    n = (n ^ (n >>> 13)) * 1274126177;
    n = n ^ (n >>> 16);
    return (n >>> 0) / 4294967296;
  };
  // Smoothstep
  const fade = t => t * t * (3 - 2 * t);
  // Bilinear value noise, period p (tileable when coords mod p)
  const value = (x, y, p) => {
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const fx = fade(x - x0), fy = fade(y - y0);
    const x1 = x0 + 1, y1 = y0 + 1;
    // wrap for seamless tiles
    const a = hash(x0 % p, y0 % p);
    const b = hash(x1 % p, y0 % p);
    const c = hash(x0 % p, y1 % p);
    const d = hash(x1 % p, y1 % p);
    const u = a + (b - a) * fx;
    const v = c + (d - c) * fx;
    return u + (v - u) * fy;
  };
  // Fractal Brownian motion – multiple octaves
  const fbm = (x, y, p, octaves, lac, gain) => {
    let amp = 1, freq = 1, sum = 0, norm = 0;
    for (let i = 0; i < octaves; i++) {
      // scale period with frequency so tiling still holds at coarse levels
      const pp = Math.max(2, Math.round(p / freq));
      sum += value(x * freq, y * freq, pp) * amp;
      norm += amp;
      amp *= gain;
      freq *= lac;
    }
    return sum / norm;
  };
  // Ridged variant (good for cracks / aggregate)
  const ridged = (x, y, p, octaves) => {
    let amp = 1, freq = 1, sum = 0, norm = 0;
    for (let i = 0; i < octaves; i++) {
      const pp = Math.max(2, Math.round(p / freq));
      const n = 1 - Math.abs(value(x * freq, y * freq, pp) * 2 - 1);
      sum += n * n * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2;
    }
    return sum / norm;
  };
  return { hash, value, fbm, ridged };
})();

function makeTile(size, paint) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  paint(c.getContext('2d'), size); return c;
}
function speckle(x, s, n, r, dark, light) {
  for (let i = 0; i < n; i++) { x.fillStyle = Math.random() < .5 ? dark : light; x.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * r, 1 + Math.random() * r); }
}

// Paint seamless FBM noise into ImageData (alpha strength, optional colour bias)
function paintNoise(ctx, size, opts) {
  const {
    scale = 0.08, octaves = 4, lac = 2, gain = 0.5,
    dark = [0, 0, 0], light = [255, 255, 255], alpha = 40, ridged = false
  } = opts || {};
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const p = Math.max(8, Math.round(1 / scale)); // period in cell units for tiling
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = x * scale, ny = y * scale;
      let n = ridged
        ? Noise.ridged(nx, ny, p, octaves)
        : Noise.fbm(nx, ny, p, octaves, lac, gain);
      n = Math.max(0, Math.min(1, n));
      const i = (y * size + x) * 4;
      d[i]     = (dark[0] + (light[0] - dark[0]) * n) | 0;
      d[i + 1] = (dark[1] + (light[1] - dark[1]) * n) | 0;
      d[i + 2] = (dark[2] + (light[2] - dark[2]) * n) | 0;
      d[i + 3] = (alpha * (0.35 + 0.65 * n)) | 0;
    }
  }
  ctx.putImageData(img, 0, 0);
}

const GROUND = makeTile(256, (x, s) => {
  paintNoise(x, s, { scale: 0.04, octaves: 5, dark: [20, 40, 10], light: [180, 200, 90], alpha: 28 });
  paintNoise(x, s, { scale: 0.12, octaves: 3, dark: [0, 0, 0], light: [255, 255, 255], alpha: 14 });
});

// Asphalt: low-frequency undulation + high-frequency aggregate via ridged noise
const ASPHALT = makeTile(128, (x, s) => {
  // Base tonal variation (large patches of slightly lighter/darker tarmac)
  paintNoise(x, s, {
    scale: 0.045, octaves: 4, lac: 2.1, gain: 0.55,
    dark: [8, 8, 12], light: [55, 58, 65], alpha: 55
  });
  // Fine aggregate / stone chip grain
  paintNoise(x, s, {
    scale: 0.22, octaves: 3, lac: 2.3, gain: 0.5,
    dark: [0, 0, 0], light: [200, 205, 215], alpha: 32, ridged: true
  });
  // Sparse brighter chips
  for (let i = 0; i < 120; i++) {
    const px = Math.random() * s, py = Math.random() * s;
    const n = Noise.fbm(px * 0.15, py * 0.15, 32, 2, 2, 0.5);
    if (n < 0.55) continue;
    x.fillStyle = 'rgba(200,205,215,' + (0.08 + n * 0.12) + ')';
    x.beginPath(); x.arc(px, py, 0.5 + n * 1.2, 0, 6.2832); x.fill();
  }
  // Subtle directional wear bands (rubber)
  x.strokeStyle = 'rgba(0,0,0,0.10)'; x.lineWidth = 1.1;
  for (let i = 0; i < 6; i++) {
    const y = (i + 0.4) * s / 6 + (Noise.value(i * 3.1, 2.2, 16) - 0.5) * 5;
    x.beginPath(); x.moveTo(0, y);
    for (let t = 0; t <= s; t += 8) {
      x.lineTo(t, y + (Noise.value(t * 0.08, i, 32) - 0.5) * 2.5);
    }
    x.stroke();
  }
});

// Grass: noise-driven blade density and colour
const GRASS = makeTile(256, (x, s) => {
  paintNoise(x, s, {
    scale: 0.035, octaves: 4,
    dark: [15, 40, 12], light: [90, 140, 50], alpha: 35
  });
  x.lineWidth = 1.3;
  for (let i = 0; i < 2200; i++) {
    const px = Math.random() * s, py = Math.random() * s;
    const n = Noise.fbm(px * 0.06, py * 0.06, 24, 3, 2, 0.5);
    const cols = n > 0.55 ? '#9fca5a55' : n > 0.35 ? '#2f5a1c66' : '#17380f66';
    x.strokeStyle = cols;
    x.beginPath();
    x.moveTo(px, py);
    x.lineTo(px + 1 + n * 3, py - 3 - n * 5);
    x.stroke();
  }
});

const ROOF = makeTile(48, (x, s) => {
  for (let r = 0; r < s; r += 8) {
    x.fillStyle = '#00000038'; x.fillRect(0, r, s, 1.6);
    x.fillStyle = '#ffffff1c'; x.fillRect(0, r + 1.6, s, 1.2);
    for (let c = (r / 8) % 2 * 6; c < s; c += 12) {
      x.fillStyle = '#00000030'; x.fillRect(c, r, 1.4, 8);
    }
  }
});

const LEAVES = ['#2e4d27', '#3b5c2e', '#4a6a33', '#35552f'].map(col => makeTile(96, x => {
  const blob = (px, py, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(px, py, r, 0, 6.2832); x.fill(); };
  for (let i = 0; i < 70; i++) { const a = i * 2.4, d = Math.sqrt(i / 70) * 34; blob(48 + Math.cos(a) * d, 48 + Math.sin(a) * d, 11, col); }
  for (let i = 0; i < 260; i++) { const a = i * 2.4, d = Math.sqrt(i / 260) * 40, px = 48 + Math.cos(a) * d, py = 48 + Math.sin(a) * d;
    blob(px, py, 2 + Math.random() * 2, px + py < 90 ? '#d8f09a30' : px + py > 106 ? '#00000045' : (i % 2 ? '#ffffff14' : '#00000025')); }
}));
/* ── Lighting helpers (Canvas 2D approximations of PBR cues) ──
 * Roughness map  – procedural tile modulates specular strength on asphalt
 * Ambient occlusion – contact darkening along track edges / walls / under cars
 * HDRI sky       – procedural environment gradient driving ambient tint
 * Soft shadows   – multi-layer penumbra under cars and props
 */
const SUN_DX = 16, SUN_DY = 12; // consistent light direction (upper-left → lower-right)

// Roughness map: bright = smoother (stronger specular), dark = rougher
const ROUGHNESS = makeTile(128, (x, s) => {
  paintNoise(x, s, {
    scale: 0.07, octaves: 4, lac: 2.2, gain: 0.52,
    dark: [30, 30, 35], light: [220, 225, 235], alpha: 255
  });
  // Micro-roughness speckles
  paintNoise(x, s, {
    scale: 0.28, octaves: 2, dark: [0, 0, 0], light: [255, 255, 255], alpha: 50, ridged: true
  });
});
let roughnessFill = null, asphaltFill = null;

// HDRI-style environment: samples a procedural sky gradient for ambient colour
const HDRI = {
  // Returns [r,g,b] ambient tint and a strength 0..1 based on time / weather
  sample() {
    if (typeof IS_NIGHT !== 'undefined' && IS_NIGHT) {
      return { rgb: [40, 55, 95], strength: 0.22, sun: [180, 200, 255], sunStr: 0.08 };
    }
    const wet = (typeof R !== 'undefined' && R && R.wxIdx > 0) ? R.wxIdx : 0;
    if (wet >= 2) return { rgb: [70, 85, 100], strength: 0.14, sun: [200, 210, 220], sunStr: 0.04 };
    if (wet === 1) return { rgb: [120, 140, 155], strength: 0.12, sun: [230, 235, 240], sunStr: 0.06 };
    // Clear day – warm zenith, cooler horizon
    return { rgb: [255, 245, 230], strength: 0.10, sun: [255, 250, 235], sunStr: 0.11 };
  },
  // Screen-space sky wash (top of frame = zenith, bottom = horizon)
  drawSkyWash(ctx, w, h) {
    const env = this.sample();
    const grd = ctx.createLinearGradient(0, 0, 0, h);
    if (typeof IS_NIGHT !== 'undefined' && IS_NIGHT) {
      grd.addColorStop(0, 'rgba(20,30,70,0.28)');
      grd.addColorStop(0.45, 'rgba(15,20,40,0.12)');
      grd.addColorStop(1, 'rgba(5,8,15,0.20)');
    } else {
      const [r, g0, b] = env.rgb;
      grd.addColorStop(0, 'rgba(' + r + ',' + g0 + ',' + b + ',' + (0.06 + env.strength * 0.3) + ')');
      grd.addColorStop(0.4, 'rgba(' + r + ',' + g0 + ',' + b + ',0)');
      grd.addColorStop(1, 'rgba(30,40,60,0.05)');
    }
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);
  }
};

// Soft penumbra shadow under a car-sized ellipse at world position
function softShadow(x, y, a, len, wid, strength) {
  const s = strength == null ? 1 : strength;
  g.save();
  g.translate(x + SUN_DX * 0.45, y + SUN_DY * 0.45);
  g.rotate(a);
  // Outer soft penumbra → inner contact
  const layers = [
    [1.45, 0.05 * s],
    [1.22, 0.08 * s],
    [1.05, 0.12 * s],
    [0.88, 0.16 * s],
    [0.72, 0.20 * s]
  ];
  for (const [k, al] of layers) {
    g.fillStyle = 'rgba(0,0,0,' + al + ')';
    g.beginPath();
    g.ellipse(0, 0, len * 0.52 * k, wid * 0.55 * k, 0, 0, 6.2832);
    g.fill();
  }
  g.restore();
}

// Ambient occlusion along the track ribbon (edges darker than centre)
function drawTrackAO() {
  if (!R || !tp) return;
  g.save();
  g.lineJoin = 'round';
  g.setLineDash([]);
  // Outer contact AO against barriers / grass
  g.strokeStyle = 'rgba(0,0,0,0.14)';
  g.lineWidth = W + 10;
  g.stroke(tp);
  g.strokeStyle = 'rgba(0,0,0,0.10)';
  g.lineWidth = W + 4;
  g.stroke(tp);
  // Inner edge AO (kerb side)
  g.strokeStyle = 'rgba(0,0,0,0.08)';
  g.lineWidth = W * 0.92;
  g.stroke(tp);
  g.restore();
}

const flatScenery = drawScenery;
drawScenery = function (w, h, z) {
  if (R && tp) {
    g.save(); g.lineJoin = 'round'; g.setLineDash([]);
    asphaltFill = asphaltFill || g.createPattern(ASPHALT, 'repeat');
    roughnessFill = roughnessFill || g.createPattern(ROUGHNESS, 'repeat');
    // Base asphalt albedo
    g.strokeStyle = asphaltFill; g.lineWidth = W - 4; g.stroke(tp);
    // Ambient occlusion along edges
    drawTrackAO();
    // Rubbered centre
    g.strokeStyle = 'rgba(0,0,0,0.10)'; g.lineWidth = W * 0.42; g.stroke(tp);
    // Roughness-modulated specular: only where roughness map is brighter (smoother)
    if (!IS_NIGHT && (!R.wxIdx || R.wxIdx === 0)) {
      g.save();
      g.globalAlpha = 0.07;
      g.strokeStyle = roughnessFill;
      g.lineWidth = W * 0.55;
      g.stroke(tp);
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = 0.05;
      g.strokeStyle = '#f0f4ff';
      g.lineWidth = W * 0.28;
      g.stroke(tp);
      g.restore();
    } else if (R.wxIdx > 0) {
      // Wet: lower roughness → stronger sheen
      g.save();
      g.globalAlpha = R.wxIdx === 2 ? 0.10 : 0.06;
      g.strokeStyle = '#a8c4e0';
      g.lineWidth = W * 0.4;
      g.stroke(tp);
      g.restore();
    }
    for (const [width, alpha] of [[W * .55, .06], [W * .28, .08], [W * .12, .06]]) {
      g.strokeStyle = 'rgba(0,0,0,' + alpha + ')'; g.lineWidth = width; g.stroke(tp);
    }
    g.restore();
  }
  flatScenery(w, h, z);
};
const flatPosts = drawMarshals;
drawMarshals = function (w, h, z) {
  flatPosts(w, h, z);
  if (!R || !R.o) return;
  for (const c of R.o) {
    if (c.hidden || Math.abs(c.x - R.cx) > w / z || Math.abs(c.y - R.cy) > h / z) continue;
    softShadow(c.x, c.y, c.a, CAR_LEN, CAR_WID, 1);
  }
};

/* Surfaces by setting */
const PAVING = makeTile(128, (x, s) => {
  paintNoise(x, s, { scale: 0.06, octaves: 3, dark: [30, 30, 35], light: [200, 200, 210], alpha: 22 });
  x.strokeStyle = '#00000024';
  for (let i = 0; i <= s; i += 32) { x.strokeRect(i, 0, .5, s); x.strokeRect(0, i, s, .5); }
});
const SAND = makeTile(160, (x, s) => {
  paintNoise(x, s, { scale: 0.05, octaves: 4, dark: [80, 55, 25], light: [240, 220, 160], alpha: 40 });
  x.strokeStyle = '#6b4a2028'; x.lineWidth = 3;
  for (let y = 10; y < s; y += 20) {
    x.beginPath();
    for (let i = 0; i <= s; i += 8)
      x.lineTo(i, y + (Noise.fbm(i * 0.04, y * 0.04, 20, 2, 2, 0.5) - 0.5) * 6);
    x.stroke();
  }
});
const MEADOW = makeTile(512, (x, s) => {
  paintNoise(x, s, { scale: 0.02, octaves: 5, dark: [20, 50, 15], light: [180, 190, 80], alpha: 30 });
  for (let i = 0; i < 70; i++) {
    x.fillStyle = i % 2 ? '#1c3a1024' : '#b9b05a1c';
    x.beginPath();
    x.ellipse(60 + Math.random() * (s - 120), 60 + Math.random() * (s - 120),
      12 + Math.random() * 45, 8 + Math.random() * 28, Math.random() * 3, 0, 6.2832);
    x.fill();
  }
});
const GRAVEL = makeTile(96, (x, s) => {
  paintNoise(x, s, { scale: 0.15, octaves: 3, dark: [60, 45, 25], light: [240, 220, 180], alpha: 90, ridged: true });
});

const fills = new Map();
const fillOf = tile => fills.get(tile) || fills.set(tile, g.createPattern(tile, 'repeat')).get(tile);

let side = null;
function buildSide() {
  side = { key: tp, items: [] };
  for (let i = 0; i < N; i += 4) {
    if (Math.min(i, N - i) < PN + 20) continue; // keep the pit straight clear
    const j = (i + 8) % N, turn = tx[i] * ty[j] - ty[i] * tx[j];
    const bend = Math.abs(turn) > .2, s = bend ? -Math.sign(turn) : (Math.floor(i / 60) % 2 ? 1 : -1);
    const at_ = o => [X[i] - ty[i] * o * s, Y[i] + tx[i] * o * s], a = Math.atan2(ty[i], tx[i]);
    const edge = wallLim(i, s) + 16;
    if (bend) {
      side.items.push({ kind: 'kerb', p: [X[i] + ty[i] * (W / 2 - 4) * s, Y[i] - tx[i] * (W / 2 - 4) * s], a });
      if (edge - W / 2 > 60 && !IS_STREET) side.items.push({ kind: 'gravel', p: at_(W / 2 + 40), a });
      side.items.push({ kind: 'tyres', p: at_(edge), a });
    } else if (i % 24 === 0) side.items.push({ kind: 'board', p: at_(edge), a, n: i / 24 | 0 });
    else if (i % 68 === 0) side.items.push({ kind: 'tower', p: at_(edge + 34), a });
  }
}
function drawSide(w, h, z) {
  if (!R || !tp) return;
  if (!side || side.key !== tp) buildSide();
  const box = (x, y, bw, bh, f) => { g.fillStyle = f; g.fillRect(x, y, bw, bh); };
  const disc = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); };
  for (const it of side.items) {
    const [x, y] = it.p;
    if (Math.abs(x - R.cx) > w / z / 2 + 100 || Math.abs(y - R.cy) > h / z / 2 + 100) continue;
    const [ux, uy] = lean(x, y, it.kind === 'tower' ? 60 : 20);
    g.save(); g.translate(x, y);
    if (it.kind === 'tower') { // camera mast with a long shadow
      g.strokeStyle = '#0004'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(46, 30); g.stroke(); box(38, 24, 18, 14, '#0004');
      g.strokeStyle = '#9aa0a8'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(ux, uy); g.stroke(); box(ux - 9, uy - 7, 18, 14, '#2b2e36'); disc(ux, uy, 3.5, '#9ed4ff');
    } else {
      g.rotate(it.a);
      if (it.kind === 'gravel') { g.fillStyle = fillOf(GRAVEL); g.beginPath(); g.ellipse(0, 0, 52, 24, 0, 0, 6.2832); g.fill(); }
      else if (it.kind === 'kerb') for (let k = -36; k < 40; k += 12) { box(k, -6, 3, 12, '#0005'); box(k + 3, -6, 2, 12, '#fff4'); }
      else if (it.kind === 'tyres') for (let k = -32; k <= 32; k += 16) { disc(k + 6, 7, 8, '#0004'); disc(k, 0, 8, '#15151a'); disc(k - 1, -3, 7, '#2a2b31'); disc(k - 1, -3, 3, k % 32 ? '#d52b1e' : '#e8e8e8'); }
      else { box(-38, 2, 80, 12, '#0004'); box(-40, -10, 80, 6, '#555a66'); box(-40, -18, 80, 12, ['#e10600', '#0b5fb0', '#15151e', '#f2b705'][it.n % 4]);
        g.fillStyle = '#fff'; g.font = 'bold 9px system-ui'; g.textAlign = 'center'; g.fillText(['PIT WALL', 'APEX FUEL', 'DRS AIR', 'GRIP CO'][it.n % 4], 0, -9); }
    }
    g.restore();
  }
}
const sideScenery = drawScenery;
drawScenery = function (w, h, z) { sideScenery(w, h, z); drawSide(w, h, z); };

// clouds: a soft white puff with its shadow on the ground, in passing groups
const PUFF = makeTile(256, x => { for (let i = 0; i < 26; i++) { const px = 60 + (i * 53) % 136, py = 80 + (i * 37) % 90, r = 30 + (i * 11) % 34, f = x.createRadialGradient(px, py, 0, px, py, r); f.addColorStop(0, 'rgba(255,255,255,.3)'); f.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = f; x.fillRect(px - r, py - r, r * 2, r * 2); } });
const SHADE = makeTile(256, x => { x.drawImage(PUFF, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#04101c'; x.fillRect(0, 0, 256, 256); });
let view = null;
const viewPosts = drawMarshals;
drawMarshals = function (w, h, z) { viewPosts(w, h, z); view = { m: g.getTransform(), w, h, z }; };
const clearSky = draw;
draw = function (...args) {
  view = null;
  clearSky(...args);
  if (!view || !R) return;
  const t = performance.now() / 1000, cell = 1600, reach = Math.hypot(view.w, view.h) / view.z / 2 + 900;
  const cover = Math.max(0, Math.min(1, .5 + Math.sin(t / 23) * 1.2)); // comes and goes
  if (!cover) return;
  g.save(); g.setTransform(view.m);
  const drift = t * 45;
  for (let a = Math.floor((R.cx - drift - reach) / cell); a * cell + drift < R.cx + reach; a++)
    for (let b = Math.floor((R.cy - reach) / cell); b * cell < R.cy + reach; b++) {
      const n = Math.abs(Math.imul(a, 73856093) ^ Math.imul(b, 19349663));
      if (n % 3) continue;
      const x = a * cell + drift + n % 500, y = b * cell + (n >> 8) % 500, size = 650 + n % 450;
      g.globalAlpha = .5 * cover; g.drawImage(SHADE, x + 110, y + 160, size, size * .75);
      g.globalAlpha = .42 * cover; g.drawImage(PUFF, x, y, size, size * .75);
    }
  g.restore();
};

// called right after the base ground colour, so roads and buildings are painted over it
function groundTexture(hx, hy) {
  const place = PLACES[WORLD_CI], x0 = R.cx - hx, y0 = R.cy - hy;
  const tile = place === 'desert' ? SAND : place === 'city' || WORLD_CI === 27 ? PAVING : GRASS;
  if (tile === GRASS) { g.fillStyle = 'rgba(0,0,0,.06)'; for (let x = Math.floor(x0 / 180) * 180; x < R.cx + hx; x += 180) g.fillRect(x, y0, 90, hy * 2); }
  g.fillStyle = fillOf(tile); g.fillRect(x0, y0, hx * 2, hy * 2);
}
// kerbs only through corners, with a little extra on entry and exit
let kerbs = null;
function kerbPath() {
  if (kerbs && kerbs.key === tp) return kerbs.path;
  const bent = i => { const a = (i - 4 + N) % N, b = (i + 4) % N; return Math.abs(tx[a] * ty[b] - ty[a] * tx[b]) > .14; };
  const use = new Array(N).fill(false);
  for (let i = 0; i < N; i++) if (bent(i)) for (let k = -5; k <= 7; k++) use[(i + k + N) % N] = true;
  const path = new Path2D();
  for (let i = 0; i < N; i++) if (use[i]) { const j = (i + 1) % N; if (!use[(i - 1 + N) % N]) path.moveTo(X[i], Y[i]); path.lineTo(X[j], Y[j]); }
  kerbs = { key: tp, path };
  return path;
}
