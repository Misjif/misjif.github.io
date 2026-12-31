'use strict';
// Lexington Family Events 3.0: what going would look like. When to leave, be there and be home again, against the nap, the dark, bedtime,
// her shift, the weather and what's already on the calendar; and the answer, in a sentence. Home, Find, every event and every place use it.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).

const BED = () => S.prefs.bed ?? 1140;   // bedtime, 7 PM unless set
// when the sun sets: the forecast's own, or worked out (sky.js knows where the sun is)
const sunSet = d => { const x = D.wxDay(S.wx, d); if (x?.set > 0) return x.set; let a = 960, b = 1320; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (skyAt(D.msOf(d, m)).sun.alt > -.0145) a = m; else b = m; } return Math.round(a); };
const CROWDSAY = ['usually quiet', 'not too busy', 'usually busy', 'very busy'], ACTSAY = ['', 'low activity', 'medium activity', 'high activity'];
const icOf = r => (D.driveThru(r) || r.drive ? 'gift' : HORSEWORDS.test(r.title) ? 'horse' : r.kind === 4 && WOODS.test(r.title) ? 'tree' : D.KINDS[r.kind]?.icon ?? 'users');
const priceSay = s => shortCost(s).replace(/\s*(per|\/|a|for each)\s*(child|person|jumper|kid|ticket|participant|player|guest|skater|family of \w+)\b.*$/i, '').replace(/\s+(per|\/)\s*(car|vehicle|carload)\b.*$/i, ' a car').replace(/\s+(each|admission|entry|and up)$/i, '').replace(/^(from|starting at)\s+/i, 'from ');
const priceOf = r => (r.free ? 'Free' : priceSay(r.cost || aboutOf(r)?.cost || '') || '');

// HOW FAR. From the point the phone's own Geocoder gave an address (kept in GEO, map.js) to home, or to downtown until you say where home is
// (Settings: an area of town, never an address). City streets first, then the highway; within a few minutes of what maps say
const HOMES = [['downtown', 'Downtown', 38.0470, -84.4975], ['hamburg', 'Hamburg', 38.0235, -84.4170], ['andover', 'Andover', 37.9960, -84.4130], ['chevy', 'Chevy Chase', 38.0280, -84.4870], ['tates', 'Tates Creek', 37.9890, -84.4900], ['veterans', 'Veterans Park', 37.9600, -84.4990], ['southland', 'Southland', 38.0140, -84.5270], ['beaumont', 'Beaumont', 38.0170, -84.5600], ['palomar', 'Palomar', 38.0010, -84.5760], ['meadow', 'Meadowthorpe', 38.0640, -84.5330], ['masterson', 'Masterson Station', 38.0990, -84.5560], ['eastland', 'Eastland', 38.0640, -84.4590], ['nicholasville', 'Nicholasville', 37.8806, -84.5730], ['georgetown', 'Georgetown', 38.2098, -84.5588], ['versailles', 'Versailles', 38.0526, -84.7299], ['winchester', 'Winchester', 37.9900, -84.1797], ['richmond', 'Richmond', 37.7479, -84.2947]];
const homeAt = () => { const h = HOMES.find(x => x[0] === S.prefs.home) ?? HOMES[0]; return [h[2], h[3]]; }, homeName = () => HOMES.find(x => x[0] === S.prefs.home)?.[1] ?? '';
const milesOf = (a, b) => { const y = (a[0] - b[0]) * 69.05, x = (a[1] - b[1]) * 69.17 * Math.cos((a[0] + b[0]) / 2 * Math.PI / 180); return Math.hypot(x, y); };
const minsFrom = at => { const m = milesOf(homeAt(), at), t = 3 + Math.min(m, 6) * 1.25 / 26 * 60 + Math.max(0, m - 6) * 1.18 / 64 * 60; return t < 30 ? Math.max(5, Math.round(t)) : Math.round(t / 5) * 5; };
const minsToEv = r => { const at = evGeo(r) ?? geoOf(whereOf(r)), town = r.town ? TOWNMIN[r.town] ?? 45 : 20, m = at ? minsFrom(at) : town; return r.town && m < town * .55 ? town : m; }, minsToPl = p => { const own = minsOf(p.drive); if (own >= 30) return own; const at = geoOf(IDS.whereOf(p, today())?.a || p.addr); return at ? minsFrom(at) : own ?? 20; };
const awaySay = m => (m >= 55 ? durNum(m) : m + ' minutes') + ' away';

// A VISIT. o: { r } an event · { p, day, start, end } a place · { pl } a plan. Times are minutes of the day; who: 'family', or 'kid' (the two of you)
const LONGDAY = 180;   // longer than this, you come and go: a visit takes about an hour and a half
const visitOf = (o, who = null) => {
  const pl = o.pl ?? null, src = pl ? srcOf(pl) : o, r = src.r ?? null, p = src.p ?? null, day = pl?.day ?? r?.day ?? o.day, t = today(), c = day === t ? clock() : -1;
  const kid = little(), [n0, n1] = kid ? NAP(day) : [0, 0], bed = kid ? BED() : 1290, car = !!(r && (r.drive || D.driveThru(r))), work = isWork(day), win = work ? winOf(day) : null, w = who ?? modeOf(day);
  const v = { day, r, p, pl, car, work, win, n0, n1, bed, who: w, dr: pl ? driveOf(pl) : r ? minsToEv(r) : minsToPl(p) };
  let s0 = pl ? pl.start : r ? r.start : o.start, e0 = pl ? (pl.end > pl.start ? pl.end : -1) : r ? (r.end > r.start ? r.end : -1) : o.end; if (pl && pl.src !== 'idea' && s0 >= 0) s0 = thereBy(pl);
  v.allday = s0 == null || s0 < 0; if (v.allday) { s0 = 600; e0 = 1020; }
  const len = e0 > s0 ? e0 - s0 : 60; v.open = [s0, s0 + len]; v.end = e0 > s0;
  v.flex = !pl && !p && (len >= LONGDAY || (car && len >= 120) || v.allday); const stay = car ? 40 : Math.min(len, p?.c === 'trip' ? len : v.flex || p ? 90 : len);
  v.acc = accessOf(pl ? { pl } : r ? { r } : { p, day, start: o.start, end: o.end }); const pack = pl?.home ? 0 : 10 + v.acc.extra, back = v.acc.back;   // 3.6: parking and the walk, as the plan's leave time counts them (leaveOf)
  const at = a => ({ s: a, e: a + stay, lv: Math.floor((a - v.dr - pack) / 5) * 5, hm: Math.ceil((a + stay + back + v.dr) / 5) * 5 });
  const cuts = x => (kid ? Math.max(0, Math.min(x.hm, n1) - Math.max(x.lv, n0)) : 0);
  let x = at(s0);
  if (v.flex) {   // open for hours: the best time to go
    const lo = Math.max(s0, c >= 0 ? Math.ceil((c + v.dr + pack + 5) / 15) * 15 : 0, work && w === 'family' ? win[0] : 0), hi = s0 + len - Math.min(stay, 45), lit = LIGHTWORDS.test(r?.title ?? '') ? sunSet(day) + 25 : 0; let best = null;
    for (let a = lo; a <= hi; a += 15) { const y = at(a), bad = cuts(y) * 3 + Math.max(0, y.hm - bed - (car ? 30 : 0)) * 2 + (lit ? Math.max(0, lit - a) * 1.2 : 0) + (a - lo) * .12; if (!best || bad < best.bad) best = { bad, y }; }
    if (best) x = best.y; else x = at(lo);
  }
  if (pl && !v.flex && !v.allday) { const lv = leaveAt(pl); if (lv != null) x = { ...x, lv }; }   // 3.6: his own time, when he picked one
  Object.assign(v, x, { stay });
  v.over = day < t || (c >= 0 && (v.flex ? c > v.open[1] - 20 : c >= (v.end ? v.open[1] : s0 + 60))); v.on = c >= 0 && c >= s0 && !v.over; v.gone = c >= 0 && !v.over && c > v.lv + 5;   // too late to be there for its start
  v.cut = cuts(x); v.nap = !kid ? '' : v.hm <= n0 ? 'before' : v.lv >= n1 - 5 ? 'after' : v.dr >= 40 && carNap() && (Math.abs(v.lv - n0) <= 25 || Math.abs(v.e - n0) <= 30) ? 'car' : v.e <= n0 + 10 && v.hm - n0 <= 35 ? 'late' : v.s >= n1 && n1 - v.lv <= 30 ? 'wake' : 'cuts';
  v.gap = v.nap === 'before' ? n0 - v.hm : v.nap === 'late' ? v.hm - n0 : 0; v.late = v.hm - bed > (car ? 60 : 15) ? v.hm - bed : 0;
  const ev = r ?? { day, start: v.s, end: v.e, title: p?.n ?? pl?.title ?? '', place: p?.area ?? pl?.place ?? '', kind: 5 };
  v.fit = pl && !pl.maybe ? { s: 'open' } : D.fitOf(ev, S.cal); v.kidfit = r ? kidFit(r) : p?.tots ? { s: 'ok' } : null; v.hard = r ? hardFor(r) : p ? hardP(p) : '';
  v.about = r ? aboutOf(r) : null; v.outd = r ? D.isOutdoor(r, v.about) : p ? p.io === 'out' : false; v.risk = r ? D.riskOf(r, S.wx, v.about) : p && p.io === 'out' ? placeRisk(p, day, v.s, v.e) : null;
  v.wx = D.weatherAt({ day, start: v.s }, S.wx); v.set = sunSet(day);
  v.book = r ? D.bookOf(r, v.about, r.src === 'L' ? S.reg[r.lid] : null, t, now()) : null; v.booked = r ? bookedOfEv(r, S.plans[planIdOf('ev', r.id, r.day)]) : false;
  return v;
};
// worked out once for each event until something changes: Find looks at all of them
let vMemo = { k: '', v: new Map() };
const visitMemo = (r, who = null) => { const k = worldKey() + '|' + (who ?? ''); if (vMemo.k !== k) vMemo = { k, v: new Map() }; let v = vMemo.v.get(r.id); if (!v) { v = visitOf({ r }, who); v.q = answerOf(v); vMemo.v.set(r.id, v); } return v; };
const placeRisk = (p, day, s, e) => { let worst = null; for (let m = Math.floor(s / 60); m <= Math.ceil(e / 60); m++) { const o = D.wxHour(S.wx, day, m); if (!o) continue; if (D.wetAt(o)) { if (!worst || o.p > worst.p) worst = { k: D.wetOf(o.code), p: o.p, t: o.a, at: m * 60 }; } else if (o.a <= -12 || o.a >= 35) worst ??= { k: o.a >= 35 ? 'h' : 'k', p: 0, t: o.a, at: m * 60 }; } return worst; };
const WETSAY = { t: 'Storms are likely', i: 'Icy rain is likely', s: 'Snow is likely', r: 'Rain is likely', d: 'Drizzle is likely', k: 'It’ll be bitterly cold', h: 'It’ll be very hot' };

// THE ANSWER. k: y it works · n it needs a second look · w her shift · m neither. a the words in color, b the rest of the sentence, sh the short way
const answerOf = v => {
  const A1 = (k, a, b = '', sh = '') => ({ k, a, b, sh: sh || a.replace(/[,:]$/, '') }), kn = kidOr(), her = herOr('She');
  if (v.over) return A1('m', v.day < today() ? 'This one has been.' : 'It’s over for today.', '', 'Over');
  if (v.r && v.book?.state === 'full' && !v.booked) return A1('n', 'It’s full.', /wait-?list/i.test(v.about?.text ?? '') ? 'There’s a waitlist.' : 'Its page says if there’s a waitlist.', 'Full');
  if (v.r && v.book?.state === 'closed' && !v.booked) return A1('n', 'Sign-up has closed.', 'Its page has more.', 'Sign-up closed');
  if (v.fit.s === 'clash') { const b = v.fit.by; return A1('n', b?.title && b.title !== 'Busy' ? 'It clashes with ' + b.title + ',' : 'You’re busy then,', b ? (b.s <= 0 && b.e >= 1440 ? 'which is all day.' : 'from ' + hmS(b.s) + ' to ' + hmS(b.e) + '.') : '', b?.title && b.title !== 'Busy' ? 'Clashes with ' + b.title : 'You’re busy then'); }
  const two = v.who === 'kid';   // just him and the little one: her shift doesn't matter, daycare does
  if (two && v.kidfit?.s === 'care') { const c = S.prefs.kid?.care; return A1('n', cap(kn) + '’s at daycare then,', c?.to ? 'until ' + hmS(c.to) + '.' : 'so it’s one for another day.', 'At daycare then'); }
  if (/^for younger/.test(v.hard)) return A1('n', cap(kn) + ' may be past it:', 'it’s ' + v.hard + '.', 'For younger ones'); if (v.hard) return /^for /.test(v.hard) ? A1('n', 'Not yet for ' + kn + ':', 'it’s ' + v.hard + '.', 'Not yet for ' + kn) : A1('n', 'It’s too much for ' + kn + ':', (/^(an?|the) /.test(v.hard) ? 'it’s ' : 'there’s ') + v.hard + '.', 'Too much for ' + kn);
  if (v.fit.s === 'out' && v.fit.why === 'shift' && !two) return v.kidfit?.s === 'ok' ? A1('y', kidName() ? 'Good for you and ' + kidName() + ',' : 'Good for the two of you,', 'while ' + (WEB ? 'you work' : herOr('she') + ' works') + ' until ' + hmS(v.fit.w[0]) + '.', kidName() ? 'You and ' + kidName() : 'The two of you') : A1('w', (WEB ? 'You work' : her + ' works') + ' until ' + hmS(v.fit.w[0]) + ',', 'so it isn’t one for all of you.', WEB ? 'You work' : her + ' works');
  if (v.risk) { const p = v.risk.p; return A1('n', WETSAY[v.risk.k] + ',', p ? p + '% around ' + hmS(v.risk.at) + ', and it’s outdoors.' : 'and it’s outdoors.', WETSAY[v.risk.k]); }
  if (v.nap === 'cuts') return A1('n', 'It cuts into the nap,', 'which is ' + span0(v.n0, v.n1) + '.', 'Cuts into the nap');
  if (v.late || (v.fit.s === 'out' && v.fit.why !== 'shift' && !two)) return A1('n', 'It runs past bedtime:', 'you’d be home around ' + hmS(v.hm) + '.', 'Past bedtime');
  if (v.fit.s === 'iffy' && !two) return A1('w', WEB ? 'If you’re home in time:' : 'If ' + herOr() + '’s home in time:', (WEB ? 'you work' : herOr('she') + ' works') + ' until ' + hmS(v.fit.w[0]) + '.', WEB ? 'If you’re home in time' : 'If ' + herOr() + '’s home in time');
  const day = v.day === today(), sure = v.fit.s === 'open', a = day ? 'You can make it,' : sure && !WEB ? 'You’re free,' : '';
  const b = v.nap === 'before' ? (v.gap >= 20 ? 'and you’re home before the nap.' : 'and you’re home just in time for the nap.') : v.nap === 'late' ? 'and it ends right as the nap starts.' : v.nap === 'car' ? 'and the drive could be the nap.' : v.s >= 1020 ? (v.hm <= v.bed + 5 ? 'and you’re home by bedtime.' : 'and it’s right around bedtime.') : v.nap === 'after' || v.nap === 'wake' ? 'and it’s after the nap.' : 'and nothing’s in the way.';
  return a ? A1('y', a, b, day ? 'You can make it' : 'You’re free') : A1('y', cap(b.replace(/^and /, '')), '', cap(b.replace(/^and /, '').replace(/\.$/, '')));
};
const answerHtml = q => U.c(q.k === 'm' ? '' : q.k, q.a) + (q.b ? ' ' + esc(q.b) : '');
// WHEN IT IS, in a sentence: "This morning at 10:30." "Thursday at 11 AM." "Today, 10 to 4."
const partOf = m => (m < 720 ? 'morning' : m < 1020 ? 'afternoon' : 'evening');
const dayAtSay = (d, m = null) => { const t = today(); return d === t ? (m == null ? 'Today' : m >= 1020 ? 'Tonight' : m < 720 && clock() < 720 ? 'This morning' : m >= 720 ? 'This afternoon' : 'Today') : d === t + 1 ? 'Tomorrow' : d > t && d < t + 7 ? D.sayDay(d, { weekday: 'long' }) : D.sayDay(d, { month: 'long', day: 'numeric' }); };
const whenSay = r => (r.start < 0 ? dayAtSay(r.day) + ', any time.' : r.end - r.start >= LONGDAY ? (r.start >= 1020 ? dayAtSay(r.day, r.start) + ' from ' + (r.day === today() ? hmB(r.start) : hmS(r.start)) + '.' : dayAtSay(r.day) + ', ' + hmS(r.start) + ' to ' + hmS(r.end) + '.') : dayAtSay(r.day, r.start) + ' at ' + hmS(r.start) + '.');
// WHEN TO LEAVE, and what that means for the rest of the day (Home's picks)
const homeSay = v => v.nap === 'before' ? (v.gap >= 50 ? 'You’re home ' + durSay(v.gap) + ' before the nap.' : v.gap >= 15 ? 'You’re home before the nap.' : 'You’re home just in time for the nap.') : v.nap === 'late' ? 'You’re home a little into the nap.' : v.nap === 'car' ? 'The drive could be the nap.' : v.nap === 'cuts' ? 'It cuts into the nap.' : v.s >= 1020 || v.hm > v.bed - 45 ? (v.hm <= v.bed + 5 ? 'You’re home by bedtime.' : v.late ? 'You’re home around ' + hmS(v.hm) + ', past bedtime.' : 'You’re home right around bedtime.') : v.outd && v.hm <= v.set ? 'You’re home before dark.' : 'You’re home by ' + hmS(v.hm) + '.';
const leaveSay = v => { const m = v.day === today() ? v.lv - clock() : null; return m == null ? ['y', 'Leave at ' + hmS(v.lv) + '.'] : m > 90 ? ['y', 'Leave at ' + hmS(v.lv) + '.'] : m > 1 ? ['y', 'Leave in ' + durSay(m) + '.'] : v.flex || v.p ? ['y', 'Leave whenever you’re ready.'] : m > -v.dr ? ['n', 'Leave now.'] : ['n', 'It has started.']; };
// THE FACTS after it: "At 10:30, free, 20 minutes away. Usually quiet."
const factsOf = v => { const r = v.r, L = [], price = r ? priceOf(r) : v.p?.free || v.p?.cost === 0 ? 'Free' : v.p?.cost ? '$'.repeat(Math.min(3, v.p.cost)) : ''; if (r && !v.flex && r.start >= 0) L.push('at ' + hmN(r.start)); else if (r && v.flex && !v.allday) L.push(span0(v.open[0], v.open[1])); if (price) L.push(price === 'Free' ? 'free' : price); L.push(awaySay(v.dr)); const cr = r ? CROWDSAY[crowd(r).level] : ''; return cap(L.join(', ')) + '.' + (cr ? ' ' + cap(cr) + '.' : ''); };
// what's worth saying about an event in a few words, on a line: where, and one thing to know
const lineOf = (r, v = null) => { const pl0 = r.place ? shortPlace(r.place) : r.town || ''; const q = v ? answerOf(v) : null; return (pl0 ? esc(pl0) + (r.town ? ', ' + esc(r.town) : '') + '. ' : '') + (q && q.k !== 'y' && q.k !== 'm' ? U.c(q.k, q.sh + '.') : esc(cap(ACTSAY[D.actOf(r, aboutOf(r)).n]) + (crowd(r).level === 0 ? ', usually quiet' : crowd(r).level === 3 ? ', very busy' : '') + '.')); };
const shortPlace = s => String(s).replace(/^The /, '').replace(/^Lexington (Public Library )/, '$1').split(' · ')[0].split(/,\s/)[0].trim();

// her shift that day, [from, to]: its own hours from the calendar; for an all-day entry, 7 until the family time starts
const shiftOf = d => { const w = S.cal?.work?.[d], a = w?.s ?? 420; return [a, w?.e > a ? w.e : Math.max(a, winOf(d)[0])]; };
// THE DAY'S LINE on the ground: the nap, her shift, what's planned (or the pick), from what the day holds
const groundOf = (day, { pick = null, marks = [], done = false, own = '' } = {}) => {   // own: the plan the page is about; its words come first
  const kid = little(), [n0, n1] = NAP(day), S0 = [], M0 = [], set = sunSet(day), w = isWork(day) ? winOf(day) : null, t = today(), c = day === t ? clock() : null;
  if (w && !WEB) {   // her words over the part of the shift on the line (before the nap, when it starts before it); home once it's over and the family time has begun
    const [a, b] = shiftOf(day), home = Math.max(w[0], b); S0.push([a, b, 'work']);
    if (Math.min(b, G19) > Math.max(a, G7)) M0.push([(Math.max(G7, a) + Math.min(a < n0 ? n0 : G19, b)) / 2, (herName() || 'She') + ' works', 'c', 'w', 3]); if (home < G19) M0.push([home, 'Home at ' + hmB(home), 'c', 'w', 2]);
  }
  for (const p of WEB ? (S.rplans ?? []).filter(p => p.day === day) : plansOn(day)) { if (p.start < 0) continue; const lv = WEB ? p.start - 30 : leaveAt(p) ?? p.start, back = WEB ? Math.ceil((p.end + 20) / 5) * 5 : homeOf(p), v = Math.min(G19, back), past = done || (c != null && v < c); S0.push([lv, v, past ? 'dn' : p.maybe ? 'gh' : 'ink']); M0.push([(lv + v) / 2, past ? p.title.slice(0, 18) : (lv > 1020 || p.home ? hmB(lv) + ' to ' + hmB(back) : 'Out until ' + hmB(back)), 'c', '', p.id === own ? 7 : 4]); }
  if (pick && !S0.some(([a, b, k]) => (k === 'ink' || k === 'gh') && a < pick[1] && b > pick[0])) S0.push([pick[0], pick[1], pick[2] ?? 'gh']);
  if (kid) { const past = c != null && c > n1; S0.push([n0, n1, past ? 'dn' : 'nap']); M0.push([(n0 + n1) / 2, c != null && c >= n0 && c < n1 ? 'Nap until ' + hm0(n1) : 'Nap', 'c', past ? '' : 'z', 5]); M0.push([BED(), 'Bed ' + hmB(BED()), 'r', '', 1]); }
  if (!w && set < G19 && !(c != null && c > set + 5)) M0.push([Math.min(set + 21, 1110), 'Dark ' + hm0(set), 'r', '', 2]);
  return { S: S0, marks: [...M0, ...marks], dark: set, at: c };
};
