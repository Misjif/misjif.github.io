'use strict';
// STARTING CODE for the options menu (plan, part 1). Not in the app yet. It runs in the app's own scope, on the names 3.0 has today, and was tried
// on the stand-in phone. The rows here are a few of each kind, to show the shape: the whole list is in the plan, "Where every option goes".

// ---------- S1. THE LIST: every option once ----------
// id · pg its page · h its name · p what it does (words, or a function) · t 'sw' a switch, 'seg' a few to pick from, 'go' opens something
// get, set, v (what it's set to, in words) · f other words people use for it · w 'his' or 'web' · on: when it's there · n the version it came in
const OPTS = [
  { id: 'nap', pg: 'sam', h: 'Nap', p: 'Drag either end, or hold it on any page.', t: 'go', go: () => ACTS.kidopen({ dataset: {} }), v: () => hm0(NAP()[0]) + ' to ' + hm0(NAP()[1]), f: 'sleep asleep rest time' },
  { id: 'days', pg: 'anna', h: 'Her days off', p: 'It says so while one has nothing planned.', t: 'sw', get: () => S.prefs.offNudge !== false, set: on => { S.prefs.offNudge = on; }, f: 'free open day work shift remind', w: 'his' },
  { id: 'brief', pg: 'notif', h: 'Morning brief', p: 'Only when something needs you.', t: 'sw', get: () => S.prefs.brief !== false, set: on => { S.prefs.brief = on; }, f: 'notification alert daily summary eight', w: 'his', n: '3.1' },
  { id: 'cover', pg: 'widget', h: 'Cover them again after', p: 'The emails on the widget.', t: 'seg', L: [['1', '1 min'], ['5', '5 min'], ['15', '15 min'], ['0', 'Never']], get: () => String(mailNow().auto ?? 1), set: v => A?.mailSet?.(JSON.stringify({ auto: +v })), f: 'email private hide shutter show', w: 'his', on: () => !!mailNow().on },
  { id: 'wsky', pg: 'widget', h: 'The painted sky', p: 'Behind the widget, for the hour and the weather.', t: 'sw', get: () => S.prefs.wsky !== false, set: on => { S.prefs.wsky = on; }, f: 'background picture farm', w: 'his' },
  { id: 'look', pg: 'look', h: 'Dark, Light or Phone colors', p: '', t: 'seg', L: [['dark', 'Dark'], ['light', 'Light'], ['phone', 'Phone colors']], get: lookNow, set: v => ACTS.look({ dataset: { k: v } }), f: 'theme color night bright' },
  { id: 'unit', pg: 'look', h: 'Temperature', p: '', t: 'seg', L: [['F', '°F'], ['C', '°C']], get: () => S.prefs.unit, set: v => { S.prefs.unit = v; }, f: 'degrees fahrenheit celsius weather' },
];
const optsOf = pg => OPTS.filter(o => (!pg || o.pg === pg) && o.w !== (WEB ? 'his' : 'web') && (!o.on || o.on()));
const optVal = id => { const o = OPTS.find(o => o.id === id); return o.v ? o.v() : o.t === 'sw' ? (o.get() ? 'On' : 'Off') : (o.L.find(([k]) => k === o.get()) ?? ['', ''])[1]; };
// one way to change any of them: kept, remembered for "You changed these last", and everything that shows it is told
const optSet = (id, v) => {
  const o = OPTS.find(o => o.id === id); o.set(v); store.set('prefs', S.prefs); store.set('optlog', [id, ...store.get('optlog', []).filter(x => x !== id)].slice(0, 3));
  fresh(); toWidget(); toNudges(); toCountdown(); share(); paintSheet();
};

// ---------- S10. FIND A SETTING: every word typed starts a word somewhere; the name counts most ----------
const plainWords = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g, '').split(/[^a-z0-9°]+/).filter(Boolean);
const SMALLW = new Set('a an and are at be can change do does for get how i in is it its me my of on or set so the to turn want when where with you your'.split(' '));
const optFind = q => {
  let W = plainWords(q); const big = W.filter(w => !SMALLW.has(w)); if (big.length) W = big; if (W.join('').length < 2) return [];
  const has = (L, w) => L.some(x => x.startsWith(w));
  return optsOf().map(o => {
    const n = plainWords(o.h), f = plainWords(o.f), p = plainWords(typeof o.p === 'function' ? o.p() : o.p); let s = n[0]?.startsWith(W[0]) ? 3 : 0;
    for (const w of W) { if (has(n, w)) s += 10; else if (has(f, w)) s += 5; else if (has(p, w)) s += 2; else return null; }
    return { o, s };
  }).filter(Boolean).sort((a, b) => b.s - a.s).slice(0, 8).map(x => x.o.id);
};
// or he says what's wrong. `ex` is what the test types
const WRONG = [
  { re: /(too many|stop|less|fewer|annoy|bug|enough).*(alert|notif|remind|ping|messag)|(alert|notif|remind)\w* off/, say: 'You get two a day at most. You can go lower.', show: ['brief', 'days'], ex: ['too many alerts', 'stop the notifications', 'fewer reminders'] },
  { re: /(hide|see|show|private|privacy|people).*(mail|inbox)|(mail|inbox).*(hide|private|privacy|see)/, say: 'Your emails stay under the cover until you open it.', show: ['cover'], ex: ['hide my email', 'people can see my email'] },
  { re: /too (bright|dark|light)|(hard|cant|can t) (to )?(read|see)|eyes/, say: 'There are three looks. Bigger text is in Android’s own settings, and the app follows it.', show: ['look'], ex: ['too bright', 'hard to read', 'can’t see it'] },
  { re: /(wrong|late|early|bad).*nap|nap.*(wrong|late|early|moved)/, say: 'Hold the nap on any page to change just that day.', show: ['nap'], ex: ['the nap is wrong', 'nap moved today'] },
];
const wrongFind = q => { const s = plainWords(q).join(' '); return WRONG.find(w => w.re.test(s)) ?? null; };

// ---------- S4. WHAT NEEDS HIM, the most important first ----------
const needsOf = () => {
  if (WEB || !A) return []; const L = [], m = mailNow(), add = (k, pg, h, p, b, act, d) => L.push({ k, pg, h, p, b, act, d });
  if (m.on && m.gmail?.need) add('gmail', 'widget', 'Gmail signed you out', 'So the widget’s emails stopped' + (m.gmail.at ? ' at ' + hmS(D.clockOf(m.gmail.at)) : '') + '.', 'Sign in', 'gmailin');
  else if (m.on && !m.gmail?.in && (!m.access || m.listening === false)) add('mail', 'widget', 'Android stopped the email alerts', 'So the widget can’t show new ones.', 'Turn on', 'mailaccess');
  for (const [k, b] of Object.entries(S.health)) if (now() - b.bad > 24 * HOUR) add('src-' + k, 'from', (SRCNAME[k] ?? S.srcs.find(x => 'H:' + x.id === k)?.name ?? 'A source') + ' hasn’t answered since ' + wdLong(D.dayOf(b.bad)), 'You’re seeing what it had then.', 'See why', 'srcs');
  if (A.notifyState && A.notifyState() !== 'granted' && Object.values(S.plans).some(p => p.day >= today() && !p.maybe)) add('notif', 'notif', 'Android has notifications off', 'So nothing can say when to leave.', 'Allow', 'notifyon');
  if (S.cal == null && S.calState !== 'granted' && S.prefs.hadCal) add('cal', 'you', 'The app can’t see your calendar', 'So it can’t tell what fits.', 'Connect', 'askcal');   // prefs.hadCal: new, set once the calendar has been read
  return L;
};

// ---------- S12. HOLD SOMETHING TO CHANGE IT: <button data-hold="nap" data-d="20813"> ----------
const HOLD = { nap: el => openPnl('naphold', { d: +(el.dataset.d || today()) }), wx: () => openPnl('wxhold') };
let heldAt = null;
const letGo = () => { if (!heldAt) return; clearTimeout(heldAt.t); if (heldAt.on) { const h = heldAt; setTimeout(() => { if (heldAt === h) heldAt = null; }, 350); } else heldAt = null; };   // the tap that follows a hold comes within that
addEventListener('pointerdown', e => {
  const el = e.isPrimary && !e.button ? e.target.closest?.('[data-hold]') : null; if (!el) { heldAt = null; return; }
  const h = heldAt = { x: e.clientX, y: e.clientY, on: false }; h.t = setTimeout(() => { if (heldAt !== h || !el.isConnected) return; h.on = true; A?.buzz?.(); HOLD[el.dataset.hold]?.(el); }, 450);   // A.buzz: new, web.performHapticFeedback(LONG_PRESS)
}, { passive: true });
addEventListener('pointermove', e => { if (heldAt && !heldAt.on && Math.hypot(e.clientX - heldAt.x, e.clientY - heldAt.y) > 8) letGo(); }, { passive: true });
addEventListener('pointerup', letGo); addEventListener('pointercancel', letGo); addEventListener('scroll', () => { if (heldAt && !heldAt.on) letGo(); }, { passive: true, capture: true });
addEventListener('click', e => { if (heldAt?.on) { e.preventDefault(); e.stopImmediatePropagation(); heldAt = null; } }, true);
addEventListener('contextmenu', e => { if (e.target.closest?.('[data-hold]')) e.preventDefault(); });

// just one day's nap: `napon` = { day: [from, to] }. NAP becomes NAP(day), and its 18 callers pass theirs
const napDay = d => (S.napon ??= store.get('napon', {}))[d] ?? S.prefs.nap ?? [750, 870];
const napJust = (d, L) => { const t = today(); S.napon = Object.fromEntries(Object.entries({ ...store.get('napon', {}), [d]: L }).filter(([k, v]) => +k >= t && v)); store.set('napon', S.napon); fresh(); toWidget(); toNudges(); paint(); };
