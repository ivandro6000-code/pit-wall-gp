/* The engineer reports the conditions before the start of a race */
let briefed = null;
function windFrom() { // compass point the wind comes from (screen up = north)
  const deg = (Math.atan2(WIND.y, WIND.x) * 180 / Math.PI + 90 + 180 + 360) % 360;
  return ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(deg / 45) % 8];
}
function briefing() {
  const kmh = Math.round(WIND.power * 45);
  const sky = ['It is dry. Start on a slick tyre.', 'Light rain. Intermediates are the right tyre.', 'Heavy rain. Take the full wets and brake early.'][R.wxIdx] || '';
  const wind = kmh < 12 ? 'Hardly any wind' : (kmh > 31 ? 'Strong wind' : 'Moderate wind') + ', ' + kmh + ' kilometres per hour from the ' + windFrom();
  return 'Conditions check. ' + sky + ' ' + wind + '.' + (kmh > 31 ? ' Expect leaves and dust blowing across the track.' : '');
}
const unbriefed = draw;
draw = function (...args) {
  unbriefed(...args);
  if (typeof R === 'undefined' || !R || R === briefed || R.go || R.mode !== 'race') return;
  briefed = R;
  const text = briefing();
  eng(et('pre') + text);
  document.getElementById('briefing')?.remove();
  const box = document.createElement('div');
  box.id = 'briefing';
  box.textContent = '🎧 ' + text;
  box.style.cssText = 'position:fixed;left:50%;bottom:130px;transform:translateX(-50%);z-index:998;max-width:min(460px,90vw);padding:10px 14px;border-radius:10px;border-left:5px solid #e10600;background:#15151eee;color:#fff;font:14px/1.4 system-ui;pointer-events:none';
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 9000);
};
