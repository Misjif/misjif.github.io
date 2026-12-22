'use strict';
// Lexington Family Events: the screens. Today (the day's weather and what fits), Explore (every event, with filters),
// Ideas (places to go any day), Saved, and each event and place in full. The phone fetches the sites (FamilyAndroid.fetch), reads the calendar, and opens links.
(function () {
const D = window.D, I = window.ICONS, ic = I.ic, A = window.FamilyAndroid ?? null, IDS = window.IDEAS;
// WEB: her iPhone's copy of the app (a Home Screen web app); P: the pairing between the two phones (pair.js)
const WEB = !!window.FE_WEB, P = window.Pair ?? null;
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
  idea: null, fromIdea: null, iday: null, icat: 'all', iflags: new Set(), ideas: store.get('ideas', {}),
  events: store.get('events', []), at: store.get('at', 0), wx: store.get('wx', null), wxAt: store.get('wxAt', 0),
  hist: store.get('hist', {}), plans: store.get('plans', {}), week: WEB ? null : store.get('week', null), notes: store.get('notes', {}), out: null, rplans: null, tips: store.get('tips', { on: true, seen: {} }), off: store.get('off', {}), oplan: null, rate: null, rest: store.get('rest', {}), checkin: store.get('checkin', {}), history: store.get('history', {}), ci: null, wkplan: null, about: store.get('about', {}), places: store.get('places', { at: 0, map: {} }), saved: store.get('saved', {}), seen: store.get('seen', { base: 0, s: {} }),
  prefs: { unit: 'F', calCard: true, ...store.get('prefs', {}) }, cal: null, calState: A ? A.calendarState() : 'none', loading: false, err: '', fold: { risk: true, clash: true, trips: true, out: true, care: true, kbed: true, kclash: true, big: true },
  wins: store.get('wins', {}), adjust: null, mode: null, kidEdit: false, kd: null, wk: store.get('wk', null),
  book: store.get('book', {}), reg: store.get('reg', {}),   // what he booked or skipped, by event series; the library's sign-up pages, by event id   // her work days' family windows he moved, by day: [from, to] in minutes (the rest are 3:00 to 5:30 PM)
};
const now = () => Date.now(), today = () => D.dayOf(now()), clock = () => D.clockOf(now());
const deg = c => (c == null ? '–' : Math.round(S.prefs.unit === 'C' ? c : c * 1.8 + 32) + '°');
const byTime = (a, b) => a.day - b.day || (a.start < 0) - (b.start < 0) || a.start - b.start || a.title.localeCompare(b.title);
const live = () => { const t = today(), c = clock(); return S.events.filter(r => r.day > t || (r.day === t && (r.start < 0 || (r.end > r.start ? r.end : r.start + 60) > c))); };
const aboutOf = r => S.about[D.seriesOf(r)] ?? null;
// 1.19: drive-throughs (marked once their details say so), and the holiday lights no calendar lists (one row a night, each with its details)
const markDrive = () => { S.events = S.events.filter(r => !D.closedOn(r)); for (const r of S.events) r.drive = r.src === 'G' || D.isDrive(r, S.about[D.seriesOf(r)]); };   // 1.20: and drops a night a known place is closed (Southern Lights on Christmas Day)
const addLights = () => { const t = today(), rows = D.holidayLights(t); for (const r of rows) { S.about[D.seriesOf(r)] = { ...r.about, at: now() }; delete r.about; } S.events = D.merge(S.events, rows, t, r => r.src === 'G'); markDrive(); };
let counts = null; const crowds = new Map();
const seriesCount = r => { if (!counts) { counts = new Map(); for (const e of S.events) { const k = D.seriesOf(e); counts.set(k, (counts.get(k) ?? 0) + 1); } } return counts.get(D.seriesOf(r)) ?? 1; };
const crowd = r => { let c = crowds.get(r.id); if (!c) { c = D.crowdOf(r, { wx: S.wx, dates: seriesCount(r), about: aboutOf(r) }); const h = S.history?.[D.seriesOf(r)]; if (h?.busy === 'more' || h?.busy === 'less') { const lv = Math.max(0, Math.min(3, c.level + (h.busy === 'more' ? 1 : -1))); c = { ...c, level: lv, word: D.LEVELS[lv], learned: true }; } crowds.set(r.id, c); } return c; };   // 1.17: his "busier" or "quieter" moves the estimate
const fresh = () => { counts = null; crowds.clear(); learnBook(); markDrive(); };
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
  notify: () => paint(),
  calWrite: () => { calTried.clear(); calSync(); paint(); },
  loc: () => { toLeave(); paint(); if (!SHEET.hidden) paintSheet(); },   // 1.17: the location question, answered   // 1.16: writing to his calendar, allowed (or not)   // the answer to the notifications question
  // a tap on the Home screen widget: an event, or a day
  go: (to = {}) => { if (BG) return; H.length = 0; if (to.page === 'checkin') { if (S.tab !== 'today') go('today'); openCheckin(0); return; } if (to.page === 'outing' || to.page === 'rate') { if (S.open || S.info || S.idea) closeSheet(); if (S.tab !== 'today') go('today'); if (to.page === 'rate') { takeLeft(); const q = toRate(); if (q) openRate(q.id); return; } const pl = outingNow() ?? plansOn(today())[0]; if (pl) openOuting(pl.id); return; } if (to.page === 'offdays') { if (S.open || S.info || S.idea) closeSheet(); if (S.tab !== 'today') go('today'); openOffdays(); return; } if (to.page === 'weekend') { if (S.open || S.info || S.idea) closeSheet(); if (S.tab !== 'today') go('today'); setTimeout(() => $('#wkend')?.scrollIntoView({ block: 'center' }), 100); return; } if (typeof to.idea === 'string' && ideaById(to.idea)) { if (S.tab !== 'today') go('today'); if (Number.isInteger(to.day) && to.day >= today()) S.iday = to.day; openIdea(to.idea); return; } if (typeof to.open === 'string' && find(to.open)) { if (S.tab !== 'today') go('today'); openSheet(to.open); } else if (Number.isInteger(to.day) && to.day >= today()) { if (S.open || S.info || S.idea) closeSheet(); if (S.tab !== 'today') go('today'); S.sel = to.day === today() ? null : to.day; if (to.fold) S.fold[to.fold] = false; paint(); scrollTo(0, 0); } },
};
const BG = /^#bg/.test(location.hash), FORCE = location.hash === '#bg!';   // the widget's own refresh, with no one looking: fetch, work out, hand over, done (forced: its refresh button)
const setRoom = r => { const [t, b, k] = String(r || '24,16,0').split(',').map(Number); const s = document.documentElement.style; s.setProperty('--safe-t', (t || 0) + 'px'); s.setProperty('--safe-b', (b || 0) + 'px'); document.body.classList.toggle('typing', k === 1); };

// HIS CALENDAR, read on the phone; nothing leaves it. Her shifts in it (once he says which entries they are) mark her work days
const readCalendar = async () => {
  if (WEB) { S.calState = S.cal ? 'shared' : 'none'; return; }   // her app: what fits the family comes with the events
  S.calState = A ? A.calendarState() : 'none';
  if (S.calState !== 'granted') { S.cal = null; return; }
  const from = today(), to = from + D.AHEAD + 1;
  try {
    const list = JSON.parse(await call(id => A.calendar(id, D.msOf(from), D.msOf(to + 1)), 15000)), hers = S.prefs.shift ? D.shiftTest(S.prefs.shift) : () => false;
    S.cal = { from, to, busy: D.busyOf(list.filter(e => !hers(e))), work: S.prefs.shift ? D.shiftDays(list, hers) : {}, win: S.wins, n: list.length, at: now(), guess: S.prefs.shift == null ? D.shiftGuess(list) : null };
    const wk = Object.keys(S.cal.work).map(Number), last = wk.length ? Math.max(...wk) : null, was = S.prefs.knownTo;   // her schedule, known through
    if (last != null && (was == null || last > was)) { if (was != null && last > was) S.prefs.newSched = { from: Math.max(was + 1, from), to: last }; S.prefs.knownTo = last; store.set('prefs', S.prefs); }
  }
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
  if (WEB) return webRefresh();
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
  S.events = D.merge(S.events, got, t, r => (r.src === 'G' ? false : r.src === 'K' ? kUp >= 0 && r.day <= kUp : blocks.has(Math.floor(r.day / D.BLOCK))));
  if (got.length) S.at = now();
  addLights();
  for (const id in S.saved) { const r = S.events.find(x => x.id === id); if (r) S.saved[id] = r; }
  markSeen(); fresh(); save(); store.set('saved', S.saved); tidyAbout();
  S.loading = false;
  await readCalendar(); paint(); share();
  if (!BG) { details(); places(); bookDetails(); }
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
// what may need booking: the library's sign-up pages (kept a day), and the other site's paid events in full (kept a week)
const maybeSignup = r => { const a = aboutOf(r), x = a?.text ?? ''; return !!(a?.signup || (/regist|sign[- ]?up|space is limited/i.test(x) && !/no registration|not required/i.test(x))); };
const bookDetails = async () => {
  if (WEB) return;
  const t = today(), all = live().filter(r => !r.deal && r.day <= t + D.AHEAD);
  const libs = all.filter(r => r.src === 'L' && maybeSignup(r) && !(now() - (S.reg[r.lid]?.at ?? 0) < DAYMS)).slice(0, 10);
  const paid = [...new Map(all.filter(r => r.src === 'K' && !r.free && !(now() - (aboutOf(r)?.at ?? 0) < 7 * DAYMS)).map(r => [D.seriesOf(r), r])).values()].slice(0, 14);
  if (!libs.length && !paid.length) return;
  await D.pool(libs, 2, async r => { try { S.reg[r.lid] = D.regOf(await get(r.url), now()); } catch (e) { console.log('sign-up page: ' + e.message); } });
  await D.pool(paid, 2, r => detailsFor(r).catch(e => console.log('details: ' + e.message)));
  for (const id in S.reg) if (now() - S.reg[id].at > 10 * DAYMS) delete S.reg[id];
  store.set('reg', S.reg); store.set('about', S.about); fresh(); paint();
};
const details = async () => {
  if (WEB) return;
  const t = today(), want = [...new Map(live().filter(r => r.src === 'K' && !r.deal && r.day <= t + 2 && !(now() - (aboutOf(r)?.at ?? 0) < 7 * DAYMS)).map(r => [D.seriesOf(r), r])).values()].slice(0, 16);
  if (!want.length) return;
  await D.pool(want, 2, detailsFor); store.set('about', S.about); paint();
};
const places = async () => {
  if (WEB) return;
  if (now() - (S.places.at ?? 0) < 20 * DAYMS && S.places.v === 2) return;
  const titles = [...new Set([...D.PLACES.map(x => x[1]), ...IDS.LIST.map(p => p.wiki).filter(Boolean)])], map = {}; let ok = false;
  for (const u of D.wikiUrls(titles)) { try { Object.assign(map, D.wikiOf(JSON.parse(await get(u)), titles)); ok = true; } catch (e) { console.log('wikipedia: ' + e.message); } }
  if (ok) { S.places = { at: now(), map, v: 2 }; store.set('places', S.places); paint(); }
};
// what is old: events or weather over 3 hours old, or from another day
const stale = () => !S.events.length || now() - S.at > 3 * HOUR || D.dayOf(S.at) !== today() || now() - S.wxAt > 3 * HOUR || D.dayOf(S.wxAt) !== today();
// back in the app: what the widget's refresh fetched meanwhile, his calendar again, and new events and weather when old
const resume = () => {
  takeWidgetSkips(); takeWidgetStars(); takeRest(); takeRates(); takeLeft();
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
const clashWords = b => 'Clashes with ' + (b?.title || (WEB ? theirs() + ' plans' : 'your plans')) + (b && b.e != null ? ', ' + (b.s <= 0 && b.e >= 1440 ? 'all day' : D.span(b.s, b.e)) : '');
// her work days: her name comes from his own calendar's words (“Name work”), on the phone; without one, “her”
const herName = () => { const p = String(S.prefs.shift ?? '').trim(), n = p.replace(/\s+(work|works|shifts?)$/i, '').trim(); return n && n !== p && n.length <= 24 ? n : ''; };
const hers = () => (WEB ? 'your' : herName() ? herName() + '’s' : 'her');
// her app: the other phone's owner, for “Brian’s plans”
const partner = () => S.partner || '';
const theirs = () => (partner() ? partner() + '’s' : 'his');
const winOf = d => S.cal?.win?.[d] ?? D.WIN, isWork = d => !!S.cal?.work?.[d];
const iffyWords = f => 'Iffy: ' + hers() + ' work day, ' + (f.car ? 'from the car before bed' : D.span(f.w[0], f.w[1]));
const outWords = f => (f.why === 'shift' ? 'During ' + hers() + ' shift' : 'Too close to bedtime');
const fitWords = f => (f?.s === 'iffy' ? iffyWords(f) : f?.s === 'out' ? outWords(f) : f?.s === 'clash' ? clashWords(f.by) : '');
const fitLine = f => (f?.s === 'iffy' ? '<div class="st iffy">' + ic('alert') + esc(iffyWords(f)) + '</div>' : f?.s === 'out' ? '<div class="st out">' + ic('alert') + esc(outWords(f)) + '</div>' : f?.s === 'clash' ? '<div class="st">' + ic('calx') + esc(clashWords(f.by)) + '</div>' : '');
const placeLine = r => (r.place || '').replace(/^The /, '') + (r.town ? ', ' + r.town : '');
const whereTo = r => { const kn = D.knownOf(r); if (kn) return kn.addr; const a = aboutOf(r);   // 1.20: a known place's right entrance first
  if (r.src === 'L') return 'Lexington Public Library ' + r.place.replace(/ Branch$/i, '') + ', Lexington, KY'; return a?.addr || [r.place, r.town || 'Lexington', 'KY'].filter(Boolean).join(', '); };
const meter = () => '<span class="meter" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';

// A CARD
const card = (r, o = {}) => {
  const k = D.KINDS[r.kind], a = aboutOf(r), c = crowd(r), on = !!S.saved[r.id], out = D.isOutdoor(r, a), tags = [], act = D.actOf(r, a), hard = o.hard ?? hardFor(r);
  const meta = (o.leaf ? D.sayDay(r.day, { weekday: 'short' }) + ' · ' : '') + when(r) + (placeLine(r) ? ' · ' + placeLine(r) : '');
  if (isNew(r)) tags.push('<span class="tag new">New</span>');
  if (r.free) tags.push('<span class="tag free">Free</span>'); else if (r.cost || a?.cost) tags.push('<span class="tag">' + esc((r.cost || a.cost).slice(0, 22)) + '</span>');
  if (!hard && (r.tots || /bab|toddler|infant/i.test(a?.ages ?? ''))) tags.push('<span class="tag">' + ic('smile') + 'Ages 0–3</span>');
  if (D.driveThru(r)) tags.push('<span class="tag">' + ic('car') + 'Drive-thru</span>'); else if (out) tags.push('<span class="tag">' + ic('tree') + 'Outdoors</span>');
  if (a?.signup) tags.push('<span class="tag">' + ic('signup') + 'Sign-up</span>');
  // her work day (yellow: iffy, red: out) or his own plans, and the weather's risk
  const f = o.fit ?? (o.clash ? { s: 'clash', by: o.clash } : null), status = fitLine(f) + kidLine(o.kid) + (o.risk ? '<div class="st warn">' + ic('alert') + esc(riskWords(o.risk)) + '</div>' : '') + (hard ? hardLine(hard) : '');
  return '<article class="ev' + (f?.s === 'out' ? ' out' : '') + '" style="--kd:' + k.deep + ';--ke:' + k.end + ';--kl:' + k.light + '"><button class="ev-hit" data-act="open" data-id="' + esc(r.id) + '" aria-label="' + esc(r.title + ', ' + (o.leaf ? shortDay(r.day) + ', ' : '') + meta + (fitWords(f) ? ', ' + fitWords(f) : '') + ', ' + ACTWORD[act.n].toLowerCase() + ', ' + c.word.toLowerCase() + ' crowd likely') + '"></button>' +
    (o.leaf ? '<div class="leaf"><span>' + esc(D.sayDay(r.day, { month: 'short' })) + '</span><b>' + D.partsOf(r.day).n + '</b></div>' : '<div class="badge">' + ic(k.icon) + '</div>') +
    '<div class="body"><div class="t">' + esc(r.title) + '</div><div class="m">' + esc(meta) + '</div>' + status + '<div class="tags">' + tags.slice(0, 3).join('') + actTag(act.n, act.why) + '<span class="tag c' + c.level + '">' + meter() + esc(c.word) + '</span></div></div>' +
    '<button class="star' + (on ? ' on' : '') + '" data-act="save" data-id="' + esc(r.id) + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Saved: ' : 'Save ') + esc(r.title) + '">' + ic('star') + '</button></article>';
};
const sec = (title, n, icon, cls = '') => '<div class="sec' + (cls ? ' ' + cls : '') + '">' + ic(icon) + '<h2>' + esc(title) + (n ? '<span class="n">' + n + '</span>' : '') + '</h2></div>';
const fold = (key, title, n, icon, inner) => '<button class="sec fold ' + key + '" data-act="fold" data-k="' + key + '" aria-expanded="' + !S.fold[key] + '">' + ic(icon) + '<h2>' + esc(title) + '<span class="n">' + n + '</span></h2>' + ic(S.fold[key] ? 'down' : 'up') + '</button>' + (S.fold[key] ? '' : inner);
const empty = (icon, title, words, button = '') => '<div class="empty"><div class="disc">' + ic(icon) + '</div><b>' + esc(title) + '</b>' + esc(words) + (button ? '<div class="row" style="justify-content:center">' + button + '</div>' : '') + '</div>';
const skeleton = n => Array.from({ length: n }, () => '<div class="skel"></div>').join('');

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
  let phase = 'day', at = 0.5;
  if (isToday && x && x.rise > 0 && x.set > 0) { phase = c < x.rise - 40 || c > x.set + 40 ? 'night' : c < x.rise + 50 ? 'dawn' : c > x.set - 70 ? 'dusk' : 'day'; at = (c - x.rise) / (x.set - x.rise); }
  const kind = nowWx ? D.skyOf(nowWx.code) : story?.glyph ?? (x ? D.skyOf(x.code) : 'partly'), hol = D.holidayOn(day), sch = D.schoolOn(day);
  const note = hol || (sch.known && sch.out && !sch.weekend ? sch.name : '');
  const top = (isToday || day === t + 1 ? dayWord(day) + ' · ' : '') + D.sayDay(day, { weekday: 'long' }), big = D.sayDay(day, { month: 'long', day: 'numeric' });   // 1.18: the weekday up top, so the date fits on one line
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
    s += '<button class="tile' + (d === sel ? ' on' : '') + (d === t ? ' today' : '') + (isWork(d) ? ' work' : '') + '" data-act="day" data-d="' + d + '" role="tab" aria-selected="' + (d === sel) + '" aria-label="' + esc(longDay(d) + (x ? ', high ' + deg(x.hi) + ', ' + D.SKYWORD[g] : '') + (isWork(d) ? ', ' + hers() + ' work day' : '')) + '"><span class="wd">' + (d === t ? 'Today' : esc(D.sayDay(d, { weekday: 'short' }))) + '</span><span class="dn">' + D.partsOf(d).n + '</span><span class="hi">' + (x ? I.sky(g) + deg(x.hi) : '–') + '</span></button>'; }
  return s + '</div>';
};
const calCard = () => '<div class="callout">' + ic('calendar') + '<div><b>See what fits your day</b><span>Let the app read your phone’s calendar to sort out events that clash with your plans. It never leaves your phone.</span><div class="row">' +
  (S.calState === 'blocked' ? '<button class="btn gold" data-act="settings">Open app settings</button>' : '<button class="btn gold" data-act="askcal">Allow calendar</button>') + '<button class="btn glass" data-act="nocal">Not now</button></div></div></div>';
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
// THIS WEEK: three picks for the next seven days, always first on Today and on the widget. Something for the family to book ahead
// (her days off first), a day trip for him and their son (not on a daycare day), and a place from Ideas on one of her days off.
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
  const book = bookList().filter(o => o.b.state !== 'full' && o.b.state !== 'closed' && o.r.day <= t + 35 && !skip.book.includes(o.k)).map(o => ({ key: o.k, r: o.r, d: o.r.day, u: uColor(o.u), s: 100 + (3 - Math.max(0, UORDER.indexOf(o.u?.band))) * 25 + (o.u?.score ?? 0) * 20 - (o.f.s === 'iffy' ? 30 : 0) - (o.later ? 10 : 0), when: urgWords(o, true) + ' · ' + D.sayDay(o.r.day, { weekday: 'short', month: 'short', day: 'numeric' }) }));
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
    return '<div class="wk-row ' + slot + '"><button class="ev-hit" data-act="' + (o.r ? 'open' : 'wplace') + '" data-id="' + esc(o.r ? o.r.id : o.p.id) + '" data-d="' + o.d + '" aria-label="' + esc(l + ': ' + title + ', ' + when) + '"></button><div class="wk-ic">' + ic(icon) + '</div><div class="body"><span class="k">' + esc(l) + '</span><b>' + esc(title) + '</b><span class="m"' + (o.u ? ' style="color:' + o.u + '"' : '') + '>' + esc(when) + '</span></div>' +
      '<button class="round sm" data-act="wnext" data-slot="' + slot + '" data-key="' + esc(o.key) + '" aria-label="' + esc('Another idea: ' + l) + '">' + ic('refresh') + '</button></div>'; }).join('') + '</section>';
};
// HIM AND THEIR SON: baby and toddler things he can take him to. Her shifts don't matter here; his own plans, the daycare hours
// on daycare days, and bedtime do. The son's name, birth month and daycare hours live in the phone's settings only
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
const actBox = (n, why, hard, how) => '<div class="box"><h3>How active</h3><div class="lvls" aria-hidden="true">' + ['Low', 'Medium', 'High'].map((x, i) => '<span class="lvl act' + (i + 1) + (i + 1 === n ? ' on' : '') + '">' + x + '</span>').join('') + '</div><p class="actwhy">' + ic('walk') + '<span><b class="act' + n + '">' + ACTWORD[n] + '</b> · ' + esc(why) + '</span></p>' + (hard ? hardLine(hard) : '') + '<div class="fine">' + esc(how) + '</div></div>';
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
// on her work day, before the family window, Today opens on his and their son's side; a tap switches
const modeOf = sel => (WEB ? 'family' : (S.mode?.d === sel ? S.mode.m : null) ?? (isWork(sel) && (sel !== today() || clock() < winOf(sel)[0]) ? 'kid' : 'family'));
const modeSeg = md => '<div class="seg mode" role="tablist" aria-label="Who’s going">' + [['family', 'Family', 'people'], ['kid', kidLabel(), 'smile']].map(([k, l, i]) => '<button data-act="mode" data-m="' + k + '" role="tab" aria-selected="' + (md === k) + '"' + (md === k ? ' class="on"' : '') + '>' + ic(i) + esc(l) + '</button>').join('') + '</div>';
const kidSetup = () => {
  const k = S.prefs.kid ?? {}, c = k.care ?? {}, y = D.partsOf(today()).year, born = /^\d{4}-\d{2}$/.test(k.born ?? '') ? k.born : y + '-01'; S.kd ??= new Set(c.days ?? []);
  const opt = (v, l, on) => '<option value="' + v + '"' + (on ? ' selected' : '') + '>' + esc(l) + '</option>', times = (a, b, on) => Array.from({ length: (b - a) / 30 + 1 }, (_, i) => a + i * 30).map(m => opt(m, D.hm(m), m === on)).join('');
  return '<div class="callout kidset">' + ic('smile') + '<div><b>The page for you two</b><span>His name, birthday month and daycare hours. They stay on this phone.</span>' +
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
  if (!WEB) h += outingCard() + offCard();
  h += asksCard();
  if (!WEB) h += checkinBar() + weekendCard(); else { if (S.week?.text && wkKey(today()) <= S.week.wk) h += weekNote(); h += herPlans(); }
  if (S.events.length) h += weekView();
  if (!S.events.length) return h + (S.loading ? '<div style="height:16px"></div>' + skeleton(4) : WEB ? empty('calendar', 'Waiting for the events', 'They come from ' + theirs() + ' phone each time it opens the app.') : empty('calendar', 'No events yet', 'Tap refresh to get the newest events.', '<button class="btn gold" data-act="refresh">' + ic('refresh') + 'Get events</button>'));
  const tips = tidbits(sel, m);
  if (tips.length) h += '<ul class="tips" aria-label="Good to know">' + tips.map(x => '<li>' + ic(x.icon) + '<span>' + esc(x.text) + '</span></li>').join('') + '</ul>';
  if (m.deals.length) h += '<div class="links">' + m.deals.map(r => '<button class="pill" data-act="url" data-url="' + esc(r.url) + '">' + ic(/santa/i.test(r.title) ? 'gift' : /eat/i.test(r.title) ? 'tag' : 'web') + esc(r.title) + ic('right', 'sm') + '</button>').join('') + '</div>';
  if (A && S.calState !== 'granted' && S.prefs.calCard) h += calCard();
  if (S.cal?.guess && S.prefs.shift == null) h += shiftCard(S.cal.guess);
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
  if (m.coming.length) h += sec('Coming up', 0, 'calendar') + m.coming.map(r => card(r, { leaf: true, fit: D.fitOf(r, S.cal) })).join('') + '<button class="more" data-act="tab" data-tab="explore">See every event in Explore' + ic('right') + '</button>';
  h += '<button class="more ideas-link" data-act="tab" data-tab="ideas">' + ic('ideas') + 'Places to go ' + (sel === t ? 'today' : 'any day') + ', not just events' + ic('right') + '</button>';
  return h;
};

// EXPLORE
const WHEN = [['today', 'Today'], ['tomorrow', 'Tomorrow'], ['weekend', 'Weekend'], ['week', '7 days'], ['all', 'All']];
const FLAGS = [['free', 'Free', 'tag'], ['tots', 'Ages 0–3', 'smile'], ['fits', 'Fits my calendar', 'check'], ['quiet', 'Less crowded', 'people'], ['easy', 'Low activity', 'walk'], ['inside', 'Indoors', 'house'], ['outside', 'Outdoors', 'tree'], ['new', 'New', 'sparkle'], ['trips', 'Day trips', 'car']];
const rangeOf = w => { const t = today(), wd = D.partsOf(t).weekday; if (w === 'today') return [t, t]; if (w === 'tomorrow') return [t + 1, t + 1]; if (w === 'weekend') return wd === 0 ? [t, t] : wd === 6 ? [t, t + 1] : [t + 6 - wd, t + 7 - wd]; if (w === 'week') return [t, t + 6]; return [t, t + 400]; };
const fits = r => { const s = D.fitOf(r, S.cal).s; return s === 'open' || s === 'iffy'; };   // iffy ones still fit, in yellow
// 1.19: the words an event can be found by, kept until its details change
const hays = new Map();
const hayFor = r => { const a = aboutOf(r), k = r.title + '|' + (a?.at ?? 0) + '|' + !!r.drive; let h = hays.get(r.id); if (h?.k !== k) { h = D.hayOf([r.title, r.place, r.town, D.KINDS[r.kind]?.name, a?.text, a?.ages, a?.addr, r.free ? 'free' : '', r.drive ? 'drive-through' : ''].join(' ')); h.k = k; hays.set(r.id, h); } return h; };
const exploreList = () => {
  const f = D.finder(S.q, today()), [a, b] = f.when.day !== null ? [f.when.day, f.when.to] : rangeOf(S.when), F = S.flags;
  const list = live().filter(r => {
    if (r.day < a || r.day > b || r.deal || (S.kind >= 0 && r.kind !== S.kind)) return false;
    const ab = aboutOf(r);
    if (F.has('free') && !r.free) return false;
    if (F.has('tots') && (!(r.tots || /bab|toddler|infant/i.test(ab?.ages ?? '')) || hardFor(r))) return false;
    if (F.has('fits') && !fits(r)) return false;
    if (F.has('quiet') && crowd(r).level > 1) return false;
    if (F.has('easy') && D.actOf(r, ab).n > 1) return false;
    if (F.has('inside') && D.isOutdoor(r, ab)) return false;
    if (F.has('outside') && !D.isOutdoor(r, ab)) return false;
    if (F.has('new') && !isNew(r)) return false;
    if (F.has('trips') && !r.town) return false;
    return true;
  });
  S.qinfo = { label: f.when.label, words: f.words, part: false, more: 0 };
  if (!f.words.length) return list.sort(byTime);
  const pool = live().filter(r => !r.deal); f.prep(pool.map(hayFor));
  const n = list.map(r => f.count(hayFor(r))), best = Math.max(0, ...n), whole = f.words.length;
  S.qinfo.part = best > 0 && best < whole;   // no event has every word: these have the most of them
  S.qinfo.more = pool.filter(r => (f.when.day === null || (r.day >= a && r.day <= b)) && f.count(hayFor(r)) === whole).length - n.filter(x => x === whole).length;   // all the words, but other days or filters
  return list.filter((r, i) => best > 0 && n[i] === best).sort(byTime);
};
const exploreTop = () => '<div class="top"><h1>Explore<small id="cnt"></small></h1><label class="search">' + ic('search') + '<input id="q" type="search" placeholder="Search events, places, days, ages" value="' + esc(S.q) + '" autocomplete="off" enterkeyhint="search"><button data-act="clearq" aria-label="Clear the search"' + (S.q ? '' : ' hidden') + '>' + ic('x') + '</button></label>' +
  '<div class="seg" id="when" role="tablist">' + WHEN.map(([k, l]) => '<button data-act="when" data-w="' + k + '" role="tab" aria-selected="' + (S.when === k) + '"' + (S.when === k ? ' class="on"' : '') + '>' + l + '</button>').join('') + '</div><div class="chips" id="flags"></div><div class="chips" id="kinds"></div></div><div id="results"></div>';
const exploreParts = () => {
  $('#flags').innerHTML = FLAGS.map(([k, l, i]) => '<button class="chip' + (S.flags.has(k) ? ' on' : '') + '" data-act="flag" data-k="' + k + '" aria-pressed="' + S.flags.has(k) + '"' + (k === 'fits' && !S.cal ? ' disabled' : '') + '>' + ic(i) + l + '</button>').join('');
  $('#kinds').innerHTML = D.KINDS.map((k, i) => '<button class="chip' + (S.kind === i ? ' on' : '') + '" style="--kl:' + k.light + '" data-act="kind" data-k="' + i + '" aria-pressed="' + (S.kind === i) + '"><span class="dot"></span>' + k.name + '</button>').join('');
  for (const b of document.querySelectorAll('#when button')) { const on = b.dataset.w === S.when; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }
  const list = exploreList(), shown = list.slice(0, 160), byDay = new Map();
  for (const r of shown) byDay.get(r.day)?.push(r) ?? byDay.set(r.day, [r]);
  const qi = S.qinfo ?? {}, said = '“' + esc(S.q.trim()) + '”';
  let h = (qi.label ? '<div class="qwhen">' + ic('calendar') + esc(qi.label) + (qi.words?.length ? ' · ' + esc(qi.words.join(' ')) : '') + '</div>' : '') + (qi.part && list.length ? '<div class="count">Nothing has every word of ' + said + '. These have the most of them.</div>' : '');
  if (!S.events.length) h = S.loading ? '<div style="height:12px"></div>' + skeleton(4) : empty('calendar', 'No events yet', 'Pull the newest events from Today.');
  else if (!list.length) h += empty('search', 'Nothing matches' + (S.q.trim() ? ' ' + said : ''), qi.more > 0 ? qi.more + ' event' + (qi.more === 1 ? '' : 's') + ' with those words ' + (qi.more === 1 ? 'is' : 'are') + ' on other days or hidden by a filter.' : 'Try other words, a wider date range or fewer filters.', qi.more > 0 ? '<button class="btn glass" data-act="qwide">Show ' + (qi.more === 1 ? 'it' : 'them') + '</button>' : '<button class="btn glass" data-act="reset">Clear filters</button>');
  else { const free = list.filter(r => r.free).length; h += (qi.more > 0 ? '<button class="linkbtn qmore" data-act="qwide">' + ic('search') + qi.more + ' more on other days or hidden by a filter</button>' : '') + '<div class="count">' + list.length + ' event' + (list.length === 1 ? '' : 's') + ' · ' + free + ' free' + (S.cal ? ' · ' + list.filter(fits).length + ' fit your calendar' : '') + '</div>';
    for (const [d, rows] of byDay) { const x = D.wxDay(S.wx, d); h += '<div class="dayhead' + (isWork(d) ? ' work' : '') + '"><b>' + esc(dayWord(d) === D.sayDay(d, { weekday: 'long' }) ? shortDay(d) : dayWord(d) + ', ' + D.sayDay(d, { month: 'short', day: 'numeric' })) + '</b>' + (isWork(d) ? '<span class="wk">' + ic('alert') + 'Work day</span>' : '') + (x ? '<span class="w">' + I.sky(D.dayStory(S.wx, d, today(), clock())?.glyph ?? D.skyOf(x.code)) + deg(x.hi) + '</span>' : '') + '<span class="n">' + rows.length + '</span></div>' + rows.map(r => card(r, { risk: D.riskOf(r, S.wx, aboutOf(r)), fit: D.fitOf(r, S.cal) })).join(''); }
    if (list.length > shown.length) h += '<div class="count" style="text-align:center">Showing the first ' + shown.length + '. Narrow the dates to see the rest.</div>'; }
  $('#results').innerHTML = h;
  $('#cnt').textContent = '';
};
const exploreView = () => { if (!$('#q')) VIEW.innerHTML = exploreTop(); exploreParts(); };

// SAVED
const savedView = () => {
  const t = today(), all = Object.values(S.saved).sort(byTime), next = all.filter(r => r.day >= t), past = all.filter(r => r.day < t), spots = IDS.LIST.filter(p => S.ideas[p.id]);
  let h = '<div class="page-top"><h1>Saved</h1><p>' + (next.length ? next.length + ' coming up' : 'Events and places you star show up here') + '</p></div>';
  const AL = asksAll(); if (AL.length) h += sec('Asks', AL.length, 'chat') + '<div class="asks flat">' + AL.map(askRow).join('') + '</div>';
  if (!all.length && !spots.length) return h + (AL.length ? '' : empty('star', 'Nothing saved yet', 'Tap the star on any event or place to keep it here, with its weather and your calendar.'));
  if (next.length) h += next.map(r => card(r, { leaf: true, risk: D.riskOf(r, S.wx, aboutOf(r)), fit: D.fitOf(r, S.cal) })).join('');
  if (spots.length) h += sec('Places', spots.length, 'pin') + spots.map(p => ideaCard(p, t)).join('');
  if (past.length) h += sec('Already happened', past.length, 'clock') + past.map(r => card(r, { leaf: true })).join('');
  return h;
};

// PLAN: her work days, each with its family window, which he moves with two handles; the day's events sit on the track and
// turn yellow (inside, iffy) or red (outside) as he drags. Stored on the phone by day
const LO = 600, HI = 1200;   // the track: 10 AM to 8 PM
const at01 = m => (Math.min(HI, Math.max(LO, m)) - LO) / (HI - LO);
const dayEvents = d => S.events.filter(r => r.day === d && !r.deal).sort(byTime);
const marks = d => dayEvents(d).map(r => { const a = r.start < 0 ? 540 : r.start, e = r.start < 0 ? 1200 : r.end > r.start ? r.end : r.start + 60; if (e <= LO || a >= HI) return ''; const f = D.fitOf(r, S.cal); return '<i class="mk ' + f.s + '" style="left:' + (at01(a) * 100).toFixed(2) + '%;width:' + Math.max(1.6, (at01(e) - at01(a)) * 100).toFixed(2) + '%"></i>'; }).join('');
const winSum = d => { const ev = dayEvents(d).map(r => ({ r, f: D.fitOf(r, S.cal) })), iffy = ev.filter(x => x.f.s === 'iffy'), out = ev.filter(x => x.f.s === 'out').length;
  return (iffy.length ? '<b class="y">' + iffy.length + ' iffy</b> ' + esc(iffy.slice(0, 3).map(x => x.r.title + (x.r.start >= 0 ? ' ' + D.hm(x.r.start) : '')).join(', ')) + (iffy.length > 3 ? '…' : '') : '<b class="y">Nothing iffy</b>') + (out ? ' · <b class="r">' + out + ' out</b>' : ''); };
const winTop = d => { const w = winOf(d), kind = String(S.cal?.work?.[d]?.t ?? '').split(/\s+[–—-]\s+/)[1] ?? '';
  return '<b>' + esc(dayWord(d) === D.sayDay(d, { weekday: 'long' }) ? shortDay(d) : dayWord(d) + ', ' + D.sayDay(d, { month: 'short', day: 'numeric' })) + '</b>' + (kind ? '<span class="kind">' + esc(kind) + '</span>' : '') + '<span class="wv">' + esc(D.span(w[0], w[1])) + '</span>' + (S.wins[d] ? '<button class="linkbtn" data-act="wreset" data-d="' + d + '" aria-label="Back to ' + esc(D.span(D.WIN[0], D.WIN[1])) + '">' + ic('refresh') + 'Reset</button>' : ''); };
const winRow = (d, inline) => { const w = winOf(d);
  return '<section class="wrow' + (inline ? ' inline' : '') + '" data-d="' + d + '"><div class="wtop">' + winTop(d) + '</div>' +
    '<div class="range" style="--a:' + at01(w[0]) + ';--b:' + at01(w[1]) + '"><div class="track"><div class="fill"></div>' + marks(d) + '</div><span class="tip a" aria-hidden="true">' + D.hm(w[0]) + '</span><span class="tip b" aria-hidden="true">' + D.hm(w[1]) + '</span>' +
    '<input type="range" class="ra" min="' + LO + '" max="' + HI + '" step="15" value="' + w[0] + '" data-d="' + d + '" aria-label="Family time starts, ' + esc(shortDay(d)) + '" aria-valuetext="' + D.hm(w[0]) + '">' +
    '<input type="range" class="rb" min="' + LO + '" max="' + HI + '" step="15" value="' + w[1] + '" data-d="' + d + '" aria-label="Family time ends, ' + esc(shortDay(d)) + '" aria-valuetext="' + D.hm(w[1]) + '"></div>' +
    '<div class="ticks" aria-hidden="true"><span>10 AM</span><span>12</span><span>2 PM</span><span>4 PM</span><span>6 PM</span><span>8 PM</span></div><p class="wsum">' + winSum(d) + '</p></section>'; };
const setWin = (d, a, b) => { if (a === D.WIN[0] && b === D.WIN[1]) delete S.wins[d]; else S.wins[d] = [a, b]; for (const k in S.wins) if (+k < today()) delete S.wins[k]; store.set('wins', S.wins); if (S.cal) S.cal.win = S.wins; fresh(); };
const winLive = row => { const d = +row.dataset.d, w = winOf(d), r = row.querySelector('.range'); r.style.setProperty('--a', at01(w[0])); r.style.setProperty('--b', at01(w[1]));
  r.querySelector('.tip.a').textContent = D.hm(w[0]); r.querySelector('.tip.b').textContent = D.hm(w[1]); r.querySelector('.ra').setAttribute('aria-valuetext', D.hm(w[0])); r.querySelector('.rb').setAttribute('aria-valuetext', D.hm(w[1]));
  r.querySelector('.ra').style.zIndex = w[0] > (LO + HI) / 2 ? 3 : 2;   // a handle pushed far right stays on top, so it can come back
  r.querySelector('.track').innerHTML = '<div class="fill"></div>' + marks(d); row.querySelector('.wtop').innerHTML = winTop(d); row.querySelector('.wsum').innerHTML = winSum(d); };
// BOOK AHEAD: each event series that needs a sign-up or tickets, at its first date the family can go, soonest deadline first
const dayShort = d => { const t = today(); return d <= t ? 'today' : d === t + 1 ? 'tomorrow' : d < t + 7 ? D.sayDay(d, { weekday: 'short' }) : D.sayDay(d, { month: 'short', day: 'numeric' }); };
// BOOK AHEAD BY URGENCY (checkpoint 10): red, yellow, green, blue by when spots run out (D.urgencyOf); deeper is more urgent in a band
const UBAND = {
  red: { name: 'Book now', say: 'Or you may miss it: spots run out within 2 days', deep: '#FF5A5F', light: '#FFB8B8', icon: 'alert' },
  yellow: { name: 'Book this week', say: 'In the next 3 to 6 days', deep: '#FFD23F', light: '#FFEDB3', icon: 'clock' },
  green: { name: 'Book in 1–2 weeks', say: '7 to 20 days to go', deep: '#3EDC7E', light: '#B0F2CA', icon: 'calendar' },
  blue: { name: 'No rush', say: '3 weeks or more, or it rarely sells out', deep: '#4DAEFF', light: '#B5DCFF', icon: 'smile' },
  shut: { name: 'Full or closed', say: 'Check for a waitlist or another date', deep: '#A9B4CC', light: '#A9B4CC', icon: 'alert' },
};
const UORDER = ['red', 'yellow', 'green', 'blue'];
const mixHex = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * t + parseInt(b.slice(i, i + 2), 16) * (1 - t)).toString(16).padStart(2, '0')).join('');
const uColor = u => { const B = UBAND[u?.band] ?? UBAND.blue; return mixHex(B.deep, B.light, u?.band === 'shut' ? 1 : .2 + .8 * (u?.score ?? .5)); };
const urgWords = (o, short = false) => {
  const { b, u } = o, say = short ? x => cap(x) : x => b.how + ': ' + x;
  if (!u || u.band === 'shut' || b.state === 'soon') return short ? bookWords(b) : b.how + ': ' + bookWords(b);
  if (u.left === Infinity) return say('no rush, it rarely sells out');
  return say(u.left <= 0 ? 'book today' : u.left === 1 ? 'book by tomorrow' : 'book by ' + dayShort(u.by)) + (u.left >= 3 && !short ? ' · ' + u.left + ' days' : '');
};
const BSORTS = [['urgent', 'Most urgent'], ['date', 'By date'], ['calm', 'Least urgent']];
const bookSort = () => { const m = S.prefs.bsort ?? 'urgent'; return '<div class="seg bsort" role="group" aria-label="Sort Book ahead">' + BSORTS.map(([v, w]) => '<button data-act="bsort" data-v="' + v + '" aria-pressed="' + (m === v) + '"' + (m === v ? ' class="on"' : '') + '>' + esc(w) + '</button>').join('') + '</div>'; };
const bookGroups = list => {
  const m = S.prefs.bsort ?? 'urgent';
  if (m === 'date') return list.slice().sort((x, y) => x.r.day - y.r.day || x.r.start - y.r.start).map(bookCard).join('');   // each card keeps its color
  let h = '';
  for (const band of [...(m === 'calm' ? [...UORDER].reverse() : UORDER), 'shut']) {
    const L = list.filter(o => (o.u?.band ?? 'shut') === band).sort((x, y) => (m === 'calm' ? x.u.score - y.u.score : y.u.score - x.u.score) || x.r.day - y.r.day);
    if (!L.length) continue;
    const B = UBAND[band];
    h += '<div class="uhead" style="--u:' + B.deep + '">' + ic(B.icon) + '<h3>' + esc(B.name) + '</h3><span class="n">' + L.length + '</span><span class="say">' + esc(B.say) + '</span></div>' + L.map(bookCard).join('');
  }
  return h;
};
// what the app learns at each refresh (his phone): when series sold out, how far ahead. Her app gets it in the feed
const learnBook = () => { if (WEB) return; const h = D.learnBook(S.hist, S.events, aboutOf, r => (r.src === 'L' ? S.reg[r.lid] ?? null : null), today(), now()); if (h !== S.hist) { S.hist = h; store.set('hist', h); } };
const bookWords = b => (b.state === 'full' ? 'Full' : b.state === 'closed' ? 'Sign-up closed' : b.state === 'soon' ? 'Opens ' + dayShort(D.dayOf(b.opens)) + ' ' + D.hm(D.clockOf(b.opens)) : b.by <= today() ? (b.how === 'Tickets' ? 'Book now' : 'Sign up now') : 'Book by ' + dayShort(b.by));
const bookList = () => {
  const t = today(), n = now(), wk = Object.keys(S.cal?.work ?? {}).map(Number), last = S.prefs.shift && wk.length ? Math.max(...wk) : null, seen = new Set(), shut = new Map(), out = [];
  for (const r of live().filter(r => !r.deal).sort(byTime)) {
    const k = D.seriesOf(r); if (seen.has(k) || S.book[k]) continue;   // booked and skipped ones are kept apart
    if (hardFor(r)) continue;   // a hike or an older kids' program isn't one to book for the family
    const b = D.bookOf(r, aboutOf(r), r.src === 'L' ? S.reg[r.lid] : null, t, n); if (!b) continue;
    const f = D.fitOf(r, S.cal); if (f.s === 'out' || f.s === 'clash') continue;   // not for the family that day: its next date may be
    const o = { r, k, b, f, later: last != null && r.day > last, u: D.urgencyOf(r, aboutOf(r), r.src === 'L' ? S.reg[r.lid] : null, t, n, S.hist, crowd(r).level) };
    if (b.state === 'full' || b.state === 'closed') { if (!shut.has(k)) shut.set(k, o); continue; }   // full: its next date may not be
    seen.add(k); out.push(o);
  }
  for (const [k, o] of shut) if (!seen.has(k)) out.push(o);
  return out.sort((x, y) => (x.b.state === 'full' || x.b.state === 'closed') - (y.b.state === 'full' || y.b.state === 'closed') || x.b.by - y.b.by || y.b.risk - x.b.risk || x.r.day - y.r.day);
};
const bookedList = () => Object.entries(S.book).filter(([, m]) => m.s === 'booked').map(([k, m]) => { const r = find(m.id) ?? m.r; return r && r.day >= today() ? { r, k, f: D.fitOf(r, S.cal) } : null; }).filter(Boolean).sort((a, b) => a.r.day - b.r.day);
const askOff = () => bookList().filter(o => o.later && o.b.risk >= 2 && o.b.state !== 'full' && o.b.state !== 'closed');
const leafOf = r => '<div class="leaf"><span>' + esc(D.sayDay(r.day, { month: 'short' })) + '</span><b>' + D.partsOf(r.day).n + '</b></div>';
const bookCard = o => {
  const { r, b, f } = o, k = D.KINDS[r.kind], st = b.state, shut = st === 'full' || st === 'closed', meta = D.sayDay(r.day, { weekday: 'short' }) + ' · ' + when(r) + (placeLine(r) ? ' · ' + placeLine(r) : '');
  return '<article class="ev bk u-' + (o.u?.band ?? 'blue') + '" style="--kd:' + k.deep + ';--ke:' + k.end + ';--kl:' + k.light + ';--u:' + uColor(o.u) + '"><button class="ev-hit" data-act="open" data-id="' + esc(r.id) + '" aria-label="' + esc(r.title + ', ' + shortDay(r.day) + ', ' + (UBAND[o.u?.band]?.name ?? '') + ', ' + urgWords(o)) + '"></button>' + leafOf(r) +
    '<div class="body"><div class="t">' + esc(r.title) + '</div><div class="m">' + esc(meta) + '</div><div class="bst">' + ic(st === 'soon' ? 'clock' : shut ? 'alert' : 'signup') + esc(urgWords(o)) + '</div><div class="why">' + esc((o.u?.why ?? [b.why]).slice(0, 2).join('. ')) + '</div>' +
    (o.later ? '<div class="st">' + ic('calendar') + 'Her schedule isn’t out yet for that day</div>' : fitLine(f)) +
    '<div class="bk-acts">' + (shut ? '<button class="btn glass sm" data-act="url" data-url="' + esc(r.url) + '">' + ic('web') + 'See page</button>' : '<button class="btn gold sm" data-act="url" data-url="' + esc(r.url) + '">' + ic('web') + (b.how === 'Tickets' ? 'Tickets' : 'Sign up') + '</button>') +
    (st === 'soon' ? '<button class="btn glass sm" data-act="remind" data-id="' + esc(r.id) + '">' + ic('calplus') + 'Remind me</button>' : shut ? '' : '<button class="btn glass sm" data-act="booked" data-id="' + esc(r.id) + '">' + ic('check') + 'Booked</button>') +
    '<button class="linkbtn" data-act="bskip" data-k="' + esc(o.k) + '">Skip</button></div></div></article>';
};
const bookedCard = o => { const { r, f } = o, k = D.KINDS[r.kind];
  return '<article class="ev bk done" style="--kd:' + k.deep + ';--ke:' + k.end + ';--kl:' + k.light + '"><button class="ev-hit" data-act="open" data-id="' + esc(r.id) + '" aria-label="' + esc(r.title + ', ' + shortDay(r.day) + ', booked') + '"></button>' + leafOf(r) + '<div class="body"><div class="t">' + esc(r.title) + '</div><div class="m">' + esc(D.sayDay(r.day, { weekday: 'short' }) + ' · ' + when(r)) + '</div><div class="bst ok">' + ic('check') + 'Booked</div>' + (f.s === 'out' || f.s === 'clash' ? fitLine(f) : '') + '<div class="bk-acts"><button class="linkbtn" data-act="bunmark" data-k="' + esc(o.k) + '">Not booked after all</button></div></div></article>'; };
const schedCard = () => { const n = S.prefs.newSched; if (!n) return ''; const L = bookList().filter(o => !o.later && o.f.s === 'open' && o.r.day >= n.from && o.r.day <= n.to).length, bad = bookedList().filter(o => o.f.s === 'out' || o.f.s === 'clash').length;
  return '<div class="callout work">' + ic('calendar') + '<div><b>' + esc(cap(hers()) + ' new schedule is in, through ' + shortDay(n.to)) + '</b><span>' + esc((L ? L + ' to book on her days off' : 'Nothing new to book on her days off') + (bad ? ' · ' + bad + ' booked event' + (bad === 1 ? '' : 's') + ' now on a work day' : '')) + '</span><div class="row">' + (S.tab === 'plan' ? '' : '<button class="btn gold" data-act="tab" data-tab="plan">See Plan</button>') + '<button class="btn glass" data-act="schedok">OK</button></div></div></div>'; };
const planView = () => {
  const t = today(), list = bookList(), booked = bookedList(), off = askOff(), skipped = Object.values(S.book).filter(m => m.s === 'skip').length;
  let h = '<div class="page-top"><h1>Plan</h1><p>What to book ahead, and ' + esc(hers()) + ' work days</p></div>' + (WEB ? '' : ciLink()) + schedCard();
  h += sec('Book ahead', list.length, 'signup', 'book');
  h += list.length ? bookSort() + bookGroups(list) : '<p class="quietline">' + (S.events.length ? 'Nothing needs a sign-up or tickets right now. They show up here as the app finds them.' : 'Events come first, then what needs booking.') + '</p>';
  if (off.length) h += '<div class="box askoff"><h3>Days to ask off</h3><p>These need booking soon, but her schedule for them isn’t out yet.</p><ul>' + off.map(o => '<li><b>' + esc(shortDay(o.r.day)) + '</b> ' + esc(o.r.title) + '</li>').join('') + '</ul><button class="btn glass sm" data-act="askoff">' + ic('share') + 'Send the list</button></div>';
  if (booked.length) h += sec('Booked', booked.length, 'check') + booked.map(bookedCard).join('');
  if (skipped) h += '<button class="more" data-act="bunskip">Bring back ' + skipped + ' skipped</button>';
  if (WEB) { const wd = Object.keys(S.cal?.work ?? {}).map(Number).filter(d => d >= t).sort((a, b) => a - b); return h + sec('Your work days', wd.length, 'alert', 'iffy') + (wd.length ? '<p class="quietline">From ' + esc(theirs()) + ' phone, where the family time is set.</p>' + wd.map(d => '<div class="callout work">' + ic('calendar') + '<div><b>' + esc(shortDay(d)) + '</b><span>Family time ' + esc(D.span(winOf(d)[0], winOf(d)[1])) + ' is iffy</span></div></div>').join('') : '<p class="quietline">None shared yet.</p>'); }
  if (S.calState !== 'granted') return h + sec('Her work days', 0, 'alert', 'iffy') + empty('calendar', 'Connect your calendar', 'Her work days come from her shifts in your calendar.', '<button class="btn gold" data-act="' + (S.calState === 'blocked' ? 'settings' : 'askcal') + '">Allow calendar</button>');
  if (!S.prefs.shift) return h + sec('Her work days', 0, 'alert', 'iffy') + empty('calendar', 'No work days marked', 'The app can mark her work days from her shift entries in your calendar.', '<button class="btn gold" data-act="shiftfind">Look for her shifts</button>');
  const days = Object.keys(S.cal?.work ?? {}).map(Number).filter(d => d >= t).sort((a, b) => a - b);
  h += sec(cap(hers()) + ' work days', days.length, 'alert', 'iffy');
  if (!days.length) return h + '<p class="quietline">None in the next six weeks of your calendar.</p>';
  return h + '<p class="quietline">Drag the two handles to when the family could go out that day. Events inside the yellow stretch are iffy; the rest turn red.</p>' + days.map(d => winRow(d)).join('');
};

// IDEAS: places to go any day. Their hours, the weather, a crowd estimate, and today's best three
const ideaById = id => IDS.LIST.find(p => p.id === id) ?? null;
const ideaDays = () => { const t = today(), out = [t, t + 1]; for (let d = t + 2; d <= t + 7 && out.length < 4; d++) { const wd = D.partsOf(d).weekday; if (wd === 0 || wd === 6) out.push(d); } return out; };
// from 5:30 PM most places have closed, so the tab starts on tomorrow (Today is still a tap away)
const ideaDay = () => { const t = today(); return S.iday != null && S.iday >= t && S.iday <= t + 7 ? S.iday : clock() >= 1050 ? t + 1 : t; };
const kStyle = k => '--kd:' + k.deep + ';--ke:' + k.end + ';--kl:' + k.light;
const statusWords = (p, day) => {
  const t = today(), st = IDS.statusOf(p, day, day === t ? clock() : null, S.wx);
  const nx = () => { const n = IDS.nextOpen(p, day, S.wx); return n ? ' · opens ' + (n.d === t + 1 ? 'tomorrow' : D.sayDay(n.d, { weekday: 'short' })) + (n.a != null ? ' ' + D.hm(n.a) : '') : ''; };
  if (st.k === 'open') return { k: 'open', t: day === t ? (st.dusk ? 'Open till dusk, ' + D.hm(st.b) : 'Open now · till ' + D.hm(st.b)) : st.dusk ? 'Open dawn to dusk' : 'Open ' + D.span(st.a, st.b) };
  if (st.k === 'later') return { k: 'later', t: 'Opens at ' + D.hm(st.a) + ' · till ' + D.hm(st.b) };
  if (st.k === 'done') return { k: 'shut', t: 'Closed for today' + nx() };
  if (st.k === 'shut') return { k: 'shut', t: (st.holiday ? 'Closed for the holiday' : day === t ? 'Closed today' : 'Closed ' + D.sayDay(day, { weekday: 'long' })) + nx() };
  if (st.k === 'season') return { k: 'shut', t: st.note || 'Closed for the season' };
  if (st.k === 'daily') return { k: 'open', t: 'Open every day · hours vary' };
  return { k: 'unk', t: st.note || 'Check hours before you go' };
};
const icrowds = new Map();
const ideaCrowd = (p, day) => {
  const key = p.id + '|' + day + '|' + (day === today() ? Math.floor(clock() / 30) : 0); if (icrowds.has(key)) return icrowds.get(key);
  const min = day === today() ? clock() : 660, st = IDS.statusOf(p, day, min, S.wx), c = ['shut', 'season', 'done'].includes(st.k) ? null : IDS.crowdOf(p, day, st.k === 'later' ? st.a + 30 : min, S.wx);
  icrowds.set(key, c); return c;
};
const ioWord = p => (p.io === 'in' ? 'Indoors' : p.io === 'out' ? 'Outdoors' : 'In and out');
const ideaCard = (p, day) => {
  const sw = statusWords(p, day), c = ideaCrowd(p, day), on = !!S.ideas[p.id], tags = [];
  tags.push(p.cost === 0 ? '<span class="tag free">Free</span>' : '<span class="tag">' + (p.cost === 1 ? '$' : '$$') + '</span>');
  tags.push(p.drive ? '<span class="tag">' + ic('car') + esc(p.drive.replace(/^About /, '')) + '</span>' : '<span class="tag">' + ic(p.io === 'in' ? 'house' : 'tree') + ioWord(p) + '</span>');
  tags.push(actTag(...(p.act ?? [2, 'On your feet'])));
  if (c) tags.push('<span class="tag c' + c.level + '">' + meter() + esc(c.word) + (day === today() && sw.k === 'open' ? ' now' : '') + '</span>');
  return '<article class="ev idea' + (sw.k === 'shut' ? ' dim' : '') + '" style="' + kStyle(p.cat) + '"><button class="ev-hit" data-act="idea" data-id="' + p.id + '" aria-label="' + esc(p.n + ', ' + p.area + ', ' + sw.t + (c ? ', ' + c.word.toLowerCase() + ' crowd likely' : '')) + '"></button>' +
    '<div class="badge">' + ic(p.cat.icon) + '</div><div class="body"><div class="t">' + esc(p.n) + '</div><div class="m">' + esc(p.area) + '</div><div class="st ' + sw.k + '"><i class="dot"></i>' + esc(sw.t) + '</div>' + (little() && p.hard ? hardLine(p.hard) : '') + '<div class="tags">' + tags.join('') + '</div></div>' +
    '<button class="star' + (on ? ' on' : '') + '" data-act="isave" data-id="' + p.id + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Saved: ' : 'Save ') + esc(p.n) + '">' + ic('star') + '</button></article>';
};
const whyOf = (o, w, day) => {
  const t = today(), k = o.why[0], wet = w?.story?.wet ? D.WET[D.wetOf(D.wxDay(S.wx, day)?.hours?.[Math.max(0, w.story.from)]?.code ?? 61) ?? 'r'] ?? 'Rain' : 'Rain';
  const when2 = day === t ? (w?.story?.from > Math.floor(clock() / 60) ? ' later' : ' today') : day === t + 1 ? ' tomorrow' : ' that day';
  const main = k === 'wet' ? ['umbrella', wet + when2 + ': stays dry inside'] : k === 'cold' ? ['snow', 'High of ' + deg(w.x.hi) + ': warm and indoors'] : k === 'hot' ? ['house', 'High of ' + deg(w.x.hi) + ': cool indoors'] : k === 'nice' ? ['sun', deg(w.x.hi) + ' and ' + (w.story?.short ?? 'dry').toLowerCase() + ': a good day out'] : k === 'quiet' ? ['people', 'Likely quiet ' + (day === t ? 'now' : 'then')] : k === 'free' ? ['tag', 'Free to visit'] : ['sparkle', o.p.time + ' of fun'];
  const extra = o.why.includes('free') && k !== 'free' ? 'Free' : o.why.includes('quiet') && k !== 'quiet' ? 'Likely quiet' : '';
  return { main, extra };
};
const pickCard = (o, day, w) => {
  const p = o.p, sw = statusWords(p, day), y = whyOf(o, w, day);
  return '<button class="pick" data-act="idea" data-id="' + p.id + '" style="' + kStyle(p.cat) + '" aria-label="' + esc(p.n + '. ' + y.main[1] + '. ' + sw.t) + '"><span class="orb"></span><span class="art">' + ic(p.cat.icon) + '</span>' +
    '<span class="k">' + ic(p.cat.icon) + esc(p.cat.name) + '</span><b>' + esc(p.n) + '</b><span class="why">' + ic(y.main[0]) + esc(y.main[1]) + '</span>' + (y.extra ? '<span class="extra">' + esc(y.extra) + '</span>' : '') + '<span class="st2"><i class="dot ' + sw.k + '"></i>' + esc(sw.t) + '</span></button>';
};
const IFLAGS = [['free', 'Free', 'tag'], ['inside', 'Indoors', 'house'], ['outside', 'Outdoors', 'tree'], ['open', 'Open', 'clock'], ['tots', 'Little ones', 'smile']];
const ideaList = day => {
  const F = S.iflags, min = day === today() ? clock() : 660, w = IDS.dayWeather(S.wx, day, today(), clock());
  return IDS.LIST.filter(p => {
    if (S.icat !== 'all' && p.c !== S.icat) return false;
    if (F.has('free') && p.cost !== 0) return false;
    if (F.has('inside') && p.io === 'out') return false;
    if (F.has('outside') && p.io === 'in') return false;
    if (F.has('tots') && !p.tots) return false;
    if (F.has('open') && statusWords(p, day).k === 'shut') return false;
    return true;
  }).map(p => ({ p, sc: IDS.scoreOf(p, day, min, S.wx, w, null, false, little()) })).sort((a, b) => (b.sc?.s ?? -999) - (a.sc?.s ?? -999) || a.p.n.localeCompare(b.p.n));
};
const ideasView = () => {
  const t = today(), day = ideaDay(), c = clock();
  let h = '<div class="page-top"><h1>Ideas</h1><p>Places to go any day, not just on an event’s date</p></div>';
  h += '<div class="iseg"><div class="seg" role="tablist" aria-label="Day">' + ideaDays().map(d => '<button data-act="iday" data-d="' + d + '" role="tab" aria-selected="' + (d === day) + '"' + (d === day ? ' class="on"' : '') + '>' + (d === t ? 'Today' : d === t + 1 ? 'Tomorrow' : esc(D.sayDay(d, { weekday: 'short' }) + ' ' + D.partsOf(d).n)) + '</button>').join('') + '</div></div>';
  // on her work day the picks are places for the family window, near home (no day trips)
  const pd = day === t && c >= 1050 ? t + 1 : day, win = isWork(pd) ? winOf(pd) : null, pk = IDS.picks(pd, win ? Math.max(win[0], pd === t ? c : 0) : pd === t ? c : 600, S.wx, t, c, 3, win, little()), w = pk.w;
  if (pk.list.length) {
    h += sec(pd === t ? 'Good for today' : pd === t + 1 ? 'Good for tomorrow' : 'Good for ' + D.sayDay(pd, { weekday: 'long' }), 0, 'sparkle');
    if (win) h += '<p class="wxline iffy">' + ic('alert') + '<span>' + esc(cap(hers()) + ' work day: picks for ' + D.span(win[0], win[1]) + ', if ' + (herName() || 'she') + '’s home in time') + '</span></p>';
    if (w) h += '<p class="wxline">' + I.sky(w.story?.glyph ?? D.skyOf(w.x.code)) + '<span>' + esc((w.story?.long ?? D.SKYWORD[D.skyOf(w.x.code)]) + ' · high ' + deg(w.x.hi) + ', low ' + deg(w.x.lo)) + '</span></p>';
    h += '<div class="picks">' + pk.list.map(o => pickCard(o, pd, w)).join('') + '</div>';
  }
  h += '<div class="ichips"><div class="chips" role="group" aria-label="Kind of place">' + [['all', 'All', 'ideas'], ...IDS.CATS.map(k => [k.k, k.name, k.icon])].map(([k, l, i]) => '<button class="chip' + (S.icat === k ? ' on' : '') + '" data-act="icat" data-k="' + k + '" aria-pressed="' + (S.icat === k) + '">' + ic(i) + l + '</button>').join('') + '</div>' +
    '<div class="chips" role="group" aria-label="Filters">' + IFLAGS.map(([k, l, i]) => '<button class="chip' + (S.iflags.has(k) ? ' on' : '') + '" data-act="iflag" data-k="' + k + '" aria-pressed="' + S.iflags.has(k) + '">' + ic(i) + (k === 'open' ? 'Open ' + (day === t ? 'today' : 'that day') : l) + '</button>').join('') + '</div></div>';
  const list = ideaList(day);
  if (!list.length) return h + empty('search', 'Nothing matches', 'Try fewer filters.', '<button class="btn glass" data-act="ireset">Clear filters</button>');
  // the kinds of place in order of their best idea for the day (on a rainy day the indoor ones come first)
  const best = k => Math.max(...list.filter(o => o.p.c === k.k).map(o => o.sc?.s ?? -999)), cats = [...IDS.CATS].sort((a, b) => best(b) - best(a));
  for (const k of cats) { const rows = list.filter(o => o.p.c === k.k); if (!rows.length) continue; h += '<div class="dayhead"><b>' + esc(k.name) + '</b><span class="n">' + rows.length + '</span></div>' + rows.map(o => ideaCard(o.p, day)).join(''); }
  return h + '<div class="count fineprint">Hours and prices change: check a place’s own page before you go.</div>';
};
const busyBars = (p, day) => {
  const t = today(), sl = IDS.slotsOf(p, day, S.wx), nowAt = day === t ? clock() : -1;
  if (!sl.some(x => x.open)) return '';
  return '<div class="bars" role="img" aria-label="' + esc('Estimated crowd by hour: ' + sl.filter(x => x.open).map(x => D.hm(x.m) + ' ' + x.c.word.toLowerCase()).join(', ')) + '">' + sl.map(x => '<div class="' + (x.open ? 'c' + x.c.level : 'off') + (nowAt >= x.m && nowAt < x.m + 120 ? ' now' : '') + '"><em><i' + (x.open ? ' style="height:' + Math.max(8, x.c.s) + '%"' : '') + '></i></em><span>' + (x.m < 720 ? x.m / 60 + 'a' : x.m === 720 ? '12p' : (x.m - 720) / 60 + 'p') + '</span></div>').join('') + '</div>';
};
const PART = { 540: 'morning', 660: 'late morning', 780: 'early afternoon', 900: 'mid-afternoon', 1020: 'late afternoon', 1140: 'evening' };
const ideaSheet = id => {
  const p = ideaById(id); if (!p) return '';
  const t = today(), day = ideaDay(), k = p.cat, on = !!S.ideas[p.id], sw = statusWords(p, day), where = IDS.whereOf(p, day), pl = p.wiki ? S.places.map?.[p.wiki] ?? null : null;
  const c = ideaCrowd(p, day) ?? IDS.crowdOf(p, day, 660, S.wx), wk = IDS.weekCrowd(p, t, S.wx), dayName = day === t ? 'today' : day === t + 1 ? 'tomorrow' : D.sayDay(day, { weekday: 'long' });
  let h = '<div class="banner" style="' + kStyle(k) + '"><div class="orb" style="width:240px;height:240px;left:-60px;top:-40px"></div><div class="orb" style="width:140px;height:140px;left:44%;top:30%"></div><div class="art">' + ic(k.icon) + '</div>' + (pl?.img ? '<img src="' + esc(pl.img) + '" alt="" referrerpolicy="no-referrer">' : '') +
    '<div class="bar2"><button class="round" data-act="close" aria-label="Back">' + ic('left') + '</button><button class="round' + (on ? ' on' : '') + '" data-act="isave" data-id="' + p.id + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Saved' : 'Save') + '">' + ic('star') + '</button></div></div>';
  h += '<div class="sheet-body" style="' + kStyle(k) + '"><span class="kindpill">' + ic(k.icon) + esc(k.name) + '</span><h1>' + esc(p.n) + '</h1><p class="lead">' + esc(p.what) + '</p>';
  if (!WEB) h += placePlanBox(p, day);
  h += '<div class="facts"><div class="fact">' + ic('clock') + '<div><b class="st ' + sw.k + '">' + esc(day === t ? sw.t : dayName.replace(/^./, m => m.toUpperCase()) + ': ' + sw.t.replace(/^Open /, 'open ').replace(/^Closed /, 'closed ')) + '</b>' + (IDS.weekText(p, day) === sw.t ? '' : '<span class="hours">' + esc(IDS.weekText(p, day)) + '</span>') + '</div></div>' +
    '<div class="fact">' + ic('pin') + '<div><b>' + esc(where.where || p.area) + '</b><span>' + esc(where.a.replace(/, (Lexington, )?KY \d{5}$/, '') + (p.drive ? ' · ' + p.drive.toLowerCase() + ' from Lexington' : '')) + '</span></div><button class="btn glass" data-act="idir" data-id="' + p.id + '">' + ic('go') + 'Directions</button></div>' +
    '<div class="fact">' + ic('tag') + '<div><b>' + (p.cost === 0 ? 'Free' : p.cost === 1 ? 'Low cost' : 'Paid entry') + '</b>' + (p.costNote ? '<span>' + esc(p.costNote) + '</span>' : '') + '</div></div></div>';
  h += '<div class="chiprow"><span class="tag">' + ic('smile') + esc(p.ages) + '</span><span class="tag">' + ic(p.io === 'in' ? 'house' : 'tree') + ioWord(p) + '</span><span class="tag">' + ic('clock') + esc(p.time) + '</span>' + (p.tots ? '<span class="tag">' + ic('sparkle') + 'Good for little ones</span>' : '') + '</div>';
  const x = D.wxDay(S.wx, day), shut = sw.k === 'shut';
  if (x && p.io !== 'in' && !shut) {
    const st = D.dayStory(S.wx, day, t, clock()), bad = st?.wet || x.hi <= 0, good = !bad && x.hi >= 13 && x.p < 40;
    h += '<div class="box"><h3>Weather ' + esc(dayName) + '</h3><div class="big-line">' + I.sky(st?.glyph ?? D.skyOf(x.code)) + '<b>' + deg(x.hi) + '</b><span class="lo">' + deg(x.lo) + '</span></div><p>' + esc(st?.long ?? D.SKYWORD[D.skyOf(x.code)]) + (x.set > 0 ? ' · sunset ' + D.hm(x.set) : '') + '<br><span class="' + (bad ? 'no' : good ? 'ok' : '') + '">' + (bad ? (st?.wet ? 'Wet out: pick an indoor idea, or another day.' : 'Freezing out: dress warm, or pick an indoor idea.') : good ? 'A good day to be outside.' : 'Dress for the cold.') + '</span></p></div>';
  }
  const wkLine = wk.lo && wk.hi && wk.lo.c.s < wk.hi.c.s ? '<p class="quiet">' + ic('down2') + '<span>Quietest this week: <b>' + esc(D.sayDay(wk.lo.d, { weekday: 'long' }) + ' ' + PART[wk.lo.m]) + '</b>. Busiest: ' + esc(D.sayDay(wk.hi.d, { weekday: 'long' }) + ' ' + PART[wk.hi.m]) + '.</span></p>' : '';
  if (!shut) h += '<div class="box"><h3>How busy</h3><div class="gauge">' + gauge(c) + '<div class="lv"><b class="c' + c.level + '">' + esc(c.word) + '</b><span>' + (day === t && sw.k === 'open' ? 'Now · estimate' : 'Estimate') + '</span></div></div>' + busyBars(p, day) + wkLine +
    '<ul class="reasons">' + c.reasons.map(r => '<li>' + (r.n > 0 ? ic('up2', 'u') : r.n < 0 ? ic('down2', 'd') : ic('dot', 'z')) + '<span>' + esc(r.why) + '</span></li>').join('') + '</ul><div class="fine">No place publishes its visitor counts, so this adds up what usually moves crowds: the day and hour, school breaks, holidays, the weather and the season.</div></div>';
  else if (wkLine) h += '<div class="box"><h3>When to go</h3>' + wkLine.replace('class="quiet"', 'class="quiet" style="margin:0"') + '</div>';
  h += actBox(...(p.act ?? [2, 'On your feet']), little() ? p.hard : '', 'From what the place is like: an estimate.');
  if (p.tips?.length) h += '<div class="box"><h3>Good to know</h3><ul class="tiplist">' + p.tips.map(s => '<li>' + ic('info') + '<span>' + esc(s) + '</span></li>').join('') + '</ul></div>';
  const re = new RegExp(p.match, 'i'), evs = live().filter(r => !r.deal && re.test((r.place || '') + ' ' + (r.town || ''))).sort(byTime);
  if (evs.length) h += '<div class="box"><h3>Events here soon · ' + evs.length + '</h3><div class="erows">' + evs.slice(0, 5).map(r => '<button class="erow" data-act="iev" data-id="' + esc(r.id) + '"><span class="leaf" style="' + kStyle(D.KINDS[r.kind]) + '"><span>' + esc(D.sayDay(r.day, { month: 'short' })) + '</span><b>' + D.partsOf(r.day).n + '</b></span><span class="et"><b>' + esc(r.title) + '</b><span>' + esc(D.sayDay(r.day, { weekday: 'short' }) + ' · ' + when(r)) + '</span></span>' + ic('right', 'sm') + '</button>').join('') + '</div>' + (evs.length > 5 ? '<p>And ' + (evs.length - 5) + ' more in Explore.</p>' : '') + '</div>';
  if (pl?.text) h += '<div class="box"><h3>About the place</h3><div class="place">' + (pl.img ? '<img src="' + esc(pl.img) + '" alt="" referrerpolicy="no-referrer">' : '') + '<p class="about" style="font-size:14px">' + esc(pl.text.length > 320 ? pl.text.slice(0, 320).replace(/\s+\S*$/, '') + '…' : pl.text) + '</p></div><button class="linkbtn" data-act="url" data-url="' + esc(pl.url) + '">' + ic('web') + 'Read on Wikipedia</button></div>';
  h += '<div class="src">Checked December 2026. Hours and prices can change.</div></div>';
  h += '<div class="actions"><button class="act' + (on ? ' on' : '') + '" data-act="isave" data-id="' + p.id + '" aria-pressed="' + on + '">' + ic('star') + (on ? 'Saved' : 'Save') + '</button><button class="act main" data-act="idir" data-id="' + p.id + '">' + ic('go') + 'Directions</button><button class="act" data-act="ishare" data-id="' + p.id + '">' + ic('share') + 'Share</button>' + (p.url ? '<button class="act" data-act="url" data-url="' + esc(p.url) + '">' + ic('web') + 'Website</button>' : '') + '</div>';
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
  const bk = D.bookOf(r, a, r.src === 'L' ? S.reg[r.lid] : null, today(), now());
  if (bk) t.push(['signup', bk.how + ': ' + bookWords(bk).toLowerCase() + '. ' + bk.why + '.']);
  if (risk) { const dry = others.find(o => !D.riskOf(o, S.wx, a) && D.wxDay(S.wx, o.day)); t.push(['alert', riskWords(risk) + (dry ? '. ' + shortDay(dry.day) + ' looks drier.' : '.')]); }
  else if (out && w && w.a <= 5) t.push(['shirt', 'Dress warm: it should feel like ' + deg(w.a) + '.']);
  else if (out && w && w.a >= 30) t.push(['drop', 'Bring water: it should feel like ' + deg(w.a) + '.']);
  if (out && x?.set > 0 && r.start >= 0 && (r.end > r.start ? r.end : r.start + 60) > x.set + 20 && !D.driveThru(r)) t.push(['sunset', 'It gets dark at ' + D.hm(x.set + 25) + ': a flashlight helps on the way out.']);
  if (/\blights?\b/i.test(r.title) && x?.set > 0) t.push(['sunset', 'Lights look best after ' + D.hm(x.set + 30) + '.']);
  if (r.tots || (String(a?.ages ?? '').split(/,\s*/).every(x => /bab|toddler|infant/i.test(x)) && /bab|toddler|infant/i.test(a?.ages ?? ''))) t.push(['smile', 'Made with babies and toddlers in mind.']);
  if (r.src === 'K') t.push(['info', 'Times can change: check the event’s page before you go.']);
  return t;
};
const sheetView = id => {
  const r = find(id); if (!r) return '';
  const t = today(), k = D.KINDS[r.kind], a = aboutOf(r), kn = D.knownOf(r), c = crowd(r), fit = D.fitOf(r, S.cal), w = D.weatherAt(r, S.wx), risk = D.riskOf(r, S.wx, a), out = D.isOutdoor(r, a), on = !!S.saved[r.id], pl = S.places.map?.[D.placeOf(r)] ?? null;
  const others = S.events.filter(x => D.seriesOf(x) === D.seriesOf(r) && x.id !== r.id && x.day >= t).sort(byTime), img = a?.img || pl?.img || '', dd = r.day - t;
  const rel = dd === 0 ? 'Today' : dd === 1 ? 'Tomorrow' : dd > 1 ? 'In ' + dd + ' days' : 'Already happened';
  let h = '<div class="banner" style="--kd:' + k.deep + ';--ke:' + k.end + ';--kl:' + k.light + '"><div class="orb" style="width:240px;height:240px;left:-60px;top:-40px"></div><div class="orb" style="width:140px;height:140px;left:44%;top:30%"></div><div class="art">' + ic(k.icon) + '</div>' + (img ? '<img src="' + esc(img) + '" alt="" referrerpolicy="no-referrer">' : '') +
    '<div class="bar2"><button class="round" data-act="close" aria-label="Back">' + ic('left') + '</button><button class="round' + (on ? ' on' : '') + '" data-act="save" data-id="' + esc(r.id) + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Saved' : 'Save') + '">' + ic('star') + '</button></div></div>';
  h += '<div class="sheet-body" style="--kd:' + k.deep + ';--ke:' + k.end + ';--kl:' + k.light + '"><span class="kindpill">' + ic(k.icon) + esc(k.name) + '</span>' + (isNew(r) ? ' <span class="tag new" style="height:30px;border-radius:15px">New this week</span>' : '') + '<h1>' + esc(r.title) + '</h1>';
  h += '<div class="facts"><div class="fact">' + ic('calendar') + '<div><b>' + esc(longDay(r.day)) + '</b><span>' + esc(when(r) + (r.end > r.start && r.start >= 0 ? ' · ' + length(r.end - r.start) : '') + ' · ' + rel) + '</span></div></div>' +
    '<div class="fact">' + ic('pin') + '<div>' + (kn ? '<b>' + esc(kn.where) + '</b><span>' + esc(kn.addr.replace(/, Lexington, KY \d{5}$/, '')) + '</span>' : '<b>' + esc(r.place || 'Lexington') + (r.town ? ', ' + esc(r.town) : '') + '</b><span>' + esc(r.src === 'L' ? [a?.room, 'Lexington Public Library'].filter(Boolean).join(' · ') : a?.addr && a.addr !== r.place ? a.addr.replace(r.place + ', ', '') : r.town ? 'Day trip from Lexington' : 'Lexington, KY') + '</span>') + '</div><button class="btn glass" data-act="dir" data-id="' + esc(r.id) + '">' + ic('go') + 'Directions</button></div></div>';
  h += askBox(r);
  if (!WEB) h += planBox(r);
  const chips = [];
  if (r.free) chips.push('<span class="tag free">' + ic('tag') + 'Free</span>'); else if (r.cost || a?.cost) chips.push('<span class="tag">' + ic('tag') + esc(r.cost || a.cost) + '</span>');
  if (a?.ages) chips.push('<span class="tag">' + ic('smile') + esc(a.ages) + '</span>'); else if (r.tots) chips.push('<span class="tag">' + ic('smile') + 'Little ones</span>');
  chips.push(D.driveThru(r) ? '<span class="tag">' + ic('car') + 'Drive-thru</span>' : out ? '<span class="tag">' + ic('tree') + 'Outdoors</span>' : '<span class="tag">' + ic('house') + 'Indoors</span>');
  if (a?.signup) chips.push('<span class="tag">' + ic('signup') + 'Sign-up needed</span>');
  if (others.length >= 2) chips.push('<span class="tag">' + ic('repeat') + 'On ' + (others.length + 1) + ' days</span>');
  h += '<div class="chiprow">' + chips.join('') + '</div>';
  // the calendar and the weather, side by side
  const calBox = fit.s === 'open' ? '<div class="big-line ok">' + ic('check') + '<b>You’re free</b></div><p>' + (fit.near ? 'Close to ' + esc(fit.near.title || 'something') + ' (' + D.span(fit.near.s, fit.near.e) + '), but it fits.' : 'Nothing on your calendar then.') + '</p>'
    : fit.s === 'iffy' ? '<div class="big-line iffy">' + ic('alert') + '<b>Iffy</b></div><p>' + esc(cap(hers()) + ' work day: family time is ' + D.span(fit.w[0], fit.w[1]) + ', if ' + (herName() || 'she') + '’s home in time.' + (fit.car ? ' A drive-through is short and fine in pajamas, so it can run a little later, before bed.' : '')) + '</p>'
    : fit.s === 'out' ? '<div class="big-line out">' + ic('alert') + '<b>Not for the family</b></div><p>' + esc((fit.why === 'shift' ? 'It’s during ' + hers() + ' shift.' : 'It’s too close to bedtime.') + ' Family time that day is ' + D.span(fit.w[0], fit.w[1]) + '.') + '</p>'
    : fit.s === 'clash' ? '<div class="big-line no">' + ic('calx') + '<b>Clashes</b></div><p>' + esc(fit.by ? (fit.by.title || 'Busy') + ', ' + (fit.by.s <= 0 && fit.by.e >= 1440 ? 'all day' : D.span(fit.by.s, fit.by.e)) : 'Busy then, on ' + theirs() + ' calendar') + '</p>'
    : A && S.calState !== 'granted' ? '<div class="big-line">' + ic('calendar') + '<b>Not checked</b></div><p><button class="linkbtn" data-act="' + (S.calState === 'blocked' ? 'settings' : 'askcal') + '" style="margin:0">Connect your calendar</button></p>' : '<div class="big-line">' + ic('calendar') + '<b>Not checked</b></div><p>Your calendar isn’t read this far ahead.</p>';
  const wxBox = w ? '<div class="big-line">' + I.sky(w.sky, '', r.start >= 0 && w.set > 0 && r.start > w.set) + '<b>' + deg(w.t) + '</b></div><p>' + esc(D.SKYWORD[w.sky]) + ' · feels ' + deg(w.a) + (w.p >= 10 ? ' · ' + w.p + '% chance of ' + (w.sky === 'snow' ? 'snow' : 'rain') : '') + (risk ? '' : out ? '<br><span class="ok">Fine for outside</span>' : '') + (risk ? '<br><span class="no">' + esc(riskWords(risk)) + '</span>' : '') + '</p>' : '<div class="big-line">' + I.sky('partly') + '<b>–</b></div><p>' + (r.day - t > 15 ? 'The forecast reaches 16 days ahead.' : 'No forecast yet.') + '</p>';
  h += '<div class="pair"><div class="box"><h3>' + (WEB ? 'The family’s calendar' : 'Your calendar') + '</h3>' + calBox + '</div><div class="box"><h3>Weather then</h3>' + wxBox + '</div></div>';
  // the crowd
  h += '<div class="box"><h3>How busy</h3><div class="gauge">' + gauge(c) + '<div class="lv"><b class="c' + c.level + '">' + esc(c.word) + '</b><span>Estimate</span></div></div><ul class="reasons">' +
    c.reasons.map(x => '<li>' + (x.n > 0 ? ic('up2', 'u') : x.n < 0 ? ic('down2', 'd') : ic('dot', 'z')) + '<span>' + esc(x.why) + '</span></li>').join('') + '</ul><div class="fine">No attendance numbers are published for these events, so this adds up what usually moves crowds: the day and hour, the school calendar, holidays, weather, price and how often it repeats.</div></div>';
  const ac = D.actOf(r, a); h += actBox(ac.n, ac.why, hardFor(r), 'An estimate from the event’s title, kind and place.');
  const tips = [...(kn?.tips ?? []), ...tipsFor(r, a, w, risk, c, out, others)];
  if (tips.length) h += '<div class="box"><h3>Good to know</h3><ul class="tiplist">' + tips.map(([i, s]) => '<li>' + ic(i) + '<span>' + esc(s) + '</span></li>').join('') + '</ul></div>';
  // the event's own words
  if (a?.text) { const long = a.text.length > 420 && !S.more[r.id]; h += '<div class="box"><h3>About</h3><div class="about' + (long ? ' cut' : '') + '">' + esc(a.text) + '</div>' + (long ? '<button class="linkbtn" data-act="moretext" data-id="' + esc(r.id) + '">Read more' + ic('down') + '</button>' : '') + (a.agesLong && a.agesLong !== a.ages ? '<p>Ages: ' + esc(a.agesLong) + '</p>' : '') + '</div>'; }
  else if (r.src === 'K' && !r.deal && !WEB) h += '<div class="box"><h3>About</h3>' + (S.failed[r.id] ? '<p>The details didn’t load.</p><button class="linkbtn" data-act="retry" data-id="' + esc(r.id) + '">' + ic('refresh') + 'Try again</button>' : '<div class="skel thin"></div><div class="skel thin" style="width:85%"></div><div class="skel thin" style="width:60%"></div>') + '</div>';
  if (others.length) h += '<div class="box"><h3>Other dates</h3><div class="dates">' + others.slice(0, 12).map(o => { const f = D.fitOf(o, S.cal), say = esc(D.sayDay(o.day, { weekday: 'short' }) + (o.start < 0 ? '' : ' ' + D.hm(o.start)));
    return '<button data-act="open" data-id="' + esc(o.id) + '"' + (f.s === 'clash' || f.s === 'out' ? ' class="clash" aria-label="' + esc(shortDay(o.day) + ', ' + (f.s === 'out' ? outWords(f).toLowerCase() : 'clashes with your plans')) + '"' : f.s === 'iffy' ? ' class="iffy" aria-label="' + esc(shortDay(o.day) + ', iffy: ' + hers() + ' work day') + '"' : '') + '><b>' + esc(D.sayDay(o.day, { month: 'short', day: 'numeric' })) + '</b><span>' + say + '</span></button>'; }).join('') + '</div></div>';
  if (pl?.text) h += '<div class="box"><h3>About the place</h3><div class="place">' + (pl.img ? '<img src="' + esc(pl.img) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' : '') + '<p class="about" style="font-size:14px">' + esc(pl.text.length > 320 ? pl.text.slice(0, 320).replace(/\s+\S*$/, '') + '…' : pl.text) + '</p></div><button class="linkbtn" data-act="url" data-url="' + esc(pl.url) + '">' + ic('web') + 'Read on Wikipedia</button></div>';
  h += '<div class="src">From ' + (r.src === 'L' ? 'the Lexington Public Library' : r.src === 'G' ? esc(r.from || D.GUIDE) : 'Lex Fun 4 Kids') + '</div></div>';
  const pcal = WEB ? null : S.plans[planIdOf('ev', r.id, r.day)]?.cal ?? null;   // 1.18
  h += '<div class="actions"><button class="act' + (on ? ' on' : '') + '" data-act="save" data-id="' + esc(r.id) + '" aria-pressed="' + on + '">' + ic('star') + (on ? 'Saved' : 'Save') + '</button>' + (pcal ? '<button class="act main" data-act="calopen" data-c="' + esc(pcal) + '">' + ic('check') + 'On your calendar</button>' : '<button class="act main" data-act="addcal" data-id="' + esc(r.id) + '">' + ic('calplus') + 'Add to calendar</button>') + '<button class="act" data-act="share" data-id="' + esc(r.id) + '">' + ic('share') + 'Share</button><button class="act" data-act="url" data-url="' + esc(r.url) + '">' + ic('web') + 'Page</button></div>';
  return h;
};
// SHARING AND CALENDARS on the phone, or in her app's browser (the system share sheet; Google Calendar, filled in)
const shareOut = (title, text) => { if (A) { A.share(title, text); return; } if (navigator.share) navigator.share({ title, text }).catch(() => { }); else navigator.clipboard?.writeText(text).then(() => toast('Copied')).catch(() => { }); };
const calAdd = o => {
  if (A) { A.addEvent(JSON.stringify(o)); return; }
  const z = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''), d8 = ms => z(ms).slice(0, 8);
  window.open('https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(o.title) + '&dates=' + (o.allDay ? d8(o.begin) + '/' + d8(o.end) : z(o.begin) + '/' + z(o.end)) + '&location=' + encodeURIComponent(o.where || '') + '&details=' + encodeURIComponent(o.about || ''), '_blank');
};

// PAIRING, the same in both apps: show this phone's code, or scan the other's, with the camera inside the app
let memberOff = null, memberHook = null;
const watchMembers = async hook => {
  memberHook = hook ?? null;
  if (memberOff || !P?.ready || !P.paired()) return;
  try { memberOff = await P.members(m => { S.members = m; memberHook?.(m); askRedraw(); }); } catch (e) { console.log('members: ' + e.message); }
};
const others = () => Object.entries(S.members ?? {}).filter(([id]) => id !== P.me().id).map(([, m]) => m);

// ASKING EACH OTHER about an event, both apps, once paired: Yes, No or a message back. One ask per event, either way; live both ways
let asksOff = null;
const askName = () => (P ? others()[0]?.name : '') || partner() || '';
const askOf = id => (P && S.asks ? S.asks[P.safe(id)] ?? null : null);
const agoWords = ms => { const m = Math.round((now() - (ms || 0)) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' hr ago' : Math.round(m / 1440) + ' days ago'; };
const askBox = r => {
  if (!P?.ready || !P.paired()) return '';
  const a = askOf(r.id), me = P.me().id, n = esc(askName() || 'them'), id = esc(r.id), cal = '<button class="btn gold sm" data-act="addcal" data-id="' + id + '">' + ic('calplus') + 'Add to calendar</button>';
  const said = (who, x) => x.state === 'yes' ? '<div class="big-line ok">' + ic('check') + '<b>' + who + ' said yes</b></div>' : x.state === 'no' ? '<div class="big-line no">' + ic('x') + '<b>' + who + ' said no</b></div>'
    : '<div class="big-line">' + ic('chat') + '<b>' + who + ' wrote</b></div><p class="askquote">“' + esc(x.reply) + '”</p>';
  let h = '<div class="box askbox" id="askbox">';
  if (!a) h += '<h3>Want to go?</h3><p>Ask ' + n + '. It shows up in ' + (n === 'them' ? 'their' : n + '’s') + ' app, to answer Yes, No or with a message.</p><div class="row"><button class="btn gold" data-act="ask" data-id="' + id + '">' + ic('chat') + 'Ask ' + n + '</button></div>';
  else if (a.by === me) {
    const who = esc(a.rname || askName() || 'They');
    h += '<h3>You asked ' + n + '</h3>' + (a.state === 'asked' ? '<div class="big-line">' + ic('clock') + '<b>Waiting for an answer</b></div><p>Asked ' + agoWords(a.at) + '.</p><div class="row"><button class="linkbtn" data-act="adrop" data-id="' + id + '">Take it back</button></div>'
      : said(who, a) + '<div class="row">' + (a.state === 'yes' ? cal : '') + '<button class="linkbtn" data-act="ask" data-id="' + id + '">Ask again</button></div>');
  } else {
    const who = esc(a.name || askName() || 'They'), open = a.state === 'asked' || S.askEdit === r.id;
    h += '<h3>' + who + ' asks</h3>' + (open ? '<div class="big-line">' + ic('chat') + '<b>Want to go?</b></div><p>Asked ' + agoWords(a.at) + '.</p>' +
      (S.askMsg === r.id ? '<div class="askmsg"><input id="askmsg" data-id="' + id + '" type="text" maxlength="300" placeholder="Write a message" enterkeyhint="send"><button class="btn gold sm" data-act="asend" data-id="' + id + '">' + ic('send') + 'Send</button></div>'
        : '<div class="row askbtns"><button class="btn gold" data-act="ayes" data-id="' + id + '">' + ic('check') + 'Yes</button><button class="btn glass" data-act="ano" data-id="' + id + '">' + ic('x') + 'No</button><button class="btn glass" data-act="amsg" data-id="' + id + '">' + ic('chat') + 'Message</button></div>')
      : said('You', a).replace('You wrote', 'You wrote back') + '<div class="row">' + (a.state === 'yes' ? cal : '') + '<button class="linkbtn" data-act="achange" data-id="' + id + '">Change your answer</button></div>');
  }
  return h + '</div>';
};
// what needs this phone: an ask from the other one, not answered yet, or an answer to this phone's ask, not seen yet
const asksAll = () => { if (!P?.ready || !P.paired()) return []; const t = today(); return Object.values(S.asks ?? {}).filter(a => a?.ev && a.ev.day >= t).sort((x, y) => Math.max(y.rat || 0, y.at || 0) - Math.max(x.rat || 0, x.at || 0)); };
const askNew = a => { const me = P.me().id; return a.by !== me ? a.state === 'asked' : a.state !== 'asked' && (a.seen?.[me] ?? 0) < (a.rat ?? 0); };
const askRow = a => {
  const me = P.me().id, q = a.by !== me, n = q ? a.name || askName() || 'They' : a.rname || askName() || 'They';
  const what = q ? (a.state === 'asked' ? n + ' asks: want to go?' : 'You said ' + (a.state === 'said' ? '“' + a.reply + '”' : a.state)) : a.state === 'asked' ? 'You asked ' + (askName() || 'them') + ': waiting' : a.state === 'said' ? n + ': “' + a.reply + '”' : n + ' said ' + a.state;
  return '<button class="askrow ' + (q && a.state === 'asked' ? 'q' : a.state) + (askNew(a) ? ' new' : '') + '" data-act="open" data-id="' + esc(a.ev.id) + '">' + ic(a.state === 'yes' ? 'check' : a.state === 'no' ? 'x' : a.state === 'asked' && !q ? 'clock' : 'chat') +
    '<span><b>' + esc(a.ev.title) + '</b><i>' + esc(what) + ' · ' + esc(shortDay(a.ev.day)) + '</i></span>' + ic('right') + '</button>';
};
const asksCard = () => { const L = asksAll().filter(askNew); return L.length ? '<div class="asks"><div class="asks-h">' + ic('chat') + '<b>Asks</b><span class="n">' + L.length + '</span></div>' + L.slice(0, 5).map(askRow).join('') + '</div>' : ''; };
const askSeen = id => { const a = askOf(id); if (a && askNew(a) && a.by === P.me().id) P.seen(id).catch(() => { }); };
const tidyAsks = () => { const t = today(), me = P.me().id; for (const a of Object.values(S.asks ?? {})) if (a?.by === me && a.ev && a.ev.day < t) P.drop(a.ev.id).catch(() => { }); };
const askRedraw = () => {   // the open event's box (not while a message is being written), or Today and Saved
  if (S.open) { const b = $('#askbox'), r = find(S.open); if (b && r && !(S.askMsg === S.open && document.activeElement?.id === 'askmsg')) b.outerHTML = askBox(r); if (S.open) askSeen(S.open); }
  else if (!S.info && !S.idea && (S.tab === 'today' || S.tab === 'saved')) paint();
};
const planYeses = () => { if (WEB) return; const t = today(); for (const a of Object.values(S.asks ?? {})) if (a?.state === 'yes' && a.ev?.id && a.ev.day >= t && !S.plans[planIdOf('ev', a.ev.id, a.ev.day)]) addPlan(planOfEvent(a.ev)); };   // a yes is a plan
const answer = async (id, state, text = '') => { S.askEdit = null; S.askMsg = null; try { await P.answer(id, state, text); toast(state === 'yes' ? 'You said yes' : state === 'no' ? 'You said no' : 'Sent'); } catch (e) { toast('Couldn’t send (' + e.message + ')'); } };
const watchAsks = async () => {
  if (asksOff || !P?.ready || !P.paired()) return;
  try { asksOff = await P.asks(m => { S.asks = m; tidyAsks(); planYeses(); askRedraw(); }); } catch (e) { console.log('asks: ' + e.message); }
};
const pairBox = () => {
  if (!P) return '';
  if (!P.ready) return '<div class="box"><h3>Pair phones</h3><p style="margin-top:0">Link this phone with your partner’s, to ask each other about events. It turns on with the next setup step.</p></div>';
  const them = others().map(m => (m.name || 'Someone') + '’s ' + (m.kind === 'web' ? 'iPhone' : 'phone'));
  return '<div class="box pairbox"><h3>Pair phones</h3><p style="margin-top:0">' + (P.paired() && them.length ? ic('check') + ' Paired with ' + esc(them.join(' and ')) + '.' : 'Link this phone with your partner’s' + (WEB ? '' : ', so their app shows these events and what fits the family') + '. Then you can ask each other about events.') + '</p>' +
    '<label class="field"><span>Your first name</span><input id="pairname" type="text" autocomplete="given-name" maxlength="30" value="' + esc(P.name()) + '" placeholder="So the other phone knows who’s asking"></label>' +
    '<div class="row"><button class="btn gold" data-act="pairshow">' + ic('qr') + 'Show my code</button><button class="btn glass" data-act="pairscan">' + ic('camera') + 'Scan a code</button></div>' +
    (P.paired() ? '<div class="row"><button class="linkbtn" data-act="unpair">Unpair this phone</button></div>' : '') + '</div>';
};
const pairView = mode => '<div class="info-top"><button class="round" data-act="close" aria-label="Back">' + ic('left') + '</button><h1>' + (mode === 'show' ? 'Your pairing code' : 'Scan their code') + '</h1></div><div class="info-body pairing">' +
  (mode === 'show'
    ? '<div class="qrbox" role="img" aria-label="Pairing code">' + P.svg(P.code()) + '</div><p class="center">On the other phone: <b>About → Pair phones → Scan a code</b>, then point it at this code.</p>'
    : '<div class="scanbox"><video id="pairvideo" playsinline muted></video><i class="scanframe"></i></div><p class="center">Point the camera at the code on the other phone: <b>About → Pair phones → Show my code</b>.</p>') +
  '<p class="center quietline" id="pairwait" role="status">' + (mode === 'show' ? 'Waiting for the other phone…' : 'Starting the camera…') + '</p></div>';
const pairSay = t => { const w = $('#pairwait'); if (w) w.textContent = t; };
const paired = () => { watchMembers(); watchAsks(); watchPlans(); if (WEB) startFeed(); else { sharedJ = ''; share(); } };
const openPair = async mode => {
  if (!P?.ready) return;
  const n = ($('#pairname')?.value ?? P.name()).trim();
  if (!n) { toast('Add your first name first'); $('#pairname')?.focus(); return; }
  P.name(n);
  remember(); S.info = 'pair'; S.open = null; S.idea = null; SHEET.hidden = false; document.documentElement.classList.add('locked');
  PANEL.innerHTML = pairView(mode); PANEL.scrollTop = 0;
  const kind = WEB ? 'web' : 'android';
  const done = who => { pairSay('Paired' + (who ? ' with ' + who : '') + '.'); toast('Paired'); paired(); setTimeout(() => { if (S.info === 'pair') back(); }, 1500); };
  if (mode === 'show') {
    try {
      await P.hello(kind);
      let seen = null;   // who was there when the code went up; a new hello (by id, so the same phone pairing again counts) is the other phone
      const look = m => {
        const list = Object.entries(m).filter(([id]) => id !== P.me().id);
        if (!seen) { seen = new Map(list.map(([id, x]) => [id, x.at])); return; }
        const hit = list.find(([id, x]) => !seen.has(id) || seen.get(id) !== x.at);
        if (hit && S.info === 'pair') { memberHook = null; done(hit[1].name); }
      };
      if (memberOff) { look(S.members ?? {}); memberHook = look; } else await watchMembers(look);
    } catch (e) { pairSay('Couldn’t reach the shared place (' + e.message + ').'); }
  } else {
    try {
      await P.scan($('#pairvideo'), async code => {
        if (!P.join(code)) { pairSay('That isn’t a pairing code from this app.'); return; }
        pairSay('Pairing…');
        try { await P.hello(kind); memberOff?.(); memberOff = null; done(''); } catch (e) { pairSay('Couldn’t reach the shared place (' + e.message + ').'); }
      });
      pairSay('Looking for the code…');
    } catch (e) { pairSay(e && e.name === 'NotAllowedError' ? 'The camera is blocked for this app. Allow it in the phone’s settings, then try again.' : 'The camera didn’t start (' + (e?.message || e) + ').'); }
  }
};

// PLANS AND THE WEEKLY CHECK-IN (checkpoint 12). A plan is what the family is actually going to (Saved is just interested): an event
// or a place on a day and time, or an invitation. This weekend is planned, resting on purpose, or open. Once a week the check-in
// walks through the week one step at a time, so the noticing happens here instead of in someone's head.
const satOf = d => { const w = D.partsOf(d).weekday; return w === 6 ? d : d + 6 - w; };   // the coming weekend's Saturday (on a Sunday, next week's)
const wkKey = d => d - ((D.partsOf(d).weekday + 6) % 7);   // the Monday that starts the week of day d
const ciWeek = () => wkKey(today() + 1);   // the week the check-in plans: this one, or from Sunday the next
const plansOn = d => Object.values(S.plans).filter(p => p.day === d).sort((a, b) => a.start - b.start);
const planIdOf = (src, ref, day) => src + '|' + ref + '|' + day;
const weekendOf = sat => { const pl = [...plansOn(sat), ...plansOn(sat + 1)]; return pl.length ? { s: 'planned', pl } : S.rest[sat] || (S.off[sat] && S.off[sat + 1]) ? { s: 'rest' } : { s: 'open' }; };
const savePlans = () => { store.set('plans', S.plans); store.set('rest', S.rest); share(); };
const addPlan = p => { S.plans[p.id] = { at: now(), st: { booked: false, packed: false, done: false }, ...S.plans[p.id], ...p }; const wd = D.partsOf(p.day).weekday; if (wd === 6) delete S.rest[p.day]; if (wd === 0) delete S.rest[p.day - 1]; delete S.off[p.day]; savePlans(); toCal(S.plans[p.id]); };
const planOfEvent = r => ({ id: planIdOf('ev', r.id, r.day), src: 'ev', ref: r.id, day: r.day, start: r.start, end: r.end > r.start ? r.end : r.start < 0 ? -1 : r.start + 60, title: r.title, place: placeLine(r), kind: r.kind });
const planOfPlace = (p, day, start, end) => ({ id: planIdOf('idea', p.id, day), src: 'idea', ref: p.id, day, start, end, title: p.n, place: p.area || '', cat: p.c });
const tidyPlans = () => { const t = today(); let n = 0; for (const [id, p] of Object.entries(S.plans)) if (p.day < t - 60) { delete S.plans[id]; n++; } for (const k of Object.keys(S.rest)) if (+k < t - 1) { delete S.rest[k]; n++; } if (n) { store.set('plans', S.plans); store.set('rest', S.rest); } };

// a little one's nap (12:30 to 2:30 unless set), and the slots around it: the morning, and after the nap
const NAP = () => S.prefs.nap ?? [750, 870];
const napClash = (a, e) => { const [n0, n1] = NAP(); return a < n1 && e > n0; };
const SLOTS = () => { const [n0, n1] = NAP(); return [[570, Math.max(630, n0 - 30)], [n1 + 30, n1 + 150]]; };
// how much of a hassle: booking, a drive, crowds, the nap, the cost. 1 easy, 2 some hassle, 3 a big outing
const HWORD = ['', 'Easy', 'Some hassle', 'Big outing'];
const hassleOf = o => {
  let h = 0; const why = [];
  if (o.r) {
    const r = o.r, a = aboutOf(r);
    if (D.bookOf(r, a, r.src === 'L' ? S.reg[r.lid] : null, today(), now())) { h++; why.push('needs booking'); }
    if (r.town) { h++; why.push('a drive'); }
    if (crowd(r).level >= 2) { h++; why.push('busy'); }
    if (!r.free) { h += .5; why.push('costs'); }
    if (r.start >= 0 && napClash(r.start, r.end > r.start ? r.end : r.start + 60)) { h++; why.push('nap time'); }
  } else if (o.p?.c === 'trip') { h += 2; why.push('a long drive'); }
  return { n: h < 1 ? 1 : h < 2 ? 2 : 3, why };
};
// PLAN MY DAY: the best event or place for the day that fits the family, leaves the nap free, suits the energy, with the least hassle;
// with a rain backup (indoors, near the same time) when it's outdoors and rain is likely
const planMyDay = (day, energy = 'ok', skip = []) => {
  const limit = energy === 'low' ? 1 : energy === 'ok' ? 2 : 3, t = today(), w = IDS.dayWeather(S.wx, day, t, clock()), wet = !!w && (w.wet || (w.x?.p ?? 0) >= 40), out = [];
  for (const r of S.events) {
    if (r.day !== day || r.deal || skip.includes(r.id) || hardFor(r)) continue;
    const f = D.fitOf(r, S.cal); if (f.s === 'out' || f.s === 'clash') continue;
    if (day === t && r.start >= 0 && r.start < clock() + 60) continue;
    if (taste(D.seriesOf(r)) <= -100) continue; const hz = hassleOf({ r }); if (hz.n > limit) continue;
    const outd = D.isOutdoor(r, aboutOf(r)), a = r.start < 0 ? SLOTS()[0][0] : r.start, e = r.start < 0 ? SLOTS()[0][1] : r.end > r.start ? r.end : r.start + 60;
    out.push({ key: r.id, r, hz, outd, day, start: a, end: e, s: 50 - hz.n * 10 + (S.saved[r.id] ? 15 : 0) + (r.tots ? 8 : 0) - (f.s === 'iffy' ? 10 : 0) - crowd(r).level * 3 - (wet && outd ? 25 : 0) + taste(D.seriesOf(r)) });
  }
  for (const p of IDS.LIST) {
    if (skip.includes(p.id) || (little() && p.hard) || taste('i|' + p.id) <= -100) continue;
    const hz = hassleOf({ p }); if (hz.n > limit) continue;
    for (const [a, e] of SLOTS()) {
      if (day === t && a < clock() + 30) continue;
      const sc = IDS.scoreOf(p, day, a, S.wx, w, null, true, little()); if (!sc) continue;
      const outd = ['park', 'nature', 'horse'].includes(p.c);
      out.push({ key: p.id, p, hz, outd, day, start: a, end: e, s: sc.s - hz.n * 10 - (wet && outd ? 25 : 0) + taste('i|' + p.id) });
      break;
    }
  }
  out.sort((x, y) => y.s - x.s);
  const best = out[0]; if (!best) return null;
  const backup = best.outd && (wet || (w?.x?.p ?? 0) >= 30) ? out.find(o => !o.outd && o.key !== best.key) ?? null : null;
  return { ...best, backup };
};
// the weekend's proposal: Saturday if it's still open (and has time left), else Sunday
const planWeekend = () => {
  const t = today(), sat = satOf(t), skip = S.wkplan?.sat === sat ? S.wkplan.skip ?? [] : [], energy = S.ci?.energy ?? 'ok';
  let pick = null;
  for (const d of [sat, sat + 1]) { if (d < t || plansOn(d).length || S.off[d]) continue; pick = planMyDay(d, energy, skip); if (pick) break; }
  S.wkplan = pick ? { ...pick, sat, skip } : { none: true, sat, skip };
};
const propCard = (o, ok = 'wkok', more = 'wkmore') => {
  const title = o.r ? o.r.title : o.p.n, where = o.r ? placeLine(o.r) : o.p.area || '';
  return '<div class="prop"><div class="prop-h">' + ic('sparkle') + '<b>' + esc(pickDay(o.day) + ' · ' + D.span(o.start, o.end)) + '</b><span class="hz h' + o.hz.n + '">' + HWORD[o.hz.n] + '</span></div>' +
    '<button class="prop-t" data-act="' + (o.r ? 'open' : 'wplace') + '" data-id="' + esc(o.r ? o.r.id : o.p.id) + '" data-d="' + o.day + '"><b>' + esc(title) + '</b><span>' + esc(where + (o.hz.why.length ? ' · ' + o.hz.why.join(', ') : '')) + '</span></button>' +
    (o.backup ? '<p class="prop-b">' + ic('umbrella') + 'Rain backup: ' + esc(o.backup.r ? o.backup.r.title : o.backup.p.n) + '</p>' : '') +
    '<div class="row"><button class="btn gold" data-act="' + ok + '">' + ic('check') + 'Plan it</button><button class="btn glass" data-act="' + more + '">' + ic('refresh') + 'Another</button></div></div>';
};
const weekendCard = () => {
  const t = today(), sat = satOf(t), w = weekendOf(sat), sd = d => D.sayDay(d, { weekday: 'short', month: 'short', day: 'numeric' });
  const which = sat > t || clock() + 30 <= SLOTS()[1][0] ? 'Saturday' : 'Sunday';   // on Saturday itself, while the afternoon is still ahead
  let h = '<section class="wkend ' + w.s + '" id="wkend" aria-label="This weekend"><div class="wkend-h">' + ic(w.s === 'rest' ? 'smile' : w.s === 'planned' ? 'check' : 'calendar') + '<h2>' + (sat - t === 6 ? 'Next weekend' : 'This weekend') + '</h2><span>' + esc(sd(sat) + ' – ' + sd(sat + 1)) + '</span></div>';
  if (w.s === 'planned') h += w.pl.map(p => '<button class="wkp" data-act="' + (p.src === 'ev' ? 'open' : p.src === 'idea' ? 'wplace' : 'checkin') + '" data-id="' + esc(p.ref ?? '') + '" data-d="' + p.day + '"><b>' + esc(D.sayDay(p.day, { weekday: 'short' }) + (p.start >= 0 ? ' ' + D.hm(p.start) : '')) + '</b><span>' + esc(p.title) + '</span>' + ownTag(p) + ic('right') + '</button>').join('');
  else if (w.s === 'rest') h += '<p class="wkend-p">' + ic('check') + 'Rest weekend, on purpose. Nothing to plan.</p><div class="row"><button class="linkbtn" data-act="wkunrest">Plan something after all</button></div>';
  else if (S.wkplan && !S.wkplan.none && S.wkplan.sat === sat) h += propCard(S.wkplan) + '<div class="row"><button class="linkbtn" data-act="wkrest">Keep it empty, on purpose</button></div>';
  else h += '<p class="wkend-p">' + (S.wkplan?.none && S.wkplan.sat === sat ? 'Nothing fits that energy. Try OK or Good, or rest.' : 'Nothing planned yet.') + '</p><div class="row"><button class="btn gold" data-act="wkplan">' + ic('sparkle') + 'Plan my ' + which + '</button><button class="btn glass" data-act="wkrest">' + ic('smile') + 'Keep it empty</button></div>';
  return h + '</section>';
};
// the event's own "Going?": plan it, and it shows on Today and in the check-in
const planBox = r => {
  if (r.deal || r.day < today()) return '';
  const p = S.plans[planIdOf('ev', r.id, r.day)];
  return '<div class="box planbox">' + (p ? '<div class="big-line ok">' + ic('check') + '<b>Planned</b></div><p>' + esc(pickDay(r.day) + (r.start >= 0 ? ' at ' + D.hm(r.start) : '')) + '. It’s on Today' + (p.cal && !WEB ? ', in the weekly check-in and in your calendar.' : ' and in the weekly check-in.') + '</p>' + ownBox(p) + locAsk() + (r.day - today() <= 7 ? '<button class="btn glass sm" data-act="outing" data-p="' + esc(p.id) + '">' + ic('bag') + 'Outing day: packing and times</button>' : '') + '<button class="linkbtn" data-act="unplan" data-p="' + esc(p.id) + '">Not going after all</button>'
    : '<h3>Going?</h3><p>Plan it, and it shows on Today, in the weekly check-in' + (calWill() ? ' and in your calendar' : '') + '.</p><button class="btn gold" data-act="plan" data-id="' + esc(r.id) + '">' + ic('calplus') + 'Plan it</button>') + '</div>';
};
const placePlanBox = (p, d) => {
  const pl = S.plans[planIdOf('idea', p.id, d)], slot = SLOTS().find(([a]) => d > today() || a > clock() + 30);
  if (!pl && !slot) return '';
  return '<div class="box planbox">' + (pl ? '<div class="big-line ok">' + ic('check') + '<b>Planned</b></div><p>' + esc(pickDay(d) + ' at ' + D.hm(pl.start)) + '.' + (pl.cal && !WEB ? ' It’s in your calendar.' : '') + '</p>' + ownBox(pl) + '<button class="linkbtn" data-act="unplan" data-p="' + esc(pl.id) + '">Not going after all</button>'
    : '<h3>Going?</h3><p>Plan it for ' + esc(pickDay(d).toLowerCase() === 'today' ? 'today' : pickDay(d)) + ', ' + esc(D.span(slot[0], slot[1])) + (napClash(slot[0], slot[1]) ? '' : ', around the nap') + '.</p><button class="btn gold" data-act="planidea" data-id="' + esc(p.id) + '" data-d="' + d + '">' + ic('calplus') + 'Plan it</button>') + '</div>';
};
const weekNote = () => '<section class="wkend planned weeknote" aria-label="The week ahead"><div class="wkend-h">' + ic('calendar') + '<h2>The week ahead</h2><span>' + esc(partner() ? 'From ' + partner() : '') + '</span></div><pre class="ci-sum">' + esc(String(S.week.text).replace(/^The week ahead\n/, '')) + '</pre></section>';
const ciLink = () => { const done = S.checkin.last === ciWeek(); return '<button class="cibar' + (done ? ' done' : '') + '" data-act="checkin">' + ic(done ? 'check' : 'calendar') + '<span><b>Weekly check-in</b><i>' + (done ? 'Done for this week' + (winsLine() ? ' · ' + winsLine() : '') : '5 minutes, one step at a time') + '</i></span>' + ic('right') + '</button>'; };
const checkinBar = () => S.checkin.last === ciWeek() ? '' : '<button class="cibar" data-act="checkin">' + ic('calendar') + '<span><b>Weekly check-in · 5 min</b><i>The week ahead, one step at a time' + (S.checkin.streak > 1 && S.checkin.last === ciWeek() - 7 ? ' · ' + S.checkin.streak + ' weeks in a row' : '') + '</i></span>' + ic('right') + '</button>';

// THE CHECK-IN: one step a screen, each one skippable
const CISTEPS = ['Your week', 'Book now', 'This weekend', 'Something for her', 'Send it'];
const openCheckin = (step = 0) => { remember(); S.ci = { step, energy: null }; S.info = 'checkin'; S.open = null; S.idea = null; SHEET.hidden = false; document.documentElement.classList.add('locked'); PANEL.innerHTML = checkinView(); PANEL.scrollTop = 0; deep(); };
const checkinView = () => {
  const st = S.ci?.step ?? 0, n = CISTEPS.length;
  let h = '<div class="info-top"><button class="round" data-act="close" aria-label="Close">' + ic('x') + '</button><h1>Weekly check-in</h1></div><div class="info-body ci">';
  if (S.ci?.done) return h + '<div class="ci-done">' + ic('check') + '<h2>Week planned</h2><p>' + esc(winsLine() ? winsLine() + '. ' : '') + 'See you next Sunday.</p><button class="btn gold" data-act="close">Close</button></div></div>';
  h += '<div class="dots" aria-label="Step ' + (st + 1) + ' of ' + n + '">' + CISTEPS.map((x, i) => '<i class="' + (i < st ? 'done' : i === st ? 'on' : '') + '"></i>').join('') + '</div><h2 class="ci-h">' + esc(CISTEPS[st]) + '</h2>';
  h += [ciWeekStep, ciBookStep, ciWeekendStep, ciHerStep, ciSendStep][st]();
  return h + '<div class="ci-nav">' + (st > 0 ? '<button class="btn glass" data-act="ciback">' + ic('left') + 'Back</button>' : '<span></span>') + (st < n - 1 ? '<button class="btn gold" data-act="cinext">Next' + ic('right') + '</button>' : '<span></span>') + '</div></div>';
};
const ciWeekStep = () => {
  const t = today(); let lastBrk = '', h = '<p class="ci-p">What’s coming, at a glance.</p><ul class="ci-days">';
  for (let d = t; d < t + 7; d++) {
    const tags = [], hol = D.holidayOn(d), sch = D.schoolOn(d), brk = sch.known && sch.out && !sch.weekend ? sch.name : '';
    if (isWork(d)) tags.push(['alert', cap(hers()) + ' work day', 'iffy']);
    if (hol) tags.push(['sparkle', hol, '']);
    else if (brk && brk !== lastBrk) { const back = D.backToSchool(d); tags.push(['school', /break/i.test(brk) && back ? brk + ': no school until ' + shortDay(back) : brk, '']); }   // 1.18: once, with when school is back
    if (!brk) lastBrk = ''; else if (!hol) lastBrk = brk;
    for (const p of plansOn(d)) tags.push([p.src === 'invite' ? 'gift' : 'check', p.title + (p.start >= 0 ? ' · ' + D.hm(p.start) : ''), 'ok']);
    if (S.rest[d] || (D.partsOf(d).weekday === 0 && S.rest[d - 1])) tags.push(['smile', 'Rest, on purpose', 'ok']);
    h += '<li><b>' + esc(D.sayDay(d, { weekday: 'short', month: 'short', day: 'numeric' })) + '</b><span>' + (tags.length ? tags.map(([i, x, c]) => '<em class="' + c + '">' + ic(i) + esc(x) + '</em>').join('') : '<em class="quiet">Nothing yet</em>') + '</span></li>';
  }
  return h + '</ul>' + tradBox() + (S.ci?.inv ? '<div class="box inv"><h3>Something we’re invited to</h3><label class="field"><span>What</span><input id="invw" type="text" maxlength="60" placeholder="A birthday party"></label><div class="row"><label class="field"><span>Day</span><input id="invd" type="date"></label><label class="field"><span>Time</span><input id="invt" type="time" value="10:00"></label></div><label class="field"><span>Answer by (if they asked)</span><input id="invr" type="date"></label><button class="btn gold sm" data-act="ciinvadd">' + ic('check') + 'Add it</button></div>'
    : '<button class="linkbtn" data-act="ciinv">' + ic('gift') + 'Add something we’re invited to</button>');
};
const ciBookStep = () => { const L = bookList().filter(o => o.u && (o.u.band === 'red' || o.u.band === 'yellow')).slice(0, 3); return L.length ? '<p class="ci-p">These run out soonest.</p>' + L.map(bookCard).join('') : '<p class="ci-ok">' + ic('check') + 'Nothing urgent to book.</p>'; };
const ENERGY = [['low', 'Low'], ['ok', 'OK'], ['good', 'Good']];
const ciWeekendStep = () => { const e = S.ci?.energy ?? null; return '<p class="ci-p">How’s your energy for this weekend?</p><div class="seg energy" role="group" aria-label="Energy">' + ENERGY.map(([k, w]) => '<button data-act="cienergy" data-v="' + k + '" aria-pressed="' + (e === k) + '"' + (e === k ? ' class="on"' : '') + '>' + w + '</button>').join('') + '</div>' + weekendCard(); };
const forHer = () => {
  const fav = (S.prefs.herfav ?? []).map(x => String(x).toLowerCase().trim()).filter(Boolean); if (!fav.length) return null;
  const t = today(), hit = s => fav.some(f => s.toLowerCase().includes(f));
  const r = S.events.filter(r => r.day >= t && r.day <= t + 14 && !r.deal && !hardFor(r) && !['out', 'clash'].includes(D.fitOf(r, S.cal).s) && hit(r.title + ' ' + (aboutOf(r)?.text ?? ''))).sort(byTime)[0];
  if (r) return { r };
  const p = IDS.LIST.find(p => !(little() && p.hard) && hit(p.n + ' ' + (p.what ?? '')));
  return p ? { p, d: satOf(t) } : null;
};
const ciHerStep = () => {
  const fav = S.prefs.herfav ?? [];
  if (!fav.length || S.ci?.favEdit) return '<p class="ci-p">Type a few things she loves, and the check-in will find something for her now and then. They stay on this phone.</p><label class="field"><span>Things she loves, with commas between</span><input id="herfav" type="text" maxlength="200" value="' + esc(fav.join(', ')) + '" placeholder="Brunch, live music, gardens"></label><button class="btn gold sm" data-act="cifav">' + ic('check') + 'Save</button>';
  const s = forHer();
  if (!s) return '<p class="ci-p">Nothing matches her list in the next two weeks.</p><button class="linkbtn" data-act="cifavedit">Change her list</button>';
  return '<p class="ci-p">Something she might love:</p>' + (s.r ? card(s.r, { leaf: true }) : ideaCard(s.p, s.d)) + '<div class="row"><button class="btn gold sm" data-act="ciherplan">' + ic('check') + 'Plan it</button><button class="linkbtn" data-act="cifavedit">Change her list</button></div>';
};
const weekSummary = () => {
  const t = today(), L = [], sat = satOf(t);
  for (let d = t; d < t + 8; d++) for (const p of plansOn(d)) L.push('• ' + D.sayDay(d, { weekday: 'short' }) + (p.start >= 0 ? ' ' + D.hm(p.start) : '') + ': ' + p.title + (p.place ? ' (' + p.place + ')' : ''));
  if (S.rest[sat]) L.push('• ' + D.sayDay(sat, { weekday: 'short', month: 'short', day: 'numeric' }) + ' weekend: rest, on purpose');
  const book = bookList().filter(o => o.u?.band === 'red').slice(0, 3).map(o => '• Book: ' + o.r.title + ' (' + urgWords(o, true).toLowerCase() + ')');
  return 'The week ahead\n' + (L.length ? L.join('\n') : '• Nothing planned yet') + (book.length ? '\n' + book.join('\n') : '');
};
const notifyAsk = () => !A?.notifyState || A.notifyState() === 'granted' ? '' : '<div class="callout">' + ic('clock') + '<div><b>Reminders</b><span>A nudge on Sunday evening for this check-in, and on Thursday if the weekend is still open. Two a day at most.</span><button class="btn glass sm" data-act="notifyon" style="margin-top:8px">' + (A.notifyState() === 'blocked' ? 'Open settings' : 'Turn them on') + '</button></div></div>';
const ciSendStep = () => { const paired = !WEB && P?.ready && P.paired(), sent = paired && S.week?.wk === ciWeek() && S.week.text === weekSummary(); return '<p class="ci-p">Here’s the week, ready to send her.</p><pre class="ci-sum">' + esc(weekSummary()) + '</pre>' + (sent ? '<p class="ci-ok">' + ic('check') + 'Sent to ' + esc(hers()) + ' app</p>' : '') + '<div class="row"><button class="btn ' + (sent ? 'glass' : 'gold') + '" data-act="cisend">' + ic('send') + (paired ? (sent ? 'Send again' : 'Send to ' + esc(hers()) + ' app') : 'Send it') + '</button><button class="btn glass" data-act="cidone">' + ic('check') + 'Done</button></div>' + notifyAsk(); };
const finishCheckin = () => { const w = ciWeek(); if (S.checkin.last !== w) { S.checkin = { last: w, streak: S.checkin.last === w - 7 ? (S.checkin.streak ?? 0) + 1 : 1 }; store.set('checkin', S.checkin); } S.ci = { ...S.ci, done: true }; nudged = ''; paint(); };
const dayOfInput = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAYMS) : null; };

// NUDGES (his phone): the next week's, worked out here and set by Android. Quiet from 9 PM to 8 AM, two a day at most
const nudgesOf = () => {
  const t = today(), n = now(), out = [];
  for (let d = t; d < t + 8; d++) {
    const wd = D.partsOf(d).weekday;
    if (wd === 0 && S.checkin.last !== wkKey(d + 1)) out.push({ pri: 2, k: 'ci' + wkKey(d + 1), at: D.msOf(d, 1140), title: 'Weekly check-in · 5 minutes', text: 'Plan the week ahead: the weekend, and anything to book.', page: 'checkin' });
    if (wd === 4 && weekendOf(d + 2).s === 'open') out.push({ pri: 3, k: 'wk' + (d + 2), at: D.msOf(d, 1140), title: 'This weekend is open', text: 'Plan something, or keep it empty on purpose.', page: 'weekend', rest: d + 2 });
    for (const p of plansOn(d)) {   // 1.13: an outing's day: the morning of, 15 minutes before leaving, and how it was
      if (p.st?.done) continue;
      const lv = leaveOf(p);
      if (lv != null) {
        out.push({ pri: 1, k: 'ol' + p.id, at: D.msOf(d, lv - 15), title: 'Leave in 15 minutes', text: p.title + ' starts at ' + D.hm(p.start) + '.', page: 'outing' });
        const m = Math.max(480, lv - 120); if (m <= lv - 45) out.push({ pri: 3, k: 'om' + p.id, at: D.msOf(d, m), title: 'Today: ' + p.title, text: 'Leave by ' + D.hm(lv) + '. The packing list is ready.', page: 'outing' });
      }
    }
  }
  for (const p of Object.values(S.plans)) if (p.src === 'invite' && p.rsvp >= t && p.rsvp < t + 8) { const rd = p.rsvp - 1 >= t ? p.rsvp - 1 : p.rsvp; out.push({ pri: 2, k: 'rsvp' + p.id, at: D.msOf(rd, 1080), title: 'Answer: ' + p.title, text: 'They asked for an answer by ' + D.sayDay(p.rsvp, { weekday: 'long' }) + '.', page: 'checkin' }); }
  const per = {};
  return out.filter(x => x.at > n + 60000 && D.clockOf(x.at) >= 480 && D.clockOf(x.at) < 1260).sort((a, b) => a.pri - b.pri || a.at - b.at)
    .filter(x => { const d = D.dayOf(x.at); per[d] = (per[d] ?? 0) + 1; return per[d] <= 2; }).sort((a, b) => a.at - b.at).slice(0, 8).map(({ pri, ...x }) => x);
};
let nudged = '';
const toNudges = () => { if (!A?.nudges) return; try { const j = JSON.stringify(nudgesOf()); if (j !== nudged) { nudged = j; A.nudges(j); } } catch (e) { console.log('nudges: ' + e.message); } };
// a "Keep it empty" tapped on a notification, with the app closed
const takeRest = () => { try { const q = JSON.parse(A?.takeRest?.() ?? 'null'); if (!Array.isArray(q) || !q.length) return; for (const sat of q) if (Number.isInteger(sat) && !plansOn(sat).length && !plansOn(sat + 1).length) S.rest[sat] = { at: now() }; savePlans(); } catch (e) { console.log('rest: ' + e.message); } };

// OUTING DAY (1.13): a plan's day, one step at a time: pack, get ready, go, there, and after (two taps)
// Drive minutes from Lexington for an event in another town (a place has its own). Leave by = start − drive − 10 (a little one into the car)
const TOWNMIN = { Georgetown: 25, Versailles: 25, Nicholasville: 25, Winchester: 25, Midway: 25, Paris: 30, Wilmore: 30, Frankfort: 35, Richmond: 35, Lawrenceburg: 35, 'Mount Sterling': 40, Cynthiana: 40, Berea: 45, Danville: 45, Harrodsburg: 45, Shelbyville: 50, Louisville: 80, Cincinnati: 90 };
const minsOf = s => { const h = /(\d+)\s*hr/.exec(s || ''), m = /(\d+)\s*min/.exec(s || ''); return h || m ? (h ? +h[1] * 60 : 0) + (m ? +m[1] : 0) : null; };
const srcOf = pl => pl.src === 'ev' ? { r: find(pl.ref) } : pl.src === 'idea' ? { p: ideaById(pl.ref) } : {};
const driveOf = pl => { const o = srcOf(pl); if (o.p) return minsOf(o.p.drive) ?? 20; const town = o.r?.town || ''; return town ? TOWNMIN[town] ?? 45 : 20; };
const leaveOf = pl => pl.start >= 0 ? Math.floor((pl.start - driveOf(pl) - 10) / 5) * 5 : null;
const endOf = pl => pl.end > pl.start ? pl.end : pl.start >= 0 ? pl.start + 90 : 1080;
const inWords = m => m < 1 ? 'now' : 'in ' + (m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '') : m + ' min');
const outingNow = () => { const t = today(), c = clock(); return plansOn(t).find(p => !p.st?.done && !p.left && endOf(p) > c) ?? null; };   // 1.17: once he has left, it's over for him
const rateKey = pl => { const o = srcOf(pl); return o.p ? 'i|' + o.p.id : o.r ? D.seriesOf(o.r) : pl.src === 'ev' ? 'p|' + D.keyOf(pl.title) : null; };
// after an outing (today once it's over, or the two days before): how was it? Invitations aren't asked about
const toRate = () => Object.values(S.plans).filter(p => p.left && p.score == null && !p.st?.done && p.src !== 'invite' && p.day >= today() - 3).sort((a, b) => b.left - a.left)[0] ?? null;   // 1.17: only once he has left it
const outdoorPlan = pl => { const o = srcOf(pl); return o.p ? o.p.io === 'out' || ['park', 'nature', 'horse'].includes(o.p.c) : o.r ? D.isOutdoor(o.r, aboutOf(o.r)) : false; };
const rainLikely = pl => { const w = IDS.dayWeather(S.wx, pl.day, today(), clock()); return !!w && (w.wet || (w.x?.p ?? 0) >= 50); };
const rainBanner = pl => pl.rain && outdoorPlan(pl) && rainLikely(pl) ? '<div class="callout rainsw">' + ic('umbrella') + '<div><b>Rain is likely</b><span>Switch to the backup, ' + esc(pl.rain.title) + '?</span><button class="btn glass sm" data-act="oswitch" data-p="' + esc(pl.id) + '" style="margin-top:8px">Switch</button></div></div>' : '';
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
  if ((o.r && !o.r.free) || (o.p && o.p.cost && !/^free/i.test(o.p.cost))) add('pay', 'Tickets, or a way to pay', 'ticket');
  if (cat === 'library' || o.r?.src === 'L') add('card', 'Library card', 'book');
  if (/splash|spray|pool|water play|swim/.test(words) && (w?.x?.hi ?? 0) >= 22) add('swim', 'Swimsuits and a towel', 'drop');
  if (cat === 'play' || /trampoline|indoor play|play ?place/.test(words)) add('socks', 'Socks for the play area', 'shirt');
  if (/farm|zoo|animal|petting|pony/.test(words) || cat === 'horse') add('hands', 'Hand wipes', 'drop');
  if (pl.src === 'invite') add('gift', 'The gift', 'gift');
  return L;
};
const OSTEPS = ['Pack', 'Get ready', 'Go', 'There', 'After'];
const stepNow = pl => { if (pl.day !== today()) return 0; const c = clock(), lv = leaveOf(pl); if (c >= endOf(pl)) return 4; if (pl.start >= 0 && c >= pl.start) return 3; if (lv != null && c >= lv) return 2; if (lv != null && c >= lv - 30) return 1; return 0; };
const openOuting = (id, step) => { const pl = S.plans[id]; if (!pl) return; remember(); S.out = { id, step: step ?? stepNow(pl) }; S.info = 'outing'; S.open = null; S.idea = null; SHEET.hidden = false; document.documentElement.classList.add('locked'); PANEL.innerHTML = outingView(); PANEL.scrollTop = 0; deep(); };
// Today: the day's outing, with when to leave; once it's over, two taps on how it was
const outingCard = () => {
  const pl = outingNow();
  if (pl) {
    const lv = leaveOf(pl), c = clock(), when = pl.start >= 0 ? D.hm(pl.start) : 'Today';
    const sub = lv == null ? 'Packing list and directions' : c < lv ? 'Leave by ' + D.hm(lv) + ' (' + inWords(lv - c) + ')' : c < pl.start ? 'Time to leave' : 'On now, till ' + D.hm(endOf(pl));
    return '<button class="outbar" data-act="outing" data-p="' + esc(pl.id) + '">' + ic('car') + '<span><b>' + esc('Today: ' + pl.title + ' · ' + when) + '</b><i>' + esc(sub) + '</i></span>' + ic('right') + '</button>' + rainBanner(pl);
  }
  const q = toRate(); return q ? rateCard(q) : '';
};
const rateCard = pl => '<section class="wkend rate" id="rate" aria-label="How was it?"><div class="wkend-h">' + ic('smile') + '<h2>' + esc('How was ' + pl.title + '?') + '</h2></div><div class="row"><button class="btn gold" data-act="rateit" data-p="' + esc(pl.id) + '">' + ic('star') + 'Rate it, 1 to 10</button><button class="linkbtn" data-act="rateno" data-p="' + esc(pl.id) + '">Not now</button></div></section>';   // 1.17: only once he has left it
const rate = (pl, liked) => { const k = rateKey(pl); if (k) { S.history[k] = { ...(S.history[k] ?? {}), liked, at: pl.day, title: pl.title }; store.set('history', S.history); } pl.rated = liked ? 1 : 0; if (!liked) pl.st = { ...pl.st, done: true }; savePlans(); };
const again = (pl, yes) => { const k = rateKey(pl); if (k && S.history[k]) { S.history[k].again = yes; store.set('history', S.history); } pl.again = yes; pl.st = { ...pl.st, done: true }; savePlans(); };
// a "Liked it" or "Not really" tapped on the evening's notification, with the app closed
const takeRates = () => { try { const q = JSON.parse(A?.takeRates?.() ?? 'null'); if (!Array.isArray(q) || !q.length) return; for (const x of q) { const pl = S.plans[x?.p]; if (pl && pl.rated == null) rate(pl, x.v === 1); } } catch (e) { console.log('rates: ' + e.message); } };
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
const tradBox = () => { const L = traditions(); return L.length ? '<div class="box trad"><h3>A year ago, you liked</h3>' + L.map(o => '<button class="wkp" data-act="' + (o.r ? 'open' : 'wplace') + '" data-id="' + esc(o.r ? o.r.id : o.p.id) + '" data-d="' + (o.r ? o.r.day : satOf(today())) + '"><b>' + esc(o.r ? D.sayDay(o.r.day, { weekday: 'short', month: 'short', day: 'numeric' }) : 'Again?') + '</b><span>' + esc(o.title) + '</span>' + ic('right') + '</button>').join('') + '</div>' : ''; };

// THE OUTING SCREEN: one step a screen, like the check-in
const outingView = () => {
  const pl = S.out && S.plans[S.out.id];
  let h = '<div class="info-top"><button class="round" data-act="close" aria-label="Close">' + ic('x') + '</button><h1>' + esc(pl ? pl.title : 'Outing') + '</h1></div><div class="info-body ci out">';
  if (!pl) return h + '<p class="ci-p">This outing isn’t planned anymore.</p></div>';
  const st = S.out.step, n = OSTEPS.length;
  h += '<p class="out-when">' + esc(pickDay(pl.day) + (pl.start >= 0 ? ' · ' + D.span(pl.start, endOf(pl)) : '') + (pl.place ? ' · ' + pl.place : '')) + '</p>' + ownBox(pl);
  h += '<div class="dots" aria-label="Step ' + (st + 1) + ' of ' + n + '">' + OSTEPS.map((x, i) => '<i class="' + (i < st ? 'done' : i === st ? 'on' : '') + '"></i>').join('') + '</div><h2 class="ci-h">' + esc(OSTEPS[st]) + '</h2>';
  h += rainBanner(pl) + [oPackStep, oReadyStep, oGoStep, oThereStep, oAfterStep][st](pl);
  return h + '<div class="ci-nav">' + (st > 0 ? '<button class="btn glass" data-act="oback">' + ic('left') + 'Back</button>' : '<span></span>') + (st < n - 1 ? '<button class="btn gold" data-act="onext">Next' + ic('right') + '</button>' : '<span></span>') + '</div></div>';
};
const oPackStep = pl => {
  const L = packOf(pl), got = new Set(pl.pack ?? []), all = L.every(i => got.has(i.k));
  return '<p class="ci-p">' + (all ? 'All packed.' : 'Tap each one as it goes in the bag.') + '</p><ul class="pack">' + L.map(i => '<li><button data-act="opack" data-k="' + i.k + '" aria-pressed="' + got.has(i.k) + '"' + (got.has(i.k) ? ' class="on"' : '') + '><span class="tick">' + (got.has(i.k) ? ic('check') : '') + '</span>' + ic(i.i) + esc(i.t) + '</button></li>').join('') + '</ul>' + (all ? '<p class="ci-ok">' + ic('check') + 'Packed</p>' : '');
};
const oReadyStep = pl => {
  const lv = leaveOf(pl), c = pl.day === today() ? clock() : -1; if (lv == null) return '<p class="ci-p">No set time, so go when it suits the nap.</p>';
  const rows = [[lv - 30, 'Start getting ready', 'shirt'], [lv, 'Out the door', 'house'], [null, 'About ' + driveOf(pl) + ' min in the car', 'car'], [pl.start, 'It starts', 'sparkle']];
  const next = c >= 0 ? rows.find(([m]) => m != null && m > c) : null;
  return '<p class="ci-p">' + (next && c >= 0 ? esc(next[1] + ' ' + inWords(next[0] - c)) + '.' : 'The times, from getting ready to the start.') + '</p><ol class="otl">' + rows.map(([m, w, i]) => '<li class="' + (m != null && c >= 0 && m <= c ? 'past' : m != null && next && m === next[0] ? 'next' : '') + '">' + ic(i) + '<b>' + (m != null ? esc(D.hm(m)) : '') + '</b><span>' + esc(w) + '</span></li>').join('') + '</ol>';
};
const oGoStep = pl => {
  const o = srcOf(pl), park = o.p?.park ?? '';
  let h = '<p class="ci-p">About ' + driveOf(pl) + ' minutes in the car' + (pl.place ? ', to ' + esc(pl.place) : '') + '.</p>';
  if (o.r) h += '<button class="btn gold" data-act="dir" data-id="' + esc(o.r.id) + '">' + ic('map') + 'Directions</button>';
  else if (o.p) h += '<button class="btn gold" data-act="idir" data-id="' + esc(o.p.id) + '">' + ic('map') + 'Directions</button>';
  if (park) h += '<div class="box"><h3>Parking</h3><p>' + esc(park) + '</p></div>';
  return h;
};
const oThereStep = pl => {
  const o = srcOf(pl), k = rateKey(pl), url = o.r?.url || o.p?.url || '', tags = [];
  if (o.r) { const a = aboutOf(o.r), c = crowd(o.r), act = D.actOf(o.r, a); tags.push([D.isOutdoor(o.r, a) ? 'tree' : 'house', D.isOutdoor(o.r, a) ? 'Outdoors' : 'Indoors'], ['people', c.word], ['walk', ACTWORD[act.n]]); }
  else if (o.p) { tags.push([o.p.io === 'out' ? 'tree' : 'house', o.p.io === 'out' ? 'Outdoors' : o.p.io === 'both' ? 'Indoors and out' : 'Indoors']); if (o.p.act) tags.push(['walk', ACTWORD[o.p.act[0]]]); }
  let h = tags.length ? '<div class="tags otags">' + tags.map(([i, w]) => '<span class="tag">' + ic(i) + esc(w) + '</span>').join('') + '</div>' : '';
  if (o.p?.tips?.length) h += '<ul class="otips">' + o.p.tips.slice(0, 2).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>';
  const link = url ? '<button class="linkbtn" data-act="url" data-url="' + esc(url) + '">' + ic('web') + 'Their page</button>' : '';
  const needs = (o.r && (!o.r.free || D.bookOf(o.r, aboutOf(o.r), o.r.src === 'L' ? S.reg[o.r.lid] : null, today(), now()))) || (o.p && o.p.cost && !/^free/i.test(o.p.cost)) || !!pl.conf;
  h += needs ? '<div class="box"><h3>Tickets</h3>' + link + '<label class="field"><span>Confirmation, or a note</span><input id="oconf" type="text" maxlength="120" value="' + esc(pl.conf ?? '') + '"></label><button class="btn glass sm" data-act="oconf">' + ic('check') + 'Save</button></div>' : link;
  if (k) h += '<div class="box"><h3>Notes for next time</h3><label class="field"><span>Parking, the best spot, what to bring</span><textarea id="onote" rows="3" maxlength="500">' + esc(S.notes[k] ?? '') + '</textarea></label><button class="btn glass sm" data-act="onote">' + ic('check') + 'Keep it</button></div>';
  return h;
};
const oAfterStep = pl => {
  if (pl.src === 'invite') return '<p class="ci-p">Have fun.</p><button class="btn gold" data-act="odone" data-p="' + esc(pl.id) + '">' + ic('check') + 'Done</button>';
  if (pl.score != null) return '<p class="ci-ok">' + ic('check') + 'Rated ' + pl.score + ' of 10. The picks learn from it.</p>';
  return '<p class="ci-p">' + (locState() === 'granted' ? 'Once you’ve left, the app asks how it was. Or now:' : 'After you’re back:') + '</p><button class="btn gold" data-act="rateit" data-p="' + esc(pl.id) + '">' + ic('star') + 'Rate it, 1 to 10</button>' + locAsk();
};
const outingModel = () => { const pl = outingNow(); if (!pl) return null; const t = today(), lv = leaveOf(pl); return { t: pl.title, leave: lv == null ? 0 : D.msOf(t, lv), start: pl.start >= 0 ? D.msOf(t, pl.start) : 0, end: D.msOf(t, endOf(pl)) }; };

// "I'VE GOT THIS" (1.14): a plan has an owner, him or her. Her app sees his plans and how far along each is, and can take one
const meOwn = () => ({ id: P?.ready && P.paired() ? P.me().id : 'me', name: P?.ready && P.paired() ? (P.me().name || '') : '' });
const mine = pl => !!pl.own && (pl.own.id === (WEB ? '' : 'me') || (!!P?.ready && P.paired() && pl.own.id === P.me().id));
const ownWord = pl => !pl.own ? '' : mine(pl) ? 'You’ve got this' : (pl.own.name || askName() || (WEB ? 'He' : 'She')) + ' has this';
const needsBook = pl => { const o = srcOf(pl); return !!(o.r && D.bookOf(o.r, aboutOf(o.r), o.r.src === 'L' ? S.reg[o.r.lid] : null, today(), now())); };
const bookedOf = pl => { const o = srcOf(pl); return !!(pl.st?.booked || (o.r && S.book[o.r.id]?.s === 'booked')); };
const progOf = pl => { const L = [['Planned', true]]; if (pl.need ?? needsBook(pl)) L.push(['Booked', bookedOf(pl)]); L.push(['Packed', !!pl.st?.packed], ['Done', !!pl.st?.done]); return L; };
const progLine = pl => '<span class="prog" aria-label="' + esc(progOf(pl).map(([w, on]) => w + (on ? ' yes' : ' not yet')).join(', ')) + '">' + progOf(pl).map(([w, on]) => '<em' + (on ? ' class="on"' : '') + '>' + (on ? ic('check') : '') + w + '</em>').join('') + '</span>';
const ownBox = pl => pl.own ? '<p class="own">' + ic(mine(pl) ? 'check' : 'users') + '<b>' + esc(ownWord(pl)) + '</b>' + (mine(pl) ? '<button class="linkbtn" data-act="claim" data-p="' + esc(pl.id) + '">Hand it back</button>' : '') + '</p>'
  : '<button class="btn glass sm gotit" data-act="claim" data-p="' + esc(pl.id) + '">' + ic('check') + 'I’ve got this</button>';
const ownTag = pl => pl.own ? '<em class="ownt">' + esc(mine(pl) ? 'You' : pl.own.name || askName() || (WEB ? 'Him' : 'Her')) + '</em>' : '';
// small wins: outings this month (done, or their day has passed)
const outingsThisMonth = () => { const t = today(), P0 = D.partsOf(t); return Object.values(S.plans).filter(p => p.src !== 'invite' && (p.st?.done || p.day < t) && D.partsOf(p.day).month === P0.month && D.partsOf(p.day).year === P0.year).length; };
const winsLine = () => { const n = outingsThisMonth(), k = S.checkin.streak ?? 0, L = []; if (n) L.push(n + (n === 1 ? ' outing' : ' outings') + ' this month'); if (k > 1) L.push(k + ' weeks planned in a row'); return L.join(' · '); };

// his phone: the plans to her app, one node each (title, day, time, place, who has it, how far along). No calendar entries go
let planT = 0, sentPlans = {}, plansOff = null;
const planOut = pl => ({ id: pl.id, t: pl.title, day: pl.day, s: pl.start, e: endOf(pl), place: pl.place || '', need: needsBook(pl), b: bookedOf(pl), p: !!pl.st?.packed, d: !!pl.st?.done });
const syncPlans = () => {
  if (WEB || BG || !P?.ready || !P.paired()) return;
  clearTimeout(planT);
  planT = setTimeout(async () => {
    try {
      const t = today(), keep = new Set();
      for (const pl of Object.values(S.plans)) { if (pl.day < t - 2) continue; keep.add(pl.id); const o = planOut(pl), j = JSON.stringify(o); if (sentPlans[pl.id] !== j) { await P.planPut(o); sentPlans[pl.id] = j; } }
      for (const id of Object.keys(sentPlans)) if (!keep.has(id)) { await P.planDrop(id); delete sentPlans[id]; }
    } catch (e) { console.log('plans: ' + e.message); }
  }, 1200);
};
const watchPlans = async () => {
  if (plansOff || !P?.ready || !P.paired()) return;
  try {
    plansOff = await P.plans(m => {
      if (WEB) { S.rplans = Object.values(m).filter(x => x?.id).map(x => ({ id: x.id, title: x.t, day: x.day, start: x.s, end: x.e, place: x.place, need: !!x.need, st: { booked: !!x.b, packed: !!x.p, done: !!x.d }, own: x.own ?? null })); if (!S.open && !S.info && !S.idea) paint(); return; }
      let ch = false;
      for (const x of Object.values(m)) {
        const pl = x?.id && S.plans[x.id];
        if (!pl) { if (x?.id && !sentPlans[x.id]) P.planDrop(x.id).catch(() => {}); continue; }   // gone from his phone
        const o = x.own ?? null; if (JSON.stringify(o) !== JSON.stringify(pl.own ?? null)) { pl.own = o; ch = true; }
      }
      if (ch) { store.set('plans', S.plans); if (S.info === 'outing' || S.open || S.idea) paintSheet(); else paint(); }
    });
  } catch (e) { console.log('plans: ' + e.message); }
  syncPlans();
};
// her app: his plans, the next two weeks, with who has each and how far along it is
const herPlans = () => {
  const t = today(), L = (S.rplans ?? []).filter(p => p.day >= t && p.day <= t + 14 && !p.st.done).sort((a, b) => a.day - b.day || a.start - b.start);
  if (!L.length) return '';
  return '<section class="wkend planned herplans" aria-label="Plans"><div class="wkend-h">' + ic('calendar') + '<h2>Plans</h2><span>' + esc(partner() ? 'From ' + partner() : '') + '</span></div>' + L.map(p => '<div class="hp"><div class="hp-t"><b>' + esc(D.sayDay(p.day, { weekday: 'short', month: 'short', day: 'numeric' }) + (p.start >= 0 ? ' · ' + D.hm(p.start) : '')) + '</b><span>' + esc(p.title) + '</span>' + (p.place ? '<i>' + esc(p.place) + '</i>' : '') + '</div>' + progLine(p) + ownBox(p) + '</div>').join('') + '</section>';
};

// GUIDED TOUR (1.15): floating bubbles that point at each feature (the page dims, the feature stays lit), the first time each screen
// opens. On by default. About turns them off or plays them again; the round "?" shows a screen's tips again. Each tip has its own id,
// so a new feature's tip shows once after an update. To add one: a row here (screen, what it points at, title, words)
const TIPS = [
  // his phone
  { id: 't-strip', s: 'today', q: '.strip', t: 'Two weeks at a glance', x: 'Each day shows its weather. Tap a day to see what’s on then.' },
  // her app (the iPhone web app): his plans and his week, near the top of her Today
  { id: 'h-week', s: 'today', q: '.weeknote', w: 'web', t: 'The week ahead', x: 'His weekly summary lands here.' },
  { id: 'h-plans', s: 'today', q: '.herplans', w: 'web', t: 'His plans', x: 'What’s planned, who’s got it, and how far along it is. “I’ve got this” takes one.' },
  { id: 't-out', s: 'today', q: '.outbar', w: 'his', t: 'Outing day', x: 'On a plan’s day this says when to leave. Tap it for the packing list, the times and directions.' },
  { id: 't-rate', s: 'today', q: '#rate', w: 'his', t: 'How was it?', x: 'Two taps after an outing. Liked places come up more, and favorites come back next year.' },
  { id: 't-off', s: 'today', q: '.offbar', w: 'his', t: 'Her days off', x: 'Nothing is planned on her days off in the next 10 days. This stays, here and on the widget, until you plan one or keep time free on purpose.' },
  { id: 't-ci', s: 'today', q: '.cibar', w: 'his', t: 'Weekly check-in', x: 'About 5 minutes, one step at a time: your week, what to book, this weekend, and a summary to send her.' },
  { id: 't-wk', s: 'today', q: '#wkend', w: 'his', t: 'This weekend', x: '“Plan my Saturday” picks one outing that works around the nap. Or keep it empty, on purpose: a rest weekend counts as planned.' },
  { id: 't-asks', s: 'today', q: '.asks', t: 'Questions between you', x: 'When one of you asks about an event, it waits here until it’s answered.' },
  { id: 't-week', s: 'today', q: '.week', w: 'his', t: 'This week’s picks', x: 'Something to book, something for you and your little one, and a family day out. The round arrow swaps one.' },
  { id: 't-ev', s: 'today', q: '.ev', t: 'Events', x: 'Each card says if it fits the family’s day, how busy and how active it is. Tap one for everything about it.' },
  { id: 't-tabs', s: 'today', q: '#tabs', t: 'Five places', x: 'Today, Explore (every event), Ideas (places to go any day), Plan (what to book) and Saved.' },
  { id: 't-info', s: 'today', q: '.hero [data-act=info]', t: 'About, and these tips', x: 'Pairing, your settings, and these tips: turn them off there, or play them again.' },
  { id: 'e-find', s: 'explore', q: '.search', t: 'Find anything', x: 'Type it your way: “christmas lights”, “drive thru”, “storytime Saturday”. Any order works.' },
  { id: 'e-flags', s: 'explore', q: '#flags', t: 'Narrow it down', x: 'Free, ages 0 to 3, fits your calendar, less crowded, indoors and more. Tap again to undo.' },
  { id: 'i-day', s: 'ideas', q: '.iseg', t: 'Pick a day', x: 'Places that are open and suit that day’s weather and time.' },
  { id: 'i-picks', s: 'ideas', q: '.picks', t: 'The best three', x: 'Ranked for the weather, the hour and a little one. Tap one for hours, prices and tips.' },
  { id: 'p-ci', s: 'plan', q: '.cibar', w: 'his', t: 'The check-in, any time', x: 'It’s here too, even after it’s done for the week.' },
  { id: 'p-book', s: 'plan', q: '.sec.book', t: 'Book ahead', x: 'What needs tickets or a sign-up, by how soon spots run out: red first, then yellow, green and blue.' },
  { id: 's-saved', s: 'saved', q: '.page-top', t: 'Saved', x: 'Everything you starred, on the app or the widget, and your questions to each other.' },
  { id: 'v-plan', s: 'event', q: '.planbox', t: 'Going?', x: '“Plan it” puts it on Today and in the check-in. “I’ve got this” says who’s handling it.' },
  { id: 'v-ask', s: 'event', q: '#askbox', t: 'Ask each other', x: 'A quick question about this event. The answer is Yes, No, or a message.' },
  { id: 'v-acts', s: 'event', q: '.actions', t: 'Save, share, add to the calendar', x: 'And “Page” opens the event’s own website.' },
  { id: 'd-plan', s: 'idea', q: '.planbox', w: 'his', t: 'Going?', x: 'Plan it for a time that works around the nap.' },
  { id: 'c-steps', s: 'checkin', q: '.ci .dots', t: 'One step at a time', x: 'Five short steps. Skip any of them with Next.' },
  { id: 'o-steps', s: 'outing', q: '.out .dots', t: 'Outing day', x: 'Pack, get ready, go, there, after. It opens on the step that fits the time.' },
  { id: 'f-days', s: 'offdays', q: '.offl', w: 'his', t: 'Plan one, or keep it free', x: '“Plan something” picks one outing for that day. “Keep it free” says the day is open on purpose. Either one clears the reminder.' },
  { id: 'r-ten', s: 'rate', q: '.ten', w: 'his', t: 'How was it?', x: '1 to 10, then three quick questions. What you liked comes up more, “busier” or “quieter” moves its crowd estimate, and “not yet for them” keeps it out of the picks for now.' },
  { id: 'a-tips', s: 'about', q: '#tipsbox', t: 'These tips', x: 'Turn them off, or play the whole tour again.' },
];
let tour = null, tourT = 0;
const saveTips = () => store.set('tips', S.tips);
const tipOK = t => !t.w || (t.w === 'web') === WEB;
const screenNow = () => S.info === 'pair' ? null : S.info === 'checkin' ? 'checkin' : S.info === 'outing' ? 'outing' : S.info === 'offdays' ? 'offdays' : S.info === 'rate' ? 'rate' : S.info ? 'about' : S.idea ? 'idea' : S.open ? 'event' : S.tab;
const shown = q => { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 ? e : null; };
const tipsHere = all => { const s = screenNow(); return s ? TIPS.filter(t => t.s === s && tipOK(t) && (all || !S.tips.seen[t.id]) && shown(t.q)) : []; };
const tipsAllowed = () => !BG && !(WEB && !P?.paired());
const maybeTour = () => { if (!S.tips.on || tour || !tipsAllowed()) return; clearTimeout(tourT); tourT = setTimeout(() => { if (tour || !S.tips.on || !tipsAllowed()) return; const L = tipsHere(false); if (L.length) startTour(L); }, 800); };
const startTour = L => { tour = { L, i: 0 }; showTip(); tipQ(); deep(); };   // deep: Android's Back comes to the page while a tip is up
const endTour = () => { tour = null; $('#tour')?.remove(); tipQ(); deep(); };
const showTip = () => {
  if (!tour) return;
  const t = tour.L[tour.i], e = shown(t.q);
  if (!e) { tour.L.splice(tour.i, 1); if (!tour.L.length) endTour(); else { tour.i = Math.min(tour.i, tour.L.length - 1); showTip(); } return; }
  S.tips.seen[t.id] = 1; saveTips();
  if (!e.closest('#tabs')) e.scrollIntoView({ block: 'center' });
  requestAnimationFrame(() => requestAnimationFrame(() => drawTip(t, e)));
};
const drawTip = (t, e) => {
  if (!tour) return;
  const r = e.getBoundingClientRect(), W = innerWidth, H0 = innerHeight, pad = 6;
  const x = Math.max(4, r.left - pad), y = Math.max(4, r.top - pad), w = Math.min(W - 8, r.right + pad) - x, h = Math.min(H0 - 4, r.bottom + pad) - y;
  const below = y + h + 230 < H0 || y < H0 / 2, ax = Math.round(Math.min(W - 44, Math.max(28, x + w / 2)));
  let el = $('#tour');
  if (!el) { el = document.createElement('div'); el.id = 'tour'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); document.body.appendChild(el); }
  el.setAttribute('aria-label', 'Tip: ' + t.t);
  const n = tour.L.length, i = tour.i;
  el.innerHTML = '<div class="tspot" style="left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px"></div>' +
    '<div class="tbub ' + (below ? 'below' : 'above') + '" style="' + (below ? 'top:' + Math.min(H0 - 230, y + h + 14) : 'bottom:' + Math.max(12, H0 - y + 14)) + 'px;--ax:' + ax + 'px">' +
    '<b>' + esc(t.t) + '</b><p>' + esc(t.x) + '</p><div class="tnav"><span>' + (n > 1 ? (i + 1) + ' of ' + n : '') + '</span>' + (i > 0 ? '<button class="btn glass sm" data-act="tback">Back</button>' : '') + '<button class="btn gold sm" data-act="tnext">' + (i < n - 1 ? 'Next' : 'Got it') + '</button></div>' +
    '<div class="tmore"><button data-act="tskip">Skip these</button><button data-act="toff">Turn off tips</button></div></div>';
};
// the round "?" (while tips are on): this screen's tips again
const tipQ = () => {
  const show = S.tips.on && !tour && tipsAllowed() && !!screenNow();
  let b = $('#tipq');
  if (!b) { if (!show) return; b = document.createElement('button'); b.id = 'tipq'; b.dataset.act = 'tipq'; b.setAttribute('aria-label', 'Tips for this screen'); b.textContent = '?'; document.body.appendChild(b); }
  b.hidden = !show;
};
const tipsBox = () => '<div class="box" id="tipsbox"><h3>Tips</h3><div class="kv">Show tips<button class="switch' + (S.tips.on ? ' on' : '') + '" role="switch" aria-checked="' + S.tips.on + '" aria-label="Show tips" data-act="tips"><i></i></button></div><p style="margin:6px 0 0">Bubbles point out each feature the first time a screen opens. The round “?” shows them again.</p><button class="btn glass sm" data-act="treplay" style="margin-top:10px">' + ic('repeat') + 'Play the tour again</button></div>';

// 1.16: COMMITTED PLANS GO INTO HIS CALENDAR (his Google account's main one), and come off again with "Not going after all".
// Plans made before 1.16, or while the calendar couldn't be written to, go in once it can
let askedWrite = false;
const calWrite = () => !WEB && !BG && !!A?.calAdd && A.calWrite?.() === 'granted';
const calWill = () => calWrite() || (!WEB && !BG && !!A?.calAdd && A.calWrite?.() === 'ask');   // 1.18: planning would put it there (after Android asks)
const askCalWrite = () => { if (askedWrite || WEB || BG || !A?.askCalWrite || A.calWrite?.() === 'blocked') return; askedWrite = true; A.askCalWrite(); };
const toCal = p => {
  if (!p || p.cal || WEB || BG || !A?.calAdd || p.day < today()) return;
  if (!calWrite()) { askCalWrite(); return; }
  try {
    const o = srcOf(p), where = o.r ? whereTo(o.r) : o.p ? (IDS.whereOf(o.p, p.day)?.a || o.p.addr || '') : (p.place || '');
    const id = A.calAdd(JSON.stringify({ title: p.title, where, url: o.r?.url || o.p?.url || '', day: p.day, start: p.start >= 0 ? D.msOf(p.day, p.start) : 0, end: p.start >= 0 ? D.msOf(p.day, endOf(p)) : 0, plan: p.id }));
    if (id) { p.cal = id; store.set('plans', S.plans); }
  } catch (e) { console.log('cal: ' + e.message); }
};
const fromCal = p => { if (!p?.cal || WEB || !A?.calDrop) return; try { A.calDrop(String(p.cal)); } catch (e) { console.log('cal: ' + e.message); } p.cal = null; };
const calTried = new Set();   // 1.18: a plan the calendar didn't take is tried once a session, and again when writing is allowed; not at every paint
const calSync = () => { if (WEB || BG || !A?.calAdd || !S.events.length) return; const L = Object.values(S.plans).filter(p => p.day >= today() && !p.cal && !calTried.has(p.id)); if (!L.length) return; if (!calWrite()) { if (S.calState === 'granted') askCalWrite(); return; } for (const p of L) { calTried.add(p.id); toCal(p); } };   // asks on its own only where reading is allowed (Android then grants writing without a question)
const pickPlan = o => ({ ...(o.r ? planOfEvent(o.r) : planOfPlace(o.p, o.day, o.start, o.end)), ...(o.r && o.r.start < 0 ? { start: o.start, end: o.end } : {}), rain: o.backup ? { src: o.backup.r ? 'ev' : 'idea', ref: o.backup.r ? o.backup.r.id : o.backup.p.id, title: o.backup.r ? o.backup.r.title : o.backup.p.n } : null });

// 1.16: HER DAYS OFF, the next 10 days. When none of them has a plan or is kept free on purpose, a nudge (a bar on Today, and beside
// the widget's picks) stays until he plans one or keeps time free. Her work days come from his calendar; without them, weekends and holidays
const OFFWIN = 10;
const knownWork = () => !!S.prefs.shift && !!S.cal;
const offDays = () => { const t = today(), L = []; for (let d = t; d < t + OFFWIN; d++) { const wd = D.partsOf(d).weekday, off = knownWork() ? !isWork(d) : wd === 0 || wd === 6 || !!D.holidayOn(d); if (off && !(d === t && clock() >= 1080)) L.push(d); } return L; };
const keptFree = d => !!S.off[d] || !!S.rest[d] || (D.partsOf(d).weekday === 0 && !!S.rest[d - 1]);
const offNudge = () => { if (WEB) return null; const L = offDays(); return L.length && !L.some(d => plansOn(d).length || keptFree(d)) ? L : null; };
const saveOff = () => store.set('off', S.off);
const offWords = L => L.length > 4 ? L.length + ' days' : L.map(d => D.sayDay(d, { weekday: 'short' })).join(', ');
const offCard = () => { const L = offNudge(); return L ? '<button class="offbar" data-act="offdays">' + ic('calendar') + '<span><b>' + esc('Nothing planned on ' + hers() + ' days off') + '</b><i>' + esc('Next 10 days: ' + offWords(L)) + '</i></span>' + ic('right') + '</button>' : ''; };
const openOffdays = () => { remember(); S.oplan = null; S.info = 'offdays'; S.open = null; S.idea = null; SHEET.hidden = false; document.documentElement.classList.add('locked'); PANEL.innerHTML = offView(); PANEL.scrollTop = 0; deep(); };
const offView = () => {
  const L = offDays(), nudge = offNudge(), sd = d => D.sayDay(d, { weekday: 'short', month: 'short', day: 'numeric' });
  let h = '<div class="info-top"><button class="round" data-act="close" aria-label="Back">' + ic('left') + '</button><h1>' + esc(cap(hers()) + ' days off') + '</h1></div><div class="info-body ci">';
  h += '<p class="ci-p">' + (!L.length ? 'No days off in the next 10 days.' : nudge ? 'Nothing planned yet in the next 10 days. Plan something, or keep a day free on purpose.' : 'The next 10 days.') + (knownWork() ? '' : ' Without her shifts marked, these are the weekends and holidays.') + '</p><ul class="offl">';
  for (const d of L) {
    const pl = plansOn(d);
    h += '<li><b>' + esc(sd(d)) + '</b>';
    if (pl.length) h += '<span class="ok">' + ic('check') + esc(pl.map(p => p.title).join(', ')) + '</span>';
    else if (keptFree(d)) h += '<span class="ok">' + ic('smile') + 'Kept free, on purpose</span>' + (S.off[d] ? '<button class="linkbtn" data-act="ounfree" data-d="' + d + '">Undo</button>' : '');
    else h += '<div class="row"><button class="btn gold sm" data-act="oplan" data-d="' + d + '">' + ic('sparkle') + 'Plan something</button><button class="btn glass sm" data-act="ofree" data-d="' + d + '">' + ic('smile') + 'Keep it free</button></div>' +
      (S.oplan?.day === d ? (S.oplan.none ? '<p class="ci-p">Nothing fits that day. Keep it free, or look in Explore.</p>' : propCard(S.oplan, 'oook', 'oomore')) : '');
    h += '</li>';
  }
  const open = L.filter(d => !plansOn(d).length && !keptFree(d));
  return h + '</ul>' + (open.length > 1 ? '<button class="btn glass" data-act="oallfree">' + ic('smile') + 'Keep them all free</button>' : '') + '</div>';
};
// the widget's date opens Nori (his family calendar); see EventsWidget.nori

// 1.17: HOW WAS IT? ONLY AFTER HE LEAVES. Today's and tomorrow's outings, with their places, go to Android, which looks where the
// phone is from each one's start until 3 hours after its end. Seen there after the start, then away: it asks (a notification, and a
// card on Today). Without location "all the time", nothing is asked. The answers stay on his phone and rank the picks
const outingsOut = () => {
  const t = today();
  return Object.values(S.plans).filter(p => (p.day === t || p.day === t + 1) && p.start >= 0 && p.src !== 'invite' && !p.st?.done && p.score == null && !p.left).map(p => {
    const o = srcOf(p), a = o.r ? whereTo(o.r) : o.p ? (IDS.whereOf(o.p, p.day)?.a || o.p.addr || '') : '';
    const wide = (o.p && ['park', 'nature', 'horse', 'trip'].includes(o.p.c)) || (o.r && D.isOutdoor(o.r, aboutOf(o.r)));
    return { id: p.id, t: p.title, a, r: wide ? 400 : 200, s: D.msOf(p.day, p.start), e: D.msOf(p.day, endOf(p)) };
  }).filter(x => x.a);
};
let leaveSent = '';
const toLeave = () => { if (WEB || BG || !A?.leave) return; try { const j = JSON.stringify(outingsOut()); if (j !== leaveSent) { leaveSent = j; A.leave(j); } } catch (e) { console.log('leave: ' + e.message); } };
const takeLeft = () => { try { const q = JSON.parse(A?.takeLeft?.() ?? 'null'); if (!Array.isArray(q) || !q.length) return; for (const x of q) { const pl = S.plans[x?.p]; if (pl && !pl.left) pl.left = x.at || now(); } store.set('plans', S.plans); } catch (e) { console.log('left: ' + e.message); } };
const locState = () => { try { return A?.locState?.() ?? 'none'; } catch { return 'none'; } };   // granted (all the time), fg (only while open), ask, blocked
const locAsk = () => { const s = locState(); if (s === 'granted' || s === 'none' || S.prefs.locNo) return ''; return '<div class="callout locask">' + ic('pin') + '<div><b>Ask how it went only after you leave</b><span>' + (s === 'fg' ? 'One more step: in the screen that opens, choose “Allow all the time”. ' : '') + 'The app looks where you are only during a planned outing, and only to ask how it was once you’ve left. Your location never leaves the phone.</span><button class="btn glass sm" data-act="locon" style="margin-top:8px">' + (s === 'blocked' ? 'Open settings' : s === 'fg' ? 'Allow all the time' : 'Allow location') + '</button><button class="linkbtn" data-act="locno" style="margin-left:14px">Not now</button></div></div>'; };
const locBox = () => WEB ? '' : '<div class="box"><h3>Location</h3><p style="margin-top:0">' + (locState() === 'granted' ? 'On. Used only during a planned outing, to ask how it went once you’ve left. It never leaves the phone.' : 'Off. With location “all the time”, the app asks how an outing went once you’ve left it, and only then.') + '</p>' + (locState() === 'granted' || locState() === 'none' ? '' : '<button class="btn glass sm" data-act="locon">' + ic('pin') + (locState() === 'blocked' ? 'Open settings' : locState() === 'fg' ? 'Allow all the time' : 'Allow location') + '</button>') + '</div>';

// THE ANSWER: 1 to 10, then three quick questions
const RKID = [['loved', 'Loved it'], ['fine', 'Fine'], ['not', 'Not yet for them']], RBUSY = [['less', 'Quieter'], ['same', 'As expected'], ['more', 'Busier']], RAGAIN = [['yes', 'Yes'], ['maybe', 'Maybe'], ['no', 'No']];
const openRate = id => { const pl = S.plans[id]; if (!pl) return; remember(); S.rate = { id, score: null, kid: null, busy: null, again: null }; S.info = 'rate'; S.open = null; S.idea = null; SHEET.hidden = false; document.documentElement.classList.add('locked'); PANEL.innerHTML = rateView(); PANEL.scrollTop = 0; deep(); };
const segQ = (q, L, k) => '<h3 class="rq">' + esc(q) + '</h3><div class="seg rseg" role="group" aria-label="' + esc(q) + '">' + L.map(([v, w]) => '<button data-act="rpick" data-k="' + k + '" data-v="' + v + '" aria-pressed="' + (S.rate[k] === v) + '"' + (S.rate[k] === v ? ' class="on"' : '') + '>' + w + '</button>').join('') + '</div>';
const rateView = () => {
  const pl = S.rate && S.plans[S.rate.id];
  let h = '<div class="info-top"><button class="round" data-act="close" aria-label="Close">' + ic('x') + '</button><h1>How was it?</h1></div><div class="info-body ci rate">';
  if (!pl) return h + '<p class="ci-p">This outing isn’t planned anymore.</p></div>';
  h += '<p class="out-when">' + esc(pl.title + ' · ' + pickDay(pl.day)) + '</p><h3 class="rq">From 1 to 10</h3><div class="ten" role="group" aria-label="From 1 to 10">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => '<button data-act="rscore" data-v="' + n + '" aria-pressed="' + (S.rate.score === n) + '"' + (S.rate.score === n ? ' class="on"' : '') + '>' + n + '</button>').join('') + '</div><div class="ten-ends"><span>Not good</span><span>Loved it</span></div>';
  if (S.rate.score != null) h += (little() ? segQ('How was it for your little one?', RKID, 'kid') : '') + segQ('How busy was it?', RBUSY, 'busy') + segQ('Go again?', RAGAIN, 'again') + '<button class="btn gold rsave" data-act="rsave">' + ic('check') + 'Save</button>';
  return h + '</div>';
};
const rateSave = () => {
  const r = S.rate, pl = r && S.plans[r.id]; if (!pl || r.score == null) return;
  const k = rateKey(pl);
  if (k) { const h = S.history[k] ?? {}; S.history[k] = { ...h, score: r.score, liked: r.score >= 7, kid: r.kid ?? h.kid ?? null, busy: r.busy ?? h.busy ?? null, again: r.again === 'yes' ? true : r.again === 'no' ? false : h.again ?? null, at: pl.day, title: pl.title, n: (h.n ?? 0) + 1 }; store.set('history', S.history); crowds.clear(); }
  pl.score = r.score; pl.rated = r.score >= 7 ? 1 : 0; pl.again = r.again === 'yes' ? true : r.again === 'no' ? false : pl.again; pl.st = { ...pl.st, done: true }; savePlans();
};
// what he's told the app ranks the picks: his 1 to 10 (7 and up is liked), "no" to going again, and "not yet for them" (half a year)
const taste = k => { const h = S.history?.[k]; if (!h) return 0; if (h.kid === 'not' && little() && today() - (h.at ?? 0) < 180) return -100; return h.score != null ? (h.score - 5) * 3 - (h.again === false ? 10 : 0) : h.liked ? 12 : h.liked === false ? -10 : 0; };

// HIS PHONE, PAIRED: it hands the events and what fits the family to her app. No calendar entries go: only each event's fit and her work days.
let shareT = 0, sharedJ = '';
const feedOf = () => {
  const t = today(), fit = {};
  for (const r of S.events) if (r.day >= t && !r.deal) { const f = D.fitOf(r, S.cal); if (f.s === 'iffy' || f.s === 'out' || f.s === 'clash') fit[r.id] = { s: f.s, ...(f.w ? { w: f.w } : {}), ...(f.why ? { why: f.why } : {}) }; }
  return { v: 1, at: S.at, name: P.name(), events: S.events.filter(r => r.day >= t), week: S.week ?? null, about: S.about, reg: S.reg, places: S.places, wins: S.wins, kid: S.prefs.kid ?? null, hist: S.hist, fit, cal: S.cal ? { from: S.cal.from, to: S.cal.to, at: S.cal.at, work: S.cal.work } : null };
};
const shareNow = async () => { if (WEB || !P?.ready || !P.paired()) return; const f = feedOf(), j = JSON.stringify({ ...f, at: 0 }); if (j === sharedJ) return; await P.publish(f); sharedJ = j; };
const share = () => { if (WEB || BG) return; clearTimeout(shareT); shareT = setTimeout(() => shareNow().catch(e => console.log('share: ' + e.message)), 1500); };

// HER APP: the events, and what fits the family, come from his phone (an iPhone web app can't read the event sites or his calendar)
let feedOff = null;
const startFeed = async () => {
  if (!WEB || feedOff || !P?.ready || !P.paired()) return;
  try { feedOff = await P.listen((f, at) => applyFeed(f, at)); } catch (e) { S.err = 'Couldn’t reach the shared events (' + e.message + ').'; paint(); }
};
const applyFeed = (f, at) => {
  const t = today();
  S.events = (f.events ?? []).filter(r => r.day >= t); S.about = f.about ?? {}; S.reg = f.reg ?? {}; if (f.places) S.places = f.places;
  if (f.wins) S.wins = f.wins; S.feedFit = f.fit ?? {}; S.week = f.week ?? null; if (f.kid) S.prefs.kid = f.kid; if (f.hist) S.hist = f.hist;
  S.cal = f.cal ? { from: f.cal.from, to: f.cal.to, at: f.cal.at, work: f.cal.work ?? {}, busy: [], win: S.wins, n: 0, guess: null } : null;
  S.calState = S.cal ? 'shared' : 'none'; S.at = f.at || now(); S.feedAt = at || now(); S.partner = f.name || S.partner || '';
  S.loading = false; S.err = '';
  for (const id in S.saved) { const r = S.events.find(x => x.id === id); if (r) S.saved[id] = r; }
  fresh(); save(); store.set('saved', S.saved); store.set('feedMeta', { partner: S.partner, week: S.week, at: S.feedAt, fit: S.feedFit, cal: S.cal, wins: S.wins, kid: S.prefs.kid ?? null, hist: S.hist });
  if (!S.open && !S.info && !S.idea) paint();
};
const webRefresh = async () => {
  S.loading = !S.events.length; S.err = ''; paint();
  try { S.wx = D.weatherOf(JSON.parse(await get(D.WX))); S.wxAt = now(); store.set('wx', S.wx); store.set('wxAt', S.wxAt); } catch (e) { console.log('weather: ' + e.message); }
  S.loading = false; await startFeed(); paint();
};
if (WEB) {
  const fm = store.get('feedMeta', null);
  if (fm) { S.partner = fm.partner || ''; S.week = fm.week ?? null; S.feedAt = fm.at; S.feedFit = fm.fit ?? {}; S.cal = fm.cal; S.calState = fm.cal ? 'shared' : 'none'; if (fm.wins) S.wins = fm.wins; if (fm.kid) S.prefs.kid = fm.kid; if (fm.hist) S.hist = fm.hist; }
  const fit0 = D.fitOf;
  D.fitOf = (r, cal) => S.feedFit?.[r.id] ?? (S.cal && r.day >= S.cal.from && r.day <= S.cal.to ? { s: 'open' } : fit0(r, null));
}
const webShareBox = () => '<div class="box"><h3>Shared from ' + esc(partner() || 'the other phone') + '</h3><p style="margin-top:0">The events, what fits the family and your work days come from ' + esc(theirs()) + ' phone each time it opens the app' + (S.feedAt ? ', last on ' + esc(new Date(S.feedAt).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' })) : '') + '. Nothing from either calendar is shared, only what fits.</p></div>';
// her app before it is paired: what it is, how to put it on the Home Screen, then the pairing
const standalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const webWelcome = () => '<div class="welcome"><div class="welcome-ic">' + ic('calendar') + '</div><h1>Family Events</h1><p>Lexington family events, the weather, and what fits the family, shared from your partner’s phone.</p>' +
  (standalone() ? '' : '<div class="callout">' + ic('share') + '<div><b>Put it on your Home Screen first</b><span>In Safari, tap the Share button, then <strong>Add to Home Screen</strong>. It opens full screen, like an app, and that’s how notifications will reach you.</span></div></div>') +
  pairBox() + '</div>';

const infoView = () => {
  const ago = ms => { if (!ms) return 'Not yet'; const m = Math.round((now() - ms) / 60000); return m < 1 ? 'Just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' hr ago' : Math.round(m / 1440) + ' days ago'; };
  const v = A?.version?.() ?? 'web';
  return '<div class="info-top"><button class="round" data-act="close" aria-label="Back">' + ic('left') + '</button><h1>About</h1></div><div class="info-body">' + pairBox() +
    '<div class="box"><h3>Updated</h3><div class="kv">Events<span>' + ago(S.at) + '</span></div><div class="kv">Forecast<span>' + ago(S.wxAt) + '</span></div><div class="kv">Events kept<span>' + S.events.length + ', six weeks ahead</span></div><div class="row"><button class="btn gold" data-act="refresh">' + ic('refresh', S.loading ? 'spin' : '') + 'Refresh now</button></div></div>' +
    (WEB ? webShareBox() : (
    '<div class="box"><h3>Your calendar</h3><p style="margin-top:0">' + (S.calState === 'granted' ? 'Connected: ' + (S.cal ? S.cal.n + ' entries read for the next six weeks. Events marked “free” in your calendar don’t block anything.' : 'reading…') : 'Not connected. With it, events that clash with your plans move to their own section.') + ' Your calendar never leaves the phone.' + (calWrite() && A.calName?.() ? ' Plans you commit to go into ' + esc(A.calName()) + '.' : '') + '</p>' +
    (S.calState === 'granted' ? '' : '<div class="row">' + (S.calState === 'blocked' ? '<button class="btn glass" data-act="settings">Open app settings</button>' : '<button class="btn gold" data-act="askcal">Allow calendar</button>') + '</div>') + '</div>' +
    (S.calState !== 'granted' ? '' : '<div class="box"><h3>Her work days</h3>' + (S.prefs.shift
      ? '<p style="margin-top:0">' + esc('Entries that start with “' + S.prefs.shift + '” mark ' + hers() + ' work days (' + Object.keys(S.cal?.work ?? {}).length + ' in the next six weeks). On those days, family events from ' + D.span(D.WIN[0], D.WIN[1]) + ' are iffy; earlier ones are during her shift, later ones too close to bedtime.') + '</p><div class="row"><button class="btn glass" data-act="shiftoff">Stop marking work days</button></div>'
      : '<p style="margin-top:0">' + (S.prefs.shift === '' ? 'Not marked. ' : '') + 'The app can mark her work days from her shift entries in your calendar.</p><div class="row"><button class="btn gold" data-act="shiftfind">Look for her shifts</button></div>') + '</div>'))) +
    '<div class="box"><h3>Units</h3><div class="row" style="margin-top:0"><button class="btn ' + (S.prefs.unit === 'F' ? 'gold' : 'glass') + '" data-act="unit" data-u="F">°F</button><button class="btn ' + (S.prefs.unit === 'C' ? 'gold' : 'glass') + '" data-act="unit" data-u="C">°C</button></div></div>' +
    '<div class="box"><h3>Where it comes from</h3><div class="kv">Events<span>Lex Fun 4 Kids, Lexington Public Library</span></div><div class="kv">Forecast<span>Open-Meteo</span></div><div class="kv">Places<span>Wikipedia</span></div><div class="kv">Ideas<span>Each place’s own site, checked December 2026</span></div><div class="kv">School days<span>Fayette County Public Schools 2026–27</span></div><p>School breaks follow the district’s published calendar. Snow days can move the end of the year.</p></div>' +
    '<div class="box"><h3>The crowd estimate</h3><p style="margin-top:0">These events don’t publish attendance, so the gauge adds up what usually moves crowds: weekends and the hour, school breaks and holidays, the weather, free entry, sign-up limits, and whether an event runs once or on many days. Each event shows its reasons.</p></div>' +
    locBox() + tipsBox() + '<div class="box"><h3>App</h3><div class="kv">Version<span>' + esc(v) + '</span></div><div class="kv">Made for<span>Lexington, Kentucky</span></div></div></div>';
};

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
    days.push({ d, hol: D.holidayOn(d) ?? '', school: sch.known && sch.out && !sch.weekend ? sch.name : '', x: x ? { hi: x.hi, lo: x.lo, g: st?.glyph ?? D.skyOf(x.code), long: st?.long ?? '', short: st?.short ?? '', set: x.set } : null,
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
  return { v: 2, week, at: now(), data: S.at, unit: S.prefs.unit, cal: !!S.cal, now: S.wx?.now ? { t: S.wx.now.t, g: D.skyOf(S.wx.now.code), light: S.wx.now.light, at: S.wxAt ?? 0 } : null, days, up, tips: widgetTips(), out: outingModel(), off: (L => L ? { n: L.length, w: hers() } : null)(offNudge()) };
};
let wt, sent = ''; const toWidget = () => { if (!A?.widget || BG) return; clearTimeout(wt); wt = setTimeout(() => { try { const m = widgetModel(), at = m.at; delete m.at; const j = JSON.stringify(m); if (j !== sent || now() - wAt > 30 * 60000) { sent = j; wAt = now(); m.at = at; A.widget(JSON.stringify(m)); } } catch (e) { console.log('widget: ' + e.message); } }, 800); };
let wAt = 0;

// PAINTING
const tabs = () => { const n = Object.values(S.saved).filter(r => r.day >= today()).length; $('#tabs').innerHTML = [['today', 'Today'], ['explore', 'Explore'], ['ideas', 'Ideas'], ['plan', 'Plan'], ['saved', 'Saved']].map(([k, l]) => '<button class="tab' + (S.tab === k ? ' on' : '') + '" data-act="tab" data-tab="' + k + '" aria-current="' + (S.tab === k ? 'page' : 'false') + '"><span class="ind">' + ic(k) + '</span>' + l + (k === 'saved' && n ? '<span class="bn">' + n + '</span>' : '') + '</button>').join(''); };
const paint = () => {
  if (BG) return;
  toWidget(); toNudges(); syncPlans(); calSync(); toLeave();
  const y = scrollY, stripX = $('.strip')?.scrollLeft ?? 0;
  if (S.tab === 'explore') exploreView();
  else { const px = $('.picks')?.scrollLeft ?? 0, cx = [...document.querySelectorAll('.ichips .chips')].map(e => e.scrollLeft); icrowds.clear();
    VIEW.innerHTML = S.tab === 'saved' ? savedView() : S.tab === 'ideas' ? ideasView() : S.tab === 'plan' ? planView() : todayView(); const st = $('.strip'); if (st) st.scrollLeft = stripX;
    const pk = $('.picks'); if (pk) pk.scrollLeft = px; document.querySelectorAll('.ichips .chips').forEach((e, i) => { e.scrollLeft = cx[i] ?? 0; }); }
  if (S.tab !== 'explore' || !document.activeElement || document.activeElement.id !== 'q') scrollTo(0, y);
  tabs();
  if (S.open || S.info || S.idea) paintSheet();
  deep();
};
const paintSheet = () => { if (S.info === 'pair') return; const y = PANEL.scrollTop; PANEL.innerHTML = S.info === 'checkin' ? checkinView() : S.info === 'outing' ? outingView() : S.info === 'offdays' ? offView() : S.info === 'rate' ? rateView() : S.info ? infoView() : S.idea ? ideaSheet(S.idea) : sheetView(S.open); PANEL.scrollTop = y; };
const deep = () => { try { A?.deep(!!(tour || H.length || S.open || S.info || S.idea || S.tab !== 'today' || (S.sel != null && S.sel !== today()))); } catch {} };
// BACK: the pages he went through, newest last. Back returns to the one before, scrolled where he left it. Today is the start:
// the last page before the app closes, and its tab starts the trail over
const H = [];
const here = () => ({ tab: S.tab, sel: S.sel, open: S.open, idea: S.idea, info: S.info, fromIdea: S.fromIdea, y: scrollY, py: SHEET.hidden ? 0 : PANEL.scrollTop });
const remember = () => { H.push(here()); if (H.length > 40) H.shift(); };
const restore = p => {
  const moved = S.tab !== p.tab;
  S.tab = p.tab; S.sel = p.sel; history.replaceState(null, '', '#' + S.tab);
  S.open = null; S.info = false; S.idea = null; S.fromIdea = null;
  if (p.open && find(p.open)) { S.open = p.open; S.fromIdea = p.fromIdea; } else if (p.idea && ideaById(p.idea)) S.idea = p.idea; else if (p.info) S.info = p.info === 'pair' ? true : p.info;
  const sheet = !!(S.open || S.idea || S.info);
  SHEET.hidden = !sheet; document.documentElement.classList.toggle('locked', sheet); if (!sheet) PANEL.innerHTML = '';
  if (moved) VIEW.innerHTML = '';
  paint(); scrollTo(0, p.y); if (sheet) PANEL.scrollTop = p.py;
};
const openIdea = id => { if (!ideaById(id)) return; S.idea = id; S.open = null; S.info = false; SHEET.hidden = false; document.documentElement.classList.add('locked'); PANEL.innerHTML = ideaSheet(id); PANEL.scrollTop = 0; deep(); };
const openSheet = id => {
  const r = find(id); if (!r) return;
  S.open = id; S.info = false; S.idea = null; SHEET.hidden = false; document.documentElement.classList.add('locked'); PANEL.innerHTML = sheetView(id); PANEL.scrollTop = 0; deep(); if (P?.ready && P.paired()) askSeen(id);
  if (!WEB && r.src === 'K' && !r.deal && !(now() - (aboutOf(r)?.at ?? 0) < 7 * DAYMS)) detailsFor(r).then(() => { store.set('about', S.about); delete S.failed[id]; if (S.open === id) paintSheet(); }).catch(e => { console.log('details: ' + e.message); S.failed[id] = true; if (S.open === id) paintSheet(); });
};
const openInfo = () => { S.info = true; S.open = null; S.idea = null; S.fromIdea = null; SHEET.hidden = false; document.documentElement.classList.add('locked'); PANEL.innerHTML = infoView(); PANEL.scrollTop = 0; deep(); };
const closeSheet = () => {
  const backTo = S.open && S.fromIdea; S.open = null; S.info = false; S.idea = null; S.fromIdea = null;
  if (backTo) { openIdea(backTo); return; }   // an event opened from a place goes back to the place
  SHEET.hidden = true; PANEL.innerHTML = ''; document.documentElement.classList.remove('locked'); paint();
};
const settle = () => { VIEW.classList.add('anim'); setTimeout(() => VIEW.classList.remove('anim'), 450); };   // cards rise in only when the view changes
const go = tab => { if (S.tab === tab) { scrollTo({ top: 0, behavior: 'smooth' }); return; } S.tab = tab; history.replaceState(null, '', '#' + tab); VIEW.innerHTML = ''; settle(); paint(); scrollTo(0, 0); };
const back = () => {
  if (tour) { endTour(); return true; }   // 1.15: Back closes a tip first
  P?.stop();   // the pairing camera, if it is on
  if (H.length) { restore(H.pop()); return true; }
  // nothing remembered (the app opened from the widget, say): close what is open, then Today, then out
  if (S.open || S.info || S.idea) { closeSheet(); return true; }
  if (S.tab !== 'today') { go('today'); return true; }
  if (S.sel != null && S.sel !== today()) { S.sel = null; paint(); scrollTo(0, 0); return true; }
  return false;
};
let tt; const toast = msg => { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), 2200); };

// TAPS
const find = id => S.events.find(x => x.id === id) ?? S.saved[id] ?? askOf(id)?.ev ?? null;
const ACTS = {
  tab: b => { const to = b.dataset.tab; if (to !== S.tab) { if (to === 'today') H.length = 0; else remember(); } go(to); },
  // hopping from day to day is one step: back returns to where the hopping started
  day: b => { const d = +b.dataset.d === today() ? null : +b.dataset.d; if (d === S.sel) return; if (S.sel == null) remember(); S.sel = d; S.mode = null; settle(); paint(); $('.tile.on')?.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' }); },
  open: b => { remember(); openSheet(b.dataset.id); },
  close: () => back(),
  bsort: b => { S.prefs.bsort = b.dataset.v; store.set('prefs', S.prefs); paint(); },
  checkin: () => openCheckin(0),
  cinext: () => { S.ci.step = Math.min(CISTEPS.length - 1, S.ci.step + 1); S.ci.inv = false; paintSheet(); PANEL.scrollTop = 0; },
  ciback: () => { S.ci.step = Math.max(0, S.ci.step - 1); S.ci.inv = false; paintSheet(); PANEL.scrollTop = 0; },
  cienergy: b => { S.ci.energy = b.dataset.v; S.wkplan = null; if (weekendOf(satOf(today())).s === 'open') planWeekend(); paint(); },
  wkplan: () => { planWeekend(); paint(); },
  wkmore: () => { if (S.wkplan && !S.wkplan.none) S.wkplan.skip = [...(S.wkplan.skip ?? []), S.wkplan.key]; planWeekend(); paint(); },
  wkok: () => { const o = S.wkplan; if (!o || o.none) return; addPlan({ ...(o.r ? planOfEvent(o.r) : planOfPlace(o.p, o.day, o.start, o.end)), ...(o.r && o.r.start < 0 ? { start: o.start, end: o.end } : {}), rain: o.backup ? { src: o.backup.r ? 'ev' : 'idea', ref: o.backup.r ? o.backup.r.id : o.backup.p.id, title: o.backup.r ? o.backup.r.title : o.backup.p.n } : null }); S.wkplan = null; toast('Planned for ' + pickDay(o.day)); paint(); },
  wkrest: () => { S.rest[satOf(today())] = { at: now() }; S.wkplan = null; savePlans(); toast('Rest weekend, on purpose'); paint(); },
  wkunrest: () => { delete S.rest[satOf(today())]; savePlans(); paint(); },
  plan: b => { const r = find(b.dataset.id); if (!r) return; addPlan(planOfEvent(r)); toast('Planned for ' + pickDay(r.day)); paint(); },
  planidea: b => { const p = ideaById(b.dataset.id), d = +b.dataset.d, slot = SLOTS().find(([a]) => d > today() || a > clock() + 30); if (!p || !slot) return; addPlan(planOfPlace(p, d, slot[0], slot[1])); toast('Planned for ' + pickDay(d)); paint(); },
  unplan: b => { fromCal(S.plans[b.dataset.p]); delete S.plans[b.dataset.p]; savePlans(); toast('Taken off the plan'); paint(); },
  outing: b => openOuting(b.dataset.p),
  onext: () => { if (!S.out) return; S.out.step = Math.min(OSTEPS.length - 1, S.out.step + 1); paintSheet(); PANEL.scrollTop = 0; },
  oback: () => { if (!S.out) return; S.out.step = Math.max(0, S.out.step - 1); paintSheet(); PANEL.scrollTop = 0; },
  opack: b => { const pl = S.plans[S.out?.id]; if (!pl) return; const k = b.dataset.k, got = pl.pack ?? []; pl.pack = got.includes(k) ? got.filter(x => x !== k) : [...got, k]; pl.st = { ...pl.st, packed: packOf(pl).every(i => pl.pack.includes(i.k)) }; savePlans(); paintSheet(); },
  oconf: () => { const pl = S.plans[S.out?.id]; if (!pl) return; pl.conf = ($('#oconf')?.value ?? '').trim().slice(0, 120); savePlans(); toast('Saved'); },
  onote: () => { const pl = S.plans[S.out?.id], k = pl && rateKey(pl); if (!k) return; const v = ($('#onote')?.value ?? '').trim().slice(0, 500); if (v) S.notes[k] = v; else delete S.notes[k]; store.set('notes', S.notes); toast('Kept for next time'); },
  orate: b => { const pl = S.plans[b.dataset.p]; if (!pl) return; rate(pl, b.dataset.v === '1'); toast(b.dataset.v === '1' ? 'Glad it was good' : 'Noted'); paint(); },
  oagain: b => { const pl = S.plans[b.dataset.p]; if (!pl) return; again(pl, b.dataset.v === '1'); toast(b.dataset.v === '1' ? 'It’ll come back around' : 'Noted'); paint(); },
  odone: b => { const pl = S.plans[b.dataset.p]; if (!pl) return; pl.st = { ...pl.st, done: true }; savePlans(); closeSheet(); },
  oswitch: b => { const pl = S.plans[b.dataset.p], bk = pl?.rain; if (!bk) return; const r = bk.src === 'ev' ? find(bk.ref) : null, p = bk.src === 'idea' ? ideaById(bk.ref) : null; if (!r && !p) { toast('The backup isn’t listed anymore'); return; } fromCal(pl); delete S.plans[pl.id]; const np = r ? planOfEvent(r) : planOfPlace(p, pl.day, pl.start, pl.end); addPlan(np); if (S.out?.id === pl.id) S.out.id = np.id; toast('Switched to ' + np.title); paint(); },
  claim: b => { const id = b.dataset.p, pl = WEB ? S.rplans?.find(x => x.id === id) : S.plans[id]; if (!pl) return; const own = pl.own && mine(pl) ? null : meOwn(); pl.own = own; if (!WEB) store.set('plans', S.plans); if (P?.ready && P.paired()) P.claim(id, own).catch(e => toast('Couldn’t share it just now')); toast(own ? 'You’ve got this' : 'Handed back'); if (S.open || S.idea || S.info) paintSheet(); paint(); },
  tnext: () => { if (!tour) return; if (tour.i < tour.L.length - 1) { tour.i++; showTip(); } else endTour(); },
  tback: () => { if (!tour || !tour.i) return; tour.i--; showTip(); },
  tskip: () => { if (!tour) return; const s = screenNow(); for (const t of TIPS) if (t.s === s) S.tips.seen[t.id] = 1; saveTips(); endTour(); },
  toff: () => { S.tips.on = false; saveTips(); endTour(); toast('Tips are off. About turns them back on'); if (!SHEET.hidden) paintSheet(); },
  tipq: () => { const L = tipsHere(true); if (L.length) startTour(L); else toast('No tips for this screen'); },
  tips: () => { S.tips.on = !S.tips.on; saveTips(); paintSheet(); tipQ(); },
  treplay: () => { S.tips = { on: true, seen: {} }; saveTips(); H.length = 0; closeSheet(); if (S.tab !== 'today') go('today'); scrollTo(0, 0); maybeTour(); },
  offdays: () => openOffdays(),
  oplan: b => { const d = +b.dataset.d, pick = planMyDay(d, 'ok', []); S.oplan = pick ? { ...pick, day: d, skip: [] } : { none: true, day: d, skip: [] }; paintSheet(); },
  oomore: () => { const o = S.oplan; if (!o) return; const skip = [...(o.skip ?? []), o.key].filter(Boolean), pick = planMyDay(o.day, 'ok', skip); S.oplan = pick ? { ...pick, day: o.day, skip } : { none: true, day: o.day, skip }; paintSheet(); },
  oook: () => { const o = S.oplan; if (!o || o.none) return; addPlan(pickPlan(o)); S.oplan = null; toast('Planned for ' + pickDay(o.day)); paintSheet(); paint(); },
  ofree: b => { S.off[+b.dataset.d] = { at: now() }; saveOff(); S.oplan = null; toast('Kept free, on purpose'); paintSheet(); paint(); },
  ounfree: b => { delete S.off[+b.dataset.d]; saveOff(); paintSheet(); paint(); },
  oallfree: () => { for (const d of offDays()) if (!plansOn(d).length && !keptFree(d)) S.off[d] = { at: now() }; saveOff(); S.oplan = null; toast('Kept free, on purpose'); paintSheet(); paint(); },
  rscore: b => { if (!S.rate) return; S.rate.score = +b.dataset.v; paintSheet(); },
  rpick: b => { if (!S.rate) return; const k = b.dataset.k; S.rate[k] = S.rate[k] === b.dataset.v ? null : b.dataset.v; paintSheet(); },
  rsave: () => { rateSave(); toast('Saved. The picks learn from it'); closeSheet(); },
  rateit: b => openRate(b.dataset.p),
  rateno: b => { const pl = S.plans[b.dataset.p]; if (!pl) return; pl.st = { ...pl.st, done: true }; pl.skipRate = true; savePlans(); paint(); },
  locon: () => A?.askLoc?.(), locno: () => { S.prefs.locNo = true; store.set('prefs', S.prefs); toast('About → Location turns it on later'); paint(); },
  ciinv: () => { S.ci.inv = true; paintSheet(); },
  ciinvadd: () => { const w = ($('#invw')?.value ?? '').trim(), d = dayOfInput($('#invd')?.value), tm = /^(\d{2}):(\d{2})$/.exec($('#invt')?.value ?? ''), r = dayOfInput($('#invr')?.value); if (!w || d == null) { toast('Add what it is and the day'); return; } const st = tm ? +tm[1] * 60 + +tm[2] : -1; addPlan({ id: planIdOf('invite', w.toLowerCase().replace(/\W+/g, '-').slice(0, 40), d), src: 'invite', ref: null, day: d, start: st, end: st < 0 ? -1 : st + 120, title: w, place: '', ...(r != null ? { rsvp: r } : {}) }); S.ci.inv = false; toast('Added'); paint(); },
  cifav: () => { S.prefs.herfav = ($('#herfav')?.value ?? '').split(',').map(x => x.trim()).filter(Boolean).slice(0, 12); store.set('prefs', S.prefs); S.ci.favEdit = false; paintSheet(); },
  cifavedit: () => { S.ci.favEdit = true; paintSheet(); },
  ciherplan: () => { const s = forHer(); if (!s) return; if (s.r) addPlan(planOfEvent(s.r)); else { const slot = SLOTS()[0]; addPlan(planOfPlace(s.p, s.d, slot[0], slot[1])); } toast('Planned'); paint(); },
  cisend: () => { if (!WEB && P?.ready && P.paired()) { S.week = { at: now(), wk: ciWeek(), text: weekSummary() }; store.set('week', S.week); share(); toast('Sent to ' + hers() + ' app'); paint(); } else shareOut('The week ahead', weekSummary()); },
  cidone: () => finishCheckin(),
  notifyon: () => { A?.askNotify?.(); },
  pairshow: () => openPair('show'),
  ask: async b => { const r = find(b.dataset.id); if (!r) return; S.askEdit = null; try { await P.ask(r); toast('Asked ' + (askName() || 'them')); } catch (e) { toast('Couldn’t ask (' + e.message + ')'); } },
  ayes: b => answer(b.dataset.id, 'yes'), ano: b => answer(b.dataset.id, 'no'),
  amsg: b => { S.askMsg = b.dataset.id; const r = find(b.dataset.id), x = $('#askbox'); if (r && x) { x.outerHTML = askBox(r); $('#askmsg')?.focus(); } },
  asend: b => { const t = ($('#askmsg')?.value ?? '').trim(); if (!t) { $('#askmsg')?.focus(); return; } $('#askmsg')?.blur(); answer(b.dataset.id, 'said', t); },
  achange: b => { S.askEdit = b.dataset.id; S.askMsg = null; const r = find(b.dataset.id), x = $('#askbox'); if (r && x) x.outerHTML = askBox(r); },
  adrop: async b => { try { await P.drop(b.dataset.id); toast('Taken back'); } catch (e) { toast('Couldn’t take it back (' + e.message + ')'); } },
  pairscan: () => openPair('scan'),
  unpair: async () => { await P.leave(); memberOff?.(); memberOff = null; S.members = {}; asksOff?.(); asksOff = null; S.asks = {}; plansOff?.(); plansOff = null; sentPlans = {}; S.rplans = null; if (WEB) { feedOff?.(); feedOff = null; } else sharedJ = ''; toast('Unpaired'); if (S.info) PANEL.innerHTML = infoView(); else paint(); },
  info: () => { remember(); openInfo(); },
  save: b => { const r = find(b.dataset.id); if (!r) return; if (S.saved[r.id]) { delete S.saved[r.id]; toast('Removed from Saved'); } else { S.saved[r.id] = r; toast('Saved'); } store.set('saved', S.saved); paint(); },
  fold: b => { S.fold[b.dataset.k] = !S.fold[b.dataset.k]; paint(); },
  refresh: () => refresh(),
  unit: b => { S.prefs.unit = b.dataset.u || (S.prefs.unit === 'C' ? 'F' : 'C'); store.set('prefs', S.prefs); paint(); },
  askcal: () => { if (S.calState === 'blocked') A?.settings(); else A?.askCalendar(); },
  nocal: () => { S.prefs.calCard = false; store.set('prefs', S.prefs); paint(); toast('You can connect it later under About'); },
  // her shifts: which entries they are lives in the phone's settings only
  booked: b => { const r = find(b.dataset.id); if (!r) return; S.book[D.seriesOf(r)] = { s: 'booked', id: r.id, r, at: now() }; store.set('book', S.book); const pid = planIdOf('ev', r.id, r.day); if (S.plans[pid]) { S.plans[pid].st = { ...S.plans[pid].st, booked: true }; savePlans(); toCal(S.plans[pid]); } else addPlan({ ...planOfEvent(r), st: { booked: true, packed: false, done: false } }); paint(); toast('Marked booked, and planned'); },   // 1.16: booked is a plan, and goes on his calendar
  remind: b => { const r = find(b.dataset.id), o = r && S.reg[r.lid]?.opens; if (!o) return; calAdd({ title: 'Sign-up opens: ' + r.title, begin: o, end: o + 15 * 60000, allDay: false, where: '', about: r.url }); },
  bskip: b => { S.book[b.dataset.k] = { s: 'skip', at: now() }; store.set('book', S.book); paint(); toast('Skipped'); },
  bunskip: () => { for (const k in S.book) if (S.book[k].s === 'skip') delete S.book[k]; store.set('book', S.book); paint(); },
  bunmark: b => { delete S.book[b.dataset.k]; store.set('book', S.book); paint(); },
  schedok: () => { delete S.prefs.newSched; store.set('prefs', S.prefs); paint(); },
  askoff: () => { const L = askOff(); if (L.length) shareOut('Days to ask off', 'Days to ask off, for things to book:\n' + L.map(o => shortDay(o.r.day) + ': ' + o.r.title).join('\n')); },
  wnext: b => { const s = wkState(); s.skip[b.dataset.slot].push(b.dataset.key); store.set('wk', s); paint(); },
  wagain: b => { const s = wkState(); s.skip[b.dataset.slot] = []; store.set('wk', s); paint(); },
  wplace: b => { remember(); S.iday = +b.dataset.d; openIdea(b.dataset.id); },
  mode: b => { S.mode = { d: S.sel ?? today(), m: b.dataset.m }; paint(); },
  kday: b => { const w = +b.dataset.w; S.kd.has(w) ? S.kd.delete(w) : S.kd.add(w); b.classList.toggle('on', S.kd.has(w)); b.setAttribute('aria-pressed', S.kd.has(w)); },
  kidsave: () => { const v = id => $('#' + id)?.value ?? ''; S.prefs.kid = { name: v('kname').trim().slice(0, 24), born: v('kyear') + '-' + v('kmon'), care: { days: [...(S.kd ?? [])].sort(), from: +v('kfrom') || 480, to: +v('kto') || 1020 } }; store.set('prefs', S.prefs); S.kidEdit = false; S.kd = null; paint(); toast('Saved on this phone'); },
  kidedit: () => { S.kidEdit = true; S.kd = null; paint(); },
  kidcancel: () => { S.kidEdit = false; S.kd = null; paint(); },
  adjust: b => { const d = +b.dataset.d; S.adjust = S.adjust === d ? null : d; paint(); },
  wreset: b => { const d = +b.dataset.d; setWin(d, D.WIN[0], D.WIN[1]); paint(); },
  shiftyes: () => { const g = S.cal?.guess; if (!g) return; S.prefs.shift = g.key; store.set('prefs', S.prefs); readCalendar().then(() => { fresh(); paint(); toast(cap(hers()) + ' work days are marked'); }); },
  shiftno: () => { S.prefs.shift = ''; store.set('prefs', S.prefs); if (S.cal) S.cal.guess = null; paint(); toast('You can turn it on later under About'); },
  shiftoff: () => { S.prefs.shift = ''; store.set('prefs', S.prefs); readCalendar().then(() => { fresh(); paint(); toast('Work days are no longer marked'); }); },
  shiftfind: async () => { delete S.prefs.shift; store.set('prefs', S.prefs); await readCalendar(); fresh(); if (S.cal?.guess) { H.length = 0; closeSheet(); go('today'); scrollTo(0, 0); } else { S.prefs.shift = ''; store.set('prefs', S.prefs); toast('No repeating work entries in the next six weeks'); paint(); } },
  settings: () => A?.settings(),
  url: b => A ? A.open(b.dataset.url) : window.open(b.dataset.url),
  dir: b => { const r = find(b.dataset.id); if (r) A?.open('https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(whereTo(r))); },
  calopen: b => { try { A?.calOpen?.(String(b.dataset.c)); } catch (e) { console.log('cal: ' + e.message); } },
  addcal: b => { const r = find(b.dataset.id); if (!r) return; const a = aboutOf(r); calAdd(({ title: r.title, begin: D.msOf(r.day, Math.max(0, r.start)), end: r.start < 0 ? D.msOf(r.day + 1, 0) : D.msOf(r.day, r.end > r.start ? r.end : r.start + 60), allDay: r.start < 0, where: whereTo(r), about: ((a?.text ?? '').slice(0, 1500) + '\n\n' + r.url).trim() })); },
  share: b => { const r = find(b.dataset.id); if (r) shareOut(r.title, r.title + '\n' + shortDay(r.day) + (r.start < 0 ? '' : ', ' + D.hm(r.start)) + (r.place ? ' · ' + placeLine(r) : '') + '\n' + r.url); },
  moretext: b => { S.more[b.dataset.id] = true; paintSheet(); },
  retry: b => { delete S.failed[b.dataset.id]; openSheet(b.dataset.id); },
  when: b => { S.when = b.dataset.w; exploreParts(); scrollTo(0, 0); },
  flag: b => { const k = b.dataset.k; S.flags.has(k) ? S.flags.delete(k) : S.flags.add(k); exploreParts(); },
  kind: b => { const k = +b.dataset.k; S.kind = S.kind === k ? -1 : k; exploreParts(); },
  reset: () => { S.flags.clear(); S.kind = -1; S.q = ''; S.when = 'all'; VIEW.innerHTML = ''; exploreView(); },
  qwide: () => { S.flags.clear(); S.kind = -1; S.when = 'all'; exploreParts(); },
  clearq: () => { S.q = ''; const q = $('#q'); q.value = ''; q.nextElementSibling.hidden = true; exploreParts(); },
  idea: b => { remember(); openIdea(b.dataset.id); },
  isave: b => { const id = b.dataset.id; if (S.ideas[id]) { delete S.ideas[id]; toast('Removed from Saved'); } else { S.ideas[id] = now(); toast('Saved'); } store.set('ideas', S.ideas); paint(); },
  idir: b => { const p = ideaById(b.dataset.id); if (!p) return; const u = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(IDS.whereOf(p, ideaDay()).a); A ? A.open(u) : window.open(u); },
  ishare: b => { const p = ideaById(b.dataset.id); if (p) shareOut(p.n, p.n + '\n' + p.what + '\n' + IDS.whereOf(p, ideaDay()).a + (p.url ? '\n' + p.url : '')); },
  icat: b => { S.icat = b.dataset.k; paint(); },
  iflag: b => { const k = b.dataset.k; S.iflags.has(k) ? S.iflags.delete(k) : S.iflags.add(k); paint(); },
  iday: b => { S.iday = +b.dataset.d; settle(); paint(); },
  ireset: () => { S.icat = 'all'; S.iflags.clear(); paint(); },
  iev: b => { remember(); const from = S.idea; openSheet(b.dataset.id); S.fromIdea = from; },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; ACTS[b.dataset.act]?.(b, e); });
// 1.15: the tour follows whatever the screen shows: a new screen's tips, or a tip moved by a redraw
if (!BG) { S.tips.seen ??= {}; let mo = 0; const look = () => { clearTimeout(mo); mo = setTimeout(() => { tipQ(); if (tour) showTip(); else maybeTour(); }, 120); }; new MutationObserver(look).observe(VIEW, { childList: true }); new MutationObserver(look).observe(PANEL, { childList: true }); addEventListener('resize', look); look(); }
document.addEventListener('error', e => { if (e.target?.tagName === 'IMG') e.target.remove(); }, true);   // a picture that doesn't load leaves the drawing under it
document.addEventListener('input', e => {
  const el = e.target; if (!el.matches?.('.range input')) return;
  const row = el.closest('.wrow'), a = row.querySelector('.ra'), b = row.querySelector('.rb'); let lo = +a.value, hi = +b.value;
  if (hi - lo < 30) { if (el === a) lo = hi - 30; else hi = lo + 30; a.value = lo; b.value = hi; }   // at least half an hour
  setWin(+row.dataset.d, lo, hi); winLive(row);
});
document.addEventListener('change', e => { if (!e.target.matches?.('.range input')) return; if (S.tab === 'today') paint(); else toWidget(); });
document.addEventListener('input', e => { if (e.target.id !== 'q') return; S.q = e.target.value; e.target.nextElementSibling.hidden = !S.q; exploreParts(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') back(); if (e.key === 'Enter' && e.target.id === 'q') e.target.blur(); if (e.key === 'Enter' && e.target.id === 'askmsg') { e.preventDefault(); ACTS.asend(e.target); } });
// left open: every 5 minutes, what is over goes and his calendar is read again; a new day or old news brings a refresh
setInterval(() => { if (BG || document.visibilityState !== 'visible') return; if (stale()) { refresh(); return; } readCalendar().then(() => { fresh(); if (!S.open && !S.info && !S.idea) paint(); }); }, 5 * 60000);

// START: what was kept shows at once, then the newest
if (BG) {
  (async () => {
    try { await readCalendar(); if (FORCE || stale()) await refresh(); await details(); await Promise.race([shareNow(), new Promise(r => setTimeout(r, 10000))]); }
    catch (e) { console.log('widget refresh: ' + e.message); }
    try { A?.widget?.(JSON.stringify(widgetModel())); A?.nudges?.(JSON.stringify(nudgesOf())); A?.leave?.(JSON.stringify(outingsOut())); } finally { A?.done?.(); }
  })();
  return;
}
if (!WEB) setRoom(A?.room?.() ?? '24,16,0');   // her iPhone's room at the top and bottom comes from web.css
// once the page or an event's panel scrolls, the clock and icons get a backing
addEventListener('scroll', () => document.documentElement.classList.toggle('scrolled', scrollY > 4), { passive: true });
PANEL.addEventListener('scroll', () => SHEET.classList.toggle('scrolled', PANEL.scrollTop > 200), { passive: true });
takeWidgetSkips(); takeWidgetStars(); takeRest(); takeRates(); takeLeft(); tidyPlans();
S.tab = ['today', 'explore', 'ideas', 'plan', 'saved'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'today';
if (D.dayOf(S.at) !== today()) S.events = S.events.filter(r => r.day >= today());
addLights();
paint();
try { A?.ready(); } catch {}
try { const to = A?.first?.(); if (to) window.FEnative.go(JSON.parse(to)); } catch (e) { console.log('widget tap: ' + e.message); }
readCalendar().then(() => { fresh(); paint(); share(); });
if (now() - S.at > 3 * HOUR || !S.events.length || D.dayOf(S.at) !== today()) refresh(); else { details(); places(); bookDetails(); }
S.members = {}; S.asks = {};
if (P?.ready && P.paired()) { watchMembers(); watchAsks(); watchPlans(); startFeed(); }
window.FE = { S, H, refresh, readCalendar, paint, openSheet, openIdea, back, crowd, widgetModel, ideas: IDS };
})();
