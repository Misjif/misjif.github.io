'use strict';
// Lexington Family Events 3.0: the three looks and the Time setting.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (right after core.js, so the look is set
// before the first painting).

// LOOKS. Dark is the default. Light is the same page by day. Phone colors is Dark with his wallpaper's hue: the pages and the one main
// button take it (Android 12 and later: FamilyAndroid.palette() gives the system's tonal palettes); her iPhone has none to give, so it gets
// a soft green. What the other colors mean never changes: green yes, coral needs you, violet the nap, tan her work.
// The look is kept in prefs (look: dark | light | phone)
const LOOKS = [['dark', 'Dark'], ['light', 'Light'], ['phone', WEB ? 'Green' : 'Phone colors']];
const lookNow = () => (LOOKS.some(([k]) => k === S.prefs.look) ? S.prefs.look : 'dark');
// his wallpaper's palette, as Material 3's roles: a1 (primary), a2 (secondary), a3 (tertiary), n1 and n2 (neutrals), each by tone
let pal = null;
const palette = () => { if (pal === null) { try { pal = JSON.parse(A?.palette?.() ?? 'null') || false; } catch { pal = false; } } return pal || null; };
// a color's hue and strength in OKLCH, so the pages' own tones can take it
const lchOf = hex => {
  const n = parseInt(String(hex).replace('#', '').slice(0, 6), 16); if (!Number.isFinite(n)) return null;
  const L = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4), [r, g, b] = L, l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, c = .0259040371 * l + .7827717662 * m - .808675766 * s; return { l: .2104542553 * l + .793617785 * m - .0040720468 * s, c: Math.hypot(a, c), h: (Math.atan2(c, a) * 180 / Math.PI + 360) % 360 };
};
const phoneHue = () => { const p = palette(), g = t => p?.a1?.[t]; if (!g(100) || !g(300)) return { h: 150, c: .045, g1: '#E2F3CE', g2: '#CFE8B4', g3: '#B4D693', gi: '#1C2A0C' }; const o = lchOf(g(500) ?? g(300)) ?? { h: 150, c: .08 }; return { h: Math.round(o.h), c: Math.max(.012, Math.min(.06, o.c * .5)), g1: g(50) ?? g(100), g2: g(100), g3: g(200) ?? g(300), gi: g(900) ?? '#14182B' }; };
const applyLook = () => {
  const el = document.documentElement, k = lookNow(), css = document.getElementById('phonecss') ?? (() => { const s = document.createElement('style'); s.id = 'phonecss'; document.head.append(s); return s; })();
  el.dataset.look = k; css.textContent = '';
  if (k === 'phone') { const q = phoneHue(); css.textContent = ':root[data-look=phone], :root[data-look=phone] .pg, :root[data-look=phone] #sheet, :root[data-look=phone] #pnl { --h: ' + q.h + ' !important; --c: ' + q.c.toFixed(3) + ' !important; --go1: ' + q.g1 + '; --go2: ' + q.g2 + '; --go3: ' + q.g3 + '; --goi: ' + q.gi + '; }'; }
  document.querySelector('meta[name=color-scheme]')?.setAttribute('content', k === 'light' ? 'light' : 'dark');
  try { A?.look?.(k === 'phone' ? 'dark' : k); } catch {} if (typeof toneWas !== 'undefined') { toneWas = null; setTimeout(tone, 60); }   // the status bar's icons: light on Dark and Phone colors, dark on Light
};

// THE TIME SETTING: like the phone (the default), 12-hour or 24-hour, everywhere the app shows a time (D.hm and D.span, so the screens,
// her app, the widget's lines and the nudges). Kept in prefs (clock: auto | 12 | 24); the widget's own clock follows it too (widgetModel)
const CLOCKS = [['auto', 'Like your phone'], ['12', '12-hour'], ['24', '24-hour']];
const phone24 = () => { try { if (A?.is24) return !!A.is24(); } catch {} try { const hc = new Intl.DateTimeFormat([], { hour: 'numeric' }).resolvedOptions().hourCycle; return hc === 'h23' || hc === 'h24'; } catch { return false; } };
const clockMode = () => (S.prefs.clock === '12' || S.prefs.clock === '24' ? S.prefs.clock : 'auto');
const clock24 = () => clockMode() === '24' || (clockMode() === 'auto' && phone24());
const applyClock = () => D.setClock(clock24());

BOOT.step('applyLook', applyLook); BOOT.step('applyClock', applyClock);   // 3.8: each on its own (boot.js)
