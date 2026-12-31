'use strict';
// Lexington Family Events 3.12: the four ways Home can look, and what's under its answer. Asked for 29 Dec: "Go with your pick, and implement
// the other three you drew as well ... I want your pick plus the "tidy" and "one screen" and "boxes"". They're separate from the colors (Dark,
// Light, Phone colors), and picked in Settings, Look. The sky, the answer and its buttons are home.js's in all of them; what's here is the bar
// under them, the week (on one hill, or as a list), later, one screen, and boxes. Every one of them says her shift on every day, kept free or
// not, gives tomorrow one answer, and never calls a day off before her schedule is out that far (core.js, dayOff and dayUnk).
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).

const HSTYLES = [['hill', 'The hill', 'The week on one line, a day at a time'], ['tidy', 'Tidy', 'A list, with something for each day'], ['one', 'One screen', 'The next few things, and nothing to scroll'], ['boxes', 'Boxes', 'Each as big as what’s in it']];
// hday: the day opened under the week's hill. hmore: One screen's week, unfolded. htop: the pick at the top right now, or null. dlead: the idea a day's page was opened for
Object.assign(S, { hday: null, hmore: false, htop: null, dlead: null });
const homeKind = () => (WEB ? 'tidy' : HSTYLES.some(([k]) => k === S.prefs.hstyle) ? S.prefs.hstyle : 'hill');
const isTop = (d, o) => !!S.htop && S.htop.day === d && (!o || S.htop.key === o.key);
// a day's own picks: the idea you came for first, so the day's page says what Home said
const dayPicks = d => { const L = picksFor(d, DECK), o = S.dlead?.day === d ? S.dlead : null; return o ? [o, ...L.filter(x => sameAs(x) !== sameAs(o))].slice(0, DECK) : L; };

// ---------- THE BAR: the three other answers to "is this it?", right under it: another day, not up to it, or nothing at all ----------
// "The "plan a day" and "keep today empty" can stay, just make them better and not shoved at the bottom" (29 Dec). After 5 PM it's about tomorrow
const emptyDay = () => { const t = today(); for (let d = clock() >= 1020 ? t + 1 : t; d < t + 7; d++) if (!plansOn(d).some(p => !p.maybe)) return d; return null; };
const emptyBtn = () => {
  const t = today(), d = emptyDay(); if (d == null) return ''; const nm = d === t ? 'today' : d === t + 1 ? 'tomorrow' : wdShort(d), full = d <= t + 1 ? nm : wdLong(d);
  return keptFree(d) ? bar3Btn('check', cap(nm) + '’s empty', 'ounfree', { d }, cap(full) + ' is kept free, on purpose. Tap to undo', true) : bar3Btn('moon', 'Empty ' + nm, 'ofree', { d }, 'Keep ' + full + ' empty, on purpose');
};
const bar3Btn = (i, w, a, d, label, on = null) => '<button' + U.act(a, d) + (on == null ? '' : ' aria-pressed="' + on + '"') + ' aria-label="' + esc(label) + '">' + ic(i) + '<span>' + esc(w) + '</span></button>';
const bar3 = (st = 'margin-top:12px') => (WEB ? '' : '<div class="in" style="' + st + '"><div class="b3" role="group" aria-label="Or something else">' + bar3Btn('sparkle', 'Plan a day', 'mysat', null, 'Plan a day: one outing, around the nap') + bar3Btn('batt', 'Low energy', 'oneone', null, 'Low energy: a shorter day, just for today') + emptyBtn() + '</div></div>');

// ---------- THE WEEK'S FIRST WORDS: her next days off, then what's kept free ----------
const runsIn = L => { const R = []; for (const d of L) { const r = R.at(-1); if (r && r.b === d - 1) r.b = d; else R.push({ a: d, b: d }); } return R; };
const herWeekSay = L => {
  if (WEB || !knownWork()) return ''; const nm = theirNm(), F = L.filter(dayOff), u = L.find(dayUnk), link = w => '<b>' + U.a(esc(w), 'offdays', null, '', w + '. Her days off') + '</b>';
  if (F.length === L.length) return link(nm + '’s off all week.');
  const tail = u == null ? '' : ' Her shifts after ' + esc(lastShift() < L[0] ? 'that' : wdLong(lastShift())) + ' aren’t out yet.';
  if (F.length) return link(nm + '’s off ' + andList(runsIn(F).map(r => runWord(r.a, r.b))) + '.') + (F[0] > L[0] && F[0] - L[0] > 1 && L.filter(d => d < F[0]).every(isWork) ? ' She works until then.' : '') + tail;
  return u === L[0] ? esc(cap(hers())) + ' shifts aren’t out yet.' : u != null ? U.W(nm + ' works through ' + wdLong(lastShift()) + '.') + ' Her shifts after that aren’t out yet.' : U.W(nm + ' works every day this week.');
};
const keptWeekSay = L => { const R = runsIn(L.filter(d => keptFree(d) && !plansOn(d).length)).map(r => runWord(r.a, r.b)); return !R.length ? '' : 'Kept free: ' + (R.length > 1 ? R.slice(0, -1).join(', ') + ', and ' + R.at(-1) : R[0]) + '.'; };
const wkWords = (L, kept = true) => { const a = herWeekSay(L), b = (kept ? esc(keptWeekSay(L)) : '') || (a ? '' : weekTip()), hs = a && L.some(dayOff) ? '<span class="hs">' + ic('home') + '</span>' : ''; return (a ? '<p class="wks">' + hs + '<span>' + a + '</span></p>' : '') + (b ? '<p class="wks s">' + b + '</p>' : ''); };

// ---------- THE WEEK ON ONE HILL: seven days on the curved line, one of them open under it ----------
const wxWords = d => { const x = D.wxDay(S.wx, d); if (!x) return ''; const g = D.dayStory(S.wx, d, today(), clock())?.glyph ?? D.skyOf(x.code); return deg(x.hi) + ' and ' + String(D.SKYWORD[g] ?? 'fair').toLowerCase() + '.'; };
const hillDays = from => Array.from({ length: 7 }, (_, i) => from + i);
// what each day holds, the way the list has it; today is what's planned, else the pick at the top
const homeWeek = from => { const t = today(), L = weekBest(Math.max(from, t + 1), from > t ? 7 : 6); return from > t ? L : [{ d: t, pl: plansOn(t).find(p => !p.maybe) ?? plansOn(t)[0] ?? null, free: keptFree(t) && !plansOn(t).length, o: isTop(t) ? S.htop : null, top: isTop(t) }, ...L]; };
// the day that's open: the one tapped, else the next one with something in it that isn't kept free and isn't what's at the top already
const hillOpen = L => (S.hday != null && L.some(e => e.d === S.hday) ? S.hday : (L.find(e => e.d > today() && !e.top && !e.free && (e.pl || e.o)) ?? L.find(e => e.d > today() && dayOff(e.d)) ?? L[1]).d);
const homeHill = (L, on, { wx = true, act = 'hday' } = {}) => {
  const d0 = L[0].d, S1 = 13, y = i => S1 * (2 * (i + .5) / 7 - 1) ** 2, P2 = (a, b) => { let s = ''; for (let i = 0; i <= 24; i++) { const x = a + (b - a) * i / 24; s += (i ? 'L' : 'M') + f1(x * 100) + ' ' + f1(20 + S1 * (2 * x / 7 - 1) ** 2); } return s; };
  const R = monRuns(d0, d0 + 6), u = R.find(r => r.k === 'unk'), to = u ? u.a - d0 : 7, ln = (a, b, c, w, more = '') => '<path d="' + P2(a, b) + '" style="stroke:var(--' + c + ')" stroke-width="' + w + '" vector-effect="non-scaling-stroke"' + more + '/>';
  return '<div class="mhl hhl' + (wx ? ' wx' : '') + '" role="group" aria-label="The next seven days"><svg viewBox="0 0 700 60" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke-linecap="round">' + (to ? ln(0, to, 'gl', 2.6) : '') + (to < 7 ? ln(to + (to ? .12 : 0), 7, 'gh', 2.8, ' stroke-dasharray=".1 9"') : '') + R.filter(r => r.k === 'work').map(r => ln(r.a - d0 + .1, r.b - d0 + .9, 'work', 16, ' opacity=".16"') + ln(r.a - d0 + .1, r.b - d0 + .9, 'work', 7)).join('') + '</g></svg>' +
    L.map((e, i) => { const { d } = e, q = monKind(d), x = D.wxDay(S.wx, d); return '<button class="' + q + (d === on ? ' on' : '') + '" style="--y:' + f1(y(i)) + 'px"' + U.act(act, { d }) + ' aria-pressed="' + (d === on) + '" aria-label="' + esc(daySaid(d) + (e.o && !e.pl && !e.free ? ', ' + titleOf(e.o) : '')) + '">' + (d === today() ? '<em></em>' : q === 'off' && (WEB || knownWork()) ? '<span class="hs">' + ic('home') + '</span>' : '')   /* 3.12: with no shifts marked yet, a weekend isn't called her day off */  + '<span>' + esc(wdShort(d)) + '</span><b>' + D.partsOf(d).n + '</b>' + (!wx ? '' : x ? I.sky(D.dayStory(S.wx, d, today(), clock())?.glyph ?? D.skyOf(x.code)) + '<small>' + deg(x.hi) + '</small>' : '<small class="nx"></small>') + dayDot(d) + '</button>'; }).join('') + '</div>';
};
// her, first and in the same place, then what the day holds and its two buttons
const herSaid = d => { const o = herDay(d, true); return o ? '<i class="hin ' + o.k + '" aria-hidden="true">' + o.i + '</i>' + o.w + ' ' : ''; };
const hillDay = (e, { box = false } = {}) => {
  const { d, pl, free, o, top } = e, t = today(), nm = d === t ? 'Today' : d === t + 1 ? 'Tomorrow' : wdLong(d), hol = D.holidayOn(d), her = herSaid(d), wx = esc(wxWords(d)), see = U.sm(d === t ? 'The whole day' : 'See ' + esc(d === t + 1 ? 'tomorrow' : nm), d === t ? 'allday' : 'wday', { d }, { c: 'w1' });
  let h, p, pic = '', open = d === t ? ['allday', { d }] : ['wday', { d }], btns = see, links = '';
  if (pl) {
    const s = srcOf(pl), lv = pl.start >= 0 ? leaveAt(pl) : null; h = nm + ': ' + pl.title; pic = U.pic(artOfPlan(pl)); open = s.r ? ['open', { id: s.r.id }] : s.p ? ['wplace', { id: s.p.id, d }] : [pl.src === 'invite' ? 'invite' : 'outing', { p: pl.id }];
    p = her + (pl.maybe ? 'A maybe' + (pl.start >= 0 ? ', at ' + hmS(pl.start) : '') + '.' : lv != null ? U.Y('Leave at ' + hmS(lv) + '.') : U.Y('Any time.')) + ' ' + wx; btns = see + U.sm(pl.maybe ? 'See the plan' : 'Get ready', 'outing', { p: pl.id }, { i: pl.maybe ? 'clock' : 'bag', c: 'w1' });
  } else if (free) { h = nm + ', kept free'; p = her + (hol ? esc(hol) + '. ' : '') + wx; links = U.a('Plan something after all', 'ounfree', { d }); }
  else if (top) { h = nm + ': ' + titleOf(o); p = her + 'It’s the pick above. ' + wx; }
  else if (o) {
    const v = visitOfPick(o), b = o.r && bookSoon(o.r), work = isWork(d); h = nm + ': ' + titleOf(o); pic = U.pic(...pickArt(o)); open = o.r ? ['open', { id: o.r.id }] : ['wplace', { id: o.p.id, d }];
    p = her + (b ? U.N(b.how === 'Tickets' ? 'Book today.' : 'Sign up today.') + ' ' : '') + esc(work ? (v.who === 'kid' && v.s < winOf(d)[0] ? 'Just the two of you. ' : 'After ' + hmS(winOf(d)[0]) + '. ') : v.flex || o.p ? '' : 'At ' + hmS(v.s) + '. ') + wx;
    btns = U.sm('Keep it free', 'ofree', { d }, { i: 'moon', c: 'w1' }) + U.sm('Plan ' + esc(d === t + 1 ? 'tomorrow' : nm), 'hplan', { d }, { i: 'calplus', c: 'w1' });
  } else { h = nm + ': ' + (hol ? hol : 'an open day'); p = her + wx; btns = U.sm('Keep it free', 'ofree', { d }, { i: 'moon', c: 'w1' }) + U.sm('Plan ' + esc(d === t + 1 ? 'tomorrow' : nm), 'mysat', { d }, { i: 'calplus', c: 'w1' }); }
  const body = '<button class="row hdr"' + U.act(...open) + ' aria-label="' + esc(h + '. ' + (p.replace(/<svg.*?<\/svg>/g, '').replace(/<[^>]*>/g, ''))) + '">' + (pic ? '<div class="pc">' + pic + '</div>' : '') + '<div><h3>' + esc(h) + '</h3><p>' + p + '</p></div></button><div class="hrow" style="margin-top:14px">' + btns + '</div>' + (links ? '<p class="links">' + links + '</p>' : '');
  return '<div id="hday"' + (box ? '' : ' class="in' + (monKind(d) === 'off' && !WEB && knownWork() ? ' dlit' : '') + '"') + '>' + body + '</div>';
};
const weekOnHill = from => { const L = homeWeek(from), on = hillOpen(L); return U.head('This week', allBtn()) + '<div class="in" style="margin-top:-12px">' + wkWords(L.map(e => e.d)) + homeHill(L, on) + '</div><div style="margin-top:20px">' + hillDay(L.find(e => e.d === on)) + '</div>'; };

// ---------- THE WEEK AS A LIST (Tidy): days kept free in a row share one, days off are lit ----------
const weekRows = from => {
  const L = weekBest(from, 6), R = []; for (const e of L) { const r = R.at(-1); if (e.free && r?.free && monKind(r.d) === monKind(e.d)) r.z = e.d; else R.push({ ...e, z: e.d }); }
  return U.line(R.map((e, i) => (e.z > e.d ? keptStop(e, i === R.length - 1) : weekStop(e, i, R))));
};
const keptStop = ({ d, z }, end) => {
  const L = daysOf({ a: d, b: z }), n = L.length, X = L.map(q => D.wxDay(S.wx, q)?.hi).filter(x => x != null), lo = Math.min(...X), hi = Math.max(...X), H1 = L.map(q => D.holidayOn(q)).filter(Boolean), k = monKind(d), all = n === 2 ? ' both days.' : ' all ' + nw(n) + '.', o = herDay(d);
  return { t: esc(wdShort(d) + ' ' + D.partsOf(d).n), t2: 'to ' + esc(wdShort(z) + ' ' + D.partsOf(z).n), i: wxGlyph(d), c: 'dy' + (k === 'work' ? ' work' : o?.k === 'off' ? ' lt' : '') + (end ? ' end' : ''), h: '<span class="s">Kept free, on purpose</span>', p: (k === 'work' ? U.W(theirNm() + ' works' + all) + ' ' : o?.k === 'off' ? herMark(o) + U.B(theirNm() + '’s off' + all) + ' ' : o ? o.w + ' ' : '') + esc((X.length ? (deg(lo) === deg(hi) ? deg(hi) : deg(lo) + ' to ' + deg(hi)) + '. ' : '') + (H1.length ? andList(H1) + '.' : '')), open: ['wday', { d }], label: longDay(d) + ' to ' + longDay(z) + ', kept free' };
};
const herMark = o => '<i class="hi ' + o.k + '" aria-hidden="true">' + o.i + '</i>';
const weekAsList = from => U.head('This week', allBtn()) + '<div class="in" style="margin:-12px 0 20px">' + wkWords(hillDays(from).slice(0, 6), false) + '</div>' + weekRows(from);

// ---------- LATER: in the order it happens; what's true of all of them is said once ----------
const laterNote = L => { const n = L.length, free = n > 1 && L.every(o => o.free), just = n > 1 && L.every(o => o.just); return { free, just, say: free ? 'All ' + nw(n) + ' are free.' + (just ? ' Just show up.' : '') : just ? 'Just show up for any of them.' : '' }; };
const laterRows = (L, { free, just }) => { let was = null; return L.map((o, i) => { const same = o.d === was; was = o.d; return { t: same ? '' : esc(monDay(o.d)), t2: o.m >= 0 ? esc(D.hm(o.m)) : '', i: o.i, h: esc(o.h), p: o.p || (o.just && !just ? 'Just show up.' : ''), r: free ? '' : esc(o.price), open: o.open, label: o.h + ', ' + shortDay(o.d), c: i === L.length - 1 ? 'end' : '' }; }); };
const laterList = L => { const s = laterNote(L); return L.length ? U.head('Later', '', esc(s.say)) + U.line(laterRows(L, s)) : ''; };

// ---------- ONE SCREEN: more sky, then the next few things in the order they happen ----------
// how tall its sky is: what the rest leaves over, on this phone, with its text size. A small phone gets two things and less sky
const oneFits = () => { const z = textZoom(), room = innerHeight - 374 * Math.min(1.25, z) - 60; return room - 3 * 84 * z >= 236 ? { n: 3, H: Math.min(440, Math.round(room - 3 * 84 * z)) } : { n: 2, H: Math.max(232, Math.min(330, Math.round(room - 2 * 84 * z))) }; };
const lineStop = (dl, ev) => dl.L.find(s => s.open?.[0] === 'open' && s.open[1].id === ev.r.id) ?? evStop(ev.r, { v: ev.v });   // as the day's line says it: a light show is from the car
const oneLead = (L, i, who) => {
  const o = L[i], v = visitOfPick(o), t = today(), n = oneFits().n, c = clock(), [k, a] = leaveSay(v), her = o.day === t ? '' : herDay(o.day)?.w ?? '', R = [];
  R.push({ at: o.day * 1440 + v.s, t: o.day === t ? (c >= 1020 ? 'Tonight' : 'Today') : esc(wdShort(o.day) + ' ' + D.partsOf(o.day).n), t2: o.day === t ? hm0(v.s) : D.wxDay(S.wx, o.day) ? deg(D.wxDay(S.wx, o.day).hi) : '', i: o.day === t ? (o.r ? icOf(o.r) : o.p.cat.icon) : wxGlyph(o.day), h: esc(titleOf(o)), p: U.c(k, a) + ' ' + esc(homeSay(v)) + (her ? ' ' + her : ''), r: U.tn(...pickArt(o), o.key), c: isWork(o.day) && o.day !== t ? 'work' : '', open: o.r ? ['open', { id: o.r.id }] : ['wplace', { id: o.p.id, d: o.day }], label: titleOf(o) });
  const pl = upPlans().find(p => p.day > t && p.day < t + 7 && !p.maybe), off = offDays(28).find(d => d > t && d !== pl?.day), more = [];
  if (pl) more.push({ at: pl.day * 1440 + Math.max(0, pl.start), ...weekStop({ d: pl.day, pl }, 0, [1, 2]), c: isWork(pl.day) ? 'work' : '' });
  if (off != null && knownWork()) more.push({ at: off * 1440, t: esc(off < t + 7 ? wdShort(off) + ' ' + D.partsOf(off).n : monDay(off)), t2: D.wxDay(S.wx, off) ? deg(D.wxDay(S.wx, off).hi) : '', i: '<span class="hs">' + ic('home') + '</span>', h: esc(theirNm() + '’s off'), p: esc(offSay({ a: off, b: off })), c: 'lt', open: ['offdays', {}], label: theirNm() + '’s off ' + wdLong(off) });
  const dl = dayLine(t, who, new Set(S.htop?.day === t ? [S.htop.key] : []), 1), ev = dl.evs[0]; if (ev) { const s = lineStop(dl, ev); more.push({ ...s, at: t * 1440 + Math.max(0, ev.r.start), t: c >= 1020 ? 'Tonight' : 'Today', t2: ev.r.start < 0 ? 'any time' : hm0(ev.r.start), r: '' }); }
  if (ev && c >= 1020 && more.length > n - 1) more.unshift(more.pop());   // in the evening, tonight is the next thing
  R.push(...more.slice(0, n - 1)); R.sort((a1, b1) => a1.at - b1.at); R.at(-1).c = ((R.at(-1).c ?? '') + ' end').trim();
  return '<div class="ones">' + U.line(R, 'margin-top:12px') + '</div><div class="in" id="pkb" style="margin-top:28px"><div class="hrow">' + pickBtns(L, i, v, o.day === t ? 'Plan it' : 'Plan ' + (o.day === t + 1 ? 'tomorrow' : wdLong(o.day))) + '</div></div>';
};
const oneMore = () => '<div class="in" style="margin-top:8px;text-align:center"><button class="btn sm no hm1"' + U.act('hmore') + ' aria-expanded="' + S.hmore + '"><span>' + (S.hmore ? 'Fold the week' : 'The rest of the week') + '</span>' + ic(S.hmore ? 'up' : 'down') + '</button></div>';

// ---------- BOXES: each as big as what's in it ----------
const boxLead = (L, i) => {
  const o = L[i], v = visitOfPick(o), [k, a] = leaveSay(v), q = answerOf(v), t = today(), w = pickLabel(v);
  return '<div class="in" style="margin-top:12px"><div class="bx bxp"><button class="bxi"' + openOfPick(o) + ' aria-label="' + esc(titleOf(o) + ', opens its page') + '">' + U.pic(...pickArt(o)) + '</button><div class="bxw"><p class="k"><span>' + esc(o.day === t || /tomorrow|for \w+day/i.test(w) ? w : (o.day === t + 1 ? 'Tomorrow' : wdLong(o.day)) + ', b' + w.slice(1)) + '</span></p><div class="big">' + esc(titleOf(o)) + '</div><p class="say">' + (q.k === 'n' ? answerHtml(q) : U.c(k, a) + ' ' + esc(homeSay(v))) + '</p><p>' + esc(factsOf(v)) + '</p></div><div class="hrow" id="pkb">' + pickBtns(L, i, v) + '</div></div></div>';
};
const boxOf = (body, act, label, cl = '') => '<button class="bx ' + cl + '"' + act + ' aria-label="' + esc(label) + '">' + body + '</button>';
const boxTwo = who => {
  const t = today(), c = clock(), dl = dayLine(t, who, new Set(S.htop?.day === t ? [S.htop.key] : []), 1), ev = dl.evs[0], bed = little() && c < BED() ? 'Bedtime’s at ' + hmB(BED()) + '.' : '', h = ev ? nameShort(ev.r.title) : 'Nothing else', s = ev ? lineStop(dl, ev) : null, k = c >= 1020 ? 'Tonight' : 'Also today';
  const a = boxOf('<span class="bxk">' + k + ic(ev ? icOf(ev.r) : 'moon') + '</span><h3>' + esc(h) + '</h3><p>' + (ev ? (ev.r.start < 0 ? 'Any time. ' : 'At ' + esc(hmS(ev.r.start)) + '. ') + s.p + ' ' : 'The rest is yours. ') + esc(bed) + '</p>', ev ? U.act('open', { id: ev.r.id }) : U.act('allday', { d: t }), k + ', ' + h);
  const F = offDays(28), d = F.find(q => q >= t); if (!knownWork()) return '<div class="in">' + a + '</div>';
  const b = d == null ? boxOf('<span class="bxk">' + ic('brief') + '</span><p>' + esc(cap(hers())) + ' days off</p><h3>Not out yet</h3>', U.act('offdays'), cap(hers()) + ' days off aren’t out yet') : boxOf(ic('home') + '<p>' + esc(theirNm()) + '’s off</p><div class="big">' + esc(d === t ? 'Today' : d === t + 1 ? 'Tomorrow' : d < t + 7 ? wdLong(d) : monDay(d)) + '</div>', U.act('offdays'), theirNm() + '’s off ' + (d < t + 7 ? wdLong(d) : monDay(d)) + '. Her days off', 'bxo');
  return '<div class="in bx2">' + a + b + '</div>';
};
const boxWeek = from => { const L = homeWeek(from), on = hillOpen(L); return '<div class="in"><div class="bx">' + U.hd('This week', allBtn()) + (keptWeekSay(L.map(e => e.d)) ? '<p class="s bxs">' + esc(keptWeekSay(L.map(e => e.d))) + '</p>' : '') + homeHill(L, on, { wx: false }) + '</div></div><div class="in"><div class="bx' + (monKind(on) === 'off' && knownWork() ? ' bxl' : '') + '">' + hillDay(L.find(e => e.d === on), { box: true }) + '</div></div>'; };
const boxLater = L => { if (!L.length) return ''; const s = laterNote(L); let was = null; return '<div class="in"><div class="bx">' + U.hd('Later') + (s.say ? '<p class="s bxs">' + esc(s.say) + '</p>' : '') + '<div class="bxr">' + L.map(o => { const same = o.d === was; was = o.d; return '<button' + U.act(...o.open) + ' aria-label="' + esc(o.h + ', ' + shortDay(o.d)) + '"><b>' + (same ? '' : esc(monDay(o.d))) + '</b><span>' + esc(o.h) + '</span></button>'; }).join('') + '</div></div></div>'; };

// ---------- WHAT'S UNDER THE ANSWER ----------
const tonightPart = (t, who, leads, pl) => {
  const c = clock(), dl = dayLine(t, who, leads), hol = D.holidayOn(t), closed = /Christmas Day|Thanksgiving/.test(hol ?? '');
  const add = WEB ? '' : U.ch('Add a plan', 'planown', { d: t }, { i: 'add' });   // 3.15
  return U.head(pl ? 'Today' : c >= 1020 ? 'Tonight' : 'Also today', WEB ? '' : whoBtn(t, who), closed ? 'It’s ' + esc(hol) + ', so most places are closed.' : '') + (dl.L.length ? U.line(dl.L) : '<div class="in">' + U.note('Nothing else today.', 'moon') + '</div>') +
    (dl.more || add ? '<div class="in" style="margin-top:22px">' + U.chs([dl.more ? U.ch('All ' + nw(thingsIn(t)) + ' today', 'allday', { d: t }) : '', add]) + '</div>' : '');
};
const homeUnder = ({ t, who, leads, pl, night, one, boxes, notes }) => {
  const kind = homeKind(), ev = S.events.length > 0, from = night ? t + 1 : t, lt = ev ? laterItems(t + 7) : []; let h = night ? '' : bar3(boxes ? 'margin-top:10px' : 'margin-top:12px');
  h += notes; if (boxes) return '<div class="bxs1">' + h + (ev ? boxTwo(who) + boxWeek(from) + boxLater(lt) : '') + '</div>';
  if (one) { h += oneMore(); if (!S.hmore) return h; }
  if (!night && ev) h += tonightPart(t, who, leads, pl);
  if (ev) h += kind === 'tidy' ? weekAsList(night ? t + 2 : t + 1) : weekOnHill(from);
  return h + laterList(lt);
};

// ---------- PICKING ONE: Settings, Look ----------
// each drawn small, in the look you have: the sky and its line, the picture, and what's under it
const homePic = k => {
  const bar = (x, y, w, h = 4, c = 'soft', r = 2) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" style="fill:var(--' + c + ')"/>', box = (x, y, w, h, c = 'fillf') => bar(x, y, w, h, c, 6), H = k === 'one' ? 56 : 36, hill = (y, w1 = 84) => '<path d="M' + (42 - w1 / 2) + ' ' + (y + 5) + 'Q42 ' + (y - 5) + ' ' + (42 + w1 / 2) + ' ' + (y + 5) + '" style="fill:none;stroke:var(--work);stroke-width:3"/>', house = (x, y) => '<circle cx="' + x + '" cy="' + y + '" r="4" style="fill:var(--ink)"/>';
  const body = k === 'hill' ? box(8, 44, 68, 24, 'gp') + bar(8, 74, 40, 5, 'ink') + bar(8, 84, 68, 9, 'fillf', 4) + hill(108, 68) + house(70, 110) + [12, 22, 32, 42, 52, 62].map(x => bar(x - 2, 118, 5, 3)).join('') + box(8, 128, 20, 16, 'gp') + bar(33, 131, 34, 4, 'ink') + bar(33, 139, 26, 3) + bar(8, 153, 60, 3) + bar(8, 160, 48, 3)
    : k === 'tidy' ? box(8, 44, 68, 24, 'gp') + bar(8, 74, 40, 5, 'ink') + bar(8, 84, 68, 9, 'fillf', 4) + [102, 116, 130, 144].map((y, i) => (i === 3 ? box(5, y - 5, 74, 15) : '') + bar(8, y, 11, 4, 'ink') + bar(26, y, 34, 4) + (i % 2 ? '' : bar(66, y - 2, 10, 8, 'gp', 3))).join('') + bar(8, 160, 48, 3)
    : k === 'one' ? [70, 86, 102].map((y, i) => (i === 2 ? box(5, y - 5, 74, 15) : '') + bar(8, y, 11, 4, 'ink') + bar(26, y, 34, 4) + (i === 1 ? bar(66, y - 3, 10, 10, 'gp', 3) : '')).join('') + bar(8, 122, 20, 9, 'fillf', 4) + bar(31, 122, 45, 9, 'go2', 4) + bar(8, 135, 68, 9, 'fillf', 4)
    : box(6, 42, 72, 34, 'gp') + bar(12, 64, 36, 5, 'ink') + box(6, 79, 72, 11) + box(6, 93, 42, 20) + box(51, 93, 27, 20, 'ink') + box(6, 116, 72, 20) + hill(125, 60) + box(6, 139, 72, 14) + box(6, 156, 72, 10);
  return '<svg viewBox="0 0 84 168" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path d="M0 0H84V' + H + 'Q42 ' + (H - 10) + ' 0 ' + H + 'Z" style="fill:var(--gn)"/><path d="M0 ' + H + 'Q42 ' + (H - 10) + ' 84 ' + H + '" style="fill:none;stroke:var(--gl);stroke-width:1.6"/>' + bar(8, 9, 26, 6, 'ink') + bar(8, 19, 18, 3, 'ink') + body + '</svg>';
};
const homesPick = () => (WEB ? '' : '<div class="in opt" data-opt="homes" id="homes" style="margin-top:36px"><h2>Home</h2><p class="s" style="margin-top:2px">' + esc(HSTYLES.find(([k]) => k === homeKind())[2]) + '. Any of them works with any look.</p><div class="lks lk4" role="group" aria-label="What Home looks like">' + HSTYLES.map(([k, w, s]) => '<button class="' + (homeKind() === k ? 'on' : '') + '" aria-pressed="' + (homeKind() === k) + '" aria-label="' + esc(w + '. ' + s) + '"' + U.act('hstyle', { v: k }) + '><span>' + homePic(k) + '</span><b>' + esc(w) + '</b></button>').join('') + '</div></div>');

const HOMES_ACTS = {
  hstyle: b => { S.prefs.hstyle = b.dataset.v; S.hday = null; S.hmore = false; optLog('homes'); store.set('prefs', S.prefs); paint(); },
  hday: b => { S.hday = +b.dataset.d; paint(); const e = $('#hday'); if (e) requestAnimationFrame(() => e.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' })); },
  hmore: () => { S.hmore = !S.hmore; paint(); },
  // the idea shown for a day, on that day's own page, first of its picks: Plan it is right there
  hplan: b => { const d = +b.dataset.d; S.dlead = homeWeek(today()).find(e => e.d === d)?.o ?? null; ACTS.wday({ dataset: { d: String(d) } }); },
};
