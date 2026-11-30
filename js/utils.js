/* Small helpers: pit offset, time format, geo projection */
const tf = w => 1 - .5 * Math.pow(w / 100, 2.2);
const pOff = j => {
  j = Math.abs(j);
  const t = Math.min(1, (PN - 10 - j) / 14);
  return j > PN - 10 ? 0 : PS * (W / 2 + 62) * t * t * (3 - 2 * t);
};
const fmt = t => {
  const m = Math.floor(t / 60), s = t - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2);
};

const geo = a => {
  const k = Math.cos(a[1] * Math.PI / 180), P = [];
  for (let i = 0; i < a.length; i += 2) P.push([(a[i] - a[0]) * k, -(a[i + 1] - a[1])]);
  return P;
};
