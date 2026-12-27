'use strict';
// Lexington Family Events 3.0: What his phone hands her app, and her app's side.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).
// HIS PHONE, PAIRED: it hands the events and what fits the family to her app. No calendar entries go: only each event's fit and her work days.
let shareT = 0, sharedJ = '';
// her work days as they go to her app: each day and its hours ({ s, e }, or {} for all day), never the words of the calendar's entry
const workHours = w => Object.fromEntries(Object.entries(w ?? {}).map(([d, x]) => [d, x?.s != null ? { s: x.s, e: x.e } : {}]));
const feedOf = () => {
  const t = today(), fit = {};
  for (const r of S.events) if (r.day >= t && !r.deal) { const f = D.fitOf(r, S.cal); if (f.s === 'iffy' || f.s === 'out' || f.s === 'clash') fit[r.id] = { s: f.s, ...(f.w ? { w: f.w } : {}), ...(f.why ? { why: f.why } : {}) }; }
  return { v: 1, at: S.at, name: P.name(), events: S.events.filter(r => r.day >= t), week: S.week ?? null, about: S.about, reg: S.reg, places: S.places, wins: S.prefs.win ? { ...Object.fromEntries(Object.keys(S.cal?.work ?? {}).map(d => [d, winOf(+d)])), ...S.wins } : S.wins ?? null, hist: S.hist, fit, cal: S.cal ? { from: S.cal.from, to: S.cal.to, at: S.cal.at, work: workHours(S.cal.work) } : null };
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
  if (f.wins) S.wins = f.wins; S.feedFit = f.fit ?? {}; S.week = f.week ?? null; if (f.hist) S.hist = f.hist;
  S.cal = f.cal ? { from: f.cal.from, to: f.cal.to, at: f.cal.at, work: workHours(f.cal.work), busy: [], win: S.wins, n: 0, guess: null } : null;
  S.calState = S.cal ? 'shared' : 'none'; S.at = f.at || now(); S.feedAt = at || now(); S.partner = f.name || S.partner || '';
  S.loading = false; S.err = '';
  for (const id in S.saved) { const r = S.events.find(x => x.id === id); if (r) S.saved[id] = r; }
  fresh(); save(); store.set('saved', S.saved); store.set('feedMeta', { partner: S.partner, week: S.week, at: S.feedAt, fit: S.feedFit, cal: S.cal, wins: S.wins, hist: S.hist });
  if (!S.open && !S.info && !S.idea) paint();
};
const webRefresh = async () => {
  S.loading = !S.events.length; S.err = ''; paint();
  try { S.wx = D.weatherOf(JSON.parse(await get(D.WX))); S.wxAt = now(); store.set('wx', S.wx); store.set('wxAt', S.wxAt); } catch (e) { console.log('weather: ' + e.message); }
  S.loading = false; await startFeed(); paint();
};
if (WEB) {
  const fm = store.get('feedMeta', null);
  if (fm) { S.partner = fm.partner || ''; S.week = fm.week ?? null; S.feedAt = fm.at; S.feedFit = fm.fit ?? {}; S.cal = fm.cal; S.calState = fm.cal ? 'shared' : 'none'; if (fm.wins) S.wins = fm.wins; if (fm.hist) S.hist = fm.hist; }
  const fit0 = D.fitOf;
  D.fitOf = (r, cal) => S.feedFit?.[r.id] ?? (S.cal && r.day >= S.cal.from && r.day <= S.cal.to ? { s: 'open' } : fit0(r, null));
}
// her app before it's linked: the farm, putting it on the Home Screen first, then the other phone's code
const standalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const webWelcome = () => {
  const home = standalone(), H = 300, nm = partner() || 'the other phone', L = home
    ? [{ t: '1', i: 'qr', h: 'On ' + esc(partner() ? nm + '’s phone' : nm) + ', show the code', p: 'In its Settings, tap Add.' }, { t: '2', i: 'camera', h: 'Point this one at it', p: 'It’s a key only your two phones know.' }, { t: '3', i: 'check', h: 'That’s it', p: 'Events, plans and questions show up here.', c: 'end' }]
    : [{ t: '1', i: 'share', h: 'Tap Share', p: 'The square with the arrow, at the bottom of Safari.' }, { t: '2', i: 'add', h: 'Add to Home Screen', p: 'You may have to scroll down a little.' }, { t: '3', i: 'qr', h: 'Open it, and scan the code', p: 'It’s on the other phone: Settings, then Add.', c: 'end' }];
  return U.page('<div class="pic" style="height:' + H + 'px">' + sceneSky(H, .58, 'day', 'partly') + '<div class="fadeb"></div></div><div class="in" style="padding-top:' + (H - 40) + 'px"><h1>' + (home ? 'Link the phones' : 'Put it on your Home Screen first') + '</h1><p class="say" style="margin-top:9px">' + (home ? 'The events and what fits the family come from your partner’s phone.' : 'Then it opens full screen, like any other app.') + '</p></div>' + U.line(L, 'margin-top:32px') +
    (home ? '<div class="in" style="margin-top:28px">' + U.inp('Your first name', '<input id="pairname" type="text" autocomplete="given-name" maxlength="30" value="' + esc(P?.name?.() ?? '') + '" placeholder="So they know who’s asking">') + '</div>' : '') + '<div class="in" style="margin-top:28px"><div class="hrow">' + (home ? U.btn('Show my code', 'pairshow', null, { i: 'qr' }) + U.gold('Scan the code', 'pairscan', null, { i: 'camera' }) : U.a('Or link the phones right here', 'pairs')) + '</div></div>', { art: 'day' });
};
