'use strict';
// Lexington Family Events 2.4: THE WIDGET, explained (his phone): what each spot on the Home screen widget does, and his pick of
// what the date, the time and the weather open. The picks live on the phone (Taps.java); the widget uses them at once.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (core.js first, shell.js last).
const WSPOT = [
  ['date', 'The date', 'calendar', 'Your family calendar: Nori, or else Google Calendar', 'Calendars on your phone'],
  ['clock', 'The time', 'clock', 'The Clock app’s alarms', 'Clocks on your phone'],
  ['wx', 'The weather', 'sun', 'Pixel Weather, or else a search for the weather', 'Weather apps on your phone'],
];
const wtapsNow = () => { try { return JSON.parse(A?.widgetTaps?.() ?? '{}'); } catch { return {}; } };
const wtapWord = (t, k) => { const x = t[k] ?? {}; return !x.p ? 'The usual' : x.p === 'app' ? 'This app' : x.n || 'An app'; };
// the widget, drawn small, with its spots numbered: the same numbers as the list under it
const widgetDiagram = () => {
  const n = k => '<i class="wn">' + k + '</i>';
  return '<div class="wdia" aria-hidden="true"><div class="wd-top"><span class="wd-date">' + n(1) + 'Tue, Dec 22</span><span class="wd-time">' + n(2) + '9:41</span><span class="wd-wx">' + n(3) + '48° Cloudy</span></div>' +
    '<div class="wd-head"><b>This week</b><span class="wd-filt">' + n(4) + 'Free</span></div>' +
    '<div class="wd-row">' + n(5) + '<span><b>Storytime at Central</b><small>Wed · 10 AM</small></span></div><div class="wd-row"><span><b>Holiday lights drive</b><small>Fri · 6 PM</small></span></div>' +
    '<div class="wd-pick">' + n(6) + '<span>Saturday morning: <b>Jacobson Park</b></span><em>›</em></div><div class="wd-off">' + n(7) + 'Her days off: nothing planned yet</div></div>';
};
const wtapsView = () => {
  const t = wtapsNow();
  let h = '<div class="info-top"><button class="round" data-act="close" aria-label="Back">' + ic('left') + '</button><h1>The widget</h1></div><div class="info-body set">';
  h += '<p class="snote">Put it on your Home screen: touch and hold an empty spot, Widgets, then Family Events. Each spot does something:</p>' + widgetDiagram();
  h += slabel('What the spots open') + '<div class="sgroup">' + WSPOT.map(([k, title, icon], i) => srow('wtapfor', icon, (i + 1) + '. ' + title, 'Tap to change what it opens', wtapWord(t, k), ' data-k="' + k + '"')).join('') + '</div>';
  h += slabel('And the rest') + '<div class="box wlist">' + [
    ['4', 'The filter', 'Shows only what matches: Free, Ages 0 to 3, fits your calendar and more. Tap it, then pick.'],
    ['5', 'Each event', 'Opens that event in the app.'],
    ['6', 'The idea for an open stretch', 'Opens it; the arrow shows another.'],
    ['7', 'Her days off, nothing planned', 'Opens her days off, to plan one or keep it free. It shows while a day off has nothing planned (Settings, Switches).'],
  ].map(([k, b, s]) => '<div class="kv"><span class="wn">' + k + '</span><div><b>' + esc(b) + '</b><small>' + esc(s) + '</small></div></div>').join('') + '</div>';
  return h + '</div>';
};
const wtapForView = () => {
  const k = S.wspot, sp = WSPOT.find(x => x[0] === k) ?? WSPOT[0], t = wtapsNow(), cur = t[k]?.p ?? '';
  let list = []; try { list = JSON.parse(A?.apps?.(k) ?? '[]'); } catch { }
  const opt = (p, title, sub, pic) => '<button class="wapp' + (cur === p ? ' on' : '') + '" data-act="wtapset" data-p="' + esc(p) + '" data-n="' + esc(title) + '" aria-pressed="' + (cur === p) + '">' + pic + '<span class="sx"><b>' + esc(title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>' + (cur === p ? ic('check') : '') + '</button>';
  const appPic = p => '<span class="wico"><img src="appicon/' + encodeURIComponent(p) + '.png" alt="" loading="lazy" width="40" height="40"></span>';   // the tile shows even if an icon doesn't
  const fit = list.filter(a => a.fit), rest = list.filter(a => !a.fit);
  let h = '<div class="info-top"><button class="round" data-act="close" aria-label="Back">' + ic('left') + '</button><h1>' + esc(sp[1]) + ' opens</h1></div><div class="info-body set">';
  h += '<div class="sgroup">' + opt('', 'The usual', sp[3], '<span class="wico g">' + ic(sp[2]) + '</span>') + opt('app', 'This app', 'Family Events', '<span class="wico g">' + ic('house') + '</span>') + '</div>';
  if (fit.length) h += slabel(sp[4]) + '<div class="sgroup">' + fit.map(a => opt(a.p, a.n, '', appPic(a.p))).join('') + '</div>';
  if (rest.length) h += slabel('Every other app') + (S.wall ? '<div class="sgroup">' + rest.map(a => opt(a.p, a.n, '', appPic(a.p))).join('') + '</div>' : '<button class="btn glass wide" data-act="wtapall">' + ic('list') + 'Show them all (' + rest.length + ')</button>');
  return h + '</div>';
};
const WTAP_ACTS = {
  wtaps: () => { remember(); S.info = 'wtaps'; paintSheet(); PANEL.scrollTop = 0; maybeTour(); },
  wtapfor: b => { remember(); S.wspot = b.dataset.k; S.wall = false; S.info = 'wtapfor'; paintSheet(); PANEL.scrollTop = 0; },
  wtapall: () => { S.wall = true; paintSheet(); },
  wtapset: b => {
    const sp = WSPOT.find(x => x[0] === S.wspot); if (!sp) return;
    const ok = A?.widgetTap?.(S.wspot, b.dataset.p) === true;
    toast(ok ? (b.dataset.p ? sp[1] + ' now opens ' + b.dataset.n : sp[1] + ' is back to the usual') : 'Couldn’t change it: that app may be gone');
    if (ok) back();
  },
};

// 2.4: WHAT THE APP KNOWS (idea 12): everything it keeps, where it lives, and buttons to clear it
const knowsView = () => {
  const kid = S.prefs.kid, paired = !!(P?.ready && P.paired()), n = (x, one, many) => x + ' ' + (x === 1 ? one : many);
  const row = (icon, what, has, where) => '<div class="krow">' + ic(icon) + '<div><b>' + esc(what) + '</b><span>' + esc(has) + '</span><small>' + esc(where) + '</small></div></div>';
  let h = '<div class="info-top"><button class="round" data-act="close" aria-label="Back">' + ic('left') + '</button><h1>What the app knows</h1></div><div class="info-body set">';
  h += '<p class="snote">Everything below stays on this phone unless it says otherwise. The app has no account.</p><div class="box">' +
    row('calendar', 'Events and places', n(S.events.length, 'event', 'events') + ', six weeks ahead', 'Read from the event sites by this phone, every few hours') +
    row('star', 'Your plans, ratings and notes', n(Object.keys(S.plans ?? {}).length, 'plan', 'plans') + ', ' + n(Object.keys(S.history ?? {}).length, 'rating', 'ratings'), 'On this phone. Plans you add to your calendar are in Google Calendar too' + (paired ? '; she sees your plans in her app' : '')) +
    (WEB ? '' : row('smile', 'Your little one', kid ? 'Name, birthday month' + (kid.care?.days?.length ? ', daycare days' : '') : 'Nothing yet', 'Locked on this phone with a key in its security chip. Never backed up, never sent, not even to her phone')) +
    (WEB ? '' : row('clock', 'Your calendar', S.cal ? 'Read to see what fits' : 'Not connected', 'Read on this phone. Only “fits” or “doesn’t fit” marks are kept; no titles or times leave it')) +
    (WEB ? '' : row('map', 'The map', n(Object.keys(GEO).filter(k => GEO[k][0]).length, 'place', 'places') + ' found on the map', 'Addresses are turned into points by the phone’s map service; the map’s pictures are kept a week. Your location isn’t used')) +
    row('users', 'Her phone', paired ? 'Paired' : 'Not paired', paired ? 'The events, your plans and the fit marks go between your two phones, through a database only your two phones can open' : 'Nothing is shared until you pair') +
    '</div>';
  if (!WEB) h += slabel('Clear') + '<div class="sgroup">' + srow('forgetkid', 'smile', 'Forget his details', 'His name, birthday month and daycare', kid ? '' : 'None') + srow('forgetmap', 'map', 'Forget the map’s places', 'They’re looked up again when the map opens', '') +
    srow('forgetall', 'alert', S.wipe ? 'Tap again to clear everything' : 'Clear everything', S.wipe ? 'The app closes, empty, as if just installed' : 'All of the above, your plans and settings', '', ' data-danger="1"') + '</div>';
  return h + '</div>';
};
Object.assign(WTAP_ACTS, {
  knows: () => { remember(); S.info = 'knows'; S.wipe = false; paintSheet(); PANEL.scrollTop = 0; },
  forgetkid: () => { if (!S.prefs.kid) return; try { A?.vaultForget?.(); } catch { } vaultSeen = ''; delete S.prefs.kid; store.set('prefs', S.prefs); paintSheet(); toast('His details are gone from this phone'); },
  forgetmap: () => { for (const k of Object.keys(GEO)) delete GEO[k]; geoSave(); paintSheet(); toast('The map’s places are forgotten'); },
  forgetall: () => { if (!S.wipe) { S.wipe = true; paintSheet(); setTimeout(() => { if (S.wipe) { S.wipe = false; if (S.info === 'knows') paintSheet(); } }, 5000); return; } S.wipe = false; try { localStorage.clear(); } catch { } if (A?.forgetAll) A.forgetAll(); else location.reload(); },
});
