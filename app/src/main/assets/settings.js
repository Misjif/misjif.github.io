'use strict';
// Lexington Family Events 2.0: Settings (1.x About) and Learn the app.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (core.js first, shell.js last).

// SETTINGS: the look, the time, the switches, Learn the app, the family's details, and where everything comes from. It opens from the
// round button at the top of Now (S.info = true); Learn the app is S.info = 'learn'
const ago = ms => { if (!ms) return 'Not yet'; const m = Math.round((now() - ms) / 60000); return m < 1 ? 'Just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' hr ago' : Math.round(m / 1440) + ' days ago'; };
// the round button at the top of Now: this phone's name's first letter (from pairing), else a person
const initial = () => { try { return String(P?.name?.() ?? '').trim().charAt(0).toUpperCase(); } catch { return ''; } };
const slabel = t => '<h2 class="slabel">' + esc(t) + '</h2>';
const srow = (act, icon, title, sub, val, more = '') => '<button class="srow" data-act="' + act + '"' + more + '>' + ic(icon) + '<span class="sx"><b>' + esc(title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>' + (val ? '<span class="sv">' + esc(val) + '</span>' : '') + ic('right', 'chev') + '</button>';
const swrow = (act, title, sub, on, id = '') => '<div class="srow sw"' + (id ? ' id="' + id + '"' : '') + '><span class="sx"><b>' + esc(title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span><button class="switch' + (on ? ' on' : '') + '" role="switch" aria-checked="' + on + '" aria-label="' + esc(title) + '" data-act="' + act + '"><i></i></button></div>';
// a small picture of each look: its paper, a card and its main button
const lookCard = ([k, name, sub]) => '<button class="lookcard' + (lookNow() === k ? ' on' : '') + '" data-act="look" data-k="' + k + '" aria-pressed="' + (lookNow() === k) + '"><span class="lk lk-' + k + '"><i class="a"></i><i class="b"></i><i class="c"></i></span><b>' + esc(name) + '</b><small>' + esc(sub) + '</small>' + (lookNow() === k ? ic('check', 'tick') : '') + '</button>';
const clockBtn = ([k, name]) => { const on = clockMode() === k, ex = k === 'auto' ? (phone24() ? '17:10' : '5:10 PM') : k === '24' ? '17:10' : '5:10 PM'; return '<button class="opt' + (on ? ' on' : '') + '" data-act="clock" data-k="' + k + '" aria-pressed="' + on + '"><b>' + esc(name) + '</b><small>' + (k === 'auto' ? 'Now ' : '') + ex + '</small></button>'; };
const settingsView = () => {
  let h = '<div class="info-top"><button class="round" data-act="close" aria-label="Back">' + ic('left') + '</button><h1>Settings</h1></div><div class="info-body set">';
  h += slabel('Look') + '<div class="looks">' + LOOKS.map(lookCard).join('') + '</div>';
  h += slabel('Time') + '<div class="opts">' + CLOCKS.map(clockBtn).join('') + '</div>' +
    (WEB ? '<p class="snote">The big clock on your Lock Screen is the iPhone’s own: press and hold the Lock Screen, then Customize. The app’s times follow the choice above.</p>'
      : srow('wallset', 'sun', 'Moving wallpaper', 'The farm sky, for the lock screen', 'Set it') + srow('lockclock', 'clock', 'Lock screen clock', '', 'Set on your phone') + '<p class="snote">The big lock screen clock is the phone’s own. One line or two: Wallpaper &amp; style, Lock screen, Clock, Size. 24-hour: Settings, System, Date &amp; time. The app’s own times follow the choice above.</p>');
  h += slabel('Units') + '<div class="opts two">' + [['F', '°F', 'Fahrenheit'], ['C', '°C', 'Celsius']].map(([u, l, n]) => '<button class="opt' + (S.prefs.unit === u ? ' on' : '') + '" data-act="unit" data-u="' + u + '" aria-pressed="' + (S.prefs.unit === u) + '"><b>' + l + '</b><small>' + n + '</small></button>').join('') + '</div>';
  h += slabel('Switches') + '<div class="sgroup">' + swrow('tips', 'Tips when something is new', 'The first time a feature matters, its tip shows once. The ? at the top of a screen plays its tips any time.', S.tips.on, 'tipsbox') +
    (WEB ? '' : swrow('offnudge', 'Nothing planned nudge', 'On Now and on the widget, while ' + hers() + ' days off have nothing planned.', S.prefs.offNudge !== false) + swrow('wsky', 'Painted sky on the widget', 'The farm sky behind it, for the hour and the weather. It holds still: widgets can’t move.', S.prefs.wsky !== false)) + '</div>';
  const seen = tipCount();
  h += slabel('Help and family') + '<div class="sgroup">' + srow('learn', 'book', 'Learn the app', '', seen.seen + ' of ' + seen.all) +
    (WEB ? '' : srow('kidset', 'smile', S.prefs.kid?.name ? S.prefs.kid.name : 'Your little one', 'Name, birthday and daycare', '') + srow('wtaps', 'widget', 'The widget', 'What each spot on it does, and what it opens', '') + srow('mailset', 'mail', 'The widget’s email', 'Your newest emails on it, under a cover', mailNow().on ? 'On' : 'Off')) + srow('knows', 'info', 'What the app knows', 'Everything it keeps, where, and how to clear it', '') + (WEB ? '' : srow('year', 'star', 'Our year', 'Your outings, notes and photos', '') + srow('setup', 'sparkle', 'Two-minute setup', 'Calendar, her shifts, your little one, the nap', S.prefs.setup === 'done' ? 'Done' : '')) + '</div>' + pairBox() +
    (WEB ? webShareBox() : calBoxes() + locBox());
  if (!WEB) h += slabel('Your apps') + '<div class="sgroup">' + appsRows() + '</div>';   // 2.12: directions in Waze, and the rest
  if (!WEB) h += slabel('Events') + '<div class="sgroup">' + srow('srcs', 'list', 'Event sources', 'Where the events come from, and adding your own', srcSummary()) + '</div>';   // 2.6
  h += slabel('Updated') + '<div class="box"><div class="kv">Events<span>' + ago(S.at) + '</span></div>' + (WEB ? '' : Object.entries(SRCNAME).map(([k, n]) => { const b = S.health[k]; return '<div class="kv' + (b ? ' bad' : '') + '">' + n + '<span>' + (!b ? 'Working' : b.why === 'form' ? 'Pages changed · ' + ago(b.bad) : 'No answer · ' + ago(b.bad)) + '</span></div>'; }).join('')) + '<div class="kv">Forecast<span>' + ago(S.wxAt) + '</span></div><div class="kv">Events kept<span>' + S.events.length + ', six weeks ahead</span></div><div class="row"><button class="btn glass" data-act="refresh">' + ic('refresh', S.loading ? 'spin' : '') + 'Refresh now</button></div></div>';
  h += slabel('About') + '<div class="box"><h3>Where it comes from</h3><div class="kv">Events<span>Lex Fun 4 Kids, Lexington Public Library' + (S.srcs.length ? ', and ' + (S.srcs.length === 1 ? 'one source' : S.srcs.length + ' sources') + ' you added' : '') + '</span></div><div class="kv">Forecast<span>Open-Meteo</span></div><div class="kv">Places<span>Wikipedia</span></div><div class="kv">Map<span>© OpenStreetMap contributors, drawn with Leaflet</span></div><div class="kv">Ideas<span>Each place’s own site, checked December 2026</span></div><div class="kv">School days<span>Fayette County Public Schools 2026–27</span></div><p>School breaks follow the district’s published calendar. Snow days can move the end of the year.</p></div>' +
    '<div class="box"><h3>The crowd estimate</h3><p style="margin-top:0">These events don’t publish attendance, so the gauge adds up what usually moves crowds: weekends and the hour, school breaks and holidays, the weather, free entry, sign-up limits, and whether an event runs once or on many days. Each event shows its reasons.</p></div>' +
    '<div class="box"><div class="kv">Version<span>' + esc(A?.version?.() ?? 'web') + '</span></div><div class="kv">Made for<span>Lexington, Kentucky</span></div></div></div>';
  return h;
};
// his calendar and her shifts (1.x About's boxes)
const calBoxes = () => '<div class="box"><h3>Your calendar</h3><p style="margin-top:0">' + (S.calState === 'granted' ? 'Connected: ' + (S.cal ? S.cal.n + ' entries read for the next six weeks. Events marked “free” in your calendar don’t block anything.' : 'reading…') : 'Not connected. With it, events that clash with your plans move to their own section.') + ' Your calendar never leaves the phone.' + (calWrite() && A.calName?.() ? ' Plans you commit to go into ' + esc(A.calName()) + ', the moment you plan them, and come off the moment you take them off.' : '') + '</p>' +
  (calWrite() && A.calName?.() ? (A.calSyncOff?.() === true ? '<p class="snote warn">' + ic('alert') + 'Auto-sync is off for this calendar, so plans stay on this phone until it’s on: Settings, Passwords &amp; accounts, your Google account, Account sync, Calendar.</p>' : '') + '<div class="row"><button class="btn glass" data-act="calpick">' + ic('calendar') + 'Change the calendar</button></div>' : '') +
  (S.calState === 'granted' ? '' : '<div class="row">' + (S.calState === 'blocked' ? '<button class="btn glass" data-act="settings">Open app settings</button>' : '<button class="btn glass" data-act="askcal">Allow calendar</button>') + '</div>') + '</div>' +
  (S.calState !== 'granted' ? '' : '<div class="box"><h3>' + esc(cap(hers())) + ' work days</h3>' + (S.prefs.shift
    ? '<p style="margin-top:0">' + esc('Entries that start with “' + S.prefs.shift + '” mark ' + hers() + ' work days (' + Object.keys(S.cal?.work ?? {}).length + ' in the next six weeks). On those days, family events from ' + D.span(D.WIN[0], D.WIN[1]) + ' are iffy; earlier ones are during her shift, later ones too close to bedtime.') + '</p><div class="row"><button class="btn glass" data-act="shiftoff">Stop marking work days</button></div>'
    : '<p style="margin-top:0">' + (S.prefs.shift === '' ? 'Not marked. ' : '') + 'The app can mark her work days from her shift entries in your calendar.</p><div class="row"><button class="btn glass" data-act="shiftfind">Look for her shifts</button></div>') + '</div>');

// LEARN THE APP: the tour in parts, each with how many of its tips have been seen. Resume plays the first part with unseen tips; a part's
// row plays just that part (its tips show again); Start over clears them all. Each tip still shows only where its feature is on screen
const PARTS = [
  ['now', 'Now', 'sun', ['today']],
  ['find', 'Find', 'search', ['explore']],
  ['week', 'Our week and Plan the week', 'calendar', ['plan', 'plans', 'checkin', 'offdays', 'decide']],
  ['ideas', 'Ideas', 'ideas', ['ideas', 'idea']],
  ['event', 'An event page', 'star', ['event']],
  ['outing', 'Outing day and How was it', 'car', ['outing', 'rate']],
  ['settings', 'Settings and these tips', 'adjust', ['settings', 'learn', 'wtaps', 'year', 'srcs']],
];
const partTips = p => TIPS.filter(t => tipOK(t) && p[3].includes(t.s));
const tipCount = () => { const all = PARTS.flatMap(partTips); return { all: all.length, seen: all.filter(t => S.tips.seen[t.id]).length }; };
const learnView = () => {
  const c = tipCount(), pct = c.all ? c.seen / c.all : 0;
  let h = '<div class="info-top"><button class="round" data-act="close" aria-label="Back">' + ic('left') + '</button><h1>Learn the app</h1></div><div class="info-body set">';
  h += '<div class="box learnhead"><div class="lring" style="--p:' + Math.round(pct * 100) + '" aria-hidden="true"><b>' + c.seen + '</b></div><div><b>' + c.seen + ' of ' + c.all + ' tips seen</b><span>Short tours for every part. ' + (WEB ? 'His app has' : 'Her app has') + ' the same ones.</span></div></div>';
  h += '<div class="row two"><button class="btn gold" data-act="lresume">' + (c.seen ? 'Resume the tour' : 'Start the tour') + '</button><button class="btn glass" data-act="lstart">Start over</button></div>';
  h += '<div class="sgroup parts">' + PARTS.map(p => { const L = partTips(p), n = L.filter(t => S.tips.seen[t.id]).length, done = L.length && n === L.length;
    return '<button class="lpart" data-act="lpart" data-k="' + p[0] + '">' + ic(p[2]) + '<span class="sx"><b>' + esc(p[1]) + '</b><i class="lbar"><i style="width:' + (L.length ? Math.round(n / L.length * 100) : 0) + '%"></i></i></span><span class="sv">' + (done ? ic('check', 'ok') : n + ' of ' + L.length) + '</span></button>'; }).join('') + '</div>';
  h += '<div class="sgroup">' + swrow('tips', 'Tips when something is new', 'The first time a feature matters, its tip shows once. The ? at the top of a screen plays its tips any time.', S.tips.on) + '</div></div>';
  return h;
};
// a part's screen: go there and let the tour show what's on it (Resume keeps what's been seen; a part's own row shows its tips again)
const goPart = k => {
  S.tips.on = true; saveTips(); H.length = 0; tourNap = null; closeSheet();
  if (k === 'now') { go('today'); scrollTo(0, 0); }
  else if (k === 'find') go('explore');
  else if (k === 'week') go('plan');
  else if (k === 'ideas') go('ideas');
  else if (k === 'event') { go('today'); const r = live().find(x => !x.deal) ?? S.events[0]; if (r) openSheet(r.id); else toast('Its tips show on the first event you open'); }
  else if (k === 'outing') { const pl = WEB ? null : outingNow(); go('today'); if (pl) openOuting(pl.id); else toast('These show on your next outing day'); }
  else if (k === 'settings') { go('today'); openInfo(); }
  maybeTour();
};
const playPart = k => { const p = PARTS.find(x => x[0] === k); if (!p) return; for (const t of partTips(p)) delete S.tips.seen[t.id]; goPart(k); };
const SET_ACTS = {
  look: b => { S.prefs.look = b.dataset.k; store.set('prefs', S.prefs); applyLook(); paint(); toWidget(); },
  clock: b => { S.prefs.clock = b.dataset.k; store.set('prefs', S.prefs); applyClock(); crowds.clear(); paint(); toWidget(); toNudges(); },
  lockclock: () => { try { A?.system?.('wallpaper'); } catch {} },
  wallset: () => { try { A?.setWallpaper ? A.setWallpaper() : A?.system?.('wallpaper'); } catch {} },   // 2.2: Android's own preview, with Set wallpaper
  learn: () => { remember(); S.info = 'learn'; paintSheet(); PANEL.scrollTop = 0; maybeTour(); },
  lresume: () => { const p = PARTS.find(x => partTips(x).some(t => !S.tips.seen[t.id])); if (p) goPart(p[0]); else toast('You’ve seen every tip'); },
  lstart: () => { S.tips = { on: true, seen: {} }; saveTips(); H.length = 0; closeSheet(); go('today'); scrollTo(0, 0); maybeTour(); },
  lpart: b => playPart(b.dataset.k),
  offnudge: () => { S.prefs.offNudge = S.prefs.offNudge === false; store.set('prefs', S.prefs); paint(); toWidget(); },
  wsky: () => { S.prefs.wsky = S.prefs.wsky === false; store.set('prefs', S.prefs); paint(); toWidget(); },   // 2.5
  kidset: () => { H.length = 0; closeSheet(); go('today'); S.mode = { d: S.sel ?? today(), m: 'kid' }; S.kidEdit = true; S.kd = null; paint(); setTimeout(() => $('.kidset')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 60); },
};
