/* Global game state and variables */

// ── Global state ──────────────────────────────────────────────
let N, L, step, X, Y, tx, ty, V, VRAW, CAMLO, tp, pp, PPx, PPy, bb, R = null, cfg, keys = {};
// Settings: racing line mode – 'off' | 'corners' | 'full' (green/yellow/red speed advice)
let RACING_LINE_MODE = (() => {
  const v = localStorage.getItem('pitwall-racing-line');
  if (v === '1' || v === 'corners') return 'corners'; // migrate old checkbox
  if (v === 'full') return 'full';
  return 'off';
})();
let SHOW_RACING_LINE = RACING_LINE_MODE !== 'off';
let AUTO_THROTTLE = (() => {
  const saved = localStorage.getItem('pitwall-auto-throttle');
  return saved === null ? !matchMedia('(pointer: coarse)').matches : saved === 'true';
})();
const ENGINE_MODE_NAMES = ['Conservative', 'Normal', 'Push'];
const ENGINE_MODE_SHORT_NAMES = ['CONS', 'NORM', 'PUSH'];
const ENGINE_MODE_POWER = [0.9, 1, 1.1];
let ENGINE_MODE = (() => {
  const saved = localStorage.getItem('pitwall-engine-mode');
  const value = saved === null ? 1 : Number(saved);
  return Number.isInteger(value) && value >= 0 && value < ENGINE_MODE_NAMES.length ? value : 1;
})();
const GEAR_COUNT = 8;
const GEAR_UPSHIFT_SPEED_KMH = [80, 120, 160, 200, 240, 280, 320];
const MANUAL_GEAR_POWER = [1.22, 1.18, 1.14, 1.10, 1.07, 1.04, 1.02, 1];
const gearForSpeed = speed => {
  const speedKmh = Math.abs(speed) * SPEED_KMH_PER_UNIT;
  return GEAR_UPSHIFT_SPEED_KMH.reduce((gear, shiftSpeed) => gear + (speedKmh >= shiftSpeed ? 1 : 0), 1);
};
let TRANSMISSION_MODE = localStorage.getItem('pitwall-transmission-mode') === 'manual' ? 'manual' : 'auto';
function setTransmissionMode(mode, notify) {
  if ((mode !== 'auto' && mode !== 'manual') || mode === TRANSMISSION_MODE) return;
  TRANSMISSION_MODE = mode;
  localStorage.setItem('pitwall-transmission-mode', mode);
  if (R && R.me) R.me.gear = gearForSpeed(R.me.v || 0);
  const select = document.getElementById('transmissionMode');
  if (select) select.value = mode;
  if (notify !== false && R && R.go && !R.shown) {
    tlNote('Transmission: ' + (mode === 'manual' ? 'MANUAL · H up / J down' : 'AUTOMATIC') + ' (M)');
  }
}
const STEERING_SENSITIVITY_MIN = 10, STEERING_SENSITIVITY_MAX = 300;
let STEERING_SENSITIVITY = (() => {
  const saved = localStorage.getItem('pitwall-steering-sensitivity');
  if (saved === null) return 100;
  const value = Number(saved);
  return Number.isFinite(value)
    ? Math.max(STEERING_SENSITIVITY_MIN, Math.min(STEERING_SENSITIVITY_MAX, value))
    : 100;
})();
const steeringSensitivityMultiplier = () => Math.pow(STEERING_SENSITIVITY / 100, 2);
// Weekend: practice → quali → race (grid from quali if available)
const weekend = { ci: 0, tm: 0, laps: 5, grid: null, qualiBest: null };
let DRS_ZONES = [];
let PIT_BOX_IDX = 0;
let WALL_SEGMENTS = [];
let TYRE_FX = [], TYRE_SHAKE = 0, TYRE_FX_T = 0; // tyre-impact particles, camera shake
let RAIN_DROPS = [], SPRAY = []; // screen-space rain + car spray in wet conditions
let DEBRIS = []; // bodywork / carbon / rubber left after offs – can trigger SC
let GRID_SLOTS = []; // race start grid boxes {D, off, pos, code, col, me}
function spawnDebris(x, y, a, amount, speed, forceOnTrack) {
  const n = Math.max(1, Math.min(14, amount | 0));
  for (let k = 0; k < n; k++) {
    const ang = a + (Math.random() - 0.5) * 2.8;
    const sp = (speed || 40) * (0.3 + Math.random() * 0.9);
    const kind = Math.random(); // carbon / bodywork / rubber
    const cols = kind < 0.45 ? ['#1a1a1e', '#2a2a32', '#111']
              : kind < 0.8 ? ['#c0c4cc', '#8a9098', '#e8eaee']
              : ['#1c1c1c', '#2e2e2e', '#0d0d0d'];
    DEBRIS.push({
      x: x + (Math.random() - 0.5) * 18,
      y: y + (Math.random() - 0.5) * 18,
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp,
      a: Math.random() * 6.28,
      av: (Math.random() - 0.5) * 8,
      r: 2.5 + Math.random() * (kind < 0.45 ? 5 : 4),
      w: 3 + Math.random() * 7,
      h: 1.5 + Math.random() * 3.5,
      col: cols[Math.random() * cols.length | 0],
      life: 28 + Math.random() * 45,
      onTrack: !!forceOnTrack || Math.random() < 0.4,
      settled: false
    });
  }
  if (DEBRIS.length > 90) DEBRIS.splice(0, DEBRIS.length - 90);
}
function tyreImpact(x, y, nx, ny, vo) {
  const n = Math.min(40, 8 + vo * .15);
  for (let k = 0; k < n; k++) {
    const sp = 40 + Math.random() * vo * 1.2, a = Math.atan2(-ny, -nx) + (Math.random() - .5) * 2.4, dust = k % 3 === 0;
    TYRE_FX.push({ x: x + nx * 6, y: y + ny * 6, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: 1, d: dust ? 1.4 : .9,
      r: dust ? 6 + Math.random() * 8 : 1.5 + Math.random() * 2.5, dust });
  }
  TYRE_FX.push({ ring: 1, x: x + nx * 8, y: y + ny * 8, l: 1, d: .45, r: 6 });
  for (const t of TYRE_PTS) if (Math.hypot(t[0] - x, t[1] - y) < 45) t[3] = 1;   // knock nearby tyres
  TYRE_SHAKE = Math.max(TYRE_SHAKE, Math.min(14, vo * .06));
}
let TYRE_S = new Int8Array(0), TYRE_PTS = []; // tyre barrier side per sample + drawn stacks
// Barrier layout – one set of numbers shared by drawing, tyre stacks and collision.
// All distances are measured outwards from the track EDGE (W/2).
// Car scale is reduced relative to the track ribbon so the track reads wider in-game.
const UM = 7.6;                      // units per metre
const CAR_SCALE = 0.64;   // was 0.8 → cars 20% smaller
const CAR_LEN = 5.5 * UM * CAR_SCALE, CAR_WID = 2.0 * UM * CAR_SCALE;
const CAR_HW = CAR_WID / 2, TYRE_R = 5.2;   // car half-width, tyre stack radius
// Steering geometry (bicycle model): the front wheels turn, the car yaws at v / wheelbase * tan(steer),
// so it does NOT spin on the spot – no forward speed, no rotation. WB_EFF is a little shorter than the real
// 3.5 m wheelbase because the circuits' corner radii are tighter than real ones at this scale.
const WB_EFF = 2.1 * UM * CAR_SCALE;
// Steering lock in radians. Tune these values to change how much the car turns:
// low-speed lock is used near a stop; high-speed lock is the limit as speed rises.
// The lock falls strictly with speed (large at low speed, small at high speed). The falloff is steep enough
// that the requested yaw stays near the grip limit (yawMax) at race pace, so the lock actually matters.
const STEER_LOCK_LOW_SPEED = 0.975;
const STEER_LOCK_HIGH_SPEED = 0.01;
const STEER_SPEED_SCALE = 50;
const STEER_SPEED_POWER = 1.5;
const steerLock = v => (STEER_LOCK_HIGH_SPEED +
  (STEER_LOCK_LOW_SPEED - STEER_LOCK_HIGH_SPEED) / (1 + Math.pow(Math.abs(v) / STEER_SPEED_SCALE, STEER_SPEED_POWER)));
// Real-F1 steering: mechanical lock ≈ 20° road-wheel angle (tight hairpins), grip-limited angle computed in
// player.js. STEER_OVERLOCK > 1 lets the driver ask for slightly more than the tyres can give (→ understeer).
const STEER_LOCK_MAX = 0.35;
const STEER_OVERLOCK = 1.05;
const LOW_SPEED_STEER_LIMIT = 150 / SPEED_KMH_PER_UNIT;
const LOW_SPEED_STEER_BOOST = 1.25;
const lowSpeedSteerMultiplier = speed => 1 + (LOW_SPEED_STEER_BOOST - 1) *
  Math.max(0, Math.min(1, 1 - Math.abs(speed) / LOW_SPEED_STEER_LIMIT));
const LAT_GRIP_MARGIN = 1.45;          // slide threshold vs. the yaw limit (yaw demand ≈ 1.29 × base grip; must also beat the 0.93 throttle factor)
const STEER_BRAKE_GRIP_LOSS = 0.03;    // small cornering grip loss under braking, used by yaw and lateral limits
const STEER_INPUT_RAMP = 6;        // keyboard "wheel" input ramp (full lock in ~0.17 s)
const STEER_INPUT_RELEASE = 9;     // self-centring
// 1 when stopped → ~0.05 at top speed. Used to scale every steering-related effect with speed.
const steerFactor = v => steerLock(v) / STEER_LOCK_LOW_SPEED;
let RLINE = new Float32Array(0);     // AI racing line: lateral offset per track sample
let WALL_IN = 46, WALL_OUT = 52;    // visible wall: inner / outer face
let TYRE_ROWS = [41, 32];           // tyre stack row centres (against the wall)
let RUN_IN = 4, RUN_OUT = 46;       // gravel / tarmac run-off band
let KERB_W = 12;                    // kerb band width
const PIT_WALL_FROM = -7, PIT_WALL_TO = 39; // track samples around the start line
let LIM_N = new Float32Array(0), LIM_P = new Float32Array(0); // car-centre limit per sample, side -1 / +1
const wallLim = (i, sd) => W / 2 + (sd > 0 ? LIM_P : LIM_N)[((i % N) + N) % N];
let lastDrs = false;
let CURLS = null;                    // last curl/spike removal stats {loops, spikes}
let STRAIGHTEN = null;               // last squiggle-straightening stats {changed, maxMove}
const STRAIGHTEN_MAX_DEV = 14;       // wobble zones that stay within this sideways distance (world units) become straight
const CORNER_MAX_TURN = 0.21;       // max heading change per track sample (radians) – lower = rounder corners
const CORNER_MAX_JUMP = 0.07;       // max change in that turn rate between neighbouring samples
let SMOOTH;
let BYP = null;                      // Monza bypass road: {a, b, n, pts, hw} (null on every other circuit)
const BYPASS_MAX_SPEED = 150;        // speed limit on the bypass road (game units/s ≈ 117 km/h) – no free time gain
let RUN_T = null, RUN_S = null, RPG = null, RPT = null; // run-off type/side per sample, drawn paths
let PS = 1, PLEN = 1; // pit lane side (+1/-1) and its length
let MARSHALS = [];
let DETAIL_MARKERS = []; // 100m/50m boards, corner numbers, camera towers // {i, s, x, y, a, ph} track sample, side, world pos, facing, phase for wave
let IS_STREET = false; // street circuit: tight walls, grey city surface, no grass
let IS_NIGHT = false;  // night race: dark sky, floodlights
let IS_SAND = false;   // desert tracks: sand runoff instead of gravel/grass
let IS_PARK = false;   // park / forest circuits – darker grass
let IS_POWER = false;  // high-speed power circuits – long runoff
let CURB_A = '#d22', CURB_B = '#fff'; // kerb stripe colours (set per track)
let TREES = [], PICNICS = [], BUSHES = [], BUILDINGS = [], LAMPS = [], BOARDS = [], FLOWERS = [], PALMS = [], LANDMARKS = []; // scenery
