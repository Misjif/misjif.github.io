'use strict';
// Lexington Family Events 2.0: What the Home screen widget shows.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (core.js first, shell.js last).
// THE HOME SCREEN WIDGET: what it shows, worked out here by the app's own rules, and handed to the phone. Temperatures stay in °C.
const widgetTips = () => {
  const t = today(), out = [], week = [];
  for (let d = t; d < t + 7; d++) { const x = D.wxDay(S.wx, d); if (x) week.push({ d, x }); }
  const score = o => o.x.hi - (o.x.p >= 40 ? 15 : o.x.p / 8) - (['rain', 'snow', 'storm', 'drizzle'].includes(D.skyOf(o.x.code)) && o.x.p >= 40 ? 10 : 0);
  if (week.length >= 3) { const b = week.reduce((a, o) => (score(o) > score(a) ? o : a)); out.push({ i: 'sun', l: 'Best day out', v: (b.d === t ? 'Today' : b.d === t + 1 ? 'Tomorrow' : D.sayDay(b.d, { weekday: 'short' })) + ' · ' + deg(b.x.hi) + ', ' + D.SKYWORD[D.skyOf(b.x.code)].toLowerCase(), d: b.d }); }
  const x = D.wxDay(S.wx, t); if (x?.set > 0) out.push({ i: 'sunset', l: 'Sunset today', v: D.hm(x.set) });
  for (let d = t; d < t + 60; d++) { const h = D.holidayOn(d); if (h) { out.push({ i: 'gift', l: 'Next holiday', v: h + ' · ' + (d === t ? 'today' : d === t + 1 ? 'tomorrow' : D.sayDay(d, { month: 'short', day: 'numeric' })), d }); break; } }
  const free = new Set(live().filter(r => r.day < t + 7 && r.free && !r.deal && !r.town && fits(r)).map(D.seriesOf)).size;
  const nx = bookList().find(o => !o.later && o.b.state !== 'full' && o.b.state !== 'closed');
  if (nx) out.push({ i: 'ticket', l: 'Book ahead', v: nx.r.title + ' · ' + bookWords(nx.b), d: nx.r.day, o: nx.r.id });
  out.push({ i: 'tag', l: 'Free, next 7 days', v: free + ' event' + (free === 1 ? '' : 's') });
  return out.slice(0, 4);
};
const widgetModel = () => {
  const t = today(), c = clock(), days = [];
  const row = (r, s, lead) => ({ id: r.id, t: r.title, k: r.kind, a: r.start, e: r.end, m: (lead ? D.sayDay(r.day, { weekday: 'short' }) + ' ' + D.partsOf(r.day).n + ' · ' : '') + when(r) + (placeLine(r) ? ' · ' + placeLine(r) : ''), f: r.free ? 1 : 0, y: r.tots || /bab|toddler|infant/i.test(aboutOf(r)?.ages ?? '') ? 1 : 0, n: isNew(r) ? 1 : 0, s: s ?? '', ac: D.actOf(r, aboutOf(r)).n, sv: S.saved[r.id] ? 1 : 0 });
  for (let d = t; d < t + 14; d++) {
    const m = dayModel(d), x = D.wxDay(S.wx, d), st = D.dayStory(S.wx, d, t, c), sch = D.schoolOn(d);
    // her work day: its family window (wl: the yellow line), what is iffy in it, and how many are out
    const w = m.work ? winOf(d) : null;
    days.push({ d, hol: D.holidayOn(d) ?? '', school: sch.known && sch.out && !sch.weekend ? sch.name : '', x: x ? { hi: x.hi, lo: x.lo, g: st?.glyph ?? D.skyOf(x.code), long: st?.long ?? '', short: st?.short ?? '', set: x.set, rise: x.rise } : null,
      work: w ? 1 : 0, wl: w ? cap(hers()) + ' work day · iffy ' + D.span(w[0], w[1]) : '', kl: kidLabel(),
      kid: w ? live().filter(r => r.day === d && !r.deal).map(r => ({ r, k: kidFit(r) })).filter(o => o.k?.s === 'ok').slice(0, 4).map(o => row(o.r, '')) : [], iffy: m.iffy.map(o => row(o.r, 'Iffy')), out: m.out.length, big: m.big.length, bl: bigTitle(),
      open: m.open.map(o => row(o.r)), risky: m.risky.map(o => row(o.r, riskWords(o.risk))), clash: m.clash.map(o => row(o.r, clashWords(o.fit.by))), trips: m.trips.map(o => row(o.r, o.fit.s === 'iffy' ? 'Iffy' : '')), coming: m.coming.slice(0, 5).map(r => row(r, '', true)), deals: m.deals.map(r => ({ t: r.title, u: r.url })) });
  }
  // the widget's filters list the next 3 weeks by date: what fits the family (iffy ones say so), and anything saved
  const up = [];
  for (const r of live().sort((a, b) => a.day - b.day || a.start - b.start)) {
    if (r.deal || r.day > t + 20) continue;
    const sv = !!S.saved[r.id], f = D.fitOf(r, S.cal).s;
    if (!sv && (hardFor(r) || f === 'clash' || f === 'out')) continue;
    up.push({ ...row(r, f === 'iffy' ? 'Iffy' : '', true), d: r.day, tw: r.town ? 1 : 0, wk: [0, 6].includes(D.partsOf(r.day).weekday) ? 1 : 0 });
    if (up.length >= 90) break;
  }
  const wp = weekPicks(), pk = o => ({ ...(o.u ? { u: o.u } : {}), w: pickDay(o.d), k: o.key, t: o.r ? o.r.title : o.p.n, m: o.when ?? pickDay(o.d) + ' · ' + (o.p.area || ''), ...(o.r ? { o: o.r.id } : { p: o.p.id }), d: o.d });
  const week = { k: wkState().k, slots: WSLOTS.map(([slot, label]) => ({ s: slot, l: label ?? kidLabel(), c: wp[slot].map(pk) })) };
  return { v: 2, week, at: now(), data: S.at, unit: S.prefs.unit, clk: clockMode(), cal: !!S.cal, now: S.wx?.now ? { t: S.wx.now.t, g: D.skyOf(S.wx.now.code), light: S.wx.now.light, at: S.wxAt ?? 0 } : null, days, up, tips: widgetTips(), out: outingModel(), next: nextModel(), sky: S.prefs.wsky !== false, off: (L => L ? { n: L.length, w: hers() } : null)(offNudge()) };
};
let wt, sent = ''; const toWidget = () => { if (!A?.widget || BG) return; clearTimeout(wt); wt = setTimeout(() => { try { const m = widgetModel(), at = m.at; delete m.at; const j = JSON.stringify(m); if (j !== sent || now() - wAt > 30 * 60000) { sent = j; wAt = now(); m.at = at; A.widget(JSON.stringify(m)); } } catch (e) { console.log('widget: ' + e.message); } }, 800); };
let wAt = 0;
// 2.4: NEXT UP, for its small widget: the next plan this week that isn't over (with when to leave), else nothing
const nextModel = () => { const t = today(), c = clock(); for (let d = t; d <= t + 7; d++) for (const pl of plansOn(d)) { if (d === t && endOf(pl) <= c) continue; const lv = pl.start >= 0 ? leaveAt(pl) : null, r = find(pl.ref); return { t: pl.title, day: d, at: pl.start >= 0 ? D.msOf(d, pl.start) : 0, leave: lv == null ? 0 : D.msOf(d, lv), where: r?.place ? String(r.place).split(' · ')[0].slice(0, 40) : '' }; } return null; };
