'use strict';
// Lexington Family Events 3.0: Settings, each thing on its own short page, and Learn the app.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (core.js first, shell.js last).

// SETTINGS opens from the round button at the top of Now (S.info = true). It's rows of words: what it is, what it's set to, and a tap
// for the rest. Learn the app is S.info = 'learn'
const ago = ms => (ms ? cap(agoWords(ms)) : 'Not yet');
const timeOpt = (v, l, on) => '<option value="' + v + '"' + (on ? ' selected' : '') + '>' + esc(l) + '</option>', timesOpt = (a, b, on, step = 30) => Array.from({ length: (b - a) / step + 1 }, (_, i) => a + i * step).map(m => timeOpt(m, D.hm(m), m === on)).join('');
const settingsView = () => {
  const paired = !!(P?.ready && P.paired()) && others().length > 0, nm = askName() || herName(), kid = S.prefs.kid, m = WEB ? {} : mailNow(), tp = tipCount(), t = today(), wd = Object.keys(S.cal?.work ?? {}).map(Number).filter(d => d >= t).length, yr = WEB ? 0 : yearList().length;
  const R = (h, p, act, v = '', d = null) => U.row(h, p, { act, v: v === '' ? '' : esc(String(v)), d }), bad = Object.keys(S.health).map(srcLabel).filter(Boolean), cal = S.calState === 'granted';
  let h = '<div class="in" style="margin-top:22px" id="looks"><p class="lab">Look</p>' + U.seg(LOOKS.map(([k, n]) => [k, n]), lookNow(), 'look', { key: 'k', label: 'Look' }) + '</div>';
  h += U.sec('Your family', U.rows([
    WEB ? '' : R(esc(kidName() || 'Your little one'), kid ? 'Birthday, nap and daycare' : 'Name, birthday, nap and daycare', 'kidopen'),
    WEB ? '' : R(esc(cap(hers())) + ' work days', S.prefs.shift ? 'Entries that start with “' + esc(S.prefs.shift) + '”' : 'Found in your calendar', S.prefs.shift ? 'works' : cal ? 'shiftfind' : 'askcal', S.prefs.shift ? wd : 'Not marked'),
    WEB ? '' : R('Your calendar', cal ? 'Plans you say yes to go in it' : 'To see what fits your day', cal ? 'calpick' : 'askcal', cal ? (calWrite() && String(A.calName?.() ?? '').split('@')[0]) || 'Connected' : 'Not connected'),
    WEB ? '' : R('Home', 'So the minutes to everything are yours', 'homeset', homeName() || 'Downtown'),
    P ? R(nm ? esc(nm) + '’s phone' : WEB ? 'His phone' : 'Her phone', 'Share picks and answers', 'pairs', paired ? 'Linked' : 'Not linked') : '']));
  h += U.sec('The app', U.rows([
    WEB ? '' : R('Event sources', esc(srcSummary()), 'srcs', 2 + S.srcs.length),
    WEB ? '' : R('Your apps', 'Directions, email and calendar', 'apps', wtapWord(wtapsNow(), 'gps') === 'The usual' ? 'Google Maps' : wtapWord(wtapsNow(), 'gps')),
    R('Tips and nudges', WEB ? 'What’s new, a tip at a time' : 'What’s new, and empty days off', 'nudges', S.tips.on ? 'On' : 'Off'),
    R('Time and units', '', 'times', (clock24() ? '24-hour' : '12-hour') + ', °' + (S.prefs.unit === 'C' ? 'C' : 'F')),
    WEB || locState() === 'none' ? '' : R('Location', 'Only during a planned outing', 'locp', locState() === 'granted' ? 'On' : 'Off')]));
  if (!WEB) h += U.sec('Home screen', U.rows([R('The widget', 'What each spot opens, and its sky', 'wtaps'), R('The widget’s email', m.on ? 'Your newest ' + nw(m.n ?? 3) + ', covered' : 'Your newest emails, under a cover', 'mailset', m.on ? 'On' : 'Off'), R('Moving wallpaper', 'The farm sky, for the lock screen', 'wallset', 'Set it')]));
  h += U.sec('Help and records', U.rows([R('Learn the app', '', 'learn', tp.seen + ' of ' + tp.all), WEB ? '' : R('Our year', 'Outings, notes and photos', 'year', yr || ''), WEB || !undoList().length ? '' : R('Changed your mind?', 'The way back from everything', 'undo'), R('What the app knows', 'All of it, and how to clear it', 'knows'), WEB ? '' : R('Two-minute setup', 'Calendar, her shifts, the nap', 'setup', S.prefs.setup === 'done' ? 'Done' : ''), R('About the app', 'Sources, and how crowds are guessed', 'about', String(A?.version?.() ?? 'web'))]));
  h += U.sec('Up to date', '<p class="para">' + U.B(S.events.length + ' events,') + ' six weeks ahead. ' + (WEB ? 'They come from ' + esc(theirs()) + ' phone each time it opens the app' + (S.feedAt ? ', last ' + esc(agoWords(S.feedAt)) : '') + '.' : bad.length ? U.N(esc(andList(bad)) + (bad.length === 1 ? ' isn’t' : ' aren’t') + ' answering,') + ' so you’re seeing what ' + (bad.length === 1 ? 'it' : 'they') + ' had last.' : 'Lex Fun 4 Kids, the library' + (S.srcs.length ? ', ' + (S.srcs.length === 1 ? 'your own source' : 'your own sources') : '') + ' and the forecast are all working.') + '</p><div class="acts">' + U.sm('Refresh', 'refresh', null, { i: 'refresh' }) + '</div>', esc(S.loading ? 'Looking now' : ago(S.at)));
  return U.plain('Settings', h, {});
};
// THE LITTLE ONE: name, birth month, nap, bedtime and daycare. Kept locked on this phone (Vault.java), never backed up or sent
const kidForm = nap => {
  const k = S.prefs.kid ?? {}, c = k.care ?? {}, y = D.partsOf(today()).year, born = /^\d{4}-\d{2}$/.test(k.born ?? '') ? k.born : y + '-01', [a, b] = S.prefs.nap ?? [750, 870]; S.kd ??= new Set(c.days ?? []);
  return U.inp('Name', '<input id="kname" class="opt" maxlength="24" autocomplete="off" value="' + esc(k.name ?? '') + '" placeholder="First name">') +
    U.inp('Born', '<span class="pair"><select id="kmon" aria-label="Birth month">' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, i) => timeOpt(String(i + 1).padStart(2, '0'), m, +born.slice(5) === i + 1)).join('') + '</select><select id="kyear" aria-label="Birth year">' + Array.from({ length: 6 }, (_, i) => y - i).map(v => timeOpt(v, v, +born.slice(0, 4) === v)).join('') + '</select></span>') +
    (nap ? U.inp('Nap', '<span class="pair"><input id="su-nap0" type="time" step="900" value="' + hhmm(a) + '" aria-label="Nap starts"><i>to</i><input id="su-nap1" type="time" step="900" value="' + hhmm(b) + '" aria-label="Nap ends"></span>') + U.inp('Bedtime', '<input id="su-bed" type="time" step="900" value="' + hhmm(BED()) + '" aria-label="Bedtime">') : '') +
    '<p class="lab">Daycare days</p><div class="chs">' + [[1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri']].map(([w, l]) => U.ch(l, 'kday', { w }, { on: S.kd.has(w) })).join('') + '</div><div style="margin-top:8px">' +
    U.inp('Hours', '<span class="pair"><select id="kfrom" aria-label="Daycare starts">' + timesOpt(360, 720, c.from ?? 480) + '</select><i>to</i><select id="kto" aria-label="Daycare ends">' + timesOpt(720, 1140, c.to ?? 1020) + '</select></span>') + '</div>';
};
const kidLock = () => '<div style="margin-top:28px">' + U.note('This stays on your phone, locked. It’s never backed up or sent, not even to ' + esc(hers()) + ' phone.', 'lock') + '</div>';
const kidView = () => U.plain(esc(kidName() || 'Your little one'), '<div class="in" style="margin-top:24px">' + kidForm(true) + kidLock() + '</div>', { say: 'So the app knows what fits, and when the nap is.', b: U.gold('Save', 'kidsave', null, { i: 'check' }) });
const timeIn = id => { const x = /^(\d\d):(\d\d)/.exec($('#' + id)?.value ?? ''); return x ? +x[1] * 60 + +x[2] : null; };
const kidRead = () => {
  const v = id => $('#' + id)?.value ?? '', a = timeIn('su-nap0'), b = timeIn('su-nap1'), bd = timeIn('su-bed');
  if ($('#kname') && (v('kname').trim() || S.prefs.kid || S.kd?.size)) S.prefs.kid = { name: v('kname').trim().slice(0, 24), born: v('kyear') + '-' + v('kmon'), care: { days: [...(S.kd ?? [])].sort(), from: +v('kfrom') || 480, to: +v('kto') || 1020 } };
  if (a != null && b != null && b - a >= 30 && b - a <= 240) S.prefs.nap = [a, b]; if (bd != null && bd >= 960 && bd <= 1410) S.prefs.bed = bd;
  store.set('prefs', S.prefs); S.kd = null; fresh(); paint(); toWidget(); toNudges();
};
// the short pages
const timesView = () => U.plain('Time and units', '<div class="in" style="margin-top:22px"><p class="lab">Time</p>' + U.seg(CLOCKS.map(([k, n]) => [k, n, k === 'auto' ? 'Now ' + (phone24() ? '17:10' : '5:10 PM') : k === '24' ? '17:10' : '5:10 PM']), clockMode(), 'clock', { key: 'k', tall: true, label: 'Time' }) + '<p class="lab">Temperature</p>' + U.seg([['F', '°F'], ['C', '°C']], S.prefs.unit === 'C' ? 'C' : 'F', 'unit', { key: 'u', label: 'Temperature' }) + '</div><div class="in" style="margin-top:34px">' + (WEB ? '<p class="para">The big clock on your Lock Screen is the iPhone’s own: press and hold the Lock Screen, then Customize.</p>' : U.row('The lock screen’s clock', 'The phone’s own. One line or two: Wallpaper and style, Lock screen, Clock, Size', { act: 'lockclock' })) + '</div>', { say: 'Everywhere the app shows a time, and on the widget.' });
const nudgesView = () => U.plain('Tips and nudges', '<div class="in" style="margin-top:28px">' + U.rows([U.row('Tips when something is new', 'Each shows once. The ? at the top of a page plays them any time', { r: U.sw(S.tips.on, 'tips', null, 'Tips when something is new') }), WEB ? '' : U.row(esc(cap(hers())) + ' days off', 'On the widget, while one has nothing planned', { r: U.sw(S.prefs.offNudge !== false, 'offnudge', null, 'Days off with nothing planned') }), WEB ? '' : nudgeRow()]) + '</div>' + (WEB ? '' : '<div class="in" style="margin-top:28px">' + U.note('A short brief at 8 in the morning when something needs you, and “Leave in 15 minutes” on an outing’s day. Two a day at most, never at night.', 'bell') + '</div>'), { say: 'Quiet by default.' });
const APPK = [['gps', 'Directions', 'We’re leaving, Directions and parking'], ['mail', 'Email', 'The widget’s emails'], ['date', 'Calendar', 'The widget’s date'], ['clock', 'Clock', 'The widget’s time'], ['wx', 'Weather', 'The widget’s weather']];
const appNow = k => { const w = wtapWord(wtapsNow(), k); return w === 'The usual' ? WSPOT.find(x => x[0] === k)?.[5] ?? w : w; };
const appsView = () => U.plain('Your apps', '<div class="in" style="margin-top:28px">' + U.rows(APPK.map(([k, h, p]) => U.row(h, p, { act: 'wtapfor', d: { k }, v: esc(appNow(k)) }))) + '</div>', { say: 'What each thing opens in.' });
const aboutView = () => U.plain('About the app', '<div class="in" style="margin-top:28px"><p class="para">Made for one family in Lexington, Kentucky.</p></div>' +
  U.sec('Where it comes from', [['Events', 'Lex Fun 4 Kids and the library' + (S.srcs.length ? ', and ' + (S.srcs.length === 1 ? 'one' : nw(S.srcs.length)) + ' you added' : '')], ['Forecast', 'Open-Meteo'], ['Places', 'Wikipedia'], ['Map', '© OpenStreetMap contributors, drawn with Leaflet'], ['Ideas', 'Each place’s own site, checked December 2026'], ['School days', 'Fayette County Public Schools, 2026–27']].map(([a, b]) => U.inp(a, '<b class="long">' + esc(b) + '</b>')).join('') + '<p class="s" style="margin-top:16px">School breaks follow the district’s published calendar. Snow days can move the end of the year.</p>') +
  U.sec('How crowds are guessed', '<p class="para">Nobody publishes how many come, so it adds up what usually moves crowds: weekends and the hour, school breaks and holidays, the weather, free entry, sign-up limits, and whether something runs once or for weeks. What you say after an outing moves it, too.</p>') +
  U.sec('Up to date', [['Events', ago(S.at)], ...(WEB ? [] : Object.entries(SRCNAME).map(([k, n]) => { const b = S.health[k]; return [n, !b ? 'Working' : (b.why === 'form' ? 'Its page changed, ' : 'No answer, ') + agoWords(b.bad), b ? 'n' : '']; })), ['Forecast', ago(S.wxAt)], ['Version', A?.version?.() ?? 'web']].map(([a, b, c]) => U.inp(esc(a), '<b class="' + (c ?? '') + '">' + esc(b) + '</b>')).join('')), {});
PANELS.loc = () => { const s = locState(); return U.hd('Location') + '<p class="para" style="margin-top:-6px">' + (s === 'granted' ? U.Y('It’s on.') + ' Used only during a planned outing, to ask how it went once you’ve left. It never leaves the phone.' : 'With location “all the time”, the app asks how an outing went once you’ve left it, and only then. It never leaves the phone.') + '</p><div class="foot">' + (s === 'granted' ? U.btn('Close', 'pnlx', null, { c: 'full' }) : U.btn('Not now', 'pnlx') + U.gold(s === 'blocked' ? 'Open settings' : s === 'fg' ? 'Allow all the time' : 'Allow location', 'locon')) + '</div>'; };

// LEARN THE APP: the tour in parts, each with how many of its tips have been seen. Resume plays the first part with unseen tips; a part's
// row plays just that part (its tips show again); Start over clears them all. Each tip still shows only where its feature is on screen
const PARTS = [
  ['now', 'Now', 'sun', ['today']],
  ['find', 'Find', 'search', ['explore']],
  ['week', 'Our week, and Plan the week', 'calendar', ['plan', 'plans', 'checkin', 'offdays', 'decide']],
  ['ideas', 'Ideas', 'ideas', ['ideas', 'idea']],
  ['event', 'An event page', 'star', ['event']],
  ['outing', 'Outing day, and How was it', 'car', ['outing', 'rate']],
  ['settings', 'Settings and these tips', 'adjust', ['settings', 'learn', 'wtaps', 'year', 'srcs', 'nudges']],
];
const partTips = p => TIPS.filter(t => tipOK(t) && p[3].includes(t.s));
const tipCount = () => { const all = PARTS.flatMap(partTips); return { all: all.length, seen: all.filter(t => S.tips.seen[t.id]).length }; };
const learnView = () => {
  const c = tipCount();
  return U.plain('Learn the app', '<div class="in" id="parts" style="margin-top:30px"><div class="rows" style="gap:22px">' + PARTS.map(p => { const L = partTips(p), n = L.filter(t => S.tips.seen[t.id]).length; return !L.length ? '' : '<button class="row part"' + U.act('lpart', { k: p[0] }) + ' aria-label="' + esc(p[1] + ', ' + n + ' of ' + L.length + ' tips seen. Play them') + '"><div><span class="hrow" style="justify-content:space-between"><h3>' + esc(p[1]) + '</h3><span class="s">' + (n === L.length ? 'Seen' : n + ' of ' + L.length) + '</span></span><span class="prg"><i style="width:' + Math.round(n / L.length * 100) + '%"></i></span></div></button>'; }).join('') + '</div></div><div class="in" style="margin-top:36px">' + U.row('Tips when something is new', 'Each shows once. The ? plays them any time.', { r: U.sw(S.tips.on, 'tips', null, 'Tips when something is new') }) + '</div>',
    { say: U.B(c.seen + ' of ' + c.all + ' tips seen,') + ' in short tours.', b: U.btn('Start over', 'lstart') + U.gold(c.seen && c.seen < c.all ? 'Go on with it' : 'Start the tour', c.seen === c.all ? 'lstart' : 'lresume') });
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
  tourAll = true; maybeTour();
};
const playPart = k => { const p = PARTS.find(x => x[0] === k); if (!p) return; for (const t of partTips(p)) delete S.tips.seen[t.id]; goPart(k); };
const SET_ACTS = {
  look: b => { S.prefs.look = b.dataset.k; store.set('prefs', S.prefs); applyLook(); paint(); toWidget(); },
  clock: b => { S.prefs.clock = b.dataset.k; store.set('prefs', S.prefs); applyClock(); crowds.clear(); paint(); toWidget(); toNudges(); },
  lockclock: () => { try { A?.system?.('wallpaper'); } catch {} },
  wallset: () => { try { A?.setWallpaper ? A.setWallpaper() : A?.system?.('wallpaper'); } catch {} },   // 2.2: Android's own preview, with Set wallpaper
  learn: () => openPage('learn'), times: () => openPage('times'), nudges: () => openPage('nudges'), apps: () => openPage('apps'), about: () => openPage('about'), locp: () => openPnl('loc'),
  lresume: () => { const p = PARTS.find(x => partTips(x).some(t => !S.tips.seen[t.id])); if (p) goPart(p[0]); else toast('You’ve seen every tip'); },
  lstart: () => { S.tips = { on: true, seen: {} }; saveTips(); H.length = 0; closeSheet(); go('today'); scrollTo(0, 0); tourAll = true; maybeTour(); },
  lpart: b => playPart(b.dataset.k),
  offnudge: () => { S.prefs.offNudge = S.prefs.offNudge === false; store.set('prefs', S.prefs); paint(); toWidget(); },
  wsky: () => { S.prefs.wsky = S.prefs.wsky === false; store.set('prefs', S.prefs); paint(); toWidget(); },   // 2.5
  // the little one's page: from Settings, and from who's going
  kidset: () => { S.kd = null; closePnl(); openPage('kid'); }, kidopen: () => { S.kd = null; closePnl(); openPage('kid'); },
  kday: b => { const w = +b.dataset.w; S.kd ??= new Set(); S.kd.has(w) ? S.kd.delete(w) : S.kd.add(w); b.classList.toggle('on', S.kd.has(w)); b.setAttribute('aria-pressed', S.kd.has(w)); },
  kidsave: () => { kidRead(); toast('Saved on this phone, locked'); back(); },
};
