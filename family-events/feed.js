'use strict';
// Lexington Family Events 2.0: What his phone hands her app, and her app's side.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (core.js first, shell.js last).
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


