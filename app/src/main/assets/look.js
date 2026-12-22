'use strict';
// Lexington Family Events 2.0: the three looks and the Time setting.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (right after core.js, so the look is set
// before the first painting).

// LOOKS. Dark is the default. Light is warm paper. Phone colors takes his wallpaper's colors (Android 12 and later: FamilyAndroid.palette()
// gives the system's tonal palettes); her iPhone has none to give, so it gets a soft green set. In Dark and Light only the main button of a
// screen is yellow; in Phone colors it's the phone's own main color. The look is kept in prefs (look: dark | light | phone)
const LOOKS = [['dark', 'Dark', 'The default'], ['light', 'Light', 'Warm and bright'], ['phone', 'Phone colors', WEB ? 'Soft greens' : 'From your wallpaper']];
const lookNow = () => (LOOKS.some(([k]) => k === S.prefs.look) ? S.prefs.look : 'dark');
const hex2rgb = h => { const n = parseInt(String(h).replace('#', '').slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(', '); };
// his wallpaper's palette, as Material 3's light roles: a1 (primary), a2 (secondary), a3 (tertiary), n1 and n2 (neutrals), each by tone
let pal = null;
const palette = () => { if (pal === null) { try { pal = JSON.parse(A?.palette?.() ?? 'null') || false; } catch { pal = false; } } return pal || null; };
const PHONEVARS = ['--bg1', '--bg2', '--bg3', '--ink', '--soft', '--soft2', '--faint', '--accent', '--onAccent', '--main1', '--main2', '--mainEdge', '--onMain', '--w', '--deep', '--surf', '--surf2', '--nav', '--sel', '--selb', '--tint'];
const phoneVars = p => {
  const g = (k, t) => p?.[k]?.[t];
  if (!g('a1', 600) || !g('n1', 10)) return null;
  return { '--bg1': g('n2', 50), '--bg2': g('n1', 10), '--bg3': g('n2', 100), '--ink': g('n1', 900), '--soft': g('n2', 700), '--soft2': g('n2', 600), '--faint': g('n2', 500),
    '--accent': g('a1', 600), '--onAccent': g('a1', 0) || '#FFFFFF', '--main1': g('a1', 500), '--main2': g('a1', 600), '--mainEdge': g('a1', 800), '--onMain': g('a1', 0) || '#FFFFFF',
    '--w': hex2rgb(g('n1', 900)), '--deep': hex2rgb(g('n1', 10)), '--surf': g('n1', 0) || '#FFFFFF', '--surf2': g('a2', 50) || g('n2', 50), '--nav': 'rgba(' + hex2rgb(g('n2', 100)) + ', .92)',
    '--sel': g('a2', 100), '--selb': g('a2', 300), '--tint': hex2rgb(g('a1', 600)) };
};
const applyLook = () => {
  const el = document.documentElement, k = lookNow();
  el.dataset.look = k;
  for (const v of PHONEVARS) el.style.removeProperty(v);
  if (k === 'phone') { const v = phoneVars(palette()); if (v) for (const n in v) if (v[n]) el.style.setProperty(n, v[n]); }
  document.querySelector('meta[name=color-scheme]')?.setAttribute('content', k === 'dark' ? 'dark' : 'light');
  try { A?.look?.(k); } catch {}   // the status bar's icons: light on Dark, dark on Light and Phone colors
};

// THE TIME SETTING: like the phone (the default), 12-hour or 24-hour, everywhere the app shows a time (D.hm and D.span, so the screens,
// her app, the widget's lines and the nudges). Kept in prefs (clock: auto | 12 | 24); the widget's own clock follows it too (widgetModel)
const CLOCKS = [['auto', 'Like your phone'], ['12', '12-hour'], ['24', '24-hour']];
const phone24 = () => { try { if (A?.is24) return !!A.is24(); } catch {} try { const hc = new Intl.DateTimeFormat([], { hour: 'numeric' }).resolvedOptions().hourCycle; return hc === 'h23' || hc === 'h24'; } catch { return false; } };
const clockMode = () => (S.prefs.clock === '12' || S.prefs.clock === '24' ? S.prefs.clock : 'auto');
const clock24 = () => clockMode() === '24' || (clockMode() === 'auto' && phone24());
const applyClock = () => D.setClock(clock24());

applyLook(); applyClock();
