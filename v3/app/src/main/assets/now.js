'use strict';
// Lexington Family Events 3.0: what a day holds (what fits, what doesn't and why), the week's picks, and the two of you. Home's pages are in home.js.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).
// TODAY
const dayModel = day => {
  const all = live(), rows = all.filter(r => r.day === day && (r.town || r.deal || !farEv(r))).sort(byTime);
  const deals = rows.filter(r => r.deal && !r.town), evs = rows.filter(r => !r.deal && !r.town), trips = [], open = [], iffy = [], risky = [], clash = [], out = [], big = [];
  // on her work day: iffy inside the window, out before it (her shift) or after it (bedtime); day trips go by the same rule
  for (const r of rows.filter(r => !r.deal)) {
    const hard = hardFor(r); if (hard) { big.push({ r, hard }); continue; }   // a hike or an older kids' program: folded away, whatever the day
    const fit = D.fitOf(r, S.cal);
    if (fit.s === 'out') out.push({ r, fit });
    else if (r.town) trips.push({ r, fit });
    else if (fit.s === 'clash') clash.push({ r, fit });
    else { const risk = D.riskOf(r, S.wx, aboutOf(r)); (risk ? risky : fit.s === 'iffy' ? iffy : open).push({ r, risk, fit }); }
  }
  const shown = new Set(evs.map(D.seriesOf)), seen = new Set(), later = [];
  for (const r of all.filter(r => r.day > day && r.day <= day + 14 && !r.deal && !r.town && !farEv(r)).sort(byTime)) { const k = D.seriesOf(r); if (shown.has(k) || seen.has(k)) continue; seen.add(k); const s = D.fitOf(r, S.cal).s; if (s !== 'clash' && s !== 'out' && !hardFor(r)) later.push(r); }
  const coming = [...later.filter(r => seriesCount(r) <= 3), ...later.filter(r => seriesCount(r) > 3)].slice(0, 6).sort(byTime);
  return { deals, open, iffy, risky, clash, out, trips, big, coming, n: evs.length, work: S.cal?.work?.[day] ?? null };
};
const tidbits = (day, m) => {
  const t = today(), out = [], sch = D.schoolOn(day), x = D.wxDay(S.wx, day);
  if (sch.known && sch.out && !sch.weekend) { const back = D.backToSchool(day), brk = /break/i.test(sch.name); out.push({ icon: 'school', text: brk && back ? sch.name + ': no school until ' + shortDay(back) : brk ? sch.name : (/^maybe/i.test(sch.name) ? 'Maybe no' : 'No') + ' Fayette County school ' + (day === t ? 'today' : 'that day') }); }
  else for (let d = day + 1; d <= day + 4; d++) { const s = D.schoolOn(d); if (s.known && s.out && !s.weekend && s.name !== 'Summer break') { out.push({ icon: 'school', text: (/break/i.test(s.name) ? s.name + ' starts ' : /^maybe/i.test(s.name) ? 'Maybe no school ' : 'No school ') + nextWord(d, day) }); break; } }
  for (let d = day + 1; d <= day + 6; d++) { const h = D.holidayOn(d); if (h) { out.push({ icon: 'sparkle', text: h + ' is ' + nextWord(d, day) }); break; } }
  const lights = [...m.open, ...m.iffy, ...m.risky].map(o => o.r).find(r => /\blights?\b|luminar|glow/i.test(r.title));
  if (x?.set > 0 && lights) out.push({ icon: 'sunset', text: 'Sunset ' + D.hm(x.set) + ': ' + lights.title.replace(/ at the .*$/i, '') + ' looks best after ' + D.hm(x.set + 30) });
  const free = [...m.open, ...m.iffy].filter(o => o.r.free).length;
  if (free >= 2) out.push({ icon: 'tag', text: free + ' free events' + (m.work ? ' in the family window' : S.cal ? ' fit your day' : ' ' + (day === t ? 'today' : 'that day')) });
  const busiest = [...m.open, ...m.iffy, ...m.risky].map(o => o.r).sort((a, b) => crowd(b).s - crowd(a).s)[0];
  if (busiest && crowd(busiest).level >= 2) out.push({ icon: 'people', text: 'Likely busiest: ' + busiest.title + ' (' + crowd(busiest).word.toLowerCase() + ')' });
  const wkd = D.partsOf(day).weekday;
  if (wkd >= 4 && wkd <= 5) { const pick = [6, 0].map(w => day + ((w - wkd + 7) % 7)).map(d => ({ d, x: D.wxDay(S.wx, d) })).filter(o => o.x).sort((a, b) => a.x.p - b.x.p || Math.abs(a.x.hi - 18) - Math.abs(b.x.hi - 18))[0]; if (pick && pick.x.p <= 40) out.push({ icon: 'sun', text: D.sayDay(pick.d, { weekday: 'long' }) + ' looks best for outdoor plans this weekend: ' + deg(pick.x.hi) + ', ' + pick.x.p + '% rain' }); }
  const nw = new Set(live().filter(isNew).map(D.seriesOf)).size;
  if (day === t && nw) out.push({ icon: 'sparkle', text: nw + ' new event' + (nw === 1 ? '' : 's') + ' added this week' });
  return out.slice(0, 4);
};
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
// THIS WEEK: three picks for the next seven days, for the widget. Something for the family to book ahead
// (her days off first), a day trip for him and the little one (not on a daycare day), and a place from Ideas on one of her days off.
// Each refreshes on its own; what he turned down is kept until the week changes (weeks start on Monday)
const weekKey = () => { const t = today(); return t - ((D.partsOf(t).weekday + 6) % 7); };
const wkState = () => { if (S.wk?.k !== weekKey()) { S.wk = { k: weekKey(), skip: { book: [], kid: [], fam: [] } }; store.set('wk', S.wk); } return S.wk; };
let wpMemo = null;   // worked out once per change: every place on seven days is a lot of sums
const weekPicks = () => {
  const memo = [today(), Math.floor(clock() / 30), JSON.stringify(wkState().skip), offKey(), S.at, S.wxAt, S.cal?.at ?? 0, JSON.stringify(S.book), S.prefs.shift, JSON.stringify(S.prefs.kid ?? null), JSON.stringify(S.wins), Object.keys(S.reg).length, Object.keys(S.about).length, optKey()].join('|');   // an event's details can make it one to book
  if (wpMemo?.k === memo) return wpMemo.v;
  wpMemo = { k: memo, v: pickWeek() }; return wpMemo.v;
};
const pickWeek = () => {
  const t = today(), skip = wkState().skip, days = Array.from({ length: 7 }, (_, i) => t + i), care = d => !!S.prefs.kid?.care?.days?.includes(D.partsOf(d).weekday);
  const top = (list, n = 5) => { const seen = new Set(), out = []; for (const o of list.sort((a, b) => b.s - a.s)) { if (seen.has(o.key) || offThat(o, o.d)) continue; seen.add(o.key); out.push(o); if (out.length === n) break; } return out; };
  const book = bookList().filter(o => o.b.state !== 'full' && o.b.state !== 'closed' && o.r.day <= t + 35 && !skip.book.includes(o.k)).map(o => ({ key: o.k, r: o.r, d: o.r.day, u: uColor(o.u), ui: uInk(o.u), s: 100 + (3 - Math.max(0, UORDER.indexOf(o.u?.band))) * 25 + (o.u?.score ?? 0) * 20 - (o.f.s === 'iffy' ? 30 : 0) - (o.later ? 10 : 0), when: urgWords(o, true) + ' · ' + D.sayDay(o.r.day, { weekday: 'short', month: 'short', day: 'numeric' }) }));
  const kid = [], fam = [];
  for (const d of days) {
    const w = IDS.dayWeather(S.wx, d, t, clock()), min = d === t ? Math.max(clock(), 540) : 600;
    if (!care(d)) for (const p of placesOn().filter(p => p.tots && !(actSet() ? hardP(p) : p.hard) && !farP(p))) { const sc = IDS.scoreOf(p, d, min, S.wx, w, null, true); if (sc && !skip.kid.includes(p.id)) kid.push({ key: p.id, p, d, s: sc.s + (p.c === 'trip' ? 15 : 0) + (isWork(d) ? 4 : 0) }); }   // a trip first; her work days suit him best
    if (!isWork(d)) for (const p of placesOn().filter(p => !hardP(p) && !farP(p))) { const sc = IDS.scoreOf(p, d, min, S.wx, w); if (sc && !skip.fam.includes(p.id)) fam.push({ key: p.id, p, d, s: sc.s + (D.partsOf(d).weekday % 6 === 0 ? 6 : 0) }); }
  }
  return { book: top(book), kid: top(kid), fam: top(fam) };
};
// the picks he turned down on the widget become the app's too
const takeWidgetSkips = () => { try { const w = JSON.parse(A?.weekSkips?.() ?? 'null'), s = wkState(); if (!w || w.k !== s.k) return; let n = 0; for (const k of ['book', 'kid', 'fam']) for (const x of w[k] ?? []) if (!s.skip[k].includes(x)) { s.skip[k].push(x); n++; } if (n) store.set('wk', s); } catch {} };
// stars set on the widget join Saved (the widget shows them at once and keeps them until the app takes them)
const takeWidgetStars = () => { try { const q = JSON.parse(A?.widgetStars?.() ?? 'null'); if (!q) return; let n = 0; for (const id in q) { const r = S.events.find(x => x.id === id); if (q[id] && r && !S.saved[id]) { S.saved[id] = r; n++; } else if (!q[id] && S.saved[id]) { delete S.saved[id]; n++; } } if (n) { store.set('saved', S.saved); toWidget(); } } catch (e) { console.log('widget stars: ' + e); } };
const WSLOTS = [['book', 'Book ahead', 'signup'], ['kid', null, 'smile'], ['fam', 'Family day out', 'people']];   // the widget's three
const pickDay = d => (d === today() ? 'Today' : d === today() + 1 ? 'Tomorrow' : D.sayDay(d, { weekday: 'long' })), inDay = d => pickDay(d).replace(/^T(oday|omorrow)$/, 't$1');   // inDay: in the middle of a sentence
// HIM AND THE LITTLE ONE: baby and toddler things he can take him to. Her shifts don't matter here; his own plans, the daycare hours
// on daycare days, and bedtime do. The little one's name, birth month and daycare hours live in the phone's settings only
const kidName = () => String(S.prefs.kid?.name ?? '').trim().slice(0, 24);
const kidLabel = () => (kidName() ? kidName() + ' & me' : 'You & your little one');
const monthsOld = d => { const b = S.prefs.kid?.born; if (!/^\d{4}-\d{2}$/.test(b ?? '')) return null; const P = D.partsOf(d); return (P.year - +b.slice(0, 4)) * 12 + P.month - +b.slice(5, 7); };
// A LITTLE ONE IN THE FAMILY (unless the birth month on the phone says 4 or older): hikes, sports and older kids' programs aren't suggested
const little = () => { const m = monthsOld(today()); return m == null || m < 48; };
const bigTitle = () => (agesSet() || actSet() ? 'Not a fit for ' + (kidName() || 'your little one') : kidName() ? 'Better when ' + kidName() + '’s older' : 'Better for older kids');   // with his own ages or activity set, the list holds what's for younger ones, or too active, as well
const BANDS = [['baby', /\bbab(y|ies)\b|infant|lapsit|\b0 ?(-|to|–) ?18 ?m/i], ['toddler', /toddler|\b18 ?(-|to|–) ?36/i], ['older', /preschool|pre-?k\b|\b3 ?(-|to|–) ?5 ?y|elementary|school.?age|\b6 ?(-|to|–) ?11/i]];
const kidFit = r => {
  const ab = aboutOf(r); if (r.deal || !(r.tots || r.drive || /bab|toddler|infant/i.test(ab?.ages ?? '')) || hardFor(r)) return null;   // a hike tagged for toddlers too is still a hike; 1.19: lights from the car suit them too
  const words = [ab?.agesLong ?? ab?.ages ?? '', r.title].join(' '), bands = BANDS.filter(([, re]) => re.test(words)).map(([k]) => k), m = monthsOld(r.day), mine = m == null ? null : m < 18 ? 'baby' : m < 36 ? 'toddler' : 'older';
  if (mine && bands.length && !bands.includes(mine) && !bands.includes('baby') && !bands.includes('toddler')) return null;   // only for older children
  const near = mine && bands.length && !bands.includes(mine) ? (bands.includes('toddler') ? 'For toddlers, 18 to 36 months' : 'For babies, up to 18 months') : '';
  const a = r.start < 0 ? 540 : r.start, e = r.start < 0 ? 1200 : r.end > r.start ? r.end : r.start + 60, c = S.prefs.kid?.care, bed = BED();
  if (r.start >= (r.drive ? bed : bed - 90)) return { s: 'bed', near };   // 1.19: a drive-through can start up to bedtime, in pajamas; anything else an hour and a half before it
  if (c?.days?.includes(D.partsOf(r.day).weekday) && r.start >= 0 && a < c.to && e > c.from) return { s: 'care', near };
  const f = S.cal ? D.fitOf(r, { ...S.cal, work: {} }) : { s: '?' };
  return f.s === 'clash' ? { s: 'clash', by: f.by, near } : { s: 'ok', near, car: !!r.drive && a >= bed - 90 };
};
// on her work day, before the family window, Today opens on his and the little one's side; a tap switches
const modeOf = sel => (WEB ? 'family' : (S.mode?.d === sel ? S.mode.m : null) ?? (S.prefs.duo !== false && isWork(sel) && (sel !== today() || clock() < winOf(sel)[0]) ? 'kid' : 'family'));
// the events for the two of you that day: ones made for little ones, that miss daycare, bedtime and your own plans
const kidDay = day => { const out = { ok: [], care: [], bed: [], clash: [] }; for (const r of live().filter(r => r.day === day && !r.deal && !farEv(r)).sort(byTime)) { const k = kidFit(r); if (k) out[k.s === 'ok' ? 'ok' : k.s === 'care' ? 'care' : k.s === 'bed' ? 'bed' : 'clash'].push({ r, k }); } return out; };
