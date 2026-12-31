'use strict';
// Lexington Family Events 3.0: outing day. One line from packing to the nap, with the step you're on lit, and the way there, in and home on it.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).
// OUTING DAY (1.13): a plan's day, one step at a time: pack, get ready, go, there, and after (two taps)
// Drive minutes from Lexington for an event in another town (a place has its own). Leave by = start − drive − 10 (a little one into the car)
// − parking: the time to park and the walk past the first 3 minutes (3.6, accessOf in tix.js), the same before it's planned and after
const TOWNMIN = { Georgetown: 25, Versailles: 25, Nicholasville: 25, Winchester: 25, Midway: 25, Paris: 30, Wilmore: 30, Frankfort: 35, Richmond: 35, Lawrenceburg: 35, 'Mount Sterling': 40, Cynthiana: 40, Berea: 45, Danville: 45, Harrodsburg: 45, Shelbyville: 50, Louisville: 80, Cincinnati: 90 };
const minsOf = s => { const h = /(\d+)\s*hr/.exec(s || ''), m = /(\d+)\s*min/.exec(s || ''); return h || m ? (h ? +h[1] * 60 : 0) + (m ? +m[1] : 0) : null; };
const srcOf = pl => pl.src === 'ev' ? { r: find(pl.ref) } : pl.src === 'idea' ? { p: ideaById(pl.ref) } : {};
const driveOf = pl => { const o = srcOf(pl); if (pl.home) return 0; const at = !o.p && !o.r && pl.place ? geoOf(ownAt(pl.place)) : null; return o.p ? minsToPl(o.p) : o.r ? minsToEv(o.r) : at ? minsFrom(at) : 20; };   // 3.0: the same minutes before and after it's planned
const leaveOf = pl => pl.start >= 0 && !pl.home ? Math.floor((pl.start - driveOf(pl) - 10 - accessOf({ pl }).extra) / 5) * 5 : null;
const endOf = pl => pl.end > pl.start ? pl.end : pl.start >= 0 ? pl.start + 90 : 1080;
const homeOf = pl => Math.ceil((endOf(pl) + accessOf({ pl }).back + driveOf(pl)) / 5) * 5;   // 3.6: home again, with the walk back to the car
const outingNow = () => { const t = today(), c = clock(); return plansOn(t).find(p => !p.maybe && !p.st?.done && !p.left && endOf(p) > c) ?? null; };   // 2.0: a penciled-in maybe isn't an outing yet   // 1.17: once he has left, it's over for him
const rateKey = pl => { const o = srcOf(pl); return o.p ? 'i|' + o.p.id : o.r ? D.seriesOf(o.r) : pl.src === 'ev' ? 'p|' + D.keyOf(pl.title) : null; };
// after an outing (today once it's over, or the three days before): how was it? Invitations aren't asked about
const toRate = () => Object.values(S.plans).filter(p => p.left && p.score == null && !p.st?.done && p.src !== 'invite' && p.day >= today() - 3).sort((a, b) => b.left - a.left)[0] ?? null;   // 1.17: only once he has left it
const outdoorPlan = pl => { const o = srcOf(pl); return o.p ? o.p.io === 'out' || ['park', 'nature', 'horse'].includes(o.p.c) : o.r ? D.isOutdoor(o.r, aboutOf(o.r)) : false; };
const rainLikely = pl => { const w = IDS.dayWeather(S.wx, pl.day, today(), clock()); return !!w && (w.wet || (w.x?.p ?? 0) >= 50); };
// the packing list: from the kind of outing, the weather, and a little one's needs
const packOf = pl => {
  const o = srcOf(pl), w = IDS.dayWeather(S.wx, pl.day, today(), clock()), out = outdoorPlan(pl), L = [], add = (k, t, i) => L.push({ k, t, i });
  const cat = o.p?.c ?? '', words = (o.p ? o.p.n + ' ' + (o.p.what ?? '') : o.r ? o.r.title + ' ' + (aboutOf(o.r)?.text ?? '') : pl.title).toLowerCase();
  if (little()) { add('diapers', 'Diapers and wipes', 'bag'); add('clothes', 'A change of clothes', 'shirt'); }
  add('snacks', 'Snacks and water', 'drop');
  if (little()) add('toy', 'A favorite toy or book', 'smile');
  if (w?.wet || (w?.x?.p ?? 0) >= 40) add('rain', 'Rain jackets or an umbrella', 'umbrella');
  if (w?.x && w.x.hi <= 7) add('warm', 'Coats, hats and mittens', 'snow');
  if (w?.x && w.x.hi >= 27 && out) add('sun', 'Sun hats and sunscreen', 'sun');
  if (out && little()) add('stroller', 'Stroller or carrier', 'walk');
  if ((o.r && !o.r.free) || (o.p && o.p.cost && !/^free/i.test(o.p.cost))) add('pay', TIXON && tixOf(pl.id).length ? 'A way to pay, for extras' : 'Tickets, or a way to pay', 'ticket');   // 2.12: the tickets are in the app
  if (cat === 'library' || o.r?.src === 'L') add('card', 'Library card', 'book');
  if (/splash|spray|pool|water play|swim/.test(words) && (w?.x?.hi ?? 0) >= 22) add('swim', 'Swimsuits and a towel', 'drop');
  if (cat === 'play' || /trampoline|indoor play|play ?place/.test(words)) add('socks', 'Socks for the play area', 'shirt');
  if (/farm|zoo|animal|petting|pony/.test(words) || cat === 'horse') add('hands', 'Hand wipes', 'drop');
  if (pl.src === 'invite' && !pl.me) add('gift', 'The gift', 'gift');
  if (TIXON && tixOf(pl.id).length) add('charge', 'The phone charged: your tickets are on it', 'phone');   // 2.12: the pros' first rule
  for (const x of pl.packX ?? []) add(x.k, x.t, 'bag');   // 3.0: what he added himself
  return L;
};
const rate = (pl, liked) => { const k = rateKey(pl); if (k) { S.history[k] = { ...(S.history[k] ?? {}), liked, at: pl.day, title: pl.title }; store.set('history', S.history); } pl.rated = liked ? 1 : 0; if (!liked) pl.st = { ...pl.st, done: true }; savePlans(); };
const again = (pl, yes) => { const k = rateKey(pl); if (k && S.history[k]) { S.history[k].again = yes; store.set('history', S.history); } pl.again = yes; pl.st = { ...pl.st, done: true }; savePlans(); };
// a Loved it, Fine or Not yet tapped on How was it?'s notification, with the app closed: answered, so it isn't asked again
const takeRates = () => { try { const q = JSON.parse(A?.takeRates?.() ?? 'null'); if (!Array.isArray(q) || !q.length) return; for (const x of q) { const pl = S.plans[x?.p]; if (!pl || pl.rated != null) continue; const sc = [4, 7, 9][x.v] ?? 7; pl.score = sc; pl.st = { ...pl.st, done: true }; rate(pl, x.v >= 1); const k = rateKey(pl); if (k) { S.history[k] = { ...S.history[k], kid: ['not', 'fine', 'loved'][x.v] ?? 'fine', score: sc }; store.set('history', S.history); } } } catch (e) { console.log('rates: ' + e.message); } };
// last year's liked outings, back as traditions in the check-in
const traditions = () => {
  const t = today(), out = [];
  for (const [k, h] of Object.entries(S.history)) {
    if (!h?.liked || h.again === false || t - h.at < 350 || t - h.at > 380) continue;
    if (k.startsWith('i|')) { const p = ideaById(k.slice(2)); if (p) out.push({ p, title: p.n }); continue; }
    const r = S.events.find(r => r.day >= t && r.day <= t + 21 && !r.deal && D.seriesOf(r) === k); if (r) out.push({ r, title: r.title });
  }
  return out.slice(0, 2);
};

// 2.0 (batch 2): the outing on one screen. The heading counts down to leaving, the steps have their times and their if-thens
// (rule 4: the app remembers), "10 min late" moves it all, and We're leaving opens directions. Packing, tickets, notes and How was it stay
const goesTo = pl => { const o = srcOf(pl); return o.r ? whereTo(o.r) : o.p ? IDS.whereOf(o.p, pl.day)?.a || '' : pl.place || ''; };   // where Directions goes: '' for something with no place yet
// 3.5: leave at another time. An event keeps its start, so leaving earlier or later only moves when you get there; a place moves with its
// plan, as "10 min late" always did. 3.6: the time he picks is his (pl.leave, minutes of the day): parking, a new lot or a new drive time never
// move it, and Reset gives back the app's own. pl.late stays in step for 2.13.2, which knows only that: his time less 2.13.2's own (its drive
// was the town's minutes, or 20). Moved there, pl.late no longer matches pl.leave, and 2.13.2's time wins. All that reads leaveAt follows
const lv213 = pl => { const o = srcOf(pl); return Math.floor((pl.start - (o.p ? minsOf(o.p.drive) ?? 20 : o.r?.town ? TOWNMIN[o.r.town] ?? 45 : 20) - 10) / 5) * 5; };
const lvOwn = pl => (pl.leave == null || !(pl.start >= 0) ? null : (pl.late ?? 0) === pl.leave - lv213(pl) ? pl.leave : lv213(pl) + (pl.late ?? 0));
const lvStep = pl => { const d = pl.leave - lv213(pl); if (d) pl.late = d; else delete pl.late; };
const leaveAt = pl => { const lv = leaveOf(pl); return lv == null ? null : lvOwn(pl) ?? lv + (pl.late ?? 0); };
const lvLate = pl => { const lv = leaveOf(pl); return lv == null ? 0 : leaveAt(pl) - lv; };   // how much later than the app's own time (below 0: earlier)
const setLeave = (pl, m) => {
  const was = leaveAt(pl); m = Math.round(m / 5) * 5; if (was == null || pl.gone || m === was || m < 0 || m > 1435) return 0; const d = m - was;
  if (pl.src === 'idea') { const e = endOf(pl); pl.start += d; pl.end = e + d; }
  pl.leave = m; lvStep(pl); delete pl.lotMv;
  reCal(pl); savePlans(); return d;
};
const lvKeep = pl => ({ start: pl.start, end: pl.end, late: pl.late, leave: pl.leave, lotMv: pl.lotMv });
const lvBack = (pl, o) => { pl.start = o.start; pl.end = o.end; for (const k of ['late', 'leave', 'lotMv']) if (o[k] != null) pl[k] = o[k]; else delete pl[k]; reCal(pl); savePlans(); paint(); };
const lvUsual = pl => { const o = lvKeep(pl); delete pl.leave; delete pl.late; delete pl.lotMv; reCal(pl); savePlans(); paint(); toast('Leave at ' + D.hm(leaveAt(pl)) + ', the app’s own time', 'Undo', () => lvBack(pl, o)); };
const lvCommit = (pl, m) => { const o = lvKeep(pl); if (!setLeave(pl, m)) return; paint(); toast('Leave at ' + D.hm(leaveAt(pl)), 'Undo', () => lvBack(pl, o)); };
// what leaving at m means: for an event, when you get there against its start; for a place, the visit it moves, against the nap and bed
const lvSay = (pl, m) => {
  const dr = driveOf(pl), d = m - leaveAt(pl), ax = accessOf({ pl }), pk = ax.lot ? ax.park + ax.walk : 0;   // 3.6: there means at the door: parked, and walked in
  if (pl.src !== 'idea') { const at = m + dr + pk, gap = pl.start - at; return 'There at ' + hmB(at) + ', ' + (gap >= 10 ? durSay(gap) + ' before it starts.' : gap >= 0 ? 'right before it starts.' : durSay(-gap) + ' after it starts.'); }
  const s = pl.start + d, e = endOf(pl) + d, home = e + dr, kid = little(), [n0, n1] = kid ? NAP(pl.day) : [0, 0];
  return 'There ' + span0(s, e) + (!kid ? '.' : home <= n0 ? ', home before the nap.' : s >= n1 && home <= BED() ? ', after the nap.' : home > BED() ? '. Home after bedtime.' : '. It runs into the nap.');
};
const thereBy = pl => pl.start + (pl.src === 'idea' ? 0 : lvLate(pl));   // a place moves with its plan; an event's start stays, so it's when you get there
const openOuting = id => { const pl = S.plans[id]; if (!pl) return; S.out = { id }; openPage('outing'); };
const coldFor = pl => { const w = IDS.dayWeather(S.wx, pl.day, today(), clock()); return !!w?.x && w.x.hi <= 7; };
// the steps: when, then what. Times come from leaving; the if-thens come from the kind of outing, the nap, the weather and a little one
const outSteps = pl => {
  const lv = leaveAt(pl), L = [], kid = S.prefs.kid?.name || 'the little one', o = srcOf(pl), drive = !!(o.r && (o.r.drive || D.driveThru(o.r))), pack = packOf(pl), got = new Set(pl.pack ?? []), packed = !!pack.length && pack.every(i => got.has(i.k));
  if (lv != null) {
    const tx = TIXON ? tixOf(pl.id) : [], ap = tx.find(t => t.k === 'app');
    L.push({ k: 'pack', at: lv - 30, w: 'pack: ' + pack.slice(0, 2).map(i => i.t.toLowerCase()).join(', ') + (pack.length > 2 ? ' and ' + (pack.length - 2) + ' more' : ''), done: packed });
    if (ap) L.push({ k: 'tixapp', at: lv - 15, w: 'open your tickets in ' + (ap.n || 'their app') + ' once, while you have signal, so they load', done: !!pl.steps?.tixapp });   // 2.12: a code that changes every few seconds
    L.push({ k: 'dress', at: lv - 10, w: coldFor(pl) ? 'coats, hats and shoes' : little() ? 'shoes on, a fresh diaper' : 'shoes on', done: !!pl.steps?.dress });
    L.push({ k: 'door', at: lv, w: 'out the door' + (pl.lot ? ' to ' + pl.lot.n : '') + (driveOf(pl) >= 30 ? ', about ' + driveOf(pl) + ' min in the car' : ''), done: !!pl.gone });
    if (!drive) {   // 2.12 (23 Dec): then parked, then the walk in, with the tickets coming up
      L.push({ k: 'park', at: lv + driveOf(pl), w: 'park' + (pl.lot ? ' at ' + pl.lot.n : '') + (pl.spot ? ' (' + pl.spot + ')' : ''), done: !!pl.parked });
      L.push({ k: 'walk', at: lv + driveOf(pl) + (pl.lot ? accessOf({ pl }).park : 5), w: 'walk in' + (tx.length ? ': your ' + (tx.length > 1 ? 'tickets come' : 'ticket comes') + ' up' : ''), done: !!pl.inside });
    }
  }
  const dr = driveOf(pl), [n0] = NAP(pl.day);
  if (little() && carNap() && dr >= 40 && pl.start >= 0 && Math.abs(leaveAt(pl) - n0) <= 20) L.push({ k: 'if-trip', w: 'The nap is the drive: ' + (S.prefs.kid?.name || 'the little one') + ' sleeps on the way there. Keep the car quiet, and the snacks for after.' });
  else if (little() && carNap() && dr >= 40 && pl.start >= 0 && Math.abs(endOf(pl) + 10 - n0) <= 30) L.push({ k: 'if-trip', w: 'Head home at ' + D.hm(endOf(pl)) + ': the nap is the drive home.' });
  if (little() && drive) L.push({ k: 'if-sleep', w: 'If ' + kid + ' falls asleep: keep driving the loop. Seeing it once is enough.' });
  else if (little() && pl.start >= 0 && napClash(pl.start, endOf(pl), pl.day)) L.push({ k: 'if-nap', w: 'If the nap runs late: leave anyway, ' + kid + ' can finish it in the car.' });
  if (pl.rain && outdoorPlan(pl)) L.push({ k: 'if-rain', w: 'If it rains: switch to ' + pl.rain.title + '.' });
  else if (outdoorPlan(pl) && coldFor(pl)) L.push({ k: 'if-cold', w: 'If it’s too cold: keep it short. The car is the warm-up spot.' });
  L.push({ k: 'if-much', w: 'If it’s too much: leave early. A short trip still counts.' });
  return L;
};
// ---------- THE OUTING, on one line ----------
const tick = (on, a, d, label) => '<button class="tick' + (on ? ' on' : '') + '"' + U.act(a, d) + ' aria-pressed="' + !!on + '" aria-label="' + esc(label) + '"><i>' + (on ? ic('tick') : '') + '</i></button>';
const packTick = pl => { const L = packOf(pl), got = new Set(pl.pack ?? []), own = new Set((pl.packX ?? []).map(x => x.k)); return '<div class="ck">' + L.map(i => '<button' + U.act('opack', { k: i.k }) + ' aria-pressed="' + got.has(i.k) + '" class="' + (got.has(i.k) ? 'on' : '') + '"><i>' + (got.has(i.k) ? ic('tick') : '') + '</i><span>' + esc(packShort(i)) + '</span></button>').join('') + '</div><div class="acts">' + U.sm('Add something', 'packadd', null, { i: 'add' }) + (own.size ? U.sm('Take off what you added', 'packclear') : '') + '</div>'; };
// a few words each, so two fit side by side
const PACKSHORT = { diapers: 'Diapers, wipes', clothes: 'Spare clothes', snacks: 'Snacks, water', toy: 'A toy or book', rain: 'Rain jackets', warm: 'Warm coats', sun: 'Sun hats', stroller: 'Stroller', pay: 'A way to pay', card: 'Library card', swim: 'Swim things', socks: 'Grip socks', hands: 'Hand wipes', gift: 'The gift', charge: 'Charged phone' };
const packShort = i => (i.k === 'pay' && /^Tickets/.test(i.t) ? 'Tickets' : PACKSHORT[i.k] ?? i.t);
// 3.6: parking on the plan's line. The lot the plan keeps (his pick, or the app's when it's sure of it), else the closest on the map, said as
// such; Where to park (tix.js, parkBody) has the rest
const lotOf = pl => { const c = parkPickOf({ pl: { ...pl, lot: null } }); return { c, x: pl.lot ?? null, L: c.L, first: c.close ?? null, st: c.st }; };
// 3.7: what it costs this visit, what the walk crosses, and, from the map, attended, lit after dark, covered when rain is likely
const lotSay = x => [x.walk != null ? cap(walkWords(x.walk)) + '.' : '', parkFeeSay(x), x.across ? acrossSay(x.across) + '.' : '', crossSay(x), x.sup ? 'Attended, says the map.' : '', x.dkl ? 'Lit, says the map.' : '', x.wtc ? 'Covered.' : ''].filter(Boolean).join(' ');
const lotRows = (rows, d) => '<div class="lots">' + rows.map((y, i0) => { const i = y.ix ?? i0; return '<div><div><h3>' + esc(lotName(y)) + '</h3><p>' + y.say + '</p></div>' + (!d.p ? '' : y.kept ? '<button class="btn sm no y" ' + U.act('parkpick', { ...d, i }) + ' aria-pressed="true">' + ic('check') + '<span>Going here</span></button>' : U.sm('Park here', 'parkpick', { ...d, i }, { label: 'Park at ' + lotName(y) })) + '</div>'; }).join('') + '</div>';
// everything about parking, a tap away before leaving, and on the line on the way
const parkMore = pl => parkBody({ pl });
const planWhere = pl => (pl.place && pl.src !== 'idea' && !pl.title.includes(shortPlace(pl.place)) ? shortPlace(pl.place) : '');   // where, when its name doesn't say so. A place's own is its part of town
const spotSay = pl => (pl.spot ? '“' + esc(pl.spot) + '”' : '');
const outingView = () => {
  const pl = S.out && S.plans[S.out.id]; if (!pl) return U.plain('Outing', '', { say: 'This outing isn’t planned any more.', l: 'x' });
  const t = today(), isT = pl.day === t, c = clock(), lv = leaveAt(pl), by = pl.start >= 0 ? thereBy(pl) : null, end = endOf(pl), o = srcOf(pl), dr = driveOf(pl), car = !!(o.r && (o.r.drive || D.driveThru(o.r))), kid = little(), nm = kidName() || 'the little one', art = artOfPlan(pl), pid = pl.id, where = isT ? planWhere(pl) : '';
  const phase = isT && c >= end || pl.left ? 'done' : !isT || !pl.gone ? 'before' : car ? 'in' : !pl.parked ? 'drive' : !pl.inside ? 'parked' : 'in', pack = packOf(pl), got = pack.filter(i => (pl.pack ?? []).includes(i.k)).length, left = pack.length - got, tx = TIXON ? tixOf(pid) : [], need = TIXON && !tx.length && tixNeed(pl) && !pl.tixNo, ap = tx.find(x => x.k === 'app'), dressAt = lv == null ? -1 : lv - 10, cold = coldFor(pl), lot = !WEB && !car ? lotOf(pl) : {}, ax = !WEB && !car ? accessOf({ pl }) : { lot: null, walk: 0, park: 0 }, hm = pl.start < 0 ? null : homeOf(pl), [n0] = NAP(pl.day), to = goesTo(pl);
  if (!WEB && !car && phase !== 'done' && (lot.st === 'look' || lot.st === 'old' || lot.st === 'place')) parkLoad({ pl });
  const dress = cold ? 'Coats, hats and shoes' : kid ? 'Shoes on, a fresh diaper' : 'Shoes on', inMin = m => 'In ' + (m < 20 ? plur(m, 'minute') : durSay(m)) + '.', live = phase === 'before' && isT && lv != null && c < lv + 1;
  // what it says at the top
  let h, say;
  if (phase === 'done') { h = pl.left || c >= end ? 'All done' : ''; say = pl.score != null ? U.B('You gave it ' + pl.score + ' of 10.') + ' The picks learn from it.' : 'However it went, going counts.'; }
  else if (phase === 'before') {
    h = !isT ? (lv != null ? 'Leave at ' + hmS(lv) : 'Any time') : lv == null ? 'Any time today' : live ? leaveHead(D.msOf(t, lv)) : 'Time to leave';
    const p1 = !left ? U.Y('Everything’s packed.') : got ? 'You’ve packed ' + nw(got) + ' of ' + nw(pack.length) + ' things.' : U.N(cap(plur(left, 'thing'))) + ' to pack.', nx = isT && lv != null ? (dressAt > c && !pl.steps?.dress ? U.B((cold ? 'Coats are' : 'Shoes are') + ' next,') + ' at ' + hm0(dressAt) + '.' : c < lv ? 'Then out the door.' : 'You’d be there by ' + U.B(hmS(Math.max(by, c + dr))) + '.') : isT ? 'Go when it suits the nap.' : esc(dayAtSay(pl.day) + (to ? ', ' + (dr >= 55 ? durNum(dr) : dr + ' minutes') + ' away.' : '.'));
    const lt = pl.src === 'idea' ? 0 : lvLate(pl);
    say = (isT ? p1 + ' ' + nx : nx + ' ' + p1) + (pl.lotMv && pl.leave == null && lv != null ? ' ' + U.N('Parking moved it') + esc(' from ' + hmS(pl.lotMv.was) + '.') : lt > 0 ? ' Moved ' + lt + ' minutes.' : lt < 0 ? ' Moved ' + -lt + ' minutes earlier.' : '');
  } else if (phase === 'drive') { const lm = pl.gone ? D.clockOf(pl.gone) - lv : 0; h = 'There by ' + hmS(Math.max(c + 1, D.clockOf(pl.gone) + dr)); say = (lm <= 5 ? U.Y('You left on time.') : 'You left ' + durSay(lm) + ' late, and that’s fine.') + (pl.lot ? ' Park at ' + esc(pl.lot.n) + (pl.lot.walk > 1 ? ', ' + esc(walkWords(pl.lot.walk)) + ' from the door.' : '.') : ''); }
  else if (phase === 'parked') { const m = by - c; h = m > 1 ? 'Starts in ' + (m < 20 ? m + ' minutes' : durSay(m)) : 'It’s starting now'; say = (m > 1 ? U.Y('You’re early.') : 'Walk in when you’re ready.') + (pl.lot?.walk > 1 ? ' It’s ' + esc(walkWords(pl.lot.walk)) + ' to the door.' : tx.length ? ' Your tickets are ready.' : ' Take your time.'); }
  else { h = hm != null ? 'Home by ' + hmS(hm) : 'You’re out'; say = 'It ends at ' + hmS(end) + '. ' + U.B('Leaving early is fine,') + ' and a short trip still counts.'; }
  // the line
  const L = [], put = (at, s) => L.push({ at, ...s }), tixP = tx.length ? U.a(cap(plur(tx.length, 'ticket')) + ',', 'tixin', { p: pid }) + (phase === 'before' ? ' saved here.' : ' ready to show.') : need ? U.a('No tickets saved yet', 'tix', { p: pid }) + '.' : '';
  const crowdW = o.r ? CROWDSAY[crowd(o.r).level] : o.p && pl.start >= 0 ? CROWDSAY[IDS.crowdOf(o.p, pl.day, pl.start, S.wx).level] : '', actW = o.r ? ACTSAY[D.actOf(o.r, aboutOf(o.r)).n] : o.p?.act ? ACTSAY[o.p.act[0]] : '', facts = [actW, crowdW].filter(Boolean).join(', ');
  const B = WEB ? null : planB(pl), wet = pl.rain && outdoorPlan(pl) && rainLikely(pl);
  if (phase === 'before' && (wet || B?.swaps?.length)) put(-20, { t: U.N('Plan B'), i: B?.k === 'cold' ? 'snow' : 'umbrella', h: U.N(esc(B?.why ?? 'Rain is likely')), p: 'Indoors, at the same time. Nothing lost.', c: 'far', x: '<div class="lots">' + [...(pl.rain ? ['<div><div><h3>' + esc(pl.rain.title) + '</h3><p>Your backup</p></div>' + U.sm('Switch', 'oswitch', { p: pid }) + '</div>'] : []), ...(B?.swaps ?? []).filter(x => x.title !== pl.rain?.title).slice(0, 2).map(x => '<div><div><h3>' + esc(x.title) + '</h3><p>' + esc(x.k === 'ev' ? cap(hmS(x.at)) : cap(span0(B.a, B.e))) + '</p></div>' + U.sm('Switch', 'bswap', { p: pid, k: x.k, id: x.id }, { label: 'Switch to ' + x.title }) + '</div>')].join('') + '</div>' });
  if (phase === 'before') {
    const first = isT ? (left ? U.N('Now') : 'Done') : pl.day - 1 === t ? 'Tonight' : esc(wdShort(pl.day - 1));
    put(-10, { t: first, t2: !isT && pl.day - 1 !== t ? 'evening' : '', i: left ? (isT ? 'dot' : 'bag') : 'check', h: left ? (isT ? U.N('Pack') : 'Pack') : 'Packed', x: packTick(pl), c: '' });
    if (lv != null) {
      if (ap) put(lv - 15, { t: hm0(lv - 15), i: 'phone', h: 'Open your tickets', p: 'In ' + esc(ap.n || 'their app') + ', once, so they load while you have signal.', r: tick(pl.steps?.tixapp, 'ostep', { k: 'tixapp' }, 'Opened your tickets'), c: pl.steps?.tixapp ? 'past' : '' });
      put(dressAt, { t: hm0(dressAt), i: 'smile', h: dress, p: car && kid ? 'Pajamas are fine.' : isT && dressAt > c ? esc(inMin(dressAt - c)) : '', r: tick(pl.steps?.dress, 'ostep', { k: 'dress' }, dress), c: pl.steps?.dress ? 'past' : '' });
      put(lv, { t: '<u class="lvu">' + hm0(lv) + '</u>', open: ['oleave', { p: pid }], label: 'Leave at ' + D.hm(lv) + '. Change it', i: 'car', h: 'Leave home', hold: ['home'], p: !to ? 'That allows ' + dr + ' minutes. ' + (pl.src === 'invite' ? U.a('Add where it is', 'invedit', { p: pid }) : '') : esc(cap((dr >= 55 ? durNum(dr) : dr + ' minutes') + '’ drive.').replace(/min’ drive/, 'min drive').replace(/h’ drive/, 'h drive')) + (kid && dr >= 40 && Math.abs(lv - n0) <= 20 ? ' ' + U.Z('The nap is the drive.') + ' Keep the car quiet.' : kid && pl.start >= 0 && !car && napClash(pl.start, end, pl.day) ? ' If the nap runs late, leave anyway. ' + esc(cap(nm)) + ' can finish it in the car.' : '') });
      if (!car && !WEB && to) { put(lv + dr, parkStopOf({ pl }, lv + dr)); if (ax.lot && ax.walk > 1) put(lv + dr + ax.park, { t: hm0(lv + dr + ax.park), i: 'walk', h: 'Walk in', p: esc(cap(durSay(ax.walk)) + ' to the door' + (little() ? ', at ' + nm + '’s pace.' : '.')) }); }   // 3.6: Leave home, Park, Walk in
    }
  } else {
    if (pl.gone && phase !== 'done') put(D.clockOf(pl.gone), { t: hm0(D.clockOf(pl.gone)), i: 'check', h: 'Left home', c: 'past' });
    if (phase === 'drive') { const to = Math.max(1, D.clockOf(pl.gone) + dr - c); put(c, { t: 'Now', i: 'here', h: 'On the way', p: esc(cap(plur(to, 'minute')) + ' to go.') }); put(Math.max(c + 1, D.clockOf(pl.gone) + dr), { t: hm0(Math.max(c + 1, D.clockOf(pl.gone) + dr)), i: 'parking', h: 'Where to park', x: '<div style="margin-top:6px">' + parkMore(pl) + '</div>' }); }
    if (pl.parked && !car && phase !== 'done') put(D.clockOf(pl.parked), { t: hm0(D.clockOf(pl.parked)), i: phase === 'parked' ? 'parking' : 'check', h: 'Parked' + (pl.lot ? ' at ' + esc(pl.lot.n) : ''), p: spotSay(pl) || (phase === 'parked' ? 'The level, the row, a landmark.' : ''), c: phase === 'parked' ? '' : 'past', x: phase === 'parked' ? '<div class="acts">' + U.sm(pl.spot ? 'Change it' : 'Say where', 'spotset', { p: pid }, { i: pl.spot ? '' : 'note' }) + '</div>' : '' });
    if (phase === 'parked') { if (pack.some(i => i.k === 'socks') && !pl.steps?.socks) put(c, { ...U.nowStop('Socks on', 'Most play areas want a pair on every foot.', ''), r: tick(false, 'ostep', { k: 'socks' }, 'Socks on') }); put(Math.max(c + 1, by - 5), { t: hm0(Math.max(c + 1, by - 5)), i: 'ticket', h: 'Walk in', p: tx.length ? esc(cap(plur(tx.length, 'ticket')) + ', a swipe apart.').replace('One ticket, a swipe apart.', 'One ticket.') : need ? 'No tickets saved. ' + U.a('Add them', 'tix', { p: pid }) : 'Nothing to show at the door.', x: tx.length ? '<div class="acts">' + U.sm(tx.length > 1 ? 'Show them' : 'Show it', 'tixin', { p: pid }, { i: 'ticket' }) + '</div>' : '' }); }
    if (phase === 'in') { const at = pl.inside ? D.clockOf(pl.inside) : by ?? c, e = by - at; if (pl.inside) put(at, { t: hm0(at), i: 'check', h: 'Walked in', p: e >= 3 ? esc(cap(plur(e, 'minute')) + ' early.') : '', c: 'past' }); put(Math.max(c, at) + .1, { t: 'Now', i: 'here', big: esc(pl.title), p: esc(end > c ? 'Another ' + (end - c < 60 ? plur(end - c, 'minute') : durSay(end - c).replace(/^an? /, '')) + '.' : ''), c: 'on' }); if (!car) put(end, { t: hm0(end), i: 'parking', h: 'Back to the car', p: spotSay(pl) || (pl.lot ? esc(pl.lot.n) + '.' : '') }); }
  }
  if (phase === 'before' || phase === 'drive' || phase === 'parked') put(pl.start < 0 ? 900 : Math.max(by, phase === 'before' ? 0 : c + 2), { t: pl.start < 0 ? 'Any' : hm0(by), t2: pl.start < 0 ? 'time' : 'to ' + hmB(end), i: icOfPlan(pl), big: esc(pl.title), p: [tixP, facts ? esc(cap(facts) + '.') : ''].filter(Boolean).join(' '), p2: car && kid ? 'If ' + esc(nm) + ' falls asleep, keep driving. Seeing it once is enough.' : pl.rain && outdoorPlan(pl) && !wet ? 'If it rains, ' + U.a('switch to ' + esc(pl.rain.title), 'oswitch', { p: pid }) + '.' : outdoorPlan(pl) && cold ? 'If it’s too cold, keep it short. The car is the warm-up spot.' : '', c: 'on', open: o.r ? ['open', { id: o.r.id }] : o.p ? ['wplace', { id: o.p.id, d: pl.day }] : null, label: pl.title + ', opens its page' });
  if (phase === 'before' && ax.lot && ax.walk > 1 && pl.start >= 0) put(end + .2, { t: hm0(end), i: 'walk', h: 'Walk back', p: esc(cap(durSay(ax.walk)) + ' back to ' + (ax.lot.n || 'the car') + '.') });
  if (hm != null && phase !== 'done') { const gap = n0 - hm; put(Math.max(hm, isT ? c + 3 : 0), { t: hm0(hm), i: 'home', h: 'Home', p: phase === 'before' ? (kid && dr >= 40 && Math.abs(end + 10 - n0) <= 30 ? U.Z('The nap is the drive home.') : 'If it’s too much, leave early. A short trip still counts.') : kid && gap >= 15 && gap < 240 ? esc(cap(durSay(gap)) + ' to eat before the nap.') : '' }); if (kid && hm < n0 && n0 - hm <= 180) put(n0, U.nap(n0, null, false, pl.day)); }
  if (phase === 'done') { if (pl.gone) put(1, { t: hm0(D.clockOf(pl.gone)), i: 'check', h: 'Left home', c: 'past' }); if (pl.inside) put(2, { t: hm0(D.clockOf(pl.inside)), i: 'check', h: 'Walked in', c: 'past' }); put(3, { t: pl.start < 0 && !pl.left ? 'Any' : hm0(pl.left ? D.clockOf(pl.left) : end), t2: pl.start < 0 && !pl.left ? 'time' : '', i: 'check', h: esc(pl.title), p: pl.left ? 'You headed home.' : 'It’s over.', c: 'past' }); }
  L.sort((a, b) => a.at - b.at); if (L.length && !/nap/.test(L.at(-1).c ?? '')) L[L.length - 1].c = ((L.at(-1).c ?? '') + ' end').trim(); else if (L.length) L[L.length - 1].c = 'nap end';
  // under it: whose it is, notes, its page
  const k = rateKey(pl), url = o.r?.url || o.p?.url || '', nm2 = askName() || herName(), mineIt = pl.own && mine(pl), tips = o.p?.tips?.length ? placeKnow(o.p).slice(0, 2).map(x => esc(dotted(x.s))).join(' ') : '';
  const rows = [phase === 'before' && offOk(pl) ? U.row('Change the time', esc(whenSaid(pl)), { act: 'retime', d: { p: pid }, r: 'clock' }) : '', phase !== 'done' ? U.row(pl.own ? esc(mineIt ? 'You’ve got this one' : (pl.own.name || nm2 || 'She') + '’s got this one') : 'Who’s got this one?', pl.own ? (mineIt ? 'So ' + esc(nm2 || 'the other of you') + ' can let it go' : 'You can let it go') : 'So the other can let it go', { r: pl.own && !mineIt ? '' : U.sm(pl.own ? 'Hand it back' : 'I’ve got it', 'claim', { p: pid }) }) : '',
    TIXON && phase === 'before' ? U.row(tx.length ? 'Your tickets' : 'Tickets or a booking', tx.length ? esc(cap(tixCount(tx).replace(/\d+/g, q => nw(+q)))) + ' saved' : need ? 'None saved yet. A photo of them works' : 'Nothing needed. You can save one anyway', { act: 'tix', d: { p: pid } }) : '',
    k && A?.pickPhoto && (phase === 'in' || phase === 'done') && (S.photos[k] ?? []).length < 6 ? U.row('Add a photo', 'It goes in Our year, and stays on this phone', { act: 'yrphoto', d: { k }, r: 'camera' }) : '',
    k ? U.row('Notes for next time', S.notes[k] ? '“' + esc(S.notes[k].length > 90 ? S.notes[k].slice(0, 90) + '…' : S.notes[k]) + '”' : 'Parking, the best spot, what to bring', { act: 'outnote', d: { p: pid }, r: 'note' }) : '',
    url ? U.row('Its own page', esc(D.hostOf(url) || ''), { act: 'url', d: { url }, r: 'web' }) : '', locAsk()];
  const late = U.btn('10 min late', 'olate', { p: pid }, { i: 'clock' }), go1 = (w, a, i) => U.gold(w, a, { p: pid }, { i }), dir = to || pl.lot?.at ? U.btn('Directions', 'odir', { p: pid }, { i: 'go' }) : '';
  const bar = phase === 'done' ? (pl.src === 'invite' ? go1('Done', 'odone', 'check') : pl.score != null ? U.btn('Our year', 'year', null, { i: 'star', c: 'w1' }) : U.btn('Not now', 'ratex', { p: pid }) + go1('How was it?', 'rateit', 'star')) : phase === 'before' ? (isT && lv != null ? late + go1('We’re leaving', 'ogo', 'car') : to ? U.btn('Directions', 'odir', { p: pid }, { i: 'go', em: minsShort(dr), c: 'w1' }) : '') : phase === 'drive' ? dir + go1('We’ve parked', 'opark', 'parking') : phase === 'parked' ? (tx.length ? U.btn(tx.length > 1 ? 'Tickets' : 'Ticket', 'tixin', { p: pid }, { i: 'ticket' }) : dir) + go1('We’re in', 'oin', 'check') : (tx.length ? U.btn(tx.length > 1 ? 'Tickets' : 'Ticket', 'tixin', { p: pid }, { i: 'ticket' }) : '') + go1('Heading home', 'ohome', 'home');
  const g = groundOf(pl.day), outS = lv == null ? [] : [[phase === 'before' ? lv : Math.min(lv, D.clockOf(pl.gone ?? D.msOf(pl.day, lv))), hm, phase === 'done' ? 'dn' : 'ink']], outW = lv == null ? '' : phase === 'before' ? (isT ? 'Out until ' + hmN(hm) : 'Out ' + hmN(lv) + ' to ' + hmN(hm)) : phase === 'drive' ? 'There by ' + hmN(Math.max(c + 1, D.clockOf(pl.gone) + dr)) : phase === 'done' ? 'Out for ' + durSay(hm - lv) : 'Home by ' + hmN(hm);
  const H = sideH(232, 220); return U.page([ground({ H, sag: 28, hold: pl.day, inner: sceneOf(art, H), S: [...g.S.filter(x => x[2] !== 'ink'), ...outS], marks: [...(outW ? [[(lv + hm) / 2, outW, 'c', '', 6]] : []), ...g.marks.filter(m => !/^Out/.test(m[1]))], at: g.at, dark: g.dark, veil: 'ev', head: U.top([U.help(), o.r ? U.rb('share', 'share', { id: o.r.id }, 'Share it') : ''], { l: 'x' }) }) +
    '<div class="in"><div class="k">' + ic(o.r ? icOf(o.r) : o.p ? o.p.cat.icon : 'gift') + '<span>' + esc(pl.title + (where ? ' at ' + where : '')) + '</span></div><h1 style="margin-top:5px"' + (live ? ' data-leave="' + D.msOf(t, lv) + '"' : '') + '>' + esc(h) + '</h1><p class="say" style="margin-top:9px">' + say + '</p></div>', U.line(L, 'margin-top:32px') +
    (tips && phase !== 'done' ? '<div class="in" style="margin-top:28px"><p class="para">' + tips + '</p></div>' : '') + '<div class="in" style="margin-top:36px">' + U.rows(rows) + '</div>'], { art, cls: 'barred', bar: U.bar(bar) });
};
// the page keeps up with the clock while it's open (not while a panel is, or something's being typed)
let outMin = -1; if (!BG) setInterval(() => { if (document.visibilityState !== 'visible' || S.info !== 'outing' || S.pnl) return; const m = clock(); if (m !== outMin) { outMin = m; paintSheet(); } }, 10000);
PANELS.lots = ({ p, id }) => { const pl = p ? S.plans[p] : null, r = !pl && id ? find(id) : null; return pl || r ? U.hd('Where to park') + parkBody(pl ? { pl } : { r }) + closeRow() : ''; };
PANELS.spot = ({ p }) => { const pl = S.plans[p]; return pl ? U.hd('Where did you park?') + '<label class="fld">' + ic('parking') + '<input id="ospot" type="text" maxlength="80" value="' + esc(pl.spot ?? '') + '" placeholder="Third row, by the big sign" autocomplete="off" enterkeyhint="done"></label><div class="foot">' + U.btn('Not now', 'pnlx') + U.gold('Keep it', 'ospot', null, { i: 'check' }) + '</div>' : ''; };
PANELS.outnote = ({ p }) => { const pl = S.plans[p], k = pl && rateKey(pl); return k ? U.hd('For next time') + '<p class="s" style="margin-top:-10px">It comes back on its page, before you go again.</p><textarea id="onote" rows="3" maxlength="500" placeholder="Parking, the best spot, what to bring" style="margin-top:12px">' + esc(S.notes[k] ?? '') + '</textarea><div class="foot">' + U.btn('Not now', 'pnlx') + U.gold('Keep it', 'onote', null, { i: 'check' }) + '</div>' : ''; };
PANELS.packadd = () => U.hd('What else is coming?') + '<label class="fld">' + ic('bag') + '<input id="packx" type="text" maxlength="40" placeholder="The blue blanket" autocomplete="off" enterkeyhint="done"></label><div class="foot">' + U.btn('Not now', 'pnlx') + U.gold('Add it', 'packsave', null, { i: 'check' }) + '</div>';
// the Leave at panel: one handle, the car, on the morning's line; the drive drawn after it, the start as a mark, the nap as a band
const lvPct = (lo, hi, m) => (m - lo) / (hi - lo);
const leaveSlide = (pl, lv, lo, hi) => {
  const ev = pl.src !== 'idea', dr = driveOf(pl), kid = little(), [n0, n1] = kid ? NAP(pl.day) : [0, 0], pc = m => (lvPct(lo, hi, m) * 100).toFixed(2) + '%', ax = accessOf({ pl }), wk = ax.lot ? ax.park + ax.walk : 0;   // 3.6: parked and walked in, after the drive
  const band = (a, b, c) => { a = Math.max(a, lo); b = Math.min(b, hi); return b > a ? '<i class="' + c + '" style="left:' + pc(a) + ';width:' + ((b - a) / (hi - lo) * 100).toFixed(2) + '%"></i>' : ''; };
  return '<div class="lvs" data-p="' + esc(pl.id) + '" data-lo="' + lo + '" data-hi="' + hi + '" data-wk="' + wk + '"><div class="big" aria-live="polite">Leave at ' + esc(hmS(lv)) + '</div><p class="s lvw">' + esc(lvSay(pl, lv)) + '</p>' +
    '<div class="slide one"><div class="hl">' + (kid ? band(n0, n1, 'sg-nap') : '') + band(lv, lv + dr, 'sg-ink lvd') + (wk ? band(lv + dr, lv + dr + wk, 'sg-soft lvk') : '') + (ev && pl.start > lo && pl.start < hi ? '<b class="lvt" style="left:' + pc(pl.start) + '"></b>' : '') + '</div>' +
    '<input type="range" id="lvr" min="' + lo + '" max="' + hi + '" step="5" value="' + lv + '" aria-label="Leave at" aria-valuetext="' + esc(D.hm(lv)) + '"><em style="left:calc(7px + (100% - 14px) * ' + lvPct(lo, hi, lv).toFixed(4) + ')">' + ic('car') + '</em></div>' +
    '<div class="winh" aria-hidden="true"><span>' + esc(hmS(lo)) + '</span><span>' + esc(hmS(hi)) + '</span></div></div>';
};
PANELS.leave = ({ p }) => {
  const pl = S.plans[p], lv = pl && !pl.gone ? leaveAt(pl) : null; if (lv == null) return '';
  const ev = pl.src !== 'idea', base = ev ? leaveOf(pl) : lv, lo = Math.max(0, Math.min(base - 90, lv)), hi = Math.min(1435, Math.max(base + 90, lv));
  const ax = accessOf({ pl }), wk = ax.lot && ax.walk > 1 ? ', then ' + walkWords(ax.walk) + ' from ' + (ax.lot.n || 'the car') : '';
  return U.hd('When to leave', ev && (pl.leave != null || pl.late) ? '<button' + U.act('lvusual', { p }) + '>Reset</button>' : '') + '<p class="s" style="margin-top:-10px">' + esc(pl.title + (ev && pl.start >= 0 ? ' starts at ' + hmB(pl.start) : '') + '. ' + cap(durSay(driveOf(pl))) + ' in the car' + wk + '.') + '</p>' +
    leaveSlide(pl, lv, lo, hi) + '<p class="s lvo"><span class="tm"><u>Another time</u><input type="time" data-lvt="' + esc(p) + '" value="' + hhmm(lv) + '" aria-label="Leave at another time"></span></p><div class="foot">' + U.btn('Done', 'pnlx') + '</div>';
};
if (!BG) {
  document.addEventListener('input', e => {
    if (e.target.id !== 'lvr') return; const box = e.target.closest('.lvs'), pl = box && S.plans[box.dataset.p]; if (!pl) return;
    const m = +e.target.value, lo = +box.dataset.lo, hi = +box.dataset.hi, f = lvPct(lo, hi, m), d = box.querySelector('.lvd');
    box.querySelector('.big').textContent = 'Leave at ' + hmS(m); box.querySelector('.lvw').textContent = lvSay(pl, m); e.target.setAttribute('aria-valuetext', D.hm(m));
    box.querySelector('em').style.left = 'calc(7px + (100% - 14px) * ' + f.toFixed(4) + ')'; if (d) { d.style.left = (f * 100).toFixed(2) + '%'; d.style.width = (Math.max(0, Math.min(driveOf(pl), hi - m)) / (hi - lo) * 100).toFixed(2) + '%'; }
    const k = box.querySelector('.lvk'), wk = +box.dataset.wk || 0, dr = driveOf(pl); if (k) { k.style.left = (lvPct(lo, hi, Math.min(hi, m + dr)) * 100).toFixed(2) + '%'; k.style.width = (Math.max(0, Math.min(wk, hi - m - dr)) / (hi - lo) * 100).toFixed(2) + '%'; }
  });
  document.addEventListener('change', e => {
    const t = e.target, pl = t.id === 'lvr' ? S.plans[t.closest('.lvs')?.dataset.p] : t.dataset?.lvt ? S.plans[t.dataset.lvt] : null; if (!pl) return;
    const m = t.id === 'lvr' ? +t.value : hhmmOf(t.value); if (m == null) return; lvCommit(pl, m);
  });
}
const OUT_ACTS = {
  oleave: b => { const pl = S.plans[b.dataset.p]; if (pl && !pl.gone && leaveAt(pl) != null) openPnl('leave', { p: pl.id }); },
  lvusual: b => { const pl = S.plans[b.dataset.p]; if (pl) lvUsual(pl); },   // 3.6: back to the app's own time, which follows parking again
  // 3.7: lots resets a Compare chosen before, so it doesn't come back by itself
  lots: b => { S.pcmp = null; openPnl('lots', { p: b.dataset.p, id: b.dataset.id }); }, spotset: b => { openPnl('spot', { p: b.dataset.p }); setTimeout(() => $('#ospot')?.focus(), 260); }, outnote: b => openPnl('outnote', { p: b.dataset.p }),
  packadd: () => { openPnl('packadd'); setTimeout(() => $('#packx')?.focus(), 260); }, packclear: () => { const pl = S.plans[S.out?.id]; if (!pl) return; delete pl.packX; pl.st = { ...pl.st, packed: packOf(pl).every(i => (pl.pack ?? []).includes(i.k)) }; savePlans(); paintSheet(); },
  packsave: () => { const pl = S.plans[S.out?.id], w = ($('#packx')?.value ?? '').trim().slice(0, 40); if (!pl || !w) { $('#packx')?.focus(); return; } pl.packX = [...(pl.packX ?? []), { k: 'x' + (now() % 1e8), t: cap(w) }].slice(-8); pl.st = { ...pl.st, packed: false }; savePlans(); closePnl(); paintSheet(); },
  ohome: b => { const pl = S.plans[b.dataset.p]; if (!pl) return; pl.left = now(); savePlans(); toast('Safe drive home'); if (pl.src === 'invite') { ACTS.odone(b); return; } paint(); },
};

// PLAN B FOR WEATHER (idea 2): rain or real cold on an outdoor plan brings indoor swaps at the same time, two at most, each one tap
const threatOf = pl => {
  if (!outdoorPlan(pl) || pl.day < today()) return null;
  const w = IDS.dayWeather(S.wx, pl.day, today(), clock()); if (!w?.x) return null;
  const hr = pl.start >= 0 ? D.wxHour(S.wx, pl.day, Math.min(23, Math.floor(pl.start / 60))) : null, p = hr?.p ?? w.x.p ?? 0;
  if (w.wet || p >= 50) return { k: 'rain', why: (p ? p + '% chance of ' + (w.x.hi <= 1 ? 'snow' : 'rain') : 'Rain') + (pl.start >= 0 ? ' around ' + D.hm(pl.start) : '') };
  if (w.x.hi <= 0 || (hr?.a ?? 99) <= -6) return { k: 'cold', why: 'Below freezing' + (hr?.a != null ? ', feels like ' + deg(hr.a) : '') };
  return null;
};
const planB = pl => {
  const th = threatOf(pl); if (!th) return null;
  const a = pl.start >= 0 ? pl.start : SLOTS(pl.day)[0][0], e = pl.start >= 0 ? endOf(pl) : SLOTS(pl.day)[0][1], L = [], wd = IDS.dayWeather(S.wx, pl.day, today(), clock());
  for (const r of S.events) {
    if (r.day !== pl.day || r.deal || r.id === pl.ref || hidEv(r) || hardFor(r) || farEv(r) || D.isOutdoor(r, aboutOf(r)) || r.start < 0 || Math.abs(r.start - a) > 90) continue;
    const f = D.fitOf(r, S.cal); if (f.s === 'out' || f.s === 'clash') continue;
    L.push({ k: 'ev', id: r.id, title: r.title, at: r.start, s: 40 - Math.abs(r.start - a) / 6 + taste(D.seriesOf(r)) - crowd(r).level * 3 });
  }
  for (const p of placesOn()) {
    if (p.io !== 'in' || p.id === pl.ref || hardP(p) || farP(p)) continue;
    const sc = IDS.scoreOf(p, pl.day, a, S.wx, wd, null, true); if (!sc) continue;
    L.push({ k: 'idea', id: p.id, title: p.n, at: a, s: sc.s / 2 + taste('i|' + p.id) });
  }
  L.sort((x, y) => y.s - x.s);
  return { ...th, a, e, swaps: L.slice(0, 2) };
};
// 2.2: the countdown to leaving on the lock screen (Countdown.java): today's outing, or nothing once he's left
const countdownOf = () => {
  const pl = outingNow(); if (!pl || pl.gone || !nOn('leave') || now() < pauseEnd()) return null;   // 3.1: Time to leave is off, or paused
  const t = today(), lv = leaveAt(pl); if (lv == null) return null;
  const o = srcOf(pl), where = o.r ? whereTo(o.r) : o.p ? IDS.whereOf(o.p, pl.day)?.a || '' : pl.place || '';
  return { id: pl.id, title: pl.title, leave: D.msOf(t, lv), start: D.msOf(t, thereBy(pl)), moves: pl.src === 'idea', where, steps: outSteps(pl).filter(x => x.at != null && !['door', 'park', 'walk'].includes(x.k)).map(x => ({ at: D.msOf(t, x.at), w: x.w })) };
};
let cdSent = '';
const toCountdown = () => { if (WEB || !A?.countdown) return; try { const j = JSON.stringify(countdownOf()); if (j !== cdSent) { cdSent = j; A.countdown(j); } } catch (e) { console.log('countdown: ' + e.message); } };
// "10 min late" tapped on the countdown with the app closed (m: all the taps, added up): the plan moves here too. A place with no end
// keeps its hour and a half
const takeLate = () => { try { const q = JSON.parse(A?.takeLate?.() ?? 'null'); if (!Array.isArray(q) || !q.length) return; for (const x of q) { const pl = S.plans[x?.p], m = Math.max(0, Math.min(120, +x?.m || 0)), was = pl ? leaveAt(pl) : null; if (!pl || !m || was == null) continue; if (pl.src === 'idea') { pl.end = (pl.end > 0 ? pl.end : pl.start + 90) + m; pl.start += m; } pl.leave = Math.min(1435, was + m); lvStep(pl); reCal(pl); } savePlans(); } catch (e) { console.log('late: ' + e.message); } };   // 3.6: his time, as Leave at keeps it
const outingModel = () => { const pl = outingNow(); if (!pl) return null; const t = today(), lv = leaveAt(pl); return { t: pl.title, leave: lv == null ? 0 : D.msOf(t, lv), start: pl.start >= 0 ? D.msOf(t, pl.start) : 0, end: D.msOf(t, endOf(pl)) }; };

// "I'VE GOT THIS" (1.14): a plan has an owner, him or her. Her app sees his plans and how far along each is, and can take one
const meOwn = () => ({ id: P?.ready && P.paired() ? P.me().id : 'me', name: P?.ready && P.paired() ? (P.me().name || '') : '' });
const mine = pl => !!pl.own && (pl.own.id === (WEB ? '' : 'me') || (!!P?.ready && P.paired() && pl.own.id === P.me().id));
const ownWord = pl => !pl.own ? '' : mine(pl) ? 'You’ve got this' : (pl.own.name || askName() || (WEB ? 'He' : 'She')) + ' has this';
const needsBook = pl => { const o = srcOf(pl); return !!(o.r && D.bookOf(o.r, aboutOf(o.r), o.r.src === 'L' ? S.reg[o.r.lid] : null, today(), now())); };
const bookedOf = pl => { const o = srcOf(pl); return !!(pl.st?.booked || (o.r && bookedOfEv(o.r))); };   // 3.0.1: kept by series (S.book), as the event's page and Book ahead mark it
const progOf = pl => { const L = [['Planned', true]]; if (pl.need ?? needsBook(pl)) L.push(['Booked', bookedOf(pl)]); L.push(['Packed', !!pl.st?.packed], ['Done', !!pl.st?.done]); return L; };
// small wins: outings this month (done, or their day has passed)
const outingsThisMonth = () => { const t = today(), P0 = D.partsOf(t); return Object.values(S.plans).filter(p => (p.src !== 'invite' || (p.me && !p.home)) && (p.st?.done || p.day < t) && D.partsOf(p.day).month === P0.month && D.partsOf(p.day).year === P0.year).length; };
const restThisMonth = () => { const t = today(), P0 = D.partsOf(t), m = d => { const p = D.partsOf(d); return p.month === P0.month && p.year === P0.year; }; return Object.keys(S.rest).map(Number).filter(m).length + Object.keys(S.off).map(Number).filter(d => m(d) && D.partsOf(d).weekday !== 0 && D.partsOf(d).weekday !== 6).length; };   // 2.2: rest kept on purpose is a win (rule 7)

// his phone: the plans to her app, one node each (title, day, time, place, who has it, how far along). No calendar entries go
let planT = 0, sentPlans = {}, plansOff = null;
const planOut = (pl, off = false) => ({ id: pl.id, t: pl.title, day: pl.day, s: pl.start, e: endOf(pl), place: pl.place || '', need: needsBook(pl), b: bookedOf(pl), p: !!pl.st?.packed, d: !!pl.st?.done, no: off ? 1 : null, note: off && pl.note ? pl.note : null });   // 3.7: no, called off (Not going), with his note; null clears them from one that's back
const syncPlans = () => {
  if (WEB || BG || !P?.ready || !P.paired()) return;
  clearTimeout(planT);
  planT = setTimeout(async () => {
    try {
      const t = today(), keep = new Set();
      for (const pl of Object.values(S.plans)) { if (pl.day < t - 2) continue; keep.add(pl.id); const o = planOut(pl), j = JSON.stringify(o); if (sentPlans[pl.id] !== j) { await P.planPut(o); sentPlans[pl.id] = j; } }
      for (const pl of offList()) { keep.add(pl.id); const o = planOut(pl, true), j = JSON.stringify(o); if (sentPlans[pl.id] !== j) { await P.planPut(o); sentPlans[pl.id] = j; } }   // 3.7: Not going reaches her as Not going, until its day
      for (const id of Object.keys(sentPlans)) if (!keep.has(id)) { await P.planDrop(id); delete sentPlans[id]; }
    } catch (e) { console.log('plans: ' + e.message); }
  }, 1200);
};
const watchPlans = async () => {
  if (plansOff || !P?.ready || !P.paired()) return;
  try {
    plansOff = await P.plans(m => {
      if (WEB) { const L = Object.values(m).filter(x => x?.id).map(x => ({ id: x.id, title: x.t, day: x.day, start: x.s, end: x.e, place: x.place, need: !!x.need, st: { booked: !!x.b, packed: !!x.p, done: !!x.d }, own: x.own ?? null, no: !!x.no, note: x.note || '' })); S.rplans = L.filter(p => !p.no); S.rno = L.filter(p => p.no); if (!S.open && !S.info && !S.idea) paint(); return; }   // 3.7: the ones he called off, apart
      let ch = false;
      for (const x of Object.values(m)) {
        const pl = x?.id && S.plans[x.id];
        if (!pl) { if (x?.id && !sentPlans[x.id] && !offOf(x.id)) P.planDrop(x.id).catch(() => {}); continue; }   // gone from his phone (one he called off stays, as Not going)
        const o = x.own ?? null; if (JSON.stringify(o) !== JSON.stringify(pl.own ?? null)) { pl.own = o; ch = true; }
      }
      if (ch) { store.set('plans', S.plans); if (S.info === 'outing' || S.open || S.idea) paintSheet(); else paint(); }
    });
  } catch (e) { console.log('plans: ' + e.message); }
  syncPlans();
};
// her app: today's plan leads Home, with when to leave and who's got it
const herNow = () => { const t = today(), c = clock(); return (S.rplans ?? []).filter(p => p.day === t && !p.st.done && (p.start < 0 ? c < 1080 : c < (p.end > p.start ? p.end : p.start + 60))).sort((a, b) => a.start - b.start)[0] ?? null; };
const herEvent = p => S.events.find(r => r.day === p.day && p.id === planIdOf('ev', r.id, r.day)) ?? null;
const herLead = p => {
  const r = herEvent(p), v = r && p.start >= 0 ? visitOf({ r }) : null, who = p.own ? (mine(p) ? U.B('You’ve got this one.') : U.B((p.own.name || partner() || 'He') + '’s got this one.')) : 'Nobody’s got this one yet.';
  return lead({ k: 'Next, ' + esc(nameShort(p.title)), deck: solo(r ? artOf(r) : artOfPlan(p), r ? photoOf(r) : '', r ? U.act('open', { id: r.id }) : ' disabled', p.title + (r ? ', opens its page' : '')), h: p.start >= 0 ? (clock() >= p.start ? 'On now, until ' + hmS(p.end > p.start ? p.end : p.start + 60) : 'Today at ' + hmS(p.start)) : 'Any time today', say: (v && clock() < v.lv ? 'Leave at ' + U.B(hmS(v.lv)) + '. ' : '') + who,
    btns: (r ? U.btn('Directions', 'dir', { id: r.id }, { i: 'go', em: minsShort(minsToEv(r)) }) : '') + (p.own ? (mine(p) ? U.btn('Hand it back', 'claim', { p: p.id }) : '') : U.gold('I’ve got this', 'claim', { p: p.id }, { i: 'check' })) });
};
// her app: his plans, the next two weeks, with who has each and how far along it is
const herPlans = (but = null) => {
  const t = today(), L = [...(S.rplans ?? []), ...(S.rno ?? [])].filter(p => p.id !== but && p.day >= t && p.day <= t + 14 && !p.st.done).sort((a, b) => a.day - b.day || a.start - b.start); if (!L.length) return '';
  return '<div class="herp">' + U.head('Plans', esc(partner() ? 'From ' + partner() : '')) + U.line(endLast(L.map(p => p.no ? { t: esc(dayTag(p.day)), t2: p.start >= 0 ? esc(D.hm(p.start)) : '', i: 'calx', h: esc(p.title), p: 'Not going.' + (p.note ? ' ' + esc('“' + p.note + '”') : ''), c: 'past' } : ({ t: esc(dayTag(p.day)), t2: p.start >= 0 ? esc(D.hm(p.start)) : '', i: 'calendar', h: esc(p.title), p: esc([p.place ? p.place + '.' : '', cap(progOf(p).filter(x => x[1]).map(x => x[0].toLowerCase()).join(', ')) + '.'].filter(Boolean).join(' ')) + (p.own ? ' ' + esc(mine(p) ? 'You’ve got this one.' : (p.own.name || partner() || 'He') + '’s got this one.') : '') + (mine(p) ? ' ' + U.a('Hand it back', 'claim', { p: p.id }) : ''), x: p.own ? '' : '<div class="acts">' + U.sm('I’ve got this', 'claim', { p: p.id }, { i: 'check' }) + '</div>' })))) + '</div>';
};
