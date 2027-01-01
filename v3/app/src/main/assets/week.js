'use strict';
// Lexington Family Events 3.0: Our week. Under the sky, seven days on one line; below it each day lies down, 8 AM to 8 PM, with what's on it.
// Then what needs booking, her work days, the days worth asking off, and what you kept for later. Each list has a page of its own a tap away.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).

const andList = L => (L.length < 2 ? L[0] ?? '' : L.slice(0, -1).join(', ') + ' and ' + L.at(-1));
const wdLong = d => D.sayDay(d, { weekday: 'long' }), wdShort = d => D.sayDay(d, { weekday: 'short' });
const theirNm = () => (WEB ? 'You' : herName() || 'She'), dayEvents = d => S.events.filter(r => r.day === d && !r.deal).sort(byTime);

// ---------- HER WORK DAYS: when all of you could go out on one, set with two handles. Stored on the phone, by day ----------
const LO = 600, HI = 1200, at01 = m => (Math.min(HI, Math.max(LO, m)) - LO) / (HI - LO);   // the slider: 10 AM to 8 PM
const setWin = (d, a, b) => { const w0 = famWin(); if (a === w0[0] && b === w0[1]) delete S.wins[d]; else S.wins[d] = [a, b]; for (const k in S.wins) if (+k < today()) delete S.wins[k]; store.set('wins', S.wins); if (S.cal) S.cal.win = S.wins; fresh(); };
const winSay = d => {
  const w = winOf(d), had = new Set(), L = dayEvents(d).filter(r => D.fitOf(r, S.cal).s === 'iffy' && !hardFor(r)).filter(r => { const k = D.seriesOf(r); return !had.has(k) && had.add(k); }), one = L.find(r => r.start >= w[0]) ?? L[0];
  return U.B(cap(span0(w[0], w[1])) + '.') + ' ' + (L.length ? U.Y(cap(plur(L.length, 'thing')) + (L.length === 1 ? ' fits' : ' fit') + ' then') + (one ? esc(', like ' + one.title + (one.start >= 0 ? ' at ' + hmB(one.start) : '') + '.') : '.') : 'Nothing listed fits then.');
};
const winBar = d => { const w = winOf(d), pc = m => (at01(m) * 100).toFixed(2) + '%', [n0, n1] = NAP(d), seg = (a, b, k) => at01(b) > at01(a) ? '<i class="sg-' + k + '" style="left:' + pc(a) + ';width:calc(' + pc(b) + ' - ' + pc(a) + ')"></i>' : ''; return seg(...shiftOf(d), 'work') + (little() && n0 < w[0] ? seg(n0, Math.min(n1, w[0]), 'nap') : '') + seg(w[0], w[1], 'yes'); };
const winSlide = d => { const w = winOf(d), x = m => 'calc(7px + (100% - 14px) * ' + at01(m).toFixed(4) + ')', inp = (c, m, l) => '<input type="range" class="' + c + '" min="' + LO + '" max="' + HI + '" step="15" value="' + m + '" aria-label="' + esc(l + ', ' + shortDay(d)) + '" aria-valuetext="' + D.hm(m) + '"' + (c === 'ra' && m > (LO + HI) / 2 ? ' style="z-index:3"' : '') + '><em class="' + (c === 'ra' ? 'ea' : 'eb') + '" style="left:' + x(m) + '"></em>';
  return '<div class="win" data-d="' + d + '"><div class="slide"><div class="hl">' + winBar(d) + '</div>' + inp('ra', w[0], 'Family time starts') + inp('rb', w[1], 'Family time ends') + '</div><div class="winh" aria-hidden="true"><span>' + D.hm(LO).replace(':00', '') + '</span><span>' + D.hm(900).replace(':00', '') + '</span><span>' + D.hm(HI).replace(':00', '') + '</span></div><p class="s winsay" aria-live="polite">' + winSay(d) + '</p></div>'; };
if (!BG) {
  document.addEventListener('input', e => {
    const el = e.target; if (!el.matches?.('.win input')) return;
    const box = el.closest('.win'), a = box.querySelector('.ra'), b = box.querySelector('.rb'), d = +box.dataset.d; let lo = +a.value, hi = +b.value;
    if (hi - lo < 30) { if (el === a) lo = hi - 30; else hi = lo + 30; a.value = lo; b.value = hi; }   // at least half an hour
    setWin(d, lo, hi); const x = m => 'calc(7px + (100% - 14px) * ' + at01(m).toFixed(4) + ')';
    box.querySelector('.hl').innerHTML = winBar(d); box.querySelector('.ea').style.left = x(lo); box.querySelector('.eb').style.left = x(hi); a.setAttribute('aria-valuetext', D.hm(lo)); b.setAttribute('aria-valuetext', D.hm(hi));
    a.style.zIndex = lo > (LO + HI) / 2 ? 3 : 2; box.querySelector('.winsay').innerHTML = winSay(d);   // a handle pushed far right stays on top, so it can come back
  });
  document.addEventListener('change', e => { if (!e.target.matches?.('.win input')) return; if (S.tab === 'today' || S.pnl) paint(); else toWidget(); });
}

// ---------- BOOK AHEAD: each series that needs a sign-up or tickets, at its first date the family can go, by when its spots run out ----------
const dayShort = d => { const t = today(); return d <= t ? 'today' : d === t + 1 ? 'tomorrow' : d < t + 7 ? wdShort(d) : D.sayDay(d, { month: 'short', day: 'numeric' }); };
// red, yellow, green, blue by when spots run out (D.urgencyOf). deep, light and ink are the widget's colors
const UBAND = {
  red: { name: 'Book now', say: 'These run out within two days.', deep: '#FF5A5F', light: '#FFB8B8', ink: '#B3261E' },
  yellow: { name: 'Book this week', say: 'Three to six days to go.', deep: '#FFD23F', light: '#FFEDB3', ink: '#7A5200' },
  green: { name: 'In a week or two', say: 'One to three weeks to go.', deep: '#3EDC7E', light: '#B0F2CA', ink: '#17694A' },
  blue: { name: 'No rush', say: 'Weeks away, or they rarely sell out.', deep: '#4DAEFF', light: '#B5DCFF', ink: '#1C5F8C' },
  shut: { name: 'Full or closed', say: 'Look for a waitlist, or another date.', deep: '#A9B4CC', light: '#A9B4CC', ink: '#575466' },
};
const UORDER = ['red', 'yellow', 'green', 'blue'];
const mixHex = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * t + parseInt(b.slice(i, i + 2), 16) * (1 - t)).toString(16).padStart(2, '0')).join('');
const uColor = u => { const B = UBAND[u?.band] ?? UBAND.blue; return mixHex(B.deep, B.light, u?.band === 'shut' ? 1 : .2 + .8 * (u?.score ?? .5)); };
const uInk = u => (UBAND[u?.band] ?? UBAND.blue).ink;   // 2.13.2: the same color, dark, for words on a light card
const urgWords = (o, short = false) => {
  const { b, u } = o, say = short ? x => cap(x) : x => b.how + ': ' + x;
  if (!u || u.band === 'shut' || b.state === 'soon') return short ? bookWords(b) : b.how + ': ' + bookWords(b);
  if (u.left === Infinity) return say('no rush, it rarely sells out');
  return say(u.left <= 0 ? 'book today' : u.left === 1 ? 'book by tomorrow' : 'book by ' + dayShort(u.by)) + (u.left >= 3 && !short ? ', ' + u.left + ' days' : '');
};
// what the app learns at each refresh (his phone): when series sold out, how far ahead. Her app gets it in the feed
const learnBook = () => { if (WEB) return; const h = D.learnBook(S.hist, S.events, aboutOf, r => (r.src === 'L' ? S.reg[r.lid] ?? null : null), today(), now()); if (h !== S.hist) { S.hist = h; store.set('hist', h); } };
const bookWords = b => (b.state === 'full' ? 'Full' : b.state === 'closed' ? 'Sign-up closed' : b.state === 'soon' ? 'Opens ' + dayShort(D.dayOf(b.opens)) + ' ' + D.hm(D.clockOf(b.opens)) : b.by <= today() ? (b.how === 'Tickets' ? 'Book now' : 'Sign up now') : 'Book by ' + dayShort(b.by));
const bookList = () => {
  const t = today(), n = now(), wk = Object.keys(S.cal?.work ?? {}).map(Number), last = S.prefs.shift && wk.length ? Math.max(...wk) : null, seen = new Set(), shut = new Map(), out = [];
  for (const r of live().filter(r => !r.deal && !offThat({ r }, r.day)).sort(byTime)) {
    const k = D.seriesOf(r); if (seen.has(k) || S.book[k]) continue;   // booked and skipped ones are kept apart
    if (hardFor(r)) continue;   // a hike or an older kids' program isn't one to book for the family
    const b = D.bookOf(r, aboutOf(r), r.src === 'L' ? S.reg[r.lid] : null, t, n); if (!b) continue;
    const f = D.fitOf(r, S.cal); if (f.s === 'out' || f.s === 'clash') continue;   // not for the family that day: its next date may be
    const o = { r, k, b, f, later: last != null && r.day > last, u: D.urgencyOf(r, aboutOf(r), r.src === 'L' ? S.reg[r.lid] : null, t, n, S.hist, crowd(r).level) };
    if (b.state === 'full' || b.state === 'closed') { if (!shut.has(k)) shut.set(k, o); continue; }   // full: its next date may not be
    seen.add(k); out.push(o);
  }
  for (const [k, o] of shut) if (!seen.has(k)) out.push(o);
  return out.sort((x, y) => (x.b.state === 'full' || x.b.state === 'closed') - (y.b.state === 'full' || y.b.state === 'closed') || x.b.by - y.b.by || y.b.risk - x.b.risk || x.r.day - y.r.day);
};
const bookedList = () => Object.entries(S.book).filter(([, m]) => m.s === 'booked').map(([k, m]) => { const r = find(m.id) ?? m.r; return r && r.day >= today() ? { r, k, f: D.fitOf(r, S.cal) } : null; }).filter(Boolean).sort((a, b) => a.r.day - b.r.day);
const askOff = () => bookList().filter(o => o.later && o.b.risk >= 2 && o.b.state !== 'full' && o.b.state !== 'closed');
const BSORTS = [['urgent', 'Soonest first', 'What runs out first'], ['date', 'By date', 'In the order they happen'], ['calm', 'No rush first', 'The ones that can wait']];
const bandOfB = o => o.u?.band ?? 'shut', bookSorted = (L, m) => (m === 'date' ? L.slice().sort((x, y) => x.r.day - y.r.day || x.r.start - y.r.start) : [...(m === 'calm' ? [...UORDER].reverse() : UORDER), 'shut'].flatMap(b => L.filter(o => bandOfB(o) === b).sort((x, y) => (m === 'calm' ? x.u.score - y.u.score : (x.u?.left ?? 0) - (y.u?.left ?? 0) || y.u.score - x.u.score) || x.r.day - y.r.day)));
// one of them on the line. t says when to act: Today, By Mon, Jan 3, No rush, Full. acts: its buttons ('b'), or the same as quiet links ('a')
const whyBook = w => String(w ?? '').replace(/^Sold out (\d+) (\w+) ahead (before|last year)$/, (m, n, u, w0) => 'It sold out ' + nw(+n) + ' ' + u + ' ahead ' + (w0 === 'before' ? 'last time' : w0));
// said: reasons already given higher up the list, so none is said twice. calm: its Today is quiet, because one above it has the dot
// (3.9: coral once for a stack of deadlines, the first Today with its dot; the rest say Today in ink, and a name is never coral)
const bookStop = (o, { acts = '', byDay = false, said = new Set(), calm = false } = {}) => {
  const { r, b, u, f } = o, t = today(), id = r.id, shut = b.state === 'full' || b.state === 'closed', soon = b.state === 'soon', hot = !shut && !soon && u && u.left <= 0, od = soon ? D.dayOf(b.opens) : 0, by = u?.by ?? b.by;
  const T = byDay ? [esc(r.day - t < 7 ? (r.day === t ? 'Today' : wdShort(r.day)) : monDay(r.day)), r.start >= 0 ? esc(D.hm(r.start)) : ''] : shut ? [b.state === 'full' ? 'Full' : 'Closed'] : soon ? (od <= t ? [calm ? 'Today' : U.N('Today')] : od < t + 7 ? [esc(wdShort(od)), esc(D.hm(D.clockOf(b.opens)))] : [esc(monDay(od))]) : hot ? [calm ? 'Today' : U.N('Today')] : !u || u.left === Infinity ? ['No rush'] : by < t + 7 ? ['By ' + esc(wdShort(by))] : ['By', esc(monDay(by))];
  const day = r.day < t + 7 ? dayAtSay(r.day, r.start >= 0 ? r.start : null) : monDay(r.day), on = r.start >= 0 ? day + ' at ' + hmS(r.start) + '.' : day + ', any time.', why0 = hot || (u && u.band === 'red') ? dotted(whyBook(u.why?.[0] ?? b.why)) : '', why = said.has(why0) ? '' : why0; if (why0) said.add(why0);
  const need = byDay && !shut && !soon ? (hot ? U.c(calm ? '' : 'n', b.how === 'Tickets' ? 'Book today.' : 'Sign up today.') + ' ' : esc(cap(u && u.left !== Infinity ? (b.how === 'Tickets' ? 'book' : 'sign up') + ' by ' + (by < t + 7 ? (by === t + 1 ? 'tomorrow' : wdLong(by)) : monDay(by)) + '. ' : 'no rush. '))) : '';
  const p = (byDay || soon ? '' : esc(on) + ' ') + need + (soon ? esc(byDay ? 'Sign-up opens ' + (od <= t ? 'today' : od < t + 7 ? wdLong(od) : monDay(od)) + ' at ' + hmS(D.clockOf(b.opens)) + '.' : 'Sign-up opens' + (od < t + 7 && od > t ? '' : ' at ' + hmS(D.clockOf(b.opens))) + ', for ' + (r.day < t + 7 ? wdLong(r.day) : monDay(r.day)) + '.') : shut ? esc(/wait-?list/i.test(aboutOf(r)?.text ?? '') ? 'There’s a waitlist.' : b.state === 'full' ? '' : 'Sign-up is over.') : esc(why)) + (o.later ? ' ' + esc(cap(hers()) + ' shifts aren’t out yet.') : f.s === 'iffy' ? ' ' + U.W(theirNm() + (WEB ? ' work' : ' works') + ' that day.') : '');
  const A1 = shut ? [['See its page', 'url', { url: r.url }]] : soon ? [['Remind me', 'remind', { id }]] : [[b.how === 'Tickets' ? 'Tickets' : 'Sign up', 'url', { url: r.url }], ['Booked', 'booked', { id }]]; A1.push(['Skip', 'bskip', { k: o.k }]);
  return { t: T[0], t2: T[1] ?? '', i: hot && !calm ? 'dot' : soon ? 'bell' : shut ? 'mail' : b.how === 'Tickets' ? 'ticket' : 'signup', h: esc(r.title), p, r: esc(priceR(r)), open: ['open', { id }], label: r.title + ', ' + shortDay(r.day) + ', ' + urgWords(o), x: !acts ? '' : acts === 'b' ? '<div class="acts">' + A1.map(([w, a, d]) => U.sm(w, a, d, { label: w + ': ' + r.title })).join('') + '</div>' : '<p class="links">' + A1.map(([w, a, d]) => U.a(w, a, d, '', w + ': ' + r.title)).join('') + '</p>' };
};
const endLast = L => { if (L.length) L[L.length - 1].c = ((L[L.length - 1].c ?? '') + ' end').trim(); return L; };
const bookPart = () => {
  const all = bookList(), m = S.prefs.bsort ?? 'urgent', L = bookSorted(all, m), nb = bookedList().length, sk = Object.values(S.book).filter(x => x.s === 'skip').length, name = BSORTS.find(x => x[0] === m)?.[1] ?? BSORTS[0][1];
  const undo = nb || sk ? esc(cap([nb ? (nb === 1 ? bookedList()[0].r.title + ' is booked' : nw(nb) + ' are booked') : '', sk ? 'you skipped ' + (sk === 1 ? 'one' : nw(sk)) : ''].filter(Boolean).join(', and '))) + '. ' + U.a(nb + sk === 1 ? 'See it' : 'See them', 'undo') : '';
  let h = U.head('Book ahead', L.length > 1 ? '<button' + U.act('bsortp') + '>' + esc(name) + ic('down') + '</button>' : '');
  if (!L.length) return h + '<div class="in">' + U.note(S.events.length ? 'Nothing needs a sign-up or tickets right now.' : 'Events come first, then what needs booking.', 'check') + (undo ? '<p class="s" style="margin-top:16px">' + undo + '</p>' : '') + '</div>';
  let hot = 0; const said = new Set(); h += U.line(endLast(L.slice(0, 5).map(o => { const red = bandOfB(o) === 'red'; return bookStop(o, { byDay: m === 'date', acts: red && hot++ < 2 ? 'b' : '', said, calm: hot > 1 || !red }); })));
  return h + '<div class="in" style="margin-top:20px">' + (L.length > 5 || !hot ? U.chs([U.ch('All ' + nw(L.length) + ' to book', 'bookall')]) : '') + (undo ? '<p class="s" style="margin-top:16px">' + undo + '</p>' : '') + '</div>';
};
// the whole list, each with its own buttons: for going through them in one sitting
const bookAllView = () => {
  const L = bookList(), m = S.prefs.bsort ?? 'urgent', n = L.filter(o => o.u?.band === 'red').length, said = new Set(); let h = '<div class="in" style="margin-top:24px">' + U.seg(BSORTS.map(([k, w]) => [k, w]), m, 'bsort', { label: 'Sort Book ahead' }) + '</div>';
  if (!L.length) { const sk = Object.values(S.book).filter(m => m.s === 'skip').length; h += '<div class="in" style="margin-top:28px">' + U.note('Nothing needs a sign-up or tickets right now.', 'check') + '<p class="s" style="margin-top:14px">When something does, it shows here, the soonest to run out first.</p><div style="margin-top:18px">' + (sk ? U.btn(sk === 1 ? 'Bring back the one you skipped' : 'Bring back the ' + nw(sk) + ' you skipped', 'bunskip', null, { i: 'repeat' }) : U.btn('Find something', 'pfind', null, { i: 'search' })) + '</div></div>'; }
  else if (m === 'date') h += U.line(endLast(bookSorted(L, m).map((o, i) => bookStop(o, { byDay: true, acts: 'a', said, calm: i > 0 }))), 'margin-top:30px');
  else for (const band of [...(m === 'calm' ? [...UORDER].reverse() : UORDER), 'shut']) { const G = bookSorted(L, m).filter(o => bandOfB(o) === band); if (G.length) h += U.head(UBAND[band].name, '<span>' + G.length + '</span>', esc(UBAND[band].say)) + U.line(endLast(G.map((o, i) => bookStop(o, { acts: band === 'red' ? 'b' : 'a', said, calm: i > 0 })))); }
  return U.plain('Book ahead', h, { say: n ? U.N(cap(nw(n)) + (n === 1 ? ' runs out' : ' run out') + ' soon.') + ' The rest can wait a little.' : 'Nothing’s about to run out.' });
};

// ---------- A DAY, LYING DOWN: 8 AM to 8 PM ----------
const busyOf = d => (WEB ? [] : S.cal?.busy?.[d] ?? []).filter(([, e, ti]) => !(d === today() && e <= clock()) && !plansOn(d).some(p => p.title === ti || String(ti).startsWith(p.title.slice(0, 18))));
// what's open that day, in a few words
const openSay = d => {
  const t = today(), kid = little(), [n0, n1] = kid ? NAP(d) : [720, 720], L = openOf(d).flatMap(([a, b]) => kid || a >= 720 || b <= 720 ? [[a, b]] : [[a, 720], [720, b]]); if (!L.length) return '';   // without a nap, the morning and the afternoon meet at noon
  const am = L.filter(([, b]) => b <= n0 + 1), pm = L.filter(([a]) => a >= n1 - 1), amAll = am.length === 1 && (d === t || am[0][0] <= 570) && am[0][1] >= n0 - 30, pmAll = pm.length === 1 && pm[0][0] <= n1 + 45 && pm[0][1] >= 1050, part = ([a, b]) => (b >= 1050 ? (a >= 990 ? 'Open in the evening' : 'Open from ' + hmN(a)) : 'Open ' + hmN(a) + ' to ' + hmN(b));
  const cutIn = busyOf(d).some(([s, e]) => s > 480 && e < 1140); if (amAll && pmAll && !cutIn) return d === t ? 'Open the rest of today' : 'Open all day'; if (am.length && pm.length) return amAll && pmAll ? 'Mostly open' : amAll ? 'Open all morning' : pmAll ? 'Mostly open' : 'Partly open';
  if (am.length) return amAll ? (d === t ? 'Open this morning' : 'Open all morning') : part(am[0]); if (pm.length) return pmAll ? (kid ? 'Open after the nap' : 'Open all afternoon') : part(pm[0]);
  return part(L[0]);
};
// what else is on your calendar that day: Dentist from 10 to 11
const busySay = d => { const busy = busyOf(d), bz = busy[0]; return bz ? (bz[0] <= 0 && bz[1] >= 1440 ? bz[2] : bz[2] + (bz[0] >= 0 ? ' from ' + hmN(bz[0]) + ' to ' + hmN(bz[1]) : '')) + (busy.length > 1 ? ', and ' + nw(busy.length - 1) + ' more' : '') + '.' : ''; };
const plansOf7 = d => (WEB ? (S.rplans ?? []).filter(p => p.day === d).sort((a, b) => a.start - b.start) : plansOn(d));
// 3.11: HER DAY, SAID FIRST. Asked for 29 Dec: her work days are to be "more apparent, and not something I have to discover alone, through
// text". A day kept free hid her shift, a plan's day said it last, and a day off was only a thin tan bar that wasn't there. Now every day's
// second line opens with it, in one spot: a small briefcase and her hours in tan, a white house and that she's off, or a dotted ring when her
// schedule isn't out that far. full: said whole, for a day by itself (in a list only the first one is)
const herDay = (d, full = false) => {
  if (WEB || !knownWork()) return null; const nm = theirNm();
  if (isWork(d)) return { k: 'work', i: ic('brief'), w: U.W(nm + ' works' + (S.cal.work[d].s == null ? '.' : ' ' + span0(...shiftOf(d)) + '.')) };
  if (dayOff(d)) return { k: 'off', i: '<span class="hs">' + ic('home') + '</span>', w: U.B(nm + '’s off.') };
  return { k: 'unk', i: '<span class="hu"></span>', w: full || d === Math.max(today(), lastShift() + 1) ? esc(cap(hers())) + ' shifts aren’t out yet.' : 'Not out yet.' };
};
const dayInfo = (d, { ideas = true, full = false } = {}) => {
  const t = today(), PL = plansOf7(d), work = isWork(d), w = winOf(d), [from, to] = shiftOf(d), nm = theirNm(), [n0, n1] = NAP(d), hol = D.holidayOn(d), busy = busyOf(d), care = WEB ? null : S.prefs.kid?.care, cd = !!care?.days?.includes(D.partsOf(d).weekday) && care.from != null, op = WEB ? [] : openOf(d), S0 = [];
  if (work) S0.push([from, to, 'work']); if (cd) S0.push([care.from, care.to, 'soft']); for (const [a, b] of busy) if (a > 0 || b < 1440) S0.push([a, b, 'soft']);
  if (little() && !(cd && care.from <= n0 && care.to >= n1)) S0.push([n0, n1, 'nap']);
  for (const q of PL) if (q.start >= 0) S0.push([WEB ? q.start : leaveAt(q) ?? q.start, WEB ? endOf(q) : homeOf(q), q.maybe ? 'maybe' : 'ink']);
  const works = work ? nm + (WEB ? ' work ' : ' works ') + span0(from, to) + '.' : '', dayc = cd ? 'Daycare ' + span0(care.from, care.to) + '.' : '', bzw = busySay(d);
  const main = PL.find(q => !q.maybe) ?? PL[0], more = PL.length - 1, her = herDay(d, full), quiet = w1 => (her?.k === 'off' ? w1 : '<span class="s">' + w1 + '</span>'); let h, p = '', open = ['wday', { d }], k = 'none';
  if (main) {
    const s = WEB ? {} : srcOf(main), over = d === t && main.start >= 0 && endOf(main) < clock(), lv = WEB || main.start < 0 ? null : leaveAt(main); k = main.maybe ? 'maybe' : 'plan'; h = esc(main.title) + (more > 0 ? '<span class="s">, and ' + nw(more) + ' more</span>' : '');
    p = over ? 'Done.' : main.maybe ? 'A maybe' + (main.start >= 0 ? ', at ' + hmN(main.start) : '') + '.' : main.start < 0 ? 'Any time.' : lv == null ? 'At ' + hmS(main.start) + '.' : 'Leave ' + hmN(lv) + ', home by ' + hmN(Math.ceil((endOf(main) + driveOf(main)) / 5) * 5) + '.'; p = esc(p);
    if (!WEB && !over && !main.maybe && needsBook(main) && !bookedOf(main)) p += ' ' + U.N('Not booked yet.'); if (work && !her) p += ' ' + U.W(nm + (WEB ? ' work.' : ' works.')); if (main.own) p += ' ' + esc(mine(main) ? 'You’ve got this one.' : (main.own.name || askName() || (WEB ? 'He' : 'She')) + '’s got this one.');
    if (!WEB) open = s.r ? ['open', { id: s.r.id }] : s.p ? ['wplace', { id: s.p.id, d }] : [main.src === 'invite' ? 'invite' : 'outing', { p: main.id }];
  } else {
    const two = ideas && op.length ? ' ' + U.a(work ? 'Two ideas for after' : 'Two ideas', 'decide', { d, a: op[0][0], e: op[0][1] }, '', 'Two ideas for ' + longDay(d)) : '', say = !work && !WEB ? openSay(d) : '';
    if (keptFree(d)) { k = 'free'; h = quiet('Kept free, on purpose'); p = esc(hol ? hol + '.' : ''); }
    else if (work) { k = 'work'; h = '<span class="s">' + esc(WEB ? 'You work' : cd ? dayc.slice(0, -1) : youTwo() + ' until ' + hmB(w[0])) + '</span>'; p = (her ? '' : U.W(WEB ? cap(span0(from, to)) + '.' : works)) + esc((dayc && !cd ? ' ' + dayc : '') + (hol ? ' ' + hol + '.' : '')) + two; }
    else if (say) { k = 'open'; h = esc(say); p = esc([hol ? hol + '.' : '', bzw, dayc].filter(Boolean).join(' ')) + two; }
    else { h = '<span class="s">' + (WEB ? 'Nothing planned' : 'Nothing open') + '</span>'; p = esc([hol ? hol + '.' : '', bzw, dayc].filter(Boolean).join(' ')); }
  }
  return { d, k, h, p: [her?.w, p.trim()].filter(Boolean).join(' '), open, S: S0, main, work, op, her };
};
const dayRow = (o, x = '') => { const t = today(), g = D.wxDay(S.wx, o.d) ? I.sky(D.dayStory(S.wx, o.d, t, clock())?.glyph ?? D.skyOf(D.wxDay(S.wx, o.d).code)) : '';
  return '<div class="wd">' + (o.open ? '<button class="hit"' + U.act(...o.open) + ' aria-label="' + esc(longDay(o.d) + (o.main ? ', ' + o.main.title : '')) + '"></button>' : '') + '<div class="t">' + (o.d === t ? 'Today' : esc(wdShort(o.d))) + '<small>' + esc(monDay(o.d)) + '</small></div><i>' + g + '</i><div><h3>' + o.h + '</h3>' + (o.p ? '<p>' + (o.her ? '<i class="hi ' + o.her.k + '" aria-hidden="true">' + o.her.i + '</i>' : '') + o.p + '</p>' : '') + U.hl(o.S, o.d === t ? clock() : null) + x + '</div></div>'; };
// days off are lit, and days off in a row share one panel, so a long weekend looks like one (3.11). F draws a row
const litRows = (L, F = o => dayRow(o)) => { let h = '', on = false; for (const o of L) { const off = o.her?.k === 'off'; if (off !== on) h += off ? '<div class="dlit">' : '</div>'; on = off; h += F(o); } return h + (on ? '</div>' : ''); };
// the week in a sentence
const weekSay = L => {
  const n = L.reduce((s, o) => s + plansOf7(o.d).filter(p => !p.maybe).length, 0), m = L.reduce((s, o) => s + plansOf7(o.d).filter(p => p.maybe).length, 0), op = L.filter(o => o.k === 'open').map(o => (o.d === today() ? 'today' : wdLong(o.d)));
  const a = n || m ? cap([n ? plur(n, 'outing') : '', m ? (m === 1 ? 'a maybe' : nw(m) + ' maybes') : ''].filter(Boolean).join(' and ')) + '.' : 'Nothing planned yet.';
  // 3.11: which days she's off comes first; how many are open, only when her shifts aren't marked (the rows say it either way)
  if (L.some(o => o.her)) { const nm = theirNm(), F = L.filter(o => o.her?.k === 'off'), W1 = L.filter(o => o.work), day = o => (o.d === today() ? 'today' : wdLong(o.d)), u = L.find(o => o.her?.k === 'unk'); return [a, F.length === L.length ? nm + '’s off all week.' : F.length > 4 ? nm + '’s off ' + nw(F.length) + ' days.' : F.length ? nm + '’s off ' + andList(F.map(day)) + '.' : W1.length === L.length ? nm + ' works every day.' : !W1.length ? cap(hers()) + ' shifts aren’t out yet.' : nm + ' works through ' + day(W1.at(-1)) + '.']; }
  return [a, !op.length ? '' : op.length === 1 ? cap(op[0]) + ' is open.' : op.length < 4 ? cap(andList(op)) + ' are open.' : cap(nw(op.length)) + ' days are open.'];
};
// the head of Our week and Our month: its name, one sentence, and beside the ? a button with its name on it that turns one into the other (3.11).
// Where the name and the button don't fit side by side (a small phone, big text), the button goes without its picture, then the name is a size smaller
const headTop = (h, say, b) => {
  const z = textZoom(), small = gW() < 400, room = gW() - 82 - gE() - 47 * z, nameW = (small ? 148 : 161) * z, pic = room - 59 >= nameW, fits = pic || room - 28 >= nameW;
  return U.top([b ? '<button class="rb mb"' + U.act(b[1]) + U.lab(b[2]) + '>' + (pic ? ic('calendar') : '') + '<span>' + esc(b[0]) + '</span></button>' : '', U.help()]) + '<div class="hh wide hm"><h1' + (fits ? '' : ' class="long"') + '>' + esc(h) + '</h1><p class="isay">' + say + '</p></div>';
};
const weekGround = L => {   // 3.4: alone in the left column on its side, as tall as it
  const t = today(), H = onSide() && splitNow() ? Math.max(250, vhNow() - 74) : 250, w = skyNow(t), S0 = [], pts = [], marks = [], at = Math.max(.1, Math.min(.9, (clock() - 420) / 780)), houses = [], u = L.findIndex(o => o.her?.k === 'unk');   // 3.11: a white house on each day off (the dot that says now stands for today's), and dots where her schedule isn't out yet
  L.forEach((o, i) => { if (o.work) S0.push([i + .05, i + .95, 'work']); const off = o.her?.k === 'off', dot = o.main && !(i === 0 && o.main.start >= 0 && endOf(o.main) < clock()) ? (o.k === 'maybe' ? 'gh' : 'ink') : '';
    if (off && i) houses.push([i + .5, dot]); else if (dot) pts.push([i === 0 ? Math.min(.92, at + .36) : i + .5, dot]); marks.push([i + .5, wdShort(o.d), 'c', o.work ? 'w' : off ? 'b' : '', 7 - i]); });
  return { art: skyArt(w.phase, w.kind), html: ground({ H, inner: paintedSky({ phase: w.phase, kind: w.kind, day: t, H }), scale: [0, 7], S: S0, pts, marks, houses, unk: u < 0 ? null : u, at, veil: /^(snow|cloud)/.test(skyFile(w.phase, w.kind)) ? 'sn' : 'pt', head: headTop('Our week', esc(weekSay(L).filter(Boolean).join(' ')), WEB ? null : ['Month', 'month', 'Our month, four weeks ahead']) }) };
};

// ---------- OUR WEEK ----------
// her new shifts came in: what changed, once (Home shows it too)
const schedNote = () => {
  const ns = S.prefs.newSched; if (!ns) return null;
  const nb = bookList().filter(o => !o.later && o.f.s === 'open' && o.r.day >= ns.from && o.r.day <= ns.to).length, bad = bookedList().filter(o => o.f.s === 'out' || o.f.s === 'clash').length;
  return { h: esc(cap(hers()) + ' new shifts are in'), p: esc('Through ' + shortDay(ns.to) + '. ' + (nb ? cap(plur(nb, 'thing')) + ' to book on her days off' : 'Nothing new to book on her days off') + (bad ? ', and ' : '.')) + (bad ? U.N(plur(bad, 'thing') + ' you booked ' + (bad === 1 ? 'is' : 'are') + ' now on a work day.') : ''), x: (S.tab === 'plan' ? (bad ? U.sm('See what moved', 'undo') : '') : U.sm('See Our week', 'tab', { tab: 'plan' })) + U.sm('OK', 'schedok') };
};
const workDays = () => Object.keys(S.cal?.work ?? {}).map(Number).filter(d => d >= today() && isWork(d)).sort((a, b) => a - b);
const workRow = d => { const w = winOf(d); return U.row(esc(d === today() ? 'Today' : d < today() + 7 ? wdLong(d) : shortDay(d)), esc((WEB ? 'You work ' : 'Works ') + span0(...shiftOf(d))), WEB ? { r: '', v: esc('Family time ' + span0(w[0], w[1])) } : { act: 'whours', d: { d }, v: esc(span0(w[0], w[1])), label: longDay(d) + ', family time ' + D.span(w[0], w[1]) + '. Change it' }); };
const workPart = () => {
  const t = today(), nm = cap(hers()), L = workDays(), wk = L.filter(d => d < t + 7).length;
  if (WEB) return L.length ? U.sec('Your work days', '<p class="s" style="margin-top:-12px;margin-bottom:18px">From ' + esc(theirs()) + ' phone, where the family time is set.</p>' + U.rows(L.slice(0, 6).map(workRow))) : '';
  if (S.calState !== 'granted') return U.sec(nm + ' work days', '<p class="para">They come from the shifts in your calendar, which never leaves this phone.</p><div class="acts">' + U.sm(S.calState === 'blocked' ? 'Open app settings' : 'Let it read my calendar', S.calState === 'blocked' ? 'settings' : 'askcal', null, { i: 'calendar' }) + '</div>');
  if (!S.prefs.shift) return U.sec(nm + ' work days', '<p class="para">The app can find her shifts in your calendar, and plan around them.</p><div class="acts">' + U.sm('Look for her shifts', 'shiftfind', null, { i: 'brief' }) + '</div>');
  if (!L.length) return U.sec(esc(nm) + ' work days', '<p class="para">None in the next six weeks of your calendar.</p>');
  const d = L[0], w = winOf(d), rest = L.slice(1).filter(x => x < t + 7);
  return U.sec(esc(nm) + ' work days', '<h3>' + esc((d === t ? 'Today' : d === t + 1 ? 'Tomorrow' : d < t + 7 ? wdLong(d) : shortDay(d)) + ', ' + span0(...shiftOf(d))) + '</h3><p class="s" style="margin-top:2px">Drag the ends to when all of you could go out.' + (S.wins[d] ? ' ' + U.a('Reset', 'wreset', { d }) : '') + '</p>' + winSlide(d) + (rest.length ? '<div style="margin-top:28px">' + U.rows(rest.map(workRow)) + '</div>' : '') + (L.length > 1 + rest.length ? '<div style="margin-top:22px">' + U.chs([U.ch('All ' + nw(L.length) + ' work days', 'works')]) + '</div>' : ''), wk ? cap(nw(wk)) + ' this week' : '');
};
const offPart = () => { const L = askOff(); if (!L.length) return ''; return U.sec('Good days to ask off', '<p class="s" style="margin-top:-12px">Each has something that needs booking soon, and ' + esc(hers()) + ' schedule isn’t out yet. ' + U.a('Send ' + (herName() ? esc(herName()) : 'her') + ' the list', 'askoff') + '</p><div class="dts">' + L.slice(0, 10).map(o => '<button class="dt"' + U.act('open', { id: o.r.id }) + '>' + esc(shortDay(o.r.day)) + '<small>' + esc(o.r.title.length > 22 ? o.r.title.slice(0, 22).replace(/\s+\S*$/, '') : o.r.title) + '</small></button>').join('') + '</div>'); };
const keptPart = () => {
  const t = today(), T = [...Object.values(S.saved).filter(r => r.day >= t).sort(byTime).map(r => r.title), ...Object.values(S.someday ?? {}).map(s => s.title), ...IDS.LIST.filter(p => S.ideas[p.id]).map(p => p.n)], n = T.length, ny = WEB ? 0 : yearList().length;
  return '<div class="in sec">' + U.rows([U.row('Saved for later', esc(n ? andList(n > 2 ? [T[0], T[1], nw(n - 2) + ' more'] : T) : 'Tap the star on anything to keep it here'), { act: 'saved', v: n || '' }), WEB ? '' : U.row('Our year', ny ? 'Outings, scores and photos' : 'Your outings, scores and photos land here', { act: 'year', v: ny || '' }), undoList().length ? U.row('Changed your mind?', 'Everything here can be taken back', { act: 'undo' }) : '']) + '</div>';
};
const ourWeekView = () => {
  textZoom(); const t = today(), L = Array.from({ length: 7 }, (_, i) => dayInfo(t + i)), g = weekGround(L), K = [['ink', 'Your plans', L.some(o => o.main)], ['nap', 'Nap', !WEB && little()], ['work', (WEB ? 'You work' : (herName() || 'She') + ' works'), L.some(o => o.work)], ['soft', 'On your calendar', L.some(o => o.S.some(s => s[2] === 'soft'))]].filter(k => k[2]), done = S.checkin.last === ciWeek(), sn = WEB ? null : schedNote(), asks = asksAll();
  let h = '<div style="height:18px"></div>' + U.hrsl() + '<div style="height:14px"></div>' + litRows(L) + '<div class="in"><p class="key">' + K.map(([k, w]) => '<span><i class="sg-' + k + '"></i>' + esc(w) + '</span>').join('') + '</p>' +
    (WEB ? '' : '<div class="hrow" style="margin-top:24px">' + (done ? U.btn('Look at the week again', 'checkin', null, { i: 'check', c: 'w1' }) : U.gold('Plan the week', 'checkin', null, { i: 'sparkle' })) + '</div>' + (done || weeksPlanned() > 1 ? '<p class="s" style="margin-top:12px;text-align:center">' + esc((done ? 'Done for this week. ' : '') + (weeksPlanned() > 1 ? cap(nw(weeksPlanned())) + ' weeks planned so far.' : '')) + '</p>' : '')) + '</div>';
  if (sn) h += '<div class="in" style="margin-top:32px"><div class="warn">' + ic('calendar') + '<div><h3>' + sn.h + '</h3><p class="s">' + sn.p + '</p><div class="acts">' + sn.x + '</div></div></div></div>';
  if (asks.length) h += U.head('Between you two') + U.line(endLast(asks.slice(0, 6).map(askLineOf)));
  return U.page([g.html, h + bookPart() + workPart() + offPart() + keptPart()], { art: g.art });   // 3.4: on its side the week's days are beside its picture
};

// ---------- SAVED FOR LATER: what you starred, the places you kept, and links with no date yet ----------
const savedView = () => {
  const t = today(), all = Object.values(S.saved).sort(byTime), nx = all.filter(r => r.day >= t), past = all.filter(r => r.day < t).reverse(), pl = IDS.LIST.filter(p => S.ideas[p.id]), sd = Object.values(S.someday ?? {}).sort((a, b) => b.at - a.at), n = nx.length + pl.length + sd.length;
  let h = '';
  if (nx.length) h += U.head('Coming up', '', 'What you starred, soonest first.') + U.line(endLast(nx.map(r => { const v = visitOf({ r }), q = answerOf(v), x = D.wxDay(S.wx, r.day); return { t: esc(r.day - t < 14 ? wdShort(r.day) + ' ' + D.partsOf(r.day).n : monDay(r.day)), t2: esc(r.start < 0 ? 'any time' : D.hm(r.start)), i: x ? wxGlyph(r.day) : icOf(r), h: esc(r.title), p: U.c(q.k === 'm' || q.k === 'y' ? '' : q.k, q.sh ? cap(q.sh) + '.' : q.a) + ' ' + esc(r.place ? shortPlace(r.place) + '.' : ''), r: U.tn(artOf(r), '', r.id), c: 'dy', open: ['open', { id: r.id }], label: r.title + ', ' + shortDay(r.day), x: '' }; })));
  if (sd.length) h += U.head('Someday', '', 'From links, with no date yet.') + U.line(endLast(sd.map(s => ({ i: 'star', h: esc(s.title), p: esc([s.place, s.cost].filter(Boolean).join('. ')) + (s.place || s.cost ? '. ' : ''), open: ['url', { url: s.url }], label: s.title + ', opens its page', x: '<div class="acts">' + U.sm('Pick a day', 'lkopen', { url: s.url }, { i: 'calendar' }) + U.sm('Let it go', 'lkdrop', { id: s.id }) + '</div>' })))).replace('<ol class="th"', '<ol class="th nt"');
  if (pl.length) h += U.sec('Places', U.rows(pl.map(p => { const sw = statusWords(p, t); return U.row(esc(p.n), esc(cap(awaySay(minsToPl(p))) + ', ' + sw.t.replace(/^Open now · /, 'open ').replace(/^(Open|Closed|Opens)/, x => x.toLowerCase()).replace(' · ', ', ')), { act: 'wplace', d: { id: p.id, d: t }, pic: U.pic(artOfP(p)) }); })));
  if (past.length) h += U.sec('Already happened', U.rows(past.slice(0, 30).map(r => U.row(esc(r.title), esc(shortDay(r.day)), { act: 'open', d: { id: r.id } }))), String(past.length));
  return U.plain('Saved for later', h || '<div class="in" style="margin-top:32px">' + U.btn('Find something', 'pfind', null, { i: 'search' }) + '</div>', { say: n ? esc(cap(nw(n)) + ' ' + (n === 1 ? 'thing' : 'things') + ' you didn’t want to lose.') : 'Tap the star on any event or place, and it waits here.' });
};

// ---------- CHANGED YOUR MIND? The way back from everything, in one place ----------
const undoList = () => {
  if (WEB) return []; const t = today(), L = [], bk = bookedList(), sk = Object.values(S.book).filter(m => m.s === 'skip').length;
  for (const o of bk) L.push({ i: 'check', h: esc(o.r.title), p: 'Booked, for ' + esc(shortDay(o.r.day)) + '. ' + (o.f.s === 'out' || o.f.s === 'clash' ? U.N(o.f.s === 'clash' ? 'Something else is on your calendar then.' : theirNm() + ' works then.') + ' ' : '') + U.a('Not booked after all', 'bunmark', { k: o.k }), open: ['open', { id: o.r.id }], label: o.r.title });
  if (sk) L.push({ i: 'x', h: 'Skipped', p: cap(plur(sk, 'thing')) + ' that needed booking. ' + U.a('Bring ' + (sk === 1 ? 'it' : 'them') + ' back', 'bunskip') });
  for (const p of upPlans()) L.push({ i: p.maybe ? 'clock' : 'calplus', h: esc(p.title), p: (p.maybe ? 'A maybe, ' : 'Planned, for ') + esc(shortDay(p.day)) + '. ' + (p.own && mine(p) ? 'You’ve got this one. ' + U.a('Hand it back', 'claim', { p: p.id }) + ' ' : '') + (offOk(p) ? U.a('Not going', 'rsvp', { p: p.id, v: 'no' }) : ''), open: [p.src === 'invite' ? 'invite' : 'outing', { p: p.id }], label: p.title });
  for (const o of offList()) L.push({ i: 'calx', h: esc(o.title), p: 'Not going, for ' + esc(shortDay(o.day)) + '. ' + U.a('Going after all', 'rsvp', { p: o.id, v: 'yes' }), open: planOpen(o), label: o.title });   // 3.7: called off, until its day has passed
  for (const d of [...new Set([...Object.keys(S.off).map(Number), ...Object.keys(S.rest).map(Number)])].filter(d => d >= t - 1 && (d >= t || S.rest[d])).sort((a, b) => a - b)) L.push({ i: 'ring', h: 'Kept free, on purpose', p: esc(shortDay(d) + (S.rest[d] ? ' and the day after. ' : '. ')) + U.a('Plan something after all', S.rest[d] ? 'unrest' : 'ounfree', { d }) });
  for (const r of Object.values(S.mine ?? {}).filter(r => r.day >= t).sort(byTime)) L.push({ i: 'web', h: esc(r.title), p: 'You added it from a link. ' + U.a('Take it out', 'mineoff', { id: r.id }), open: ['open', { id: r.id }], label: r.title });
  const sv = Object.values(S.saved).filter(r => r.day >= t).sort(byTime); for (const r of sv.slice(0, 8)) L.push({ i: 'star', h: esc(r.title), p: 'Saved for later. ' + U.a('Let it go', 'save', { id: r.id }), open: ['open', { id: r.id }], label: r.title });
  return L;
};
const undoView = () => { const L = undoList(); return U.plain('Changed your mind?', L.length ? U.line(endLast(L), 'margin-top:30px').replace('<ol class="th"', '<ol class="th nt"') : '<div class="in" style="margin-top:28px">' + U.note('Nothing to take back.', 'check') + '<p class="s" style="margin-top:14px">What you plan, book, skip, call off or keep free shows here, each with its way back.</p><div style="margin-top:18px">' + U.btn('Find something', 'pfind', null, { i: 'search' }) + '</div></div>', { say: 'Nothing here is final. The way back is always in the same line.' }); };

PANELS.bsort = () => U.hd('What comes first?') + U.rows(BSORTS.map(([k, w, s]) => choice(w, s, 'bsort', { v: k }, (S.prefs.bsort ?? 'urgent') === k ? 'check' : '')), 'tight');
const WEEK_ACTS = {
  bsortp: () => openPnl('bsort'), bsort: b => { S.prefs.bsort = b.dataset.v; store.set('prefs', S.prefs); closePnl(); paint(); },
  bookall: () => openPage('bookall'), saved: () => openPage('saved'), undo: () => openPage('undo'),
  unrest: b => { delete S.rest[+b.dataset.d]; delete S.off[+b.dataset.d]; delete S.off[+b.dataset.d + 1]; saveOff(); savePlans(); paint(); },
  mineoff: b => { const id = b.dataset.id, r = S.mine[id], star = S.saved[id]; if (!r) return; delete S.mine[id]; saveMine(); S.events = S.events.filter(e => e.id !== id); delete S.saved[id]; store.set('saved', S.saved); fresh(); toast('Taken out', 'Undo', () => { S.mine[id] = r; saveMine(); addMine(); if (star) { S.saved[id] = star; store.set('saved', S.saved); } fresh(); paint(); }); paint(); },   // Undo brings its star back, too
};
