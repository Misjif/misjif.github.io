'use strict';
// Lexington Family Events 3.0: Plans, Plan my day, Plan the week (the check-in), nudges.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (core.js first, shell.js last).
// PLANS AND THE WEEKLY CHECK-IN (checkpoint 12). A plan is what the family is actually going to (Saved is just interested): an event
// or a place on a day and time, or an invitation. This weekend is planned, resting on purpose, or open. Once a week the check-in
// walks through the week one step at a time, so the noticing happens here instead of in someone's head.
const satOf = d => { const w = D.partsOf(d).weekday; return w === 6 ? d : d + 6 - w; };   // the coming weekend's Saturday (on a Sunday, next week's)
const wkKey = d => d - ((D.partsOf(d).weekday + 6) % 7);   // the Monday that starts the week of day d
const ciWeek = () => wkKey(today() + 1);   // the week the check-in plans: this one, or from Sunday the next
const plansOn = d => Object.values(S.plans).filter(p => p.day === d).sort((a, b) => a.start - b.start);
const planIdOf = (src, ref, day) => src + '|' + ref + '|' + day;
const weekendOf = sat => { const pl = [...plansOn(sat), ...plansOn(sat + 1)]; return pl.length ? { s: 'planned', pl } : S.rest[sat] || (S.off[sat] && S.off[sat + 1]) ? { s: 'rest' } : { s: 'open' }; };
const savePlans = () => { store.set('plans', S.plans); store.set('rest', S.rest); share(); };
const addPlan = p => { S.plans[p.id] = { at: now(), st: { booked: false, packed: false, done: false }, ...S.plans[p.id], ...p }; const wd = D.partsOf(p.day).weekday; if (wd === 6) delete S.rest[p.day]; if (wd === 0) delete S.rest[p.day - 1]; delete S.off[p.day]; savePlans(); toCal(S.plans[p.id]); };
// 3.0: one that's open for hours is planned for the part you'd go (lights open 5:30 to 10 said "home by 10:20")
const planOfEvent = r => { const v = r.start >= 0 && !r.deal && r.end - r.start >= LONGDAY ? visitOf({ r }) : null, f = v?.flex && !v.over; return { ...planOfEvent0(r), ...(f ? { start: v.s, end: v.e } : {}) }; };
const planOfEvent0 = r => ({ id: planIdOf('ev', r.id, r.day), src: 'ev', ref: r.id, day: r.day, start: r.start, end: r.end > r.start ? r.end : r.start < 0 ? -1 : r.start + 60, title: r.title, place: placeLine(r), kind: r.kind });
const planOfPlace = (p, day, start, end) => ({ id: planIdOf('idea', p.id, day), src: 'idea', ref: p.id, day, start, end, title: p.n, place: p.area || '', cat: p.c });
const tidyPlans = () => { const t = today(); let n = 0; for (const [id, p] of Object.entries(S.plans)) if (p.day < t - 60) { delete S.plans[id]; n++; } for (const k of Object.keys(S.rest)) if (+k < t - 1) { delete S.rest[k]; n++; } if (n) { store.set('plans', S.plans); store.set('rest', S.rest); } };

// a little one's nap (12:30 to 2:30 unless set), and the slots around it: the morning, and after the nap
const NAP = d => (d != null && S.napon[d]) || S.prefs.nap || [750, 870];   // 3.1: d, a day: that day's own nap when it has one (napon, options.js); without it, every day's
const napClash = (a, e, d) => { const [n0, n1] = NAP(d); return a < n1 && e > n0; };
const SLOTS = d => { const [n0, n1] = NAP(d); return [[570, Math.max(630, n0 - 30)], [n1 + 30, n1 + 150]]; };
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
const HWORD = ['', 'Easy', 'Some hassle', 'Big outing'];
const hassleOf = o => {
  let h = 0; const why = [];
  if (o.r) {
    const r = o.r, a = aboutOf(r);
    if (D.bookOf(r, a, r.src === 'L' ? S.reg[r.lid] : null, today(), now())) { h++; why.push('needs booking'); }
    if (r.town) { h++; why.push('a drive'); }
    if (crowd(r).level >= 2) { h++; why.push('busy'); }
    if (!r.free) { h += .5; why.push('costs'); }
    if (r.start >= 0 && napClash(r.start, r.end > r.start ? r.end : r.start + 60, r.day)) { h++; why.push('nap time'); }
  } else if (o.p?.c === 'trip') { h += 2; why.push('a long drive'); }
  return { n: h < 1 ? 1 : h < 2 ? 2 : 3, why };
};
// PLAN MY DAY: the best event or place for the day that fits the family, leaves the nap free, suits the energy, with the least hassle;
// with a rain backup (indoors, near the same time) when it's outdoors and rain is likely
const planMyDay = (day, energy = 'ok', skip = []) => {
  const two = modeOf(day) === 'kid', limit = energy === 'low' ? 1 : energy === 'ok' ? 2 : 3, t = today(), w = IDS.dayWeather(S.wx, day, t, clock()), wet = !!w && (w.wet || (w.x?.p ?? 0) >= 40), out = [];
  for (const r of S.events) {
    if (r.day !== day || r.deal || skip.includes(r.id) || hidEv(r) || hardFor(r) || farEv(r)) continue;
    const f = D.fitOf(r, S.cal); if (two ? kidFit(r)?.s !== 'ok' : f.s === 'out' || f.s === 'clash') continue;   // 3.0: on her work day, what's good for the two of you
    if (day === t && r.start >= 0 && r.start < clock() + 60) continue; if (little() && !r.deal && answerOf(visitOf({ r })).k === 'n') continue;   // 3.0: one that cuts into the nap or runs past bedtime isn't a best pick
    if (taste(D.seriesOf(r)) <= -100) continue; const hz = hassleOf({ r }); if (hz.n > limit) continue;
    const outd = D.isOutdoor(r, aboutOf(r)), a = r.start < 0 ? SLOTS(day)[0][0] : r.start, e = r.start < 0 ? SLOTS(day)[0][1] : r.end > r.start ? r.end : r.start + 60;
    out.push({ key: r.id, r, hz, outd, day, start: a, end: e, s: 50 - hz.n * 10 + (S.saved[r.id] ? 15 : 0) + (r.tots ? 8 : 0) - (f.s === 'iffy' ? 10 : 0) - crowd(r).level * 3 - (wet && outd ? 25 : 0) + taste(D.seriesOf(r)) });
  }
  for (const p of placesOn()) {
    if (skip.includes(p.id) || hardP(p) || farP(p) || taste('i|' + p.id) <= -100) continue;
    const hz = hassleOf({ p }); if (hz.n > limit) continue;
    const sl = slotFor(p, day, day === t ? Math.ceil((clock() + 30) / 15) * 15 : -1);
    if (sl) {
      const [a, e] = sl, sc = IDS.scoreOf(p, day, a, S.wx, w, null, true); if (!sc) continue;
      const outd = ['park', 'nature', 'horse'].includes(p.c);
      out.push({ key: p.id, p, hz, outd, day, start: a, end: e, s: sc.s - hz.n * 10 - (wet && outd ? 25 : 0) + taste('i|' + p.id) });
    }
  }
  out.sort((x, y) => y.s - x.s);
  const best = out[0]; if (!best) return null;
  const backup = best.outd && (wet || (w?.x?.p ?? 0) >= 30) ? out.find(o => !o.outd && o.key !== best.key) ?? null : null;
  return { ...best, backup };
};
// the weekend's proposal: Saturday if it's still open (and has time left), else Sunday
const planWeekend = () => {
  const t = today(), sat = satOf(t), skip = S.wkplan?.sat === sat ? S.wkplan.skip ?? [] : [], energy = S.ci?.energy ?? 'ok';
  let pick = null;
  for (const d of [sat, sat + 1]) { if (d < t || plansOn(d).length || S.off[d]) continue; pick = planMyDay(d, energy, skip); if (pick) break; }
  S.wkplan = pick ? { ...pick, sat, skip } : { none: true, sat, skip };
};
// 2.3: NAP-SMART DAY TRIPS (idea 5). A drive of 40 minutes or more, with a little one: time it so the nap happens in the car. Morning there and
// the nap on the way home, or the nap on the way there. Each is a choice on the place's page, with when to leave
const tripSlots = (p, d) => {
  const dr = minsOf(p.drive) ?? 0; if (!little() || !carNap() || dr < 40) return null;
  const [n0] = NAP(d), t = today(), c = d === t ? clock() : 0, L = [];
  const homeA = Math.max(540, Math.ceil((c + 30) / 15) * 15) + dr; if (n0 - 10 - homeA >= 75) L.push({ k: 'home', a: homeA, e: n0 - 10, w: 'The nap on the way home', x: 'Leave ' + D.hm(homeA - dr) + ', head home at ' + D.hm(n0 - 10) + ': about ' + dr + ' min asleep in the car' });
  const thereA = n0 + dr; if (thereA > c + 30) L.push({ k: 'there', a: thereA, e: Math.min(thereA + 150, 1110), w: 'The nap on the way there', x: 'Leave at ' + D.hm(n0) + ', there at ' + D.hm(thereA) + ': about ' + dr + ' min asleep in the car' });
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
    const m = o.main, s = m ? srcOf(m) : {}, brk = breakSay(o.d, t), nm = brk && brk !== had ? ' ' + esc(brk) : ''; if (brk) had = brk; const P2 = m && !m.maybe && m.start >= 0 ? esc((m.start === 720 ? 'Noon' : D.hm(m.start)) + '. ' + (leaveAt(m) != null ? 'Leave at ' + hmN(leaveAt(m)) + '.' : '')) : o.p;
    return { t: o.d === t ? 'Today' : esc(wdShort(o.d)), t2: esc(monDay(o.d)), i: m ? (s.r ? icOf(s.r) : s.p ? s.p.cat.icon : 'gift') : o.work ? 'brief' : 'ring', h: o.work && !m ? '<span class="s">' + esc(theirNm() + ' works') + '</span>' : o.h, p: (o.work && !m ? esc(cap(span0(S.cal?.work?.[o.d]?.s ?? 420, winOf(o.d)[0])) + '.') : P2) + nm, c: m && !m.maybe ? 'on' : '', open: o.open, label: longDay(o.d) };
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
  const o = s.r ? { r: s.r, day: s.r.day, start: s.r.start, end: s.r.end } : { p: s.p, day: s.d, start: SLOTS(s.d)[0][0], end: SLOTS(s.d)[0][1] }, art = pickArt(o)[0], off = !isWork(o.day), price = s.r ? priceOf(s.r) : s.p.cost === 0 ? 'Free' : '', kid = s.r && s.r.start >= BED() && little() && kidName();
  return { h, say: 'From her own list, so she gets something, too.', art, body: '<div class="in" style="margin-top:28px"><button class="hero" style="height:190px;width:100%;display:block"' + openOfPick(o) + ' aria-label="' + esc(titleOf(o) + ', opens its page') + '">' + U.pic(art) + '</button><div class="k" style="margin-top:20px">' + esc(longDay(o.day) + (s.r && s.r.start >= 0 ? ' at ' + hmS(s.r.start) : '')) + '</div><div class="big" style="margin-top:4px">' + esc(titleOf(o)) + '</div><p class="say" style="margin-top:9px">' + (off ? U.Y('She’s off that day' + (kid ? ',' : '.')) + (kid ? ' and ' + esc(kidName()) + '’s asleep by then.' : '') : U.W('She works that day.')) + (price ? ' ' + esc(price) + '.' : '') + '</p><div class="hrow" style="margin-top:20px">' + U.btn('Another', 'cihernext', null, { i: 'shuffle' }) + U.btn('Plan it', 'ciherplan', null, { i: 'calplus', c: 'w1' }) + '</div><div style="margin-top:24px">' + U.row('Send it to ' + (herName() ? esc(herName()) : 'her') + ' first', 'So she can say what she thinks', { act: s.r ? 'share' : 'ishare', d: { id: s.r ? s.r.id : s.p.id }, r: 'send' }) + '</div></div>' + list };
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
  return U.page('<div class="pic" style="height:380px">' + sceneSky(380) + '<div class="fadeb"></div></div>' + U.top([], { l: 'x' }) + '<div class="in" style="padding-top:300px"><h1>That’s the week</h1><p class="say" style="margin-top:9px">' + esc(a.replace(/\.$/, '') + (free ? ', and ' + plur(free, 'day') + ' kept free on purpose' : '') + '.' + (n > 1 ? ' That’s ' + nw(n) + ' weeks planned so far.' : '')) + '</p></div>' + U.line(L, 'margin-top:36px') + U.bar(U.btn('Our week', 'ciweek', null, { i: 'calendar' }) + U.gold('Done', 'close', null, { i: 'check' })), { art: 'dusk', cls: 'barred' });
};
// 2.0, rule 7 (kind words, no guilt): weeks planned add up and never go back to zero (1.x kept a streak, which a missed week lost)
const weeksPlanned = () => S.checkin.total ?? S.checkin.streak ?? 0;
const finishCheckin = () => { const w = ciWeek(); if (S.checkin.last !== w) { S.checkin = { last: w, total: weeksPlanned() + 1 }; store.set('checkin', S.checkin); } S.ci = { ...S.ci, done: true }; nudged = ''; paint(); PANEL.scrollTop = 0; };
const dayOfInput = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAYMS) : null; };
// something you're invited to: a few short answers, new or changed
PANELS.invited = ({ p } = {}) => {
  const pl = p ? S.plans[p] : null, iso = d => (d != null ? isoDay(d) : '');
  return U.hd(pl ? 'Change it' : 'What are you invited to?') + '<div style="margin-top:-8px">' + U.inp('What', '<input id="invw" type="text" maxlength="60" class="opt" placeholder="A birthday party" autocomplete="off" enterkeyhint="next" value="' + esc(pl?.title ?? '') + '">') + U.inp('Day', '<input id="invd" type="date" value="' + iso(pl?.day) + '">') + U.inp('Time', '<span class="pair"><input id="invt" type="time" value="' + (pl ? hhmm(pl.start) : '14:00') + '" aria-label="Starts"><i>to</i><input id="invt2" type="time" value="' + (pl && pl.end > pl.start ? hhmm(pl.end) : pl ? '' : '16:00') + '" aria-label="Ends"></span>') + U.inp('Where', '<input id="invp" type="text" maxlength="120" class="opt" placeholder="If you know it" autocomplete="off" value="' + esc(pl?.place ?? '') + '">') + U.inp('Answer by', '<input id="invr" type="date" class="opt" value="' + iso(pl?.rsvp) + '">') + '</div><p class="s" style="margin-top:18px">' + (pl ? 'Its calendar entry changes, too.' : 'It goes in Plans, and the app reminds you to answer.') + '</p><div class="foot">' + U.btn('Not now', 'pnlx') + U.gold(pl ? 'Save' : 'Add it', pl ? 'invsave' : 'ciinvadd', pl ? { p } : null, { i: 'check' }) + '</div>';
};
const invRead = () => { const v = id => ($('#' + id)?.value ?? '').trim(), day = dayOfInput(v('invd')), s = mins(v('invt')), e = mins(v('invt2')), w = v('invw'); if (!w || day == null) { toast('Add what it is and the day'); return null; } const r = dayOfInput(v('invr')); return { id: planIdOf('invite', w.toLowerCase().replace(/\W+/g, '-').slice(0, 40), day), src: 'invite', ref: null, day, start: s, end: s < 0 ? -1 : e > s ? e : s + 120, title: w, place: v('invp'), rsvp: r }; };
const inviteView = () => {
  const p = S.plans[S.inv]; if (!p) return U.plain('An invitation', '', { say: 'It isn’t in your plans any more.' });
  const t = today(), v = visitOf({ pl: p }), q = answerOf(v), due = p.rsvp != null && p.rsvp >= t, lv = p.start >= 0 ? leaveAt(p) : null, hm = p.start >= 0 ? Math.ceil((endOf(p) + driveOf(p)) / 5) * 5 : null, g = groundOf(p.day), L = [], put = (at, s) => L.push({ at, ...s }), gift = packOf(p).some(i => i.k === 'gift'), got = (p.pack ?? []).includes('gift'), [n0] = NAP(p.day);
  if (due) put(-9, U.nowStop('Answer by ' + (p.rsvp === t ? 'tonight' : p.rsvp < t + 7 ? wdLong(p.rsvp) : monDay(p.rsvp)), p.rsvp === t ? '' : 'The morning brief reminds you the day before.', ''));
  if (gift) put(-5, { t: got ? 'Done' : p.day - 1 <= t ? (p.day === t ? 'Today' : 'Today') : esc(wdShort(p.day - 1)), t2: got || p.day - 1 <= t ? '' : esc(monDay(p.day - 1)), i: got ? 'check' : 'gift', h: 'Get a gift', p: got ? 'Got it.' : 'It’s on the packing list.', r: tick(got, 'invgift', { p: p.id }, 'Got the gift'), c: got ? 'past' : '' });
  if (lv != null) put(lv, { t: hm0(lv), t2: p.day === t ? '' : esc(dayTag(p.day)), i: 'car', h: 'Leave home', p: p.place ? esc(cap(driveOf(p) + ' minutes’ drive, about.')) : U.a('Add where it is', 'invedit', { p: p.id }) + ' for directions.' });
  put(p.start < 0 ? 600 : p.start, { t: p.start < 0 ? 'Any' : hm0(p.start), t2: p.start < 0 ? 'time' : 'to ' + hmB(endOf(p)), i: 'smile', big: esc(p.title), p: p.place ? esc(dotted(p.place)) : 'You added this one.', c: 'on' });
  if (hm != null) put(hm, { t: hm0(hm), i: 'home', h: 'Home', p: hm < n0 && little() ? 'Before the nap.' : hm > 960 && hm <= 1080 ? 'In time for dinner.' : '' });
  L.sort((a, b) => a.at - b.at); endLast(L);
  return U.page(ground({ H: 232, sag: 28, hold: p.day, inner: sceneOf('party', 232), S: [...g.S.filter(x => x[2] !== 'ink'), ...(lv != null ? [[lv, hm, due ? 'gh' : 'ink']] : [])], marks: [...(lv != null ? [[(lv + hm) / 2, 'Out ' + hmN(lv) + ' to ' + hmN(hm), 'c', '', 6]] : []), ...g.marks.filter(m => !/^Out/.test(m[1]))], at: g.at, dark: g.dark, veil: 'ev', head: U.top([U.help()], { l: 'left' }) }) +
    '<div class="in"><div class="k">' + ic('mail') + '<span>Invitation, ' + esc(D.sayDay(p.day, { month: 'long', day: 'numeric' })) + '</span></div><h1 style="margin-top:5px">' + esc(p.title) + '</h1><p class="say" style="margin-top:11px">' + U.B(esc((p.day - t > 6 ? wdLong(p.day) : dayAtSay(p.day)) + (p.start >= 0 ? ' from ' + hmN(p.start) + ' to ' + hmN(endOf(p)) : ', any time') + '.')) + ' ' + answerHtml(q) + '</p>' + (p.place && lv != null ? '<div class="two" style="margin-top:20px">' + (due ? '<span></span>' : '') + U.btn('Directions', 'odir', { p: p.id }, { i: 'go' }) + '</div>' : '') + '</div>' + U.line(L, 'margin-top:36px') +
    '<div class="in" style="margin-top:36px">' + U.rows([U.row('Change it', 'The day, the time, the place or the name', { act: 'invedit', d: { p: p.id } }), due ? '' : U.row('Take it off', 'Off your plans' + (p.cal ? ', and your calendar' : ''), { act: 'unplan', d: { p: p.id }, r: 'calx' })]) + '</div>' + U.bar(due ? U.btn('Can’t go', 'unplan', { p: p.id }) + U.gold('Say yes', 'invyes', { p: p.id }, { i: 'check' }) : U.gold('Get ready', 'outing', { p: p.id }, { i: 'bag' })), { art: 'party', cls: 'barred' });
};

// NUDGES (his phone), worked out here and set by Android (Nudge.java). 3.1: each kind has a switch (Settings, Notifications), with a pause and
// quiet hours; whatever is on, it's two a day at most. 2.2: rule 5, quiet by default. One morning brief a day at 8 AM
// (the day's plan, the weather, and what needs him: Plan the week on Sunday, an open weekend on Thursday, a sign-up that's going fast,
// an answer that's due, her asks), and only leaving interrupts: "Leave in 15 minutes". The 1.x nudges fold into the brief
const BRIEF = 480;
const briefOf = d => {
  const t = today(), wd = D.partsOf(d).weekday, pl = plansOn(d).filter(p => !p.st?.done && !p.maybe), need = [];
  if (wd === 0 && nOn('plan7') && S.checkin.last !== wkKey(d + 1)) need.push(['Plan the week tonight', 'Five minutes, one step at a time.']);
  const rest = wd === 4 && nOn('open6') && weekendOf(d + 2).s === 'open' ? d + 2 : null;
  if (rest) need.push(['This weekend is open', 'Plan something, or keep it empty on purpose.']);
  if (d <= t + 1) { const bk = bookList().find(o => o.b.state !== 'full' && o.b.state !== 'closed' && o.b.risk >= 3 && o.b.by <= d); if (bk) need.push(['Book soon: ' + bk.r.title, bk.b.why + '.']); }
  for (const p of Object.values(S.plans)) if (p.src === 'invite' && p.rsvp != null && (p.rsvp === d || p.rsvp - 1 === d)) need.push(['Answer ' + p.title + ' by ' + (p.rsvp === d ? 'tonight' : 'tomorrow'), D.sayDay(p.day, { weekday: 'long' }) + (p.start >= 0 ? ' at ' + hmS(p.start) : '') + '.']);
  if (d === t && P?.ready && P.paired()) { const n = asksAll().filter(a => a.by !== P.me().id && a.state === 'asked').length; if (n) need.push([(askName() || 'She') + ' asked about ' + (n === 1 ? 'an event' : nw(n) + ' events'), 'Yes, no, or a message.']); }
  if (!pl.length && !need.length) return null;   // nothing planned and nothing needs him: no brief
  const x = D.wxDay(S.wx, d), sk = x ? D.skyOf(x.code) : '', wetSky = ['rain', 'drizzle', 'storm', 'snow'].includes(sk), wxw = x ? D.SKYWORD[sk] + ', up to ' + deg(x.hi) + (x.p >= 30 ? ', ' + x.p + '% chance' + (wetSky ? '' : ' of ' + (x.hi <= 1 ? 'snow' : 'rain')) : '') + '.' : '';
  let title, text = [];
  if (pl.length) { const p = pl[0], lv = leaveAt(p), th = threatOf(p); title = p.title + ' today'; text.push(lv != null ? 'Leave at ' + hmS(lv) + '.' : p.start >= 0 ? 'At ' + hmS(p.start) + '.' : 'Any time.'); if (pl.length > 1) text.push('And ' + nw(pl.length - 1) + ' more.'); text.push(th ? th.why + ', and plan B is ready.' : 'The packing list is ready.'); }
  else { const [h, x2] = need.shift(); title = h; text.push(x2); }
  for (const [h, x2] of need) text.push(h + '. ' + x2);
  if (wxw) text.push(wxw);
  return { pri: 2, k: 'b' + d, at: D.msOf(d, briefAt()), title, text: text.join(' '), page: pl.length ? 'outing' : rest ? 'weekend' : wd === 0 && nOn('plan7') && S.checkin.last !== wkKey(d + 1) ? 'checkin' : 'today', ...(rest && !pl.length ? { rest } : {}) };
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
    const b = nOn('brief') ? briefOf(d) : soloOf(d); if (b) out.push(b);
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
  if (gone) L.push('It isn’t in the listings any more.'); else if (p.maybe) L.push(esc('A maybe' + (p.start >= 0 ? ', at ' + hmN(p.start) : '') + '.')); else if (p.src === 'invite') L.push(esc(p.start >= 0 ? cap(hmS(p.start).replace(/^noon$/, 'Noon')) + '.' : 'Any time.')); else L.push(esc(lv != null ? 'Leave at ' + hmN(lv) + '.' : 'Any time.'));
  if (p.src === 'invite' && p.rsvp != null && p.rsvp >= today()) L.push(U.N('Answer by ' + (p.rsvp < today() + 7 ? wdLong(p.rsvp) : monDay(p.rsvp)) + '.'));
  else if (!p.maybe && n) L.push(U.a(cap(plur(n, 'ticket')) + ' saved', 'tixin', { p: p.id }) + '.'); else if (!p.maybe && !gone && needsBook(p) && !bookedOf(p)) { const r = srcOf(p).r, b = r && D.bookOf(r, aboutOf(r), r.src === 'L' ? S.reg[r.lid] : null, today(), now()); L.push(b?.state === 'full' ? U.N('It’s full.') : b?.state === 'soon' ? 'Sign-up opens ' + esc(monDay(D.dayOf(b.opens))) + '.' : U.N(b?.by <= today() ? (b.how === 'Tickets' ? 'Book today.' : 'Sign up today.') : 'Not booked yet.')); } else if (!p.maybe && TIXON && bookedOf(p) && tixNeed(p)) L.push(U.a('Add the tickets', 'tix', { p: p.id }) + '.');
  if (isWork(p.day)) L.push(esc(theirNm() + ' works.')); if (p.own) L.push(esc(mine(p) ? 'You’ve got this one.' : (p.own.name || askName() || 'She') + '’s got this one.'));
  return L.join(' ');
};
const planStop = p => {
  const x = D.wxDay(S.wx, p.day), t = today(), op = planOpen(p), inv = p.src === 'invite', due = inv && p.rsvp != null && p.rsvp >= t, drop = S.pDrop === p.id, e = S.pedit, no = [drop ? 'Tap again' : p.maybe ? 'Take it off' : 'Not going', 'pdrop', { p: p.id }], A1 = p.maybe ? [['Say yes', 'mkyes', { p: p.id }], no] : due ? [['Say yes', 'invyes', { p: p.id }], no] : e || drop ? [...(p.day - t <= 7 && op ? [['Get ready', 'outing', { p: p.id }]] : []), ...(moveDays(p).length ? [['Move it', 'planmove', { p: p.id }]] : []), no] : [];
  return { t: esc(p.day === t ? 'Today' : p.day - t < 14 ? wdShort(p.day) + ' ' + D.partsOf(p.day).n : monDay(p.day)), t2: x ? esc(deg(x.hi)) : p.day === t && p.start >= 0 ? esc(D.hm(p.start)) : '', i: x ? wxGlyph(p.day) : 'ring', h: esc(p.title), p: planSay(p), r: U.tn(artOfPlan(p), '', p.id), c: 'dy' + (A1.length ? ' act' : ''), open: op, label: longDay(p.day) + ', ' + p.title + (p.maybe ? ', a maybe' : '') + '. Opens its page', x: A1.length ? '<div class="acts">' + A1.map(([w, a, d]) => U.sm(w, a, d, { label: w + ': ' + p.title, c: w === 'Tap again' ? 'n' : '' })).join('') + '</div>' : '' };
};
// the next one: its day on the ground, and what it needs first
const nextPart = p => {
  const t = today(), lv = p.start >= 0 ? leaveAt(p) : null, n = p.day - t <= 1 ? packLeft(p) : 0, isT = p.day === t, tk = TIXON ? tixOf(p.id).length : 0, live = isT && lv != null && !p.gone && clock() < lv + 1, s = srcOf(p), dr = driveOf(p), where = planWhere(p);
  const h = live ? leaveHead(D.msOf(t, lv)) : isT && lv != null && !p.gone && clock() < p.start ? 'Time to leave' : isT && p.gone && clock() < p.start ? 'You’re on your way' : isT && lv != null ? 'On now, until ' + hmS(endOf(p)) : isT ? 'Any time today' : cap(dayAtSay(p.day)) + (p.start >= 0 ? ' at ' + hmS(p.start) : '');
  const say = [p.maybe ? 'A maybe, until you say yes.' : !isT && lv != null ? U.Y('Leave at ' + hmS(lv) + '.') : '', n && !p.gone ? U.N(cap(plur(n, 'thing'))) + ' still to pack.' : p.day - t <= 1 && !p.gone && !p.maybe ? U.Y('Everything’s packed.') : '', tk ? cap(plur(tk, 'ticket')) + (tk === 1 ? ' is' : ' are') + ' saved here.' : !p.maybe && needsBook(p) && !bookedOf(p) ? U.N('It isn’t booked yet.') : ''].filter(Boolean).slice(0, 2).join(' ');
  const out = p.start < 0 ? null : [lv, Math.ceil((endOf(p) + dr) / 5) * 5], g = groundOf(p.day, { pick: null }), art = artOfPlan(p), marks = out && !g.marks.some(m => /^Out/.test(m[1])) ? [[(out[0] + out[1]) / 2, isT ? 'Out until ' + hmN(out[1]) : 'Out ' + hmN(out[0]) + ' to ' + hmN(out[1]), 'c', '', 6]] : [];
  return { art, ground: H => ({ inner: sceneOf(art, H), S: [...g.S.filter(x => x[2] !== 'ink'), ...(out ? [[...out, p.maybe ? 'gh' : 'ink']] : [])], marks: [...marks, ...g.marks], at: g.at, dark: g.dark }), body: '<div class="in" style="margin-top:10px"><button class="nxh"' + (planOpen(p) ? U.act(...planOpen(p)) : ' disabled') + ' aria-label="' + esc(p.title + ', opens its page') + '"><span class="k">Next, ' + esc(nameShort(p.title) + (where ? ' at ' + where : '')) + '</span><span class="big" style="display:block;margin-top:4px"' + (live ? ' data-leave="' + D.msOf(t, lv) + '"' : '') + '>' + esc(h) + '</span></button>' + (say ? '<p class="say" style="margin-top:7px">' + say + '</p>' : '') + '<div class="two" style="margin-top:18px">' + (p.maybe ? U.btn('Take it off', 'unplan', { p: p.id }) + U.gold('Say yes', 'mkyes', { p: p.id }, { i: 'check' }) : (goesTo(p) ? U.btn('Directions', 'odir', { p: p.id }, { i: 'go', em: minsShort(dr) }) : '') + U.gold(p.gone ? 'The outing' : 'Get ready', 'outing', { p: p.id }, { i: 'bag' })) + '</div>' + (S.pedit ? '<div class="acts">' + U.sm(S.pDrop === p.id ? 'Tap again' : 'Not going', 'pdrop', { p: p.id }, { c: S.pDrop === p.id ? 'n' : '' }) + '</div>' : '') + '</div>' };
};
const plansPage = () => {
  textZoom(); const t = today(), L = upPlans(), H = 250, btns = U.top([U.help(), U.rb('add', 'planadd', null, 'Add a plan')]), head = say => btns + '<div class="hh"><h1>Plans</h1><p class="isay">' + say + '</p></div>', yr = 'Our year', wl = winsSay();
  const foot = '<div class="in sec">' + U.rows([U.row('Find something new', esc(cap(nw(live().filter(r => r.day <= t + 6 && !r.deal && !hardFor(r)).length)) + ' things this week'), { act: 'pfind' }), U.row(yr, esc(wl || 'Outings, scores and photos'), { act: 'year' })]) + '</div>';
  if (!L.length) {
    const w = skyNow(t), g = groundOf(t), seenA = new Set(), pk0 = weekBest(t, 7).filter(o => o.o), pk = [...pk0.filter(o => { const k = pickArt(o.o)[0]; return !seenA.has(k) && seenA.add(k); }), ...pk0].filter((o, i, A0) => A0.indexOf(o) === i).slice(0, 3).sort((x, y) => x.d - y.d);
    return U.page(ground({ H, inner: paintedSky({ phase: w.phase, kind: w.kind, day: t, H }), S: g.S, marks: g.marks, at: g.at, dark: g.dark, veil: 'pt', head: head('Nothing yet, and that’s fine.') }) + (pk.length ? '<div class="in" style="margin-top:14px"><div class="big">Pick one to start with</div><p class="say" style="margin-top:7px">Each of these fits the way it is.</p></div>' + U.line(endLast(pk.map((o, i) => weekStop(o, i, pk))), 'margin-top:28px') : '') + '<div class="in" style="margin-top:28px"><div class="chs">' + U.ch('Find something', 'pfind', null, { i: 'search' }) + U.ch('Plan the week', 'checkin', null, { i: 'sparkle' }) + '</div></div><div style="height:20px"></div>' + (yearList().length ? foot : ''), { art: skyArt(w.phase, w.kind) });
  }
  const nx = nextPart(L[0]), rest = L.slice(1), m = L.filter(p => p.maybe).length, p0 = L[0], whn = p0.day === t ? (p0.start < 0 ? 'today' : p0.start < 720 ? 'this morning' : p0.start < 1020 ? 'this afternoon' : 'tonight') : p0.day === t + 1 ? 'tomorrow' : p0.day < t + 7 ? wdLong(p0.day) : monDay(p0.day), say = L.length === 1 ? (m ? 'One maybe, ' : 'One, ') + whn + '.' : cap(nw(L.length)) + ', and the first is ' + whn + '.';
  let h = ground({ H, ...nx.ground(H), veil: 'pt', head: head(esc(say)) }) + nx.body;
  if (rest.length) {
    const edit = '<button' + U.act('pedit') + '>' + (S.pedit ? 'Done' : 'Change') + '</button>', near = rest.filter(p => p.day <= t + 13 || rest.length <= 6), far = rest.filter(p => !near.includes(p)), by = new Map(); for (const p of far) { const k = D.sayDay(p.day, { month: 'long' }); if (!by.has(k)) by.set(k, []); by.get(k).push(p); }
    if (near.length) h += U.head('After that', edit) + U.line(endLast(near.map(planStop))); let first = !near.length; for (const [k, G] of by) { h += U.head(esc(k), first ? edit : '') + U.line(endLast(G.map(planStop))); first = false; }
  }
  return U.page(h + foot, { art: nx.art });
};
// what this month holds, in a sentence
const winsSay = () => { const n = outingsThisMonth(), r = restThisMonth(), k = weeksPlanned(), L = []; if (n) L.push(plur(n, 'outing') + ' this month'); if (r) L.push(plur(r, 'rest day')); if (k > 1) L.push(nw(k) + ' weeks planned'); return cap(andList(L)); };
PANELS.planadd = () => U.hd('Add a plan') + U.rows([choice('Find something', 'Search everything that’s on', 'pfind', null, 'search'), choice('From a link', 'A page you found, read for its date and place', 'lkpaste', null, 'web'), choice('Something we’re invited to', 'A party, a dinner, a playdate', 'ciinv', null, 'gift'), choice('Let the app pick', 'One outing for the weekend, around the nap', 'mysat', null, 'sparkle')], 'tight');
PANELS.planmove = ({ p }) => { const pl = S.plans[p]; if (!pl) return ''; return U.hd('Move it to') + '<p class="s" style="margin-top:-10px">' + esc(pl.title) + '. Its calendar entry and tickets go with it.</p><div class="dts">' + moveDays(pl).map(o => { const x = D.wxDay(S.wx, o.day); return '<button class="dt"' + U.act('move', { p, id: o.id }) + '>' + esc(shortDay(o.day)) + '<small>' + esc((o.start >= 0 ? D.hm(o.start) : 'any time') + (x ? ', ' + deg(x.hi) : '')) + '</small></button>'; }).join('') + '</div><div class="foot">' + U.btn('Keep it where it is', 'pnlx', null, { c: 'full' }) + '</div>'; };
const PLAN_ACTS = {
  ciinv: () => openPnl('invited'), cihernext: () => { const s = forHer(); if (!s) return; S.ci.herSkip = [...(S.ci.herSkip ?? []), s.r ? s.r.id : s.p.id]; paintSheet(); }, ciweek: () => { closeSheet(); go('plan'); scrollTo(0, 0); },
  planadd: () => openPnl('planadd'), planmove: b => openPnl('planmove', { p: b.dataset.p }), pedit: () => { S.pedit = !S.pedit; S.pDrop = null; paint(); },
  invite: b => { S.inv = b.dataset.p; openPage('invite'); }, invedit: b => openPnl('invited', { p: b.dataset.p }),
  invgift: b => { const p = S.plans[b.dataset.p]; if (!p) return; const g = p.pack ?? []; p.pack = g.includes('gift') ? g.filter(x => x !== 'gift') : [...g, 'gift']; savePlans(); paintSheet(); },
  ciinvadd: () => { const n = invRead(); if (!n) return; if (n.rsvp == null) delete n.rsvp; addPlan(n); closePnl(); toast('Added to your plans'); paint(); },
  invsave: b => { const old = S.plans[b.dataset.p], n = invRead(); if (!old || !n) return; if (n.id === old.id) { Object.assign(old, n); savePlans(); reCal(old); } else swapPlan(old, n, { st: old.st, said: old.said, packX: old.packX }); S.inv = n.id; if (S.out?.id === old.id) S.out.id = n.id; closePnl(); toast('Changed'); paint(); },
  invyes: b => { const p = S.plans[b.dataset.p]; if (!p) return; p.rsvp = null; p.said = 'yes'; savePlans(); toast('Good. Remember to tell them'); paint(); },
};
