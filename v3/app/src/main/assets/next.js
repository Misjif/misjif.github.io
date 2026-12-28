'use strict';
// Lexington Family Events 3.0: the picks: the best few things for what's left of today (else tomorrow), and the low-energy day.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).

S.low = store.get('low', 0);
const lowOn = () => S.low === today();   // the low-energy day: one switch, off again by itself tomorrow
// on a plan's day the plan itself, alone. Else what fits, one on the screen at a time, up to eight. 3.10 (his words, 28 Dec: "it only ever
// shows two ... surely there are more available"): when today has few left, tomorrow's come after them, and their label says so
const DECK = 8;
const nextList = () => {
  const pl = WEB ? null : outingNow(); if (pl) return [{ pl }];
  const t = today(), out = [...picksFor(t, DECK)], had = new Set(out.map(sameAs));
  if (out.length < 4) out.push(...picksFor(t + 1, DECK).filter(o => !had.has(sameAs(o))).slice(0, DECK - out.length));
  return out;
};
const sameAs = o => (o.r ? D.seriesOf(o.r) : o.p.id);
// what was first on Home lately counts less for a few days (dayRank, plans.js), or on a rainy week it'd be the same library every morning
S.led = store.get('led', {});
const ledNow = o => { const t = today(), k = sameAs(o); if (o.day !== t || S.led[k] === t) return; S.led = { ...Object.fromEntries(Object.entries(S.led).filter(([, d]) => t - d < 7)), [k]: t }; store.set('led', S.led); };
const ledLess = (key, day) => { const n = day - (S.led?.[key] ?? -99); return n >= 1 && n <= 3 ? 16 - 4 * n : 0; };   // 12 the day after, then 8, then 4; nothing today, so it holds still while he looks
// what everything worked out depends on: when it changes, the sums are done again (each plan's day and time, the stars and the ratings too)
const worldKey = () => [today(), Math.floor(clock() / 10), S.at, S.wxAt, S.parkV, S.cal?.at ?? 0, Object.values(S.plans).map(p => p.id + '@' + p.start).join(), Object.keys(S.saved).join(), Object.values(S.history ?? {}).map(h => [h.score, h.liked, h.again, h.kid].join(':')).join(), S.prefs.shift, JSON.stringify(S.prefs.kid ?? null), JSON.stringify(S.prefs.nap ?? null), S.prefs.home, S.prefs.bed, JSON.stringify(S.wins), Object.keys(S.about).length, Object.keys(GEO).length, lowOn(), JSON.stringify(S.mode), Object.keys(S.reg).length, JSON.stringify(S.book).length, optKey()].join('|');
let pfMemo = { k: '', v: new Map() };   // worked out once per change: every place and event against the day is a lot of sums
// a mix, not the top of the list: six libraries in a row used to be thrown out one by one until the tries ran out, and two were left (3.10).
// Each time a kind has been picked, the next one of it counts less (a branch library most: they're much alike), and until there's an event
// among them the events move up. The first is always the best there is; what's a poor fit comes up only when nothing else is left
const mixOf = L => {
  const fit = L.filter(o => o.s >= 16), left = fit.length ? fit : L.slice(0, 3), out = [], n = new Map(), kind = o => (o.r ? 'e' + o.r.kind : o.p.c), had = new Set();
  while (out.length < DECK && left.length) {
    const ev = out.some(o => o.r); let b = 0, bs = -1e9;
    left.forEach((o, i) => { const k = kind(o), s = o.s - (k === 'library' ? 22 : 14) * (n.get(k) ?? 0) - (out.length && kind(out.at(-1)) === k ? 10 : 0) + (o.r && !ev ? 6 * out.length : 0); if (s > bs) { bs = s; b = i; } });
    const o = left.splice(b, 1)[0]; if (had.has(sameAs(o))) continue;
    had.add(sameAs(o)); n.set(kind(o), (n.get(kind(o)) ?? 0) + 1); out.push(o);
  }
  return out;
};
const picksFor = (day, n = 3, skip = []) => {
  const k = worldKey();
  if (pfMemo.k !== k) pfMemo = { k, v: new Map() };
  const q = day + '|' + skip.join(','); let L = pfMemo.v.get(q);
  if (!L) { const R = dayRank(day, lowOn() && day === today() ? 'low' : 'ok'); if (skip.length) R.out = R.out.filter(o => !skip.includes(o.key)); L = mixOf(R.out).map(o => withBackup(o, R)); pfMemo.v.set(q, L); }
  return L.slice(0, n);
};
const NEXT_ACTS = {
  nxdir: b => { const pl = S.plans[b.dataset.p]; if (!pl) return; const where = goesTo(pl) || srcOf(pl).p?.addr || ''; lotGo(pl, where); },   // 2.12: in his maps app (3.6: to the lot the plan keeps, until We've parked)
  lowday: () => { S.low = lowOn() ? 0 : today(); store.set('low', S.low); S.nextI = 0; paint(); if (!lowOn()) toast('Everything’s back'); },
  mkyes: b => rsvpSet(b.dataset.p, 'yes'),   // 3.7: a maybe made a yes is Going (plans.js); the name kept for older taps
  pencil: b => { const r = find(b.dataset.id), d = +b.dataset.d; const p = r ? planOfEvent(r) : (() => { const x = ideaById(b.dataset.id); return x ? planOfPlace(x, d, +b.dataset.s, +b.dataset.e) : null; })(); if (!p) return; addPlan({ ...p, maybe: true }); closePnl(); toast('Penciled in: a maybe, not in your calendar'); paint(); },
};
