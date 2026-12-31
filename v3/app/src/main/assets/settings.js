'use strict';
// Lexington Family Events 3.5: Learn the app (a line of seven tours), Ask it (How do I), Show me, About, and the form the setup asks with.
// Settings itself is options.js.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).

const ago = ms => (ms ? cap(agoWords(ms)) : 'Not yet');
const timeOpt = (v, l, on) => '<option value="' + v + '"' + (on ? ' selected' : '') + '>' + esc(l) + '</option>';
// times from a to b, every 15 minutes; the one that's set is always there and chosen, even off the steps (3.2.1: a setup run again kept
// the first one, 6:00 AM or noon, over his own)
const timesOpt = (a, b, on, step = 15) => { const L = Array.from({ length: Math.floor((b - a) / step) + 1 }, (_, i) => a + i * step); if (Number.isFinite(on) && !L.includes(on)) { L.push(on); L.sort((x, y) => x - y); } return L.map(m => timeOpt(m, D.hm(m), m === on)).join(''); };
// THE LITTLE ONE, in the setup: name, birth month and daycare. Kept locked on this phone (Vault.java), never backed up or sent
const kidForm = () => {
  const k = S.prefs.kid ?? {}, c = k.care ?? {}, y = D.partsOf(today()).year, born = /^\d{4}-\d{2}$/.test(k.born ?? '') ? k.born : y + '-01', by = +born.slice(0, 4); S.kd ??= new Set(c.days ?? []);
  const years = [...new Set([...Array.from({ length: 12 }, (_, i) => y - i), by])].sort((p, q) => q - p);   // twelve years back, and his own year whatever it is
  return U.inp('Name', '<input id="kname" class="opt" maxlength="24" autocomplete="off" value="' + esc(k.name ?? '') + '" placeholder="First name">') +
    U.inp('Born', '<span class="pair"><select id="kmon" aria-label="Birth month">' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, i) => timeOpt(String(i + 1).padStart(2, '0'), m, +born.slice(5) === i + 1)).join('') + '</select><select id="kyear" aria-label="Birth year">' + years.map(v => timeOpt(v, v, v === by)).join('') + '</select></span>') +
    '<p class="lab">Daycare days</p><div class="chs">' + [[1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri']].map(([w, l]) => U.ch(l, 'kday', { w }, { on: S.kd.has(w) })).join('') + '</div><div style="margin-top:8px">' +
    U.inp('Hours', '<span class="pair"><select id="kfrom" aria-label="Daycare starts">' + timesOpt(360, 720, c.from ?? 480) + '</select><i>to</i><select id="kto" aria-label="Daycare ends">' + timesOpt(720, 1140, c.to ?? 1020) + '</select></span>') + '</div>';
};
const timeIn = id => { const x = /^(\d\d):(\d\d)/.exec($('#' + id)?.value ?? ''); return x ? +x[1] * 60 + +x[2] : null; };
const kidRead = () => {
  const v = id => $('#' + id)?.value ?? '', a = timeIn('su-nap0'), b = timeIn('su-nap1'), bd = timeIn('su-bed');
  if ($('#kname') && (v('kname').trim() || S.prefs.kid || S.kd?.size)) S.prefs.kid = { name: v('kname').trim().slice(0, 24), born: v('kyear') + '-' + v('kmon'), care: { days: [...(S.kd ?? [])].sort(), from: +v('kfrom') || 480, to: +v('kto') || 1020 } };
  if (a != null && b != null && b - a >= 30 && b - a <= 240) S.prefs.nap = [a, b]; if (bd != null && bd >= 960 && bd <= 1410) S.prefs.bed = bd;
  store.set('prefs', S.prefs); S.kd = null; fresh(); paint(); toWidget(); toNudges();
};
const appNow = k => { const w = wtapWord(wtapsNow(), k); return w === 'The usual' ? WSPOT.find(x => x[0] === k)?.[5] ?? w : w; };
const aboutView = () => U.plain('About the app', '<div class="in" style="margin-top:28px"><p class="para">Made for one family in Lexington, Kentucky.</p></div>' +
  U.sec('Where it comes from', [['Events', 'Lex Fun 4 Kids and the library' + (S.srcs.length ? ', and ' + (S.srcs.length === 1 ? 'one' : nw(S.srcs.length)) + ' you added' : '')], ['Forecast', 'Open-Meteo'], ['Places', 'Wikipedia'], ['Map', '© OpenStreetMap contributors, drawn with Leaflet'], ['Ideas', 'Each place’s own site, checked December 2026'], ['School days', 'Fayette County Public Schools, 2026–27']].map(([a, b]) => U.inp(a, '<b class="long">' + esc(b) + '</b>')).join('') + '<p class="s" style="margin-top:16px">School breaks follow the district’s published calendar. Snow days can move the end of the year.</p>') +
  U.sec('How crowds are guessed', '<p class="para">Nobody publishes how many come, so it adds up what usually moves crowds: weekends and the hour, school breaks and holidays, the weather, free entry, sign-up limits, and whether something runs once or for weeks. What you say after an outing moves it, too.</p>') +
  U.sec('Up to date', [['Events', ago(S.at)], ...(WEB ? [] : Object.entries(SRCNAME).map(([k, n]) => { const b = S.health[k]; return [n, !b ? 'Working' : (b.why === 'form' ? 'Its page changed, ' : 'No answer, ') + agoWords(b.bad), b ? 'n' : '']; })), ['Forecast', ago(S.wxAt)], ['Version', A?.version?.() ?? 'web']].map(([a, b, c]) => U.inp(esc(a), '<b class="' + (c ?? '') + '">' + esc(b) + '</b>')).join('')) +
  '<div class="in" style="margin-top:20px">' + U.rows([U.row('How it started', esc(startSay()), { act: 'started' })]) + '</div>' +
  (m => m.length ? U.sec('Asked, with no answer yet', '<p class="s" style="margin:-10px 0 16px">From How do I. Tell Claude, and the next version can answer them.</p>' + U.rows(m.map(q => U.inp('“' + esc(q) + '”', ''))) + '<p class="links" style="margin-top:16px !important">' + U.a('Clear them', 'howforget') + '</p>') : '')(store.get('howmiss', [])), {});
// 3.8: HOW IT STARTED (boot.js, Starts.java): About says the last start in a few words; its page has the last starts, the errors after them
// and what the phone saw, and Copy for Claude (the version, the phone's Android, those records: step names, times and messages, nothing of his)
const startSay = () => { const s = BOOT.log().starts.at(-1), f = s?.fail?.[0]; return !s ? 'Nothing written down yet' : f ? 'Last start had a problem: ' + f.step + ': ' + f.msg : s.ms != null ? 'Started in ' + (s.ms / 1000).toFixed(1) + ' seconds' : 'Still starting'; };
const startWhen = ms => { const d = D.dayOf(ms), t = today(); return (d === t ? 'Today' : d === t - 1 ? 'Yesterday' : shortDay(d)) + ', ' + D.hm(D.clockOf(ms)); };
const STARTFROM = { icon: 'the app icon', widget: 'the widget', notification: 'a notification', countdown: 'the countdown', shortcut: 'a shortcut', share: 'Share', link: 'a link', calendar: 'the calendar', again: 'Start again', back: 'Android, again', other: 'elsewhere' };
const startedView = () => {
  const L = BOOT.log(), ph = BOOT.phone(), s1 = ms => (ms / 1000).toFixed(1) + ' s', row = (h, L0) => U.row(esc(h), esc(L0.filter(Boolean).join('. ')));
  const gone = g => (g.crash ? 'Its page crashed' : 'Android took its page back') + (g.free != null ? ' (' + g.free + ' of ' + g.total + ' MB free' + (g.low ? ', low' : '') + ')' : '');
  // a start whose ready the WebView didn't save in time (boot.js, before): the phone's own record of its screen says (the last one made before it)
  const scr = ph?.screens ?? [], sawIt = s => [...scr].reverse().find(x => x.at <= s.at + 1000 && s.at - x.at < 120000)?.ready;
  const starts = [...L.starts].reverse().map(s => row(startWhen(s.at), [s.ms != null ? 'Ready in ' + s1(s.ms) : s === L.starts.at(-1) ? 'Still starting' : sawIt(s) != null ? 'Ready after ' + s1(sawIt(s)) : 'Didn’t get to ready', ...(s.slow ?? []).map(([n, ms]) => n + ' took ' + s1(ms)), ...(s.fail ?? []).map(f => f.step + ': ' + f.msg)]));
  const errs = [...L.errors].reverse().map(e => row(startWhen(e.at) + (e.bg ? ', the widget’s refresh' : ''), [e.step + ': ' + e.msg + (e.n > 1 ? ' (' + nw(e.n) + ' times)' : '')]));
  const saw = !ph ? [] : [...[...(ph.screens ?? [])].reverse().map(x => row(startWhen(x.at), ['Opened from ' + (STARTFROM[x.from] ?? 'elsewhere'), x.ready != null ? 'Ready after ' + s1(x.ready) : 'Never ready', x.late ? 'Not ready after 20 s' : '', x.unresp != null ? 'Its page stopped answering' : '', x.box != null ? 'The trouble message showed' : '', ...(x.gone ?? []).map(gone), x.closed ? 'The app closed' : ''])),
    ...(ph.bg ?? []).map(g => row(startWhen(g.at) + ', the widget’s refresh', [gone(g)])), ...[...(ph.crashes ?? [])].reverse().map(c => row(startWhen(c.at) + ', the app crashed', [String(c.stack ?? '').split('\n')[0]])),
    ...(ph.exits ?? []).map(x => row(startWhen(x.at) + ', Android ended it', [cap(x.why) + (x.say ? ': ' + x.say : '')]))];
  return U.plain('How it started', '<div style="height:12px"></div>' + U.sec('The last starts', U.rows(starts.length ? starts : [U.row('Nothing yet', '')])) + (errs.length ? U.sec('Errors after starting', U.rows(errs)) : '') + (saw.length ? U.sec('What the phone saw', U.rows(saw)) : '') +
    '<p class="in lnks">' + U.a('Clear these', 'startclear') + '</p>', { say: esc(startSay() + '.' + (BOOT.before() ? ' The start before didn’t get to ready.' : '')), b: U.gold('Copy for Claude', 'startcopy', null, { i: 'copy' }) });
};
PANELS.loc = () => { const s = locState(); return U.hd('Location') + '<p class="para" style="margin-top:-6px">' + (s === 'granted' ? U.Y('It’s on.') + ' Used only during a planned outing, to ask how it went once you’ve left. It never leaves the phone.' : 'With location “all the time”, the app asks how an outing went once you’ve left it, and only then. It never leaves the phone.') + '</p><div class="foot">' + (s === 'granted' ? U.btn('Close', 'pnlx', null, { c: 'full' }) : U.btn('Not now', 'pnlx') + U.gold(s === 'blocked' ? 'Open settings' : s === 'fg' ? 'Allow all the time' : 'Allow location', 'locon')) + '</div>'; };

// LEARN THE APP, AS A LINE (3.5): seven short tours, each the tips of one page, played right there. Where he stopped is kept (S.tips.at =
// [part, tip]), so Go on starts at that tip, even after the app was closed; a tour played to its end, or skipped, moves him on to the next.
// The tips of the other pages come by themselves the first time each one opens, and the ? plays any page's
const PARTS = [
  ['now', 'Now', 'sun', ['today'], 'The hill, and the one good answer'],
  ['find', 'Find', 'search', ['explore'], 'Say it, or tap a word'],
  ['week', 'Our week', 'calendar', ['plan', 'month', 'plans', 'checkin', 'decide'], 'Each day, the month, and what to book'],
  ['ideas', 'Ideas', 'ideas', ['ideas', 'idea'], 'The road from home'],
  ['event', 'An event’s page', 'star', ['event'], 'How to read the line'],
  ['outing', 'Outing day', 'car', ['outing', 'rate'], 'Packing to parking to home'],
  ['settings', 'Settings', 'adjust', ['settings', 'kid', 'her', 'you', 'notif', 'look', 'learn', 'wtaps', 'year', 'srcs', 'knows'], 'And this page'],
];
const partTips = p => TIPS.filter(t => tipOK(t) && t.s === p[3][0]), partOn = () => PARTS.filter(p => partTips(p).length);
const partNew = p => partTips(p).some(t => !S.tips.seen[t.id]);
// you're here: where he stopped, or the first tour with a tip he hasn't seen. null: all done
const partHere = () => { const at = S.tips.at, P = partOn(); if (at?.[0] === 'done') return null; if (at && P.some(p => p[0] === at[0])) return at[0]; return P.find(partNew)?.[0] ?? null; };
const partDone = k => { if (k !== partHere()) return; const P = partOn(), nx = P.slice(P.findIndex(p => p[0] === k) + 1).find(partNew); S.tips.at = [nx?.[0] ?? 'done', null]; saveTips(); };
const tipsSay = n => cap(plur(n, 'tip')) + ', ' + (n <= 4 ? 'under a minute' : n <= 8 ? 'about a minute' : 'about two minutes') + '.';
const learnView = () => {
  const P = partOn(), n = P.length, k0 = partHere(), hi = k0 ? P.findIndex(p => p[0] === k0) : n, on = !!(k0 && S.tips.at?.[0] === k0 && S.tips.at[1]);
  const g = skyHead('Learn the app', esc(cap(nw(n)) + ' short tours.') + (hi === n ? ' ' + U.Y('All done.') : hi ? ' ' + esc(cap(nw(hi)) + (hi === 1 ? ' is' : ' are') + ' done.') : ''), {
    scale: [0, Math.max(1, n - 1)], pts: P.map((p, i) => [i, i < hi ? 'ink' : 'gh']), at: hi < n ? hi : null,
    marks: hi === n ? [[0, P[0][1], 'l', '', 3], [n - 1, 'All done', 'r', '', 9]] : [...(hi ? [[0, P[0][1], 'l', '', 3]] : []), [hi, 'You’re here', !hi ? 'l' : hi === n - 1 ? 'r' : 'c', '', 9], ...(hi < n - 1 ? [[n - 1, 'Done', 'r', '', 3]] : [])] });
  const L = P.map((p, i) => { const st = i < hi ? 'done' : i === hi ? 'here' : 'next', w = st === 'done' ? 'Again' : st === 'here' && on ? 'Go on' : 'Start';   // done ones fold up to their name
    return { i: st === 'done' ? 'check' : st === 'here' ? 'here' : 'ring', h: esc(p[1]), p: st === 'done' ? '' : st === 'here' ? esc(tipsSay(partTips(p).length)) : esc(p[4] + '.'), c: st === 'done' ? 'past' : '', open: ['lpart', { k: p[0] }], label: p[1] + '. ' + w, x: st === 'here' ? '<div class="acts">' + U.sm(w, 'lresume', null, { i: 'right' }) + '</div>' : '' }; });
  return U.page([g.html, '<div id="parts" style="margin-top:24px">' + U.line(endLast(L)) + '</div><div class="in" style="margin-top:30px">' + optRows(['tips', 'setup']) + '</div><p class="in lnks">' + U.a('Start over', 'lstart') + '</p>'],
    { art: g.art, bar: U.bar('<button class="fld fndb" data-act="howto">' + ic('search') + '<span>How do I…</span></button>') });
};
// a tour's page: go there and play its tips, from where he stopped (from: a tip's id). Back comes back here
const goPart = (k, from = null) => {
  const pl = k === 'outing' && !WEB ? outingNow() ?? upPlans().find(p => !p.maybe) : null, r = k === 'event' ? live().find(x => !x.deal) ?? S.events[0] : null;
  if (k === 'event' && !r) { toast('Its tips show on the first event you open'); return; } if (k === 'outing' && !pl) { toast('These show on your next outing day'); return; }
  S.tips.on = true; saveTips(); tourNap = null; closePnl(); if (tour) endTour(); remember();
  if (k === 'event') openSheet(r.id); else if (k === 'outing') { S.out = { id: pl.id }; openPage('outing', true); } else if (k === 'settings') openInfo();
  else { if (!SHEET.hidden) closeSheet(); go({ now: 'today', find: 'explore', week: 'plan', ideas: 'ideas' }[k] ?? 'today'); scrollTo(0, 0); }
  tourAll = true; tourPart = { k, from }; maybeTour();
};
// a stop: the one you're on goes on from where you stopped; a done one plays again, a later one from its start (neither moves you on the line)
const playPart = k => goPart(k, k === partHere() && S.tips.at?.[0] === k ? S.tips.at[1] : null);

// ---------- ASK IT (3.5): "How do I…", answered in one sentence, and Show me puts a tip's ring on the real button. Matched right here, the way
// Find a setting is: the small words out, and each word has to start a word of the question (or its stem, without -s, -ed or -ing). All of
// them in one of its ways to ask it counts most.
// q: the ways to ask it, the first one its name; a: the answer; x: one more thing; go: where Show me opens (howGo); at: what it points at;
// no: what it waits for, when there's nothing to show it on yet. Without go, the answer is all there is
const HOWTO = [
  { q: ['see a page’s tips', 'tips', 'help', 'what does this do', 'explain this page'], a: 'Tap the ? at the top of any page.', x: 'It plays that page’s tips. Tap it again to stop.', go: 'today', at: '#view .qb' },
  { q: ['see how much of the day is left', 'the hill', 'the dial', 'time left today'], a: 'Tap the hill on Now.', x: 'It closes into a dial.', go: 'today', at: '#view .gr .hit' },
  { q: ['see another idea', 'something else', 'next idea', 'other ideas', 'swipe'], a: 'Swipe the picture on Now.', x: 'Each one fits the nap and the weather.', go: 'today', at: '#deck', no: 'when there’s an idea for today', w: 'his' },
  { q: ['plan something', 'plan it', 'add it to our plans', 'commit to it'], a: 'Tap Plan it, under an idea or on its page.', x: 'It goes in your plans and your calendar.', go: 'today', at: '#pkb .sp', no: 'when there’s an idea for today', w: 'his' },
  { q: ['say how it was', 'rate an outing', 'how was it', 'give it a score'], a: 'After an outing, Now asks How was it?', x: 'One drag, 1 to 10.', go: 'today', at: '#hrw', no: 'after your next outing', w: 'his' },
  { q: ['change who’s going', 'just me and the little one', 'who is coming', 'without her'], a: 'Tap who’s going, on Now.', x: 'What fits changes with it.', go: 'today', at: '#view [data-act=who]', w: 'his' },
  { q: ['make it an easy day', 'low on energy', 'tired', 'lazy day'], a: 'Tap Low energy, under Plan it on Now.', x: 'Now is a shorter day until tomorrow.', go: 'today', at: '#view .b3 [data-act=oneone]', w: 'his' },
  { q: ['change the low energy day', 'one idea at a time', 'countdown', 'low energy looks'], a: 'Settings, Look, A low-energy day.', x: 'A shorter day, One at a time or A countdown.', go: 'look', at: '#lowstyle', w: 'his' },
  { q: ['keep a day empty', 'keep today free', 'empty today', 'rest day', 'do nothing'], a: 'Tap Empty today, under Plan it on Now.', x: 'After 5 it’s about tomorrow. Tap it again to undo.', go: 'today', at: '#view .b3', w: 'his' },
  { q: ['change how now looks', 'home layout', 'the hill or the list', 'one screen', 'boxes', 'tidy', 'what home looks like'], a: 'Settings, Look, Home.', x: 'The hill, Tidy, One screen or Boxes.', go: 'look', at: '#homes', w: 'his' },
  { q: ['move the nap', 'the nap is wrong', 'nap later', 'nap earlier', 'skip the nap', 'nap today'], a: 'Press and hold the nap, on any page.', x: 'For just that day, or every day.', go: 'today', at: '#view .st.nap[data-hold], #view .hz[data-hold=nap]', no: 'once the nap is on the line', w: 'his' },
  { q: ['see everything this week', 'the whole week', 'best thing each day'], a: 'On Now, tap All, beside This week.', x: 'Or tap a day, and it opens right there.', go: 'today', at: '#view [data-act=allweek]' },
  { q: ['search for something', 'find something to do', 'look for', 'free tonight'], a: 'Tap Find, and say what you want.', x: '“Free tonight” and “quiet Saturday morning” both work.', go: 'explore', at: '#q' },
  { q: ['sort the list', 'by day', 'closest', 'nearest', 'by kind'], a: 'In Find, tap Best, Day, Near or Kind.', go: 'explore', at: '#fseg .seg' },
  { q: ['add an event from a link', 'add my own event', 'paste a link', 'a website', 'share a page'], a: 'Share the page to Family Events, or paste its link in Find.', x: 'It reads the date and the place.', go: 'explore', at: '#view [data-act=lkpaste]' },
  { q: ['find a place to go', 'places', 'a park', 'a playground', 'somewhere to go'], a: 'Open Ideas.', x: 'Places a family can go most days. Tap an underlined word to change it.', go: 'ideas', at: '#view .isay' },
  { q: ['see a map', 'map', 'near us', 'close by'], a: 'Tap the map, on Ideas.', go: 'ideas', at: '#view [data-act=ideamap]', w: 'his' },
  { q: ['see if a place is open', 'opening hours', 'is it open', 'closed today'], a: 'Open the place, then tap a day.', x: 'It says if it’s open, and when to go.', go: 'idea', at: '#panel .dts' },
  { q: ['plan the week', 'weekly check in'], a: 'Tap Plan the week, on Our week.', x: 'A few short steps.', go: 'plan', at: '#view [data-act=checkin]', w: 'his' },
  { q: ['plan a day', 'plan my saturday', 'plan the weekend', 'plan today', 'plan tomorrow', 'one outing', 'pick another day'], a: 'Tap Plan a day, on Now.', x: 'Tap a day at the top. Only what really works that day comes up.', go: 'today', at: '#view [data-act=mysat]', w: 'his' },   // 3.8: it was Plan my Saturday
  { q: ['pick something for us', 'pick for me', 'help me decide', 'what should we do'], a: 'On Our week, tap an open stretch.', x: 'Two good ideas, side by side.', go: 'plan', at: '#view [data-act=decide]', w: 'his' },
  { q: ['see what needs booking', 'book ahead', 'sign up', 'register', 'sold out'], a: 'Tap Book ahead, on Our week.', x: 'The soonest to run out comes first.', go: 'plan', at: '#view [data-act=bsortp]' },
  { q: ['see when we’re all free', 'family time', 'all of us free'], a: 'Our week shows it on her work days.', x: 'Drag the ends to change it.', go: 'plan', at: '#view .win', no: 'once her shifts are in your calendar', w: 'his' },
  { q: ['see what I saved', 'saved for later', 'starred', 'favorites', 'star something'], a: 'Tap Saved for later, on Our week.', x: 'The star on any event or place keeps it there.', go: 'plan', at: '#view [data-act=saved]' },
  { q: ['our month', 'the month', 'four weeks', 'the next few weeks', 'her work days', 'her shifts', 'her schedule', 'how far ahead'], a: 'Open Our week, then tap Month.', x: 'A calendar, a hill for each week, or only her days off. Dots mean her schedule isn’t out yet.', go: 'month', at: '#view .seg', w: 'his' },   // 3.11
  { q: ['see her days off', 'days off', 'her day off', 'ask for a day off'], a: 'Open Our week, tap Month, then Days off.', x: 'Plan one, or keep it free on purpose.', go: 'offdays', at: '#view [data-act=oplan]', no: 'once her shifts are in your calendar', w: 'his' },
  { q: ['add a plan', 'we’re invited', 'a party', 'a playdate', 'an invitation'], a: 'Tap Add a plan, on Now, on any day, or at the top of Plans.', x: 'Type anything, and pick any day and any time. It can be an invitation, or something at home.', go: 'plans', at: '#view [data-act=planadd]', w: 'his' },
  { q: ['change the time of a plan', 'go at another time', 'move a plan to another day', 'go later', 'go earlier', 'how long we stay'], a: 'Tap the underlined time on its page, or Change the time.', x: 'Drag either end, or type it. It says when to leave and what’s in the way. Undo puts it back.', go: 'aplan', at: '#panel [data-act=retime]', no: 'once something’s planned', w: 'his' },
  { q: ['plan it for another time', 'pick my own time'], a: 'Tap the arrow beside Plan it, then Another time.', go: 'event', at: '#panel [data-act=planhow]', w: 'his' },
  { q: ['change our plans', 'edit plans', 'remove a plan', 'delete a plan', 'say maybe', 'pencil it in'], a: 'On Plans, each one has Going, Maybe and Not going.', x: 'One tap, and your calendar follows. Change adds Get ready and Move it.', go: 'plans', at: '#view .rsvp', no: 'once you have a plan', w: 'his' },
  { q: ['move a plan', 'another day', 'change the day', 'reschedule', 'postpone'], a: 'Open the plan, then tap another day under its name.', x: 'Its calendar entry and tickets go with it.', go: 'aplan', at: '#panel .dt[data-act=move]', no: 'once a plan has another day', w: 'his' },
  { q: ['cancel a plan', 'not going after all', 'call it off', 'take a plan off', 'we can’t go', 'say no to an invitation'], a: 'Tap Not going, on the plan’s page or in Plans.', x: 'One tap. It comes off your calendar, the tickets stay, and Undo brings it back.', go: 'aplan', at: '#panel .rsvp', no: 'once you have a plan', w: 'his' },
  { q: ['bring a plan back', 'going after all', 'undo not going', 'changed my mind'], a: 'In Changed your mind?, on Our week, tap Going after all.', x: 'Until its day has passed. Its calendar entry comes back, too.', go: 'undo', at: '#panel [data-act=rsvp][data-v=yes]', no: 'once you’ve called one off', w: 'his' },
  { q: ['save our tickets', 'tickets', 'a booking', 'a reservation', 'confirmation number', 'qr code'], a: 'Open the plan, then Tickets or a booking. Or share it to this app from Photos or Gmail.', x: 'All of them at once. At the door each code opens large and bright.', go: 'aplan', at: '#panel [data-act=tixin], #panel .rows [data-act=tix]', no: 'once you have a plan', w: 'his' },
  { q: ['see all our tickets', 'find a ticket', 'where are my tickets', 'tickets with no plan'], a: 'On Plans, tap Tickets.', x: 'What’s coming up, what’s not with a plan yet, and what still needs one.', go: 'plans', at: '#view [data-act=tixs]', w: 'his' },
  { q: ['say I’ve got this one', 'who’s got it', 'hand it back', 'who’s taking care of it'], a: 'Open the plan, then I’ve got it.', x: 'So the other of you can let it go.', go: 'aplan', at: '#panel [data-act=claim]', no: 'once you have a plan', w: 'his' },
  { q: ['leave at another time', 'change the time', 'a different time', 'leave earlier', 'leave later', 'when to leave'], a: 'Open the outing, then tap the Leave home time.', x: 'Slide the car earlier or later.', go: 'outing', at: '#panel [data-act=oleave]', no: 'once you have a plan', w: 'his' },
  { q: ['say we’re running late', 'running late', 'we’re late'], a: 'On the outing’s page, tap Running late.', x: 'Everything moves 10 minutes.', go: 'outing', at: '#panel [data-act=olate]', no: 'on your next outing day', w: 'his' },
  { q: ['see what to pack', 'packing list', 'diaper bag', 'what to bring'], a: 'Open the outing, and tap what’s in the bag.', x: 'For your little one’s age and the weather.', go: 'outing', at: '#panel [data-act=opack]', no: 'once you have a plan', w: 'his' },
  { q: ['remember where I parked', 'where did I park', 'parking spot', 'find the car'], a: 'On the outing’s page, tap We’ve parked, then Say where.', x: 'The level, the row, a landmark.', go: 'outing', at: '#panel [data-act=spotset], #panel .bar [data-act=opark]', no: 'once you’ve left for an outing', w: 'his' },
  { q: ['see what parking will cost', 'how much will parking cost', 'parking price', 'cost to park', 'garage price', 'how much is parking'], a: 'Open the plan, then tap Park.', x: 'Each paid spot says what it costs for your visit, from the garage’s own page. When no page says, it says so.', go: 'outing', at: '#panel [data-act=lots]', no: 'once you have a plan', w: 'his' },
  { q: ['find free parking', 'free parking', 'park for free', 'cheap parking', 'most I’ll pay to park', 'spend less on parking'], a: 'Tap Park on the plan: Free comes first.', x: 'To leave out spots that cost more, set Most I’ll pay to park, in Settings, You.', go: 'opt:parkmax', w: 'his' },
  { q: ['compare two parking spots', 'compare parking', 'cost/benefit', 'which lot is better', 'is the garage worth it'], a: 'In Where to park, tap Compare with… on one, then Compare on the other.', x: 'When a closer spot costs more, the cost/benefit card comes up by itself.', go: 'outing', at: '#panel [data-act=lots]', no: 'once you have a plan', w: 'his' },
  { q: ['leave from the Home screen', 'the app’s icon', 'a shortcut'], a: 'Press and hold the app’s icon, then Leave at.', x: 'It’s there when an outing is coming up.', w: 'his' },
  { q: ['get directions', 'directions', 'navigate', 'how to get there'], a: 'Tap Directions, on its page.', x: 'It opens in the app you pick in Settings, You.', go: 'event', at: '#panel .two' },
  { q: ['invite someone', 'share an event', 'send it to someone', 'invite family', 'invite grandma'], a: 'Open it, then Invite.', x: 'It looks like an invitation, and they don’t need the app.', go: 'event', at: '#panel .bar [data-act=sendopen]' },
  { q: ['ask each other about it', 'ask her', 'ask him', 'what does she think'], a: 'Open it, then Ask.', x: 'The answer is yes, no, or a message.', go: 'event', at: '#panel [data-act=ask]', no: 'once your phones are linked' },
  { q: ['hide an event', 'not interested', 'never show this', 'not for us'], a: 'Open it, tap the arrow by Plan it, then Not for us.', x: 'Or press and hold it in any list.', go: 'event', at: '#panel .bar .sp .btn:last-child', w: 'his' },
  { q: ['find a setting', 'settings', 'change a setting'], a: 'Open Settings, then Find a setting.', x: 'Two letters are enough.', go: 'settings', at: '#panel .fndb' },
  { q: ['see what’s new', 'new in this version', 'the update'], a: 'Open Settings, then What’s new.', go: 'settings', at: '#panel [data-act=whatsnew]' },
  { q: ['learn the app', 'the tour', 'all the tips', 'how it works'], a: 'Open Settings, then Learn the app.', x: 'Seven short tours.', go: 'settings', at: '#panel [data-act=learn]' },
  { q: ['do the setup again', 'two minute setup', 'start over'], a: 'It’s at the bottom of Learn the app.', go: 'learn', at: '#panel [data-opt=setup]', w: 'his' },
  { q: ['change the widget', 'widget design', 'the widget', 'Home screen'], a: 'Press and hold the widget, then its settings. Or Settings, The widget.', x: 'Three designs, and what each part opens.', go: 'wtaps', at: '#panel .wgr1, #panel .wgp', w: 'his' },
  { q: ['change the email cover', 'the cover', 'the shutter', 'hide my emails', 'frost', 'curtain'], a: 'Settings, The widget, The shutter’s look.', x: 'Frost, Plain, Curtain, Night or Slats.', go: 'wtaps', at: '#panel [data-opt=wshut]', no: 'once your emails are on the widget', w: 'his' },
  { q: ['use it as a clock while it charges', 'screen saver', 'clock on the counter', 'nightstand', 'dock'], a: 'Settings, Look, On the counter.', x: 'Then pick Family Events in Android’s screen saver settings.', go: 'look', at: '#panel [data-opt=dreamset]', w: 'his' },
  { q: ['put my day on the lock screen', 'lock screen', 'wallpaper', 'the fence'], a: 'Settings, Look, Farm sky wallpaper.', x: 'Your day is on its fence.', go: 'look', at: '#panel [data-opt=wall]', w: 'his' },
  { q: ['add a calendar', 'add a source', 'more events', 'calendars near me', 'another website'], a: 'Settings, Where events come from, Add your own.', x: 'Calendars near you are there to try.', go: 'srcs', at: '#panel .bar .go', w: 'his' },
  { q: ['see what the app knows', 'privacy', 'delete my data', 'what is kept'], a: 'Settings, Privacy.', x: 'It all stays on this phone, unless a line there says otherwise.', go: 'knows', at: '#panel ol.th' },
  { q: ['open things in my own apps', 'which app opens', 'waze', 'google maps'], a: 'Settings, You, Your apps.', x: 'Tap one to pick another app for it.', go: 'you', at: '#panel .apt', w: 'his' },
];
const howOn = h => h.w !== (WEB ? 'his' : 'web');
let howSm = null; const howSmall = () => howSm ??= new Set([...SMALLW, ...'whats wheres hows whos im id ive cant dont doesnt wont please show tell way there that this what which who why would could should we our us get go make put use does app'.split(' ')]);
const howWords = q => { const W = plainW(q), big = W.filter(w => !howSmall().has(w)); return big.length ? big : W; };
const howHas = (L, w) => { const st = w.length > 4 ? w.replace(/(ing|ed|es|s)$/, '') : w; return L.some(x => x.startsWith(w) || x.startsWith(st)); };
const howFind = q => {
  const W = howWords(q); if (W.join('').length < 2) return [];
  return HOWTO.map((h, i) => { if (!howOn(h) || !W.every(w => howHas(plainW(h.q.join(' ')), w))) return null; const P = h.q.map(plainW); return { i, s: (P.some(L => L.find(w => !howSmall().has(w))?.startsWith(W[0])) ? 3 : 0) + (P.some(L => W.every(w => howHas(L, w))) ? 4 : 0) }; }).filter(Boolean).sort((a, b) => b.s - a.s).map(x => x.i);
};
// nothing has every word: the nearest by their first letters
const howNear = q => { const W = plainW(q).filter(x => x.length > 2 && !howSmall().has(x)); return HOWTO.map((h, i) => ({ i, s: howOn(h) ? Math.max(0, ...W.flatMap(x => plainW(h.q.join(' ')).map(y => { let n = 0; while (n < x.length && n < y.length && x[n] === y[n]) n++; return n / Math.max(4, x.length); }))) : 0 })).filter(x => x.s >= .5).sort((a, b) => b.s - a.s).slice(0, 3).map(x => x.i); };
const howWhere = w => !w ? 'The app’s icon' : w.startsWith('opt:') ? OPTPG[OPT.get(w.slice(4))?.pg]?.() ?? 'Settings' : ({ today: 'Now', explore: 'Find', ideas: 'Ideas', plan: 'Our week', plans: 'Plans', settings: 'Settings', event: 'An event’s page', aplan: 'A plan’s page', outing: 'Outing day', idea: 'A place’s page', month: 'Our month', offdays: 'Her days off', learn: 'Learn the app', srcadd: 'Add a source' }[w] ?? OPTPG[w]?.() ?? 'Settings');
const howRow = i => { const h = HOWTO[i]; return U.row(esc(cap(h.q[0])), esc(howWhere(h.go)), { act: 'howpick', d: { i } }); };
const howIn = () => {
  const q = S.howq ?? '', box = x => '<div class="in" style="margin-top:26px">' + x + '</div>';
  if (plainW(q).join('').length < 2) return box(U.hd('For example') + U.chs([['Leave at another time'], ['Move a plan'], ['Save our tickets'], ['Where did I park'], ['Hide my emails'], ['Add a calendar']].map(([t]) => U.ch(t, 'howsay', { t }))));
  const L = howFind(q), O = optFind(howWords(q).join(' ')).slice(0, 3), i = L.includes(S.howPick) ? S.howPick : L[0], h = HOWTO[i], set = x => U.rows(O.map(id => foundRow(id, x)));
  if (h) return box('<p class="say">' + U.B(h.a) + (h.x ? ' ' + esc(h.x) : '') + '</p>' + (h.go ? '<div style="margin-top:20px">' + U.gold('Show me', 'howshow', { i }, { i: 'right' }) + '</div>' : '') + (L.length > 1 ? '<div style="margin-top:24px">' + U.rows(L.filter(x => x !== i).slice(0, 3).map(howRow)) + '</div>' : '')) + (O.length ? '<div class="in sec">' + U.hd('In Settings') + set(q) + '</div>' : '');
  if (O.length) return box('<p class="say">' + U.B('It’s in Settings.') + ' Change it right here.</p><div style="height:20px"></div>' + set(q));
  const N = howNear(q); return box((N.length ? U.hd('These come closest') + U.rows(N.map(howRow)) + '<div style="height:26px"></div>' : '') + '<p class="say">' + U.B('Nothing about that yet.') + ' What you typed is kept in About, on this phone, so you can say what was missing.</p>');
};
const howView = () => { const w = skyNow(today()); return U.page('<div style="height:calc(var(--safe-t) + 10px)"></div><div class="in"><div class="hrow" style="align-items:center;gap:16px"><label class="fld" style="flex:1;min-width:0">' + ic('search') + '<input id="howq" type="search" placeholder="How do I…" value="' + esc(S.howq ?? '') + '" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-label="How do I"><button class="rb" id="howx" data-act="howclear" aria-label="Clear it"' + (S.howq ? '' : ' hidden') + '>' + ic('x') + '</button></label>' + U.a('Cancel', 'close') + '</div></div><div id="howres" aria-live="polite">' + howIn() + '</div>', { art: skyArt(w.phase, w.kind) }); };
const howShow = () => { const e = $('#howres'); if (e) e.innerHTML = howIn(); };
// what it couldn't answer stays on this phone (About), newest first, so he can tell Claude what was missing
const howKeep = () => { const q = (S.howq ?? '').trim().slice(0, 80); if (plainW(q).join('').length < 3 || howFind(q).length || optFind(howWords(q).join(' ')).length) return; store.set('howmiss', [q, ...store.get('howmiss', []).filter(x => x.toLowerCase() !== q.toLowerCase())].slice(0, 12)); };
if (!BG) {
  document.addEventListener('input', e => { if (e.target.id !== 'howq') return; S.howq = e.target.value; S.howPick = null; $('#howx').hidden = !S.howq; howShow(); PANEL.scrollTop = 0; });
  document.addEventListener('change', e => { if (e.target.id === 'howq') howKeep(); });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'howq') e.target.blur(); });
}
// SHOW ME: the real page, opened, and one tip's ring on the real thing, the way the tours point. o: { go, at, no }, as in HOWTO and NEWS
const howGo = w => {   // false: nothing to open it on yet
  closePnl(); if (tour) endTour(); const t0 = !SHEET.hidden;
  if (['today', 'explore', 'ideas', 'plan', 'plans'].includes(w)) { if (WEB && w === 'plans') return false; remember(); if (t0) closeSheet(); go(w); scrollTo(0, 0); return true; }
  if (w === 'month' || w === 'offdays') { if (WEB) return false; openMonth(w === 'month' ? null : 'days'); return true; }   // 3.11
  if (w === 'settings') { remember(); openInfo(); return true; }
  if (w === 'event') { const r = live().find(x => !x.deal) ?? S.events[0]; if (!r) return false; remember(); openSheet(r.id); return true; }
  if (w === 'idea') { const p = IDS.LIST[0]; if (!p) return false; remember(); S.iday = null; openIdea(p.id); return true; }
  if (w === 'aplan') { const pl = WEB ? null : upPlans().find(p => !p.maybe && (srcOf(p).r || srcOf(p).p)), s = pl && srcOf(pl); if (!pl) return false; remember(); if (s.r) openSheet(s.r.id); else { S.iday = pl.day; openIdea(s.p.id); } return true; }
  if (w === 'outing') { const pl = WEB ? null : outingNow() ?? upPlans().find(p => !p.maybe); if (!pl) return false; openOuting(pl.id); return true; }
  if (w.startsWith('opt:')) { const o = OPT.get(w.slice(4)); if (!o || !optThere(o)) return false; openPage(o.pg); return true; }
  if (w === 'srcadd') S.sa = { state: 'enter', url: '' }; else if (w === 'optfind') S.ofq = ''; else if (w === 'news') S.newsOpen = null;
  if (!PAGES[w]) return false; openPage(w); return true;
};
const showMe = (o, t, x) => {
  if (!o.go || !howGo(o.go)) { toast('You’ll see it ' + (o.no ?? 'once there’s something to show it on') + '.'); return; }
  const at = o.at ?? (o.go.startsWith('opt:') ? '#panel [data-opt="' + o.go.slice(4) + '"]' : ''); if (!at) return;
  setTimeout(() => { const e = shown(at); if (!e) { toast(o.no ? 'You’ll see it ' + o.no + '.' : 'It isn’t there just now.'); return; } if (tour) endTour(); startTour([{ id: 'how', s: '', q: at, t, x, ask: 1 }]); }, 480);
};
const SET_ACTS = {
  look: b => { S.prefs.look = b.dataset.k; store.set('prefs', S.prefs); applyLook(); paint(); toWidget(); },
  clock: b => { S.prefs.clock = b.dataset.k; store.set('prefs', S.prefs); applyClock(); crowds.clear(); paint(); toWidget(); toNudges(); },
  lockclock: () => { try { A?.system?.('wallpaper'); } catch {} },
  dreamset: () => { try { A?.system?.('dream'); } catch {} },   // 3.4: Android's Screen saver settings (MainActivity.system)
  wallset: () => { try { A?.setWallpaper ? A.setWallpaper() : A?.system?.('wallpaper'); } catch {} },   // 2.2: Android's own preview, with Set wallpaper
  learn: () => openPage('learn'), about: () => openPage('about'), locp: () => openPnl('loc'),
  started: () => { S.snag = false; openPage('started'); },   // 3.8: How it started, from About or Home's line
  startcopy: () => { const t = BOOT.text(); if (A?.copy) A.copy(t); else navigator.clipboard?.writeText(t).catch(() => { }); toast('Copied. Paste it to Claude'); },
  startclear: () => { BOOT.clear(); paintSheet(); toast('Cleared'); },
  lresume: () => { const k = partHere(); if (k) playPart(k); else toast('You’ve been through every tour'); },
  lstart: () => { S.tips = { on: true, seen: {} }; saveTips(); goPart('now'); },   // Start over: every tip new again, from the first
  lpart: b => playPart(b.dataset.k),
  // 3.5: Ask it
  howto: () => { S.howq = ''; S.howPick = null; openPage('howto'); setTimeout(() => { $('#howq')?.focus(); try { A?.showKeys?.(); } catch { } }, 120); },
  howclear: () => { S.howq = ''; S.howPick = null; const e = $('#howq'); if (e) { e.value = ''; e.focus(); } $('#howx').hidden = true; howShow(); },
  howsay: b => { S.howq = b.dataset.t; S.howPick = null; const e = $('#howq'); if (e) e.value = S.howq; $('#howx').hidden = false; howShow(); },
  howpick: b => { S.howPick = +b.dataset.i; howShow(); PANEL.scrollTop = 0; }, howshow: b => { const h = HOWTO[+b.dataset.i]; if (h) showMe(h, cap(h.q[0]), h.a + (h.x ? ' ' + h.x : '')); },
  howforget: () => { store.set('howmiss', []); paintSheet(); },
  // the little one's page, from who's going; and the setup's daycare days
  kidset: () => { closePnl(); openPage('kid'); },
  kday: b => { const w = +b.dataset.w; S.kd ??= new Set(); S.kd.has(w) ? S.kd.delete(w) : S.kd.add(w); b.classList.toggle('on', S.kd.has(w)); b.setAttribute('aria-pressed', S.kd.has(w)); },
};
