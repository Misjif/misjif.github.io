'use strict';
// Lexington Family Events 2.0: the painted sky at the top of Now.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (core.js first, shell.js last).

// THE PAINTED SKY (2.0, batch 2). The farm from Brian's Gemini picture, painted for each time of day and weather (sky/*.webp, made by
// tools/paint/appsky.py), with what moves drawn on top: clouds drifting, rain, snow, twinkling stars, and the moon crossing the night.
// When the phone asks for less motion, nothing moves (app.css). The painting keeps its element across repaints (keepSky), so nothing jumps;
// a new painting fades in over the one before it
const WET = ['rain', 'drizzle', 'storm'];
const skyFile = (phase, kind) => {
  const night = phase === 'night';
  if (kind === 'snow') return night ? 'snow-night' : 'snow-day';
  if (WET.includes(kind) || kind === 'cloud' || kind === 'fog') return night ? 'rain-night' : 'rain-day';   // an overcast sky, with or without rain
  return phase + (kind === 'clear' ? '-clear' : '-cloudy');
};
// which words read on it: dark ones on a bright midday sky, light ones on every other
const skyTone = f => (/^(day-|snow-day)/.test(f) ? 'light' : 'dark');
// the moon's way across the night: from where the sun set to where it will rise, highest at midnight
const moonAt = (c, x) => {
  if (!x || !(x.rise > 0) || !(x.set > 0)) return null;
  const len = 1440 - x.set + x.rise, p = c >= x.set ? (c - x.set) / len : c < x.rise ? (c + 1440 - x.set) / len : null;
  if (p == null) return null;
  return { x: 58 + p * 30, y: 40 - Math.sin(Math.PI * p) * 12 };   // on the right, clear of the date and the buttons
};
// a few stars that twinkle, always in the same places
const STARS = Array.from({ length: 16 }, (_, i) => { const r = n => ((Math.sin((i + 1) * 12.9898 * n) * 43758.5453) % 1 + 1) % 1; return { x: 4 + r(1) * 92, y: 4 + r(2) * 36, s: 1.4 + r(3) * 1.8, d: 2.2 + r(4) * 3.5, o: r(5) * 5 }; });
const paintedSky = ({ phase, kind, c, x }) => {
  const f = skyFile(phase, kind), night = phase === 'night', wet = WET.includes(kind);
  let fx = '';
  if (kind !== 'clear' && kind !== 'snow' && kind !== 'fog') fx += '<i class="drift ' + (night ? 'night' : wet || kind === 'cloud' ? 'overcast' : phase === 'day' ? 'day' : 'dusk') + '"></i>';   // not "rain": that's the falling rain's class
  if (night && (kind === 'clear' || kind === 'partly')) {
    fx += STARS.map(s => '<i class="tw" style="left:' + s.x.toFixed(1) + '%;top:' + s.y.toFixed(1) + '%;width:' + s.s.toFixed(1) + 'px;height:' + s.s.toFixed(1) + 'px;animation-duration:' + s.d.toFixed(1) + 's;animation-delay:-' + s.o.toFixed(1) + 's"></i>').join('');
    const m = moonAt(c, x); if (m) fx += '<img class="moon" src="sky/moon.webp" alt="" style="left:' + m.x.toFixed(1) + '%;top:' + m.y.toFixed(1) + '%">';
  }
  if (wet) fx += (kind === 'drizzle' ? '' : '<i class="rain near"></i>') + '<i class="rain far"></i>';
  if (kind === 'snow') fx += '<i class="snow far"></i><i class="snow near"></i>';
  if (kind === 'fog') fx += '<i class="fog"></i>';
  return '<div class="psky" aria-hidden="true" data-key="' + f + '|' + kind + '"><img class="sky-img" src="sky/' + f + '.webp" alt="">' + fx + '</div>';
};
// after a repaint: the same sky keeps its element (only the moon moves on); a new one fades in over the old picture
const keepSky = old => {
  const ph = VIEW.querySelector('.psky');
  if (!old || !ph || old === ph) return;
  if (old.dataset.key === ph.dataset.key) {
    const m = ph.querySelector('.moon'), om = old.querySelector('.moon');
    if (m && om) om.style.cssText = m.style.cssText;
    ph.replaceWith(old); return;
  }
  const under = old.querySelector('.sky-img:not(.was)');   // the picture on top now, not one still fading out from a tap before
  if (under) { under.classList.add('was'); ph.prepend(under); ph.classList.add('fresh'); setTimeout(() => under.remove(), 3200); }
};
