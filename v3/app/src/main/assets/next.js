'use strict';
// Lexington Family Events 3.0: the picks: the best few things for what's left of today (else tomorrow), and the low-energy day.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).

S.low = store.get('low', 0);
const lowOn = () => S.low === today();   // the low-energy day: one switch, off again by itself tomorrow
// up to three: on a plan's day the plan itself, alone. Picked as Plan my day picks (plans.js): it fits, it leaves the nap free, least hassle first
const nextList = () => {
  const pl = WEB ? null : outingNow(); if (pl) return [{ pl }];
  const t = today(), out = [];
  for (const d of [t, t + 1]) { out.push(...picksFor(d, 3 - out.length)); if (out.length) break; }
  return out;
};
// what everything worked out depends on: when it changes, the sums are done again (each plan's day and time, the stars and the ratings too)
const worldKey = () => [today(), Math.floor(clock() / 10), S.at, S.wxAt, S.cal?.at ?? 0, Object.values(S.plans).map(p => p.id + '@' + p.start).join(), Object.keys(S.saved).join(), Object.values(S.history ?? {}).map(h => [h.score, h.liked, h.again, h.kid].join(':')).join(), S.prefs.shift, JSON.stringify(S.prefs.kid ?? null), JSON.stringify(S.prefs.nap ?? null), S.prefs.home, S.prefs.bed, JSON.stringify(S.wins), Object.keys(S.about).length, Object.keys(GEO).length, lowOn(), JSON.stringify(S.mode), Object.keys(S.reg).length, JSON.stringify(S.book).length, optKey()].join('|');
let pfMemo = { k: '', v: new Map() };   // worked out once per change: every place and event against the day is a lot of sums
const picksFor = (day, n = 3, skip = []) => {
  const k = worldKey();
  if (pfMemo.k !== k) pfMemo = { k, v: new Map() };
  const q = day + '|' + n + '|' + skip.join(','); if (pfMemo.v.has(q)) return pfMemo.v.get(q);
  const out = [], had = new Set(); for (let i = 0; i < n + 6 && out.length < n; i++) { const o = planMyDay(day, lowOn() && day === today() ? 'low' : 'ok', [...skip, ...had]); if (!o) break; had.add(o.key); if (out.some(x => (x.r && o.r && D.seriesOf(x.r) === D.seriesOf(o.r)) || (x.p && o.p && x.p.c === o.p.c))) continue; out.push(o); }   // three different things
  pfMemo.v.set(q, out); return out;
};
const NEXT_ACTS = {
  nxdir: b => { const pl = S.plans[b.dataset.p]; if (!pl) return; const where = goesTo(pl) || srcOf(pl).p?.addr || ''; if (pl.lot?.at && pl.gone && !pl.parked) navTo('', pl.lot.at, pl.lot.n); else if (where) navTo(where); },   // 2.12: in his maps app
  lowday: () => { S.low = lowOn() ? 0 : today(); store.set('low', S.low); S.nextI = 0; paint(); if (!lowOn()) toast('Everything’s back'); },
  mkyes: b => { const p = S.plans[b.dataset.p]; if (!p) return; delete p.maybe; savePlans(); toCal(p); toast('It’s a yes: planned'); paint(); },
  pencil: b => { const r = find(b.dataset.id), d = +b.dataset.d; const p = r ? planOfEvent(r) : (() => { const x = ideaById(b.dataset.id); return x ? planOfPlace(x, d, +b.dataset.s, +b.dataset.e) : null; })(); if (!p) return; addPlan({ ...p, maybe: true }); closePnl(); toast('Penciled in: a maybe, not in your calendar'); paint(); },
};
