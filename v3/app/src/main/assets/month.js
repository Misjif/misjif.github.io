'use strict';
// Lexington Family Events 3.11: Our month, the other side of Our week: four weeks of her work days and days off, how far her schedule is out,
// and your plans. Asked for 29 Dec: "I want the ability to see up to 4 weeks out, not just 1 week", without touching how Our week reads; and of
// the three ways it was drawn, "perhaps the different styles can all be included somehow? I like it all". So it's one page with a switch: a
// calendar, a hill for each week, or only her days off, and it opens the way it was left. It took over from two older pages: her days off (ten
// days ahead) and the list of every work day; what those could do is all here. Nothing's guessed: after her last shift, "not out yet" (core.js).
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).

const MDAYS = 28, MLOOKS = [['cal', 'Calendar'], ['hills', 'Hills'], ['days', 'Days off']];
// mon: Our month is showing on Our week's tab. mlook: how it was asked for just now (her days off, from Home or the widget), not kept. mday: the day tapped. mopen: the stretches opened up, by their first day
Object.assign(S, { mon: false, mlook: null, mday: null, mopen: [] });
const monLook = () => S.mlook ?? (MLOOKS.some(([k]) => k === S.prefs.mstyle) ? S.prefs.mstyle : 'cal');
// what a day is: work, off, unk (not out yet), or nothing in particular. While her shifts aren't marked, weekends and holidays are the days off, as before
const monKind = d => (isWork(d) ? 'work' : dayOff(d) ? 'off' : dayUnk(d) ? 'unk' : isOffish(d) ? 'off' : '');
const isOffish = d => { const wd = D.partsOf(d).weekday; return wd === 0 || wd === 6 || workOff(d); };
const monRuns = (a, z) => { const L = []; for (let d = a; d <= z; d++) { const k = monKind(d), l = L.at(-1); if (l?.k === k) l.b = d; else L.push({ k, a: d, b: d }); } return L; };
const daysOf = r => Array.from({ length: r.b - r.a + 1 }, (_, i) => r.a + i);
const isOpenDay = d => !plansOn(d).length && !keptFree(d);
// Jan 4 and 5, Jan 9 to 12, Jan 31 and Feb 1
const dateSpan = (a, b) => monDay(a) + (a === b ? '' : (b === a + 1 ? ' and ' : ' to ') + (D.partsOf(a).month === D.partsOf(b).month ? D.partsOf(b).n : monDay(b)));
const dayNamed = d => (d === today() ? 'today' : wdLong(d)), runWord = (a, b) => (a >= today() + 7 ? dateSpan(a, b) : a === b ? dayNamed(a) : dayNamed(a) + (b === a + 1 ? ' and ' : ' through ') + (b < today() + 7 || b === a + 1 ? wdLong(b) : monDay(b)));
const colW = () => { const w = document.documentElement.clientWidth || 412; return onSide() ? w - sideL() - 52 : Math.min(w, 640); };   // how wide the page's words run

// ---------- THE TOP: the same sky and hill as Our week, four weeks long, and a sentence: how many days off, and the next ones ----------
const monSay = () => {
  const L = offDays(MDAYS), n = L.length, last = lastShift(), t = today(); if (!knownWork()) return 'Weekends and holidays, until her shifts are marked.';
  if (!n) return last < t ? cap(hers()) + ' shifts aren’t out yet.' : 'No days off through ' + (last < t + 7 ? wdLong(last) : monDay(Math.min(last, t + MDAYS - 1))) + '.';
  const end = a => { while (L.includes(a + 1)) a++; return a; }, a = L[0], b = end(a), more = L.find(d => d > b);
  return cap(plur(n, 'day')) + ' off. ' + (a !== t ? 'Next: ' + runWord(a, b) : more ? cap(runWord(a, b)) + ', then ' + runWord(more, end(more)) : cap(runWord(a, b))) + '.';
};
const monGround = () => {
  const t = today(), H = onSide() && splitNow() ? Math.max(250, vhNow() - 74) : 250, w = skyNow(t), R = monRuns(t, t + MDAYS - 1), u = R.find(r => r.k === 'unk'), at = Math.max(.1, Math.min(.9, clock() / 1440));
  return { art: skyArt(w.phase, w.kind), html: ground({ H, inner: paintedSky({ phase: w.phase, kind: w.kind, day: t, H }), scale: [0, MDAYS], S: R.filter(r => r.k === 'work').map(r => [r.a - t + .05, r.b - t + .95, 'work']), unk: u ? u.a - t : null, marks: [[at, 'Now', 'c', '', 9], ...[7, 14, 21].map(i => [i, monDay(t + i), 'c', '', 1])], at, veil: /^(snow|cloud)/.test(skyFile(w.phase, w.kind)) ? 'sn' : 'pt', head: headTop('Our month', esc(monSay()), ['Week', 'mweek', 'Back to Our week']) }) };
};

// ---------- A DAY, OPENED: its row from Our week, and what can be done with it ----------
const famRow = d => { const w = winOf(d); return '<div style="margin-top:14px">' + U.row('Family time', 'When you’re all free', { act: 'whours', d: { d }, v: esc(span0(w[0], w[1])), label: longDay(d) + ', family time ' + D.span(w[0], w[1]) + '. Change it' }) + '</div>'; };
const dayActs = (o, main = true) => {
  const d = o.d, q = S.oplan?.day === d ? S.oplan : null, fam = o.work ? famRow(d) : '';
  if (q) return q.none ? '<p class="s" style="margin-top:14px">Nothing fits that day. ' + U.a('Look in Find', 'allday', { d }) + ', or ' + U.a('keep it free', 'ofree', { d }) + '.</p>' : offPick(q);
  if (o.main) return fam + '<p class="links">' + (offOk(o.main) ? U.a('Change the time', 'retime', { p: o.main.id }) : '') + U.a('Add another plan', 'planown', { d }) + '</p>';
  if (keptFree(d)) return fam + '<p class="links">' + afterAll(d) + '</p>';
  const A1 = [o.work ? '' : ['Plan something', 'oplan', 'sparkle'], ['Add your own', 'planown', 'add'], ['Keep it free', 'ofree', '']].filter(Boolean);   // 3.15: any plan, on any day
  return fam + (main && !o.work ? '<div class="acts" style="margin-top:18px">' + A1.map(([w, a, i]) => U.sm(w, a, { d }, { i, label: w + ', ' + longDay(d) })).join('') + '</div>' : '<p class="links">' + A1.map(([w, a]) => U.a(w, a, { d }, '', w + ', ' + longDay(d))).join('') + '</p>');
};
// a day kept free, planned after all: by itself, or the rest weekend it's part of
const afterAll = d => { const by = S.rest[d] ? d : S.rest[d - 1] && !S.off[d] ? d - 1 : null; return U.a('Plan something after all', by == null ? 'ounfree' : 'unrest', { d: by ?? d }); };
const dayCard = d => { const o = dayInfo(d, { ideas: isWork(d), full: true }), h = dayRow(o, dayActs(o)); return '<div id="mday">' + (monKind(d) === 'off' ? '<div class="dlit">' + h + '</div>' : h) + '</div>'; };
// how a day is read out: what she does, and what's planned
const daySaid = d => { const k = monKind(d), o = herDay(d, true), P1 = plansOn(d); return longDay(d) + (d === today() ? ', today' : '') + ', ' + (o ? o.w.replace(/<[^>]*>/g, '').replace(/\.$/, '') : k === 'off' ? 'a weekend or a holiday' : 'a weekday') + (P1.length ? ', ' + andList(P1.map(p => p.title)) : keptFree(d) ? ', kept free' : ''); };
const dayDot = d => (plansOn(d).length ? '<i class="pd"></i>' : busyOf(d).length ? '<i class="pd so"></i>' : '');

// ---------- 1. A CALENDAR, Sunday to Saturday: weekends always line up ----------
const monCal = () => {
  const t = today(), z = t + MDAYS - 1, d0 = t - D.partsOf(t).weekday, d9 = z + 6 - D.partsOf(z).weekday, sel = S.mday ?? offDays(MDAYS)[0] ?? t;
  const hrs = d => (S.cal.work[d].s == null ? null : shiftOf(d).map(hmB)), long = h => h.join(' to ').length * 6.3 * textZoom() + 3 > (colW() - 2 * gE()) / 7;   // hours like 7:30 to 4:30 take two lines
  const cell = d => {
    if (d < t) return '<span class="md gone"><b>' + D.partsOf(d).n + '</b></span>';
    const k = monKind(d), wd = D.partsOf(d).weekday, a1 = wd === 0 || d === t || monKind(d - 1) !== k, z1 = wd === 6 || monKind(d + 1) !== k, n = D.partsOf(d).n, h = k === 'work' ? hrs(d) : null;
    return '<button class="md ' + k + (a1 ? ' a1' + (wd === 0 && d > t && monKind(d - 1) === k ? ' ca' : '') : '') + (z1 ? ' z1' + (wd === 6 && d < d9 && monKind(d + 1) === k ? ' cz' : '') : '') + (n === 1 ? ' m1' : '') + (d === sel ? ' on' : '') + '"' + U.act('mday', { d }) + ' aria-pressed="' + (d === sel) + '" aria-label="' + esc(daySaid(d)) + '"><b>' + (n === 1 ? esc(monDay(d)) : n) + '</b>' + (k === 'work' ? '<s>' + (h ? esc(h[0]) + ' to' + (long(h) ? '<br>' : ' ') + esc(h[1]) : 'Works') + '</s>' : '') + (k === 'off' && d !== t ? '<span class="hs">' + ic('home') + '</span>' : '') + (k === 'work' || k === 'unk' ? '<u></u>' : '') + (d === t ? '<em></em>' : '') + dayDot(d) + '</button>';
  };
  const all = daysOf({ a: d0, b: d9 }), kinds = new Set(all.filter(d => d >= t).map(monKind)), now0 = offDays(MDAYS), R = monRuns(t, z).filter(r => r.k === 'off').map(r => (r.a === t && now0[0] !== t ? { ...r, a: t + 1 } : r)).filter(r => r.b >= r.a);   // today counts until the evening
  return '<div class="in"><div class="mg" role="group" aria-label="' + esc(dateSpan(t, z)) + '">' + daysOf({ a: d0, b: d0 + 6 }).map(d => '<i aria-hidden="true">' + esc(wdShort(d)) + '</i>').join('') + all.map(cell).join('') + '</div>' + monKey(kinds, all.filter(d => d >= t)) + '</div><div class="mdc">' + dayCard(sel) + '</div>' +
    (R.length ? U.sec('Days off', U.rows(R.map(r => U.row(esc(cap(r.a === r.b ? dayNamed(r.a) : (r.a === t ? 'Today' : wdShort(r.a)) + (r.b === r.a + 1 ? ' and ' : ' to ') + wdShort(r.b))), esc(dateSpan(r.a, r.b) + '. ' + offSay(r, true)), { act: 'mrun', d: { d: r.a }, r: 'up', label: dateSpan(r.a, r.b) + '. Show it in the calendar' }))), cap(nw(now0.length))) : '');
};
const monKey = (K, L) => '<p class="key mk">' + [K.has('work') ? ['<i class="sg-work"></i>', theirNm() + ' works'] : '', K.has('off') ? ['<span class="hs">' + ic('home') + '</span>', 'Off'] : '', L.some(d => plansOn(d).length) ? ['<i class="pd"></i>', 'Plans'] : '', L.some(d => !plansOn(d).length && busyOf(d).length) ? ['<i class="pd so"></i>', 'On your calendar'] : '', K.has('unk') ? ['<i class="dq"></i>', 'Not out yet'] : ''].filter(Boolean).map(([i, w]) => '<span>' + i + esc(w) + '</span>').join('') + '</p>';
// what's on a stretch of days off, in a few words
const offSay = (r, short = false) => {
  const L = daysOf(r), one = L.length === 1, on = d => (one ? '' : ' on ' + wdLong(d)), P1 = L.flatMap(d => plansOn(d).map(p => p.title + on(d))), K1 = L.filter(keptFree), H1 = L.filter(d => D.holidayOn(d)).map(d => (one ? 'It’s ' : wdLong(d) + ' is ') + D.holidayOn(d));
  const a = P1.length ? andList(P1.length > 2 ? [P1[0], nw(P1.length - 1) + ' more'] : P1) + '.' : K1.length === L.length ? 'Kept free, on purpose.' : K1.length ? andList(K1.map(wdLong)) + (K1.length === 1 ? '’s' : ' are') + ' kept free.' : one ? (busySay(r.a) || 'Nothing planned yet.') : cap(nw(L.length)) + (short ? '' : ' days off') + ' in a row.';
  return cap(a) + (H1.length ? ' ' + andList(H1.slice(0, 2)) + '.' : '');
};

// ---------- 2. HILLS: Our week's own line, one for each week from today. A tap on a day opens it right under its hill, hours and all ----------
const monHills = () => {
  const t = today(), last = lastShift(), S1 = 15, y = i => S1 * (2 * (i + .5) / 7 - 1) ** 2, P2 = (a, b) => { let s = ''; for (let i = 0; i <= 20; i++) { const x = a + (b - a) * i / 20; s += (i ? 'L' : 'M') + f1(x * 100) + ' ' + f1(20 + S1 * (2 * x / 7 - 1) ** 2); } return s; }, kinds = new Set(daysOf({ a: t, b: t + MDAYS - 1 }).map(monKind));
  const ln = (a, b, c, w, more = '') => '<path d="' + P2(a, b) + '" style="stroke:var(--' + c + ')" stroke-width="' + w + '" vector-effect="non-scaling-stroke"' + more + '/>';
  return '<div class="mhs">' + [0, 1, 2, 3].map(k => {
    const d0 = t + 7 * k, L = daysOf({ a: d0, b: d0 + 6 }), R = monRuns(d0, d0 + 6), n = L.filter(d => monKind(d) === 'off').length, u = R.find(r => r.k === 'unk'), to = u ? u.a - d0 : 7, op = S.mday != null && L.includes(S.mday) ? S.mday : null;
    const say = !u ? (n === 7 ? 'All week off' : n ? cap(plur(n, 'day')) + ' off' : 'No days off') : !to ? 'Not out yet' : 'Shifts out through ' + wdLong(last);
    return '<div class="in mh"><div class="mhh"><h3>' + esc(k ? dateSpan(d0, d0 + 6) : 'This week') + '</h3><span>' + esc(say) + '</span></div><div class="mhl"><svg viewBox="0 0 700 60" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke-linecap="round">' + (to ? ln(0, to, 'gl', 2.6) : '') + (to < 7 ? ln(to + (to ? .12 : 0), 7, 'gh', 2.8, ' stroke-dasharray=".1 9"') : '') + R.filter(r => r.k === 'work').map(r => ln(r.a - d0 + .1, r.b - d0 + .9, 'work', 16, ' opacity=".16"') + ln(r.a - d0 + .1, r.b - d0 + .9, 'work', 7)).join('') + '</g></svg>' +
      L.map((d, i) => { const q = monKind(d); return '<button class="' + q + (d === op ? ' on' : '') + '" style="--y:' + f1(y(i)) + 'px"' + U.act('mday', { d }) + ' aria-expanded="' + (d === op) + '" aria-label="' + esc(daySaid(d)) + '">' + (d === t ? '<em></em>' : q === 'off' ? '<span class="hs">' + ic('home') + '</span>' : '') + '<span>' + esc(wdShort(d)) + '</span><small>' + D.partsOf(d).n + '</small>' + dayDot(d) + '</button>'; }).join('') + '</div></div>' + (op == null ? '' : '<div class="mdc">' + dayCard(op) + '</div>');
  }).join('') + '</div><div class="in">' + monKey(kinds, daysOf({ a: t, b: t + MDAYS - 1 })) + '</div>';
};

// ---------- 3. HER DAYS OFF, down one line: a stretch of work folds to one line, a stretch of days off opens up, ready to plan ----------
const runTitle = r => [r.a, r.b].filter((d, i) => !i || d !== r.a).map(d => (d === today() ? 'Today' : wdShort(d)) + ' ' + monDay(d)).join(r.b === r.a + 1 ? ' and ' : ' to ');
const workLine = (r, more = 0) => {
  const L = more ? workDays().filter(d => d >= r.a) : daysOf(r), n = L.length, on = S.mopen.includes(r.a), H1 = new Set(L.map(d => (S.cal.work[d].s == null ? '' : span0(...shiftOf(d))))), hr = H1.size === 1 && [...H1][0] ? ', ' + [...H1][0].replace(/ /g, '\u00a0') : '', t = today();
  const say = more ? 'Through ' + monDay(L.at(-1)) + '.' : (n === 1 ? (r.a === t ? 'Today' : wdLong(r.a)) : r.a === t ? 'Through ' + wdLong(r.b) : wdLong(r.a) + (n === 2 ? ' and ' : ' to ') + wdLong(r.b)) + hr + '.';
  return '<div class="ms work"><button class="msh"' + U.act('mopen', { d: r.a }) + ' aria-expanded="' + on + '"><p>' + U.W((WEB ? 'You work ' : 'Works ') + (more ? nw(n) + (n === 1 ? ' more day' : ' more days') : plur(n, 'day')) + '.') + ' ' + esc(say) + '</p>' + ic(on ? 'up' : 'down') + '</button>' + (on ? '<div class="msb">' + U.rows(L.map(workRow)) + '</div>' : '') + '</div>';
};
const offRun = r => {
  const L = daysOf(r), one = L.length === 1, open = L.filter(isOpenDay), q = S.oplan && L.includes(S.oplan.day) ? S.oplan : null, on = S.mopen.includes(r.a), pl = L.flatMap(d => plansOn(d))[0]; let x = '';
  if (q) x = (one ? '' : '<p class="s" style="margin-top:14px">For ' + esc(dayNamed(q.day)) + '</p>') + dayActs({ d: q.day }).replace('margin-top:18px', 'margin-top:12px');
  else if (!on) x = '<p class="links">' + (open.length ? U.a('Plan something', 'oplan', { d: open.find(d => d !== today() || picksFor(d, 1).length) ?? open[0] }, '', 'Plan something, ' + dateSpan(r.a, r.b)) + U.a(open.length > 1 ? 'Keep them free' : 'Keep it free', 'orun', { d: r.a, e: r.b }, '', 'Keep ' + dateSpan(r.a, r.b) + ' free') : pl ? U.a('Look at it', ...(planOpen(pl) ?? ['outing', { p: pl.id }])) : one ? afterAll(r.a) : '') + '</p>';
  return '<div class="dlit ms off"><button class="msh"' + U.act('mopen', { d: r.a }) + ' aria-expanded="' + on + '"><span class="hs">' + ic('home') + '</span><h3>' + esc(runTitle(r)) + '</h3>' + ic(on ? 'up' : 'down') + '</button><div class="msb">' + (on && !q ? '' : '<p class="s">' + esc(offSay(r)) + '</p>') + x + '</div>' + (on && !q ? '<div class="msd">' + L.map(d => { const o = dayInfo(d, { ideas: false }); return dayRow(o, dayActs(o, false)); }).join('') + '</div>' : '') + '</div>';
};
const monList = () => {
  const t = today(), z = t + MDAYS - 1, R = monRuns(t, z), later = workDays().filter(d => d > z), open = offDays(MDAYS).filter(isOpenDay).length, last = lastShift();
  return '<div class="mls">' + R.map(r => (r.k === 'work' ? workLine(r) : r.k === 'off' ? offRun(r) : r.k === 'unk' ? '<div class="ms unk"><div class="msb"><h3 class="s">' + esc(last < t ? cap(hers()) + ' shifts' : 'After ' + wdShort(last) + ' ' + monDay(last)) + '</h3><p class="m">' + (last < t ? 'Not' : 'Shifts aren’t') + ' out yet.</p></div></div>' : '')).join('') + (later.length ? workLine({ a: later[0] }, 1) : '') + '</div><div class="in" style="margin-top:30px">' +
    U.rows([open > 1 ? U.row(open === 2 ? 'Keep both free' : 'Keep all ' + nw(open) + ' free', 'Rest counts, too', { act: 'oallfree', r: 'moon' }) : '', U.row('Plan the week', 'Five minutes, one step at a time', { act: 'checkin' })]) + '</div>';
};

// ---------- THE PAGE ----------
const ourMonthView = () => {
  if (S.mday != null && S.mday < today()) S.mday = null;   // left open past midnight
  textZoom(); const g = monGround(), k = monLook();
  return U.page([g.html, '<div class="in" style="margin-top:14px;margin-bottom:26px">' + U.seg(MLOOKS, k, 'mstyle', { label: 'How to see the month' }) + '</div>' + (k === 'hills' ? monHills() : k === 'days' ? monList() : monCal()) +
    (knownWork() ? '' : '<div class="in" style="margin-top:34px">' + U.rows([S.calState === 'granted' ? U.row('Mark her work days', 'Until then, these are weekends and holidays', { act: 'shiftfind', r: 'brief' }) : U.row('Let it read my calendar', 'Her shifts come from there. It never leaves this phone', { act: S.calState === 'blocked' ? 'settings' : 'askcal', r: 'calendar' })]) + '</div>')], { art: g.art });
};
const openMonth = (look = null, open = []) => {
  if (S.pnl) closePnl(); remember(); S.open = null; S.info = false; S.idea = null; S.fromIdea = null; SHEET.hidden = true; PANEL.innerHTML = ''; document.documentElement.classList.remove('locked');
  S.mon = true; S.mlook = look; S.mday = null; S.mopen = open; S.oplan = null; S.tab = 'plan'; history.replaceState(null, '', '#plan'); VIEW.innerHTML = ''; paint(); scrollTo(0, 0);
};
const openOffdays = () => openMonth('days');
const monPaint = () => { paint(); const e = $('#mday'); if (e) requestAnimationFrame(() => e.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' })); };
const MONTH_ACTS = {
  month: () => openMonth(),
  works: () => openMonth('days', workDays()),   // every work day, with when you're all free on each: their stretches opened up
  offdays: () => openOffdays(),
  mweek: () => { const p = H.at(-1); if (p && p.tab === 'plan' && !p.mon && !p.open && !p.idea && !p.info) { back(); return; } S.mon = false; S.oplan = null; paint(); scrollTo(0, 0); },
  mstyle: b => { S.prefs.mstyle = b.dataset.v; store.set('prefs', S.prefs); S.mlook = null; S.mday = null; S.oplan = null; paint(); },
  mday: b => { const d = +b.dataset.d; S.mday = monLook() === 'hills' && S.mday === d ? null : d; S.oplan = null; monPaint(); },
  mrun: b => { S.mday = +b.dataset.d; S.oplan = null; paint(); VIEW.querySelector('.mg')?.scrollIntoView({ block: 'start', behavior: still() ? 'auto' : 'smooth' }); },
  mopen: b => { const d = +b.dataset.d; S.mopen = S.mopen.includes(d) ? S.mopen.filter(x => x !== d) : [...S.mopen, d]; S.oplan = null; paint(); },
  orun: b => keepFree(daysOf({ a: +b.dataset.d, b: +b.dataset.e })),
  oallfree: () => keepFree(offDays(MDAYS)),
};
// the open ones among these days, kept free on purpose, with a way back
const keepFree = L => { const K1 = L.filter(isOpenDay); if (!K1.length) return; for (const d of K1) S.off[d] = { at: now() }; saveOff(); S.oplan = null; toast((K1.length === 1 ? cap(dayNamed(K1[0])) + '’s' : cap(nw(K1.length)) + ' days') + ' kept free, on purpose', 'Undo', () => { for (const d of K1) delete S.off[d]; saveOff(); paint(); }); paint(); };
