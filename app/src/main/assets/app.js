'use strict';
// Lexington Family Events: the screens. Today (the day's weather and what fits), Explore (every event, with filters),
// Saved, and each event in full. The phone fetches the sites (FamilyAndroid.fetch), reads the calendar, and opens links.
(function () {
const D = window.D, I = window.ICONS, ic = I.ic, A = window.FamilyAndroid ?? null;
const $ = s => document.querySelector(s), VIEW = $('#view'), PANEL = $('#panel'), SHEET = $('#sheet');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const HOUR = 3600000, DAYMS = 86400000, KEY = 'fe1.';
const store = {
  get: (k, f) => { try { const v = localStorage.getItem(KEY + k); return v == null ? f : JSON.parse(v); } catch { return f; } },
  set: (k, v) => { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { console.log('store ' + k + ': ' + e.message); } },
};

// STATE
const S = {
  tab: 'today', sel: null, q: '', when: 'week', kind: -1, flags: new Set(), open: null, info: false, more: {}, failed: {},
  events: store.get('events', []), at: store.get('at', 0), wx: store.get('wx', null), wxAt: store.get('wxAt', 0),
  about: store.get('about', {}), places: store.get('places', { at: 0, map: {} }), saved: store.get('saved', {}), seen: store.get('seen', { base: 0, s: {} }),
  prefs: { unit: 'F', calCard: true, ...store.get('prefs', {}) }, cal: null, calState: A ? A.calendarState() : 'none', loading: false, err: '', fold: { risk: true, clash: true, trips: true },
};
const now = () => Date.now(), today = () => D.dayOf(now()), clock = () => D.clockOf(now());
const deg = c => (c == null ? '–' : Math.round(S.prefs.unit === 'C' ? c : c * 1.8 + 32) + '°');
const byTime = (a, b) => a.day - b.day || (a.start < 0) - (b.start < 0) || a.start - b.start || a.title.localeCompare(b.title);
const live = () => { const t = today(), c = clock(); return S.events.filter(r => r.day > t || (r.day === t && (r.start < 0 || (r.end > r.start ? r.end : r.start + 60) > c))); };
const aboutOf = r => S.about[D.seriesOf(r)] ?? null;
let counts = null; const crowds = new Map();
const seriesCount = r => { if (!counts) { counts = new Map(); for (const e of S.events) { const k = D.seriesOf(e); counts.set(k, (counts.get(k) ?? 0) + 1); } } return counts.get(D.seriesOf(r)) ?? 1; };
const crowd = r => { let c = crowds.get(r.id); if (!c) { c = D.crowdOf(r, { wx: S.wx, dates: seriesCount(r), about: aboutOf(r) }); crowds.set(r.id, c); } return c; };
const fresh = () => { counts = null; crowds.clear(); };
const isNew = r => { const t = S.seen.s[D.seriesOf(r)]; return t > 0 && now() - t < 5 * DAYMS; };

// THE PHONE: every request goes through it (the sites allow no requests from a page), and its answers come back here
let seq = 0; const waits = new Map();
const call = (start, ms) => new Promise((ok, no) => { const id = ++seq, t = setTimeout(() => { waits.delete(id); no(new Error('no answer')); }, ms); waits.set(id, { ok, no, t }); try { start(id); } catch (e) { clearTimeout(t); waits.delete(id); no(e); } });
const get = url => (A ? call(id => A.fetch(id, url), 35000) : fetch(url).then(r => (r.ok ? r.text() : Promise.reject(new Error('HTTP ' + r.status)))));
window.FEnative = {
  net(id, status, body) { const w = waits.get(id); if (!w) return; waits.delete(id); clearTimeout(w.t); if (status >= 200 && status < 300) w.ok(body); else w.no(new Error(status ? 'HTTP ' + status : String(body || 'offline'))); },
  access(yes) { S.calState = A ? A.calendarState() : 'none'; if (yes) { readCalendar().then(paint); toast('Calendar connected'); } else paint(); },
  back: () => back(),
  room: r => setRoom(r),
  resume: () => resume(),
  // a tap on the Home screen widget: an event, or a day
  go: (to = {}) => { if (BG) return; if (typeof to.open === 'string' && find(to.open)) { if (S.tab !== 'today') go('today'); openSheet(to.open); } else if (Number.isInteger(to.day) && to.day >= today()) { if (S.open || S.info) closeSheet(); if (S.tab !== 'today') go('today'); S.sel = to.day === today() ? null : to.day; if (to.fold) S.fold[to.fold] = false; paint(); scrollTo(0, 0); } },
};
const BG = /^#bg/.test(location.hash), FORCE = location.hash === '#bg!';   // the widget's own refresh, with no one looking: fetch, work out, hand over, done (forced: its refresh button)
const setRoom = r => { const [t, b, k] = String(r || '24,16,0').split(',').map(Number); const s = document.documentElement.style; s.setProperty('--safe-t', (t || 0) + 'px'); s.setProperty('--safe-b', (b || 0) + 'px'); document.body.classList.toggle('typing', k === 1); };

// HIS CALENDAR, read on the phone; nothing leaves it
const readCalendar = async () => {
  S.calState = A ? A.calendarState() : 'none';
  if (S.calState !== 'granted') { S.cal = null; return; }
  const from = today(), to = from + D.AHEAD + 1;
  try { const list = JSON.parse(await call(id => A.calendar(id, D.msOf(from), D.msOf(to + 1)), 15000)); S.cal = { from, to, busy: D.busyOf(list), n: list.length, at: now() }; }
  catch (e) { console.log('calendar: ' + e.message); S.cal = null; }
};

// LOADING
const save = () => { store.set('events', S.events); store.set('at', S.at); };
const markSeen = () => {
  const s = S.seen, first = !s.base, t = today(), liveKeys = new Set();
  if (first) s.base = now();
  for (const r of S.events) { const k = D.seriesOf(r); liveKeys.add(k); if (!(k in s.s)) s.s[k] = first || r.day > t + D.AHEAD - 7 ? 0 : now(); }
  for (const k in s.s) if (!liveKeys.has(k) && !S.saved[k]) delete s.s[k];
  store.set('seen', s);
};
const tidyAbout = () => { const keep = new Set([...S.events, ...Object.values(S.saved)].map(D.seriesOf)); for (const k in S.about) if (!keep.has(k) && now() - (S.about[k].at ?? 0) > 3 * DAYMS) delete S.about[k]; store.set('about', S.about); };
const refresh = async () => {
  if (S.loading) return;
  S.loading = true; S.err = ''; paint();
  const t = today();
  const [k, l, w] = await Promise.allSettled([D.lexfun(get, t), D.library(get, t), get(D.WX).then(x => D.weatherOf(JSON.parse(x)))]);
  if (w.status === 'fulfilled') { S.wx = w.value; S.wxAt = now(); store.set('wx', S.wx); store.set('wxAt', S.wxAt); } else console.log('weather: ' + w.reason?.message);
  const got = [], kUp = k.status === 'fulfilled' ? k.value.upto : -1, blocks = new Set(l.status === 'fulfilled' ? l.value.blocks : []);
  if (k.status === 'fulfilled') got.push(...k.value.rows); else console.log('lexfun4kids: ' + k.reason?.message);
  if (l.status === 'fulfilled') for (const r of l.value.rows) { if (r.about) { S.about[D.seriesOf(r)] = { ...r.about, at: now() }; delete r.about; } got.push(r); }
  else console.log('library: ' + l.reason?.message);
  S.err = k.status === 'rejected' && l.status === 'rejected' ? (S.events.length ? 'The event sites didn’t answer. These are the events from before.' : 'The event sites didn’t answer.') : k.status === 'rejected' ? 'Lex Fun 4 Kids didn’t answer, so its events are from before.' : '';
  S.events = D.merge(S.events, got, t, r => (r.src === 'K' ? kUp >= 0 && r.day <= kUp : blocks.has(Math.floor(r.day / D.BLOCK))));
  if (got.length) S.at = now();
  for (const id in S.saved) { const r = S.events.find(x => x.id === id); if (r) S.saved[id] = r; }
  markSeen(); fresh(); save(); store.set('saved', S.saved); tidyAbout();
  S.loading = false;
  await readCalendar(); paint();
  if (!BG) { details(); places(); }
};
// an event's own page, for its words, ages, address and whether it is indoors
const detailsFor = async r => {
  const k = D.seriesOf(r), have = S.about[k];
  if (r.src !== 'K' || r.deal || (have && now() - have.at < 7 * DAYMS)) return have ?? null;
  const [ics, page] = await Promise.allSettled([get(D.PAGE + r.slug + '/ical/'), r.free ? Promise.resolve('') : get(D.PAGE + r.slug + '/')]);
  if (ics.status !== 'fulfilled') throw ics.reason;
  const a = D.icalOf(ics.value);
  a.cost = page.status === 'fulfilled' && page.value ? D.costOf(page.value) : ''; a.at = now();
  S.about[k] = a; fresh();
  return a;
};
const details = async () => {
  const t = today(), want = [...new Map(live().filter(r => r.src === 'K' && !r.deal && r.day <= t + 2 && !(now() - (aboutOf(r)?.at ?? 0) < 7 * DAYMS)).map(r => [D.seriesOf(r), r])).values()].slice(0, 16);
  if (!want.length) return;
  await D.pool(want, 2, detailsFor); store.set('about', S.about); paint();
};
const places = async () => {
  if (now() - (S.places.at ?? 0) < 20 * DAYMS) return;
  const map = {}; let ok = false;
  for (const u of D.wikiUrls()) { try { Object.assign(map, D.wikiOf(JSON.parse(await get(u)))); ok = true; } catch (e) { console.log('wikipedia: ' + e.message); } }
  if (ok) { S.places = { at: now(), map }; store.set('places', S.places); paint(); }
};
// what is old: events or weather over 3 hours old, or from another day
const stale = () => !S.events.length || now() - S.at > 3 * HOUR || D.dayOf(S.at) !== today() || now() - S.wxAt > 3 * HOUR || D.dayOf(S.wxAt) !== today();
// back in the app: what the widget's refresh fetched meanwhile, his calendar again, and new events and weather when old
const resume = () => {
  const at = store.get('at', 0), wxAt = store.get('wxAt', 0);
  if (at > S.at) { S.events = store.get('events', S.events); S.at = at; S.about = store.get('about', S.about); S.seen = store.get('seen', S.seen); }
  if (wxAt > S.wxAt) { S.wx = store.get('wx', S.wx); S.wxAt = wxAt; }
  if (S.sel != null && S.sel < today()) S.sel = null;
  fresh();
  if (stale()) refresh(); else readCalendar().then(() => { fresh(); paint(); });
};

// WORDS
const when = r => (r.start < 0 ? 'All day' : r.end > r.start ? D.span(r.start, r.end) : D.hm(r.start));
const dayWord = d => { const t = today(); return d === t ? 'Today' : d === t + 1 ? 'Tomorrow' : D.sayDay(d, { weekday: 'long' }); };
const nextWord = (d, from) => (d === from + 1 ? (from === today() ? 'tomorrow' : 'the next day') : D.sayDay(d, { weekday: 'long' }));
const longDay = d => D.sayDay(d, { weekday: 'long', month: 'long', day: 'numeric' });
const shortDay = d => D.sayDay(d, { weekday: 'short', month: 'short', day: 'numeric' });
const length = m => (m >= 60 ? Math.floor(m / 60) + ' hr' + (m % 60 ? ' ' + (m % 60) + ' min' : '') : m + ' min');
const riskWords = k => (k.k === 'k' ? 'Frigid: feels like ' + deg(k.t) : k.k === 'h' ? 'Very hot: feels like ' + deg(k.t) : D.WET[k.k] + ' ' + k.p + '% around ' + D.hm(k.at));
const clashWords = b => 'Clashes with ' + (b.title || 'your plans') + ', ' + (b.s <= 0 && b.e >= 1440 ? 'all day' : D.span(b.s, b.e));
const placeLine = r => (r.place || '').replace(/^The /, '') + (r.town ? ', ' + r.town : '');
const whereTo = r => { const a = aboutOf(r); if (r.src === 'L') return 'Lexington Public Library ' + r.place.replace(/ Branch$/i, '') + ', Lexington, KY'; return a?.addr || [r.place, r.town || 'Lexington', 'KY'].filter(Boolean).join(', '); };
const meter = () => '<span class="meter" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';

// A CARD
const card = (r, o = {}) => {
  const k = D.KINDS[r.kind], a = aboutOf(r), c = crowd(r), on = !!S.saved[r.id], out = D.isOutdoor(r, a), tags = [];
  const meta = (o.leaf ? D.sayDay(r.day, { weekday: 'short' }) + ' · ' : '') + when(r) + (placeLine(r) ? ' · ' + placeLine(r) : '');
  if (isNew(r)) tags.push('<span class="tag new">New</span>');
  if (r.free) tags.push('<span class="tag free">Free</span>'); else if (r.cost || a?.cost) tags.push('<span class="tag">' + esc((r.cost || a.cost).slice(0, 22)) + '</span>');
  if (r.tots || /bab|toddler|infant/i.test(a?.ages ?? '')) tags.push('<span class="tag">' + ic('smile') + 'Ages 0–3</span>');
  if (D.driveThru(r)) tags.push('<span class="tag">' + ic('car') + 'Drive-thru</span>'); else if (out) tags.push('<span class="tag">' + ic('tree') + 'Outdoors</span>');
  if (a?.signup) tags.push('<span class="tag">' + ic('signup') + 'Sign-up</span>');
  const status = o.risk ? '<div class="st warn">' + ic('alert') + esc(riskWords(o.risk)) + '</div>' : o.clash ? '<div class="st">' + ic('calx') + esc(clashWords(o.clash)) + '</div>' : '';
  return '<article class="ev" style="--kd:' + k.deep + ';--ke:' + k.end + ';--kl:' + k.light + '"><button class="ev-hit" data-act="open" data-id="' + esc(r.id) + '" aria-label="' + esc(r.title + ', ' + (o.leaf ? shortDay(r.day) + ', ' : '') + meta + ', ' + c.word.toLowerCase() + ' crowd likely') + '"></button>' +
    (o.leaf ? '<div class="leaf"><span>' + esc(D.sayDay(r.day, { month: 'short' })) + '</span><b>' + D.partsOf(r.day).n + '</b></div>' : '<div class="badge">' + ic(k.icon) + '</div>') +
    '<div class="body"><div class="t">' + esc(r.title) + '</div><div class="m">' + esc(meta) + '</div>' + status + '<div class="tags">' + tags.slice(0, 3).join('') + '<span class="tag c' + c.level + '">' + meter() + esc(c.word) + '</span></div></div>' +
    '<button class="star' + (on ? ' on' : '') + '" data-act="save" data-id="' + esc(r.id) + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Saved: ' : 'Save ') + esc(r.title) + '">' + ic('star') + '</button></article>';
};
const sec = (title, n, icon) => '<div class="sec">' + ic(icon) + '<h2>' + esc(title) + (n ? '<span class="n">' + n + '</span>' : '') + '</h2></div>';
const fold = (key, title, n, icon, inner) => '<button class="sec fold ' + key + '" data-act="fold" data-k="' + key + '" aria-expanded="' + !S.fold[key] + '">' + ic(icon) + '<h2>' + esc(title) + '<span class="n">' + n + '</span></h2>' + ic(S.fold[key] ? 'down' : 'up') + '</button>' + (S.fold[key] ? '' : inner);
const empty = (icon, title, words, button = '') => '<div class="empty"><div class="disc">' + ic(icon) + '</div><b>' + esc(title) + '</b>' + esc(words) + (button ? '<div class="row" style="justify-content:center">' + button + '</div>' : '') + '</div>';
const skeleton = n => Array.from({ length: n }, () => '<div class="skel"></div>').join('');

// TODAY
const dayModel = day => {
  const all = live(), rows = all.filter(r => r.day === day).sort(byTime);
  const deals = rows.filter(r => r.deal && !r.town), evs = rows.filter(r => !r.deal && !r.town), trips = rows.filter(r => r.town && !r.deal), open = [], risky = [], clash = [];
  for (const r of evs) { const fit = D.fitOf(r, S.cal); if (fit.s === 'clash') clash.push({ r, fit }); else { const risk = D.riskOf(r, S.wx, aboutOf(r)); (risk ? risky : open).push({ r, risk, fit }); } }
  const shown = new Set(evs.map(D.seriesOf)), seen = new Set(), later = [];
  for (const r of all.filter(r => r.day > day && r.day <= day + 14 && !r.deal && !r.town).sort(byTime)) { const k = D.seriesOf(r); if (shown.has(k) || seen.has(k)) continue; seen.add(k); if (D.fitOf(r, S.cal).s !== 'clash') later.push(r); }
  const coming = [...later.filter(r => seriesCount(r) <= 3), ...later.filter(r => seriesCount(r) > 3)].slice(0, 6).sort(byTime);
  return { deals, open, risky, clash, trips, coming, n: evs.length };
};
const tidbits = (day, m) => {
  const t = today(), out = [], sch = D.schoolOn(day), x = D.wxDay(S.wx, day);
  if (sch.known && sch.out && !sch.weekend) { const back = D.backToSchool(day), brk = /break/i.test(sch.name); out.push({ icon: 'school', text: brk && back ? sch.name + ': no school until ' + shortDay(back) : brk ? sch.name : 'No Fayette County school ' + (day === t ? 'today' : 'that day') }); }
  else for (let d = day + 1; d <= day + 4; d++) { const s = D.schoolOn(d); if (s.known && s.out && !s.weekend && s.name !== 'Summer break') { out.push({ icon: 'school', text: (/break/i.test(s.name) ? s.name + ' starts ' : 'No school ') + nextWord(d, day) }); break; } }
  for (let d = day + 1; d <= day + 6; d++) { const h = D.holidayOn(d); if (h) { out.push({ icon: 'sparkle', text: h + ' is ' + nextWord(d, day) }); break; } }
  const lights = [...m.open, ...m.risky].map(o => o.r).find(r => /\blights?\b|luminar|glow/i.test(r.title));
  if (x?.set > 0 && lights) out.push({ icon: 'sunset', text: 'Sunset ' + D.hm(x.set) + ': ' + lights.title.replace(/ at the .*$/i, '') + ' looks best after ' + D.hm(x.set + 30) });
  const free = m.open.filter(o => o.r.free).length;
  if (free >= 2) out.push({ icon: 'tag', text: free + ' free events' + (S.cal ? ' fit your day' : ' ' + (day === t ? 'today' : 'that day')) });
  const busiest = [...m.open, ...m.risky].map(o => o.r).sort((a, b) => crowd(b).s - crowd(a).s)[0];
  if (busiest && crowd(busiest).level >= 2) out.push({ icon: 'people', text: 'Likely busiest: ' + busiest.title + ' (' + crowd(busiest).word.toLowerCase() + ')' });
  const wkd = D.partsOf(day).weekday;
  if (wkd >= 4 && wkd <= 5) { const pick = [6, 0].map(w => day + ((w - wkd + 7) % 7)).map(d => ({ d, x: D.wxDay(S.wx, d) })).filter(o => o.x).sort((a, b) => a.x.p - b.x.p || Math.abs(a.x.hi - 18) - Math.abs(b.x.hi - 18))[0]; if (pick && pick.x.p <= 40) out.push({ icon: 'sun', text: D.sayDay(pick.d, { weekday: 'long' }) + ' looks best for outdoor plans this weekend: ' + deg(pick.x.hi) + ', ' + pick.x.p + '% rain' }); }
  const nw = new Set(live().filter(isNew).map(D.seriesOf)).size;
  if (day === t && nw) out.push({ icon: 'sparkle', text: nw + ' new event' + (nw === 1 ? '' : 's') + ' added this week' });
  return out.slice(0, 4);
};
const hero = day => {
  const t = today(), c = clock(), x = D.wxDay(S.wx, day), story = D.dayStory(S.wx, day, t, c), isToday = day === t, nowWx = isToday ? S.wx?.now ?? (D.wxHour(S.wx, day, Math.floor(c / 60)) && { ...D.wxHour(S.wx, day, Math.floor(c / 60)) }) : null;
  let phase = 'day', at = 0.5;
  if (isToday && x && x.rise > 0 && x.set > 0) { phase = c < x.rise - 40 || c > x.set + 40 ? 'night' : c < x.rise + 50 ? 'dawn' : c > x.set - 70 ? 'dusk' : 'day'; at = (c - x.rise) / (x.set - x.rise); }
  const kind = nowWx ? D.skyOf(nowWx.code) : story?.glyph ?? (x ? D.skyOf(x.code) : 'partly'), hol = D.holidayOn(day), sch = D.schoolOn(day);
  const note = hol || (sch.known && sch.out && !sch.weekend ? sch.name : '');
  const top = isToday || day === t + 1 ? dayWord(day) : D.sayDay(day, { weekday: 'long' }), big = isToday || day === t + 1 ? D.sayDay(day, { weekday: 'long', month: 'long', day: 'numeric' }) : D.sayDay(day, { month: 'long', day: 'numeric' });
  let wx = '';
  if (x) {
    const stats = [nowWx ? ic('temp') + 'Feels ' + deg(nowWx.a) : '', ic('up', 'sm') + deg(x.hi) + ' ' + ic('down', 'sm') + deg(x.lo), x.p >= 10 ? ic('drop') + x.p + '%' : '', x.set > 0 ? ic('sunset') + D.hm(x.set) : ''].filter(Boolean);
    const said = ['Feels like ' + deg(nowWx?.a), 'High ' + deg(x.hi) + ', low ' + deg(x.lo), x.p + ' percent chance of rain or snow', 'Sunset at ' + D.hm(x.set)].filter((_, i) => (i !== 0 || nowWx) && (i !== 2 || x.p >= 10) && (i !== 3 || x.set > 0));
    wx = '<div class="hero-wx"><button class="temp" data-act="unit" aria-label="' + (nowWx ? 'Now ' : 'High ') + deg(nowWx ? nowWx.t : x.hi) + '. Show in ' + (S.prefs.unit === 'C' ? 'Fahrenheit' : 'Celsius') + '">' + deg(nowWx ? nowWx.t : x.hi) + (nowWx ? '' : '<small>high</small>') + '</button>' + I.sky(kind, 'big', phase === 'night') +
      '<div class="wxw"><b>' + esc(story?.long ?? D.SKYWORD[kind]) + '</b></div></div><div class="stats" role="group" aria-label="' + esc(said.join('. ')) + '">' + stats.map(s => '<span aria-hidden="true">' + s + '</span>').join('') + '</div>';
  } else wx = '<div class="hero-wx"><div class="wxw"><b>' + (S.wx ? 'No forecast this far ahead yet' : S.loading ? 'Getting the forecast…' : 'No forecast yet') + '</b></div></div>';
  return '<header class="hero">' + I.scene({ phase, kind, at }) + '<div class="hero-top"><div class="when"><div class="dow">' + esc(top) + '</div><div class="date">' + esc(big) + '</div>' + (note ? '<div class="note">' + ic(hol ? 'sparkle' : 'school') + esc(note) + '</div>' : '') + '</div>' +
    '<div class="hero-acts"><button class="round" data-act="refresh" aria-label="Get the newest events">' + ic('refresh', S.loading ? 'spin' : '') + '</button><button class="round" data-act="info" aria-label="About the app and its sources">' + ic('info') + '</button></div></div>' + wx + '</header>';
};
const strip = sel => {
  const t = today(); let s = '<div class="strip" role="tablist" aria-label="Days">';
  for (let d = t; d < t + 14; d++) { const x = D.wxDay(S.wx, d), g = x ? D.dayStory(S.wx, d, t, clock())?.glyph ?? D.skyOf(x.code) : null;
    s += '<button class="tile' + (d === sel ? ' on' : '') + (d === t ? ' today' : '') + '" data-act="day" data-d="' + d + '" role="tab" aria-selected="' + (d === sel) + '" aria-label="' + esc(longDay(d) + (x ? ', high ' + deg(x.hi) + ', ' + D.SKYWORD[g] : '')) + '"><span class="wd">' + (d === t ? 'Today' : esc(D.sayDay(d, { weekday: 'short' }))) + '</span><span class="dn">' + D.partsOf(d).n + '</span><span class="hi">' + (x ? I.sky(g) + deg(x.hi) : '–') + '</span></button>'; }
  return s + '</div>';
};
const calCard = () => '<div class="callout">' + ic('calendar') + '<div><b>See what fits your day</b><span>Let the app read your phone’s calendar to sort out events that clash with your plans. It never leaves your phone.</span><div class="row">' +
  (S.calState === 'blocked' ? '<button class="btn gold" data-act="settings">Open app settings</button>' : '<button class="btn gold" data-act="askcal">Allow calendar</button>') + '<button class="btn glass" data-act="nocal">Not now</button></div></div></div>';
const todayView = () => {
  const t = today(), sel = S.sel != null && S.sel >= t ? S.sel : t, m = dayModel(sel);
  let h = hero(sel) + strip(sel);
  if (S.err) h += '<div class="bar">' + ic('alert') + '<span>' + esc(S.err) + '</span><button data-act="refresh">Try again</button></div>';
  if (!S.events.length) return h + (S.loading ? '<div style="height:16px"></div>' + skeleton(4) : empty('calendar', 'No events yet', 'Tap refresh to get the newest events.', '<button class="btn gold" data-act="refresh">' + ic('refresh') + 'Get events</button>'));
  const tips = tidbits(sel, m);
  if (tips.length) h += '<ul class="tips" aria-label="Good to know">' + tips.map(x => '<li>' + ic(x.icon) + '<span>' + esc(x.text) + '</span></li>').join('') + '</ul>';
  if (m.deals.length) h += '<div class="links">' + m.deals.map(r => '<button class="pill" data-act="url" data-url="' + esc(r.url) + '">' + ic(/santa/i.test(r.title) ? 'gift' : /eat/i.test(r.title) ? 'tag' : 'web') + esc(r.title) + ic('right', 'sm') + '</button>').join('') + '</div>';
  if (A && S.calState !== 'granted' && S.prefs.calCard) h += calCard();
  h += sec(!S.cal ? (sel === t ? 'Today’s events' : 'Events') : m.open.length ? 'Open for you' : 'Nothing open for you', m.open.length, S.cal ? 'check' : 'calendar');
  if (m.open.length) h += m.open.map(o => card(o.r)).join('');
  else if (!m.risky.length && !m.clash.length) h += empty('sunset', m.n ? 'All done for the day' : 'Nothing listed for this day', m.n ? 'Today’s events are over. Pick another day above.' : 'Pick another day above, or look through Explore.');
  if (m.risky.length) h += fold('risk', 'Weather risk', m.risky.length, 'alert', m.risky.map(o => card(o.r, { risk: o.risk })).join(''));
  if (m.clash.length) h += fold('clash', 'Clashes with your plans', m.clash.length, 'calx', m.clash.map(o => card(o.r, { clash: o.fit.by })).join(''));
  if (m.trips.length) h += fold('trips', 'Day trips nearby', m.trips.length, 'car', m.trips.map(r => card(r)).join(''));
  if (m.coming.length) h += sec('Coming up', 0, 'calendar') + m.coming.map(r => card(r, { leaf: true })).join('') + '<button class="more" data-act="tab" data-tab="explore">See every event in Explore' + ic('right') + '</button>';
  return h;
};

// EXPLORE
const WHEN = [['today', 'Today'], ['tomorrow', 'Tomorrow'], ['weekend', 'Weekend'], ['week', '7 days'], ['all', 'All']];
const FLAGS = [['free', 'Free', 'tag'], ['tots', 'Ages 0–3', 'smile'], ['fits', 'Fits my calendar', 'check'], ['quiet', 'Less crowded', 'people'], ['inside', 'Indoors', 'house'], ['outside', 'Outdoors', 'tree'], ['new', 'New', 'sparkle'], ['trips', 'Day trips', 'car']];
const rangeOf = w => { const t = today(), wd = D.partsOf(t).weekday; if (w === 'today') return [t, t]; if (w === 'tomorrow') return [t + 1, t + 1]; if (w === 'weekend') return wd === 0 ? [t, t] : wd === 6 ? [t, t + 1] : [t + 6 - wd, t + 7 - wd]; if (w === 'week') return [t, t + 6]; return [t, t + 400]; };
const exploreList = () => {
  const [a, b] = rangeOf(S.when), q = D.keyOf(S.q), F = S.flags;
  return live().filter(r => {
    if (r.day < a || r.day > b || r.deal || (S.kind >= 0 && r.kind !== S.kind)) return false;
    const ab = aboutOf(r);
    if (F.has('free') && !r.free) return false;
    if (F.has('tots') && !(r.tots || /bab|toddler|infant/i.test(ab?.ages ?? ''))) return false;
    if (F.has('fits') && D.fitOf(r, S.cal).s !== 'open') return false;
    if (F.has('quiet') && crowd(r).level > 1) return false;
    if (F.has('inside') && D.isOutdoor(r, ab)) return false;
    if (F.has('outside') && !D.isOutdoor(r, ab)) return false;
    if (F.has('new') && !isNew(r)) return false;
    if (F.has('trips') && !r.town) return false;
    if (q && !D.keyOf([r.title, r.place, r.town, D.KINDS[r.kind].name, ab?.text ?? '', ab?.ages ?? ''].join(' ')).includes(q)) return false;
    return true;
  }).sort(byTime);
};
const exploreTop = () => '<div class="top"><h1>Explore<small id="cnt"></small></h1><label class="search">' + ic('search') + '<input id="q" type="search" placeholder="Search events, places, ages" value="' + esc(S.q) + '" autocomplete="off" enterkeyhint="search"><button data-act="clearq" aria-label="Clear the search"' + (S.q ? '' : ' hidden') + '>' + ic('x') + '</button></label>' +
  '<div class="seg" id="when" role="tablist">' + WHEN.map(([k, l]) => '<button data-act="when" data-w="' + k + '" role="tab" aria-selected="' + (S.when === k) + '"' + (S.when === k ? ' class="on"' : '') + '>' + l + '</button>').join('') + '</div><div class="chips" id="flags"></div><div class="chips" id="kinds"></div></div><div id="results"></div>';
const exploreParts = () => {
  $('#flags').innerHTML = FLAGS.map(([k, l, i]) => '<button class="chip' + (S.flags.has(k) ? ' on' : '') + '" data-act="flag" data-k="' + k + '" aria-pressed="' + S.flags.has(k) + '"' + (k === 'fits' && !S.cal ? ' disabled' : '') + '>' + ic(i) + l + '</button>').join('');
  $('#kinds').innerHTML = D.KINDS.map((k, i) => '<button class="chip' + (S.kind === i ? ' on' : '') + '" style="--kl:' + k.light + '" data-act="kind" data-k="' + i + '" aria-pressed="' + (S.kind === i) + '"><span class="dot"></span>' + k.name + '</button>').join('');
  for (const b of document.querySelectorAll('#when button')) { const on = b.dataset.w === S.when; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }
  const list = exploreList(), shown = list.slice(0, 160), byDay = new Map();
  for (const r of shown) byDay.get(r.day)?.push(r) ?? byDay.set(r.day, [r]);
  let h = '';
  if (!S.events.length) h = S.loading ? '<div style="height:12px"></div>' + skeleton(4) : empty('calendar', 'No events yet', 'Pull the newest events from Today.');
  else if (!list.length) h = empty('search', 'Nothing matches', 'Try a wider date range or fewer filters.', '<button class="btn glass" data-act="reset">Clear filters</button>');
  else { const free = list.filter(r => r.free).length; h = '<div class="count">' + list.length + ' event' + (list.length === 1 ? '' : 's') + ' · ' + free + ' free' + (S.cal ? ' · ' + list.filter(r => D.fitOf(r, S.cal).s === 'open').length + ' fit your calendar' : '') + '</div>';
    for (const [d, rows] of byDay) { const x = D.wxDay(S.wx, d); h += '<div class="dayhead"><b>' + esc(dayWord(d) === D.sayDay(d, { weekday: 'long' }) ? shortDay(d) : dayWord(d) + ', ' + D.sayDay(d, { month: 'short', day: 'numeric' })) + '</b>' + (x ? '<span class="w">' + I.sky(D.dayStory(S.wx, d, today(), clock())?.glyph ?? D.skyOf(x.code)) + deg(x.hi) + '</span>' : '') + '<span class="n">' + rows.length + '</span></div>' + rows.map(r => card(r, { risk: D.riskOf(r, S.wx, aboutOf(r)), clash: D.fitOf(r, S.cal).by })).join(''); }
    if (list.length > shown.length) h += '<div class="count" style="text-align:center">Showing the first ' + shown.length + '. Narrow the dates to see the rest.</div>'; }
  $('#results').innerHTML = h;
  $('#cnt').textContent = '';
};
const exploreView = () => { if (!$('#q')) VIEW.innerHTML = exploreTop(); exploreParts(); };

// SAVED
const savedView = () => {
  const t = today(), all = Object.values(S.saved).sort(byTime), next = all.filter(r => r.day >= t), past = all.filter(r => r.day < t);
  let h = '<div class="page-top"><h1>Saved</h1><p>' + (next.length ? next.length + ' coming up' : 'Events you star show up here') + '</p></div>';
  if (!all.length) return h + empty('star', 'Nothing saved yet', 'Tap the star on any event to keep it here, with its weather and your calendar.');
  if (next.length) h += next.map(r => card(r, { leaf: true, risk: D.riskOf(r, S.wx, aboutOf(r)), clash: D.fitOf(r, S.cal).by })).join('');
  if (past.length) h += sec('Already happened', past.length, 'clock') + past.map(r => card(r, { leaf: true })).join('');
  return h;
};

// THE EVENT, FULL
const gauge = c => {
  const R = 78, cx = 100, cy = 96, pt = a => [cx + R * Math.cos(Math.PI * (1 - a)), cy - R * Math.sin(Math.PI * (1 - a))], cuts = [0, 0.35, 0.55, 0.72, 1], cols = ['#8CE0C3', '#8ED8FF', '#FFC75A', '#FFA393'];
  let arcs = '';
  for (let i = 0; i < 4; i++) { const [x0, y0] = pt(cuts[i] + (i ? 0.03 : 0)), [x1, y1] = pt(cuts[i + 1] - (i < 3 ? 0.03 : 0)); arcs += '<path d="M' + x0.toFixed(1) + ' ' + y0.toFixed(1) + 'A' + R + ' ' + R + ' 0 0 1 ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + '" stroke="' + cols[i] + '" stroke-opacity="' + (i === c.level ? 1 : 0.28) + '"/>'; }
  const [nx, ny] = pt(c.s / 100);
  return '<svg viewBox="0 0 200 112" aria-hidden="true"><g fill="none" stroke-width="15" stroke-linecap="round">' + arcs + '</g><path d="M100 96L' + (100 + (nx - 100) * 0.62).toFixed(1) + ' ' + (96 + (ny - 96) * 0.62).toFixed(1) + '" stroke="' + cols[c.level] + '" stroke-width="5" stroke-linecap="round"/><circle cx="100" cy="96" r="8" fill="' + cols[c.level] + '"/><circle cx="' + nx.toFixed(1) + '" cy="' + ny.toFixed(1) + '" r="10" fill="#0E1633" stroke="' + cols[c.level] + '" stroke-width="5"/></svg>';
};
const tipsFor = (r, a, w, risk, c, out, others) => {
  const t = [], x = D.wxDay(S.wx, r.day);
  if (D.driveThru(r)) t.push(['car', 'You stay in your car. The line is longest right after dark on weekends.']);
  if (c.level === 3) t.push(['clock', 'Very busy is likely: arrive 30 minutes early, or come late.']); else if (c.level === 2) t.push(['clock', 'Busy is likely: arriving 15 minutes early helps.']);
  if (a?.signup) t.push(['signup', 'Sign-up needed: register on the library’s page for this event.']);
  if (risk) { const dry = others.find(o => !D.riskOf(o, S.wx, a) && D.wxDay(S.wx, o.day)); t.push(['alert', riskWords(risk) + (dry ? '. ' + shortDay(dry.day) + ' looks drier.' : '.')]); }
  else if (out && w && w.a <= 5) t.push(['shirt', 'Dress warm: it should feel like ' + deg(w.a) + '.']);
  else if (out && w && w.a >= 30) t.push(['drop', 'Bring water: it should feel like ' + deg(w.a) + '.']);
  if (out && x?.set > 0 && r.start >= 0 && (r.end > r.start ? r.end : r.start + 60) > x.set + 20 && !D.driveThru(r)) t.push(['sunset', 'It gets dark at ' + D.hm(x.set + 25) + ': a flashlight helps on the way out.']);
  if (/\blights?\b/i.test(r.title) && x?.set > 0) t.push(['sunset', 'Lights look best after ' + D.hm(x.set + 30) + '.']);
  if (r.tots || /bab|toddler|infant/i.test(a?.ages ?? '')) t.push(['smile', 'Made with babies and toddlers in mind.']);
  if (r.src === 'K') t.push(['info', 'Times can change: check the event’s page before you go.']);
  return t;
};
const sheetView = id => {
  const r = S.events.find(x => x.id === id) ?? S.saved[id]; if (!r) return '';
  const t = today(), k = D.KINDS[r.kind], a = aboutOf(r), c = crowd(r), fit = D.fitOf(r, S.cal), w = D.weatherAt(r, S.wx), risk = D.riskOf(r, S.wx, a), out = D.isOutdoor(r, a), on = !!S.saved[r.id], pl = S.places.map?.[D.placeOf(r)] ?? null;
  const others = S.events.filter(x => D.seriesOf(x) === D.seriesOf(r) && x.id !== r.id && x.day >= t).sort(byTime), img = a?.img || pl?.img || '', dd = r.day - t;
  const rel = dd === 0 ? 'Today' : dd === 1 ? 'Tomorrow' : dd > 1 ? 'In ' + dd + ' days' : 'Already happened';
  let h = '<div class="banner" style="--kd:' + k.deep + ';--ke:' + k.end + ';--kl:' + k.light + '"><div class="orb" style="width:240px;height:240px;left:-60px;top:-40px"></div><div class="orb" style="width:140px;height:140px;left:44%;top:30%"></div><div class="art">' + ic(k.icon) + '</div>' + (img ? '<img src="' + esc(img) + '" alt="" referrerpolicy="no-referrer">' : '') +
    '<div class="bar2"><button class="round" data-act="close" aria-label="Back">' + ic('left') + '</button><button class="round' + (on ? ' on' : '') + '" data-act="save" data-id="' + esc(r.id) + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Saved' : 'Save') + '">' + ic('star') + '</button></div></div>';
  h += '<div class="sheet-body" style="--kd:' + k.deep + ';--ke:' + k.end + ';--kl:' + k.light + '"><span class="kindpill">' + ic(k.icon) + esc(k.name) + '</span>' + (isNew(r) ? ' <span class="tag new" style="height:30px;border-radius:15px">New this week</span>' : '') + '<h1>' + esc(r.title) + '</h1>';
  h += '<div class="facts"><div class="fact">' + ic('calendar') + '<div><b>' + esc(longDay(r.day)) + '</b><span>' + esc(when(r) + (r.end > r.start && r.start >= 0 ? ' · ' + length(r.end - r.start) : '') + ' · ' + rel) + '</span></div></div>' +
    '<div class="fact">' + ic('pin') + '<div><b>' + esc(r.place || 'Lexington') + (r.town ? ', ' + esc(r.town) : '') + '</b><span>' + esc(r.src === 'L' ? [a?.room, 'Lexington Public Library'].filter(Boolean).join(' · ') : a?.addr && a.addr !== r.place ? a.addr.replace(r.place + ', ', '') : r.town ? 'Day trip from Lexington' : 'Lexington, KY') + '</span></div><button class="btn glass" data-act="dir" data-id="' + esc(r.id) + '">' + ic('go') + 'Directions</button></div></div>';
  const chips = [];
  if (r.free) chips.push('<span class="tag free">' + ic('tag') + 'Free</span>'); else if (r.cost || a?.cost) chips.push('<span class="tag">' + ic('tag') + esc(r.cost || a.cost) + '</span>');
  if (a?.ages) chips.push('<span class="tag">' + ic('smile') + esc(a.ages) + '</span>'); else if (r.tots) chips.push('<span class="tag">' + ic('smile') + 'Little ones</span>');
  chips.push(D.driveThru(r) ? '<span class="tag">' + ic('car') + 'Drive-thru</span>' : out ? '<span class="tag">' + ic('tree') + 'Outdoors</span>' : '<span class="tag">' + ic('house') + 'Indoors</span>');
  if (a?.signup) chips.push('<span class="tag">' + ic('signup') + 'Sign-up needed</span>');
  if (others.length >= 2) chips.push('<span class="tag">' + ic('repeat') + 'On ' + (others.length + 1) + ' days</span>');
  h += '<div class="chiprow">' + chips.join('') + '</div>';
  // the calendar and the weather, side by side
  const calBox = fit.s === 'open' ? '<div class="big-line ok">' + ic('check') + '<b>You’re free</b></div><p>' + (fit.near ? 'Close to ' + esc(fit.near.title || 'something') + ' (' + D.span(fit.near.s, fit.near.e) + '), but it fits.' : 'Nothing on your calendar then.') + '</p>'
    : fit.s === 'clash' ? '<div class="big-line no">' + ic('calx') + '<b>Clashes</b></div><p>' + esc((fit.by.title || 'Busy') + ', ' + (fit.by.s <= 0 && fit.by.e >= 1440 ? 'all day' : D.span(fit.by.s, fit.by.e))) + '</p>'
    : A && S.calState !== 'granted' ? '<div class="big-line">' + ic('calendar') + '<b>Not checked</b></div><p><button class="linkbtn" data-act="' + (S.calState === 'blocked' ? 'settings' : 'askcal') + '" style="margin:0">Connect your calendar</button></p>' : '<div class="big-line">' + ic('calendar') + '<b>Not checked</b></div><p>Your calendar isn’t read this far ahead.</p>';
  const wxBox = w ? '<div class="big-line">' + I.sky(w.sky, '', r.start >= 0 && w.set > 0 && r.start > w.set) + '<b>' + deg(w.t) + '</b></div><p>' + esc(D.SKYWORD[w.sky]) + ' · feels ' + deg(w.a) + (w.p >= 10 ? ' · ' + w.p + '% chance of ' + (w.sky === 'snow' ? 'snow' : 'rain') : '') + (risk ? '' : out ? '<br><span class="ok">Fine for outside</span>' : '') + (risk ? '<br><span class="no">' + esc(riskWords(risk)) + '</span>' : '') + '</p>' : '<div class="big-line">' + I.sky('partly') + '<b>–</b></div><p>' + (r.day - t > 15 ? 'The forecast reaches 16 days ahead.' : 'No forecast yet.') + '</p>';
  h += '<div class="pair"><div class="box"><h3>Your calendar</h3>' + calBox + '</div><div class="box"><h3>Weather then</h3>' + wxBox + '</div></div>';
  // the crowd
  h += '<div class="box"><h3>How busy</h3><div class="gauge">' + gauge(c) + '<div class="lv"><b class="c' + c.level + '">' + esc(c.word) + '</b><span>Estimate</span></div></div><ul class="reasons">' +
    c.reasons.map(x => '<li>' + (x.n > 0 ? ic('up2', 'u') : x.n < 0 ? ic('down2', 'd') : ic('dot', 'z')) + '<span>' + esc(x.why) + '</span></li>').join('') + '</ul><div class="fine">No attendance numbers are published for these events, so this adds up what usually moves crowds: the day and hour, the school calendar, holidays, weather, price and how often it repeats.</div></div>';
  const tips = tipsFor(r, a, w, risk, c, out, others);
  if (tips.length) h += '<div class="box"><h3>Good to know</h3><ul class="tiplist">' + tips.map(([i, s]) => '<li>' + ic(i) + '<span>' + esc(s) + '</span></li>').join('') + '</ul></div>';
  // the event's own words
  if (a?.text) { const long = a.text.length > 420 && !S.more[r.id]; h += '<div class="box"><h3>About</h3><div class="about' + (long ? ' cut' : '') + '">' + esc(a.text) + '</div>' + (long ? '<button class="linkbtn" data-act="moretext" data-id="' + esc(r.id) + '">Read more' + ic('down') + '</button>' : '') + (a.agesLong && a.agesLong !== a.ages ? '<p>Ages: ' + esc(a.agesLong) + '</p>' : '') + '</div>'; }
  else if (r.src === 'K' && !r.deal) h += '<div class="box"><h3>About</h3>' + (S.failed[r.id] ? '<p>The details didn’t load.</p><button class="linkbtn" data-act="retry" data-id="' + esc(r.id) + '">' + ic('refresh') + 'Try again</button>' : '<div class="skel thin"></div><div class="skel thin" style="width:85%"></div><div class="skel thin" style="width:60%"></div>') + '</div>';
  if (others.length) h += '<div class="box"><h3>Other dates</h3><div class="dates">' + others.slice(0, 12).map(o => '<button data-act="open" data-id="' + esc(o.id) + '"' + (D.fitOf(o, S.cal).s === 'clash' ? ' class="clash" aria-label="' + esc(shortDay(o.day) + ', clashes with your plans') + '"' : '') + '><b>' + esc(D.sayDay(o.day, { month: 'short', day: 'numeric' })) + '</b><span>' + esc(D.sayDay(o.day, { weekday: 'short' }) + (o.start < 0 ? '' : ' ' + D.hm(o.start))) + '</span></button>').join('') + '</div></div>';
  if (pl?.text) h += '<div class="box"><h3>About the place</h3><div class="place">' + (pl.img ? '<img src="' + esc(pl.img) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' : '') + '<p class="about" style="font-size:14px">' + esc(pl.text.length > 320 ? pl.text.slice(0, 320).replace(/\s+\S*$/, '') + '…' : pl.text) + '</p></div><button class="linkbtn" data-act="url" data-url="' + esc(pl.url) + '">' + ic('web') + 'Read on Wikipedia</button></div>';
  h += '<div class="src">From ' + (r.src === 'L' ? 'the Lexington Public Library' : 'Lex Fun 4 Kids') + '</div></div>';
  h += '<div class="actions"><button class="act' + (on ? ' on' : '') + '" data-act="save" data-id="' + esc(r.id) + '" aria-pressed="' + on + '">' + ic('star') + (on ? 'Saved' : 'Save') + '</button><button class="act main" data-act="addcal" data-id="' + esc(r.id) + '">' + ic('calplus') + 'Add to calendar</button><button class="act" data-act="share" data-id="' + esc(r.id) + '">' + ic('share') + 'Share</button><button class="act" data-act="url" data-url="' + esc(r.url) + '">' + ic('web') + 'Page</button></div>';
  return h;
};
const infoView = () => {
  const ago = ms => { if (!ms) return 'Not yet'; const m = Math.round((now() - ms) / 60000); return m < 1 ? 'Just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' hr ago' : Math.round(m / 1440) + ' days ago'; };
  const v = A?.version?.() ?? 'web';
  return '<div class="info-top"><button class="round" data-act="close" aria-label="Back">' + ic('left') + '</button><h1>About</h1></div><div class="info-body">' +
    '<div class="box"><h3>Updated</h3><div class="kv">Events<span>' + ago(S.at) + '</span></div><div class="kv">Forecast<span>' + ago(S.wxAt) + '</span></div><div class="kv">Events kept<span>' + S.events.length + ', six weeks ahead</span></div><div class="row"><button class="btn gold" data-act="refresh">' + ic('refresh', S.loading ? 'spin' : '') + 'Refresh now</button></div></div>' +
    '<div class="box"><h3>Your calendar</h3><p style="margin-top:0">' + (S.calState === 'granted' ? 'Connected: ' + (S.cal ? S.cal.n + ' entries read for the next six weeks. Events marked “free” in your calendar don’t block anything.' : 'reading…') : 'Not connected. With it, events that clash with your plans move to their own section.') + ' Your calendar never leaves the phone.</p>' +
    (S.calState === 'granted' ? '' : '<div class="row">' + (S.calState === 'blocked' ? '<button class="btn glass" data-act="settings">Open app settings</button>' : '<button class="btn gold" data-act="askcal">Allow calendar</button>') + '</div>') + '</div>' +
    '<div class="box"><h3>Units</h3><div class="row" style="margin-top:0"><button class="btn ' + (S.prefs.unit === 'F' ? 'gold' : 'glass') + '" data-act="unit" data-u="F">°F</button><button class="btn ' + (S.prefs.unit === 'C' ? 'gold' : 'glass') + '" data-act="unit" data-u="C">°C</button></div></div>' +
    '<div class="box"><h3>Where it comes from</h3><div class="kv">Events<span>Lex Fun 4 Kids, Lexington Public Library</span></div><div class="kv">Forecast<span>Open-Meteo</span></div><div class="kv">Places<span>Wikipedia</span></div><div class="kv">School days<span>Fayette County Public Schools 2026–27</span></div><p>School breaks follow the district’s published calendar. Snow days can move the end of the year.</p></div>' +
    '<div class="box"><h3>The crowd estimate</h3><p style="margin-top:0">These events don’t publish attendance, so the gauge adds up what usually moves crowds: weekends and the hour, school breaks and holidays, the weather, free entry, sign-up limits, and whether an event runs once or on many days. Each event shows its reasons.</p></div>' +
    '<div class="box"><h3>App</h3><div class="kv">Version<span>' + esc(v) + '</span></div><div class="kv">Made for<span>Lexington, Kentucky</span></div></div></div>';
};

// THE HOME SCREEN WIDGET: what it shows, worked out here by the app's own rules, and handed to the phone. Temperatures stay in °C.
const widgetTips = () => {
  const t = today(), out = [], week = [];
  for (let d = t; d < t + 7; d++) { const x = D.wxDay(S.wx, d); if (x) week.push({ d, x }); }
  const score = o => o.x.hi - (o.x.p >= 40 ? 15 : o.x.p / 8) - (['rain', 'snow', 'storm', 'drizzle'].includes(D.skyOf(o.x.code)) && o.x.p >= 40 ? 10 : 0);
  if (week.length >= 3) { const b = week.reduce((a, o) => (score(o) > score(a) ? o : a)); out.push({ i: 'sun', l: 'Best day out', v: (b.d === t ? 'Today' : b.d === t + 1 ? 'Tomorrow' : D.sayDay(b.d, { weekday: 'short' })) + ' · ' + deg(b.x.hi) + ', ' + D.SKYWORD[D.skyOf(b.x.code)].toLowerCase(), d: b.d }); }
  const x = D.wxDay(S.wx, t); if (x?.set > 0) out.push({ i: 'sunset', l: 'Sunset today', v: D.hm(x.set) });
  for (let d = t; d < t + 60; d++) { const h = D.holidayOn(d); if (h) { out.push({ i: 'gift', l: 'Next holiday', v: h + ' · ' + (d === t ? 'today' : d === t + 1 ? 'tomorrow' : D.sayDay(d, { month: 'short', day: 'numeric' })), d }); break; } }
  const free = new Set(live().filter(r => r.day < t + 7 && r.free && !r.deal && !r.town && D.fitOf(r, S.cal).s !== 'clash').map(D.seriesOf)).size;
  out.push({ i: 'tag', l: 'Free, next 7 days', v: free + ' event' + (free === 1 ? '' : 's') });
  return out.slice(0, 4);
};
const widgetModel = () => {
  const t = today(), c = clock(), days = [];
  const row = (r, s, lead) => ({ id: r.id, t: r.title, k: r.kind, a: r.start, e: r.end, m: (lead ? D.sayDay(r.day, { weekday: 'short' }) + ' ' + D.partsOf(r.day).n + ' · ' : '') + when(r) + (placeLine(r) ? ' · ' + placeLine(r) : ''), f: r.free ? 1 : 0, n: isNew(r) ? 1 : 0, s: s ?? '' });
  for (let d = t; d < t + 14; d++) {
    const m = dayModel(d), x = D.wxDay(S.wx, d), st = D.dayStory(S.wx, d, t, c), sch = D.schoolOn(d);
    days.push({ d, hol: D.holidayOn(d) ?? '', school: sch.known && sch.out && !sch.weekend ? sch.name : '', x: x ? { hi: x.hi, lo: x.lo, g: st?.glyph ?? D.skyOf(x.code), long: st?.long ?? '', short: st?.short ?? '', set: x.set } : null,
      open: m.open.map(o => row(o.r)), risky: m.risky.map(o => row(o.r, riskWords(o.risk))), clash: m.clash.map(o => row(o.r, clashWords(o.fit.by))), trips: m.trips.map(r => row(r)), coming: m.coming.slice(0, 5).map(r => row(r, '', true)), deals: m.deals.map(r => ({ t: r.title, u: r.url })) });
  }
  return { v: 1, at: now(), data: S.at, unit: S.prefs.unit, cal: !!S.cal, now: S.wx?.now ? { t: S.wx.now.t, g: D.skyOf(S.wx.now.code), light: S.wx.now.light } : null, days, tips: widgetTips() };
};
let wt, sent = ''; const toWidget = () => { if (!A?.widget || BG) return; clearTimeout(wt); wt = setTimeout(() => { try { const m = widgetModel(), at = m.at; delete m.at; const j = JSON.stringify(m); if (j !== sent || now() - wAt > 30 * 60000) { sent = j; wAt = now(); m.at = at; A.widget(JSON.stringify(m)); } } catch (e) { console.log('widget: ' + e.message); } }, 800); };
let wAt = 0;

// PAINTING
const tabs = () => { const n = Object.values(S.saved).filter(r => r.day >= today()).length; $('#tabs').innerHTML = [['today', 'Today'], ['explore', 'Explore'], ['saved', 'Saved']].map(([k, l]) => '<button class="tab' + (S.tab === k ? ' on' : '') + '" data-act="tab" data-tab="' + k + '" aria-current="' + (S.tab === k ? 'page' : 'false') + '"><span class="ind">' + ic(k) + '</span>' + l + (k === 'saved' && n ? '<span class="bn">' + n + '</span>' : '') + '</button>').join(''); };
const paint = () => {
  if (BG) return;
  toWidget();
  const y = scrollY, stripX = $('.strip')?.scrollLeft ?? 0;
  if (S.tab === 'explore') exploreView();
  else { VIEW.innerHTML = S.tab === 'saved' ? savedView() : todayView(); const st = $('.strip'); if (st) st.scrollLeft = stripX; }
  if (S.tab !== 'explore' || !document.activeElement || document.activeElement.id !== 'q') scrollTo(0, y);
  tabs();
  if (S.open || S.info) paintSheet();
  deep();
};
const paintSheet = () => { const y = PANEL.scrollTop; PANEL.innerHTML = S.info ? infoView() : sheetView(S.open); PANEL.scrollTop = y; };
const deep = () => { try { A?.deep(!!(S.open || S.info || S.tab !== 'today' || (S.sel != null && S.sel !== today()))); } catch {} };
const openSheet = id => {
  const r = S.events.find(x => x.id === id) ?? S.saved[id]; if (!r) return;
  S.open = id; S.info = false; SHEET.hidden = false; document.documentElement.classList.add('locked'); PANEL.innerHTML = sheetView(id); PANEL.scrollTop = 0; deep();
  if (r.src === 'K' && !r.deal && !(now() - (aboutOf(r)?.at ?? 0) < 7 * DAYMS)) detailsFor(r).then(() => { store.set('about', S.about); delete S.failed[id]; if (S.open === id) paintSheet(); }).catch(e => { console.log('details: ' + e.message); S.failed[id] = true; if (S.open === id) paintSheet(); });
};
const openInfo = () => { S.info = true; S.open = null; SHEET.hidden = false; document.documentElement.classList.add('locked'); PANEL.innerHTML = infoView(); PANEL.scrollTop = 0; deep(); };
const closeSheet = () => { S.open = null; S.info = false; SHEET.hidden = true; PANEL.innerHTML = ''; document.documentElement.classList.remove('locked'); paint(); };
const settle = () => { VIEW.classList.add('anim'); setTimeout(() => VIEW.classList.remove('anim'), 450); };   // cards rise in only when the view changes
const go = tab => { if (S.tab === tab) { scrollTo({ top: 0, behavior: 'smooth' }); return; } S.tab = tab; history.replaceState(null, '', '#' + tab); VIEW.innerHTML = ''; settle(); paint(); scrollTo(0, 0); };
const back = () => {
  if (S.open || S.info) { closeSheet(); return true; }
  if (S.tab !== 'today') { go('today'); return true; }
  if (S.sel != null && S.sel !== today()) { S.sel = null; paint(); scrollTo(0, 0); return true; }
  return false;
};
let tt; const toast = msg => { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), 2200); };

// TAPS
const find = id => S.events.find(x => x.id === id) ?? S.saved[id];
const ACTS = {
  tab: b => go(b.dataset.tab),
  day: b => { S.sel = +b.dataset.d === today() ? null : +b.dataset.d; settle(); paint(); $('.tile.on')?.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' }); },
  open: b => openSheet(b.dataset.id),
  close: () => closeSheet(),
  info: () => openInfo(),
  save: b => { const r = find(b.dataset.id); if (!r) return; if (S.saved[r.id]) { delete S.saved[r.id]; toast('Removed from Saved'); } else { S.saved[r.id] = r; toast('Saved'); } store.set('saved', S.saved); paint(); },
  fold: b => { S.fold[b.dataset.k] = !S.fold[b.dataset.k]; paint(); },
  refresh: () => refresh(),
  unit: b => { S.prefs.unit = b.dataset.u || (S.prefs.unit === 'C' ? 'F' : 'C'); store.set('prefs', S.prefs); paint(); },
  askcal: () => { if (S.calState === 'blocked') A?.settings(); else A?.askCalendar(); },
  nocal: () => { S.prefs.calCard = false; store.set('prefs', S.prefs); paint(); toast('You can connect it later under About'); },
  settings: () => A?.settings(),
  url: b => A ? A.open(b.dataset.url) : window.open(b.dataset.url),
  dir: b => { const r = find(b.dataset.id); if (r) A?.open('https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(whereTo(r))); },
  addcal: b => { const r = find(b.dataset.id); if (!r || !A) return; const a = aboutOf(r); A.addEvent(JSON.stringify({ title: r.title, begin: D.msOf(r.day, Math.max(0, r.start)), end: r.start < 0 ? D.msOf(r.day + 1, 0) : D.msOf(r.day, r.end > r.start ? r.end : r.start + 60), allDay: r.start < 0, where: whereTo(r), about: ((a?.text ?? '').slice(0, 1500) + '\n\n' + r.url).trim() })); },
  share: b => { const r = find(b.dataset.id); if (r && A) A.share(r.title, r.title + '\n' + shortDay(r.day) + (r.start < 0 ? '' : ', ' + D.hm(r.start)) + (r.place ? ' · ' + placeLine(r) : '') + '\n' + r.url); },
  moretext: b => { S.more[b.dataset.id] = true; paintSheet(); },
  retry: b => { delete S.failed[b.dataset.id]; openSheet(b.dataset.id); },
  when: b => { S.when = b.dataset.w; exploreParts(); scrollTo(0, 0); },
  flag: b => { const k = b.dataset.k; S.flags.has(k) ? S.flags.delete(k) : S.flags.add(k); exploreParts(); },
  kind: b => { const k = +b.dataset.k; S.kind = S.kind === k ? -1 : k; exploreParts(); },
  reset: () => { S.flags.clear(); S.kind = -1; S.q = ''; S.when = 'all'; VIEW.innerHTML = ''; exploreView(); },
  clearq: () => { S.q = ''; const q = $('#q'); q.value = ''; q.nextElementSibling.hidden = true; exploreParts(); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; ACTS[b.dataset.act]?.(b, e); });
document.addEventListener('error', e => { if (e.target?.tagName === 'IMG') e.target.remove(); }, true);   // a picture that doesn't load leaves the drawing under it
document.addEventListener('input', e => { if (e.target.id !== 'q') return; S.q = e.target.value; e.target.nextElementSibling.hidden = !S.q; exploreParts(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') back(); if (e.key === 'Enter' && e.target.id === 'q') e.target.blur(); });
// left open: every 5 minutes, what is over goes and his calendar is read again; a new day or old news brings a refresh
setInterval(() => { if (BG || document.visibilityState !== 'visible') return; if (stale()) { refresh(); return; } readCalendar().then(() => { fresh(); if (!S.open && !S.info) paint(); }); }, 5 * 60000);

// START: what was kept shows at once, then the newest
if (BG) {
  (async () => {
    try { await readCalendar(); if (FORCE || stale()) await refresh(); await details(); }
    catch (e) { console.log('widget refresh: ' + e.message); }
    try { A?.widget?.(JSON.stringify(widgetModel())); } finally { A?.done?.(); }
  })();
  return;
}
setRoom(A?.room?.() ?? '24,16,0');
S.tab = ['today', 'explore', 'saved'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'today';
if (D.dayOf(S.at) !== today()) S.events = S.events.filter(r => r.day >= today());
paint();
try { A?.ready(); } catch {}
try { const to = A?.first?.(); if (to) FEnative.go(JSON.parse(to)); } catch (e) { console.log('widget tap: ' + e.message); }
readCalendar().then(() => { fresh(); paint(); });
if (now() - S.at > 3 * HOUR || !S.events.length || D.dayOf(S.at) !== today()) refresh(); else { details(); places(); }
window.FE = { S, refresh, paint, openSheet, back, crowd, widgetModel };
})();
