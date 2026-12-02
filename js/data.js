/* Teams, drivers, circuits, tyres, weather, constants */
// ── 2025 F1 Grid ─────────────────────────────────────────────
const TM = [
  ['Red Bull',      '#2a3bff'],
  ['Ferrari',       '#e10600'],
  ['Mercedes',      '#00d2be'],
  ['McLaren',       '#ff8000'],
  ['Aston Martin',  '#00875a'],
  ['Alpine',        '#ff5fb0'],
  ['Williams',      '#00a0e0'],
  ['Racing Bulls',  '#9fb4ff'],
  ['Haas',          '#d0d3d8'],
  ['Sauber',        '#7be04a']
];

// Real 2025 drivers: [code, full name] paired with teams above (2 per team)
const DRIVERS = [
  ['VER', 'Max Verstappen'],   ['TSU', 'Yuki Tsunoda'],
  ['LEC', 'Charles Leclerc'],  ['HAM', 'Lewis Hamilton'],
  ['RUS', 'George Russell'],   ['ANT', 'Kimi Antonelli'],
  ['NOR', 'Lando Norris'],     ['PIA', 'Oscar Piastri'],
  ['ALO', 'Fernando Alonso'],  ['STR', 'Lance Stroll'],
  ['GAS', 'Pierre Gasly'],     ['COL', 'Franco Colapinto'],
  ['ALB', 'Alexander Albon'],  ['SAI', 'Carlos Sainz'],
  ['LAW', 'Liam Lawson'],      ['HAD', 'Isack Hadjar'],
  ['OCO', 'Esteban Ocon'],     ['BEA', 'Oliver Bearman'],
  ['HUL', 'Nico Hülkenberg'],  ['BOR', 'Gabriel Bortoleto']
];

// Driver personalities: [pace, attack, defence, braking, consistency]
//   pace    – raw speed offset on top of team strength (+0.01 ≈ 1 %)  – some drivers are clearly fast, some clearly slow
//   attack  – 0..1  how well they set up and finish an overtake (switch sides fast, commit, follow close)
//   defence – 0..1  how well they cover the line and hold position under pressure
//   braking – -1..+1  -1 = scared, brakes very early / +1 = aggressive, brakes very late and carries more speed
//   consist – 0..1  lap-to-lap consistency; low = pace swings and (with late braking) more lock-ups / spins
const DRIVER_TRAITS = {
  VER: [ .024, .95, .92,  .80, .90], TSU: [ .004, .82, .62,  .75, .55],
  LEC: [ .016, .88, .74,  .70, .65], HAM: [ .014, .84, .90,  .30, .95],
  RUS: [ .012, .80, .86,  .10, .92], ANT: [ .006, .74, .58,  .50, .50],
  NOR: [ .016, .84, .72,  .40, .80], PIA: [ .018, .80, .88,  .20, .92],
  ALO: [ .008, .86, .97,  .00, .95], STR: [-.016, .58, .66, -.60, .60],
  GAS: [ .004, .82, .76,  .45, .80], COL: [-.008, .68, .55, -.30, .55],
  ALB: [ .006, .72, .84, -.10, .88], SAI: [ .008, .76, .82,  .10, .90],
  LAW: [-.004, .78, .56,  .65, .50], HAD: [-.006, .70, .60, -.20, .60],
  OCO: [-.004, .70, .90,  .35, .80], BEA: [ .002, .86, .66,  .70, .60],
  HUL: [ .004, .74, .86, -.10, .90], BOR: [-.012, .64, .62, -.70, .60]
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
  ['France – Paul Ricard',38,.25,1.3,1],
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
  0.95, // 27 France – Paul Ricard (smooth)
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
const ST = 20, PN = 95; // PN = pit lane half-length in track samples (longer so all boxes sit in the limit zone)
// Real F1 peak speed-trap figures (km/h, recent seasons) → game units via / 0.78 (HUD scale)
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
  335, // 27 Paul Ricard
  330, // 28 Madrid
  330  // 29 Sepang
];
const VIEW_SCALE = 2; // camera zoom: bigger track & cars
let VT = 450; // set per track in build() from TRACK_TOP_KMH

// Braking model (game units). Force = low + aero * (v/VT)^2, scaled by grip, then ramped by pedal pressure.
// Calibrated so top-speed braking is comparable to the AI's profile, while low-speed braking is gentle.
const BRAKE = {
  // Tuned so full brake from top speed takes ~2.0 s (was ~1.0 s with the old 130/680 pair).
  low: 70,      // u/s² from mechanical grip alone
  aero: 320,    // extra u/s² at top speed from downforce
  ramp: .22,    // s for the pedal to reach full pressure
  release: .1,  // s to come fully off the pedal
  tipIn: .22,   // s for throttle to build to 100%
  lift: .12,    // s for throttle to drop to 0
  turn: .15     // share of braking force lost at full steering lock
};

// Dynamic camera: zooms out (wider view) as a corner approaches, stays wide through it, then eases back in.
let DYNCAM = true;
const CAM = {
  out: .32,       // extra zoom-out at the tightest corner (0.32 = view ~47% wider)
  look: 2.0,      // look-ahead window in seconds of travel (plus a minimum distance)
  minLook: 140,   // u, minimum look-ahead so slow cars still see the next corner
  behind: 140,    // u kept "in the corner" after the apex so the view doesn't snap back
  zoomOut: .07,   // smoothing when widening (per frame @60fps)
  zoomIn: .025,   // smoothing when tightening again (slower = calmer)
  lead: .35       // how far the camera centre slides toward the corner ahead (0–1)
};
