'use strict';
// Lexington Family Events 3.0: the moving sky over the farm, at the top of Home (and Our week and Ideas).
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).

// THE PAINTED SKY (2.0; painted again, larger and deeper, for 3.0). The farm from the owner's Gemini picture, at each time of day and in each
// weather (sky/*.webp, 1344 x 1200, made by tools/paint/art.py), with what moves drawn on top: clouds drifting, rain, snow, twinkling stars, and the moon crossing the night.
// When the phone asks for less motion, nothing moves (app.css). The painting keeps its element across repaints (keepSky), so nothing jumps;
// a new painting fades in over the one before it
const WET = ['rain', 'drizzle', 'storm'];
const skyFile = (phase, kind) => {
  const night = phase === 'night';
  if (kind === 'snow') return night ? 'snow-night' : 'snow-day';
  if (WET.includes(kind)) return night ? 'rain-night' : 'rain-day';
  if ((kind === 'cloud' || kind === 'fog') && phase === 'day') return 'cloud-day';   // 3.0: overcast has a sky of its own
  return phase + (kind === 'clear' ? '-clear' : '-cloudy');
};
// its hue, for the page under it (ui.js, ART)
const skyArt = (phase, kind) => kind === 'snow' ? 'snow' : WET.includes(kind) ? (phase === 'night' ? 'night' : 'rain') : phase !== 'day' ? phase : kind === 'cloud' || kind === 'fog' ? 'cloud' : 'day';
// where in the day it is: night, dawn, day or dusk (another day shows its daytime)
const phaseOf = (day, c) => { if (day !== today()) return 'day'; const x = D.wxDay(S.wx, day), rise = x?.rise > 0 ? x.rise : 450, set = sunSet(day); return c < rise - 40 || c > set + 40 ? 'night' : c < rise + 50 ? 'dawn' : c > set - 70 ? 'dusk' : 'day'; };
// THE SUN AND THE MOON (2.8, 22 Dec 20:49: "moving sun and moon (but very slowly to mimic real solar and lunar movement across
// the sky)"). Where they really are over Lexington, from the usual low-precision formulas (as in SunCalc): the sun to a fraction of a
// degree, the moon to about a degree, with its phase and the tilt of its lit side. The view faces south (east on the left); the
// horizon is the far ridge in the painting, and both set behind it. Every 15 seconds they move on with a 15-second glide, as slowly as
// the real ones (the sun takes the day to cross). Another day's sky shows that day at 1 PM, still. (It was a moon on a made-up arc)
const RAD = Math.PI / 180, LAT = 38.04, LNG = -84.5, OBL = RAD * 23.4397;
const jd = ms => ms / 864e5 + 2440587.5 - 2451545;   // days since noon, 1 January 2000
const raOf = (l, b) => Math.atan2(Math.sin(l) * Math.cos(OBL) - Math.tan(b) * Math.sin(OBL), Math.cos(l));
const decOf = (l, b) => Math.asin(Math.sin(b) * Math.cos(OBL) + Math.cos(b) * Math.sin(OBL) * Math.sin(l));
const sunEq = d => { const M = RAD * (357.5291 + .98560028 * d), L = M + RAD * (1.9148 * Math.sin(M) + .02 * Math.sin(2 * M) + .0003 * Math.sin(3 * M)) + RAD * 102.9372 + Math.PI; return { ra: raOf(L, 0), dec: decOf(L, 0) }; };
const moonEq = d => { const L = RAD * (218.316 + 13.176396 * d), M = RAD * (134.963 + 13.064993 * d), F = RAD * (93.272 + 13.22935 * d), l = L + RAD * 6.289 * Math.sin(M), b = RAD * 5.128 * Math.sin(F); return { ra: raOf(l, b), dec: decOf(l, b), dist: 385001 - 20905 * Math.cos(M) }; };
const altAz = (d, c) => { const phi = RAD * LAT, H = RAD * (280.16 + 360.9856235 * d) + RAD * LNG - c.ra; return { H, az: Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(c.dec) * Math.cos(phi)), alt: Math.asin(Math.sin(phi) * Math.sin(c.dec) + Math.cos(phi) * Math.cos(c.dec) * Math.cos(H)) }; };
const skyAt = ms => {   // az from the south, west positive; alt above the horizon; k the moon's lit share; tilt where its lit side faces
  const d = jd(ms), s = sunEq(d), m = moonEq(d), sp = altAz(d, s), mp = altAz(d, m), AU = 149598000;
  const el = Math.acos(Math.sin(s.dec) * Math.sin(m.dec) + Math.cos(s.dec) * Math.cos(m.dec) * Math.cos(s.ra - m.ra)), inc = Math.atan2(AU * Math.sin(el), m.dist - AU * Math.cos(el));
  const limb = Math.atan2(Math.cos(s.dec) * Math.sin(s.ra - m.ra), Math.sin(s.dec) * Math.cos(m.dec) - Math.cos(s.dec) * Math.sin(m.dec) * Math.cos(s.ra - m.ra));
  const pa = Math.atan2(Math.sin(mp.H), Math.tan(RAD * LAT) * Math.cos(m.dec) - Math.sin(m.dec) * Math.cos(mp.H));
  return { sun: sp, moon: { ...mp, k: (1 + Math.cos(inc)) / 2, tilt: limb - pa } };
};
// on the painting: it fills the width, 16% of what's left over is cut from its top, and the far ridge is 70% down it; 130 degrees each way
// spans the width, 60 up the height
// the farm's ridge always sits on the hill's line, whatever the height. 3.10: a little above its middle, so the whole farmhouse shows (it was 29 px lower, and only the roof did)
const SKYUP = 52, skyGeo = (W, H) => { const h = Math.max(W / 1.12, (H - SKYUP) / .7, H), w = h * 1.12; return { w, h, x: -(w - W) / 2, y: H - SKYUP - .7 * h }; };
const skyBox = el => { const r = el.getBoundingClientRect(), g = skyGeo(r.width, r.height); return { w: r.width, h: r.height, hy: g.y + .7 * g.h }; };
// 2.9: never higher than just under the status bar (a high moon slid up behind the clock)
const skyXY = (b, o, top = 0) => ({ x: b.w * (.5 + Math.max(-1, Math.min(1, o.az / (130 * RAD))) * .46), y: Math.max(top, b.hy - Math.max(-.05, Math.min(1, o.alt / (60 * RAD))) * (b.hy - b.h * .06)) });
// the moon in its phase: the lit part of its disc (radius 39.4 of the painting's 192), turned toward the sun; the rest faint
const moonLit = k => { const r = 39.4, rx = (r * Math.abs(1 - 2 * k)).toFixed(2); return 'M96 ' + (96 - r) + 'A' + r + ' ' + r + ' 0 0 1 96 ' + (96 + r) + 'A' + rx + ' ' + r + ' 0 0 ' + (k < .5 ? 0 : 1) + ' 96 ' + (96 - r) + 'Z'; };
let moonN = 0;
const moonSvg = () => { const id = 'mlit' + (++moonN); return '<svg viewBox="0 0 192 192" width="76" height="76"><defs><clipPath id="' + id + '"><path class="lit" d="' + moonLit(1) + '"/></clipPath></defs><image class="dim" href="sky/moon.webp" width="192" height="192"/><image href="sky/moon.webp" width="192" height="192" clip-path="url(#' + id + ')"/></svg>'; };
// the farm at one time of day, standing still, its ridge at a height you say: the top of a page that isn't about one day
const sceneSky = (H, ridge = .62, phase = 'dusk', kind = 'partly') => { const W = gW(), w = Math.max(W * 1.06, H * 1.12), h = w / 1.12; return '<img src="sky/' + skyFile(phase, kind) + '.webp" alt="" style="position:absolute;max-width:none;left:' + f1(-(w - W) / 2) + 'px;top:' + f1(Math.min(0, H * ridge - .7 * h)) + 'px;width:' + f1(w) + 'px;height:' + f1(h) + 'px">'; };
let skyT = 0;
// 3.9: the real sun never glares behind the words at the top of a page (from 10 to 3 on a clear day it sat behind "Feels like…", 2.7 to 1 at
// worst): there it's drawn veiled, as through cloud, and it stays where it really is. Its bright ring reaches about 24 px from its middle;
// 40 px from the words it still reads at 6 to 1, so it's left alone
const sunBehind = (p, el) => {
  const hh = p.closest('.gr')?.querySelector('.hh'); if (!hh || el.hidden) return false;
  const b = p.getBoundingClientRect(), x = b.left + (parseFloat(el.style.left) || 0), y = b.top + (parseFloat(el.style.top) || 0), w = document.createTreeWalker(hh, NodeFilter.SHOW_TEXT), g = document.createRange();
  for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.textContent.trim()) continue; g.selectNodeContents(n); for (const q of g.getClientRects()) if (Math.hypot(Math.max(q.left - x, 0, x - q.right), Math.max(q.top - y, 0, y - q.bottom)) < 24) return true; }
  return false;
};
const skyTick = (snap = false) => {
  clearTimeout(skyT);
  const p = BG ? null : (SHEET.hidden ? VIEW : PANEL).querySelector('.psky:not(.wgp .psky, .naps .psky)'); if (!p) return;   // 3.1: Settings has a sky, too
  const day = +p.dataset.day, isNow = day === today(), o = skyAt(isNow ? now() : D.msOf(day, 780)), b = skyBox(p), cel = p.querySelector('.celest');
  if (cel) cel.style.height = Math.max(0, b.hy).toFixed(1) + 'px';
  const top = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-t')) || 0) + 22;
  const put = (el, q) => { if (!el) return; const { x, y } = skyXY(b, q, top); if (snap) el.style.transition = 'none'; el.style.left = x.toFixed(1) + 'px'; el.style.top = y.toFixed(1) + 'px'; el.hidden = q.alt < -3 * RAD; if (snap) { void el.offsetWidth; el.style.transition = ''; } };
  const sun = p.querySelector('.sun'); put(sun, o.sun); sun?.classList.toggle('behind', sunBehind(p, sun));
  const mo = p.querySelector('.moon'); put(mo, o.moon);
  const lit = mo?.querySelector('.lit'); if (lit) { lit.setAttribute('d', moonLit(o.moon.k)); lit.setAttribute('transform', 'rotate(' + (-o.moon.tilt / RAD - 90).toFixed(1) + ' 96 96)'); }
  if (isNow && !document.hidden) skyT = setTimeout(skyTick, 15000);
};
if (!BG) document.addEventListener('visibilitychange', () => { if (!document.hidden) skyTick(true); });
// a few stars that twinkle, always in the same places
const STARS = Array.from({ length: 16 }, (_, i) => { const r = n => ((Math.sin((i + 1) * 12.9898 * n) * 43758.5453) % 1 + 1) % 1; return { x: 4 + r(1) * 92, y: 4 + r(2) * 46, s: 1.4 + r(3) * 1.8, d: 2.2 + r(4) * 3.5, o: r(5) * 5 }; });
const paintedSky = ({ phase, kind, day = today(), H = 284 }) => {
  const f = skyFile(phase, kind), W = gW(), g = skyGeo(W, H), night = phase === 'night', wet = WET.includes(kind), open = kind === 'clear' || kind === 'partly';
  let fx = '';
  if (night && open) fx += STARS.map(s => '<i class="tw" style="left:' + s.x.toFixed(1) + '%;top:' + s.y.toFixed(1) + '%;width:' + s.s.toFixed(1) + 'px;height:' + s.s.toFixed(1) + 'px;animation-duration:' + s.d.toFixed(1) + 's;animation-delay:-' + s.o.toFixed(1) + 's"></i>').join('');
  // the sun (by day, a glow through cloud) and the moon (at night, or pale by day if the sky is open), behind the far ridge, under the clouds
  fx += '<div class="celest">' + (night ? '' : '<i class="sun' + (open ? '' : ' veiled') + '" hidden></i>') + (open ? '<span class="moon' + (night ? '' : ' pale') + '" hidden>' + moonSvg() + '</span>' : '') + '</div>';
  // 2.8: two layers of cloud, a high thin one and a nearer one, drifting with the westerly wind at their own speeds (faster under a cloud deck)
  if (kind !== 'clear' && kind !== 'snow' && kind !== 'fog') { const tone = night ? 'night' : wet || kind === 'cloud' ? 'overcast' : phase === 'day' ? 'day' : 'dusk'; fx += '<i class="drift far ' + tone + '"></i><i class="drift near ' + tone + '"></i>'; }   // not "rain": that's the falling rain's class
  if (wet) fx += (kind === 'drizzle' ? '' : '<i class="rain near"></i>') + '<i class="rain far"></i>';
  if (kind === 'snow') fx += '<i class="snow far"></i><i class="snow near"></i>';
  if (kind === 'fog') fx += '<i class="fog"></i>';
  return '<div class="psky" aria-hidden="true" data-key="' + f + '|' + kind + '|' + W + 'x' + H + '" data-day="' + day + '" data-ph="' + phase + '"><img class="sky-img" src="sky/' + f + '.webp" alt="" style="left:' + f1(g.x) + 'px;top:' + f1(g.y) + 'px;width:' + f1(g.w) + 'px;height:' + f1(g.h) + 'px">' + fx + '</div>';
};
// after a repaint: the same sky keeps its element, so the clouds don't jump (the sun and moon move on); a new one fades in over the old picture
const keepSky = (old, root = VIEW) => {
  const ph = root.querySelector('.psky:not(.wgp .psky, .naps .psky)');
  if (!old || !ph || old === ph) { skyTick(true); return; }
  if (old.dataset.key === ph.dataset.key) {
    const moved = old.dataset.day !== ph.dataset.day; old.dataset.day = ph.dataset.day; old.dataset.ph = ph.dataset.ph;
    ph.replaceWith(old); skyTick(moved); return;
  }
  skyTick(true);
  const under = old.querySelector('.sky-img:not(.was)');   // the picture on top now, not one still fading out from a tap before
  if (under) { under.classList.add('was'); ph.prepend(under); ph.classList.add('fresh'); setTimeout(() => under.remove(), 3200); }
};
