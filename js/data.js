/* Teams, drivers, circuits, tyres, weather, constants */
// ── 2026 F1 Grid ─────────────────────────────────────────────
// UI colours = official / representative 2026 team colours
const TM = [
  ['Red Bull',      '#3671c6'],
  ['Ferrari',       '#e80020'],
  ['Mercedes',      '#27f4d2'],
  ['McLaren',       '#ff8000'],
  ['Aston Martin',  '#229971'],
  ['Alpine',        '#ff87bc'],
  ['Williams',      '#64c4ff'],
  ['Racing Bulls',  '#6692ff'],
  ['Haas',          '#b6babd'],
  ['Audi',          '#ff0000'],
  ['Cadillac',      '#c4a265']
];

// Car liveries (2026 season), same order as TM.  body = main paint, alt = second colour,
// acc = sponsor / accent colour, wing = wing + endplate paint
const LIVERY = [
  { body: '#1b2a6b', alt: '#d51b3a', acc: '#ffc20e', wing: '#14204f' }, // Red Bull – matte navy, red + yellow
  { body: '#e10600', alt: '#ffffff', acc: '#fff200', wing: '#c40500' }, // Ferrari – rosso corsa, white, Shell yellow
  { body: '#c9cdd1', alt: '#111418', acc: '#00d2be', wing: '#a8adb2' }, // Mercedes – silver / black / Petronas teal
  { body: '#ff8000', alt: '#111418', acc: '#47c7fc', wing: '#ff8000' }, // McLaren – papaya, black, cyan
  { body: '#00665f', alt: '#00403c', acc: '#cedc00', wing: '#00554f' }, // Aston Martin – racing green + lime
  { body: '#0a5ccf', alt: '#ff87bc', acc: '#ffffff', wing: '#0a2d7a' }, // Alpine – blue + BWT pink
  { body: '#0a2a5e', alt: '#00a0dd', acc: '#ffffff', wing: '#06193a' }, // Williams – navy + light blue
  { body: '#f4f6fb', alt: '#1634cb', acc: '#e0203a', wing: '#1634cb' }, // Racing Bulls – white + blue
  { body: '#f3f4f6', alt: '#e10600', acc: '#111111', wing: '#2b2d31' }, // Haas – white, red, black
  { body: '#c40000', alt: '#1a1a1a', acc: '#ffffff', wing: '#8b0000' }, // Audi – red + black (works team)
  { body: '#0a0a0a', alt: '#c4a265', acc: '#ffffff', wing: '#1a1a1a' }  // Cadillac – black + gold
];

// 2026 race numbers
const NUMS = {
  VER: 3, HAD: 6, LEC: 16, HAM: 44, RUS: 63, ANT: 12, NOR: 4, PIA: 81, ALO: 14, STR: 18,
  GAS: 10, COL: 43, ALB: 23, SAI: 55, LAW: 30, LIN: 41, OCO: 31, BEA: 87, HUL: 27, BOR: 5,
  BOT: 77, PER: 11
};

// Real 2026 drivers: [code, full name] paired with teams above (2 per team)
const DRIVERS = [
  ['VER', 'Max Verstappen'],   ['HAD', 'Isack Hadjar'],
  ['LEC', 'Charles Leclerc'],  ['HAM', 'Lewis Hamilton'],
  ['RUS', 'George Russell'],   ['ANT', 'Kimi Antonelli'],
  ['NOR', 'Lando Norris'],     ['PIA', 'Oscar Piastri'],
  ['ALO', 'Fernando Alonso'],  ['STR', 'Lance Stroll'],
  ['GAS', 'Pierre Gasly'],     ['COL', 'Franco Colapinto'],
  ['ALB', 'Alexander Albon'],  ['SAI', 'Carlos Sainz'],
  ['LAW', 'Liam Lawson'],      ['LIN', 'Arvid Lindblad'],
  ['OCO', 'Esteban Ocon'],     ['BEA', 'Oliver Bearman'],
  ['HUL', 'Nico Hülkenberg'],  ['BOR', 'Gabriel Bortoleto'],
  ['BOT', 'Valtteri Bottas'],  ['PER', 'Sergio Pérez']
];

// Driver personalities: [pace, attack, defence, braking, consistency]
//   pace    – raw speed offset on top of team strength (+0.01 ≈ 1 %)  – some drivers are clearly fast, some clearly slow
//   attack  – 0..1  how well they set up and finish an overtake (switch sides fast, commit, follow close)
//   defence – 0..1  how well they cover the line and hold position under pressure
//   braking – -1..+1  -1 = scared, brakes very early / +1 = aggressive, brakes very late and carries more speed
//   consist – 0..1  lap-to-lap consistency; low = pace swings and (with late braking) more lock-ups / spins
const DRIVER_TRAITS = {
  VER: [ .022, .95, .92,  .80, .90], HAD: [ .010, .82, .70,  .55, .72],
  LEC: [ .016, .88, .74,  .70, .68], HAM: [ .014, .84, .90,  .25, .95],
  RUS: [ .014, .82, .88,  .15, .93], ANT: [ .020, .86, .78,  .60, .85],
  NOR: [ .018, .86, .76,  .45, .84], PIA: [ .017, .82, .88,  .25, .90],
  ALO: [ .006, .86, .97,  .00, .95], STR: [-.014, .58, .66, -.55, .62],
  GAS: [ .004, .80, .76,  .40, .80], COL: [-.002, .72, .60, -.15, .65],
  ALB: [ .005, .74, .84, -.05, .88], SAI: [ .008, .78, .84,  .15, .90],
  LAW: [ .002, .80, .68,  .55, .70], LIN: [ .000, .76, .62,  .40, .68],
  OCO: [-.002, .70, .90,  .30, .82], BEA: [ .004, .84, .68,  .65, .70],
  HUL: [ .002, .74, .86, -.05, .88], BOR: [-.006, .70, .64, -.40, .68],
  BOT: [ .004, .70, .88, -.05, .90], PER: [ .006, .78, .72,  .15, .75]
};

// ── Circuit data ─────────────────────────────────────────────
const C = [
  ['Australia – Albert Park',11,.22,1.25,.95],
  ['China – Shanghai',12,.3,1.1,1],
  ['Japan – Suzuka',13,.35,1.5,1],
  ['Bahrain – Sakhir',14,.3,1.15,.95],
  ['Saudi Arabia – Jeddah',15,.15,2.2,1.15],
  ['USA – Miami',16,.3,1.4,.95],
  ['Italy – Imola',17,.33,1.3,.85],
  ['Monaco – Monte Carlo',18,.42,1.5,.62],
  ['Spain – Barcelona',19,.27,1.25,.95],
  ['Canada – Montréal',20,.22,2,.9],
  ['Austria – Red Bull Ring',21,.3,1.2,.7],
  ['Britain – Silverstone',22,.33,1.2,1.1],
  ['Belgium – Spa-Francorchamps',23,.3,1.9,1.25],
  ['Hungary – Hungaroring',24,.4,1.2,.75],
  ['Netherlands – Zandvoort',25,.35,1.1,.75],
  ['Italy – Monza',26,.12,1.9,1.15],
  ['Azerbaijan – Baku',27,.2,2.2,1.2],
  ['Singapore – Marina Bay',28,.38,1.3,.95],
  ['USA – Austin COTA',29,.36,1.3,1.05],
  ['Mexico – Mexico City',30,.3,1.3,.85],
  ['Brazil – Interlagos',31,.38,1.1,.7],
  ['USA – Las Vegas',32,.12,1.9,1.2],
  ['Qatar – Lusail',33,.28,1.2,.95],
  ['UAE – Yas Marina',34,.3,1.5,1],
  ['Portugal – Portimão',35,.38,1.2,.85],
  ['Turkey – Istanbul Park',36,.36,1.25,.95],
  ['Germany – Hockenheim',37,.25,1.6,.95],
  ['USA – Philadelphia GP',38,.25,1.3,1],
  ['Spain – Madrid',39,.33,1.3,.9],
  ['Malaysia – Sepang',40,.28,1.5,1.05]
];

// Rain likelihood (0–1) 0= dry, 1 = very likely rain. Indexed like C[] circuit list
const RAIN_CHANCE = [
  0.35,0.40,0.45,0.08,0.05,0.40,0.40,0.30,0.25,0.50,
  0.35,0.55,0.65,0.30,0.40,0.30,0.15,0.50,0.35,0.30,
  0.70,0.12,0.10,0.06,0.35,0.30,0.40,0.30,0.25,0.60
];

// Tyre degradation multiplier per track (1.0 = baseline)
const TRACK_WEAR = [
  1.05, // 0  Australia
  0.95, // 1  China
  1.10, // 2  Japan
  1.15, // 3  Bahrain
  1.00, // 4  Jeddah
  1.05, // 5  Miami
  1.00, // 6  Imola
  0.85, // 7  Monaco
  1.20, // 8  Barcelona
  1.05, // 9  Canada
  0.95, // 10 Austria
  1.15, // 11 Silverstone
  1.05, // 12 Spa
  1.25, // 13 Hungary
  1.10, // 14 Zandvoort
  0.80, // 15 Monza
  0.90, // 16 Baku
  1.15, // 17 Singapore
  1.10, // 18 Austin
  1.00, // 19 Mexico
  1.05, // 20 Brazil
  0.90, // 21 Las Vegas
  1.20, // 22 Qatar
  0.95, // 23 Abu Dhabi
  1.05, // 24 Portugal
  1.10, // 25 Turkey
  1.05, // 26 Germany – Hockenheim
  0.95, // 27 USA – Philadelphia
  1.10, // 28 Madrid
  1.15  // 29 Malaysia – Sepang
];

// Tyre compounds: Soft, Medium, Hard, Inter, Wet
const TYR = [
  {n:'Soft',   c:'#f33', g:1.07, p:1.025, w:1.3,  wet:false, life:5,  cliff:55},
  {n:'Medium', c:'#fd3', g:1,    p:1,     w:.85,  wet:false, life:7,  cliff:70},
  {n:'Hard',   c:'#eee', g:.94,  p:.98,   w:.55,  wet:false, life:11, cliff:82},
  {n:'Inter',  c:'#2c2', g:.92,  p:.95,   w:.7,   wet:true,  life:7,  cliff:70},
  {n:'Wet',    c:'#2af', g:.88,  p:.9,    w:.85,  wet:true,  life:8,  cliff:75}
];

const WX = [
  {n:'Dry',       icon:'☀️', grip:1.0,  wear:1.0,  col:null},
  {n:'Light Rain',icon:'🌦️', grip:0.85, wear:0.8,  col:'#6ab0ff22'},
  {n:'Heavy Rain',icon:'🌧️', grip:0.65, wear:0.6,  col:'#3a6ea888'}
];

let W = 100; // track width – narrowed on cramped circuits
const ST = 20, PN = 55; // PN = pit lane half-length in track samples (≈ 2300 units: all 10 team boxes fit, but no endless lane)
// Keep car pace at the original 1× simulation scale.
const GAME_SPEED_FACTOR = 1;
let PIT_SPEED = 80 / 0.78; // one pit limit everywhere: 80 km/h in game units
const SPEED_KMH_PER_UNIT = 0.78;
const TRACK_LENGTH_FACTOR = 0.45;   // laps 30% shorter (was 0.64)
const TRACK_LENGTH_KM = [
  5.278, 5.451, 5.807, 5.412, 6.174, 5.412, 4.909, 3.337, 4.657, 4.361,
  4.318, 5.891, 7.004, 4.381, 4.259, 5.793, 6.003, 4.940, 5.513, 4.304,
  4.309, 6.201, 5.419, 5.281, 4.653, 5.338, 4.574, 6.200, 5.474, 5.543
]; // Real-world lap lengths in the same order as C[].
// Real F1 peak speed-trap figures (km/h, recent seasons) → game units.
// Indexed like C[] circuit list
const TRACK_TOP_KMH = [
  330, // 0 Australia
  340, // 1 China
  320, // 2 Japan Suzuka
  335, // 3 Bahrain
  342, // 4 Jeddah
  345, // 5 Miami
  310, // 6 Imola
  292, // 7 Monaco
  335, // 8 Barcelona
  335, // 9 Canada
  325, // 10 Austria
  336, // 11 Silverstone
  357, // 12 Spa
  315, // 13 Hungary
  325, // 14 Zandvoort
  364, // 15 Monza
  358, // 16 Baku
  316, // 17 Singapore
  330, // 18 Austin
  363, // 19 Mexico
  330, // 20 Brazil
  356, // 21 Las Vegas
  335, // 22 Qatar
  330, // 23 Abu Dhabi
  325, // 24 Portimão
  330, // 25 Turkey
  330, // 26 Hockenheim
  335, // 27 Philadelphia
  330, // 28 Madrid
  330  // 29 Sepang
];
let VIEW_SCALE_BASE = 3.1; // base camera zoom (100%)
// Map scale: 70–160% of base, stored as percent integer
let MAP_SCALE_PCT = (() => {
  const v = parseInt(localStorage.getItem('pitwall-zoom') || '100', 10);
  return Number.isFinite(v) ? Math.max(60, Math.min(200, v)) : 100;
})();
let VIEW_SCALE = VIEW_SCALE_BASE * (MAP_SCALE_PCT / 100);
function setMapScale(pct) {
  MAP_SCALE_PCT = Math.max(60, Math.min(200, Math.round(+pct || 100)));
  localStorage.setItem('pitwall-zoom', String(MAP_SCALE_PCT));
  VIEW_SCALE = VIEW_SCALE_BASE * (MAP_SCALE_PCT / 100);
}
// Back-compat helpers (checkbox UI may still call these)
function setLargerView(on) { setMapScale(on ? 135 : 100); }
let LARGER_VIEW = MAP_SCALE_PCT >= 120;
let VT = 450; // set per track in build() from TRACK_TOP_KMH

// Braking model (game units). Force = low + aero * (v/VT)^2, scaled by grip, then ramped by pedal pressure.
// Calibrated so top-speed braking is comparable to the AI's profile, while low-speed braking is gentle.
const BRAKE = {
  // Dry, healthy-car target: 300→100 km/h in 2.0 s and 300→0 in 3.5 s at full pressure.
  low: 81.74,   // u/s² from mechanical grip alone
  aero: 104.50, // extra u/s² at 300 km/h from downforce
  ramp: .10,    // s for the pedal to reach full pressure
  release: .06, // s to come fully off the pedal
  tipIn: .12,   // s for throttle to build to 100%
  lift: .07,    // s for throttle to drop to 0
  turn: .15     // share of braking force lost at full steering lock
};

// Dynamic camera: zooms out (wider view) as a corner approaches, stays wide through it, then eases back in.
let DYNCAM = true;
const CAM = {
  out: .1,        // extra zoom-out at the tightest corner (0.32 = view ~47% wider)
  look: 2.0,      // look-ahead window in seconds of travel (plus a minimum distance)
  minLook: 140,   // u, minimum look-ahead so slow cars still see the next corner
  behind: 140,    // u kept "in the corner" after the apex so the view doesn't snap back
  zoomOut: .07,   // smoothing when widening (per frame @60fps)
  zoomIn: .025,   // smoothing when tightening again (slower = calmer)
  lead: .15       // how far the camera centre slides toward the corner ahead (0–1)
};
