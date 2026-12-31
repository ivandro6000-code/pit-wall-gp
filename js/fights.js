/* AI in a fight can run past track limits, and the stewards penalise them for it or for forcing a rival off */
const beforeFights = aiSpace;
aiSpace = function (c, t, dt, free) {
  t = beforeFights(c, t, dt, free);
  if (R.mode !== 'race' || !R.go || R.sc || R.scPhase || R.flag || R.t < 20) { c.tlT = 0; return t; }
  if (!(c.tlT > 0) && !(c.tlCD > R.t) && !c.goSide) {
    const rival = R.cars.find(o => o !== c && !o.dnf && !o.hidden && !o.pit && !o.inPit && Math.abs(lapGap(o.D - c.D)) < CAR_LEN * 1.3 && Math.abs((o.off || 0) - c.off) < 40);
    // aggressive, less consistent drivers overstep more often
    if (rival && Math.random() < .03 * (c.atk || .7) * (1.5 - (c.cons ?? .8)) * dt) {
      c.tlT = .9; c.tlSide = Math.sign(c.off - (rival.off || 0)) || 1; c.tlCD = R.t + 30; c.tlRival = rival; c.tlOut = false;
    }
  }
  if (!(c.tlT > 0)) return t;
  c.tlT -= dt;
  c.tOff = c.tlSide * (W / 2 + 9);
  if (Math.abs(c.off) > W / 2 + 2) c.tlOut = true;
  if (c.tlT <= 0 && c.tlOut) judgeLimits(c, c.tlRival);
  return Math.max(t, free * .92);
};

function judgeLimits(c, rival) {
  // sometimes it is the rival's fault for leaving no room
  if (rival && !rival.me && Math.random() < .2 * (rival.atk || .7) && !(R.aiCaseT > R.t)) {
    R.aiCaseT = R.t + 45;
    const codes = c.code + ' and ' + rival.code;
    fiaNote('FIA · Incident noted – ' + codes, 'warn');
    (R.cases = R.cases || []).push({ guilty: rival, why: 'forced a car off the track', closing: 140, codes, investigate: R.t + 8, decide: R.t + 25 });
    return;
  }
  c.tl = (c.tl || 0) + 1; // three warnings, then time penalties, as for you
  if (c.tl <= 3) fiaNote('FIA · TRACK LIMITS – ' + c.code + ' warning ' + c.tl + '/3', 'warn');
  else issueTimePen(c, c.tl === 4 ? 5 : 10, 'track limits');
}
