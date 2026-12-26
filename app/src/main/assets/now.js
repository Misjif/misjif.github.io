'use strict';
// Lexington Family Events 2.0: Now (1.x Today): the day, This week, him and the little one, how active.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (core.js first, shell.js last).
// TODAY
const dayModel = day => {
  const all = live(), rows = all.filter(r => r.day === day).sort(byTime);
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
  for (const r of all.filter(r => r.day > day && r.day <= day + 14 && !r.deal && !r.town).sort(byTime)) { const k = D.seriesOf(r); if (shown.has(k) || seen.has(k)) continue; seen.add(k); const s = D.fitOf(r, S.cal).s; if (s !== 'clash' && s !== 'out' && !hardFor(r)) later.push(r); }
  const coming = [...later.filter(r => seriesCount(r) <= 3), ...later.filter(r => seriesCount(r) > 3)].slice(0, 6).sort(byTime);
  return { deals, open, iffy, risky, clash, out, trips, big, coming, n: evs.length, work: S.cal?.work?.[day] ?? null };
};
const tidbits = (day, m) => {
  const t = today(), out = [], sch = D.schoolOn(day), x = D.wxDay(S.wx, day);
  if (sch.known && sch.out && !sch.weekend) { const back = D.backToSchool(day), brk = /break/i.test(sch.name); out.push({ icon: 'school', text: brk && back ? sch.name + ': no school until ' + shortDay(back) : brk ? sch.name : 'No Fayette County school ' + (day === t ? 'today' : 'that day') }); }
  else for (let d = day + 1; d <= day + 4; d++) { const s = D.schoolOn(d); if (s.known && s.out && !s.weekend && s.name !== 'Summer break') { out.push({ icon: 'school', text: (/break/i.test(s.name) ? s.name + ' starts ' : 'No school ') + nextWord(d, day) }); break; } }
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
const hero = day => {
  const t = today(), c = clock(), x = D.wxDay(S.wx, day), story = D.dayStory(S.wx, day, t, c), isToday = day === t, nowWx = isToday ? S.wx?.now ?? (D.wxHour(S.wx, day, Math.floor(c / 60)) && { ...D.wxHour(S.wx, day, Math.floor(c / 60)) }) : null;
  let phase = 'day';
  if (isToday && x && x.rise > 0 && x.set > 0) phase = c < x.rise - 40 || c > x.set + 40 ? 'night' : c < x.rise + 50 ? 'dawn' : c > x.set - 70 ? 'dusk' : 'day';
  const kind = nowWx ? D.skyOf(nowWx.code) : story?.glyph ?? (x ? D.skyOf(x.code) : 'partly'), hol = D.holidayOn(day), sch = D.schoolOn(day);
  const note = hol || (sch.known && sch.out && !sch.weekend ? sch.name : '');
  const top = (isToday || day === t + 1 ? dayWord(day) + ' · ' : '') + D.sayDay(day, { weekday: 'long' }), big = D.sayDay(day, { month: 'long', day: 'numeric' });   // 1.18: the weekday up top, so the date fits on one line
  let wx = '';
  if (x) {
    // 2.12.2 (23 Dec: "what's the point of having a lil house with Christmas lights if data just covers it?"): the weather sits
    // right under the date and the painted scene below it is left clear. The four chips along the bottom (feels, high and low, rain,
    // sunset) covered the lit house; now the high and low sit under the temperature, as weather apps do, and the rest is one quiet line
    // under the sky's words: how it feels (when that differs), the chance of rain (when the words don't already say it) and sunset
    const words = story?.long ?? D.SKYWORD[kind], feels = nowWx && deg(nowWx.a) !== deg(nowWx.t), rainy = x.p >= 10 && !/%/.test(words);
    const more = [feels ? ic('temp') + 'Feels ' + deg(nowWx.a) : '', rainy ? ic('drop') + x.p + '%' : '', x.set > 0 ? ic('sunset') + 'Sunset ' + D.hm(x.set) : ''].filter(Boolean);
    const said = [feels ? 'Feels like ' + deg(nowWx.a) : '', rainy ? x.p + ' percent chance of rain or snow' : '', x.set > 0 ? 'Sunset at ' + D.hm(x.set) : ''].filter(Boolean);
    const hilo = nowWx ? '<div class="hilo" aria-label="High ' + deg(x.hi) + ', low ' + deg(x.lo) + '"><span aria-hidden="true">' + ic('up', 'sm') + deg(x.hi) + '</span><span aria-hidden="true">' + ic('down', 'sm') + deg(x.lo) + '</span></div>'
      : '<div class="hilo" aria-label="Low ' + deg(x.lo) + '"><span aria-hidden="true">' + ic('down', 'sm') + deg(x.lo) + '</span></div>';   // another day: the big number is its high
    wx = '<div class="hero-wx"><div class="tcol"><button class="temp" data-act="unit" aria-label="' + (nowWx ? 'Now ' : 'High ') + deg(nowWx ? nowWx.t : x.hi) + '. Show in ' + (S.prefs.unit === 'C' ? 'Fahrenheit' : 'Celsius') + '">' + deg(nowWx ? nowWx.t : x.hi) + (nowWx ? '' : '<small>high</small>') + '</button>' + hilo + '</div>' + I.sky(kind, 'big', phase === 'night') +
      '<div class="wxw"><b>' + esc(words) + '</b>' + (more.length ? '<div class="wxmore" role="group" aria-label="' + esc(said.join('. ')) + '">' + more.map(m => '<span aria-hidden="true">' + m + '</span>').join('') + '</div>' : '') + '</div></div>';
  } else wx = '<div class="hero-wx"><div class="wxw"><b>' + (S.wx ? 'No forecast this far ahead yet' : S.loading ? 'Getting the forecast…' : 'No forecast yet') + '</b></div></div>';
  return '<header class="hero painted" data-tone="' + skyTone(skyFile(phase, kind)) + '">' + paintedSky({ phase, kind, day }) + '<div class="hero-top"><div class="when"><div class="dow">' + esc(top) + '</div><div class="date">' + esc(big) + '</div>' + (note ? '<div class="note">' + ic(hol ? 'sparkle' : 'school') + esc(note) + '</div>' : '') + '</div>' +
    '<div class="hero-acts"><button class="round" data-act="refresh" aria-label="Get the newest events">' + ic('refresh', S.loading ? 'spin' : '') + '</button><button class="round avatar" data-act="info" aria-label="Settings, Learn the app, and about">' + (initial() ? '<b>' + esc(initial()) + '</b>' : ic('users')) + '</button></div></div>' + wx + '</header>';
};
const strip = sel => {
  const t = today(); let s = '<div class="strip" role="tablist" aria-label="Days">';
  for (let d = t; d < t + 14; d++) { const x = D.wxDay(S.wx, d), g = x ? D.dayStory(S.wx, d, t, clock())?.glyph ?? D.skyOf(x.code) : null;
    s += '<button class="tile' + (d === sel ? ' on' : '') + (d === t ? ' today' : '') + (isWork(d) ? ' work' : '') + '" data-act="day" data-d="' + d + '" role="tab" aria-selected="' + (d === sel) + '" aria-label="' + esc(longDay(d) + (x ? ', high ' + deg(x.hi) + ', ' + D.SKYWORD[g] : '') + (isWork(d) ? ', ' + hers() + ' work day' : '')) + '"><span class="wd">' + (d === t ? 'Today' : esc(D.sayDay(d, { weekday: 'short' }))) + '</span><span class="dn">' + D.partsOf(d).n + '</span><span class="hi">' + (x ? I.sky(g) + deg(x.hi) : '–') + '</span></button>'; }
  return s + '</div>';
};
const calCard = () => '<div class="callout">' + ic('calendar') + '<div><b>See what fits your day</b><span>Let the app read your phone’s calendar to sort out events that clash with your plans. It never leaves your phone.</span><div class="row">' +
  (S.calState === 'blocked' ? '<button class="btn gold" data-act="settings">Open app settings</button>' : '<button class="btn gold" data-act="askcal">Allow calendar</button>') + '<button class="btn glass" data-act="nocal">Not now</button></div></div></div>';
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
// THIS WEEK: three picks for the next seven days, always first on Today and on the widget. Something for the family to book ahead
// (her days off first), a day trip for him and the little one (not on a daycare day), and a place from Ideas on one of her days off.
// Each refreshes on its own; what he turned down is kept until the week changes (weeks start on Monday)
const weekKey = () => { const t = today(); return t - ((D.partsOf(t).weekday + 6) % 7); };
const wkState = () => { if (S.wk?.k !== weekKey()) { S.wk = { k: weekKey(), skip: { book: [], kid: [], fam: [] } }; store.set('wk', S.wk); } return S.wk; };
let wpMemo = null;   // worked out once per change: every place on seven days is a lot of sums
const weekPicks = () => {
  const memo = [today(), Math.floor(clock() / 30), JSON.stringify(wkState().skip), S.at, S.wxAt, S.cal?.at ?? 0, JSON.stringify(S.book), S.prefs.shift, JSON.stringify(S.prefs.kid ?? null), JSON.stringify(S.wins), Object.keys(S.reg).length, Object.keys(S.about).length].join('|');   // an event's details can make it one to book
  if (wpMemo?.k === memo) return wpMemo.v;
  wpMemo = { k: memo, v: pickWeek() }; return wpMemo.v;
};
const pickWeek = () => {
  const t = today(), skip = wkState().skip, days = Array.from({ length: 7 }, (_, i) => t + i), care = d => !!S.prefs.kid?.care?.days?.includes(D.partsOf(d).weekday);
  const top = (list, n = 5) => { const seen = new Set(), out = []; for (const o of list.sort((a, b) => b.s - a.s)) { if (seen.has(o.key)) continue; seen.add(o.key); out.push(o); if (out.length === n) break; } return out; };
  const book = bookList().filter(o => o.b.state !== 'full' && o.b.state !== 'closed' && o.r.day <= t + 35 && !skip.book.includes(o.k)).map(o => ({ key: o.k, r: o.r, d: o.r.day, u: uColor(o.u), ui: uInk(o.u), s: 100 + (3 - Math.max(0, UORDER.indexOf(o.u?.band))) * 25 + (o.u?.score ?? 0) * 20 - (o.f.s === 'iffy' ? 30 : 0) - (o.later ? 10 : 0), when: urgWords(o, true) + ' · ' + D.sayDay(o.r.day, { weekday: 'short', month: 'short', day: 'numeric' }) }));
  const kid = [], fam = [];
  for (const d of days) {
    const w = IDS.dayWeather(S.wx, d, t, clock()), min = d === t ? Math.max(clock(), 540) : 600;
    if (!care(d)) for (const p of IDS.LIST.filter(p => p.tots && !p.hard)) { const sc = IDS.scoreOf(p, d, min, S.wx, w, null, true); if (sc && !skip.kid.includes(p.id)) kid.push({ key: p.id, p, d, s: sc.s + (p.c === 'trip' ? 15 : 0) + (isWork(d) ? 4 : 0) }); }   // a trip first; her work days suit him best
    if (!isWork(d)) for (const p of IDS.LIST.filter(p => !(little() && p.hard))) { const sc = IDS.scoreOf(p, d, min, S.wx, w); if (sc && !skip.fam.includes(p.id)) fam.push({ key: p.id, p, d, s: sc.s + (D.partsOf(d).weekday % 6 === 0 ? 6 : 0) }); }
  }
  return { book: top(book), kid: top(kid), fam: top(fam) };
};
// the picks he turned down on the widget become the app's too
const takeWidgetSkips = () => { try { const w = JSON.parse(A?.weekSkips?.() ?? 'null'), s = wkState(); if (!w || w.k !== s.k) return; let n = 0; for (const k of ['book', 'kid', 'fam']) for (const x of w[k] ?? []) if (!s.skip[k].includes(x)) { s.skip[k].push(x); n++; } if (n) store.set('wk', s); } catch {} };
// stars set on the widget join Saved (the widget shows them at once and keeps them until the app takes them)
const takeWidgetStars = () => { try { const q = JSON.parse(A?.widgetStars?.() ?? 'null'); if (!q) return; let n = 0; for (const id in q) { const r = S.events.find(x => x.id === id); if (q[id] && r && !S.saved[id]) { S.saved[id] = r; n++; } else if (!q[id] && S.saved[id]) { delete S.saved[id]; n++; } } if (n) { store.set('saved', S.saved); toWidget(); } } catch (e) { console.log('widget stars: ' + e); } };
const WSLOTS = [['book', 'Book ahead', 'signup'], ['kid', null, 'smile'], ['fam', 'Family day out', 'people']];
const pickDay = d => (d === today() ? 'Today' : d === today() + 1 ? 'Tomorrow' : D.sayDay(d, { weekday: 'long' }));
const weekView = () => {
  const w = weekPicks();
  return '<section class="week" aria-label="This week"><div class="wk-head">' + ic('sparkle') + '<h2>This week</h2></div>' + (WEB ? WSLOTS.filter(([x]) => x !== 'kid') : WSLOTS).map(([slot, label, icon]) => { const o = w[slot][0], l = label ?? kidLabel();
    const turned = wkState().skip[slot]?.length > 0;
    if (!o) return '<div class="wk-row none"><div class="wk-ic">' + ic(icon) + '</div><div class="body"><span class="k">' + esc(l) + '</span><span class="m">' + (turned ? 'No more ideas this week' : slot === 'book' ? 'Nothing to book this week' : 'Nothing fits this week') + '</span></div>' + (turned ? '<button class="linkbtn" data-act="wagain" data-slot="' + slot + '">Start over</button>' : '') + '</div>';
    const title = o.r ? o.r.title : o.p.n, when = o.when ?? pickDay(o.d) + ' · ' + (o.p.area || '');
    return '<div class="wk-row ' + slot + '"><button class="ev-hit" data-act="' + (o.r ? 'open' : 'wplace') + '" data-id="' + esc(o.r ? o.r.id : o.p.id) + '" data-d="' + o.d + '" aria-label="' + esc(l + ': ' + title + ', ' + when) + '"></button><div class="wk-ic">' + ic(icon) + '</div><div class="body"><span class="k">' + esc(l) + '</span><b>' + esc(title) + '</b><span class="m' + (o.u ? ' u" style="--u:' + o.u + ';--ui:' + o.ui : '') + '">' + esc(when) + '</span></div>' +
      '<button class="round sm" data-act="wnext" data-slot="' + slot + '" data-key="' + esc(o.key) + '" aria-label="' + esc('Another idea: ' + l) + '">' + ic('refresh') + '</button></div>'; }).join('') + '</section>';
};
// HIM AND THE LITTLE ONE: baby and toddler things he can take him to. Her shifts don't matter here; his own plans, the daycare hours
// on daycare days, and bedtime do. The little one's name, birth month and daycare hours live in the phone's settings only
const kidName = () => String(S.prefs.kid?.name ?? '').trim().slice(0, 24);
const kidLabel = () => (kidName() ? kidName() + ' & me' : 'You & your little one');
const monthsOld = d => { const b = S.prefs.kid?.born; if (!/^\d{4}-\d{2}$/.test(b ?? '')) return null; const P = D.partsOf(d); return (P.year - +b.slice(0, 4)) * 12 + P.month - +b.slice(5, 7); };
// A LITTLE ONE IN THE FAMILY (unless the birth month on the phone says 4 or older): hikes, sports and older kids' programs aren't suggested
const little = () => { const m = monthsOld(today()); return m == null || m < 48; };
const hardFor = r => little() ? D.babyHard(r, aboutOf(r)) : '';
const bigTitle = () => kidName() ? 'Better when ' + kidName() + '’s older' : 'Better for older kids';
const hardLine = why => '<div class="st big">' + ic('alert') + esc('Hard with a little one: ' + why) + '</div>';
// HOW ACTIVE: a tag on every card, and a gauge on its page
const ACTWORD = ['', 'Low activity', 'Medium activity', 'High activity'];
const actTag = (n, why) => '<span class="tag act' + n + '" title="' + esc(why) + '">' + ic('walk') + ACTWORD[n] + '</span>';
const BANDS = [['baby', /\bbab(y|ies)\b|infant|lapsit|\b0 ?(-|to|–) ?18 ?m/i], ['toddler', /toddler|\b18 ?(-|to|–) ?36/i], ['older', /preschool|pre-?k\b|\b3 ?(-|to|–) ?5 ?y|elementary|school.?age|\b6 ?(-|to|–) ?11/i]];
const kidFit = r => {
  const ab = aboutOf(r); if (r.deal || !(r.tots || r.drive || /bab|toddler|infant/i.test(ab?.ages ?? '')) || hardFor(r)) return null;   // a hike tagged for toddlers too is still a hike; 1.19: lights from the car suit them too
  const words = [ab?.agesLong ?? ab?.ages ?? '', r.title].join(' '), bands = BANDS.filter(([, re]) => re.test(words)).map(([k]) => k), m = monthsOld(r.day), mine = m == null ? null : m < 18 ? 'baby' : m < 36 ? 'toddler' : 'older';
  if (mine && bands.length && !bands.includes(mine) && !bands.includes('baby') && !bands.includes('toddler')) return null;   // only for older children
  const near = mine && bands.length && !bands.includes(mine) ? (bands.includes('toddler') ? 'For toddlers, 18 to 36 months' : 'For babies, up to 18 months') : '';
  const a = r.start < 0 ? 540 : r.start, e = r.start < 0 ? 1200 : r.end > r.start ? r.end : r.start + 60, c = S.prefs.kid?.care;
  if (r.start >= (r.drive ? 1140 : 1050)) return { s: 'bed', near };   // 1.19: a drive-through can start up to 7, in pajamas
  if (c?.days?.includes(D.partsOf(r.day).weekday) && r.start >= 0 && a < c.to && e > c.from) return { s: 'care', near };
  const f = S.cal ? D.fitOf(r, { ...S.cal, work: {} }) : { s: '?' };
  return f.s === 'clash' ? { s: 'clash', by: f.by, near } : { s: 'ok', near, car: !!r.drive && a >= 1050 };
};
const kidLine = k => (!k ? '' : k.s === 'care' ? '<div class="st">' + ic('clock') + 'At daycare then</div>' : k.s === 'bed' ? '<div class="st out">' + ic('alert') + 'Too close to bedtime</div>' : k.near ? '<div class="st kid">' + ic('smile') + esc(k.near) + '</div>' : k.car ? '<div class="st kid">' + ic('car') + 'From the car: fine before bed, even in pajamas</div>' : '');
// on her work day, before the family window, Today opens on his and the little one's side; a tap switches
const modeOf = sel => (WEB ? 'family' : (S.mode?.d === sel ? S.mode.m : null) ?? (isWork(sel) && (sel !== today() || clock() < winOf(sel)[0]) ? 'kid' : 'family'));
const modeSeg = md => '<div class="seg mode" role="tablist" aria-label="Who’s going">' + [['family', 'Family', 'people'], ['kid', kidLabel(), 'smile']].map(([k, l, i]) => '<button data-act="mode" data-m="' + k + '" role="tab" aria-selected="' + (md === k) + '"' + (md === k ? ' class="on"' : '') + '>' + ic(i) + esc(l) + '</button>').join('') + '</div>';
const kidSetup = () => {
  const k = S.prefs.kid ?? {}, c = k.care ?? {}, y = D.partsOf(today()).year, born = /^\d{4}-\d{2}$/.test(k.born ?? '') ? k.born : y + '-01'; S.kd ??= new Set(c.days ?? []);
  const opt = (v, l, on) => '<option value="' + v + '"' + (on ? ' selected' : '') + '>' + esc(l) + '</option>', times = (a, b, on) => Array.from({ length: (b - a) / 30 + 1 }, (_, i) => a + i * 30).map(m => opt(m, D.hm(m), m === on)).join('');
  return '<div class="callout kidset">' + ic('smile') + '<div><b>The page for you two</b><span>His name, birthday month and daycare hours. They stay on this phone, locked, and are never backed up or sent.</span>' +
    '<label>Name<input id="kname" maxlength="24" autocomplete="off" value="' + esc(k.name ?? '') + '" placeholder="His name"></label>' +
    '<label>Born<span class="pair2"><select id="kmon" aria-label="Birth month">' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map((m, i) => opt(String(i + 1).padStart(2, '0'), m, +born.slice(5) === i + 1)).join('') + '</select><select id="kyear" aria-label="Birth year">' + Array.from({ length: 6 }, (_, i) => y - i).map(v => opt(v, v, +born.slice(0, 4) === v)).join('') + '</select></span></label>' +
    '<div class="lbl">Daycare days</div><div class="chips kdays">' + [[1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri']].map(([w, l]) => '<button class="chip' + (S.kd.has(w) ? ' on' : '') + '" data-act="kday" data-w="' + w + '" aria-pressed="' + S.kd.has(w) + '">' + l + '</button>').join('') + '</div>' +
    '<label>Daycare hours<span class="pair2"><select id="kfrom" aria-label="Daycare starts">' + times(360, 720, c.from ?? 480) + '</select><select id="kto" aria-label="Daycare ends">' + times(720, 1140, c.to ?? 1020) + '</select></span></label>' +
    '<div class="row"><button class="btn gold" data-act="kidsave">Save</button>' + (S.prefs.kid ? '<button class="btn glass" data-act="kidcancel">Cancel</button>' : '') + '</div></div></div>';
};
const kidSide = sel => {
  const t = today(), ok = [], care = [], bed = [], clash = [];
  for (const r of live().filter(r => r.day === sel && !r.deal).sort(byTime)) { const k = kidFit(r); if (k) (k.s === 'ok' ? ok : k.s === 'care' ? care : k.s === 'bed' ? bed : clash).push({ r, k }); }
  let h = !S.prefs.kid || S.kidEdit ? kidSetup() : '';
  h += sec('Good for you two', ok.length, 'smile', 'kid');
  h += ok.length ? ok.map(o => card(o.r, { kid: o.k })).join('') : '<p class="quietline">No baby or toddler events listed ' + (sel === t ? 'for today' : 'that day') + '.</p>';
  if (care.length) h += fold('care', 'At daycare', care.length, 'clock', care.map(o => card(o.r, { kid: o.k })).join(''));
  if (bed.length) h += fold('kbed', 'Too close to bedtime', bed.length, 'alert', bed.map(o => card(o.r, { kid: o.k })).join(''));
  if (clash.length) h += fold('kclash', 'Clashes with your plans', clash.length, 'calx', clash.map(o => card(o.r, { fit: { s: 'clash', by: o.k.by } })).join(''));
  // places for the two of them that day (no day trips on a daycare day)
  const careDay = S.prefs.kid?.care?.days?.includes(D.partsOf(sel).weekday), w = IDS.dayWeather(S.wx, sel, t, clock());
  const kinds = new Set(), spots = IDS.LIST.filter(p => p.tots && !p.hard && !(careDay && p.c === 'trip')).map(p => IDS.scoreOf(p, sel, sel === t ? clock() : 600, S.wx, w)).filter(Boolean).sort((a, b) => b.s - a.s).filter(o => !kinds.has(o.p.c) && kinds.add(o.p.c)).slice(0, 3);   // one of each kind
  if (spots.length) h += sec('Places for you two', 0, 'pin') + spots.map(o => ideaCard(o.p, sel)).join('');
  return h + (S.prefs.kid && !S.kidEdit ? '<button class="more" data-act="kidedit">' + ic('adjust') + 'Change name, birthday or daycare</button>' : '');
};
const shiftCard = g => '<div class="callout work">' + ic('calendar') + '<div><b>Are these her work shifts?</b><span>' + g.n + ' entries in the next six weeks are called “' + esc(g.title) + '”. If they’re hers, those days get a family window: ' + esc(D.span(D.WIN[0], D.WIN[1])) + ' is iffy, and earlier or later events are out.</span><div class="row">' +
  '<button class="btn gold" data-act="shiftyes">Yes, they’re hers</button><button class="btn glass" data-act="shiftno">No</button></div></div></div>';
const todayView = () => {
  if (WEB && !P?.paired()) return webWelcome();
  const t = today(), sel = S.sel != null && S.sel >= t ? S.sel : t, m = dayModel(sel);
  let h = hero(sel) + strip(sel);
  if (S.err) h += '<div class="bar">' + ic('alert') + '<span>' + esc(S.err) + '</span><button data-act="refresh">Try again</button></div>';
  if (sel === t) h += nextCard() + plansBar(true) + glance() + (WEB ? '' : tradCard());   // 2.0: Next up (a plan's day is its first case) and today at a glance
  if (!WEB) { const q = sel === t && toRate(); if (q) h += rateCard(q); h += offCard(); }   // 1.17's How was it, once he has left an outing
  h += asksCard();
  if (sel === t && lowOn() && !WEB) return h + lowCard();   // 2.0: a low-energy day shows only the easy ideas
  if (!WEB) h += checkinBar() + weekendCard(); else { if (S.week?.text && wkKey(today()) <= S.week.wk) h += weekNote(); h += herPlans(); }
  if (S.events.length) h += weekView();
  if (!S.events.length) return h + (S.loading ? '<div style="height:16px"></div>' + skeleton(4) : WEB ? empty('calendar', 'Waiting for the events', 'They come from ' + theirs() + ' phone each time it opens the app.') : empty('calendar', 'No events yet', 'Tap refresh to get the newest events.', '<button class="btn gold" data-act="refresh">' + ic('refresh') + 'Get events</button>'));
  const tips = tidbits(sel, m);
  if (tips.length) h += '<ul class="tips" aria-label="Good to know">' + tips.map(x => '<li>' + ic(x.icon) + '<span>' + esc(x.text) + '</span></li>').join('') + '</ul>';
  if (m.deals.length) h += '<div class="links">' + m.deals.map(r => '<button class="pill" data-act="url" data-url="' + esc(r.url) + '">' + ic(/santa/i.test(r.title) ? 'gift' : /eat/i.test(r.title) ? 'tag' : 'web') + esc(r.title) + ic('right', 'sm') + '</button>').join('') + '</div>';
  if (A && S.calState !== 'granted' && S.prefs.calCard) h += calCard();
  if (setupDue() && S.tab === 'today' && S.sel == null) h += setupCard();   // 2.5: the two-minute setup, until done or put off
  if (S.cal?.guess && S.prefs.shift == null) h += shiftCard(S.cal.guess);   // its shift question shows here too: quick to answer either place
  h += schedCard();
  const md = modeOf(sel); if (!WEB) h += modeSeg(md);
  if (md === 'kid') return h + kidSide(sel) + '<button class="more ideas-link" data-act="tab" data-tab="ideas">' + ic('ideas') + 'More places in Ideas' + ic('right') + '</button>';
  if (m.work) {   // her work day: the family window is iffy; before it is her shift, after it bedtime
    const w = winOf(sel);
    h += '<div class="workbar" role="note">' + ic('alert') + '<span><b>' + esc(cap(hers()) + ' work day') + '</b>Family time ' + esc(D.span(w[0], w[1])) + ' is iffy</span><button class="btn glass sm" data-act="adjust" data-d="' + sel + '" aria-expanded="' + (S.adjust === sel) + '">' + ic('adjust') + (S.adjust === sel ? 'Done' : 'Adjust') + '</button></div>' + (S.adjust === sel ? winRow(sel, true) : '');
    h += sec('Iffy: if ' + (herName() || 'she') + '’s home in time', m.iffy.length, 'alert', 'iffy');
    if (m.iffy.length) h += m.iffy.map(o => card(o.r, { fit: o.fit })).join('');
    else if (!m.risky.length) h += '<p class="quietline">Nothing listed for ' + esc(D.span(w[0], w[1])) + (m.out.length ? '. Earlier and later events are below.' : '.') + '</p>';
  } else {
    h += sec(!S.cal ? (sel === t ? 'Today’s events' : 'Events') : m.open.length ? 'Open for you' : 'Nothing open for you', m.open.length, S.cal ? 'check' : 'calendar');
    if (m.open.length) h += m.open.map(o => card(o.r)).join('');
    else if (m.big.length && !m.risky.length && !m.clash.length) h += empty('smile', 'Nothing for a little one', 'What’s on is for older kids, folded below. Pick another day above, or try Ideas.');
    else if (!m.risky.length && !m.clash.length) h += empty('sunset', m.n ? 'All done for the day' : 'Nothing listed for this day', m.n ? 'Today’s events are over. Pick another day above.' : 'Pick another day above, or look through Explore.');
  }
  if (m.risky.length) h += fold('risk', 'Weather risk', m.risky.length, 'alert', m.risky.map(o => card(o.r, { risk: o.risk, fit: o.fit })).join(''));
  if (m.clash.length) h += fold('clash', 'Clashes with your plans', m.clash.length, 'calx', m.clash.map(o => card(o.r, { fit: o.fit })).join(''));
  if (m.out.length) h += fold('out', 'Not for the family ' + (sel === t ? 'today' : 'that day'), m.out.length, 'alert', m.out.map(o => card(o.r, { fit: o.fit })).join(''));
  if (m.trips.length) h += fold('trips', 'Day trips nearby', m.trips.length, 'car', m.trips.map(o => card(o.r, { fit: o.fit })).join(''));
  if (m.big.length) h += fold('big', bigTitle(), m.big.length, 'smile', m.big.map(o => card(o.r, { hard: o.hard })).join(''));
  if (m.coming.length) h += sec('Coming up', 0, 'calendar') + m.coming.map(r => card(r, { leaf: true, fit: D.fitOf(r, S.cal) })).join('') + '<button class="more" data-act="tab" data-tab="explore">See every event in Find' + ic('right') + '</button>';
  h += '<button class="more ideas-link" data-act="tab" data-tab="ideas">' + ic('ideas') + 'Places to go ' + (sel === t ? 'today' : 'any day') + ', not just events' + ic('right') + '</button>';
  return h;
};

