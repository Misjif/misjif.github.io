'use strict';
// Lexington Family Events 2.0: Plans, Plan my day, the weekly check-in, nudges.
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
const planOfEvent = r => ({ id: planIdOf('ev', r.id, r.day), src: 'ev', ref: r.id, day: r.day, start: r.start, end: r.end > r.start ? r.end : r.start < 0 ? -1 : r.start + 60, title: r.title, place: placeLine(r), kind: r.kind });
const planOfPlace = (p, day, start, end) => ({ id: planIdOf('idea', p.id, day), src: 'idea', ref: p.id, day, start, end, title: p.n, place: p.area || '', cat: p.c });
const tidyPlans = () => { const t = today(); let n = 0; for (const [id, p] of Object.entries(S.plans)) if (p.day < t - 60) { delete S.plans[id]; n++; } for (const k of Object.keys(S.rest)) if (+k < t - 1) { delete S.rest[k]; n++; } if (n) { store.set('plans', S.plans); store.set('rest', S.rest); } };

// a little one's nap (12:30 to 2:30 unless set), and the slots around it: the morning, and after the nap
const NAP = () => S.prefs.nap ?? [750, 870];
const napClash = (a, e) => { const [n0, n1] = NAP(); return a < n1 && e > n0; };
const SLOTS = () => { const [n0, n1] = NAP(); return [[570, Math.max(630, n0 - 30)], [n1 + 30, n1 + 150]]; };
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
    if (r.start >= 0 && napClash(r.start, r.end > r.start ? r.end : r.start + 60)) { h++; why.push('nap time'); }
  } else if (o.p?.c === 'trip') { h += 2; why.push('a long drive'); }
  return { n: h < 1 ? 1 : h < 2 ? 2 : 3, why };
};
// PLAN MY DAY: the best event or place for the day that fits the family, leaves the nap free, suits the energy, with the least hassle;
// with a rain backup (indoors, near the same time) when it's outdoors and rain is likely
const planMyDay = (day, energy = 'ok', skip = []) => {
  const limit = energy === 'low' ? 1 : energy === 'ok' ? 2 : 3, t = today(), w = IDS.dayWeather(S.wx, day, t, clock()), wet = !!w && (w.wet || (w.x?.p ?? 0) >= 40), out = [];
  for (const r of S.events) {
    if (r.day !== day || r.deal || skip.includes(r.id) || hardFor(r)) continue;
    const f = D.fitOf(r, S.cal); if (f.s === 'out' || f.s === 'clash') continue;
    if (day === t && r.start >= 0 && r.start < clock() + 60) continue;
    if (taste(D.seriesOf(r)) <= -100) continue; const hz = hassleOf({ r }); if (hz.n > limit) continue;
    const outd = D.isOutdoor(r, aboutOf(r)), a = r.start < 0 ? SLOTS()[0][0] : r.start, e = r.start < 0 ? SLOTS()[0][1] : r.end > r.start ? r.end : r.start + 60;
    out.push({ key: r.id, r, hz, outd, day, start: a, end: e, s: 50 - hz.n * 10 + (S.saved[r.id] ? 15 : 0) + (r.tots ? 8 : 0) - (f.s === 'iffy' ? 10 : 0) - crowd(r).level * 3 - (wet && outd ? 25 : 0) + taste(D.seriesOf(r)) });
  }
  for (const p of IDS.LIST) {
    if (skip.includes(p.id) || (little() && p.hard) || taste('i|' + p.id) <= -100) continue;
    const hz = hassleOf({ p }); if (hz.n > limit) continue;
    for (const [a, e] of SLOTS()) {
      if (day === t && a < clock() + 30) continue;
      const sc = IDS.scoreOf(p, day, a, S.wx, w, null, true, little()); if (!sc) continue;
      const outd = ['park', 'nature', 'horse'].includes(p.c);
      out.push({ key: p.id, p, hz, outd, day, start: a, end: e, s: sc.s - hz.n * 10 - (wet && outd ? 25 : 0) + taste('i|' + p.id) });
      break;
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
const propCard = (o, ok = 'wkok', more = 'wkmore') => {
  const title = o.r ? o.r.title : o.p.n, where = o.r ? placeLine(o.r) : o.p.area || '';
  return '<div class="prop"><div class="prop-h">' + ic('sparkle') + '<b>' + esc(pickDay(o.day) + ' · ' + D.span(o.start, o.end)) + '</b><span class="hz h' + o.hz.n + '">' + HWORD[o.hz.n] + '</span></div>' +
    '<button class="prop-t" data-act="' + (o.r ? 'open' : 'wplace') + '" data-id="' + esc(o.r ? o.r.id : o.p.id) + '" data-d="' + o.day + '"><b>' + esc(title) + '</b><span>' + esc(where + (o.hz.why.length ? ' · ' + o.hz.why.join(', ') : '')) + '</span></button>' +
    (o.backup ? '<p class="prop-b">' + ic('umbrella') + 'Rain backup: ' + esc(o.backup.r ? o.backup.r.title : o.backup.p.n) + '</p>' : '') +
    '<div class="row"><button class="btn gold" data-act="' + ok + '">' + ic('check') + 'Plan it</button><button class="btn glass" data-act="' + more + '">' + ic('refresh') + 'Another</button></div></div>';
};
const weekendCard = () => {
  const t = today(), sat = satOf(t), w = weekendOf(sat), sd = d => D.sayDay(d, { weekday: 'short', month: 'short', day: 'numeric' });
  const which = sat > t || clock() + 30 <= SLOTS()[1][0] ? 'Saturday' : 'Sunday';   // on Saturday itself, while the afternoon is still ahead
  let h = '<section class="wkend ' + w.s + '" id="wkend" aria-label="This weekend"><div class="wkend-h">' + ic(w.s === 'rest' ? 'smile' : w.s === 'planned' ? 'check' : 'calendar') + '<h2>' + (sat - t === 6 ? 'Next weekend' : 'This weekend') + '</h2><span>' + esc(sd(sat) + ' – ' + sd(sat + 1)) + '</span></div>';
  if (w.s === 'planned') h += w.pl.map(p => '<button class="wkp" data-act="' + (p.src === 'ev' ? 'open' : p.src === 'idea' ? 'wplace' : 'checkin') + '" data-id="' + esc(p.ref ?? '') + '" data-d="' + p.day + '"><b>' + esc(D.sayDay(p.day, { weekday: 'short' }) + (p.start >= 0 ? ' ' + D.hm(p.start) : '')) + '</b><span>' + esc(p.title) + '</span>' + ownTag(p) + ic('right') + '</button>').join('');
  else if (w.s === 'rest') h += '<p class="wkend-p">' + ic('check') + 'Rest weekend, on purpose. Nothing to plan.</p><div class="row"><button class="linkbtn" data-act="wkunrest">Plan something after all</button></div>';
  else if (S.wkplan && !S.wkplan.none && S.wkplan.sat === sat) h += propCard(S.wkplan) + '<div class="row"><button class="linkbtn" data-act="wkrest">Keep it empty, on purpose</button></div>';
  else h += '<p class="wkend-p">' + (S.wkplan?.none && S.wkplan.sat === sat ? 'Nothing fits that energy. Try OK or Good, or rest.' : 'Nothing planned yet.') + '</p><div class="row"><button class="btn gold" data-act="wkplan">' + ic('sparkle') + 'Plan my ' + which + '</button><button class="btn glass" data-act="wkrest">' + ic('smile') + 'Keep it empty</button></div>';
  return h + '</section>';
};
// 2.3: NAP-SMART DAY TRIPS (idea 5). A drive of 40 minutes or more, with a little one: time it so the nap happens in the car. Morning there and
// the nap on the way home, or the nap on the way there. Each is a choice on the place's page, with when to leave
const tripSlots = (p, d) => {
  const dr = minsOf(p.drive) ?? 0; if (!little() || dr < 40) return null;
  const [n0] = NAP(), t = today(), c = d === t ? clock() : 0, L = [];
  const homeA = Math.max(540, Math.ceil((c + 30) / 15) * 15) + dr; if (n0 - 10 - homeA >= 75) L.push({ k: 'home', a: homeA, e: n0 - 10, w: 'The nap on the way home', x: 'Leave ' + D.hm(homeA - dr) + ', head home at ' + D.hm(n0 - 10) + ': about ' + dr + ' min asleep in the car' });
  const thereA = n0 + dr; if (thereA > c + 30) L.push({ k: 'there', a: thereA, e: Math.min(thereA + 150, 1110), w: 'The nap on the way there', x: 'Leave at ' + D.hm(n0) + ', there at ' + D.hm(thereA) + ': about ' + dr + ' min asleep in the car' });
  return L.length ? L : null;
};
// 2.9: a place's Going?, the same box as an event's: the answer (open then?), when to leave, and the plan, with its next step if it books ahead.
// Plan it itself is at the bottom, as on an event; a long drive keeps its two nap-smart times here, each with its own Plan this
const placePlanBox = (p, d, e) => {
  const pl = S.plans[planIdOf('idea', p.id, d)], slot = SLOTS().find(([a]) => d > today() || a > clock() + 30), trip = pl ? null : tripSlots(p, d), sw = statusWords(p, d);
  const chip = sw.k === 'open' || sw.k === 'later' ? ['check', 'Open then', 'g'] : sw.k === 'shut' ? ['alert', 'Closed', 'r'] : ['clock', 'Check hours', 'z'];
  if (!pl && !slot && !trip) {   // too late in the day to plan it for today: the box still answers, and the bar plans tomorrow
    const nx = SLOTS().find(() => true);
    return '<section class="ans placeans" aria-label="Going?"><div class="ans-h"><span class="chip2 ' + chip[2] + '">' + ic(chip[0]) + chip[1].replace(' then', ' now') + '</span><b>' + esc(sw.t) + '</b></div><div class="ans-help"><p>Too late to go today. Plan it for tomorrow, ' + esc(D.span(nx[0], nx[1])) + (napClash(nx[0], nx[1]) ? '' : ', around the nap') + ', and it shows on Now and in Our week.</p></div></section>';
  }
  const at = pl ? [pl.start, pl.end] : trip ? [trip[0].a, trip[0].e] : slot, day = pickDay(d).toLowerCase() === 'today' ? 'Today' : pickDay(d);
  let h = '<section class="ans placeans" aria-label="Going?"><div class="ans-h"><span class="chip2 ' + chip[2] + '">' + ic(chip[0]) + chip[1] + '</span><b>' + esc(sw.k === 'shut' ? sw.t : day + ', ' + D.span(at[0], at[1]) + (pl || trip || napClash(at[0], at[1]) ? '' : ', around the nap')) + '</b></div>';
  const lv = at[0] >= 0 && !(d === today() && at[0] <= clock()) ? leaveOf(pl ?? { src: 'idea', ref: p.id, day: d, start: at[0] }) : null;
  if (lv != null && !trip) h += '<div class="ans-leave"><span class="k">Leave</span><b class="num">' + esc(D.hm(lv)) + '</b><span>there by ' + esc(D.hm(at[0])) + '</span></div>';
  if (pl && !pl.maybe) h += '<div class="planbox ans-plan"><div class="big-line ok">' + ic('check') + '<b>Planned</b></div><p>' + esc(pickDay(d) + ' at ' + D.hm(pl.start)) + '. It’s on Now, in Our week' + (pl.cal && !WEB ? ' and in your calendar.' : '.') + '</p>' + (e ? bookStep('idea', p.id, e, pl.id) : '') + ownBox(pl) + '<button class="linkbtn" data-act="unplan" data-p="' + esc(pl.id) + '">Not going after all</button></div>';
  else if (pl) h += '<div class="planbox ans-plan"><div class="big-line">' + ic('adjust') + '<b>Penciled in</b></div><p>A maybe, not in your calendar yet. Make it a yes when you both say so.</p><button class="linkbtn" data-act="unplan" data-p="' + esc(pl.id) + '">Take it off</button></div>';
  else if (trip) h += '<div class="planbox trip ans-plan"><p>A longer drive: time it so the nap happens in the car.</p>' + trip.map(o => '<div class="trow"><span><b>' + esc(o.w) + '</b><i>' + esc(o.x) + '</i></span><button class="btn glass sm" data-act="plantrip" data-id="' + esc(p.id) + '" data-d="' + d + '" data-a="' + o.a + '" data-e="' + o.e + '">' + ic('calplus') + 'Plan this</button></div>').join('') + '</div>';
  else h += '<div class="ans-help"><p>Plan it, and it shows on Now, in Our week' + (calWill() ? ' and in your calendar' : '') + '.' + (e && e.st === 'book' ? ' Then the next step: book ahead.' : '') + '</p></div>';
  return h + '</section>';
};
const weekNote = () => '<section class="wkend planned weeknote" aria-label="The week ahead"><div class="wkend-h">' + ic('calendar') + '<h2>The week ahead</h2><span>' + esc(partner() ? 'From ' + partner() : '') + '</span></div><pre class="ci-sum">' + esc(String(S.week.text).replace(/^The week ahead\n/, '')) + '</pre></section>';
const ciLink = () => { const done = S.checkin.last === ciWeek(); return '<button class="cibar' + (done ? ' done' : '') + '" data-act="checkin">' + ic(done ? 'check' : 'calendar') + '<span><b>Plan the week</b><i>' + (done ? 'Done for this week' + (winsLine() ? ' · ' + winsLine() : '') : '5 minutes, one step at a time') + '</i></span>' + ic('right') + '</button>'; };
const checkinBar = () => S.checkin.last === ciWeek() ? '' : '<button class="cibar" data-act="checkin">' + ic('calendar') + '<span><b>Plan the week · 5 min</b><i>The week ahead, one step at a time' + (weeksPlanned() > 1 ? ' · ' + weeksPlanned() + ' weeks planned so far' : '') + '</i></span>' + ic('right') + '</button>';

// THE CHECK-IN: one step a screen, each one skippable
const CISTEPS = ['Your week', 'Book now', 'This weekend', 'Something for her', 'Send it'];
const openCheckin = (step = 0) => { remember(); S.ci = { step, energy: null }; S.info = 'checkin'; S.open = null; S.idea = null; SHEET.hidden = false; document.documentElement.classList.add('locked'); PANEL.innerHTML = checkinView(); PANEL.scrollTop = 0; deep(); };
const checkinView = () => {
  const st = S.ci?.step ?? 0, n = CISTEPS.length;
  let h = '<div class="info-top"><button class="round" data-act="close" aria-label="Close">' + ic('x') + '</button><h1>Plan the week</h1></div><div class="info-body ci">';
  if (S.ci?.done) return h + '<div class="ci-done">' + ic('check') + '<h2>Week planned</h2><p>' + esc(winsLine() ? winsLine() + '. ' : '') + 'See you next Sunday.</p><button class="btn gold" data-act="close">Close</button></div></div>';
  h += '<div class="dots" aria-label="Step ' + (st + 1) + ' of ' + n + '">' + CISTEPS.map((x, i) => '<i class="' + (i < st ? 'done' : i === st ? 'on' : '') + '"></i>').join('') + '</div><h2 class="ci-h">' + esc(CISTEPS[st]) + '</h2>';
  h += [ciWeekStep, ciBookStep, ciWeekendStep, ciHerStep, ciSendStep][st]();
  return h + '<div class="ci-nav">' + (st > 0 ? '<button class="btn glass" data-act="ciback">' + ic('left') + 'Back</button>' : '<span></span>') + (st < n - 1 ? '<button class="btn gold" data-act="cinext">Next' + ic('right') + '</button>' : '<span></span>') + '</div></div>';
};
const ciWeekStep = () => {
  const t = today(); let lastBrk = '', h = '<p class="ci-p">What’s coming, at a glance.</p><ul class="ci-days">';
  for (let d = t; d < t + 7; d++) {
    const tags = [], hol = D.holidayOn(d), sch = D.schoolOn(d), brk = sch.known && sch.out && !sch.weekend ? sch.name : '';
    if (isWork(d)) tags.push(['alert', cap(hers()) + ' work day', 'iffy']);
    if (hol) tags.push(['sparkle', hol, '']);
    else if (brk && brk !== lastBrk) { const back = D.backToSchool(d); tags.push(['school', /break/i.test(brk) && back ? brk + ': no school until ' + shortDay(back) : brk, '']); }   // 1.18: once, with when school is back
    if (!brk) lastBrk = ''; else if (!hol) lastBrk = brk;
    for (const p of plansOn(d)) tags.push([p.src === 'invite' ? 'gift' : 'check', p.title + (p.start >= 0 ? ' · ' + D.hm(p.start) : ''), 'ok']);
    if (S.rest[d] || (D.partsOf(d).weekday === 0 && S.rest[d - 1])) tags.push(['smile', 'Rest, on purpose', 'ok']);
    h += '<li><b>' + esc(D.sayDay(d, { weekday: 'short', month: 'short', day: 'numeric' })) + '</b><span>' + (tags.length ? tags.map(([i, x, c]) => '<em class="' + c + '">' + ic(i) + esc(x) + '</em>').join('') : '<em class="quiet">Nothing yet</em>') + '</span></li>';
  }
  return h + '</ul>' + tradBox() + (S.ci?.inv ? '<div class="box inv"><h3>Something we’re invited to</h3><label class="field"><span>What</span><input id="invw" type="text" maxlength="60" placeholder="A birthday party"></label><div class="row"><label class="field"><span>Day</span><input id="invd" type="date"></label><label class="field"><span>Time</span><input id="invt" type="time" value="10:00"></label></div><label class="field"><span>Answer by (if they asked)</span><input id="invr" type="date"></label><button class="btn gold sm" data-act="ciinvadd">' + ic('check') + 'Add it</button></div>'
    : '<button class="linkbtn" data-act="ciinv">' + ic('gift') + 'Add something we’re invited to</button>');
};
const ciBookStep = () => { const L = bookList().filter(o => o.u && (o.u.band === 'red' || o.u.band === 'yellow')).slice(0, 3); return L.length ? '<p class="ci-p">These run out soonest.</p>' + L.map(bookCard).join('') : '<p class="ci-ok">' + ic('check') + 'Nothing urgent to book.</p>'; };
const ENERGY = [['low', 'Low'], ['ok', 'OK'], ['good', 'Good']];
const ciWeekendStep = () => { const e = S.ci?.energy ?? null; return '<p class="ci-p">How’s your energy for this weekend?</p><div class="seg energy" role="group" aria-label="Energy">' + ENERGY.map(([k, w]) => '<button data-act="cienergy" data-v="' + k + '" aria-pressed="' + (e === k) + '"' + (e === k ? ' class="on"' : '') + '>' + w + '</button>').join('') + '</div>' + weekendCard(); };
const forHer = () => {
  const fav = (S.prefs.herfav ?? []).map(x => String(x).toLowerCase().trim()).filter(Boolean); if (!fav.length) return null;
  const t = today(), hit = s => fav.some(f => s.toLowerCase().includes(f));
  const r = S.events.filter(r => r.day >= t && r.day <= t + 14 && !r.deal && !hardFor(r) && !['out', 'clash'].includes(D.fitOf(r, S.cal).s) && hit(r.title + ' ' + (aboutOf(r)?.text ?? ''))).sort(byTime)[0];
  if (r) return { r };
  const p = IDS.LIST.find(p => !(little() && p.hard) && hit(p.n + ' ' + (p.what ?? '')));
  return p ? { p, d: satOf(t) } : null;
};
const ciHerStep = () => {
  const fav = S.prefs.herfav ?? [];
  if (!fav.length || S.ci?.favEdit) return '<p class="ci-p">Type a few things she loves, and the check-in will find something for her now and then. They stay on this phone.</p><label class="field"><span>Things she loves, with commas between</span><input id="herfav" type="text" maxlength="200" value="' + esc(fav.join(', ')) + '" placeholder="Brunch, live music, gardens"></label><button class="btn gold sm" data-act="cifav">' + ic('check') + 'Save</button>';
  const s = forHer();
  if (!s) return '<p class="ci-p">Nothing matches her list in the next two weeks.</p><button class="linkbtn" data-act="cifavedit">Change her list</button>';
  return '<p class="ci-p">Something she might love:</p>' + (s.r ? card(s.r, { leaf: true }) : ideaCard(s.p, s.d)) + '<div class="row"><button class="btn gold sm" data-act="ciherplan">' + ic('check') + 'Plan it</button><button class="linkbtn" data-act="cifavedit">Change her list</button></div>';
};
const weekSummary = () => {
  const t = today(), L = [], sat = satOf(t);
  for (let d = t; d < t + 8; d++) for (const p of plansOn(d)) L.push('• ' + D.sayDay(d, { weekday: 'short' }) + (p.start >= 0 ? ' ' + D.hm(p.start) : '') + ': ' + p.title + (p.place ? ' (' + p.place + ')' : ''));
  if (S.rest[sat]) L.push('• ' + D.sayDay(sat, { weekday: 'short', month: 'short', day: 'numeric' }) + ' weekend: rest, on purpose');
  const book = bookList().filter(o => o.u?.band === 'red').slice(0, 3).map(o => '• Book: ' + o.r.title + ' (' + urgWords(o, true).toLowerCase() + ')');
  return 'The week ahead\n' + (L.length ? L.join('\n') : '• Nothing planned yet') + (book.length ? '\n' + book.join('\n') : '');
};
const notifyAsk = () => !A?.notifyState || A.notifyState() === 'granted' ? '' : '<div class="callout">' + ic('clock') + '<div><b>Reminders</b><span>A nudge on Sunday evening for this check-in, and on Thursday if the weekend is still open. Two a day at most.</span><button class="btn glass sm" data-act="notifyon" style="margin-top:8px">' + (A.notifyState() === 'blocked' ? 'Open settings' : 'Turn them on') + '</button></div></div>';
const ciSendStep = () => { const paired = !WEB && P?.ready && P.paired(), sent = paired && S.week?.wk === ciWeek() && S.week.text === weekSummary(); return '<p class="ci-p">Here’s the week, ready to send her.</p><pre class="ci-sum">' + esc(weekSummary()) + '</pre>' + (sent ? '<p class="ci-ok">' + ic('check') + 'Sent to ' + esc(hers()) + ' app</p>' : '') + '<div class="row"><button class="btn ' + (sent ? 'glass' : 'gold') + '" data-act="cisend">' + ic('send') + (paired ? (sent ? 'Send again' : 'Send to ' + esc(hers()) + ' app') : 'Send it') + '</button><button class="btn glass" data-act="cidone">' + ic('check') + 'Done</button></div>' + notifyAsk(); };
// 2.0, rule 7 (kind words, no guilt): weeks planned add up and never go back to zero (1.x kept a streak, which a missed week lost)
const weeksPlanned = () => S.checkin.total ?? S.checkin.streak ?? 0;
const finishCheckin = () => { const w = ciWeek(); if (S.checkin.last !== w) { S.checkin = { last: w, total: weeksPlanned() + 1 }; store.set('checkin', S.checkin); } S.ci = { ...S.ci, done: true }; nudged = ''; paint(); };
const dayOfInput = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAYMS) : null; };

// NUDGES (his phone), worked out here and set by Android (Nudge.java). 2.2: rule 5, quiet by default. One morning brief a day at 8 AM
// (the day's plan, the weather, and what needs him: Plan the week on Sunday, an open weekend on Thursday, a sign-up that's going fast,
// an answer that's due, her asks), and only leaving interrupts: "Leave in 15 minutes". The 1.x nudges fold into the brief
const BRIEF = 480;
const briefOf = d => {
  const t = today(), wd = D.partsOf(d).weekday, pl = plansOn(d).filter(p => !p.st?.done && !p.maybe), need = [];
  if (wd === 0 && S.checkin.last !== wkKey(d + 1)) need.push(['Plan the week tonight', '5 minutes, one step at a time.']);
  const rest = wd === 4 && weekendOf(d + 2).s === 'open' ? d + 2 : null;
  if (rest) need.push(['This weekend is open', 'Plan something, or keep it empty on purpose.']);
  if (d <= t + 1) { const bk = bookList().find(o => o.b.state !== 'full' && o.b.state !== 'closed' && o.b.risk >= 3 && o.b.by <= d); if (bk) need.push(['Book soon: ' + bk.r.title, bk.b.why + '.']); }
  for (const p of Object.values(S.plans)) if (p.src === 'invite' && p.rsvp != null && (p.rsvp === d || p.rsvp - 1 === d)) need.push(['Answer: ' + p.title, 'They asked for an answer by ' + D.sayDay(p.rsvp, { weekday: 'long' }) + '.']);
  if (d === t && P?.ready && P.paired()) { const n = asksAll().filter(a => a.by !== P.me().id && a.state === 'asked').length; if (n) need.push([(askName() || 'She') + ' asked about ' + (n === 1 ? 'an event' : n + ' events'), 'Yes, no, or a message.']); }
  if (!pl.length && !need.length) return null;   // nothing planned and nothing needs him: no brief
  const x = D.wxDay(S.wx, d), sk = x ? D.skyOf(x.code) : '', wetSky = ['rain', 'drizzle', 'storm', 'snow'].includes(sk), wxw = x ? D.SKYWORD[sk] + ', up to ' + deg(x.hi) + (x.p >= 30 ? ', ' + x.p + '% chance' + (wetSky ? '' : ' of ' + (x.hi <= 1 ? 'snow' : 'rain')) : '') + '.' : '';
  let title, text = [];
  if (pl.length) { const p = pl[0], lv = leaveAt(p), th = threatOf(p); title = 'Today: ' + p.title + (lv != null ? ', leave ' + D.hm(lv) : p.start >= 0 ? ' at ' + D.hm(p.start) : ''); if (pl.length > 1) text.push('And ' + (pl.length - 1) + ' more planned.'); if (th) text.push('Plan B is ready: ' + th.why.charAt(0).toLowerCase() + th.why.slice(1) + '.'); else text.push('The packing list is ready.'); }
  else { const [h, x2] = need.shift(); title = h; text.push(x2); }
  for (const [h, x2] of need) text.push(h + ': ' + x2.charAt(0).toLowerCase() + x2.slice(1));
  if (wxw) text.push(wxw);
  return { pri: 2, k: 'b' + d, at: D.msOf(d, BRIEF), title, text: text.join(' '), page: pl.length ? 'outing' : rest ? 'weekend' : wd === 0 && S.checkin.last !== wkKey(d + 1) ? 'checkin' : 'today', ...(rest && !pl.length ? { rest } : {}) };
};
const nudgesOf = () => {
  const t = today(), n = now(), out = [];
  for (let d = t; d < t + 8; d++) {
    const b = briefOf(d); if (b) out.push(b);
    for (const p of plansOn(d)) {   // leaving is the one thing that interrupts
      if (p.st?.done || p.maybe || p.gone) continue;
      const lv = leaveAt(p); if (lv != null) out.push({ pri: 1, k: 'ol' + p.id + ':' + lv, at: D.msOf(d, lv - 15), title: 'Leave in 15 minutes', text: p.title + (p.start >= 0 ? ' starts at ' + D.hm(p.start) + '.' : '.'), page: 'outing' });
    }
  }
  const per = {};
  return out.filter(x => x.at > n + 60000 && D.clockOf(x.at) >= 480 && D.clockOf(x.at) < 1260).sort((a, b) => a.pri - b.pri || a.at - b.at)
    .filter(x => { const d = D.dayOf(x.at); per[d] = (per[d] ?? 0) + 1; return per[d] <= 2; }).sort((a, b) => a.at - b.at).slice(0, 8).map(({ pri, ...x }) => x);
};
let nudged = '';
const toNudges = () => { if (!A?.nudges) return; try { const j = JSON.stringify(nudgesOf()); if (j !== nudged) { nudged = j; A.nudges(j); } } catch (e) { console.log('nudges: ' + e.message); } };
// a "Keep it empty" tapped on a notification, with the app closed
const takeRest = () => { try { const q = JSON.parse(A?.takeRest?.() ?? 'null'); if (!Array.isArray(q) || !q.length) return; for (const sat of q) if (Number.isInteger(sat) && !plansOn(sat).length && !plansOn(sat + 1).length) S.rest[sat] = { at: now() }; savePlans(); } catch (e) { console.log('rest: ' + e.message); } };

// 2.8: YOUR PLANS (Brian, 22 Dec 20:49: "a screen or section or tab that shows a list of bubbles or boxes, vertically by month of all
// planned events, that you can easily click on and plan them, modify them, etc. as needed, and view the actual event page").
// Every plan from today on, by month. A tap opens its page (the event's or the place's), where it moves, changes hands or comes off;
// a maybe becomes a yes right here, Get ready is a tap away in its last week, and taking one off asks for a second tap.
// It opens from the bar at the top of Our week, and the same bar on Now under Next up
const upPlans = () => Object.values(S.plans).filter(p => p.day >= today()).sort((a, b) => a.day - b.day || a.start - b.start);
const plansBar = (quiet = false) => {
  const L = upPlans(); if (quiet && !L.length) return '';
  const n = L.filter(p => !p.maybe).length, m = L.length - n;
  return '<button class="cibar plansbar" data-act="plans">' + ic('list') + '<span><b>Your plans' + (L.length ? ' · ' + L.length : '') + '</b><i>' + esc(L.length ? [n ? n + ' planned' : '', m ? m + ' penciled in' : ''].filter(Boolean).join(', ') + ' · next ' + shortDay(L[0].day) : 'Nothing planned yet. Plan one from any event or place') + '</i></span>' + ic('right') + '</button>';
};
const planTile = p => {
  const r = p.src === 'ev' ? find(p.ref) : null, pl = p.src === 'idea' ? ideaById(p.ref) : null, x = D.wxDay(S.wx, p.day), g = x ? D.dayStory(S.wx, p.day, today(), clock())?.glyph ?? D.skyOf(x.code) : null;
  const hours = p.start >= 0 ? D.hm(p.start) + (p.end > p.start ? ' – ' + D.hm(p.end) : '') : 'Any time', drop = S.pDrop === p.id;
  const tags = (p.maybe ? '<span class="pb maybe">' + ic('adjust') + 'Penciled in</span>' : '') + (p.own ? '<span class="pb">' + ic('users') + esc(ownWord(p)) + '</span>' : '') + (p.st?.booked ? '<span class="pb ok">' + ic('check') + 'Booked</span>' : '') + (p.cal && !p.maybe ? '<span class="pb">' + ic('calendar') + 'In your calendar</span>' : '');
  const to = r ? ' data-act="open" data-id="' + esc(r.id) + '"' : pl ? ' data-act="pidea" data-id="' + esc(pl.id) + '" data-d="' + p.day + '"' : ' disabled';
  return '<div class="ptile' + (p.maybe ? ' maybe' : '') + '"><button class="ptile-main"' + to + ' aria-label="' + esc(longDay(p.day) + ', ' + p.title + ', ' + hours + (p.maybe ? ', penciled in' : '') + (r || pl ? '. Opens its page' : '')) + '">' +
    '<span class="pdate"><i>' + esc(D.sayDay(p.day, { weekday: 'short' })) + '</i><b>' + D.partsOf(p.day).n + '</b>' + (g ? '<em>' + I.sky(g) + esc(deg(x.hi)) + '</em>' : '') + '</span>' +
    '<span class="pmid"><b>' + esc(p.title) + '</b><i>' + esc(hours + (p.place ? ' · ' + p.place : '')) + '</i>' + (tags ? '<span class="pbs">' + tags + '</span>' : '') + (r || pl ? '' : '<i class="pgone">Not in the listings anymore</i>') + '</span>' + (r || pl ? ic('right') : '') + '</button>' +
    (WEB ? '' : '<div class="ptile-acts">' + (p.maybe ? '<button class="btn gold sm" data-act="mkyes" data-p="' + esc(p.id) + '">' + ic('check') + 'Make it a yes</button>' : p.day - today() <= 7 && (r || pl) ? '<button class="btn glass sm" data-act="outing" data-p="' + esc(p.id) + '">' + ic('bag') + 'Get ready</button>' : '') +
      '<button class="linkbtn' + (drop ? ' warn' : '') + '" data-act="pdrop" data-p="' + esc(p.id) + '">' + (drop ? 'Tap again to take it off' : p.maybe ? 'Take it off' : 'Not going') + '</button></div>') + '</div>';
};
const plansView = () => {
  const L = upPlans(), m = L.filter(p => p.maybe).length;
  let h = '<div class="info-top"><button class="round" data-act="close" aria-label="Back">' + ic('left') + '</button><h1>Your plans</h1></div><div class="info-body plist">';
  if (!L.length) return h + '<div class="plist-empty">' + ic('list') + '<h2>Nothing planned yet</h2><p>Plan an event or a place from its page, and it shows up here, by month.</p><button class="btn gold" data-act="pfind">' + ic('search') + 'Find something</button></div></div>';
  h += '<p class="plist-sum">' + esc(L.length + (L.length === 1 ? ' plan' : ' plans') + ' from today on' + (m ? ', ' + m + ' penciled in' : '') + '. Tap one for its page' + (WEB ? '.' : ': move it, hand it off, or take it off.')) + '</p>';
  let mo = '';
  for (const p of L) { const k = D.sayDay(p.day, { month: 'long', year: 'numeric' }); if (k !== mo) { h += '<h2 class="plist-m">' + esc(k) + '</h2>'; mo = k; } h += planTile(p); }
  return h + '</div>';
};
const openPlans = () => { remember(); S.pDrop = null; S.info = 'plans'; S.open = null; S.idea = null; SHEET.hidden = false; document.documentElement.classList.add('locked'); PANEL.innerHTML = plansView(); PANEL.scrollTop = 0; deep(); };
