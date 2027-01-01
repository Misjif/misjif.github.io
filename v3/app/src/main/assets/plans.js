'use strict';
// Lexington Family Events 3.0: Plans, Plan my day, Plan the week (the check-in), nudges.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).
// PLANS AND THE WEEKLY CHECK-IN (checkpoint 12). A plan is what the family is actually going to (Saved is just interested): an event
// or a place on a day and time, or an invitation. This weekend is planned, resting on purpose, or open. Once a week the check-in
// walks through the week one step at a time, so the noticing happens here instead of in someone's head.
const satOf = d => { const w = D.partsOf(d).weekday; return w === 6 ? d : d + 6 - w; };   // the coming weekend's Saturday (on a Sunday, next week's)
const wkKey = d => d - ((D.partsOf(d).weekday + 6) % 7);   // the Monday that starts the week of day d
const ciWeek = () => wkKey(today() + 1);   // the week the check-in plans: this one, or from Sunday the next
const plansOn = d => Object.values(S.plans).filter(p => p.day === d).sort((a, b) => a.start - b.start);
const planIdOf = (src, ref, day) => src + '|' + ref + '|' + day;
const weekendOf = sat => { const pl = [...plansOn(sat), ...plansOn(sat + 1)]; return pl.length ? { s: 'planned', pl } : S.rest[sat] || (S.off[sat] && S.off[sat + 1]) ? { s: 'rest' } : { s: 'open' }; };
// 3.16: a plan kept with a part missing gets the part, or goes: one of those stopped every page it was on
const mendPlans = L => { for (const [k, p] of Object.entries(L)) { if (!p || typeof p !== 'object' || !Number.isInteger(p.day)) { delete L[k]; continue; } p.id ??= k; p.src ??= k.split('|')[0]; if (typeof p.title !== 'string') p.title = 'Your plan'; if (!Number.isFinite(p.start)) p.start = p.end = -1; else if (!Number.isFinite(p.end)) p.end = -1; if (typeof p.place !== 'string') p.place = ''; } return L; };
mendPlans(S.plans);
S.plansOff = mendPlans(store.get('plansOff', {}));   // 3.7: plans called off (Not going), id → the plan as it was, with offAt, the time. A key of its own, so 2.13.2 never shows one as a plan
const savePlans = () => { store.set('plans', S.plans); store.set('rest', S.rest); store.set('plansOff', S.plansOff); share(); };
// 3.16: what was there under the same plan before it was planned, for Undo (planBack): planning again something called off, then Undo, used to lose
// that it was called off, and its tickets with it
const PLWAS = new Map();
const addPlan = p => { const o = offOf(p.id); PLWAS.set(p.id, JSON.parse(JSON.stringify({ pl: S.plans[p.id] ?? null, off: o ?? null }))); delete S.plansOff[p.id]; S.plans[p.id] = { at: now(), st: { booked: false, packed: false, done: false }, ...(o ? offBack(o) : {}), ...S.plans[p.id], ...p }; const wd = D.partsOf(p.day).weekday; if (wd === 6) delete S.rest[p.day]; if (wd === 0) delete S.rest[p.day - 1]; if (S.off[p.day]) { delete S.off[p.day]; saveOff(); } parkNew(S.plans[p.id]); savePlans(); toCal(S.plans[p.id]); };   // 3.6: with the parking its page showed   // a plan ends keeping that day free
// 3.0: one that's open for hours is planned for the part you'd go (lights open 5:30 to 10 said "home by 10:20")
const planOfEvent = r => { const v = r.start >= 0 && !r.deal && r.end - r.start >= LONGDAY ? visitOf({ r }) : null, f = v?.flex && !v.over; return { ...planOfEvent0(r), ...(f ? { start: v.s, end: v.e } : {}) }; };
const planOfEvent0 = r => ({ id: planIdOf('ev', r.id, r.day), src: 'ev', ref: r.id, day: r.day, start: r.start, end: r.end > r.start ? r.end : r.start < 0 ? -1 : r.start + 60, title: r.title, place: placeLine(r), kind: r.kind });
const planOfPlace = (p, day, start, end) => ({ id: planIdOf('idea', p.id, day), src: 'idea', ref: p.id, day, start, end, title: p.n, place: p.area || '', cat: p.c });
const tidyPlans = () => { const t = today(); let n = 0; for (const [id, p] of Object.entries(S.plans)) if (p.day < t - 60) { delete S.plans[id]; n++; } for (const k of Object.keys(S.rest)) if (+k < t - 1) { delete S.rest[k]; n++; } for (const [id, o] of Object.entries(S.plansOff)) if (!(o?.day >= t) || S.plans[id]) { delete S.plansOff[id]; n++; } if (n) { store.set('plans', S.plans); store.set('rest', S.rest); store.set('plansOff', S.plansOff); } };

// 3.7: GOING, MAYBE, NOT GOING (27 Dec: "a much better more fluid and less confusing way of cancelling an event"). One control, the same
// three words wherever a plan's status shows: its page, Plans, an invitation. Not going is one tap and never a question: calling a plan
// off can be undone (its tickets stay; the app pays and refunds nothing), so it says what happened, with Undo (NN/g, and Raskin's "Never use
// a warning when you mean undo"). Its calendar entry, reminders, the leave alarm and the countdown go with it (they're all worked out from
// the plans), and come back with Undo or Going. Kept here until its day has passed: Changed your mind? and its own page bring it back
const offOf = id => (S.plans[id] ? null : S.plansOff[id] ?? null);
const offList = () => Object.values(S.plansOff).filter(o => o?.id && o.day >= today() && !S.plans[o.id]).sort((a, b) => a.day - b.day || a.start - b.start);
const offBack = o => { const { offAt, offCal, note, askNo, cal, calw, calr, cals, calno, gone, parked, inside, left, maybe, ...p } = o; return p.st?.done ? { ...p, st: { ...p.st, done: false } } : p; };   // planned again: ready for the day, nothing left over from it
// once he's left there's no Not going: the outing ends as it always has
const offOk = pl => !!pl && !WEB && !pl.gone && !pl.left && !pl.st?.done && pl.day >= today() && !(pl.day === today() && pl.start >= 0 && clock() >= endOf(pl));
const RSVP = [['yes', 'Going'], ['maybe', 'Maybe'], ['no', 'Not going']];
const rsvpOf = pl => (offOf(pl.id) ? 'no' : pl.maybe ? 'maybe' : pl.src === 'invite' && pl.rsvp != null && pl.rsvp >= today() && !pl.said ? '' : 'yes');   // '': an invitation not answered yet
const rsvpSeg = pl => '<div class="rsvp">' + U.seg(RSVP, rsvpOf(pl), 'rsvp', { key: 'v', label: 'Going to ' + pl.title + '?', d: { p: pl.id } }) + '</div>';
// Not going. Paired, it reaches her phone as Not going the way a yes does: on the plan she sees (outing.js, syncPlans), and on her ask
// if the plan came from one. A plan whose day has passed just goes
const callOff = (id, quiet = false) => {
  const p = S.plans[id]; if (!p) return false;
  const tx = TIXON ? tixOf(id).length : 0, had = !!p.cal, a = p.src === 'ev' && P?.ready && P.paired() ? askOf(p.ref) : null, askNo = !!a && a.by !== P.me().id && a.state === 'yes';
  fromCal(p); delete S.plans[id]; closePnl();
  if (p.day >= today()) { const { cal, calw, calr, cals, calno, ...o } = p; S.plansOff[id] = { ...o, offAt: now(), ...(had ? { offCal: 1 } : {}), ...(askNo ? { askNo: 1 } : {}) }; }
  if (askNo) P.answer(p.ref, 'no', '').catch(() => { });
  savePlans();
  if (!quiet) toast('Not going' + (had || tx ? '. ' + cap([had ? 'off your calendar' : '', tx ? 'tickets kept' : ''].filter(Boolean).join('; ')) : ''), 'Undo', () => { goAgain(id, 'undo'); paint(); });
  paint(); return true;
};
// back: Undo puts it back just as it was; Going and Maybe bring it back as that
const goAgain = (id, how = 'yes') => {
  const o = offOf(id); if (!o) return null;
  const p = how === 'undo' ? (({ offAt, offCal, note, askNo, ...q }) => q)(o) : offBack(o);
  if (how === 'maybe') { p.maybe = true; if (p.src === 'invite') p.said = 'maybe'; } else if (how === 'yes' && p.src === 'invite') { p.said = 'yes'; p.rsvp = null; }
  delete S.plansOff[id]; addPlan(p);   // its calendar entry again (not a maybe's), and the day isn't kept free any more
  if (o.askNo && P?.ready && P.paired()) P.answer(p.ref, 'yes', '').catch(() => { });
  return S.plans[id];
};
// Plan it, undone: gone again, quietly, as if it had never been planned
const planBack = id => {
  const p = S.plans[id], b = PLWAS.get(id); if (!p) return; PLWAS.delete(id);
  if (b?.pl) { const { cal, calw, calr, cals } = p; if (b.pl.maybe) fromCal(p); for (const k of Object.keys(p)) delete p[k]; Object.assign(p, b.pl, b.pl.maybe ? { cal: null } : { cal, calw, calr, cals }); savePlans(); reCal(p); paint(); return; }   // it was planned already: as it was then
  fromCal(p); delete S.plans[id]; if (b?.off) S.plansOff[id] = b.off; savePlans(); paint();
};
// 3.16: called off for that day: it isn't picked, suggested or on the widget for that day any more (31 Dec: "cancelled events don't go away
// immediately": the thing he'd just called off came straight back as the day's pick). Find still has it, and its own page brings it back
const offThat = (o, d) => { const id = o.r ? planIdOf('ev', o.r.id, o.r.day) : o.p ? planIdOf('idea', o.p.id, d) : ''; return !!id && !!S.plansOff[id] && !S.plans[id]; }, offKey = () => Object.keys(S.plansOff).join();
// a tap on Going, Maybe or Not going (or an older button that meant one of them)
const rsvpSet = (id, v) => {
  const pl = S.plans[id], o = offOf(id); if (!pl && !o) return; closePnl();
  if (o) { if (v === 'no') return; const n = goAgain(id, v === 'maybe' ? 'maybe' : 'yes'); toast(v === 'maybe' ? 'A maybe, for now' : n?.cal ? 'You’re going. It’s back on your calendar' : 'You’re going'); paint(); return; }
  if (v === 'no') { if (offOk(pl)) callOff(id); return; }
  if (rsvpOf(pl) === v) return;
  if (v === 'maybe') { const had = !!pl.cal; fromCal(pl); pl.maybe = true; if (pl.src === 'invite') pl.said = 'maybe'; savePlans(); toast(had ? 'A maybe. Off your calendar for now' : 'A maybe, for now'); paint(); return; }
  delete pl.maybe; if (pl.src === 'invite') { pl.said = 'yes'; pl.rsvp = null; } savePlans(); toCal(pl); toast(pl.src === 'invite' && !pl.me ? 'You’re going. Remember to tell them' : pl.cal ? 'You’re going. It’s on your calendar' : 'You’re going'); paint();
};
// what calling it off did, and the one next step that might help, only when it does: the tickets (their money back), another day for a
// place (places can move), or indoors when it's wet. Nothing for an event with no tickets on a dry day
const offWords = o => { const tx = TIXON && tixOf(o.id).length; return o.offCal && tx ? 'Off your calendar; tickets kept.' : o.offCal ? 'Off your calendar.' : tx ? 'Tickets kept.' : ''; };
// money back only where money was paid: a free event or place with a saved reservation has none to get back
const offPaid = o => { const s = srcOf(o); return s.r ? !s.r.free : s.p ? s.p.cost !== 0 : true; };
const offNext = o => (TIXON && tixOf(o.id).length && offPaid(o) ? U.a('See if you can get your money back', 'offtix', { p: o.id }) + '.' : o.src === 'idea' && ideaById(o.ref) ? U.a('Another day', 'offday', { p: o.id }) + '?' : outdoorPlan(o) && rainLikely(o) ? U.a('Find something indoors then', 'offin', { p: o.id }) + '.' : '');
const offLine = o => { const nm = askName() || herName() || 'her'; return [esc(offWords(o)), offNext(o), o.src === 'invite' && !o.me ? 'Remember to tell them.' : '', !P?.ready || !P.paired() ? '' : o.note ? esc('Your note: “' + o.note + '”') + ' ' + U.a('Change it', 'offnote', { p: o.id }) : U.a('Add a note for ' + esc(nm), 'offnote', { p: o.id })].filter(Boolean).join(' '); };
const offStopOf = o => ({ at: -8, i: 'calx', h: 'Not going', p: offLine(o) });   // on its page: says so; the bar has Going after all

// a little one's nap (12:30 to 2:30 unless set), and the slots around it: the morning, and after the nap (without a napping child, the morning and the afternoon)
const NAP = d => (d != null && S.napon[d]) || S.prefs.nap || [750, 870];   // 3.1: d, a day: that day's own nap when it has one (napon, options.js); without it, every day's
const napClash = (a, e, d) => { const [n0, n1] = NAP(d); return a < n1 && e > n0; };
const SLOTS = d => { const [n0, n1] = NAP(d); return little() ? [[570, Math.max(630, n0 - 30)], [n1 + 30, n1 + 150]] : [[570, 720], [720, 1020]]; };
// 3.0: when to go to a place that day: the first stretch around the nap when it's open for at least an hour (it could say 9:30 for one that
// opens at 1), clear of what's on the calendar, with half an hour to get away (any: whatever's on the calendar, for its own page to say so)
const slotOpen = (p, day, a, s, e) => {
  const st = IDS.statusOf(p, day, s, S.wx);
  if (st.k === 'open' && st.b - s >= 60) return [s, Math.min(e, st.b)];
  if (st.k === 'later' && st.a <= Math.max(e - 45, a) && st.b - st.a >= 60) return [st.a, Math.min(Math.max(e, st.a + 90), st.b)];
  if (st.k === 'daily') return [s, e];
  if (st.k === 'unknown') { const s2 = Math.max(s, 600); return s2 <= e - 45 ? [s2, e] : null; }   // hours nobody lists: not before 10
  return st.k === 'later' && a >= NAP(day)[1] && st.a <= 1020 ? [st.a, Math.min(st.a + 90, st.b)] : null;
};
const slotFor = (p, day, from = -1, any = false) => {
  const busy = any || WEB ? [] : (S.cal?.busy?.[day] ?? []).filter(([, , ti]) => !plansOn(day).some(x => x.title === ti || String(ti).startsWith(x.title.slice(0, 18)))).map(([s, e]) => [s - 30, e + 30]).sort((x, y) => x[0] - y[0]);
  for (const [a, e] of SLOTS(day)) {
    const s = Math.max(a, from); if (s > e - 45) continue; const sl = slotOpen(p, day, a, s, e); if (!sl) continue;
    let [x, y] = sl; for (const [b0, b1] of busy) { if (b1 <= x || b0 >= y) continue; if (b0 - x >= 75) y = b0; else x = b1; }
    if (y - x >= Math.min(45, sl[1] - sl[0])) return [x, y];
  }
  return null;
};
// how much of a hassle: booking, a drive, crowds, the nap, the cost. 1 easy, 2 some hassle, 3 a big outing
const hassleOf = o => {
  let h = 0; const why = [];
  if (o.r) {
    const r = o.r, a = aboutOf(r);
    if (D.bookOf(r, a, r.src === 'L' ? S.reg[r.lid] : null, today(), now())) { h++; why.push('needs booking'); }
    if (r.town) { h++; why.push('a drive'); }
    if (crowd(r).level >= 2) { h++; why.push('busy'); }
    if (!r.free) { h += .5; why.push('costs'); }
    if (little() && r.start >= 0 && napClash(r.start, r.end > r.start ? r.end : r.start + 60, r.day)) { h++; why.push('nap time'); }
  } else if (o.p?.c === 'trip') { h += 2; why.push('a long drive'); }
  return { n: h < 1 ? 1 : h < 2 ? 2 : 3, why };
};
// PLAN MY DAY: the best event or place for the day that fits the family, leaves the nap free, suits the energy, with the least hassle;
// with a rain backup (indoors, near the same time) when it's outdoors and rain is likely. 3.8: strict, for Plan a day: only what can
// really be done that day (dayNo), a place only at a time that really works (placeDay), and on her work day, for all of you, only a
// place open an hour of the family time (scoreOf's win)
// 3.10: WHOSE TURN IT IS. Many things score the same (seven free parks and trails at 46), and the first in the list always won. Up to ten
// points, its own for each half of a day (before and after the nap), so what's as good as the rest takes turns: each step adds the golden
// ratio, so what was at the top is in the middle the next time. The same on the widget and in the app, and still while he looks
const turnOf = (key, day) => { let h = 7; for (const c of key) h = (h * 31 + c.charCodeAt(0)) % 100003; const half = day * 2 + (day === today() && clock() >= NAP(day)[1] ? 1 : 0); return 10 * ((h / 100003 + half * .6180339887) % 1); };
// everything that fits a day, the best first
// 3.13: from: not before that minute (After the nap)
const easyGo = (o, v) => v.dr <= 20 && (o.r ? D.actOf(o.r, aboutOf(o.r)).n : o.p.act?.[0] ?? 2) <= 1 && !(o.r && (crowd(o.r).level > 1 || bookSoon(o.r)));   // 3.13: for a low day: close, sitting down, no crowd, nothing to book
const dayRank = (day, energy = 'ok', strict = false, from = -1) => {
  const two = modeOf(day) === 'kid', limit = energy === 'low' ? 1 : energy === 'ok' ? 2 : 3, t = today(), w = IDS.dayWeather(S.wx, day, t, clock()), wet = !!w && (w.wet || (w.x?.p ?? 0) >= 40), out = [];
  for (const r of S.events) {
    if (r.day !== day || r.deal || hidEv(r) || hardFor(r) || farEv(r)) continue;
    const f = D.fitOf(r, S.cal); if (two ? kidFit(r)?.s !== 'ok' : f.s === 'out' || f.s === 'clash') continue;   // 3.0: on her work day, what's good for the two of you
    if (strict) { if (dayNo(visitOf({ r }), two)) continue; }
    else { if (day === t && r.start >= 0 && r.start < clock() + 60) continue; if (little() && !r.deal && answerOf(visitOf({ r })).k === 'n') continue; }   // 3.0: one that cuts into the nap or runs past bedtime isn't a best pick
    if (taste(D.seriesOf(r)) <= -100) continue; const hz = hassleOf({ r }); if (hz.n > limit || (energy === 'low' && !easyGo({ r }, visitOf({ r }))) || (r.start >= 0 && r.start < from)) continue;
    const outd = D.isOutdoor(r, aboutOf(r)), a = r.start < 0 ? SLOTS(day)[0][0] : r.start, e = r.start < 0 ? SLOTS(day)[0][1] : r.end > r.start ? r.end : r.start + 60;
    out.push({ key: r.id, r, hz, outd, day, start: a, end: e, s: 60 - hz.n * 10 + (S.saved[r.id] ? 15 : 0) + (r.tots ? 8 : 0) - (f.s === 'iffy' ? 10 : 0) - crowd(r).level * 3 - (wet && outd ? 25 : 0) + taste(D.seriesOf(r)) + turnOf(D.seriesOf(r), day) - ledLess(D.seriesOf(r), day) });
  }
  for (const p of placesOn()) {
    if (hardP(p) || farP(p) || taste('i|' + p.id) <= -100) continue;
    const hz = hassleOf({ p }); if (hz.n > limit || (energy === 'low' && !easyGo({ p }, { dr: minsToPl(p) }))) continue;
    const sl = strict ? placeDay(p, day, two, from) : slotFor(p, day, day === t ? Math.ceil((clock() + 30) / 15) * 15 : -1);
    if (sl) {
      const [a, e] = sl, sc = IDS.scoreOf(p, day, a, S.wx, w, strict && !two && isWork(day) ? winOf(day) : null, true); if (!sc) continue;
      const outd = ['park', 'nature', 'horse'].includes(p.c);
      out.push({ key: p.id, p, hz, outd, day, start: a, end: e, s: sc.s - hz.n * 10 - (wet && outd ? 25 : 0) + taste('i|' + p.id) + turnOf(p.id, day) - ledLess(p.id, day) });
    }
  }
  out.sort((x, y) => y.s - x.s);
  return { out, rain: wet || (w?.x?.p ?? 0) >= 30 };
};
const withBackup = (o, { out, rain }) => ({ ...o, backup: o.outd && rain ? out.find(x => !x.outd && x.key !== o.key) ?? null : null });
// 3.13: CHANGE ONE THING, on Plan a day: what the next one has to be. near, a quarter of an hour's drive at most; in, indoors; short, home again
// within two and a half hours; nap, after the nap (dayRank's from)
const WANTS = [['near', 'Closer'], ['in', 'Indoors'], ['short', 'Shorter'], ['nap', 'After the nap']];
const wantOk = (o, w) => { if (w.in && o.outd) return false; if (!w.near && !w.short) return true; const v = visitOfPick(o); return (!w.near || v.dr <= 15) && (!w.short || v.hm - v.lv <= 150); };
const planMyDay = (day, energy = 'ok', skip = [], strict = false, want = null) => { const w = want ?? {}, R = dayRank(day, energy, strict, w.nap ? (little() ? NAP(day)[1] + 30 : 720) : -1), left = R.out.filter(o => !skip.includes(o.key)), best = left.find(o => wantOk(o, w)); return best ? withBackup(best, { ...R, out: left }) : null; };
// the weekend's proposal: Saturday if it's still open (and has time left), else Sunday
const planWeekend = () => {
  const t = today(), sat = satOf(t), skip = S.wkplan?.sat === sat ? S.wkplan.skip ?? [] : [], energy = S.ci?.energy ?? 'ok';
  let pick = null;
  for (const d of [sat, sat + 1]) { if (d < t || plansOn(d).length || S.off[d]) continue; pick = planMyDay(d, energy, skip); if (pick) break; }
  S.wkplan = pick ? { ...pick, sat, skip } : { none: true, sat, skip };
};
// 3.8: PLAN A DAY (it was Plan my Saturday, the weekend only; 28 Dec: "any day of the week ... so no ineligible events show up on the set
// day"). One outing on the day he picks, today or one of the six after it. What can really be done that day, as the app works each thing
// out (visitOf): not over, and today still in time from home (the drive, parking and a quarter of an hour to get going); not full; for a
// place, her shift (all of you) or daycare (the two of you); the weather, for one outdoors; the nap and bedtime. The day itself, the
// hours, how far, ages, how active and Not for us are planMyDay's own. '' when it fits, else why not
const READY = 15;
const dayNo = (v, two) => {
  const c = v.day === today() ? clock() : -1, care = S.prefs.kid?.care;
  if (v.over || (c >= 0 && (v.flex ? v.s > v.open[1] - Math.min(v.stay, 45) : v.lv < c + (v.p ? 5 : READY)))) return 'late';
  if (v.r && !v.booked && (v.book?.state === 'full' || v.book?.state === 'closed')) return 'full';
  if (v.p && (two ? !!care?.days?.includes(D.partsOf(v.day).weekday) && v.lv < care.to && v.hm > care.from : v.fit.s === 'out' || v.fit.s === 'clash')) return 'busy';
  if (v.risk) return 'weather';
  return v.nap === 'cuts' || v.late ? 'nap' : '';
};
// a place's time that day that really works: open then (slotFor: its hours, its season, a holiday, his calendar), today from when he
// could be there, and clear of dayNo; else the next stretch around the nap. Hours nobody lists end by the closing its note gives (lateOf)
const placeDay = (p, day, two, after = -1) => {
  const c = day === today() ? clock() : -1; let from = c < 0 ? -1 : Math.ceil((c + READY + minsToPl(p) + 10) / 15) * 15; from = Math.max(from, after);
  for (let i = 0; i < 4; i++) {
    let sl = slotFor(p, day, from); if (!sl) return null;
    const st = IDS.statusOf(p, day, sl[0], S.wx); if (st.k === 'unknown') sl = [sl[0], Math.min(sl[1], IDS.lateOf(st.note))];
    if (sl[1] - sl[0] >= 45 && !dayNo(visitOf({ p, day, start: sl[0], end: sl[1] }), two)) return sl;
    const nx = SLOTS(day).find(([a]) => a > sl[0]); if (!nx) return null; from = Math.max(from, nx[0]);
  }
  return null;
};
// the days. A planned one, or one kept free, has nothing to pick; the rest are worked out once per change of the world, as Home's picks are
const dayOpen = d => !plansOn(d).length && !keptFree(d);
let dayMemo = { k: '', v: new Map() };
const wantKey = () => Object.keys(S.want ?? {}).filter(k => S.want[k]).sort().join('+');
const dayPick = (d, skip = [], energy = S.ci?.energy ?? 'ok', want = null) => {
  const k = worldKey() + '|' + JSON.stringify([S.off, S.rest]); if (dayMemo.k !== k) dayMemo = { k, v: new Map() };
  const q = d + '|' + energy + '|' + skip.join() + '|' + (want ? wantKey() : ''); if (!dayMemo.v.has(q)) dayMemo.v.set(q, dayOpen(d) ? planMyDay(d, energy, skip, true, want) : null);
  return dayMemo.v.get(q);
};
// the day it opens on: today while something still fits, else (3.13) her next day off, else tomorrow, the weekend's days, then the rest of
// the week; with nothing anywhere, the first open day
const dayFirst = () => { const t = today(), L = [2, 3, 4, 5, 6].map(i => t + i), we = L.filter(d => [0, 6].includes(D.partsOf(d).weekday)), off = [t + 1, ...L].filter(dayOff); return [t, ...off, t + 1, ...we, ...L.filter(d => !we.includes(d))].find(d => dayPick(d)) ?? [t, t + 1, ...L].find(dayOpen) ?? t; };
// for a day with nothing: the next one that has something (then the ones before it)
const dayNext = d => { const L = [0, 1, 2, 3, 4, 5, 6].map(i => today() + i); return [...L.filter(x => x > d), ...L.filter(x => x < d)].find(x => dayPick(x)) ?? null; };
const planDayOf = d => { S.wkday = d; const skip = S.wkplan?.d === d ? S.wkplan.skip ?? [] : [], o = dayPick(d, skip, S.ci?.energy ?? 'ok', S.want); S.wkplan = o ? { ...o, d, skip } : { none: true, d, skip }; };
// 2.3: NAP-SMART DAY TRIPS (idea 5). A drive of 40 minutes or more, with a little one: time it so the nap happens in the car. Morning there and
// the nap on the way home, or the nap on the way there. Each is a choice on the place's page, with when to leave: never a time that's past,
// and half an hour to get going
const tripSlots = (p, d) => {
  const dr = minsOf(p.drive) ?? 0; if (!little() || !carNap() || dr < 40) return null;
  const [n0] = NAP(d), t = today(), c = d === t ? clock() : 0, L = [];
  const homeA = Math.max(540, Math.ceil((c + 30) / 15) * 15) + dr; if (n0 - 10 - homeA >= 75) L.push({ k: 'home', a: homeA, e: n0 - 10, w: 'The nap on the way home', x: 'Leave ' + D.hm(homeA - dr) + ', head home at ' + D.hm(n0 - 10) + ': about ' + dr + ' min asleep in the car' });
  const thereA = n0 + dr; if (n0 >= c + 30) L.push({ k: 'there', a: thereA, e: Math.min(thereA + 150, 1110), w: 'The nap on the way there', x: 'Leave at ' + D.hm(n0) + ', there at ' + D.hm(thereA) + ': about ' + dr + ' min asleep in the car' });
  return L.length ? L : null;
};
// her app's Home: the week he sent her
const weekNote = () => '<div class="in wknote" style="margin-top:32px"><div class="k">' + esc(partner() ? 'From ' + partner() : 'The week ahead') + '</div><div class="bub" style="margin-top:10px"><b>Our week</b>\n' + esc(String(S.week.text).replace(/^The week ahead\n/, '')) + '</div></div>';

// ---------- PLAN THE WEEK: five steps on one line across the top, one thing on each, every one skippable ----------
const CISTEPS = ['Your week', 'Book now', 'How much energy?', 'Something for her', 'Send it'];
const ciFresh = () => { if ((S.ci?.step ?? 0) === 2 && !S.wkplan && weekendOf(satOf(today())).s === 'open') planWeekend(); };
const openCheckin = (step = 0) => { S.ci = { step, energy: null }; S.wkplan = null; ciFresh(); openPage('checkin'); };
const checkinView = () => {
  const st = S.ci?.step ?? 0, n = CISTEPS.length; if (S.ci?.done) return ciDoneView();
  const o = [ciWeekStep, ciBookStep, ciWeekendStep, ciHerStep, ciSendStep][st](), back = st > 0 ? U.btn('Back', 'ciback') : '';
  return U.plain(o.h, o.body, { say: o.say, k: 'Plan the week, step ' + nw(st + 1) + ' of ' + nw(n), l: 'x', top: '<div style="margin:0 34px">' + U.steps(n, st).replace('class="steps"', 'class="steps" style="margin:0"') + '</div>', art: o.art ?? 'page', b: o.bar ?? back + U.gold('Next', 'cinext') });
};
// when school is out for a while, said once, on its first day
const breakSay = (d, from) => { const s = D.schoolOn(d); if (!s.known || !s.out || s.weekend || D.holidayOn(d)) return ''; const p = d > from ? D.schoolOn(d - 1) : null; if (p?.out && !p.weekend && p.name === s.name) return ''; const back = D.backToSchool(d); return s.name + (/break/i.test(s.name) && back ? ', no school until ' + shortDay(back) : '') + '.'; };
const ciWeekStep = () => {
  const t = today(), L = Array.from({ length: 7 }, (_, i) => dayInfo(t + i, { ideas: false })), [a, b] = weekSay(L), tr = traditions(); let had = '';
  const rows = L.map(o => {
    const m = o.main, s = m ? srcOf(m) : {}, brk = breakSay(o.d, t), nm = brk && brk !== had ? ' ' + esc(brk) : ''; if (brk) had = brk; const P2 = m && !m.maybe && m.start >= 0 ? esc(cap(hmS(m.start)) + '. ' + (leaveAt(m) != null ? 'Leave at ' + hmN(leaveAt(m)) + '.' : '')) : o.p;
    return { t: o.d === t ? 'Today' : esc(wdShort(o.d)), t2: esc(monDay(o.d)), i: m ? (s.r ? icOf(s.r) : s.p ? s.p.cat.icon : 'gift') : o.work ? 'brief' : 'ring', h: o.work && !m ? '<span class="s">' + esc(theirNm() + ' works') + '</span>' : o.h, p: (o.work && !m ? esc(cap(span0(...shiftOf(o.d))) + '.') : P2) + nm, c: m && !m.maybe ? 'on' : '', open: o.open, label: longDay(o.d) };
  });
  return { h: 'Your week', say: U.B(a) + ' ' + esc(b), body: U.line(endLast(rows), 'margin-top:30px') + '<div class="in" style="margin-top:28px">' + U.sm('Add something we’re invited to', 'ciinv', null, { i: 'add' }) + '</div>' + (tr.length ? U.sec('A year ago, you liked', U.rows(tr.map(x => U.row(esc(x.title), esc(x.r ? 'It’s back, ' + shortDay(x.r.day) : 'Go again?'), { act: x.r ? 'open' : 'wplace', d: { id: x.r ? x.r.id : x.p.id, d: x.r ? x.r.day : satOf(t) } })))) : '') };
};
const ciBookStep = () => {
  const L = bookSorted(bookList(), 'urgent').filter(o => o.b.state !== 'full' && o.b.state !== 'closed').slice(0, 5), hot = L.filter(o => o.u?.band === 'red' && o.u.left <= 0).length, soon = L.filter(o => o.u?.band === 'red').length, said = new Set();
  if (!L.length) return { h: 'Book now', say: U.Y('Nothing to book.') + ' Everything you’d like is just show up.', body: '', art: 'shows' };
  return { h: 'Book now', say: (hot ? U.N(cap(nw(hot)) + (hot === 1 ? ' runs out' : ' run out') + ' today.') : soon ? U.N(cap(nw(soon)) + (soon === 1 ? ' runs out' : ' run out') + ' soon.') : U.Y('Nothing urgent.')) + (L.length > (hot || soon) ? ' The rest can wait a little.' : ''), body: U.line(endLast(L.map((o, i) => bookStop(o, { byDay: true, acts: i < Math.max(1, hot) && o.u?.band === 'red' ? 'b' : '', said, calm: i > 0 }))), 'margin-top:32px') + '<div class="in" style="margin-top:24px">' + U.chs([U.ch('All ' + nw(bookList().length) + ' to book', 'bookall')]) + '</div>', art: 'shows' };
};
const ENERGY = [['low', 'Low', 'Easy, or home'], ['ok', 'OK', 'One outing'], ['good', 'Good', 'A day trip']];
const ciWeekendStep = () => {
  const t = today(), sat = satOf(t), w = weekendOf(sat), e = S.ci?.energy ?? 'ok', nxt = sat - t === 6 ? 'next weekend' : 'the weekend';
  if (w.s === 'planned') return { h: cap(nxt) + '’s planned', say: 'Nothing more to decide.', art: artOfPlan(w.pl[0]), body: '<div class="in" style="margin-top:28px">' + U.rows(w.pl.map(p => { const s = srcOf(p); return U.row(esc(p.title), esc(wdLong(p.day) + (p.start >= 0 ? ' at ' + hmS(p.start) : '') + (p.maybe ? ', a maybe' : '')), { act: s.r ? 'open' : s.p ? 'wplace' : 'outing', d: { id: p.ref ?? '', d: p.day, p: p.id }, pic: U.pic(artOfPlan(p), '', { seed: p.id }) }); })) + '</div>' };
  if (w.s === 'rest') return { h: 'A rest weekend', say: U.Y('On purpose.') + ' Nothing to plan, and nothing to pack.', body: '<div class="in" style="margin-top:28px">' + U.sm('Plan something after all', 'wkunrest') + '</div>' };
  const seg = '<div class="in" style="margin-top:26px">' + U.seg(ENERGY, e, 'cienergy', { tall: true, label: 'Energy' }) + '</div>', o = S.wkplan && !S.wkplan.none ? S.wkplan : null; let body = seg, art = 'moving';
  if (o) {
    const v = visitOfPick(o), q = answerOf(v), wet = !v.outd && ['rain', 'storm', 'snow', 'drizzle'].includes(D.dayStory(S.wx, o.day, t, clock())?.glyph); art = pickArt(o)[0];
    body += '<div class="in" style="margin-top:34px">' + '<button class="hero" style="height:190px;width:100%;display:block"' + openOfPick(o) + ' aria-label="' + esc(titleOf(o) + ', opens its page') + '">' + U.pic(art) + '</button><div class="k" style="margin-top:20px">Then this one, ' + esc(o.day === t ? 'today' : o.day === t + 1 ? 'tomorrow' : 'on ' + wdLong(o.day)) + '</div><div class="big" style="margin-top:4px">' + esc(titleOf(o)) + '</div><p class="say" style="margin-top:9px">' + U.B(cap(span0(v.s, v.e)) + ',') + ' ' + U.Y(v.nap === 'before' ? 'before the nap.' : v.s >= v.n1 && little() ? 'after the nap.' : 'and it fits.') + (wet ? ' It’s indoors, so the ' + (D.dayStory(S.wx, o.day, t, clock()).glyph === 'snow' ? 'snow' : 'rain') + ' won’t matter.' : o.backup ? ' If it rains, ' + esc(titleOf(o.backup)) + '.' : ' ' + esc(cap(awaySay(v.dr)) + '.')) + '</p><div class="hrow" style="margin-top:20px">' + U.btn('Another', 'wkmore', null, { i: 'shuffle' }) + U.btn('Plan it', 'wkok', null, { i: 'calplus', c: 'w1' }) + '</div></div>';
  } else body += '<div class="in" style="margin-top:28px">' + U.note('Nothing fits that energy. Try another, or rest.', 'moon') + '</div>';
  return { h: 'How much energy?', say: 'For ' + nxt + '. There’s no wrong answer.', art, body: body + '<div class="in" style="margin-top:32px">' + U.row('Keep the weekend empty', 'Rest counts, too', { act: 'wkrest', r: 'moon' }) + '</div>' };
};
// something from her own list, in the next two weeks; skip: the ones already turned down
const forHer = (skip = S.ci?.herSkip ?? []) => {
  const fav = (S.prefs.herfav ?? []).map(x => String(x).toLowerCase().trim()).filter(Boolean); if (!fav.length) return null;
  const t = today(), hit = s => fav.some(f => s.toLowerCase().includes(f));
  const r = S.events.filter(r => r.day >= t && r.day <= t + 14 && !r.deal && !skip.includes(r.id) && !hidEv(r) && !hardFor(r) && !['out', 'clash'].includes(D.fitOf(r, S.cal).s) && hit(r.title + ' ' + (aboutOf(r)?.text ?? ''))).sort(byTime)[0];
  if (r) return { r };
  const p = placesOn().find(p => !skip.includes(p.id) && !hardP(p) && hit(p.n + ' ' + (p.what ?? '')));
  return p ? { p, d: satOf(t) } : null;
};
const ciHerStep = () => {
  const fav = S.prefs.herfav ?? [], nm = herName() || askName() || 'her', h = 'Something for ' + esc(nm), form = '<div class="in" style="margin-top:28px"><label class="fld">' + ic('star') + '<input id="herfav" type="text" maxlength="200" value="' + esc(fav.join(', ')) + '" placeholder="Brunch, live music, gardens" aria-label="Things she loves, with commas between" enterkeyhint="done" autocomplete="off"></label><div class="hrow" style="margin-top:14px">' + U.btn('Save her list', 'cifav', null, { i: 'check' }) + '</div>' + '<div style="margin-top:22px">' + U.note('It stays on this phone.', 'lock') + '</div></div>';
  if (!fav.length || S.ci?.favEdit) return { h, say: 'A few things she loves, with commas between. The app looks for them each week.', body: form, art: 'dusk' };
  const list = U.sec(herName() ? 'Her list' : 'The list', U.chs(fav.map(x => '<span class="ch">' + esc(cap(x)) + '</span>')), '<button' + U.act('cifavedit') + '>Change it</button>'), s = forHer();
  if (!s) return { h, say: (S.ci?.herSkip?.length ? 'That’s all of it' : 'Nothing on her list') + ' in the next two weeks.', body: list, art: 'dusk' };
  const o = s.r ? { r: s.r, day: s.r.day, start: s.r.start, end: s.r.end } : { p: s.p, day: s.d, start: SLOTS(s.d)[0][0], end: SLOTS(s.d)[0][1] }, art = pickArt(o)[0], off = dayOff(o.day), unk = !off && !isWork(o.day), price = s.r ? priceOf(s.r) : s.p.cost === 0 ? 'Free' : '', kid = s.r && s.r.start >= BED() && little() && kidName();
  return { h, say: 'From her own list, so she gets something, too.', art, body: '<div class="in" style="margin-top:28px"><button class="hero" style="height:190px;width:100%;display:block"' + openOfPick(o) + ' aria-label="' + esc(titleOf(o) + ', opens its page') + '">' + U.pic(art) + '</button><div class="k" style="margin-top:20px">' + esc(longDay(o.day) + (s.r && s.r.start >= 0 ? ' at ' + hmS(s.r.start) : '')) + '</div><div class="big" style="margin-top:4px">' + esc(titleOf(o)) + '</div><p class="say" style="margin-top:9px">' + (unk ? (knownWork() ? 'Her shifts aren’t out that far yet.' : '') + (kid ? ' ' + esc(kidName()) + '’s asleep by then.' : '') : off ? U.Y('She’s off that day' + (kid ? ',' : '.')) + (kid ? ' and ' + esc(kidName()) + '’s asleep by then.' : '') : U.W('She works that day.')) + (price ? ' ' + esc(price) + '.' : '') + '</p><div class="hrow" style="margin-top:20px">' + U.btn('Another', 'cihernext', null, { i: 'shuffle' }) + U.btn('Plan it', 'ciherplan', null, { i: 'calplus', c: 'w1' }) + '</div><div style="margin-top:24px">' + U.row('Send it to ' + (herName() ? esc(herName()) : 'her') + ' first', 'So she can say what she thinks', { act: s.r ? 'share' : 'ishare', d: { id: s.r ? s.r.id : s.p.id }, r: 'send' }) + '</div></div>' + list };
};
const weekLines = () => {
  const t = today(), L = [], sat = satOf(t);
  for (let d = t; d < t + 8; d++) { for (const p of plansOn(d)) L.push((d === t ? 'Today' : d === t + 7 ? 'Next ' + wdLong(d) : wdLong(d)) + ': ' + p.title + (p.start >= 0 ? ' at ' + hmN(p.start) : '') + (p.maybe ? ', maybe' : p.start >= 0 && leaveAt(p) != null ? ', leave ' + hmN(leaveAt(p)) : '')); if (S.off[d] && !S.rest[sat]) L.push((d === t ? 'Today' : wdLong(d)) + ': kept free, on purpose'); }
  if (S.rest[sat]) L.push(D.sayDay(sat, { month: 'long', day: 'numeric' }) + ' weekend: rest, on purpose');
  const book = bookList().filter(o => o.u?.band === 'red' && o.b.state === 'open').slice(0, 4), nm = o => o.r.title.split(/:\s|\s[–-]\s/)[0], now1 = book.filter(o => o.u.left <= 0), then1 = book.filter(o => o.u.left > 0); if (now1.length) L.push('To book today: ' + andList(now1.map(nm))); if (then1.length) L.push('To book by ' + (then1[0].u.left === 1 ? 'tomorrow' : wdLong(then1[0].u.by)) + ': ' + andList(then1.map(nm)));
  return L.length ? L : ['Nothing planned yet'];
};
const weekSummary = () => 'The week ahead\n' + weekLines().join('\n');
const nudgeRow = () => { if (!A?.notifyState) return ''; return A.notifyState() === 'granted' ? optRow('plan7', { p: 'A nudge on Sunday, if it isn’t planned yet' }) : U.row('A nudge to plan the week', 'Android has notifications off', { act: 'notifyon', v: 'Allow' }); };
const ciSendStep = () => {
  const paired = !WEB && P?.ready && P.paired(), nm = askName() || herName(), sent = paired && S.week?.wk === ciWeek() && S.week.text === weekSummary();
  return { h: 'Send it to ' + esc(nm || 'her'), say: 'So you both have the same week in mind.', art: 'night', body: '<div class="in" style="margin-top:28px"><div class="bub"><b>Our week</b>\n' + esc(weekLines().join('\n')) + '</div><div style="margin-top:16px">' + (sent ? U.note(U.Y('It’s in ' + esc(hers()) + ' app.'), 'check') : U.note('Only this goes. Nothing from your calendars.', 'lock')) + '</div></div><div class="in" style="margin-top:34px">' + nudgeRow() + '</div>', bar: U.btn('Done', 'cidone') + U.gold(sent ? 'Send it again' : 'Send it', 'cisend', null, { i: 'send' }) };
};
// done: what the week looks like now, and when the next one is
const ciDoneView = () => {
  const t = today(), PL = upPlans().filter(p => !p.maybe && p.day < t + 8).slice(0, 3), n = weeksPlanned(), L7 = Array.from({ length: 7 }, (_, i) => dayInfo(t + i, { ideas: false })), free = L7.filter(o => o.k === 'free').length, [a] = weekSay(L7), sun = (d => (d <= t ? d + 7 : d))(t + ((7 - D.partsOf(t).weekday) % 7)), w = skyNow(t);
  const L = PL.map(p => { const s = srcOf(p), lv = p.start >= 0 ? leaveAt(p) : null; return { t: p.day === t ? 'Today' : esc(wdShort(p.day)), t2: lv != null ? esc(hm0(lv)) : esc(monDay(p.day)), i: s.r ? icOf(s.r) : s.p ? s.p.cat.icon : 'gift', h: esc(p.title), p: p.day === t && lv != null && lv > clock() ? esc(leaveHead(D.msOf(t, lv)) + '.') : bookedOf(p) && TIXON && !tixOf(p.id).length && tixNeed(p) ? 'Booked. Add the tickets when they come.' : lv != null ? esc('Leave at ' + hmS(lv) + '.') : 'Any time.', c: 'on', open: s.r ? ['open', { id: s.r.id }] : s.p ? ['wplace', { id: s.p.id, d: p.day }] : ['outing', { p: p.id }], label: p.title }; });
  L.push({ t: 'Sun', t2: esc(monDay(sun)), i: 'calendar', h: 'Plan the next one', p: 'It takes five minutes.', c: 'end' });
  const PH = sideH(380, 200); return U.page(['<div class="pic" style="height:' + PH + 'px">' + sceneSky(PH) + '<div class="fadeb"></div></div>' + U.top([], { l: 'x' }) + '<div class="in" style="padding-top:' + (PH - 80) + 'px"><h1>That’s the week</h1><p class="say" style="margin-top:9px">' + esc(a.replace(/\.$/, '') + (free ? ', and ' + plur(free, 'day') + ' kept free on purpose' : '') + '.' + (n > 1 ? ' That’s ' + nw(n) + ' weeks planned so far.' : '')) + '</p></div>', U.line(L, 'margin-top:36px')], { art: 'dusk', cls: 'barred', bar: U.bar(U.btn('Our week', 'ciweek', null, { i: 'calendar' }) + U.gold('Done', 'close', null, { i: 'check' })) });
};
// 2.0, rule 7 (kind words, no guilt): weeks planned add up and never go back to zero (1.x kept a streak, which a missed week lost)
const weeksPlanned = () => S.checkin.total ?? S.checkin.streak ?? 0;
const finishCheckin = () => { const w = ciWeek(); if (S.checkin.last !== w) { S.checkin = { last: w, total: weeksPlanned() + 1 }; store.set('checkin', S.checkin); } S.ci = { ...S.ci, done: true }; nudged = ''; paint(); PANEL.scrollTop = 0; };
const dayOfInput = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAYMS) : null; };
// something you're invited to, or a plan of your own: its answers are the sheet in when.js (3.15)
const inviteView = () => {
  const o = offOf(S.inv), p = S.plans[S.inv] ?? o; if (!p) return U.plain('An invitation', '', { say: 'It isn’t in your plans any more.' });
  const t = today(), v = visitOf({ pl: p }), q = answerOf(v), st = rsvpOf(p), due = !o && st !== 'yes' && p.rsvp != null && p.rsvp >= t, seg = offOk(p) ? rsvpSeg(p) : '', lv = p.start >= 0 && !o ? leaveAt(p) : null, hm = p.start >= 0 && !o ? homeOf(p) : null, g = groundOf(p.day, { own: p.id }), L = [], put = (at, s) => L.push({ at, ...s }), gift = packOf(p).some(i => i.k === 'gift'), got = (p.pack ?? []).includes('gift'), [n0] = NAP(p.day);
  // 3.7: its answer, on the line: Going, Maybe or Not going (not answered yet, none of them)
  if (o) put(-9, offStopOf(o));
  else if (due) put(-9, U.nowStop('Answer by ' + (p.rsvp === t ? 'tonight' : p.rsvp < t + 7 ? wdLong(p.rsvp) : monDay(p.rsvp)), (st === 'maybe' ? 'A maybe for now. ' : '') + (p.rsvp === t ? '' : 'The morning brief reminds you the day before.'), '', seg));
  else put(-9, st === 'maybe' ? { i: 'clock', h: 'A maybe', p: 'It isn’t on your calendar until you say Going.', x: seg } : { t: 'Done', i: 'check', h: 'Going', p: calSay(p), x: seg });
  if (gift && !o) put(-5, { t: got ? 'Done' : p.day - 1 <= t ? 'Today' : esc(wdShort(p.day - 1)), t2: got || p.day - 1 <= t ? '' : esc(monDay(p.day - 1)), i: got ? 'check' : 'gift', h: 'Get a gift', p: got ? 'Got it.' : 'It’s on the packing list.', r: tick(got, 'invgift', { p: p.id }, 'Got the gift'), c: got ? 'past' : '' });
  if (lv != null) put(lv, { t: offOk(p) ? '<u class="lvu">' + hm0(lv) + '</u>' : hm0(lv), ...(offOk(p) ? { open: ['oleave', { p: p.id }], label: 'Leave at ' + D.hm(lv) + '. Change it' } : {}), t2: p.day === t ? '' : esc(dayTag(p.day)), i: 'car', h: 'Leave home', p: p.place ? esc(cap(driveOf(p) + ' minutes’ drive, about.')) : U.a('Add where it is', 'invedit', { p: p.id }) + ' for directions.' });
  put(p.start < 0 ? 600 : p.start, { t: p.start < 0 ? 'Any' : hm0(p.start), t2: p.start < 0 ? 'time' : 'to ' + hmB(endOf(p)), i: ownPl(p) ? icOfPlan(p) : 'smile', big: esc(p.title), p: p.home ? 'At home.' : p.place ? esc(dotted(p.place)) : 'You added this one.', c: 'on' });
  if (hm != null && !p.home) put(hm, { t: hm0(hm), i: 'home', h: 'Home', p: hm < n0 && little() ? 'Before the nap.' : hm > 960 && hm <= 1080 ? 'In time for dinner.' : '' });
  L.sort((a, b) => a.at - b.at); endLast(L);
  const H = sideH(232, 228), [top, two] = inCut(ground({ H, sag: 28, hold: p.day, inner: sceneOf(artOfPlan(p), H), S: due ? g.S.map(x => x[2] === 'ink' && x[0] === lv ? [x[0], x[1], 'gh'] : x) : g.S, marks: g.marks, at: g.at, dark: g.dark, veil: 'ev', head: U.top([U.help()], { l: 'left' }) }) +
    '<div class="in"><div class="k">' + ic(ownPl(p) ? icOfPlan(p) : 'mail') + '<span>' + (p.me ? 'Your own plan, ' : 'Invitation, ') + esc(D.sayDay(p.day, { month: 'long', day: 'numeric' })) + '</span></div><h1 style="margin-top:5px">' + esc(p.title) + '</h1><p class="say" style="margin-top:11px">' + '<b class="wrap">' + (w0 => (o || p.gone || p.day < t ? esc(w0) : U.a(esc(w0), 'retime', { p: p.id }, '', w0 + '. Change it')) + '.')((p.day - t > 6 ? wdLong(p.day) : dayAtSay(p.day)) + (p.start >= 0 ? ' from ' + hmN(p.start) + ' to ' + hmN(endOf(p)) : ', any time')) + '</b> ' + (o ? U.B('Not going.') : p.home ? 'It’s at home.' : p.start < 0 ? '' : answerHtml(q)) + '</p>', p.place && lv != null ?'<div class="two" style="margin-top:20px">' + (due ? '<span></span>' : '') + U.btn('Directions', 'odir', { p: p.id }, { i: 'go' }) + '</div>' : '');
  return U.page([top, two + U.line(L, 'margin-top:36px') +
    (o || p.home ? '' : '<div class="in" style="margin-top:36px">' + U.rows([U.row('Change it', 'The day, the time, the place or the name', { act: 'invedit', d: { p: p.id }, r: 'clock' })]) + '</div>')], { art: artOfPlan(p), cls: 'barred', bar: U.bar(o ? U.gold('Going after all', 'rsvp', { p: p.id, v: 'yes' }, { i: 'check' }) : st !== 'yes' ? U.gold('Going', 'rsvp', { p: p.id, v: 'yes' }, { i: 'check' }) : p.home ? U.gold('Change it', 'invedit', { p: p.id }, { i: 'clock' }) : U.gold('Get ready', 'outing', { p: p.id }, { i: 'bag' })) });   // 3.7: Can't go and Say yes are its three words now, on the line
};

// NUDGES (his phone), worked out here and set by Android (Nudge.java). 3.1: each kind has a switch (Settings, Notifications), with a pause and
// quiet hours; whatever is on, it's two a day at most. 2.2: rule 5, quiet by default. One morning brief a day at 8 AM
// (the day's plan, the weather, and what needs him: Plan the week on Sunday, an open weekend on Thursday, a sign-up that's going fast,
// an answer that's due, her asks), and only leaving interrupts: "Leave in 15 minutes". The 1.x nudges fold into the brief
const BRIEF = 480;
const briefOf = d => {
  const t = today(), quiet = quietDay(d), wd = D.partsOf(d).weekday, pl = plansOn(d).filter(p => !p.st?.done && !p.maybe), need = [];
  if (!quiet && wd === 0 && nOn('plan7') && S.checkin.last !== wkKey(d + 1)) need.push(['Plan the week tonight', 'Five minutes, one step at a time.']);
  const rest = !quiet && wd === 4 && nOn('open6') && weekendOf(d + 2).s === 'open' ? d + 2 : null;
  if (rest) need.push(['This weekend is open', 'Plan something, or keep it empty on purpose.']);
  if (!quiet && d <= t + 1) { const bk = bookList().find(o => o.b.state !== 'full' && o.b.state !== 'closed' && o.b.risk >= 3 && o.b.by <= d); if (bk) need.push(['Book soon: ' + bk.r.title, bk.b.why + '.']); }
  for (const p of Object.values(S.plans)) if (p.src === 'invite' && p.rsvp != null && (p.rsvp === d || (!quiet && p.rsvp - 1 === d))) need.push(['Answer ' + p.title + ' by ' + (p.rsvp === d ? 'tonight' : 'tomorrow'), D.sayDay(p.day, { weekday: 'long' }) + (p.start >= 0 ? ' at ' + hmS(p.start) : '') + '.']);
  if (!quiet && d === t && P?.ready && P.paired()) { const n = asksAll().filter(a => a.by !== P.me().id && a.state === 'asked').length; if (n) need.push([(askName() || 'She') + ' asked about ' + (n === 1 ? 'an event' : nw(n) + ' events'), 'Yes, no, or a message.']); }
  if (!pl.length && !need.length) return null;   // nothing planned and nothing needs him: no brief
  const x = D.wxDay(S.wx, d), sk = x ? D.skyOf(x.code) : '', wetSky = ['rain', 'drizzle', 'storm', 'snow'].includes(sk), wxw = x ? D.SKYWORD[sk] + ', up to ' + deg(x.hi) + (x.p >= 30 ? ', ' + x.p + '% chance' + (wetSky ? '' : ' of ' + (x.hi <= 1 ? 'snow' : 'rain')) : '') + '.' : '';
  let title, text = [];
  if (pl.length) { const p = pl[0], lv = leaveAt(p), th = threatOf(p); title = p.title + ' today'; text.push(lv != null ? 'Leave at ' + hmS(lv) + '.' : p.start >= 0 ? 'At ' + hmS(p.start) + '.' : 'Any time.'); if (pl.length > 1) text.push('And ' + nw(pl.length - 1) + ' more.'); if (!p.home) text.push(th ? th.why + ', and plan B is ready.' : 'The packing list is ready.'); }
  else { const [h, x2] = need.shift(); title = h; text.push(x2); }
  for (const [h, x2] of need) text.push(h + '. ' + x2);
  if (wxw) text.push(wxw);
  return { pri: 2, k: 'b' + d, at: D.msOf(d, briefAt()), title, text: text.join(' '), page: pl.length ? 'outing' : rest ? 'weekend' : !quiet && wd === 0 && nOn('plan7') && S.checkin.last !== wkKey(d + 1) ? 'checkin' : 'today', ...(rest && !pl.length ? { rest } : {}) };
};
// with the brief off, Sunday's and Thursday's come by themselves, late in the afternoon
const soloOf = d => {
  const wd = D.partsOf(d).weekday, at = D.msOf(d, isQuiet(1020) ? quietOf()[1] : 1020);
  if (wd === 0 && nOn('plan7') && S.checkin.last !== wkKey(d + 1)) return { pri: 2, k: 's' + d, at, title: 'Plan the week tonight', text: 'Five minutes, one step at a time.', page: 'checkin' };
  if (wd === 4 && nOn('open6') && weekendOf(d + 2).s === 'open') return { pri: 2, k: 's' + d, at, title: 'This weekend is open', text: 'Plan something, or keep it empty on purpose.', page: 'weekend', rest: d + 2 };
  return null;
};
const nudgesOf = () => {
  const t = today(), n = now(), out = [], pz = pauseEnd(), lead = leadMin(); if (pz === Infinity) return [];
  for (let d = t; d < t + 8; d++) {
    const b = nOn('brief') ? briefOf(d) : quietDay(d) ? null : soloOf(d); if (b) out.push(b);   // 3.13: a low day or an empty one is quiet: only leaving, and an answer that's due that day (briefOf)
    if (nOn('leave')) for (const p of plansOn(d)) {   // leaving is the one thing that interrupts
      if (p.st?.done || p.maybe || p.gone) continue;
      const lv = leaveAt(p); if (lv != null) out.push({ pri: 1, k: 'ol' + p.id + ':' + lv, at: D.msOf(d, lv - lead), title: 'Leave in ' + lead + ' minutes', text: p.title + (p.start >= 0 ? ', at ' + hmB(p.start) : '') + (lead > 10 ? '. Coats at ' + hmB(lv - 10) + '.' : '. Coats on.'), page: 'outing' });
    }
  }
  const per = {};
  return out.filter(x => x.at > Math.max(n + 60000, pz) && !isQuiet(D.clockOf(x.at))).sort((a, b) => a.pri - b.pri || a.at - b.at)
    .filter(x => { const d = D.dayOf(x.at); per[d] = (per[d] ?? 0) + 1; return per[d] <= 2; }).sort((a, b) => a.at - b.at).slice(0, 8).map(({ pri, ...x }) => x);
};
let nudged = '', quieted = '';
const toNudges = () => { if (!A?.nudges) return; const q = quietOf().join(','); if (q !== quieted) { quieted = q; try { A.quiet?.(...quietOf()); } catch { } } try { const j = JSON.stringify(nudgesOf()); if (j !== nudged) { nudged = j; A.nudges(j); } } catch (e) { console.log('nudges: ' + e.message); } };
// a "Keep it empty" tapped on a notification, with the app closed
const takeRest = () => { try { const q = JSON.parse(A?.takeRest?.() ?? 'null'); if (!Array.isArray(q) || !q.length) return; for (const sat of q) if (Number.isInteger(sat) && !plansOn(sat).length && !plansOn(sat + 1).length) S.rest[sat] = { at: now() }; savePlans(); } catch (e) { console.log('rest: ' + e.message); } };

// ---------- PLANS (its tab): the next one owns the picture and the line; the rest wait in order of date. A tap opens a plan's page, where it
// moves, changes hands or comes off; Change puts those buttons on the list itself, for going through them in one sitting ----------
const upPlans = () => Object.values(S.plans).filter(p => p.day >= today()).sort((a, b) => a.day - b.day || a.start - b.start);
const planOpen = p => { const s = srcOf(p); return s.r ? ['open', { id: s.r.id }] : s.p ? ['pidea', { id: s.p.id, d: p.day }] : p.src === 'invite' ? ['invite', { p: p.id }] : null; };
// a plan in a few words: when to leave, and the one thing it still needs
const planSay = p => {
  const lv = p.start >= 0 ? leaveAt(p) : null, L = [], n = TIXON ? tixOf(p.id).length : 0, gone = !planOpen(p);
  if (gone || planOffWord(p)) L.push(U.N(planOffWord(p) || 'It isn’t in the listings any more.')); else if (p.maybe) L.push(esc('A maybe' + (p.start >= 0 ? ', at ' + hmN(p.start) : '') + '.')); else if (p.src === 'invite') L.push(esc(p.start >= 0 ? cap(hmS(p.start).replace(/^noon$/, 'Noon')) + '.' : 'Any time.')); else L.push(esc(lv != null ? 'Leave at ' + hmN(lv) + '.' : p.start >= 0 ? cap(hmS(p.start)) + '.' : 'Any time.'));
  if (p.src === 'invite' && p.rsvp != null && p.rsvp >= today()) L.push(U.N('Answer by ' + (p.rsvp < today() + 7 ? wdLong(p.rsvp) : monDay(p.rsvp)) + '.'));
  else if (!p.maybe && n) L.push(U.a(cap(plur(n, 'ticket')) + ' saved', 'tixin', { p: p.id }) + '.'); else if (!p.maybe && !gone && needsBook(p) && !bookedOf(p)) { const r = srcOf(p).r, b = r && D.bookOf(r, aboutOf(r), r.src === 'L' ? S.reg[r.lid] : null, today(), now()); L.push(b?.state === 'full' ? U.N('It’s full.') : b?.state === 'soon' ? 'Sign-up opens ' + esc(monDay(D.dayOf(b.opens))) + '.' : U.N(b?.by <= today() ? (b.how === 'Tickets' ? 'Book today.' : 'Sign up today.') : 'Not booked yet.')); } else if (!p.maybe && TIXON && bookedOf(p) && tixNeed(p)) L.push(U.a('Add the tickets', 'tix', { p: p.id }) + '.');
  if (isWork(p.day)) L.push(esc(theirNm() + ' works.')); if (p.own) L.push(esc(mine(p) ? 'You’ve got this one.' : (p.own.name || askName() || 'She') + '’s got this one.'));
  return L.join(' ');
};
const planStop = p => {
  const x = D.wxDay(S.wx, p.day), t = today(), op = planOpen(p), o = offOf(p.id), seg = o || offOk(p) ? rsvpSeg(p) : '', A1 = S.pedit && !o ? [...(p.day - t <= 7 && op ? [['Get ready', 'outing', { p: p.id }]] : []), ...(offOk(p) ? [['Change the time', 'retime', { p: p.id }]] : []), ...(moveDays(p).length ? [['Move it', 'planmove', { p: p.id }]] : [])] : [];   // 3.7: each one with its three words; Change adds Get ready and Move it
  return { t: esc(p.day === t ? 'Today' : p.day - t < 14 ? wdShort(p.day) + ' ' + D.partsOf(p.day).n : monDay(p.day)), t2: x ? esc(deg(x.hi)) : p.day === t && p.start >= 0 ? esc(D.hm(p.start)) : '', i: o ? 'calx' : x ? wxGlyph(p.day) : 'ring', h: esc(p.title), p: o ? offLine(o) : planSay(p), r: U.tn(artOfPlan(p), '', p.id), c: 'dy' + (seg || A1.length ? ' act' : '') + (o ? ' off' : ''), open: op, label: longDay(p.day) + ', ' + p.title + (o ? ', not going' : p.maybe ? ', a maybe' : '') + '. Opens its page', x: seg + (A1.length ? '<div class="acts">' + A1.map(([w, a, d]) => U.sm(w, a, d, { label: w + ': ' + p.title })).join('') + '</div>' : '') };
};
// the next one: its day on the ground, and what it needs first
const nextPart = p => {
  const t = today(), lv = p.start >= 0 ? leaveAt(p) : null, n = p.day - t <= 1 ? packLeft(p) : 0, isT = p.day === t, tk = TIXON ? tixOf(p.id).length : 0, live = isT && lv != null && !p.gone && clock() < lv + 1, s = srcOf(p), dr = driveOf(p), where = planWhere(p);
  const h = live ? leaveHead(D.msOf(t, lv)) : isT && lv != null && !p.gone && clock() < p.start ? 'Time to leave' : isT && p.gone && clock() < p.start ? 'You’re on your way' : isT && lv != null ? 'On now, until ' + hmS(endOf(p)) : isT ? 'Any time today' : cap(dayAtSay(p.day)) + (p.start >= 0 ? ' at ' + hmS(p.start) : '');
  const say = [planOffWord(p) ? U.N(planOffWord(p)) : '', p.maybe ? 'A maybe, until you say Going.' :!isT && lv != null ? U.B('Leave at ' + hmS(lv) + '.') : '', n && !p.gone ? U.N(cap(plur(n, 'thing'))) + ' still to pack.' : p.day - t <= 1 && !p.gone && !p.maybe ? U.Y('Everything’s packed.') : '', tk ? cap(plur(tk, 'ticket')) + (tk === 1 ? ' is' : ' are') + ' saved here.' : !p.maybe && needsBook(p) && !bookedOf(p) ? U.N('It isn’t booked yet.') : ''].filter(Boolean).slice(0, 2).join(' ') + (offOk(p) ? ' ' + U.a('Change the time', 'retime', { p: p.id }) : '');
  const g = groundOf(p.day, { own: p.id }), art = artOfPlan(p);   // its day's line as it is, with the other plans on it; its own words first
  return { art, ground: H => ({ inner: sceneOf(art, H), S: g.S, marks: g.marks, at: g.at, dark: g.dark }), body: '<div class="in" style="margin-top:10px"><button class="nxh"' + (planOpen(p) ? U.act(...planOpen(p)) : ' disabled') + ' aria-label="' + esc(p.title + ', opens its page') + '"><span class="k">Next, ' + esc(nameShort(p.title) + (where ? ' at ' + where : '')) + '</span><span class="big" style="display:block;margin-top:4px"' + (live ? ' data-leave="' + D.msOf(t, lv) + '"' : '') + '>' + esc(h) + '</span></button>' + (say ? '<p class="say" style="margin-top:7px">' + say + '</p>' : '') + '<div class="two" style="margin-top:18px">' + (goesTo(p) ? U.btn('Directions', 'odir', { p: p.id }, { i: 'go', em: minsShort(dr) }) : '') + U.gold(p.gone ? 'The outing' : 'Get ready', 'outing', { p: p.id }, { i: 'bag' }) + '</div>' + (offOk(p) ? rsvpSeg(p) : '') + '</div>' };   // 3.7: a maybe's Take it off and Say yes are its three words
};
const plansPage = () => {
  textZoom(); const t = today(), L = upPlans(), H = sideH(250, L.length ? 212 : 120), btns = U.top([U.help(), U.rb('add', 'planadd', null, 'Add a plan')]), head = say => btns + '<div class="hh"><h1>Plans</h1><p class="isay">' + say + '</p></div>', yr = 'Our year', wl = winsSay();
  const foot = '<div class="in sec">' + U.rows([U.row('Find something new', esc(cap(plur(thingsIn(t, t + 6), 'thing')) + ' this week'), { act: 'pfind' }), tixAllRow(), U.row(yr, esc(wl || 'Outings, scores and photos'), { act: 'year' })]) + '</div>';
  const offs = offList(), offH = !offs.length ? '' : '<div class="in sec">' + U.rows([U.row('Not going', esc(cap(plur(offs.length, 'plan')) + ', kept until ' + (offs.length === 1 ? 'its day' : 'their days')), { act: 'offopen', r: S.offOpen ? 'up' : 'down' })]) + '</div>' + (S.offOpen ? U.line(endLast(offs.map(planStop))) : '');   // 3.7: called off, kept at the end with the way back. 3.16: closed, so a cancelled plan leaves the page at once (31 Dec: "cancelled events don't go away immediately")
  if (!L.length) {
    const w = skyNow(t), g = groundOf(t), seenA = new Set(), pk0 = weekBest(t, 7).filter(o => o.o), pk = [...pk0.filter(o => { const k = pickArt(o.o)[0]; return !seenA.has(k) && seenA.add(k); }), ...pk0].filter((o, i, A0) => A0.indexOf(o) === i).slice(0, 3).sort((x, y) => x.d - y.d);
    return U.page([ground({ H, inner: paintedSky({ phase: w.phase, kind: w.kind, day: t, H }), S: g.S, marks: g.marks, at: g.at, dark: g.dark, veil: 'pt', head: head('Nothing yet, and that’s fine.') }) + (pk.length ? '<div class="in" style="margin-top:14px"><div class="big">Pick one to start with</div><p class="say" style="margin-top:7px">Each of these fits the way it is.</p></div>' : ''), (pk.length ? U.line(endLast(pk.map((o, i) => weekStop(o, i, pk))), 'margin-top:28px') : '') + offH + '<div class="in" style="margin-top:28px"><div class="chs">' + U.ch('Find something', 'pfind', null, { i: 'search' }) + U.ch('Plan the week', 'checkin', null, { i: 'sparkle' }) + (TIXON ? U.ch('Tickets', 'tixs', null, { i: 'ticket' }) : '') + '</div></div><div style="height:20px"></div>' + (yearList().length ? foot : '')], { art: skyArt(w.phase, w.kind) });
  }
  const nx = nextPart(L[0]), rest = L.slice(1), m = L.filter(p => p.maybe).length, p0 = L[0], whn = p0.day === t ? (p0.start < 0 ? 'today' : p0.start < 720 ? 'this morning' : p0.start < 1020 ? 'this afternoon' : 'tonight') : p0.day === t + 1 ? 'tomorrow' : p0.day < t + 7 ? wdLong(p0.day) : monDay(p0.day), say = L.length === 1 ? (m ? 'One maybe, ' : 'One, ') + whn + '.' : cap(nw(L.length)) + ', and the first is ' + whn + '.';
  const top = ground({ H, ...nx.ground(H), veil: 'pt', head: head(esc(say)) }) + nx.body; let h = '';   // 3.4: on its side the plans after it are beside it
  if (rest.length) {
    const edit = '<button' + U.act('pedit') + '>' + (S.pedit ? 'Done' : 'Change') + '</button>', near = rest.filter(p => p.day <= t + 13 || rest.length <= 6), far = rest.filter(p => !near.includes(p)), by = new Map(); for (const p of far) { const k = D.sayDay(p.day, { month: 'long' }); if (!by.has(k)) by.set(k, []); by.get(k).push(p); }
    if (near.length) h += U.head('After that', edit) + U.line(endLast(near.map(planStop))); let first = !near.length; for (const [k, G] of by) { h += U.head(esc(k), first ? edit : '') + U.line(endLast(G.map(planStop))); first = false; }
  }
  return U.page([top, h + offH + foot], { art: nx.art });
};
// what this month holds, in a sentence
const winsSay = () => { const n = outingsThisMonth(), r = restThisMonth(), k = weeksPlanned(), L = []; if (n) L.push(plur(n, 'outing') + ' this month'); if (r) L.push(plur(r, 'rest day')); if (k > 1) L.push(nw(k) + ' weeks planned'); return cap(andList(L)); };
PANELS.planmove = ({ p }) => { const pl = S.plans[p]; if (!pl) return ''; return U.hd('Move it to') + '<p class="s" style="margin-top:-10px">' + esc(pl.title) + '. Its calendar entry and tickets go with it.</p><div class="dts">' + moveDays(pl).map(o => { const x = D.wxDay(S.wx, o.day); return '<button class="dt"' + U.act('move', { p, id: o.id }) + '>' + esc(shortDay(o.day)) + '<small>' + esc((o.start >= 0 ? D.hm(o.start) : 'any time') + (x ? ', ' + deg(x.hi) : '')) + '</small></button>'; }).join('') + '</div><div class="foot">' + U.btn('Keep it where it is', 'pnlx', null, { c: 'full' }) + '</div>'; };
const PLAN_ACTS = {
  ciinv: () => ACTS.planown({ dataset: { inv: '1' } }), cihernext: () => { const s = forHer(); if (!s) return; S.ci.herSkip = [...(S.ci.herSkip ?? []), s.r ? s.r.id : s.p.id]; paintSheet(); }, ciweek: () => { closeSheet(); go('plan'); scrollTo(0, 0); },
  planadd: () => ACTS.planown({ dataset: {} }), planmove: b => openPnl('planmove', { p: b.dataset.p }), pedit: () => { S.pedit = !S.pedit; paint(); },
  // 3.7: Going, Maybe, Not going; and after Not going, the one next step and her note
  rsvp: b => rsvpSet(b.dataset.p, b.dataset.v),
  offopen: () => { S.offOpen = !S.offOpen; paint(); },
  offtix: b => { if (offOf(b.dataset.p)) openTixPage(b.dataset.p); },
  offday: b => { if (offOf(b.dataset.p)) openPnl('offday', { p: b.dataset.p }); },
  offmove: b => { const o = offOf(b.dataset.p), x = o && ideaById(o.ref), d = +b.dataset.d; if (!x) return; const np = planOfPlace(x, d, +b.dataset.a, +b.dataset.e); delete S.plansOff[o.id]; addPlan({ ...np, own: o.own, pack: o.pack, packX: o.packX }); tixMove(o.id, np.id); closePnl(); if (S.idea === x.id) S.iday = d; toast('You’re going ' + inDay(d) + ' instead'); paint(); },   // the plan moves, as a place's can
  offin: b => { const o = offOf(b.dataset.p); if (!o) return; resetFind(); S.flags.add('inside'); S.when = S.whenQ = 'day'; S.wday = o.day; go2('explore'); },
  offnote: b => { if (offOf(b.dataset.p)) openPnl('offnote', { p: b.dataset.p }); },
  offnotesave: b => { const o = offOf(b.dataset.p); if (!o) return; const v = ($('#offnote')?.value ?? '').trim().slice(0, 200); if (v) o.note = v; else delete o.note; savePlans(); if (o.askNo && P?.ready && P.paired()) P.answer(o.ref, 'no', v).catch(() => { }); closePnl(); toast(v ? 'Sent to ' + (askName() || herName() || 'her') : 'Note taken off'); paint(); },
  invite: b => { S.inv = b.dataset.p; openPage('invite'); }, invedit: b => ACTS.retime(b),
  invgift: b => { const p = S.plans[b.dataset.p]; if (!p) return; const g = p.pack ?? []; p.pack = g.includes('gift') ? g.filter(x => x !== 'gift') : [...g, 'gift']; savePlans(); paintSheet(); },
  invyes: b => rsvpSet(b.dataset.p, 'yes'),   // 3.7: an invitation's Say yes is Going now (the name kept for older taps)
};
// 3.7: after Not going, a place can go another day: the days it's open and fits, with nothing else planned
PANELS.offday = ({ p }) => {
  const o = offOf(p), x = o && ideaById(o.ref); if (!x) return ''; const t = today(), L = [];
  for (let d = t; d <= t + 13 && L.length < 6; d++) { if (d === o.day || ['shut', 'unk'].includes(statusWords(x, d).k) || plansOn(d).length) continue; const sl = slotFor(x, d, d === t ? clock() + 30 : -1); if (sl) L.push([d, sl]); }
  return U.hd('Another day') + '<p class="s" style="margin-top:-10px">' + esc(x.n) + '. It goes back in your plans, and your calendar.</p>' + (L.length ? '<div class="dts">' + L.map(([d, sl]) => { const w = D.wxDay(S.wx, d); return '<button class="dt"' + U.act('offmove', { p, d, a: sl[0], e: sl[1] }) + '>' + esc(shortDay(d)) + '<small>' + esc(D.hm(sl[0]) + (w ? ', ' + deg(w.hi) : '')) + '</small></button>'; }).join('') + '</div>' : '<p class="para" style="margin-top:18px">No other day fits in the next two weeks.</p>') + '<div class="foot">' + U.btn('Not now', 'pnlx', null, { c: 'full' }) + '</div>';
};
// paired: a few words for her, beside Not going on her phone
PANELS.offnote = ({ p }) => { const o = offOf(p); if (!o) return ''; const nm = askName() || herName(); return U.hd(esc('A note for ' + (nm || 'her'))) + '<p class="s" style="margin-top:-8px">' + esc(o.title + ', ' + shortDay(o.day) + '. It shows beside Not going on ' + (nm ? nm + '’s' : 'her') + ' phone.') + '</p><label class="fld" style="margin-top:16px">' + ic('chat') + '<input id="offnote" data-p="' + esc(p) + '" type="text" maxlength="200" placeholder="Say why, if you like" enterkeyhint="send" autocomplete="off" value="' + esc(o.note ?? '') + '"></label><div class="foot">' + U.btn('Not now', 'pnlx') + U.gold('Send', 'offnotesave', { p }, { i: 'send' }) + '</div>'; };
