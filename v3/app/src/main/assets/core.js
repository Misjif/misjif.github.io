'use strict';
// Lexington Family Events: the screens. Now (1.x Today: the day's weather and what fits), Find (1.x Explore: every event, with filters),
// Ideas (places to go any day), Saved, and each event and place in full. The phone fetches the sites (FamilyAndroid.fetch), reads the calendar, and opens links.
// Lexington Family Events 2.0: the state, the phone's bridge, his calendar, loading the sites, and the words and cards every screen uses.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (core.js first, shell.js last).
const D = window.D, I = window.ICONS, ic = I.ic, A = window.FamilyAndroid ?? null, IDS = window.IDEAS;
// WEB: her iPhone's copy of the app (a Home Screen web app); P: the pairing between the two phones (pair.js)
const WEB = !!window.FE_WEB, P = window.Pair ?? null;
const $ = s => document.querySelector(s), VIEW = $('#view'), PANEL = $('#panel'), SHEET = $('#sheet');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const HOUR = 3600000, DAYMS = 86400000, KEY = 'fe1.';
// 2.4: THE CHILD'S DETAILS (prefs.kid) never sit in the page's storage on his phone. The phone keeps them sealed in a file that is
// never backed up (Vault.java); the page holds them only while it runs, and pairing never carries them.
const VAULT = !WEB && typeof A?.vaultGet === 'function';
let vaultSeen = null;   // what the vault last held (JSON, '' when empty); null while it can't be opened, so nothing overwrites it
const store = {
  get: (k, f) => {
    let v; try { const s = localStorage.getItem(KEY + k); v = s == null ? f : JSON.parse(s); } catch { v = f; }
    if (k !== 'prefs' || !VAULT || !v || typeof v !== 'object') return v;
    const raw = String(A.vaultGet() ?? '!'), { kid, ...rest } = v;
    if (raw === '!') { vaultSeen = null; return rest; }   // sealed but not readable now: no details, and none written over them
    vaultSeen = raw;
    if (kid && !raw) { const j = JSON.stringify(kid); if (A.vaultSet(j) !== true) return v; vaultSeen = j; }   // from 2.3 and before: into the vault
    if (kid !== undefined) try { localStorage.setItem(KEY + k, JSON.stringify(rest)); } catch { }
    return vaultSeen ? { ...rest, kid: JSON.parse(vaultSeen) } : rest;
  },
  set: (k, v) => {
    if (k === 'prefs' && VAULT && v && typeof v === 'object') {
      const { kid, ...rest } = v, j = kid ? JSON.stringify(kid) : '';
      if (j !== vaultSeen && (vaultSeen !== null || j)) { if (A.vaultSet(j) === true) vaultSeen = j; else { toast?.('Couldn’t lock away his details'); return; } }
      v = rest;
    }
    try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { console.log('store ' + k + ': ' + e.message); }
  },
};

// STATE
const S = {
  tab: 'today', sel: null, q: '', when: 'week', kind: -1, flags: new Set(), open: null, info: false, more: {}, failed: {},
  idea: null, fromIdea: null, iday: null, icat: 'all', iflags: new Set(), ideas: store.get('ideas', {}),
  events: store.get('events', []), at: store.get('at', 0), wx: store.get('wx', null), wxAt: store.get('wxAt', 0),
  hist: store.get('hist', {}), plans: store.get('plans', {}), week: WEB ? null : store.get('week', null), notes: store.get('notes', {}), out: null, rplans: null, tips: store.get('tips', { on: true, seen: {} }), off: store.get('off', {}), oplan: null, rate: null, rest: store.get('rest', {}), checkin: store.get('checkin', {}), history: store.get('history', {}), ci: null, wkplan: null, about: store.get('about', {}), places: store.get('places', { at: 0, map: {} }), saved: store.get('saved', {}), seen: store.get('seen', { base: 0, s: {} }),
  prefs: { unit: 'F', calCard: true, ...store.get('prefs', {}) }, cal: null, calState: A ? A.calendarState() : 'none', loading: false, err: '', fold: { risk: true, clash: true, trips: true, out: true, care: true, kbed: true, kclash: true, big: true },
  wins: store.get('wins', {}), adjust: null, mode: null, kidEdit: false, kd: null, wk: store.get('wk', null),
  book: store.get('book', {}), reg: store.get('reg', {}), bookTry: store.get('bookTry', null),   // 2.9: and the page he opened to book, to ask after. What he booked or skipped, by event series; the library's sign-up pages, by event id   // her work days' family windows he moved, by day: [from, to] in minutes (the rest are 3:00 to 5:30 PM)
};
const now = () => Date.now(), today = () => D.dayOf(now()), clock = () => D.clockOf(now());
const deg = c => (c == null ? '–' : Math.round(S.prefs.unit === 'C' ? c : c * 1.8 + 32) + '°');
const byTime = (a, b) => a.day - b.day || (a.start < 0) - (b.start < 0) || a.start - b.start || a.title.localeCompare(b.title);
const live = () => { const t = today(), c = clock(); return S.events.filter(r => r.day > t || (r.day === t && (r.start < 0 || (r.end > r.start ? r.end : r.start + 60) > c))); };
const aboutOf = r => S.about[D.seriesOf(r)] ?? null;
// 2.6: ONE EVENT FROM TWO SOURCES (D.twins, feeds.js). The first source's listing stays: the library, Lex Fun 4 Kids, the lights guide,
// his links, then his sources in the order he added them. It takes what it lacked from the other (the address, the end time, the
// words) and links to it ("Also on"); an id that went (a plan's, a star's) leads to the one that stayed
S.twinOf = store.get('twinOf', {});
const srcPri = r => (r.src === 'H' ? 4 + (S.srcs.findIndex(x => x.id === r.sid) + 2) / 100 : { L: 0, K: 1, G: 2, U: 3 }[r.src] ?? 5);
const twinInfo = r => { const a = r.about ?? aboutOf(r); return { street: D.streetOf(D.knownOf(r)?.addr ?? a?.addr) || D.streetOf(r.place), name: D.nameKey(r.place), geo: Array.isArray(a?.geo) ? a.geo : null }; };
const srcName = r => (r.src === 'L' ? 'the Lexington Public Library' : r.src === 'K' ? 'Lex Fun 4 Kids' : r.src === 'G' ? r.from || D.GUIDE : r.src === 'U' ? 'your link' + (D.hostOf(r.url) ? ' (' + D.hostOf(r.url) + ')' : '') : r.from || 'your source');
const dedupe = () => {
  const gone = D.twins(S.events, twinInfo, srcPri); if (!gone.size) return;
  for (const [id, { keep, r }] of gone) {
    const n = srcName(r), u = r.url || ''; keep.also = (keep.also ?? []).filter(x => !(x.n === n && x.u === u)); keep.also.push({ n, u, ...(r.sid ? { sid: r.sid } : {}) });
    const k = D.seriesOf(keep), a = S.about[k] ?? {}, b = r.about ?? aboutOf(r) ?? {};
    if (!S.about[k] && (b.addr || b.text || b.geo)) S.about[k] = a;   // no "at" on it: the kept event's own details are still read
    for (const f of ['addr', 'text', 'ages']) if (!a[f] && b[f]) a[f] = b[f];
    if (!a.geo && b.geo) a.geo = b.geo;
    if (keep.end < 0 && r.end > r.start && keep.start === r.start) keep.end = r.end;
    S.twinOf[id] = keep.id;
    if (S.saved?.[id] && !S.saved[keep.id]) { S.saved[keep.id] = keep; delete S.saved[id]; store.set('saved', S.saved); }
  }
  S.events = S.events.filter(r => !gone.has(r.id));
  const ids = new Set(S.events.map(r => r.id)); for (const id in S.twinOf) if (!ids.has(S.twinOf[id])) delete S.twinOf[id];
  store.set('twinOf', S.twinOf);
};
// 1.19: drive-throughs (marked once their details say so), and the holiday lights no calendar lists (one row a night, each with its details)
const markDrive = () => { S.events = S.events.filter(r => !D.closedOn(r)); for (const r of S.events) r.drive = r.src === 'G' || D.isDrive(r, S.about[D.seriesOf(r)]); };   // 1.20: and drops a night a known place is closed (Southern Lights on Christmas Day)
const addLights = () => { const t = today(), rows = D.holidayLights(t); for (const r of rows) { S.about[D.seriesOf(r)] = { ...r.about, at: now() }; delete r.about; } S.events = D.merge(S.events, rows, t, r => r.src === 'G'); markDrive(); if (!WEB) addMine(); };   // 2.3: and his events from links
let counts = null; const crowds = new Map();
const seriesCount = r => { if (!counts) { counts = new Map(); for (const e of S.events) { const k = D.seriesOf(e); counts.set(k, (counts.get(k) ?? 0) + 1); } } return counts.get(D.seriesOf(r)) ?? 1; };
const crowd = r => { let c = crowds.get(r.id); if (!c) { c = D.crowdOf(r, { wx: S.wx, dates: seriesCount(r), about: aboutOf(r) }); const h = S.history?.[D.seriesOf(r)]; if (h?.busy === 'more' || h?.busy === 'less') { const lv = Math.max(0, Math.min(3, c.level + (h.busy === 'more' ? 1 : -1))); c = { ...c, level: lv, word: D.LEVELS[lv], learned: true }; } crowds.set(r.id, c); } return c; };   // 1.17: his "busier" or "quieter" moves the estimate
const fresh = () => { counts = null; crowds.clear(); dedupe(); learnBook(); markDrive(); };
const isNew = r => { const t = S.seen.s[D.seriesOf(r)]; return t > 0 && now() - t < 5 * DAYMS; };

// THE PHONE: every request goes through it (the sites allow no requests from a page), and its answers come back here
let seq = 0; const waits = new Map();
const call = (start, ms) => new Promise((ok, no) => { const id = ++seq, t = setTimeout(() => { waits.delete(id); no(new Error('no answer')); }, ms); waits.set(id, { ok, no, t }); try { start(id); } catch (e) { clearTimeout(t); waits.delete(id); no(e); } });
const get = url => (A ? call(id => A.fetch(id, url), 35000) : fetch(url).then(r => (r.ok ? r.text() : Promise.reject(new Error('HTTP ' + r.status)))));
window.FEnative = {
  net(id, status, body) { const w = waits.get(id); if (!w) return; waits.delete(id); clearTimeout(w.t); if (status >= 200 && status < 300) w.ok(body); else w.no(new Error(status ? 'HTTP ' + status : String(body || 'offline'))); },
  access(yes) { S.calState = A ? A.calendarState() : 'none'; const sheet = () => { if (S.info === 'setup') paintSheet(); }; if (yes) { readCalendar().then(() => { paint(); sheet(); }); toast('Calendar connected'); } else { paint(); sheet(); } },   // 2.5: the setup's first step shows it
  back: () => back(),
  photo: (k, id) => { if (id) { (S.photos[k] ??= []).push(id); store.set('photos', S.photos); toast('Added to Our year'); } if (S.info === 'year') paintSheet(); },   // 2.5: a photo picked for an outing (or none)
  room: r => setRoom(r),
  resume: () => resume(),
  notify: () => paint(),
  calWrite: () => { calTried.clear(); calSync(); paint(); },
  loc: () => { toLeave(); paint(); if (!SHEET.hidden) paintSheet(); },   // 1.17: the location question, answered   // 1.16: writing to his calendar, allowed (or not)   // the answer to the notifications question
  // a tap on the Home screen widget: an event, or a day
  go: (to = {}) => { if (BG) return; H.length = 0; if (typeof to.link === 'string') { if (S.open || S.info || S.idea) closeSheet(); openLink(to.link, typeof to.hint === 'string' ? to.hint : ''); return; }   // 2.3: a link shared to the app
    if (to.page === 'checkin') { if (S.tab !== 'today') go('today'); openCheckin(0); return; }
    if (to.page === 'pick') { if (S.open || S.info || S.idea) closeSheet(); if (S.tab !== 'today') go('today'); for (let d = today(); d <= today() + 6; d++) { const L = openOf(d).filter(([, b]) => d !== today() || b - 45 > clock()); if (L.length) { const [a, b] = L[0]; openDecide(d, d === today() ? Math.max(a, Math.ceil(clock() / 15) * 15) : a, b); return; } } toast('No open stretch this week: it’s all planned'); return; }   // 2.4: the app icon's Pick for me
    if (to.page === 'search' || to.page === 'map') { if (S.open || S.info || S.idea) closeSheet(); if (S.tab !== 'explore') go('explore'); if (to.page === 'map' && !S.fmap) MAP_ACTS.fmap(); else paint(); if (to.page === 'search') setTimeout(() => { const q = $('#q'); if (q) { scrollTo(0, 0); q.focus(); A?.showKeys?.(); } }, 300); return; }   // 2.4: the search bar widget
    if (to.page === 'link') { if (S.open || S.info || S.idea) closeSheet(); if (S.tab !== 'explore') go('explore'); setTimeout(() => LINK_ACTS.lkpaste(), 500); return; }   // 2.4: the app icon's Add from a link (once the app is in front)
 if (to.page === 'outing' || to.page === 'rate') { if (S.open || S.info || S.idea) closeSheet(); if (S.tab !== 'today') go('today'); if (to.page === 'rate') { takeLeft(); const q = toRate(); if (q) openRate(q.id); return; } const pl = outingNow() ?? plansOn(today()).find(p => p.start < 0 || p.start + 30 > clock()) ?? plansOn(today())[0]; if (pl) openOuting(pl.id); else toast('Nothing planned today'); return; } if (to.page === 'offdays') { if (S.open || S.info || S.idea) closeSheet(); if (S.tab !== 'today') go('today'); openOffdays(); return; } if (to.page === 'weekend') { if (S.open || S.info || S.idea) closeSheet(); if (S.tab !== 'today') go('today'); setTimeout(() => $('#wkend')?.scrollIntoView({ block: 'center' }), 100); return; } if (typeof to.idea === 'string' && ideaById(to.idea)) { if (S.tab !== 'today') go('today'); if (Number.isInteger(to.day) && to.day >= today()) S.iday = to.day; openIdea(to.idea); return; } if (typeof to.open === 'string' && find(to.open)) { if (S.tab !== 'today') go('today'); openSheet(to.open); } else if (Number.isInteger(to.day) && to.day >= today()) { if (S.open || S.info || S.idea) closeSheet(); if (S.tab !== 'today') go('today'); S.sel = to.day === today() ? null : to.day; if (to.fold) S.fold[to.fold] = false; paint(); scrollTo(0, 0); } },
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
// 2.4: WHICH SOURCE STOPPED WORKING, and how: it didn't answer (the site or the connection), or its pages changed so they can't be read
// (a redesign: the app needs an update for it). Kept across starts, to say "since Sunday"; the next good read clears it.
const SRCNAME = { K: 'Lex Fun 4 Kids', L: 'The library’s calendar' };
S.health = store.get('health', {});   // { K | L | H:<his source>: { bad: since (ms), why: 'net' | 'form' } }
S.srcs = WEB ? [] : store.get('srcs', []);   // 2.6: his own event sources (sources.js): { id, name, page, feed, kind, kids, added, at, n }
const srcLabel = k => SRCNAME[k] ?? (k.startsWith('H:') ? S.srcs.find(s => s.id === k.slice(2))?.name ?? null : null);
const whyBad = e => /form|JSON|Unexpected|not valid|HTTP 40[4-9]|HTTP 410/i.test(String(e?.message ?? e)) ? 'form' : 'net';
const noteHealth = (src, res) => { if (res.status === 'fulfilled') { delete S.health[src]; return; } const why = whyBad(res.reason), h = S.health[src]; S.health[src] = { bad: h?.why === why ? h.bad : now(), why }; };
// 2.6: his own sources say so once they've failed for most of a day (a small site can be down for an hour)
const healthWords = () => {
  const bad = Object.entries(S.health).filter(([k, h]) => srcLabel(k) && (SRCNAME[k] || now() - h.bad > 20 * HOUR)); if (!bad.length) return '';
  const own = bad.filter(([k]) => SRCNAME[k]), both = own.length === 2 && own.every(([, h]) => h.why === 'net'), kept = S.events.some(r => r.src === 'K' || r.src === 'L' || r.src === 'H');   // 2.7: the built-in light shows aren't "events from before"
  if (both && bad.length === 2) return kept ? 'Neither event site answered, so these are the events from before.' : 'Neither event site answered. Check the connection and try again.';
  return (both ? [kept ? 'Neither event site answered, so these are the events from before.' : 'Neither event site answered. Check the connection and try again.'] : []).concat(bad.filter(([k]) => !both || !SRCNAME[k]).map(([k, h]) => { const old = now() - h.bad, since = old > 36 * HOUR ? ' since ' + D.sayDay(D.dayOf(h.bad), old > 6 * DAYMS ? { month: 'short', day: 'numeric' } : { weekday: 'long' }) : '';
    return h.why === 'form' ? (SRCNAME[k] ? SRCNAME[k] + ' changed its pages' + since + ', so its new events can’t be read. Its earlier ones still show; reading it again needs an app update.' : srcLabel(k) + ' changed its page' + since + ', so its new events can’t be read. Its earlier ones still show; Event sources, in Settings, has more.')
      : srcLabel(k) + ' didn’t answer' + since + ', so its events are from before.'; })).join(' ');
};
const refresh = async () => {
  if (WEB) return webRefresh();
  if (S.loading) return;
  S.loading = true; S.err = ''; paint();
  const t = today();
  const [k, l, w, m] = await Promise.allSettled([D.lexfun(get, t), D.library(get, t), get(D.WX).then(x => D.weatherOf(JSON.parse(x))), readMine(t)]);   // 2.6: and his own sources (sources.js)
  if (w.status === 'fulfilled') { S.wx = w.value; S.wxAt = now(); store.set('wx', S.wx); store.set('wxAt', S.wxAt); } else console.log('weather: ' + w.reason?.message);
  const got = [], kUp = k.status === 'fulfilled' ? k.value.upto : -1, blocks = new Set(l.status === 'fulfilled' ? l.value.blocks : []);
  if (k.status === 'fulfilled') got.push(...k.value.rows); else console.log('lexfun4kids: ' + k.reason?.message);
  if (l.status === 'fulfilled') for (const r of l.value.rows) { if (r.about) { S.about[D.seriesOf(r)] = { ...r.about, at: now() }; delete r.about; } got.push(r); }
  else console.log('library: ' + l.reason?.message);
  noteHealth('K', k); noteHealth('L', l.status === 'fulfilled' && l.value.failed && !l.value.blocks.length ? { status: 'rejected', reason: l.value.err } : l);   // every week of the library's calendar failed: it's down or changed
  const mine = m.status === 'fulfilled' ? m.value : { rows: [], res: {} }, okH = new Set(Object.keys(mine.res).filter(id => mine.res[id].status === 'fulfilled'));
  for (const r of mine.rows) { S.about[D.seriesOf(r)] = { ...r.about, at: now() }; delete r.about; got.push(r); }
  for (const [id, x] of Object.entries(mine.res)) if (x.status !== 'later') noteHealth('H:' + id, x);   // 2.7: out of time isn't a problem with the site
  for (const key of Object.keys(S.health)) if (key.startsWith('H:') && !S.srcs.some(x => x.id === key.slice(2))) delete S.health[key];
  store.set('health', S.health); S.err = healthWords();
  S.events = D.merge(S.events, got, t, r => (r.src === 'H' ? okH.has(r.sid) || !S.srcs.some(x => x.id === r.sid) : r.src === 'G' ? false : r.src === 'K' ? kUp >= 0 && r.day <= kUp : blocks.has(Math.floor(r.day / D.BLOCK))));
  if (got.length) S.at = now();
  addLights();
  for (const id in S.saved) { const r = S.events.find(x => x.id === id); if (r) S.saved[id] = r; }
  markSeen(); fresh(); save(); store.set('saved', S.saved); tidyAbout();
  S.loading = false;
  await readCalendar(); paint(); share();
  if (!BG) { details(); places(); bookDetails(); setTimeout(geoIdle, 1500); }
};
// what an event's calendar file and page say, over what was known: a page that didn't answer, or doesn't say, takes nothing away. 2.13.1:
// the weekly read and the morning's check both keep it from here (the check had its own copy, without the organizer's own page, so on the
// day of a plan Get tickets went to the listing)
const aboutFrom = (r, ics, html) => {
  const a = D.icalOf(ics), was = aboutOf(r) ?? {};
  a.cost = r.free ? '' : (html ? D.costOf(html) : '') || was.cost || '';
  a.tix = (html ? D.siteOf(html) : '') || was.tix || '';   // 2.9: the organizer's own page, for its tickets
  for (const k of ['text', 'ages', 'addr', 'img', 'geo']) if (!a[k] && was[k]) a[k] = was[k];
  a.at = now();
  return a;
};
// an event's own page, for its words, ages, address and whether it is indoors
const detailsFor = async r => {
  const k = D.seriesOf(r), have = S.about[k];
  if (r.src !== 'K' || r.deal || (have && now() - have.at < 7 * DAYMS)) return have ?? null;
  const [ics, page] = await Promise.allSettled([get(D.PAGE + r.slug + '/ical/'), r.free ? Promise.resolve('') : get(D.PAGE + r.slug + '/')]);
  if (ics.status !== 'fulfilled') throw ics.reason;
  let html = page.status === 'fulfilled' ? page.value : '';
  if (r.free && D.bookOf(r, D.icalOf(ics.value), null, today(), now())) html = await get(D.PAGE + r.slug + '/').catch(() => '');   // 2.9: free, with a sign-up: its page says where
  const a = S.about[k] = aboutFrom(r, ics.value, html); fresh();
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
  takeWidgetSkips(); takeWidgetStars(); takeRest(); takeRates(); takeLeft(); takeLate();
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
  if (r.drive || D.driveThru(r)) tags.push('<span class="tag">' + ic('car') + 'Drive-thru</span>'); else if (out) tags.push('<span class="tag">' + ic('tree') + 'Outdoors</span>');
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

