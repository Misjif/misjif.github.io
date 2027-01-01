'use strict';
// Lexington Family Events 3.0: What the Home screen widget shows.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).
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
// a long name cut where it can be: before its colon or dash, then before its place ("Light Up Lex: drive-in Christmas light show" is
// "Light Up Lex"). The phone uses it where the whole one doesn't fit
const nameShort = t => { const s = String(t ?? ''); if (s.length <= 26) return s; let a = s.split(/: | [-–—|] | \(/)[0]; if (a.length > 30) a = a.split(/ (?:at|in|@) /)[0]; return a.length >= 6 ? a : s; };
const shorter = t => (n => n === t ? {} : { ts: n })(nameShort(t));
// a name that says its own place, or enough of it: "Storytime at Joseph-Beth" is at Joseph-Beth Booksellers
const saysPlace = (t, pl) => t.includes(pl) || (w => w.length > 4 && !/^(Central|Kentucky|Lexington|Bluegrass|Fayette|North|South|Eastside|Northside|Downtown|Public)$/i.test(w) && t.includes(w))(pl.split(/\s+/)[0]);
// a place's row says what it costs, or how far it is when that isn't known
const pickNote = p => (p.cost === 0 || /\$\s?\d/.test(p.costNote ?? '') ? priceOfP(p) : minsShort(minsToPl(p)));
// 3.0: IT SAYS WHAT HOME SAYS: the first answer, the day it's on as a line, then the next plan and somewhere open now. Worked out here,
// drawn by the phone. A lead is good until `u`: the phone shows the first one that still is, so the widget stays right between refreshes
const widgetLeads = () => {
  const t = today(), c = clock(), out = [], w1 = d => (d === t ? '' : d === t + 1 ? 'Tomorrow' : wdLong(d)), ms = (d, m) => D.msOf(d, Math.max(0, Math.min(1439, m)));
  const line = (d, pick) => { const g = groundOf(d, { pick }); return { S: g.S.map(([a, b, k]) => [Math.round(a), Math.round(b), k]), M: g.marks.map(([m, w, al = 'c', cl = '', pr = 1]) => [Math.round(m), w, al, cl, pr]), dk: g.dark ?? 0 }; };
  for (let d = t; d <= t + 3 && out.length < 8; d++) {
    const pls = plansOn(d).filter(p => !p.maybe && (d > t || p.start < 0 || endOf(p) > c)), when = w1(d);
    for (const p of pls) {
      const v = visitOf({ pl: p }), lv = p.start >= 0 ? leaveAt(p) : null, at = p.start < 0 ? '' : d === t ? hmB(p.start) : hmS(p.start), pl0 = p.place ? shortPlace(p.place) : '', own = !pl0 || p.src === 'idea' || saysPlace(p.title, pl0), nm = nameShort(p.title) + (own ? '' : ' at ' + pl0);
      out.push({ k: 'plan', d, u: ms(d, p.start < 0 ? 1200 : endOf(p) + 10), lv: lv == null ? 0 : ms(d, lv), st: p.start >= 0 ? ms(d, p.start) : 0, hm: ms(d, v.hm), h: lv == null ? p.title : 'Leave at ' + hmS(lv), h2: 'Home by ' + hmS(v.hm), t: p.title, p: nm + (at ? (/\bat\b/i.test(nm) ? ', ' : '') + ' at ' + at : '').replace(/^, +/, ', '), ...shorter(p.title), ...(lv != null && d === t ? { nm } : {}), w: when, pg: p.id, a: artFor(artOfPlan(p)), l: line(d, null) });   // 3.3 nm: its name for holding the app's icon, "Storytime at Joseph-Beth"
    }
    if (pls.length) continue;
    if (keptFree(d)) { if (d === t && c < 1140) out.push({ k: 'rest', d, u: ms(d, 1140), h: 'Kept free', p: 'On purpose. Nothing to pack.', w: when, s: [{ t: ms(d, 0), u: ms(d, 1140), i: 'leaf', h: 'Kept free', p: 'On purpose. Nothing to pack.', any: 1 }], l: line(d, null) }); continue; }
    for (const o of (d === t ? nextList().filter(o => o.day === t && !o.pl) : picksFor(d)).slice(0, 3)) {
      const v = visitOfPick(o), n = titleOf(o), nap = v.nap === 'before' ? ', and home before the nap' : v.nap === 'after' ? ', after the nap' : '', any = v.flex || !!o.p, st = o.p ? statusWords(o.p, d).t : v.allday ? 'Any time' : 'Until ' + hmS(v.open[1]);
      const at = hmB(v.s), nm = x => (any ? x : x + (/\bat\b/i.test(x) ? ', ' : ' at ') + at); out.push({ k: 'pick', d, ...(nameShort(n) === n ? {} : { hs: nm(nameShort(n)) }), u: ms(d, any ? Math.max(v.e, (v.open?.[1] ?? v.e)) - 45 : v.lv + 10), h: nm(n), p: any ? st + '. ' + cap(awaySay(v.dr)) + '.' : 'Leave at ' + hmS(v.lv) + nap + '.', w: when, ...(o.r ? { o: o.r.id } : { i: o.p.id }), a: artFor(o.r ? artOf(o.r) : artOfP(o.p)), s: [{ t: ms(d, o.r ? (v.flex ? v.s : o.r.start) : v.s), u: ms(d, 1439), i: o.r ? icOf(o.r) : o.p.cat?.icon ?? 'pin', h: nameShort(n), p: any ? st + '. ' + cap(awaySay(v.dr)) + '.' : 'Leave at ' + hmS(v.lv).replace(/\u00a0[AP]M$/, '') + (v.nap === 'before' ? ', home before the nap.' : v.nap === 'after' ? ', after the nap.' : '.'), k: 'gh', ...(any && d === t ? { any: 1 } : {}) }], l: line(d, [v.lv, v.hm]) });
    }
  }
  return out;
};
// 3.2: THE DAY'S STOPS, for the widget's line design: leaving, the event, heading back, home, her shift, the nap, bed. Each is
// { t: when it is, a and u: from when to when it shows, i: its icon, h: what, p: a few words, k: its color, c: 1 the phone says how long until it,
//   x: 1 it's the first to go when there's no room, g: the plan (or n: the page) a tap opens, any: 1 at no time of its own }
const homeWords = (d, hm) => {
  if (!little()) return ''; const [n0, n1] = NAP(d), bed = BED(), gap = n0 - hm, late = bed - hm;
  return hm <= n0 ? (gap >= 50 && gap <= 70 ? 'An hour before the nap.' : gap >= 20 ? cap(durSay(gap)) + ' before the nap.' : 'Just in time for the nap.') : hm < n1 ? 'A little into the nap.' : late < 0 ? 'A little past bedtime.' : late < 20 ? 'Right at bedtime.' : late <= 75 ? 'With time for a bath.' : hm >= 960 && hm <= 1080 ? 'In time for dinner.' : hm <= sunSet(d) ? 'Before dark.' : '';
};
const planWords = pl => {
  const o = srcOf(pl), r = o.r ?? null, pr = r ? priceOf(r) : ''; if (TIXON && tixOf(pl.id).length) return 'Your tickets are in the app.';
  if (o.p) { const c = priceOfP(o.p), st = statusWords(o.p, pl.day); return (c === 'Free' || /\d/.test(c) ? c + '. ' : '') + st.t + '.'; }
  if (r && (r.drive || D.driveThru(r))) return (pr ? cap(pr) + '. ' : '') + 'You stay in the car.';
  const cr = r ? CROWDSAY[crowd(r).level] : ''; return pr || cr ? cap([pr === 'Free' ? 'free' : pr, cr].filter(Boolean).join(', and ')) + '.' : planWhere(pl) ? planWhere(pl) + '.' : '';
};
const widgetStops = d => {
  const L = [], kid = little(), [n0, n1] = NAP(d), T = m => D.msOf(d, Math.max(0, Math.min(1439, m))), put = (m, u, i, h, p, o = {}) => L.push({ t: T(m), u: T(u), i, h, ...(p ? { p } : {}), ...o }), pls = plansOn(d).filter(p => !p.maybe && !p.st?.done), w = isWork(d) ? winOf(d) : null, sh = S.cal?.work?.[d], set = sunSet(d);
  if (w && !WEB) { const a = sh?.s ?? 420, e = sh?.e ?? w[0]; put(a, w[0], 'brief', (herName() || 'She') + ' works ' + (a <= 0 && e >= 1380 ? 'all day' : hmB(a) + ' to ' + hmB(e)), kid ? 'So it’s you and ' + kidOr() + '.' : 'Home at ' + hmB(w[0]) + '.', { k: 'work', n: 'week' }); }
  pls.forEach((pl, i) => {
    const o = srcOf(pl), nm = nameShort(pl.title), ic1 = o.r ? icOf(o.r) : o.p ? o.p.cat?.icon ?? 'pin' : ownPl(pl) ? icOfPlan(pl) : pl.src === 'invite' ? 'balloon' : 'calendar', g = { g: pl.id }, left = packLeft(pl);
    if (pl.start < 0) { put(1, 1200, ic1, nm, 'Any time.', { any: 1, k: 'ink', ...g }); return; }
    const lv = leaveAt(pl), by = thereBy(pl), end = endOf(pl), hm = Math.ceil((end + driveOf(pl)) / 5) * 5, nx = pls.slice(i + 1).map(leaveAt).find(x => x != null);
    if (!pl.gone) put(lv, Math.max(by, lv + 5), 'car', 'Leave home', [coldFor(pl) ? 'Take coats.' : '', left ? cap(nw(left)) + ' to pack.' : ''].find(Boolean) ?? '', { c: 1, ...g });
    put(by, by + Math.min(20, Math.max(5, (end - by) / 2)), ic1, nm, planWords(pl), { k: 'ink', ...g });
    put(end, end + 10, 'car', 'Head back', '', { c: 1, a: T(by + 5), ...g });
    if (nx == null || nx > hm + 20) put(hm, hm + 10, 'home', 'Home', homeWords(d, hm), g);
  });
  if (kid) { put(n0, n1, 'moon', 'Nap', 'Until ' + hmB(n1) + '.', { k: 'nap', n: 'kid' }); put(BED(), BED() + 30, 'moon', 'Bed', '', { k: 'nap', n: 'kid' }); }
  if (set < 1140 && !pls.some(p => p.start >= 0 && endOf(p) > set - 60)) put(set, set + 10, 'sunset', 'Dark', '', { x: 1, n: 'week' });
  return L.sort((a, b) => a.t - b.t);
};
// …and where Directions goes: the next plans with a place, until each has begun
const widgetDirs = () => { const t = today(), L = []; for (let d = t; d <= t + 7 && L.length < 6; d++) for (const p of plansOn(d)) { if (p.maybe || p.st?.done) continue; const q = (p.lot?.a && !p.lot.at && !p.parked ? p.lot.a : '') || goesTo(p) || (srcOf(p).p?.addr ?? ''), ll = p.lot?.at && !p.parked ? p.lot.go ?? p.lot.at : null; if (q || ll) L.push({ g: p.id, u: D.msOf(d, p.start < 0 ? 1200 : Math.min(1439, p.start + 20)), q, ...(ll ? { ll } : {}), w: nameShort(p.title) }); } return L; };
// the painting that goes with it, and where its best part is (ui.js, ART)
const artFor = a => { const k = ART[a] ?? ART.family; return [a, k[2] ?? 50, k[3] ?? 60]; };
const widgetPlans = () => { const t = today(), c = clock(), L = []; for (let d = t; d <= t + 21 && L.length < 6; d++) for (const p of plansOn(d)) { if (d === t && p.start >= 0 && endOf(p) <= c) continue; const lv = p.start >= 0 ? leaveAt(p) : null; L.push({ g: p.id, d, u: D.msOf(d, Math.min(1439, p.start < 0 ? 1200 : endOf(p))), t: p.title, ...shorter(p.title), w: d === t ? 'Today' : d < t + 7 ? wdShort(d) : D.sayDay(d, { month: 'short', day: 'numeric' }), r: p.maybe ? 'A maybe' : p.src === 'invite' && p.rsvp != null && p.rsvp >= t ? 'Answer by ' + wdShort(p.rsvp) : lv == null ? 'Any time' : 'Leave ' + hmB(lv), n: p.src === 'invite' && p.rsvp != null && p.rsvp >= t ? 1 : 0 }); } return L; };
// with no plans, this week's picks stand in: something to book, something for the little one, a day out for everyone
const widgetWeek = () => { const wp = weekPicks(), out = []; for (const [slot] of WSLOTS) { const o = wp[slot]?.[0]; if (o) out.push({ s: slot, d: o.d, u: D.msOf(o.d, 1200), t: o.r ? o.r.title : o.p.n, ...shorter(o.r ? o.r.title : o.p.n), w: o.d === today() ? 'Today' : wdShort(o.d), r: o.r ? (o.when ? o.when.split(' · ')[0] : o.r.start >= 0 ? hmB(o.r.start) : 'All day') : pickNote(o.p), ...(o.r ? { o: o.r.id } : { i: o.p.id }) }); } return out.sort((a, b) => (b.s === 'book') - (a.s === 'book') || a.d - b.d); };
// somewhere open right now: the best few, of different kinds, quiet ones first. Each is good while it's open
const widgetOpen = () => {
  const t = today(), c = clock(), w = IDS.dayWeather(S.wx, t, t, c), L = placesOn().filter(p => !hardP(p) && !farP(p) && !offThat({ p }, t)).map(p => ({ p, sw: statusWords(p, t) })).filter(o => (o.sw.k === 'open' || o.sw.k === 'later') && o.sw.st.b && o.sw.st.b - c > 60 && o.p.c !== 'trip').map(o => ({ ...o, sc: IDS.scoreOf(o.p, t, c, S.wx, w, null, false)?.s ?? -999, cr: ideaCrowd(o.p, t) })).filter(o => o.sc > -500).sort((a, b) => b.sc - a.sc), out = [], n = {};
  for (const o of L) { if ((n[o.p.c] ?? 0) >= 2 || out.length >= 8) continue; n[o.p.c] = (n[o.p.c] ?? 0) + 1; out.push({ i: o.p.id, d: t, f: D.msOf(t, Math.max(0, o.sw.k === 'later' ? o.sw.st.a : 0)), u: D.msOf(t, Math.min(1439, o.sw.st.b - 40)), t: o.p.n, ...shorter(o.p.n), r: pickNote(o.p), b: 'Until ' + hmB(o.sw.st.b) }); }
  return out;
};
// an event's line in the tall widget's list: where, and what it's like, in the app's words
const rowSay = r => { const pl = r.place ? shortPlace(r.place) : r.town || '', price = priceOf(r), ac = D.actOf(r, aboutOf(r)).n; return [pl ? pl + '.' : '', cap([price && price.length < 14 ? (price === 'Free' ? 'free' : price) : '', ACTSAY[ac] ?? ''].filter(Boolean).join(', '))].filter(Boolean).join(' ') + (ac || price ? '.' : ''); };
const widgetModel = () => {
  const t = today(), c = clock(), days = [];
  const row = (r, s, lead) => ({ id: r.id, t: r.title, k: r.kind, a: r.start, e: r.end, m: (lead ? D.sayDay(r.day, { weekday: 'short' }) + ' ' + D.partsOf(r.day).n + ' · ' : '') + when(r) + (placeLine(r) ? ' · ' + placeLine(r) : ''), f: r.free ? 1 : 0, y: r.tots || /bab|toddler|infant/i.test(aboutOf(r)?.ages ?? '') ? 1 : 0, n: isNew(r) ? 1 : 0, s: s ?? '', ac: D.actOf(r, aboutOf(r)).n, sv: S.saved[r.id] ? 1 : 0, q: rowSay(r) });
  const on = L => L.filter(o => !offThat(o.r ? o : { r: o }, 0));   // 3.16: without what he called off
  for (let d = t; d < t + 14; d++) {
    const m = dayModel(d), x = D.wxDay(S.wx, d), st = D.dayStory(S.wx, d, t, c), sch = D.schoolOn(d);
    // her work day: its family window (wl: the yellow line), what is iffy in it, and how many are out
    const w = m.work ? winOf(d) : null;
    days.push({ d, hol: D.holidayOn(d) ?? '', school: sch.known && sch.out && !sch.weekend ? sch.name : '', x: x ? { hi: x.hi, lo: x.lo, g: st?.glyph ?? D.skyOf(x.code), long: st?.long ?? '', short: st?.short ?? '', set: x.set, rise: x.rise } : null,
      work: w ? 1 : 0, wl: w ? cap(hers()) + ' work day · iffy ' + D.span(w[0], w[1]) : '', kl: kidLabel(),
      kid: w ? on(live()).filter(r => r.day === d && !r.deal).map(r => ({ r, k: kidFit(r) })).filter(o => o.k?.s === 'ok').slice(0, 4).map(o => row(o.r, '')) : [], iffy: on(m.iffy).map(o => row(o.r, 'Iffy')), out: m.out.length, big: m.big.length, bl: bigTitle(),
      open: on(m.open).map(o => row(o.r)), risky: on(m.risky).map(o => row(o.r, riskWords(o.risk))), clash: m.clash.map(o => row(o.r, clashWords(o.fit.by))), trips: on(m.trips).map(o => row(o.r, o.fit.s === 'iffy' ? 'Iffy' : '')), coming: on(m.coming).slice(0, 5).map(r => row(r, '', true)), deals: m.deals.map(r => ({ t: r.title, u: r.url })) });
  }
  // the widget's filters list the next 3 weeks by date: what fits the family (iffy ones say so), and anything saved
  const up = [];
  for (const r of on(live()).sort((a, b) => a.day - b.day || a.start - b.start)) {
    if (r.deal || r.day > t + 20) continue;
    const sv = !!S.saved[r.id], f = D.fitOf(r, S.cal).s;
    if (!sv && (hardFor(r) || f === 'clash' || f === 'out')) continue;
    up.push({ ...row(r, f === 'iffy' ? 'Iffy' : '', true), d: r.day, tw: r.town ? 1 : 0, wk: [0, 6].includes(D.partsOf(r.day).weekday) ? 1 : 0 });
    if (up.length >= 90) break;
  }
  const wp = weekPicks(), pk = o => ({ ...(o.u ? { u: o.u } : {}), w: pickDay(o.d), k: o.key, t: o.r ? o.r.title : o.p.n, ...shorter(o.r ? o.r.title : o.p.n), m: o.when ?? pickDay(o.d) + ' · ' + (o.p.area || ''), r: o.r ? '' : pickNote(o.p), ...(o.r ? { o: o.r.id } : { p: o.p.id }), d: o.d });
  const lead = widgetLeads(), week = { k: wkState().k, slots: WSLOTS.map(([slot, label]) => ({ s: slot, l: label ?? kidLabel(), c: wp[slot].map(pk) })) };
  return { v: 2, week, at: now(), data: S.at, unit: S.prefs.unit, clk: clockMode(), cal: !!S.cal, now: S.wx?.now ? { t: S.wx.now.t, g: D.skyOf(S.wx.now.code), light: S.wx.now.light, at: S.wxAt ?? 0 } : null, days, up, tips: widgetTips(), out: outingModel(), next: nextModel(), sky: S.prefs.wsky !== false, off: (L => L ? { n: L.length, w: hers(), d: L[0], t: !knownWork() ? 'The weekend’s open' : (herName() || 'She') + '’s off ' + (L[0] === t ? 'today' : L[0] === t + 1 ? 'tomorrow' : L[0] < t + 7 ? wdLong(L[0]) : monDay(L[0])) } : null)(S.prefs.woff === false ? null : offNudge()),
    lead, pls: widgetPlans(), wks: widgetWeek(), opn: S.prefs.wopen === false ? [] : widgetOpen(), stops: Object.fromEntries([...new Set(lead.map(l => l.d).concat(t))].map(d => [d, widgetStops(d)])), dirs: widgetDirs(), alarm: S.prefs.walarm !== false, shut: wshutOf(),
    fence: S.prefs.wfence !== false, fenceHome: S.prefs.wfenceHome === true, bed: BED(), day: fenceDays(), dream: S.prefs.dream === true };
};
// 3.3: YOUR DAY ON THE FARM'S FENCE, for the moving wallpaper (SkyWallpaper, Fence.java), today's and tomorrow's (for a night the app isn't
// opened): the hill's own stretches (groundOf), out and the nap, when it gets dark, and bed. Never a name, a title or a place: it's for the lock screen
const fenceDays = () => [today(), today() + 1].map(d => {
  const g = groundOf(d), [n0, n1] = NAP(d), kid = little(), S0 = [];
  for (const [a, b, k] of g.S) { const nap = k === 'nap' || (k === 'dn' && kid && a === n0 && b === n1); if (nap || k === 'ink' || k === 'gh' || k === 'dn') S0.push([Math.round(a), Math.round(b), nap ? 'nap' : 'out']); }   // her shift (work) isn't on it
  return { d, S: S0, dark: Math.round(g.dark ?? 0), bed: BED() };
});
// 3.3: the shutter's look, his pick (Settings, The widget): frost unless he picked another (Shutter.java draws them)
const wshutOf = () => (['plain', 'curtain', 'night', 'slats'].includes(S.prefs.wshut) ? S.prefs.wshut : 'frost');
// handed to the phone a moment after things settle; `wait` 0: now (the widget's picture in Settings is drawn from what the phone has)
let wt, sent = ''; const toWidget = (wait = 800) => { if (!A?.widget || BG) return; clearTimeout(wt); const go = () => { try { const m = widgetModel(), at = m.at; delete m.at; const j = JSON.stringify(m); if (j !== sent || now() - wAt > 30 * 60000) { sent = j; wAt = now(); m.at = at; A.widget(JSON.stringify(m)); } } catch (e) { console.log('widget: ' + e.message); } }; if (wait) wt = setTimeout(go, wait); else go(); };
let wAt = 0;
// 2.4: NEXT UP, for its small widget: the next plan this week that isn't over (with when to leave), else nothing
const nextModel = () => { const t = today(), c = clock(); for (let d = t; d <= t + 7; d++) for (const pl of plansOn(d)) { if (d === t && endOf(pl) <= c) continue; const lv = pl.start >= 0 ? leaveAt(pl) : null, r = find(pl.ref); return { t: pl.title, day: d, at: pl.start >= 0 ? D.msOf(d, pl.start) : 0, leave: lv == null ? 0 : D.msOf(d, lv), where: r?.place ? String(r.place).split(' · ')[0].slice(0, 40) : '' }; } return null; };
