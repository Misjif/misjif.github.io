'use strict';
// Lexington Family Events 3.0: Ideas: places to go any day, and each place's page, built like an event's: the painting on that day's line,
// the answer in a sentence, and the visit step by step. Hours, the weather, a guess at the crowd; the road from home is the line in Ideas.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).

const ideaById = id => IDS.LIST.find(p => p.id === id) ?? null;
// from 5:30 PM most places have closed, so it starts on tomorrow (today is still a tap away)
const ideaDay = () => { const t = today(); return S.iday != null && S.iday >= t && S.iday <= t + 13 ? S.iday : clock() >= 1050 ? t + 1 : t; };
const WDN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], wdOf = d => D.partsOf(d).weekday;
// IS IT OPEN that day: k open | later | shut | unk, the words (t), and the next time it is (nx)
const statusWords = (p, day) => {
  const t = today(), st = IDS.statusOf(p, day, day === t ? clock() : null, S.wx), late = day === t && st.k === 'open' && st.b && st.b - clock() - minsToPl(p) < 30, n = late || ['done', 'shut'].includes(st.k) ? IDS.nextOpen(p, day, S.wx) : null, nx = n ? 'opens ' + (n.d === t + 1 ? 'tomorrow' : n.d < t + 7 ? D.sayDay(n.d, { weekday: 'long' }) : monDay(n.d)) + (n.a != null && n.a > 480 ? ' at ' + hmS(n.a) : '') : '', early = st.early ? ', early that day' : '';
  if (late) return { k: 'shut', st, nx, t: st.dusk ? 'Nearly dark' : 'Closing soon' };   // 3.0: under half an hour left by the time you're there
  if (st.k === 'open') return { k: 'open', st, nx, t: day === t ? (st.dusk ? 'Open until dark' : 'Open until ' + hmS(st.b) + (st.early ? ', early today' : '')) : st.dusk ? 'Open dawn to dusk' : 'Open ' + hmB(st.a) + ' to ' + hmB(st.b) + early };
  if (st.k === 'later') return { k: 'later', st, nx, t: 'Opens at ' + hmS(st.a) };
  if (st.k === 'done') return { k: 'shut', st, nx, t: 'Closed for today' };
  if (st.k === 'shut') return { k: 'shut', st, nx, t: st.holiday ? 'Closed for the holiday' : 'Closed on ' + WDN[wdOf(day)] + 's' };
  if (st.k === 'season') return { k: 'shut', st, nx, t: st.note || 'Closed for the season' };
  if (st.k === 'daily') return { k: 'open', st, nx, t: 'Open every day' };
  return { k: 'unk', st, nx, t: st.note || 'Check its hours first' };
};
const icrowds = new Map();
const ideaCrowd = (p, day) => {
  const key = p.id + '|' + day + '|' + (day === today() ? Math.floor(clock() / 30) : 0); if (icrowds.has(key)) return icrowds.get(key);
  const min = day === today() ? clock() : 660, st = IDS.statusOf(p, day, min, S.wx), c = ['shut', 'season', 'done'].includes(st.k) ? null : IDS.crowdOf(p, day, st.k === 'later' ? st.a + 30 : min, S.wx);
  icrowds.set(key, c); return c;
};
const priceOfP = p => (p.cost === 0 ? 'Free' : /\$\s?\d/.test(p.costNote ?? '') ? priceSay(/\$\s?\d+(\.\d\d)?[^;.,]*/.exec(p.costNote)[0]) : '$'.repeat(p.cost ?? 1));
// its hours, in words: "Tuesday to Saturday, 10 to 5. Sunday, 1 to 5. Closed Mondays."
const LONGWD = { Sun: 'Sunday', Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday' };
const hoursSay = (p, day) => IDS.weekText(p, day).split(/\n| · /).filter(Boolean).map(l => {
  const say = s => s.replace(/\b(Sun|Mon|Tue|Wed|Thu|Fri|Sat)\b/g, m => LONGWD[m]).replace(/(day)–(?=\w+day)/g, '$1 to ').replace(/ – |–/g, ' to ').replace(/ & /g, ' and ');
  let m = /^Closed (.+)$/.exec(l); if (m) return U.B('Closed ' + m[1].split(' & ').map(x => { const [a, b] = x.split('–').map(q => LONGWD[q]), W0 = Object.values(LONGWD); return !b ? a + 's' : (W0.indexOf(b) - W0.indexOf(a) + 7) % 7 === 1 ? a + 's and ' + b + 's' : a + ' to ' + b; }).join(' and ') + '.');
  m = /^(In season: )?((?:Sun|Mon|Tue|Wed|Thu|Fri|Sat)(?:–(?:Sun|Mon|Tue|Wed|Thu|Fri|Sat))?|Every day|\w+days only),? (.+)$/.exec(l); return m ? (m[1] ? 'In season, ' : '') + U.B(say(m[2]) + ',') + ' ' + esc(say(m[3])) + '.' : esc(dotted(l));
}).join(' ');
const PARTSAY = { 540: 'in the morning', 660: 'late in the morning', 780: 'early in the afternoon', 900: 'in the middle of the afternoon', 1020: 'late in the afternoon', 1140: 'in the evening' };
const quietSay = p => { const wk = IDS.weekCrowd(p, today(), S.wx); if (!wk.lo || !wk.hi || wk.lo.c.s >= wk.hi.c.s - 6) return ''; const d = wk.lo.d; return 'It’s quietest this week ' + (d === today() ? 'today' : d === today() + 1 ? 'tomorrow' : 'on ' + WDN[wdOf(d)]) + ', ' + PARTSAY[wk.lo.m] + '.'; };
const quietWeek = p => { const s = quietSay(p); return s ? '<p class="para" style="margin-top:14px">' + esc(s) + '</p>' : ''; };
// how full it gets, hour by hour, while it's open
const placeHoursOf = (p, day) => {
  const st = IDS.statusOf(p, day, null, S.wx), a = st.a ?? 600, b = st.b ?? 1200, lo = Math.max(480, Math.ceil(a / 60) * 60), hi = Math.min(1200, b), span = Math.ceil((hi - lo) / 60), step = span > 9 ? 2 : 1, L = [];
  if (['shut', 'season'].includes(st.k)) return [];
  for (let m = lo; m < hi; m += 60 * step) L.push({ m, s: IDS.crowdOf(p, day, m + 30, S.wx).s }); return L;
};
const placeHours = (p, day, wide = false, v0 = null) => {
  const L = placeHoursOf(p, day), step = L.length > 1 ? L[1].m - L[0].m : 60; if (L.length < 3) return ''; const v = L.map(x => x.s), lo = Math.min(...v), hi = Math.max(...v); if (hi - lo < 7) return '';
  const best = v.indexOf(lo), h = U.hrs(L.map(x => [hmB(x.m), .16 + (x.s - lo) / Math.max(24, hi - lo) * .84, v0 && x.m + step > v0.s && x.m < v0.e]), best, 'A guess at how full it gets: quietest at ' + D.hm(L[best].m) + ', busiest at ' + D.hm(L[v.indexOf(hi)].m)); return wide ? h.replace('class="hrs"', 'class="hrs" data-w="1"') : h;
};

// ---------- A PLACE'S PAGE ----------
// the visit: planned, or the first good stretch around the nap; a long drive is timed so the nap is the drive (S.tripk: on the way home, or there)
const placeVisit = (p, day, plan) => {
  if (plan) return visitOf({ pl: plan });
  const t = today(), trip = tripSlots(p, day), o = trip ? trip.find(x => x.k === S.tripk) ?? trip[0] : null, from = day === t ? Math.ceil((clock() + 30) / 15) * 15 : -1, sl = o ? [o.a, o.e] : slotFor(p, day, from) ?? slotFor(p, day, from, true); if (!sl) return null;
  const v = visitOf({ p, day, start: sl[0], end: sl[1] }); v.trip = trip; v.tk = o?.k; return v;
};
// the next day it would work: open, with a stretch around the nap, and nothing on your calendar then
// 3.14: a day whose hours it isn't sure of (a winter change, say) only when no day it knows is open works; the words say to check first
const nextGood = (p, day) => { for (const skip of [['shut', 'unk'], ['shut']]) for (let d = day + 1; d <= today() + 13; d++) { if (skip.includes(statusWords(p, d).k)) continue; const v = placeVisit(p, d, null); if (v && answerOf(v).k === 'y') return { d, v }; } return null; };
// what's like it, and open that day
const openLike = (p, day) => placesOn().filter(x => x.id !== p.id && !hardP(x) && !farP(x) && (x.c === p.c || (x.io === p.io && x.c !== 'trip'))).map(x => ({ x, y: statusWords(x, day), sl: slotFor(x, day, day === today() ? clock() + 30 : -1) })).filter(o => ['open', 'later'].includes(o.y.k) && o.sl).sort((a, b) => (b.x.c === p.c) - (a.x.c === p.c) || minsToPl(a.x) - minsToPl(b.x)).slice(0, 2);
const openLine = (p, day, sw) => { const t = today(), st = sw.st, d = day === t ? 'today' : day === t + 1 ? 'tomorrow' : 'on ' + D.sayDay(day, { weekday: 'long' }); return sw.k === 'unk' || st.k === 'daily' ? cap(sw.t) + '.' : st.dusk ? 'Open ' + d + ' until dark.' : sw.k === 'later' ? 'Open ' + d + ' from ' + hmB(st.a) + ' to ' + hmB(st.b) + '.' : day === t ? 'Open today until ' + hmS(st.b) + (st.early ? ', early.' : '.') : 'Open ' + d + ' from ' + hmB(st.a) + ' to ' + hmB(st.b) + '.'; };
const goingSay = (plan, need = '') => { const lv = leaveAt(plan), m = lv == null ? null : lv - clock(); return need ? U.Y('You’re going.') + ' Next, ' + need + '.' : plan.day === today() && m != null && !plan.gone ? U.Y('You’re going,') + ' ' + (m > 90 ? 'and you leave at ' + hmS(lv) + '.' : m > 1 ? 'so leave in ' + durSay(m) + '.' : 'so it’s time to leave.') : U.Y('You’re going.') + (lv != null && !plan.gone ? ' Leave at ' + esc(hmS(lv)) + '.' : ''); };
const ideaSheet = id => {
  const p = ideaById(id); if (!p) return '';
  const t = today(), day = ideaDay(), on = !!S.ideas[p.id], sw = statusWords(p, day), where = IDS.whereOf(p, day), wk0 = p.wiki ? S.places.map?.[p.wiki] ?? null : null, art = artOfP(p), plan = WEB ? null : S.plans[planIdOf('idea', p.id, day)] ?? null, going = !!plan && !plan.maybe, off = WEB ? null : offOf(planIdOf('idea', p.id, day));
  const v = sw.k === 'shut' && !plan ? null : placeVisit(p, day, plan), q = v ? answerOf(v) : null, better = !plan && (sw.k === 'shut' || !v || q.k === 'n') ? nextGood(p, day) : null, hard = hardP(p), kn = kidWord(), inside = p.io === 'in', out = p.io === 'out';
  const btns = [U.help(), U.rb('share', 'sendopen', { k: 'idea', id: p.id, d: day, m: 'share' }, 'Share it'), WEB ? '' : U.rb('star', 'isave', { id: p.id }, on ? 'Saved. Tap to let it go' : 'Save it for later', on ? 'on' : '')];
  const e = entryOfPlace(p, plan), dr = v?.dr ?? minsToPl(p), dN = day === t ? 'today' : day === t + 1 ? 'tomorrow' : D.sayDay(day, { weekday: 'long', month: 'long', day: 'numeric' });
  // ---------- the top ----------
  const bd = better ? (better.d === t + 1 ? 'Tomorrow' : D.sayDay(better.d, { weekday: 'long' })) : '', bs = better ? statusWords(p, better.d) : null, bw = !better ? '' : bs.k === 'unk' ? U.Y(bd + ' could work.') + ' It has ' + esc(bs.t.charAt(0).toLowerCase() + bs.t.slice(1)) + ', so check first.' : U.Y(bd + ' works:') + ' it’s ' + esc(bs.t.charAt(0).toLowerCase() + bs.t.slice(1)) + '.';
  let say;
  if (plan) say = '<b class="wrap">' + (w0 => (plan.gone || day < t ? esc(w0) : U.a(esc(w0), 'retime', { p: plan.id }, '', w0 + '. Change the time')) + '.')((day === t ? 'Today' : day === t + 1 ? 'Tomorrow' : D.sayDay(day, { weekday: 'long' })) + (plan.start < 0 ? ', any time' : ' at ' + hmS(plan.start))) + '</b> ' + (plan.maybe ? 'A maybe, until you both say yes.' : goingSay(plan, !bookedOf(plan) && e.st === 'book' ? 'book it' : ''));
  else if (off) say = '<b class="wrap">' + esc((day === t ? 'Today' : day === t + 1 ? 'Tomorrow' : D.sayDay(day, { weekday: 'long' })) + ' at ' + hmS(off.start) + '.') + '</b> ' + U.B('Not going.');   // 3.7: what it did and what might help are on the line, once
  else if (sw.k === 'shut') say = U.N((sw.st.k === 'shut' && !sw.st.holiday ? 'It’s closed on ' + WDN[wdOf(day)] + 's' : sw.st.k === 'season' ? sw.t : 'It’s ' + sw.t.charAt(0).toLowerCase() + sw.t.slice(1)) + '.').replace('class="n"', 'class="n wrap"') + ' ' + bw;
  else if (hard) say = '<b class="wrap">' + esc(openLine(p, day, sw)) + '</b> ' + U.N(/^for younger/.test(hard) ? cap(kn) + ' may be past it:' : /^for /.test(hard) ? 'Not yet for ' + kn + ':' : 'It’s too much for ' + kn + ':') + ' ' + esc(dotted((/^for /.test(hard) ? 'it’s ' : '') + hard));   // 3.2: for younger ones, he's past it, not too young
  else if (!v) say = '<b class="wrap">' + esc(openLine(p, day, sw)) + '</b> ' + esc(day === t ? 'There’s not enough of today left.' : 'It’s hard to fit around the nap.') + ' ' + bw;
  else if (q.k !== 'y') say = '<b class="wrap">' + esc(openLine(p, day, sw)) + '</b> ' + answerHtml(q) + (better ? ' ' + bw : '');
  else if (v.trip) say = '<b class="wrap">' + esc(openLine(p, day, sw)) + '</b> ' + U.Y('Let ' + kn + ' nap in the car,') + (v.trip.length > 1 ? ' on the way there or the way home.' : v.tk === 'home' ? ' on the way home.' : ' on the way there.');
  else if (sw.k === 'unk') say = '<b class="wrap">' + esc(openLine(p, day, sw)) + '</b> Check first. ' + U.Y('Around ' + hmS(v.s) + ' would work:') + ' ' + esc(homeSay(v).replace(/^You/, 'you').replace(/^The/, 'the'));
  else say = '<b class="wrap">' + esc(openLine(p, day, sw)) + '</b> ' + U.Y((day === t && v.lv - clock() < 20 ? 'You could go now:' : 'Go at ' + hmS(v.s) + ':')) + ' ' + esc(homeSay(v).replace(/^You/, 'you').replace(/^The/, 'the'));
  const span = plan || !v ? {} : pickSpan(v, q.k === 'n' || hard ? 'need' : 'ink');
  let [top, h] = inCut(fitH(sideH(232, 228), () => pageGround(day, art, btns, { ...span, own: plan?.id })) + '<div class="in" style="padding-top:4px"><div class="k">' + ic(p.cat.icon) + '<span>' + esc((({ park: 'Park', nature: 'Nature', play: 'Indoor play', museum: 'Museum', library: 'Library', horse: 'Horses', shop: 'Shopping', trip: 'Day trip' })[p.c] ?? p.cat.name) + ', ' + (day !== t ? dN : p.c === 'trip' ? awaySay(dr) : (p.area || '').split(',')[0].replace(/^Downtown/, 'downtown').replace(/^((?:South|North)?(?:east|west)|North|South|East|West)\b.*$/i, (m, d) => 'the ' + d.toLowerCase() + ' side'))) + '</span></div><h1 class="' + (p.n.length > 44 ? 'long' : '') + '" style="margin-top:5px">' + esc(p.n) + '</h1><p class="say" style="margin-top:11px">' + say + '</p>',
    twoFacts(entryBtn(e, 'idea', p.id, { price: priceOfP(p), plan }), U.btn('Directions', 'idir', { id: p.id }, { i: 'go', em: minsShort(dr) })));
  if (v?.trip?.length > 1) h += '<div class="in" style="margin-top:24px">' + U.seg([['home', 'Nap on the way home'], ['there', 'Nap on the way there']], v.tk, 'tripk', { key: 'k', label: 'When the nap happens' }) + '</div>';
  // ---------- the line ----------
  const tipsK = placeKnow(p).filter(x => !(p.time && /^plan (about|on) \d/i.test(x.s))), said = new Set(), [what1, what2] = leadOf(p.what), take = g => tipsK.filter(x => g.includes(x.g) && !said.has(x.s)).map(x => { said.add(x.s); return esc(dotted(x.s)); }).join(' ');
  const L = [], put = x => { if (x) L.push(x); }, street = where.a.replace(/,?\s*KY,?\s*\d{5}(-\d{4})?$/i, '').replace(/,\s*Lexington$/i, '').replace(p.n + ', ', '');
  const [an, awhy] = p.act ?? [2, 'On your feet'], who = forWho({ ages: p.ages, tots: p.tots, hard, act: [an, awhy] }), c = sw.k === 'shut' ? null : IDS.crowdOf(p, day, v ? v.s + 30 : 660, S.wx), hrs = c ? placeHours(p, day, false, v) : '', HO = c ? placeHoursOf(p, day) : [], qm = HO.length ? HO.reduce((a, b) => (b.s < a.s ? b : a)).m : null;
  const crowdy = c ? U.a(cap(CROWDSAY[c.level]) + ' then' + (hrs && qm != null && v && (qm + 60 <= v.s || qm >= v.e) ? ', quietest at ' + hmB(qm) : ''), 'crowdp', { k: 'idea', id: p.id, d: day, m: v ? v.s + 30 : 660 }, 'why') + '.' : '';
  put(lastStop('i|' + p.id));
  if (going) L.push(...planStopsOf(plan, 'idea', p.id, e)); else if (!WEB && sw.k !== 'shut') { const b = bookStopOf('idea', p.id, e, null); if (b && (bookAsked('idea', p.id, e) || v)) put(b); }
  if (plan?.maybe) put(rsvpStopOf(plan)); else if (off) put(offStopOf(off));   // 3.7: a maybe's three words; one called off says so
  if (better) { const y = better.v; put({ at: -3.5, t: U.Y(D.sayDay(better.d, { weekday: 'short' })), t2: esc(monDay(better.d)), i: 'check', h: U.Y((better.d === t + 1 ? 'Tomorrow' : D.sayDay(better.d, { weekday: 'long' })) + ' at ' + hmS(y.s)), p: esc(homeSay(y)) + ' ' + (D.wxDay(S.wx, better.d) ? wxLine(y, y.s, { out }) : ''), c: v ? 'far' : 'end', open: ['pday', { d: better.d }], label: 'See ' + longDay(better.d) }); }
  if (v && (sw.k !== 'shut' || plan)) {
    L.push(...calStopsOf(v, p.n), ...napStopsOf(v)); put(leaveStopOf(v, { out, planned: going }));
    const pk = v.acc?.lot ? v.acc.park + v.acc.walk : 0; if (!WEB) { put(parkStopOf(going ? { pl: plan } : { p, day: v.day, start: v.s, end: v.e }, v.lv + v.dr)); parkSoon({ p, day: v.day, start: v.s, end: v.e }); }   // 3.6: Park, between leaving and the door
    put({ at: v.lv + v.dr + pk + .1, t: hm0(Math.max(v.lv + v.dr + pk, v.s - 10)), i: 'pin', h: esc(where.where || street.split(',')[0] || p.area), p: [esc(where.where ? dotted(street) : dotted(street.split(',').slice(1).join(',').trim() || p.area.split(/,\s*/).filter(x => !street.toLowerCase().includes(x.toLowerCase())).join(', ').replace(/^((?:South|North)?(?:east|west)|North|South|East|West)$/i, m => 'The ' + m.toLowerCase() + ' side of town'))), p.park && !v.acc?.lot ? esc(dotted(p.park)) : '', take(['go'])].filter(Boolean).join(' ') });
    if (v.set > v.lv && v.set < v.hm && !inside) put({ at: v.set, t: hm0(v.set), i: 'sunset', h: 'Dark', p: '' }); put(homeStopOf(v));
    put({ at: v.s, t: hm0(v.s), t2: 'to ' + hmN(v.e), i: p.cat.icon, big: esc(dotted(what1 || p.what)), p: who + (crowdy ? ' ' + crowdy : ''), p2: [what1 ? esc(what2) : '', take(['wear', 'rules', 'kids'])].filter(Boolean).join(' '), x: hrs, c: 'on' });
    L.sort((x, y) => x.at - y.at); oneNow(L); const z = L[L.length - 1]; if (!/end/.test(z.c ?? '')) z.c = (z.c ?? '') + ' end'; for (const s of L.slice(0, -1)) s.c = (s.c ?? '').replace(/\bend\b/, '');
    h += U.line(L, 'margin-top:36px');
  } else {
    if (L.length) h += U.line(L, 'margin-top:36px');
    h += '<div class="in" style="margin-top:36px"><p class="say" style="color:var(--ink)">' + esc(dotted(p.what)) + '</p><p class="s" style="margin-top:8px">' + who + '</p></div>';
    const like = openLike(p, day);
    if (like.length && sw.k === 'shut') h += U.sec('Like it, and open ' + (day === t ? 'today' : D.sayDay(day, { weekday: 'long' })), U.line(like.map((o, i) => ({ t: hm0(o.sl[0]), i: o.x.cat.icon, h: esc(o.x.n), p: esc(cap(awaySay(minsToPl(o.x))) + '. ' + dotted(o.y.t)), r: esc(priceOfP(o.x)), c: i === like.length - 1 ? 'end' : '', open: ['wplace', { id: o.x.id, d: day }], label: o.x.n })), 'margin-left:0;margin-right:0'));
  }
  // ---------- under it ----------
  if (going) h += planRowsOf(plan);
  const stay = p.time ? 'Most people stay ' + p.time.replace(/–/g, ' to ').replace(/\bhr\b/, p.time.trim() === '1 hr' ? 'hour' : 'hours').replace(/\bmin\b/, 'minutes').replace(/^1 hour$/, 'about an hour') + '. ' : '', notes = [take(['when']), take(['entry']), take(['go', 'wear', 'rules', 'kids']), take(['more'])].filter(Boolean).join(' ');
  h += U.sec(sw.k === 'shut' ? 'Its hours' : 'Any other day', '<p class="para">' + hoursSay(p, day) + ' ' + esc(stay) + esc(quietSay(p)) + '</p>' + (notes ? '<p class="para">' + notes + '</p>' : '') + '<div class="dts">' + Array.from({ length: 8 }, (_, i) => t + i).filter(d => d !== day).map(d => { const s = statusWords(p, d), st = s.st, sm = s.k === 'shut' ? 'closed' : st.dusk ? 'until dark' : st.k === 'daily' || s.k === 'unk' ? (D.wxDay(S.wx, d) ? deg(D.wxDay(S.wx, d).hi) : 'any time') : d === t ? 'until ' + hmB(st.b) : hmB(st.a) + ' to ' + hmB(st.b); return '<button class="dt' + (s.k === 'shut' ? ' off' : '') + '"' + U.act('pday', { d }) + ' aria-label="' + esc(longDay(d) + ', ' + sm) + '">' + esc(d === t ? 'Today' : dayTag(d)) + '<small>' + esc(sm) + '</small></button>'; }).join('') + '</div>');
  const re = new RegExp(p.match, 'i'), had = new Set(), evs = live().filter(r => !r.deal && re.test((r.place || '') + ' ' + (r.town || ''))).sort(byTime).filter(r => { const k = D.seriesOf(r); if (had.has(k)) return false; had.add(k); return true; });
  if (evs.length) h += U.sec('Coming up here', U.line(evs.slice(0, 4).map((r, i, A0) => ({ ...evStop(r, { day: true }), t: esc(D.sayDay(r.day, { weekday: 'short' })), t2: esc(monDay(r.day)), p: (r.start >= 0 ? esc(cap(hmS(r.start))) + '. ' : '') + (bookSoon(r) ? U.N(bookSoon(r).how === 'Tickets' ? 'Book today.' : 'Sign up today.') : esc(cap(ACTSAY[D.actOf(r, aboutOf(r)).n]) + '.')), c: i === A0.length - 1 ? 'end' : '' })), 'margin-left:0;margin-right:0') + (evs.length > 4 ? '<div class="acts" style="margin-top:20px">' + U.sm(cap(nw(evs.length - 4)) + ' more here', 'findhere', { q: p.n.split(',')[0] }) + '</div>' : ''));
  if (wk0?.text) h += U.sec('About it', (wk0.img ? '<div class="hero" style="margin-bottom:18px">' + U.pic(art, wk0.img) + '</div>' : '') + '<p class="para">' + esc(wk0.text.length > 320 ? wk0.text.slice(0, 320).replace(/\s+\S*$/, '') + '…' : wk0.text) + ' ' + U.a('Wikipedia', 'url', { url: wk0.url }) + '</p>');
  h += '<p class="in src">From the app’s own guide, checked in December 2026. Hours and prices change, so ' + (p.url ? 'look at ' + U.a('their page', 'url', { url: p.url }) : 'check') + ' before you go.</p>';
  return U.page([top, h], { art, cls: 'barred', bar: U.bar(placeBar(p, day, { plan, v, q, sw, better, hard, off })) });
};
const placeBar = (p, day, { plan, v, q, sw, better, hard, off }) => {
  const inv = (main, d = day) => (main ? U.gold : U.btn)('Invite', 'sendopen', { k: 'idea', id: p.id, d, m: 'invite' }, { i: 'userplus' }), id = p.id;
  if (WEB) return inv(true);
  if (off) return U.btn('Share', 'sendopen', { k: 'idea', id, d: day, m: 'share' }, { i: 'share' }) + U.gold('Going after all', 'planidea', { id, d: day, a: off.start, e: off.end }, { i: 'check' });   // 3.7: called off: it comes back as it was
  if (plan?.maybe) return inv() + U.gold('Going', 'rsvp', { p: plan.id, v: 'yes' }, { i: 'check' });   // 3.7: Take it off is Not going, on the line
  if (plan) return inv() + U.gold(plan.gone ? 'The outing' : 'Get ready', 'outing', { p: plan.id }, { i: 'bag' });
  // 3.14: shut, or no time left: the gold button plans the next day it works, and with none in two weeks, it's one like it that's open. Never Invite
  if (better && (sw.k === 'shut' || !v)) { const y = better.v, w = better.d === today() + 1 ? 'tomorrow' : D.sayDay(better.d, { weekday: 'long' }), bd = { id, d: better.d, a: y.s, e: y.e }; return inv(false, better.d) + (S.plans[planIdOf('idea', id, better.d)] ? U.gold('See ' + w, 'pday', { d: better.d }, { i: 'calendar' }) : U.split('Plan ' + w, y.trip ? 'plantrip' : 'planidea', bd, 'planhow', { k: 'idea', ...bd })); }
  if (!v) { const o = openLike(p, day)[0], keep = main => (main ? U.gold : U.btn)(S.ideas[id] ? 'Saved' : 'Save it', 'isave', { id }, { i: 'star' }); return o ? keep() + U.gold('See one that’s open', 'wplace', { id: o.x.id, d: day }, { i: o.x.cat.icon }) : keep(true); }
  const d = { id, d: day, a: v.s, e: v.e }, more = { k: 'idea', ...d };
  return (hard || q.k === 'n' ? U.btn(S.ideas[id] ? 'Saved' : 'Save it', 'isave', { id }, { i: 'star' }) : inv()) + U.split(hard || q.k === 'n' ? 'Plan it anyway' : 'Plan it', v.trip ? 'plantrip' : 'planidea', d, 'planhow', more);
};

// ---------- IDEAS: the road from home. Best for the day, near, quiet, open late, or by kind ----------
const IFLAGS = [['free', 'Free', 'tag'], ['inside', 'Indoors', 'house'], ['outside', 'Outdoors', 'tree'], ['tots', 'Good for little ones', 'smile'], ['kept', 'Ones you kept', 'star']];
S.isort ??= 'best'; S.imore = false; S.ishut = false;
const kindWord = k => ({ park: 'Parks', nature: 'Trails and gardens', play: 'Indoor play', museum: 'Museums', library: 'Libraries', horse: 'Horse farms', shop: 'Shops', trip: 'Day trips' })[k] ?? 'Anywhere';
const ideaList = day => {
  const F = S.iflags, min = day === today() ? clock() : 660, w = IDS.dayWeather(S.wx, day, today(), clock());
  return placesOn().filter(p => (S.icat === 'all' || p.c === S.icat) && !(p.c !== 'trip' && farP(p)) && !(F.has('free') && p.cost !== 0) && !(F.has('inside') && p.io === 'out') && !(F.has('outside') && p.io === 'in') && !(F.has('tots') && !p.tots) && !(F.has('kept') && !S.ideas[p.id]))
    .map(p => ({ p, sw: statusWords(p, day), sc: IDS.scoreOf(p, day, min, S.wx, w, null, false, !!hardP(p)), c: ideaCrowd(p, day), m: minsToPl(p), hard: !!hardP(p) })).sort((a, b) => (b.sc?.s ?? -999) - (a.sc?.s ?? -999) || a.p.n.localeCompare(b.p.n));
};
// why it's a good one that day, in a few words
const whyOf = (o, w, day) => { const k = o.sc?.why?.[0]; return k === 'wet' ? 'Dry inside' : k === 'cold' ? 'Warm inside' : k === 'hot' ? 'Cool inside' : k === 'nice' ? 'A good day to be outside' : o.c?.level === 0 ? (day === today() && o.sw.k === 'open' ? 'Quiet now' : 'Likely quiet') : ''; };
let quietAll = false;   // 3.10: when nearly every place is quiet, the count says it once, and only a busy one says so in its row
const ideaLine = (o, day, w, mode) => {
  const { p, sw, c } = o, why0 = mode === 'best' || mode === 'near' ? whyOf(o, w, day) : '', why = quietAll && /quiet/i.test(why0) ? '' : why0, busy = quietAll && c?.level >= 2 && sw.k === 'open' ? cap(CROWDSAY[c.level]) + '. ' : '', price = p.cost === 0 ? 'Free' : '', st = sw.st, till = sw.k === 'open' && st.b && !st.dusk ? 'until ' + hmB(st.b) : sw.k === 'open' && st.dusk ? 'until dark' : '', trip = little() && tripSlots(p, day);
  const say = o.hard ? U.N(/^for younger/.test(hardP(p)) ? cap(kidWord()) + ' may be past it.' : 'Too much for ' + kidWord() + ' yet.') : sw.k === 'shut' ? esc(sw.t + (sw.nx ? ', ' + sw.nx : '') + '.') : trip ? U.Z(cap(kidWord()) + ' could nap on the way.') : (why ? U.Y(why + '.') + ' ' : esc(busy)) + esc(cap([price, day === today() || sw.k !== 'open' ? (sw.k === 'later' ? 'opens at ' + hmB(st.a) : sw.k === 'unk' ? 'check its hours' : till) : st.a != null && !st.dusk ? hmB(st.a) + ' to ' + hmB(st.b) : till].filter(Boolean).join(', '))) + '.' + (p.cost ? ' ' + esc(priceOfP(p)) : '');
  return say.replace(/ \.$/, '').replace(/^\.$/, '');
};
const ideaStop = (o, day, w, mode, last) => {
  const { p, sw, c, m } = o, st = sw.st, lv = c ? c.level : 0, bars = '<span class="cbars" aria-hidden="true">' + [0, 1, 2].map(i => '<i class="' + (i <= Math.min(2, lv) ? 'on' : '') + '"></i>').join('') + '</span>';
  const t = mode === 'quiet' ? (sw.k === 'later' ? 'At ' + hmB(st.a) : day === today() ? 'Now' : esc(D.sayDay(day, { weekday: 'short' }))) : mode === 'late' ? (st.b ? D.hm(st.b).replace(':00', '') : 'Varies') : minsShort(m);
  const say = mode === 'quiet' ? esc([lv === 0 ? '' : cap(CROWDSAY[lv]) + '.', p.cost === 0 ? 'Free,' : priceOfP(p) + ',', awaySay(m) + '.'].filter(Boolean).join(' ').replace(/^(\w)/, x => x.toUpperCase())) : mode === 'late' ? esc(cap([p.cost === 0 ? 'free' : '', awaySay(m)].filter(Boolean).join(', ')) + '.') : ideaLine(o, day, w, mode);
  return { t: esc(t), i: mode === 'quiet' ? bars : 'ring', h: esc(p.n), p: say, r: U.tn(artOfP(p), '', p.id), c: 'dy rd' + (last ? ' end' : ''), open: ['idea', { id: p.id }], label: p.n + ', ' + sw.t };
};
// the sentence's words, on its map too (map.js): where, free, and when
const isayOf = day => { const F = S.iflags, t = today(), c = clock(), w = S.icat !== 'all' ? kindWord(S.icat) : F.has('kept') ? 'Places you kept' : F.has('inside') ? 'Anywhere indoors' : F.has('outside') ? 'Anywhere outside' : F.has('free') ? 'Anywhere free' : 'Anywhere'; return [w, F.has('free') && w !== 'Anywhere free' ? ', free,' : '', day === t ? (c < 660 ? 'this morning' : c < 1020 ? 'this afternoon' : 'tonight') : day === t + 1 ? 'tomorrow' : D.sayDay(day, { weekday: 'long' })]; };
const ideasView = () => {
  if (S.imap) mapClose();   // 3.2: back on Ideas, its map (map.js) is closed, whichever way he came back
  const t = today(), day = ideaDay(), c = clock(), w = IDS.dayWeather(S.wx, day, t, c), F = S.iflags, all = ideaList(day), ok = all.filter(o => o.sw.k !== 'shut' && !o.hard), shut = all.filter(o => o.sw.k === 'shut'), hard = all.filter(o => o.sw.k !== 'shut' && o.hard), mode = S.isort;
  const young = hard.filter(o => /^for younger/.test(hardP(o.p))), older = hard.filter(o => !young.includes(o));   // 3.2: what he's past isn't "when he's older"
  const sky = skyNow(day), H = 250, quietN = ok.filter(o => o.c?.level === 0 && (day !== t || o.sw.k === 'open')).length;
  // the sentence: where, when and for whom, each a tap
  const [whereW, freeW, whenW] = isayOf(day);
  const head = '<div class="hh"><h1>Ideas</h1><p class="isay">' + U.a(esc(whereW), 'iwhere') + freeW + ' open ' + U.a(esc(whenW), 'iwhen') + ' for ' + U.a(F.has('tots') ? 'little ones' : allSay(), 'iflag', { k: 'tots' }, '', 'Only the ones that are good for little ones: ' + (F.has('tots') ? 'on' : 'off')) + '</p></div>', btns = U.top([U.help(), WEB ? '' : U.rb('map', 'ideamap', null, 'These on a map')]);
  const kid = little(), [n0, n1] = NAP(day), LM = m => Math.log(Math.max(5, Math.min(75, m)) / 5) / Math.log(15) * 100;
  let G;
  if (mode === 'late') { const cl = [...new Set(ok.map(o => o.sw.st.b).filter(b => b > 960))].sort((a, b) => a - b), last = cl.at(-1) ?? 1260, end = Math.max(1200, last); G = { scale: [540, end], S: kid ? [[n0, n1, 'nap']] : [], pts: cl.slice(0, 9).map(b => [b, 'ink']), marks: [[540, D.hm(540).replace(':00', ''), 'l'], ...(kid ? [[(n0 + n1) / 2, 'Nap', 'c', 'z', 5]] : []), ...(cl.length ? [[cl[0], hm0(cl[0]), 'c', '', 3], [last, D.hm(last).replace(':00', ''), 'r', '', 4]] : [])] }; }
  else if (mode === 'quiet') { const S1 = [], inn = ok.filter(o => o.sw.st.a != null).slice(0, 24), g = groundOf(day), q = h => { const L = inn.filter(o => o.sw.st.a <= h && o.sw.st.b > h + 30); return L.length >= 4 && L.filter(o => IDS.crowdOf(o.p, day, h + 30, S.wx).level === 0).length / L.length >= .6; }; let a = null; for (let m = Math.max(480, day === t ? Math.floor(c / 60) * 60 : 480); m <= 1140; m += 60) { const on = m < 1140 && q(m); if (on && a == null) a = m; if (!on && a != null) { S1.push([Math.max(a, day === t ? c : 0), m, 'yes']); a = null; } } G = { S: [...g.S.filter(x => x[2] === 'nap'), ...S1], at: g.at, marks: [...S1.slice(0, 2).map(([a1, b1], i) => [(a1 + b1) / 2, i ? 'Quiet again' : 'Quiet', 'c', 'y', 6 - i]), ...(kid ? [[(n0 + n1) / 2, 'Nap', 'c', 'z', 4]] : [])] }; }
  else { const ms = [...new Set((mode === 'kind' ? all : ok).map(o => o.m))].sort((a, b) => a - b), pts = ms.filter((m, i) => !i || LM(m) - LM(ms[i - 1]) > 4).slice(0, 12), lab = pts.filter((m, i) => i === 0 || i === pts.length - 1 || [15, 20, 25, 30].includes(m)); G = { scale: [0, 100], pts: pts.map(m => [LM(m), 'ink']), marks: lab.map((m, i) => [LM(m), i === 0 || i === lab.length - 1 ? minsShort(m) : String(m), i === lab.length - 1 && i ? 'r' : 'c', '', i === 0 ? 5 : i === lab.length - 1 ? 4 : 2]) }; }
  let h = ground({ H, inner: paintedSky({ phase: sky.phase, kind: sky.kind, day, H }), veil: 'pt', ...G, head: btns + head }) + '<div class="in" style="margin-top:8px">' + U.seg([['best', 'Best'], ['near', 'Near'], ['quiet', 'Quiet'], ['late', 'Late'], ['kind', 'Kind']], mode, 'isort', { key: 'k', label: 'Sort the places' });
  const nm = (n, w0) => cap(plur(n, w0));
  if (mode === 'kind') {
    const K = IDS.CATS.map(k => ({ k, L: all.filter(o => o.p.c === k.k), on: ok.filter(o => o.p.c === k.k).length })).filter(o => o.L.length).sort((a, b) => Math.max(...b.L.map(o => o.sc?.s ?? -999)) - Math.max(...a.L.map(o => o.sc?.s ?? -999)));
    h += '<p class="s" style="margin-top:18px">' + U.B(cap(nw(all.length)) + ' places,') + ' and ' + nw(ok.length) + ' work ' + esc(whenW) + '.</p><div class="tls" style="margin-top:20px">' + K.map(({ k, L, on }) => '<button' + U.act('ikind', { k: k.k }) + '><span class="tl">' + U.pic(({ park: 'park', nature: 'nature', play: 'play', museum: 'museum', library: 'storytime', horse: 'horse', shop: 'shop', trip: 'trip' })[k.k] ?? 'family', '', {}) + '</span><h3>' + esc(kindWord(k.k)) + '</h3><p>' + esc(cap(nw(L.length)) + (on === L.length ? ', all open' : on ? ', ' + nw(on) + ' open' : ', none open')) + '</p></button>').join('') + '</div></div>';
  } else {
    const L = mode === 'near' ? [...ok].sort((a, b) => a.m - b.m) : mode === 'quiet' ? ok.filter(o => o.c).sort((a, b) => (a.sw.k === 'later') - (b.sw.k === 'later') || a.c.level - b.c.level || a.m - b.m) : mode === 'late' ? ok.filter(o => o.sw.st.b).sort((a, b) => b.sw.st.b - a.sw.st.b || a.m - b.m) : ok, max = S.imore ? 99 : 8;
    // best: three different kinds first, the way the picks are
    const top3 = []; if (mode === 'best') for (const o of L) { if (top3.length < 3 && o.sc && !top3.some(x => x.p.c === o.p.c)) top3.push(o); } const LL = mode === 'best' ? [...top3, ...L.filter(o => !top3.includes(o))] : L;
    quietAll = (mode === 'best' || mode === 'near') && LL.length > 4 && (V => V.filter(o => /quiet/i.test(whyOf(o, w, day))).length >= V.length * .7)(LL.slice(0, max));
    const lead1 = !L.length ? '' : mode === 'late' ? U.B('The last to close come first.') + (kid ? ' Bedtime’s at ' + hmB(BED()) + '.' : '') : mode === 'quiet' ? U.B((quietN ? cap(nw(quietN)) + (quietN === 1 ? ' is' : ' are') : 'None are') + ' ' + (day === t ? 'quiet now.' : 'likely quiet.')) + ' It’s a guess from the day and the hour.' : mode === 'near' ? U.B(nm(ok.length, 'place') + ',') + ' from ' + esc(homeName() || 'downtown') + ' out.' + (quietAll ? ' ' + U.Y('Most are quiet' + (day === t ? ' now.' : ', likely.')) : '') + (homeName() ? '' : ' ' + U.a('Say where home is', 'homeset')) : U.B(nm(ok.length, 'place') + ',') + ' the best ' + (day === t ? 'for right now' : 'for that day') + ' first' + (w?.wet ? ': it’s wet out.' : w?.cold ? ': it’s cold out.' : w?.hot ? ': it’s hot out.' : '.') + (quietAll ? ' ' + U.Y('Most are quiet' + (day === t ? ' now.' : ', likely.')) : '');
    h += (lead1 ? '<p class="s" style="margin-top:18px">' + lead1 + '</p>' : '') + '</div>';
    if (!L.length) h += '<div class="in" style="margin-top:36px"><h2>Nothing fits all of that</h2><p class="s" style="margin-top:6px">' + (shut.length ? cap(plur(shut.length, 'place')) + (shut.length === 1 ? ' is' : ' are') + ' closed ' + esc(whenW) + '.' : 'Try anywhere, or another day.') + '</p><div class="acts" style="margin-top:18px">' + U.sm('Start over', 'ireset') + '</div></div>';
    else { const V = LL.slice(0, max); h += '<div style="margin-top:22px">' + U.line(V.map((o, i) => ideaStop(o, day, w, mode, i === V.length - 1))) + '</div>'; }
    const chipsL = [LL.length > max ? U.ch(LL.length - max + ' more', 'imore') : '', older.length ? U.ch('When ' + esc(kidName() || 'they') + '’' + (kidName() ? 's' : 're') + ' older', 'ihard', null, { n: older.length, on: !!S.ihard }) : '', young.length ? U.ch('For younger ones', 'iyoung', null, { n: young.length, on: !!S.iyoung }) : '', shut.length ? U.ch('Closed ' + esc(day === t ? 'now' : 'then'), 'ishut', null, { n: shut.length, on: S.ishut }) : ''];
    if (chipsL.some(Boolean)) h += '<div class="in" style="margin-top:28px">' + U.chs(chipsL) + '</div>';
    const under = [...(S.ihard ? older : []), ...(S.iyoung ? young : []), ...(S.ishut ? shut : [])]; if (under.length) h += '<div style="margin-top:28px">' + U.line(under.map((o, i) => ideaStop(o, day, w, 'near', i === under.length - 1))) + '</div>';
  }
  return U.page(h, { art: 'day' });
};
PANELS.iwhere = () => { const F = S.iflags, n = k => placesOn().filter(p => p.c === k && !(k !== 'trip' && farP(p))).length; return U.hd('Where to?', S.icat !== 'all' || F.size ? '<button' + U.act('ireset') + '>Clear</button>' : '') + U.chs([U.ch('Anywhere', 'icat', { k: 'all' }, { on: S.icat === 'all' }), ...IDS.CATS.map(k => U.ch(esc(kindWord(k.k)), 'icat', { k: k.k }, { on: S.icat === k.k, n: n(k.k) }))]) + '<p class="lab">And only</p>' + U.chs(IFLAGS.filter(([k]) => !(k === 'kept' && !Object.keys(S.ideas).length)).map(([k, l, i]) => U.ch(l, 'iflag', { k }, { on: F.has(k), i }))) + '<div class="foot">' + U.gold('Show ' + plur(ideaList(ideaDay()).filter(o => o.sw.k !== 'shut' && !o.hard).length, 'place'), 'pnlx') + '</div>'; };
PANELS.iwhen = () => { const t = today(), day = ideaDay(); return U.hd('Which day?') + U.rows(Array.from({ length: 8 }, (_, i) => t + i).map(d => { const x = D.wxDay(S.wx, d), g = x ? D.dayStory(S.wx, d, t, clock())?.glyph ?? D.skyOf(x.code) : ''; return '<button class="row" style="min-height:44px"' + U.act('iday', { d }) + ' aria-pressed="' + (d === day) + '">' + (g ? I.sky(g) : ic('calendar')) + '<div><h3>' + esc(d === t ? 'Today' : d === t + 1 ? 'Tomorrow' : longDay(d)) + '</h3></div><div class="v">' + esc([isWork(d) && !WEB ? herOr('She') + ' works' : '', x ? deg(x.hi) : ''].filter(Boolean).join(', ')) + '</div>' + (d === day ? ic('check') : '<span style="width:20px"></span>') + '</button>'; }), 'tight'); };
// where home is: an area of town, never an address, so "minutes away" starts from there. It stays on the phone
PANELS.homeset = () => U.hd('Where’s home?', S.prefs.home ? '<button' + U.act('homepick', { k: '' }) + '>Clear</button>' : '') + '<p class="s" style="margin-top:-10px">Just the part of town. It’s for the minutes to everything, and it never leaves the phone.</p><div style="margin-top:18px">' + U.chs(HOMES.map(([k, n]) => U.ch(esc(n), 'homepick', { k }, { on: S.prefs.home === k }))) + '</div>' + closeRow();
const PLACE_ACTS = {
  tripk: b => { S.tripk = b.dataset.k; paintSheet(); },
  pday: b => { S.iday = +b.dataset.d; paintSheet(true); PANEL.scrollTo({ top: 0, behavior: still() ? 'auto' : 'smooth' }); },
  isort: b => { S.isort = b.dataset.k; S.imore = false; paint(); }, ikind: b => { S.icat = b.dataset.k; S.isort = 'best'; S.imore = false; paint(); scrollTo(0, 0); },
  icat: b => { S.icat = b.dataset.k; S.imore = false; paint(); }, iflag: b => { const k = b.dataset.k; S.iflags.has(k) ? S.iflags.delete(k) : S.iflags.add(k); if (k === 'inside') S.iflags.delete('outside'); if (k === 'outside') S.iflags.delete('inside'); paint(); }, ireset: () => { S.icat = 'all'; S.iflags.clear(); paint(); },
  iday: b => { S.iday = +b.dataset.d; closePnl(); paint(); },
  iwhere: () => openPnl('iwhere'), iwhen: () => openPnl('iwhen'), imore: () => { S.imore = true; paint(); }, ihard: () => { S.ihard = !S.ihard; paint(); }, iyoung: () => { S.iyoung = !S.iyoung; paint(); }, ishut: () => { S.ishut = !S.ishut; paint(); },
  homeset: () => openPnl('homeset'), homepick: b => { if (b.dataset.k) S.prefs.home = b.dataset.k; else delete S.prefs.home; closePnl(); toast(b.dataset.k ? 'Minutes are from ' + homeName() + ' now' : 'Minutes are from downtown again'); optKept('home'); },   // 3.2: kept like any option: in "You changed these last", and everything new
  isave: b => { const id = b.dataset.id, was = S.ideas[id]; if (was) delete S.ideas[id]; else S.ideas[id] = now(); store.set('ideas', S.ideas); if (was) toast('Removed from Saved', 'Undo', () => { S.ideas[id] = was; store.set('ideas', S.ideas); paint(); }); else toast('Saved. It’s in Our week'); paint(); },
  idea: b => { remember(); openIdea(b.dataset.id); }, idir: b => { const p = ideaById(b.dataset.id); if (!p) return; navTo(IDS.whereOf(p, ideaDay()).a); },
  iev: b => { remember(); const from = S.idea; openSheet(b.dataset.id); S.fromIdea = from; },
};
