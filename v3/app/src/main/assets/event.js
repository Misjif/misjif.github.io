'use strict';
// Lexington Family Events 3.0: an event, in full. The painting on that day's line; what it is; the answer, in a sentence; how you get in and
// how to get there; then going, step by step, on the line. Sharing and calendars are here too.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).

const KINDSAY = ['Storytime', 'Show', 'Holiday', 'Make and learn', 'Get moving', 'Family fun'];
// GOOD TO KNOW, by what each tip is about: when, getting there, what to wear, little ones, the rest. The crowd, the weather and booking are
// said in their own places, once
const evKnow = (r, a, risk, out, kn) => {
  const t = [], x = D.wxDay(S.wx, r.day), car = r.drive || D.driveThru(r), st = r.start;
  for (const [i, s] of kn?.tips ?? []) if (i !== 'calx' || shutAhead(r, kn)) t.push({ g: i === 'calx' ? 'when' : i === 'pin' || i === 'car' || i === 'parking' ? 'go' : 'more', i, s });
  if (out && x?.set > 0 && st >= 0 && (r.end > st ? r.end : st + 60) > x.set + 20 && !car) t.push({ g: 'dark', s: 'A flashlight helps on the way out' });
  if (car && !kn) t.push({ g: 'more', s: 'The line is longest right after dark on weekends' });
  return t;
};
// a day it's closed for, said only while that day is still ahead in its run: the first such day, or 0. shutSay: that day, in words
const shutAhead = (r, kn) => { if (!kn?.closed?.length) return 0; const last = Math.max(r.day, ...othersOf(r).map(x => x.day)); for (let d = today(); d <= last; d++) { const p = D.partsOf(d); if (kn.closed.some(([m, n]) => m === p.month && n === p.n)) return d; } return 0; };
const shutSay = d => { if (!d) return ''; const p = D.partsOf(d), hol = { '12-24': 'Christmas Eve', '12-25': 'Christmas Day', '12-31': 'New Year’s Eve', '1-1': 'New Year’s Day' }[p.month + '-' + p.n]; return 'Closed on ' + (hol ?? D.sayDay(d, { weekday: 'long', month: 'long', day: 'numeric' })) + '.'; };
// the days it runs, in words: "Every day but Monday, through February 7."
const runSay = L => {
  const n = L.length; if (n < 3) return ''; const span = L[n - 1] - L[0] + 1, wds = [...new Set(L.map(d => D.partsOf(d).weekday))], thru = ' through ' + D.sayDay(L[n - 1], { month: 'long', day: 'numeric' }) + '.', wdn = w => ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][w];
  if (n >= span * .94) return 'Every day' + thru; if (wds.length === 1) return 'Every ' + wdn(wds[0]) + thru;
  if (wds.length === 6 && span >= 13 && n >= span * .7) return 'Every day but ' + wdn([0, 1, 2, 3, 4, 5, 6].find(w => !wds.includes(w))) + ',' + thru; if (wds.length === 2 && n >= span / 7 * 1.4) return cap(wds.sort((a, b) => (a + 6) % 7 - (b + 6) % 7).map(w => wdn(w) + 's').join(' and ')) + thru;   // Monday first: Saturdays and Sundays
  return cap(nw(n)) + ' days' + thru;
};
const othersOf = r => S.events.filter(x => D.seriesOf(x) === D.seriesOf(r) && x.id !== r.id && x.day >= today()).sort(byTime);
// a street, without its town when that's Lexington
const streetSay = r => { const kn = D.knownOf(r), a = aboutOf(r), town = s => (r.town && s.trim().toLowerCase() === r.town.toLowerCase() ? 'In ' + r.town : s), cut = s => s.replace(/,?\s*(KY|Kentucky),?\s*\d{5}(-\d{4})?(,?\s*USA?)?$/i, '').replace(/,?\s*(KY|Kentucky)$/i, '').replace(/,\s*Lexington$/i, ''); return kn ? cut(kn.addr) : r.src === 'L' ? a?.room || '' : a?.addr && a.addr !== r.place ? town(cut(a.addr.replace((r.place || '\u0000') + ', ', ''))) : r.town ? 'In ' + r.town : ''; };
// its own first sentence, big; the rest is under "In their words"
const leadOf = txt => { const s = String(txt ?? '').trim(), m = /^[^\n]{14,190}?[.!?](?=\s|$)/.exec(s); if (m) return [m[0].trim(), s.slice(m[0].length).trim()]; const l = s.split('\n')[0]; return l.length >= 14 && l.length <= 150 ? [l, s.slice(l.length).trim()] : ['', s]; };
// what's like it and works, soon after
const likeIt = (r, n = 2) => { const had = new Set([D.seriesOf(r)]), L = []; for (const x of live().filter(x => x.kind === r.kind && !x.deal && !x.town && x.day <= r.day + 12).sort((a, b) => Math.abs(a.day - r.day) - Math.abs(b.day - r.day) || a.start - b.start)) { const k = D.seriesOf(x); if (had.has(k)) continue; const v = visitOf({ r: x }); if (answerOf(v).k !== 'y') continue; const sp = agesOf(aboutOf(x)?.agesLong || aboutOf(x)?.ages), y = kidYears(); if (little() && sp && y != null && y < sp[0] - .5) continue; had.add(k); L.push({ r: x, v }); if (L.length >= n) break; } return L; };

// THE SENTENCE. Asked about, going, a maybe, or the answer
const goSay = v => { const lit = LIGHTWORDS.test(v.r?.title ?? '') && v.s >= v.set + 15; return [v.s <= v.open[0] + 5 ? 'Go when it opens:' : 'Go around ' + hmS(v.s) + ':', (lit ? 'it’s fully dark by then, and ' : '') + homeSay(v).replace(/^You/, 'you').replace(/^The/, 'the')]; };
const eventSay = (r, v, q, plan, ask, need, dc, off = null) => {
  if (ask) return '<b class="wrap">' + esc((ask.name || askName() || 'They') + '’s asking about ' + dayAtSay(r.day, r.start).replace(/^(Today|Tonight|Tomorrow|This)\b/, m => m.toLowerCase())) + '.</b> ' + answerHtml(q);
  const own = plan && !WEB && !plan.gone && plan.day >= today(), mine1 = own && plan.tm ? { ...r, start: plan.start, end: plan.start < 0 ? -1 : Math.min(endOf(plan), plan.start + LONGDAY - 1) } : r, w = own ? '<b class="wrap">' + U.a(esc(whenSay(mine1).replace(/\.$/, '')), 'retime', { p: plan.id }, '', whenSay(mine1) + ' Change the time') + '.</b> ' : '<b class="wrap">' + esc(whenSay(r)) + '</b> ';   // 3.15: a plan's time is his, and a tap changes it
  if (dc?.ok === false) return w + U.N('Look before you go:') + ' ' + (plan && !plan.maybe ? 'their page changed this morning.' : 'their page changed.');
  if (v.over) return w + (plan?.score != null ? 'You gave it ' + plan.score + ' of 10.' : esc(q.a));
  if (off) return w + U.B('Not going.');   // 3.7: what it did and what might help are on the line, once
  if (plan?.maybe) return w + 'A maybe, until you both say yes.' + (q.k === 'y' || q.k === 'm' ? '' : ' ' + U.c(q.k, q.sh + '.'));
  if (plan) { const lv = leaveAt(plan), m = lv == null ? null : lv - clock(); return w + (need ? U.Y('You’re going.') + ' Next, ' + (need === 'Get the tickets' ? 'get the tickets.' : need === 'Sign up' ? 'sign up.' : 'sign up when it opens.') : r.day === today() && m != null && !plan.gone ? U.Y('You’re going,') + ' ' + (m > 90 ? 'and you leave at ' + hmS(lv) + '.' : m > 1 ? 'so leave in ' + durSay(m) + '.' : 'so it’s time to leave.') : U.Y('You’re going.') + (lv != null && !plan.gone ? ' Leave at ' + esc(hmS(lv)) + '.' : '')); }
  if (v.flex && !v.allday && q.k === 'y') { const [a, b] = goSay(v); return w + U.Y(a) + ' ' + esc(b); }
  return w + answerHtml(q);
};

// ASKING EACH OTHER, on the line: her question, your answer, or the wait
const askStopOf = r => {
  if (!P?.ready || !P.paired()) return null; const a = askOf(r.id); if (!a) return null;
  const mineQ = a.by === P.me().id, nm = mineQ ? a.rname || askName() || 'They' : a.name || askName() || 'They', at = a.state === 'asked' ? a.at : a.rat || a.at, d = D.dayOf(at || now()), base = { at: -7, t: hm0(D.clockOf(at || now())), t2: d === today() ? (r.day === today() ? '' : 'today') : esc(monDay(d)), i: '<b class="who">' + esc(nm.charAt(0).toUpperCase()) + '</b>', c: 'far' };
  if (!mineQ) return a.state === 'asked' || S.askEdit === r.id ? { ...base, h: '“Want to go?”', p: 'Say yes, and it’s in both your plans.' } : { ...base, h: a.state === 'yes' ? 'You said yes' : a.state === 'no' ? 'You said no' : 'You wrote “' + esc(a.reply) + '”', p: U.a('Change your answer', 'achange', { id: r.id }) };
  if (a.state === 'asked') return { ...base, h: 'Waiting for ' + esc(nm), p: 'You asked. ' + U.a('Take it back', 'adrop', { id: r.id }) };
  return { ...base, h: a.state === 'said' ? '“' + esc(a.reply) + '”' : esc(nm) + ' said ' + (a.state === 'yes' ? U.Y('yes') : U.B('no')), p: esc('From ' + nm + ', ' + agoWords(at) + '.') + ' ' + U.a('Ask again', 'ask', { id: r.id }) };
};
const askOpen = r => { const a = P?.ready && P.paired() ? askOf(r.id) : null; return a && a.by !== P.me().id && (a.state === 'asked' || S.askEdit === r.id) ? a : null; };

// another day: each with its weather, or what's in the way. Planned, a tap moves the plan
const dateChip = (o, r, plan) => { const f = D.fitOf(o, S.cal), x = D.wxDay(S.wx, o.day), sky = x ? D.dayStory(S.wx, o.day, today(), clock())?.glyph ?? D.skyOf(x.code) : '', off = f.s === 'out' || f.s === 'clash', sm = off ? (f.s === 'clash' ? 'You’re busy' : herOr('She') + ' works') : o.start !== r.start && o.start >= 0 ? hmS(o.start) : x ? deg(x.hi) + (['snow', 'rain', 'storm', 'drizzle'].includes(sky) ? ', ' + D.SKYWORD[sky].toLowerCase() : sky === 'clear' ? ', clear' : '') : D.sayDay(o.day, { weekday: 'long' }).slice(0, 3); return '<button class="dt' + (off ? ' off' : '') + '"' + (plan ? U.act('move', { p: plan.id, id: o.id }) : U.act('open', { id: o.id })) + ' aria-label="' + esc((plan ? 'Move it to ' : '') + longDay(o.day) + ', ' + sm) + '">' + esc(dayTag(o.day)) + '<small>' + esc(sm) + '</small></button>'; };
const datesOf = (r, others, plan, kn, out) => {
  if (!others.length) return ''; const L = plan ? others.filter(o => o.day !== plan.day && !plansOn(o.day).length) : others; if (!L.length) return '';
  const lit = LIGHTWORDS.test(r.title), days = [...new Set([r, ...others].map(x => x.day))].sort((a, b) => a - b), here = D.wxDay(S.wx, r.day), best = (lit || out) && here && D.skyOf(here.code) !== 'clear' ? L.map(o => [o, D.wxDay(S.wx, o.day)]).filter(([o, x]) => x && ['clear', 'partly'].includes(D.skyOf(x.code)) && x.p < 20 && !['out', 'clash'].includes(D.fitOf(o, S.cal).s)).sort((a, b) => a[1].p - b[1].p || (D.skyOf(a[1].code) === 'clear' ? -1 : 1))[0] : null;
  const say = plan ? 'The plan moves, with its calendar entry.' : [runSay(days), shutSay(shutAhead(r, kn)), best ? D.sayDay(best[0].day, { weekday: 'long' }) + ' looks ' + (D.skyOf(best[1].code) === 'clear' ? 'clearest.' : 'driest.') : ''].filter(Boolean).join(' ');
  return U.sec(plan ? 'Can’t make it? Move it' : r.start >= 1020 ? 'Another night' : 'Another day', (say ? '<p class="s" style="margin-top:-12px">' + esc(say) + '</p>' : '') + '<div class="dts">' + L.slice(0, 14).map(o => dateChip(o, r, plan)).join('') + '</div>');
};
// where it's listed: its source, the others that list it too, and whether it's still on this morning
const srcLine = (r, dc) => {
  const nm = srcName(r).replace(/^the /, ''), also = (r.also ?? []).map(x => (x.u ? U.a(esc(x.n), 'url', { url: x.u }) : esc(x.n)));
  const good = dayOfGood(r, dc), tail = good === 'page' ? 'It’s still on: checked their page at ' + hmS(D.clockOf(dc.at)) + '.' : good ? 'It was still on their list at ' + hmS(D.clockOf(dc.at)) + '.' : dc && dc.ok === null ? 'Their page didn’t answer this morning.' : r.src === 'U' ? 'Read from the link you added.' : r.src === 'G' ? 'The season’s dates are from their guide.' : 'Times can change, so check their page before you go.';
  return '<p class="in src">From ' + (r.url ? U.a(esc(nm), 'url', { url: r.url }) : esc(nm)) + (also.length ? ', and also on ' + also.join(' and ') : '') + '. ' + esc(tail) + '</p>';
};
// A TOUR (a Google Maps route he added): each stop on the line, a tap from directions to it. With the points known, the minutes between are too
const tourStops = r => {
  const L = r.stops, n = L.length, at = Math.max(0, Math.min(+TOUR[r.id] || 0, n + (r.loop ? 1 : 0))), hop = (a, b) => (a?.ll && b?.ll ? Math.max(2, Math.round(milesOf(a.ll, b.ll) * 1.3 / 27 * 60 + 1)) : null), out = []; let m = r.start >= 0 ? r.start : null;
  L.forEach((s, i) => { const g = i ? hop(L[i - 1], s) : 0; if (i && m != null) m = g == null ? null : m + 4 + g; const nx = at > 0 && i === at, tm = m != null ? hm0(m) : ''; out.push({ at: (r.start >= 0 ? r.start : 600) + i * .01, t: nx ? U.N('Next') : tm, t2: nx ? tm : '', i: nx ? 'dot' : i < at ? 'check' : '<b class="pi">' + (i + 1) + '</b>', h: esc(s.n), p: esc([i && g != null ? g + ' minutes’ drive.' : '', s.a && s.a !== s.n ? dotted(s.a.replace(/,?\s*(KY|Kentucky)\b.*$/i, '')) : '', s.note ? dotted(s.note) : ''].filter(Boolean).join(' ')), r: ic('go'), c: i < at ? 'past' : '', open: ['tourgo', { id: r.id, i }], label: 'Directions to stop ' + (i + 1) + ', ' + s.n + (i < at ? ', done' : '') }); });
  if (r.loop) { const g = hop(L[n - 1], L[0]), nx = at === n, tm = m != null && g != null ? hm0(m + 4 + g) : ''; out.push({ at: (r.start >= 0 ? r.start : 600) + n * .01, t: nx ? U.N('Next') : tm, t2: nx ? tm : '', i: nx ? 'dot' : at > n ? 'check' : 'refresh', h: 'Back to ' + esc(L[0].n), p: g != null ? g + ' minutes’ drive.' : '', r: ic('go'), c: at > n ? 'past' : '', open: ['tourgo', { id: r.id, i: n }], label: 'Directions back to ' + L[0].n }); }
  return { L: out, at, end: m };
};

const sheetView = id => {
  const r = find(id); if (!r) return '';
  const t = today(), a = aboutOf(r), kn = D.knownOf(r), plan = WEB ? (S.rplans ?? []).find(p => p.id === planIdOf('ev', r.id, r.day)) ?? null : S.plans[planIdOf('ev', r.id, r.day)] ?? null, mineP = WEB ? null : plan, off = WEB ? null : offOf(planIdOf('ev', r.id, r.day)), ahead = !r.deal && r.day >= t, art = artOf(r), on = !!S.saved[r.id], c = crowd(r);
  const v = visitOf(mineP ? { pl: mineP } : { r }), q = answerOf(v), others = othersOf(r), out = v.outd, car = v.car, k = KINDSAY[r.kind] ?? 'Family fun', kn0 = kidWord();
  const btns = [U.help(), U.rb('share', 'sendopen', { k: 'ev', id: r.id, m: 'share' }, 'Share it'), WEB ? '' : U.rb('star', 'save', { id: r.id }, on ? 'Saved. Tap to let it go' : 'Save it for later', on ? 'on' : '')];
  // DEALS: a list that changes by the day, not one place
  if (r.deal) return U.page([fitH(sideH(232, 228), () => pageGround(r.day, 'shop', btns)) + '<div class="in" style="padding-top:4px"><div class="k">' + ic('tag') + '<span>Deals, ' + esc(r.day === t ? 'today' : D.sayDay(r.day, { weekday: 'long' })) + '</span></div><h1 style="margin-top:5px">' + esc(r.title) + '</h1><p class="say" style="margin-top:11px"><b class="wrap">A new list every day.</b> This is ' + esc(D.sayDay(r.day, { weekday: 'long' })) + '’s, place by place.</p></div>',
    U.line([{ t: 'First', i: 'web', h: 'See the list', p: 'The restaurants with kids’ meal deals that day, with where each one is.' }, { t: 'Then', i: 'phone', h: 'Call ahead', p: 'Deals change, and hours differ around the holidays.', c: 'end' }], 'margin-top:36px') + (others.length ? U.sec('Another day', '<div class="dts" style="margin-top:0">' + others.slice(0, 14).map(o => '<button class="dt"' + U.act('open', { id: o.id }) + '>' + esc(D.sayDay(o.day, { weekday: 'short' })) + '<small>' + D.partsOf(o.day).n + '</small></button>').join('') + '</div>') : '') +
    '<p class="in src">From ' + U.a(esc(srcName(r)), 'url', { url: r.url }) + ', who keep the list up to date.</p>'], { art: 'shop', cls: 'barred', bar: U.bar(U.btn('Share', 'sendopen', { k: 'ev', id: r.id, m: 'share' }, { i: 'share' }) + U.gold('Open the list', 'url', { url: r.url }, { i: 'web' })) });

  const e = entryOfEv(r, mineP), going = !!plan && !plan.maybe, ask = askOpen(r), dc = dayOfOf(r), days = [...new Set([r, ...others].map(x => x.day))].sort((x, y) => x - y);
  const hard = v.hard, ac = D.actOf(r, a), K = evKnow(r, a, v.risk, out, kn), tips = (g, had = '') => K.filter(x => x.g === g).flatMap(x => dotted(x.s).split(/(?<=[.!?])\s+(?=[A-Z])/)).filter(s => !had || !mostlySaid(s, had)).map(esc).join(' '), price = e.st === 'wait' ? '' : priceOf(r);
  const need = going && !WEB && !bookedOf(mineP) ? (e.st === 'book' ? (e.h === 'Get tickets' ? 'Get the tickets' : 'Sign up') : e.st === 'soon' ? 'soon' : '') : '';
  // a better day: when something about this one is in the way
  const better = ahead && !plan && (q.k === 'n' || q.k === 'w') && !/^for|^a |^skat|^climb/.test(hard || '') ? others.map(o => [o, visitOf({ r: o })]).find(([, y]) => answerOf(y).k === 'y') : null;
  // ---------- the top ----------
  const daily = days.length >= 5 && days.at(-1) - days[0] + 1 <= days.length * 1.08, kday = daily ? (r.start >= 1020 ? 'every night to ' : 'every day to ') + D.sayDay(days.at(-1), { month: 'long', day: 'numeric' }) : r.day === t ? 'today' : r.day === t + 1 ? 'tomorrow' : D.sayDay(r.day, { month: 'long', day: 'numeric' });
  const span = plan ? {} : pickSpan(v, v.over ? 'dn' : q.k === 'n' ? 'need' : 'ink');
  const T = r.stops?.length ? tourStops(r) : null;   // a tour's stops, on the line; once it's started, the sentence can start it over
  let [top, h] = inCut(fitH(sideH(232, 228), () => pageGround(r.day, art, btns, { ...span, done: v.over, own: plan?.id })) + '<div class="in" style="padding-top:4px"><div class="k">' + ic(icOf(r)) + '<span>' + esc(k + ', ' + kday + (isNew(r) ? ', new this week' : '')) + '</span></div><h1 class="' + (r.title.length > 44 ? 'long' : '') + '" style="margin-top:5px">' + esc(r.title) + '</h1><p class="say" style="margin-top:11px">' + eventSay(r, v, q, plan, ask, need, dc, off) + (canAsk(r, v, plan) && !WEB && (better || hard || q.k === 'n') ? ' ' + U.a('Ask ' + esc(askNm()), 'ask', { id: r.id }) + '.' : '') + (T?.at > 0 && !v.over ? ' ' + U.a('Start over', 'tourreset', { id: r.id }) : '') + '</p>',
    v.over ? '' : twoFacts(entryBtn(e, 'ev', r.id, { price, plan: mineP }), r.stops?.length ? U.btn('Directions', 'tourmaps', { id: r.id }, { i: 'go', em: 'all ' + r.stops.length, label: 'The whole route in Google Maps' }) : U.btn('Directions', 'dir', { id: r.id }, { i: 'go', em: minsShort(v.dr) })));
  // ---------- the line ----------
  const L = [], put = x => { if (x) L.push(x); }, [big, rest] = leadOf(r.stops?.length && /^A drive with \d+ stops/.test(a?.text ?? '') ? cap(plur(r.stops.length, 'stop')) + (r.loop ? ', ending where it starts.' : ', in order.') : a?.text), waiting = r.src === 'K' && !a && !WEB && !S.failed[r.id], fail = r.src === 'K' && !a && !!S.failed[r.id];
  put(lastStop(rateKey({ src: 'ev', ref: r.id, title: r.title })));
  if (dc?.ok === false) put({ at: -10, ...U.nowStop('Their page changed', dc.notes.map(x => esc(x)).join(' ')) });
  if (ahead && !v.over) {
    put(askStopOf(r));
    if (going && mineP) L.push(...planStopsOf(mineP, 'ev', r.id, e)); else if (!WEB || e.st === 'soon') put(bookStopOf('ev', r.id, e, null));
    if (mineP?.maybe) put(rsvpStopOf(mineP)); else if (off) put(offStopOf(off));   // 3.7: a maybe's three words; one called off says so
    if (better) { const [o, y] = better, gap = o.day - r.day, qb = answerOf(y); put({ at: -3.5, t: U.Y('Better'), t2: esc(o.day === r.day ? '' : monDay(o.day)), i: 'check', h: U.Y(gap === 0 ? 'At ' + hmS(o.start) : gap === 1 ? 'The next day' : gap === 7 ? 'A week later' : gap === 14 ? 'Two weeks later' : gap > 0 && gap < 7 ? D.sayDay(o.day, { weekday: 'long' }) : D.sayDay(o.day, { month: 'long', day: 'numeric' })), p: esc(cap([v.risk && !y.risk ? 'it looks dry' : '', v.work && dayOff(o.day) && v.fit.why === 'shift' ? herOr('she') + '’s off' : '', !v.risk && !(v.work && dayOff(o.day)) ? qb.b.replace(/^and /, '').replace(/\.$/, '') : ''].filter(Boolean).join(', and ') || 'at ' + hmS(o.start)) + '.'), c: 'far', open: ['open', { id: o.id }], label: 'See ' + longDay(o.day) }); }
    if (!WEB) { put(parkStopOf(going && mineP ? { pl: mineP } : { r }, r.start < 0 ? 598 : v.on ? v.s - 2 : v.lv + v.dr)); if (!car) parkSoon({ r }); }   // 3.6: Park, between leaving and the event
    if (r.start >= 0) { L.push(...calStopsOf(v, r.title), ...napStopsOf(v)); put(leaveStopOf(v, { out, car, planned: going })); if (v.set > v.lv - 20 && v.set < v.hm && (out || car || LIGHTWORDS.test(r.title))) put({ at: v.set, t: hm0(v.set), i: 'sunset', h: 'Sunset', p: tips('dark') || (car || LIGHTWORDS.test(r.title) ? 'Fully dark about ' + esc(hmB(v.set + 30)) + '.' : '') }); put(homeStopOf(v)); }
    else if (v.fit.s === 'clash') L.push(...calStopsOf(v, r.title));
  }
  const place = kn ? kn.where.split(',')[0] : r.place, crowdy = r.start >= 0 && !v.over ? U.a(cap(CROWDSAY[c.level]), 'crowdp', { k: 'ev', id: r.id, d: r.day }, 'why') + (c.level === 2 ? ', so be a little early.' : c.level === 3 ? ', so come early, or late.' : '.') : U.a(cap(CROWDSAY[c.level]), 'crowdp', { k: 'ev', id: r.id, d: r.day }, 'why') + '.';
  const street = streetSay(r), arrive = r.start < 0 ? 599 : v.on ? v.s - 1 : v.lv + v.dr + (v.acc?.lot ? v.acc.park + v.acc.walk : 0);   // 3.6: at the door, parked and walked in
  if (!r.stops?.length && place) put({ at: Math.min(arrive, v.s - .5) + .1, t: r.start < 0 || v.over || v.on ? '' : hm0(arrive), i: 'pin', h: U.a(esc(place), 'wherep', { id: r.id }), p: [street ? esc(dotted(street)) : '', r.town && !street.includes(r.town) ? 'In ' + esc(r.town) + '.' : '', tips('go', place + ' ' + street + ' go in at the'), crowdy].filter(Boolean).join(' ') });
  if (T) L.push(...T.L);
  const who = forWho({ ages: a?.agesLong || a?.ages, tots: r.tots, hard, act: [ac.n, ac.why], made: !!r.tots }), cost = !r.free && (r.cost || a?.cost || ''), longCost = cost && priceSay(cost).replace(/\W/g, '').length + 3 < String(cost).replace(/\W/g, '').length ? 'It’s ' + esc(dotted(String(cost).charAt(0) === '$' ? String(cost) : lowFirst(String(cost)))) : '';
  const his = mineP?.tm && mineP.start >= 0 ? mineP : null, long = !his && r.start >= 0 && (v.flex || (v.s > r.start && r.end - r.start >= LONGDAY)), s0 = his ? his.start : long && !v.allday && !v.over ? v.s : r.start, evs = { at: s0 < 0 ? 600 : s0, t: s0 < 0 ? 'Any' : hm0(s0), t2: s0 < 0 ? 'time' : his ? 'to ' + hmB(endOf(his)) : r.end > r.start ? (long ? 'until ' : 'to ') + hmN(r.end) : '', i: icOf(r), c: 'on' };
  if (r.stops?.length) { if (big) h += '<div class="in"><p class="para" style="margin-top:24px">' + esc(big) + '</p></div>'; } else if (waiting) put({ ...evs, h: '', x: '<div class="sk" style="height:22px;border-radius:8px"></div><div class="sk" style="height:22px;border-radius:8px;width:70%;margin-top:8px"></div><p style="margin-top:12px">' + who + '</p>' });
  else put({ ...evs, big: big ? esc(big) : fail ? 'The details didn’t load.' : esc(v.over ? 'It was here.' : r.start < 0 ? 'Open all day.' : 'It starts at ' + hmS(r.start) + '.'), p: (fail ? U.a('Try again', 'retry', { id: r.id }) + '. ' : '') + who, p2: [his ? 'It’s on ' + (r.start < 0 ? 'all day' : 'from ' + hmB(r.start) + (r.end > r.start ? ' to ' + hmN(r.end) : '')) + '.' : '', longCost, tips('more')].filter(Boolean).join(' ') });
  L.sort((x, y) => x.at - y.at); oneNow(L);
  if (L.length) { const z = L[L.length - 1]; if (!/end/.test(z.c ?? '')) z.c = (z.c ?? '') + ' end'; for (const s of L.slice(0, -1)) s.c = (s.c ?? '').replace(/\bend\b/, ''); }
  const like = ahead && !v.over && !plan && !better && !ask && q.k === 'n' ? likeIt(r) : [];
  h += U.line(L, 'margin-top:36px');
  if (like.length) h += U.sec(hard ? 'Better for ' + esc(kn0) : 'Like it, and it works', U.line(like.map(({ r: x, v: y }, i) => { const s = evStop(x, { v: y, day: true }); return { ...s, t: esc(dayTag(x.day).split(' ')[0]), t2: x.start < 0 ? 'All day' : esc(D.hm(x.start)), p: esc((x.place ? shortPlace(x.place) + '. ' : '') + cap(homeSay(y))), c: i === like.length - 1 ? 'end' : '' }; }), 'margin-left:0;margin-right:0'));
  // ---------- under it ----------
  if (going && mineP && !v.over) h += planRowsOf(mineP);
  if (v.over && !WEB) { const pl = mineP; if (pl && pl.score == null && !pl.st?.done) h += U.sec('', U.rows([U.row('How was it?', 'A number, and what to remember next time', { act: 'rateit', d: { p: pl.id }, r: 'star' })])); }
  if (rest.length > 24 || a?.img) { const long = rest.length > 330 && !S.more[r.id]; h += U.sec(rest.length > 24 ? 'In their words' : '', (a?.img ? '<div class="hero" style="margin-bottom:' + (rest.length > 24 ? 18 : 0) + 'px">' + U.pic(art, a.img) + '</div>' : '') + (rest.length > 24 ? '<p class="para pre">' + esc(long ? rest.slice(0, 280).replace(/\s+\S*$/, '') + '…' : rest) + (long ? ' ' + U.a('Read more', 'moretext', { id: r.id }) : '') + '</p>' : '')); }
  if (ahead || others.length) h += datesOf(r, others, going && mineP ? mineP : null, kn, out);
  h += srcLine(r, dc);
  return U.page([top, h], { art, cls: 'barred', bar: U.bar(evBar(r, { plan, mineP, v, q, e, ask, better, hard, ahead, off })) });
};
// THE BAR at the foot: the one gold button is what helps most now
// asking the other phone about it: linked, not asked yet, and nobody has planned it. On his phone it's under Plan it's arrow; where the bar has
// no arrow (it needs a second look) it's in the sentence. On hers it's the main button: she has no plans of her own
const askNm = () => askName() || (WEB ? partner() : herName()) || (WEB ? 'him' : 'her'), canAsk = (r, v, plan) => !!(P?.ready && P.paired() && !plan && !v.over && r.day >= today() && !askOf(r.id));
const evBar = (r, { plan, mineP, v, q, e, ask, better, hard, ahead, off }) => {
  const id = r.id, inv = () => U.btn('Invite', 'sendopen', { k: 'ev', id, m: 'invite' }, { i: 'userplus' }), more = { k: 'ev', id, d: r.day, a: r.start, e: r.end },
    quiet = (words, i) => '<div class="sp quiet" role="group">' + U.btn(words, 'plan', { id }, { i }) + '<button class="btn"' + U.act('planhow', more) + ' aria-label="More ways to plan it">' + ic('down') + '</button></div>', anyway = () => quiet('Plan it anyway');   // 3.1: with its arrow, too: one that doesn't fit is the one that's most likely "Not for us"
  if (ask) return U.btn('No', 'ano', { id }) + U.btn('Write back', 'writeback', { id }, { i: 'chat' }) + U.gold('Yes', 'ayes', { id }, { i: 'check' });
  if (!ahead || v.over) return U.btn('Share', 'sendopen', { k: 'ev', id, m: 'share' }, { i: 'share' }) + (r.url ? U.gold('Their page', 'url', { url: r.url }, { i: 'web' }) : '');
  if (WEB) return canAsk(r, v, plan) ? U.btn('Calendar', 'addcal', { id }, { i: 'calplus' }) + U.gold('Ask ' + esc(askNm()), 'ask', { id }, { i: 'chat' }) : inv() + U.gold('Add to calendar', 'addcal', { id }, { i: 'calplus' });
  if (off) return U.btn('Share', 'sendopen', { k: 'ev', id, m: 'share' }, { i: 'share' }) + U.gold('Going after all', 'plan', { id }, { i: 'check' });   // 3.7: called off: it comes back as it was
  if (mineP?.maybe) return inv() + U.gold('Going', 'rsvp', { p: mineP.id, v: 'yes' }, { i: 'check' });   // 3.7: Take it off is Not going, on the line
  if (mineP) return inv() + U.gold(mineP.gone ? 'The outing' : 'Get ready', 'outing', { p: mineP.id }, { i: 'bag' });
  if (better) return anyway() + U.gold('See ' + D.sayDay(better[0].day, better[0].day - today() < 7 ? { weekday: 'long' } : { month: 'long', day: 'numeric' }), 'open', { id: better[0].id }, { i: 'calendar' });
  if (hard) return anyway() + (S.saved[id] ? U.gold('Something for ' + esc(kidName() || 'little ones'), 'findlike', { k: r.kind }, { i: 'search' }) : U.gold('Save it for later', 'save', { id }, { i: 'star' }));
  if (q.k === 'n') return anyway() + U.gold('More like it', 'findlike', { k: r.kind }, { i: 'search' });
  if (e.st === 'soon') return quiet('Plan it', 'calplus') + U.gold('Remind me', 'remind', { id }, { i: 'bell' });
  return inv() + U.split('Plan it', 'plan', { id }, 'planhow', more);
};
// MOVE IT, NOT CANCEL (idea 3): the dates under a plan move it (shell.js, move). Its other days that fit, soonest first, for the Plans tab
const moveDays = plan => { const r = plan.src === 'ev' ? find(plan.ref) : null; return r ? othersOf(r).filter(o => o.day !== plan.day && !o.deal && !plansOn(o.day).length && ['open', 'iffy'].includes(D.fitOf(o, S.cal).s)).slice(0, 6) : []; };

// SHARING AND CALENDARS on the phone, or in her app's browser (the system share sheet; Google Calendar, filled in)
const shareOut = (title, text) => { if (A) { A.share(title, text); return; } if (navigator.share) navigator.share({ title, text }).catch(() => { }); else navigator.clipboard?.writeText(text).then(() => toast('Copied')).catch(() => { }); };
const calAdd = o => {
  if (A) { A.addEvent(JSON.stringify(o)); return; }
  const z = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''), d8 = ms => z(ms).slice(0, 8);
  window.open('https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(o.title) + '&dates=' + (o.allDay ? d8(o.begin) + '/' + d8(o.end) : z(o.begin) + '/' + z(o.end)) + '&location=' + encodeURIComponent(o.where || '') + '&details=' + encodeURIComponent(o.about || ''), '_blank');
};
