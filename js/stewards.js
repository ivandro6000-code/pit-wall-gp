/* Who is at fault? Based on the FIA Driving Standards Guidelines (simplified) */
function stewardCall(m, c, closing) {
  closing -= [40, 0, -15][Math.min(2, AI_DIFF)]; // easier levels judge more gently
  if (R.t < (R.stewardT || 0)) return; // one decision per incident
  R.stewardT = R.t + 4;
  const i = m.pi, j = (i + 10) % N;
  const turn = tx[i] * ty[j] - ty[i] * tx[j];           // > 0: corner turns towards positive offset
  const gap = m.D - c.D;                                 // > 0: you are ahead
  const att = gap > 0 ? c : m, def = att === m ? c : m;  // attacker = the car behind
  const overlap = Math.abs(gap) / CAR_LEN;               // distance between the front axles
  const side = (c.off - m.off) >= 0 ? 1 : -1;
  const youMoved = (m.vx * -ty[i] + m.vy * tx[i]) * side > 75; // you steered into the rival
  let guilty = null, why = 'causing a collision';
  if (overlap > .7) guilty = att;                        // hit from behind
  else if (Math.abs(turn) < .12) {                       // straight: whoever moved across
    if (youMoved) { guilty = m; why = 'moving into another car'; }
  } else {
    const inside = Math.sign(att.off - def.off) === Math.sign(turn);
    // inside: front axle at least level with the mirror; outside: front axle level or ahead
    const entitled = overlap <= (inside ? .3 : .03);
    if (entitled) { if (Math.abs(att.off) > W / 2 || closing > 190) { guilty = def; why = 'forcing a car off'; } }
    else if (inside && closing > 135) { guilty = att; why = 'diving in without enough overlap'; }
  }
  const clear = overlap > .7 && closing > 170;
  const lapOne = Math.max(m.D, c.D) < L;
  if (closing < (lapOne ? 220 : 135)) guilty = null;
  const race = R, codes = c.code + ' and you';
  fiaNote('FIA · Incident noted – ' + codes, 'warn');
  race.cases = race.cases || [];
  race.cases.push({ guilty, why, closing, codes, investigate: R.t + (clear ? 5 : 10), decide: R.t + (clear ? 15 : 30 + Math.random() * 20) });
}
function stewardDecide(k, late) {
  if (!k.guilty) { if (!late) fiaNote('FIA · Stewards: ' + k.codes + ' – no further action', 'warn'); return; }
  const who = k.guilty, name = who.me ? 'YOU' : who.code, text = (who.me ? '' : who.code + ' ') + k.why;
  const sec = k.closing > 170 ? 10 : 5;
  if (late || who.fin) { who.pen = (who.pen || 0) + (k.closing > 260 ? 20 : sec); fiaNote('FIA · ' + name + ' +' + (k.closing > 260 ? 20 : sec) + 's – ' + k.why, 'penalty'); return; }
  fiaNote('FIA · Stewards: ' + name + ' at fault – ' + k.why, 'penalty');
  if (k.closing > 260) issueDT(who, text); else issueTimePen(who, sec, text); // laps to serve count from now
}
