'use strict';
// Lexington Family Events 3.0: Decide (this one or that one), and what's open in a day.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).

// DECIDE (rule 3: two good options beat twenty): an open stretch of a day gets two picks, each with why, Pick it, Pick for me,
// Ask her (paired) and Pencil it in. "Two more" skips to the next two. The full list is a tap away in Find
const SLOTWORD = (a, e) => a < 720 ? (e >= 900 ? 'day' : 'morning') : a < 1020 ? 'afternoon' : 'evening';   // from the morning to past 3 is the whole day (no nap to split it)
// the options for a stretch [a, e] of a day: events that start in it and fit, places open then; best first
const optionsFor = (day, a, e, skip = []) => {
  const t = today(), w = IDS.dayWeather(S.wx, day, t, clock()), wet = !!w && (w.wet || (w.x?.p ?? 0) >= 40), energy = lowOn() && day === t ? 'low' : S.ci?.energy ?? 'ok', limit = energy === 'low' ? 1 : energy === 'ok' ? 2 : 3, out = [];
  for (const r of S.events) {
    if (r.day !== day || r.deal || r.start < 0 || skip.includes(r.id) || hidEv(r) || hardFor(r) || farEv(r)) continue;
    if (r.start < a - 15 || r.start > e - 30 || (day === t && r.start < clock() + 45)) continue;
    const f = D.fitOf(r, S.cal); if (f.s === 'out' || f.s === 'clash') continue;
    if (taste(D.seriesOf(r)) <= -100) continue; const hz = hassleOf({ r }); if (hz.n > limit) continue;
    const outd = D.isOutdoor(r, aboutOf(r)), c = crowd(r), why = [];
    if (f.s === 'iffy') why.push('after ' + hers() + ' shift'); if (r.free) why.push('it costs nothing'); if (wet && !outd) why.push('indoors, with rain about'); if (c.level <= 1) why.push('not too busy');
    if (taste(D.seriesOf(r)) > 5) why.push('you liked it before'); if (r.tots) why.push('made for little ones'); if (r.drive || D.driveThru(r)) why.push('from the car, in pajamas');
    out.push({ key: r.id, r, hz, outd, day, start: r.start, end: r.end > r.start ? r.end : r.start + 60, why, s: 50 - hz.n * 10 + (S.saved[r.id] ? 15 : 0) + (r.tots ? 8 : 0) - (f.s === 'iffy' ? 6 : 0) - c.level * 3 - (wet && outd ? 25 : 0) + taste(D.seriesOf(r)) });
  }
  for (const p of placesOn()) {
    if (skip.includes(p.id) || hardP(p) || farP(p) || taste('i|' + p.id) <= -100) continue;
    const st = Math.max(a, day === t ? Math.ceil((clock() + 30) / 15) * 15 : a); if (st > e - 45) continue;
    const sc = IDS.scoreOf(p, day, st, S.wx, w, isWork(day) ? winOf(day) : null, true); if (!sc) continue;
    const hz = hassleOf({ p }); if (hz.n > limit) continue;
    const why = sc.why.map(x => ({ wet: 'indoors, with rain about', cold: 'warm inside', nice: 'a nice day to be out', hot: 'out of the heat', quiet: 'quiet then', free: 'it costs nothing' }[x])).filter(Boolean);
    if (taste('i|' + p.id) > 5) why.push('you liked it before');
    out.push({ key: p.id, p, hz, outd: p.io === 'out', day, start: st, end: Math.min(e, st + (minsOf(p.time) ?? 90)), why, s: sc.s - hz.n * 10 + taste('i|' + p.id) });
  }
  for (const sd of Object.values(S.someday ?? {})) if (!skip.includes(sd.id) && e - a >= 90) { const st = Math.max(a, day === t ? Math.ceil((clock() + 30) / 15) * 15 : a); if (st <= e - 60) out.push({ key: sd.id, sd, hz: { n: 1, why: [] }, outd: false, day, start: st, end: Math.min(e, st + 90), why: ['from your Someday list'], s: 36 }); }   // 2.3: Someday comes back when it fits
  return out.sort((x, y) => y.s - x.s);
};
const openDecide = (day, a, e) => { S.dec = { day, a, e, skip: [] }; openPage('decide'); };
const decKind = o => (o.r ? 'e' + o.r.kind : o.p ? o.p.c : 's'), decTwo = () => { const d = S.dec; if (!d) return []; if (d.L) return d.L; const L = optionsFor(d.day, d.a, d.e, d.skip), a = L[0], b = a && (L.find(o => o !== a && decKind(o) !== decKind(a) && decArt(o) !== decArt(a) && o.s > a.s - 30) ?? L.find(o => o !== a && decKind(o) !== decKind(a)) ?? L[1]); return (d.L = [a, b].filter(Boolean)); };   // two of a kind isn't much of a choice. Kept as the page drew them, so each button plans the one it shows
const decName = o => (o.r ? o.r.title : o.p ? o.p.n : o.sd.title), decArt = o => (o.r ? artOf(o.r) : o.p ? artOfP(o.p) : 'family'), decOpen = o => (o.r ? U.act('open', { id: o.r.id }) : o.p ? U.act('wplace', { id: o.p.id, d: o.day }) : U.act('url', { url: o.sd.url }));
// the two, side by side: only what's different. What's the same is said once, under them
const decRows = o => {
  const v = o.sd ? null : visitOf(o.r ? { r: o.r } : { p: o.p, day: o.day, start: o.start, end: o.end }), x = D.wxDay(S.wx, o.day), wet = x && ['rain', 'snow', 'storm', 'drizzle'].includes(D.dayStory(S.wx, o.day, today(), clock())?.glyph), free = o.r ? o.r.free : o.p ? o.p.cost === 0 : /^free$/i.test(o.sd.cost ?? ''), act = o.r ? D.actOf(o.r, aboutOf(o.r)).n : 0, b = o.r && !bookedOfEv(o.r) ? D.bookOf(o.r, aboutOf(o.r), o.r.src === 'L' ? S.reg[o.r.lid] : null, today(), now()) : null, q = v ? answerOf(v) : null;
  const why = o.why.filter(w => !/costs nothing|indoors|low activity|not too busy|quiet then|warm inside/.test(w))[0];
  return { When: [o.r && o.r.start < 0 ? 'Any time' : cap(span0(o.start, o.end))], Price: [free ? 'Free' : o.r ? priceOf(o.r) || 'Not listed' : o.p ? '$'.repeat(Math.min(3, o.p.cost ?? 1)) : o.sd.cost || 'Not listed'], 'How busy': [v ? cap(CROWDSAY[crowdLevelOf(o)]) : 'Hard to say'], 'Good to know': [why ? cap(why) : q?.k === 'n' && q.sh ? cap(q.sh) : o.r ? (seriesCount(o.r) <= 1 ? 'Only this once' : act ? cap(ACTSAY[act]) : '') : 'Go when you like', q?.k === 'n' && !why ? 'n' : ''], 'To get in': [!b ? 'Just show up' : b.state === 'soon' ? 'Sign-up opens later' : b.by <= today() ? (b.how === 'Tickets' ? 'Tickets, today' : 'Sign up today') : b.how === 'Tickets' ? 'Tickets' : 'Sign up', b && b.state !== 'soon' && b.by <= today() ? 'n' : ''], Drive: [v ? v.dr + ' minutes' : 'See its page'], Weather: [o.sd ? 'See its page' : o.outd ? 'Outside' + (x ? ', ' + deg(x.hi) : '') : 'Indoors', o.outd && wet ? 'n' : ''] };
};
const decSame = { When: w => w.toLowerCase(), Price: w => (w === 'Free' ? 'free' : w === 'Not listed' ? '' : w), 'How busy': w => w.toLowerCase(), 'Good to know': () => '', 'To get in': w => (w === 'Just show up' ? '' : 'by ' + w.toLowerCase()), Drive: w => w + ' away', Weather: w => (w === 'Indoors' ? 'indoors' : w === 'See its page' ? '' : 'outside') };
const crowdLevelOf = o => (o.r ? crowd(o.r).level : o.p ? IDS.crowdOf(o.p, o.day, o.start, S.wx).level : 1);
const decideView = () => {
  const d = S.dec; if (!d) return U.plain('Pick one', '', {}); d.L = null; const L = decTwo(), t = today(), dw = d.day === t ? 'today' : d.day === t + 1 ? 'tomorrow' : 'on ' + wdLong(d.day), part = SLOTWORD(d.a, d.e), [n0, n1] = NAP(d.day), kid = little();
  const rest = U.row('Keep it free, on purpose', 'Rest counts as a plan, too', { act: 'decrest', r: 'moon' });
  if (!L.length) return U.plain('Nothing else fits', '<div class="in" style="margin-top:32px">' + U.rows([rest, d.skip.length ? U.row('Start over', 'See the first two again', { act: 'decback', r: 'refresh' }) : '', U.row('Look in Find', 'Everything that’s on ' + (d.day === t ? 'today' : 'that day'), { act: 'allday', d: { d: d.day }, r: 'search' })]) + '</div>', { say: esc('Between ' + hmN(d.a) + ' and ' + hmN(d.e) + ' ' + dw + '.') });
  const before = L.every(o => o.end <= n0 + 15), after = L.every(o => o.start >= n1 - 15), work = isWork(d.day), say = (L.length > 1 ? 'Both are ' : 'It’s ') + dw + ', and ' + (L.length > 1 ? 'both fit ' : 'it fits ') + (work ? 'once ' + (herName() || 'she') + '’s home.' : kid && before ? 'before the nap.' : kid && after ? 'after the nap.' : 'your ' + part + '.');
  const R = L.map(decRows), keys = Object.keys(R[0]), same = k => R.length > 1 && R[0][k][0] === R[1][k][0], order = keys;
  const col = f => '<div class="vs">' + L.map(f).join('') + '</div>', paired = !!(P?.ready && P.paired()) && L.some(o => o.r);
  let h = '<div class="in" style="margin-top:24px"><div class="vs head' + (L.length === 1 ? ' solo' : '') + '">' + L.map(o => '<button' + decOpen(o) + ' aria-label="' + esc(decName(o) + ', opens its page') + '"><span class="vp">' + U.pic(decArt(o), '', { seed: L.length > 1 && decArt(L[0]) === decArt(L[1]) ? o.key : '' }) + '</span><h2>' + esc(decName(o)) + '</h2></button>').join('') + '</div>';
  if (L.length > 1) { const both = keys.filter(same).map(k => decSame[k](R[0][k][0])).filter(Boolean); h += order.filter(k => !same(k)).map(k => col((o, i) => { const [w, c] = R[i][k]; return '<div><small>' + k + '</small><b' + (c ? ' class="' + c + '"' : '') + '>' + esc(w || 'Nothing special') + '</b></div>'; })).join('') + (both.length ? '<p class="s" style="margin-top:16px">Both are ' + esc(andList(both)) + '.</p>' : '') + '<div class="vs" style="margin-top:20px">' + L.map((o, i) => U.btn('Pick this', 'decpick', { i }, { c: 'full', label: 'Pick ' + decName(o) })).join('') + '</div>'; }   // each Pick this under its own option, as wide as its picture (two columns, big text or not)
  else h += keys.map(k => U.inp(k, '<b' + (R[0][k][1] ? ' class="' + R[0][k][1] + '"' : '') + '>' + esc(R[0][k][0]) + '</b>')).join('');
  h += '</div><div class="in" style="margin-top:34px">' + U.rows([U.row('Pencil in ' + esc(L.length > 1 ? 'the first one' : 'this one') + ', for now', 'A maybe, until you both say yes', { act: 'decpencil', r: 'clock' }), paired ? U.row('Ask ' + esc(askName() || 'her'), esc('“' + decName(L.find(o => o.r)) + '?” goes to ' + hers() + ' phone'), { act: 'decask', r: 'chat' }) : '', L.length > 1 ? U.row('Show me two more', '', { act: 'decmore', r: 'refresh' }) : '', rest]) + '</div>';
  return U.plain(L.length > 1 ? 'This one or that one?' : 'One that fits', h, { say: esc(say), art: decArt(L.at(-1)), b: L.length > 1 ? U.gold('Pick for me', 'decany', null, { i: 'shuffle' }) : U.gold('Plan it', 'decpick', { i: 0 }, { i: 'calplus' }) });
};
const decPlan = (o, maybe) => {
  if (o.sd) { const r = { id: 'U:' + hashOf(o.sd.url + '|' + o.day + '|' + o.start), src: 'U', title: o.sd.title, day: o.day, start: o.start, end: o.end, place: o.sd.place || '', town: '', url: o.sd.url, kind: D.kind(o.sd.title + ' ' + (o.sd.text ?? ''), o.sd.place || ''), free: /^free$/i.test(o.sd.cost ?? ''), cost: /^free$/i.test(o.sd.cost ?? '') ? '' : o.sd.cost ?? '', tots: false, ...tourOf(o.sd) }; S.mine[r.id] = r; S.about[D.seriesOf(r)] = { text: o.sd.text ?? '', ages: o.sd.ages ?? '', cost: o.sd.cost ?? '', addr: o.sd.addr ?? '', at: now() }; delete S.someday[o.sd.id]; saveMine(); store.set('about', S.about); addMine(); o = { ...o, r }; }   // a Someday link, given this day and time (2.13.1: a tour with its stops and route)
  const np = o.r ? planOfEvent(o.r) : planOfPlace(o.p, o.day, o.start, o.end); addPlan(maybe ? { ...np, maybe: true } : np); return np;
};
const DECIDE_ACTS = {
  decide: b => openDecide(+b.dataset.d, +b.dataset.a, +b.dataset.e),
  decpick: b => { const o = decTwo()[+b.dataset.i]; if (!o) return; const np = decPlan(o); closeSheet(); toast('Planned: ' + np.title, 'Undo', () => planBack(np.id)); },
  decany: () => { const L = decTwo(); if (!L.length) return; const o = L[L.length > 1 && Math.random() < .5 ? 1 : 0], np = decPlan(o); closeSheet(); toast('The app picked ' + np.title, 'Undo', () => planBack(np.id)); },
  decmore: () => { if (!S.dec) return; S.dec.skip = [...S.dec.skip, ...decTwo().map(o => o.key)]; paintSheet(); PANEL.scrollTop = 0; },
  decback: () => { if (!S.dec) return; S.dec.skip = []; paintSheet(); },
  decask: () => { const o = decTwo().find(x => x.r); if (o) ACTS.ask({ dataset: { id: o.r.id } }); },
  decpencil: () => { const o = decTwo()[0]; if (!o) return; const np = decPlan(o, true); closeSheet(); toast('Penciled in: ' + np.title + ', a maybe', 'Undo', () => planBack(np.id)); },
  move: b => { const pl = S.plans[b.dataset.p], r = find(b.dataset.id); if (!pl || !r) return; const np = planOfEvent(r), was = pl.ref, back0 = swapUndo(pl, np.id), back = () => { if (S.open === r.id) S.open = was; back0(); }; swapPlan(pl, np, { conf: pl.conf }); S.open = r.id; toast('Moved to ' + inDay(r.day) + (P?.ready && P.paired() ? '. ' + cap(askName() ? askName() + '’s' : 'her') + ' app has it' : ''), 'Undo', back); paint(); },
  decrest: () => { const d = S.dec?.day; if (d == null) return; S.off[d] = 1; store.set('off', S.off); closeSheet(); toast('Kept free, on purpose'); },
};

// TRADITIONS (idea 7): a favorite from about a year ago, back in the listings, with its rating, before it starts. Not once it's planned
const tradNow = () => {
  const t = today();
  for (const [k, h] of Object.entries(S.history ?? {})) {
    if (k.startsWith('i|') || !(h?.score >= 7 || (h?.score == null && h?.liked)) || h.again === false || t - (h.at ?? t) < 300 || t - (h.at ?? t) > 400) continue;
    const L = S.events.filter(r => !r.deal && r.day >= t && r.day <= t + 30 && D.seriesOf(r) === k).sort(byTime);
    if (!L.length || L[0].day <= t || L.some(r => Object.values(S.plans).some(p => p.src === 'ev' && p.ref === r.id))) continue;
    return { h, r: L[0], n: L.length };
  }
  return null;
};

// the open stretches of a day: the family window on her work days; otherwise the morning before the nap and the afternoon after it
// (without a napping child, the whole day), less what's planned, daycare and what's past
const openOf = d => {
  const t = today(), [n0, n1] = NAP(d), care = S.prefs.kid?.care, cd = care?.days?.includes(D.partsOf(d).weekday), pl = plansOn(d), c = d === t ? clock() : 0;
  let L = isWork(d) ? [[...winOf(d)]] : little() ? [[540, Math.max(600, n0 - 15)], [n1 + 15, 1110]] : [[540, 1110]];
  const cut = (x, y) => { L = L.flatMap(([a, b]) => y <= a || x >= b ? [[a, b]] : [[a, x], [y, b]]).filter(([a, b]) => b - a >= 60); };
  if (cd && care.from != null) cut(care.from, care.to);
  for (const [s, e] of S.cal?.busy?.[d] ?? []) if (s > 0 || e < 1440) cut(s - 15, e + 15);   // 3.0: what's already on the calendar, too
  for (const p of pl) cut(p.start >= 0 ? p.start - 30 : 0, p.start >= 0 ? endOf(p) + 30 : 1440);
  if (c) cut(0, c + 30);
  return L;
};
