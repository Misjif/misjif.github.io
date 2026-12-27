'use strict';
// Lexington Family Events 3.1: Learn the app, About, and the form the setup asks with. Settings itself is options.js.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).

const ago = ms => (ms ? cap(agoWords(ms)) : 'Not yet');
const timeOpt = (v, l, on) => '<option value="' + v + '"' + (on ? ' selected' : '') + '>' + esc(l) + '</option>';
// times from a to b, every 15 minutes; the one that's set is always there and chosen, even off the steps (3.2.1: a setup run again kept
// the first one, 6:00 AM or noon, over his own)
const timesOpt = (a, b, on, step = 15) => { const L = Array.from({ length: Math.floor((b - a) / step) + 1 }, (_, i) => a + i * step); if (Number.isFinite(on) && !L.includes(on)) { L.push(on); L.sort((x, y) => x - y); } return L.map(m => timeOpt(m, D.hm(m), m === on)).join(''); };
// THE LITTLE ONE, in the setup: name, birth month and daycare. Kept locked on this phone (Vault.java), never backed up or sent
const kidForm = () => {
  const k = S.prefs.kid ?? {}, c = k.care ?? {}, y = D.partsOf(today()).year, born = /^\d{4}-\d{2}$/.test(k.born ?? '') ? k.born : y + '-01', by = +born.slice(0, 4); S.kd ??= new Set(c.days ?? []);
  const years = [...new Set([...Array.from({ length: 12 }, (_, i) => y - i), by])].sort((p, q) => q - p);   // twelve years back, and his own year whatever it is
  return U.inp('Name', '<input id="kname" class="opt" maxlength="24" autocomplete="off" value="' + esc(k.name ?? '') + '" placeholder="First name">') +
    U.inp('Born', '<span class="pair"><select id="kmon" aria-label="Birth month">' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, i) => timeOpt(String(i + 1).padStart(2, '0'), m, +born.slice(5) === i + 1)).join('') + '</select><select id="kyear" aria-label="Birth year">' + years.map(v => timeOpt(v, v, v === by)).join('') + '</select></span>') +
    '<p class="lab">Daycare days</p><div class="chs">' + [[1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri']].map(([w, l]) => U.ch(l, 'kday', { w }, { on: S.kd.has(w) })).join('') + '</div><div style="margin-top:8px">' +
    U.inp('Hours', '<span class="pair"><select id="kfrom" aria-label="Daycare starts">' + timesOpt(360, 720, c.from ?? 480) + '</select><i>to</i><select id="kto" aria-label="Daycare ends">' + timesOpt(720, 1140, c.to ?? 1020) + '</select></span>') + '</div>';
};
const timeIn = id => { const x = /^(\d\d):(\d\d)/.exec($('#' + id)?.value ?? ''); return x ? +x[1] * 60 + +x[2] : null; };
const kidRead = () => {
  const v = id => $('#' + id)?.value ?? '', a = timeIn('su-nap0'), b = timeIn('su-nap1'), bd = timeIn('su-bed');
  if ($('#kname') && (v('kname').trim() || S.prefs.kid || S.kd?.size)) S.prefs.kid = { name: v('kname').trim().slice(0, 24), born: v('kyear') + '-' + v('kmon'), care: { days: [...(S.kd ?? [])].sort(), from: +v('kfrom') || 480, to: +v('kto') || 1020 } };
  if (a != null && b != null && b - a >= 30 && b - a <= 240) S.prefs.nap = [a, b]; if (bd != null && bd >= 960 && bd <= 1410) S.prefs.bed = bd;
  store.set('prefs', S.prefs); S.kd = null; fresh(); paint(); toWidget(); toNudges();
};
const appNow = k => { const w = wtapWord(wtapsNow(), k); return w === 'The usual' ? WSPOT.find(x => x[0] === k)?.[5] ?? w : w; };
const aboutView = () => U.plain('About the app', '<div class="in" style="margin-top:28px"><p class="para">Made for one family in Lexington, Kentucky.</p></div>' +
  U.sec('Where it comes from', [['Events', 'Lex Fun 4 Kids and the library' + (S.srcs.length ? ', and ' + (S.srcs.length === 1 ? 'one' : nw(S.srcs.length)) + ' you added' : '')], ['Forecast', 'Open-Meteo'], ['Places', 'Wikipedia'], ['Map', '© OpenStreetMap contributors, drawn with Leaflet'], ['Ideas', 'Each place’s own site, checked December 2026'], ['School days', 'Fayette County Public Schools, 2026–27']].map(([a, b]) => U.inp(a, '<b class="long">' + esc(b) + '</b>')).join('') + '<p class="s" style="margin-top:16px">School breaks follow the district’s published calendar. Snow days can move the end of the year.</p>') +
  U.sec('How crowds are guessed', '<p class="para">Nobody publishes how many come, so it adds up what usually moves crowds: weekends and the hour, school breaks and holidays, the weather, free entry, sign-up limits, and whether something runs once or for weeks. What you say after an outing moves it, too.</p>') +
  U.sec('Up to date', [['Events', ago(S.at)], ...(WEB ? [] : Object.entries(SRCNAME).map(([k, n]) => { const b = S.health[k]; return [n, !b ? 'Working' : (b.why === 'form' ? 'Its page changed, ' : 'No answer, ') + agoWords(b.bad), b ? 'n' : '']; })), ['Forecast', ago(S.wxAt)], ['Version', A?.version?.() ?? 'web']].map(([a, b, c]) => U.inp(esc(a), '<b class="' + (c ?? '') + '">' + esc(b) + '</b>')).join('')), {});
PANELS.loc = () => { const s = locState(); return U.hd('Location') + '<p class="para" style="margin-top:-6px">' + (s === 'granted' ? U.Y('It’s on.') + ' Used only during a planned outing, to ask how it went once you’ve left. It never leaves the phone.' : 'With location “all the time”, the app asks how an outing went once you’ve left it, and only then. It never leaves the phone.') + '</p><div class="foot">' + (s === 'granted' ? U.btn('Close', 'pnlx', null, { c: 'full' }) : U.btn('Not now', 'pnlx') + U.gold(s === 'blocked' ? 'Open settings' : s === 'fg' ? 'Allow all the time' : 'Allow location', 'locon')) + '</div>'; };

// LEARN THE APP: the tour in parts, each with how many of its tips have been seen. Resume plays the first part with unseen tips; a part's
// row plays just that part (its tips show again); Start over clears them all. Each tip still shows only where its feature is on screen
const PARTS = [
  ['now', 'Now', 'sun', ['today']],
  ['find', 'Find', 'search', ['explore']],
  ['week', 'Our week, and Plan the week', 'calendar', ['plan', 'plans', 'checkin', 'offdays', 'decide']],
  ['ideas', 'Ideas', 'ideas', ['ideas', 'idea']],
  ['event', 'An event page', 'star', ['event']],
  ['outing', 'Outing day, and How was it', 'car', ['outing', 'rate']],
  ['settings', 'Settings and these tips', 'adjust', ['settings', 'kid', 'her', 'you', 'notif', 'look', 'learn', 'wtaps', 'year', 'srcs', 'knows']],
];
const partTips = p => TIPS.filter(t => tipOK(t) && p[3].includes(t.s));
const tipCount = () => { const all = PARTS.flatMap(partTips); return { all: all.length, seen: all.filter(t => S.tips.seen[t.id]).length }; };
const learnView = () => {
  const c = tipCount();
  return U.plain('Learn the app', '<div class="in" id="parts" style="margin-top:30px"><div class="rows" style="gap:22px">' + PARTS.map(p => { const L = partTips(p), n = L.filter(t => S.tips.seen[t.id]).length; return !L.length ? '' : '<button class="row part"' + U.act('lpart', { k: p[0] }) + ' aria-label="' + esc(p[1] + ', ' + n + ' of ' + L.length + ' tips seen. Play them') + '"><div><span class="hrow" style="justify-content:space-between"><h3>' + esc(p[1]) + '</h3><span class="s">' + (n === L.length ? 'Seen' : n + ' of ' + L.length) + '</span></span><span class="prg"><i style="width:' + Math.round(n / L.length * 100) + '%"></i></span></div></button>'; }).join('') + '</div></div><div class="in" style="margin-top:36px">' + optRows(['tips', 'setup']) + '</div>',
    { say: U.B(c.seen + ' of ' + c.all + ' tips seen,') + ' in short tours.', b: U.btn('Start over', 'lstart') + U.gold(c.seen && c.seen < c.all ? 'Go on with it' : 'Start the tour', c.seen === c.all ? 'lstart' : 'lresume') });
};
// a part's screen: go there and let the tour show what's on it (Resume keeps what's been seen; a part's own row shows its tips again)
const goPart = k => {
  S.tips.on = true; saveTips(); H.length = 0; tourNap = null; closeSheet();
  if (k === 'now') { go('today'); scrollTo(0, 0); }
  else if (k === 'find') go('explore');
  else if (k === 'week') go('plan');
  else if (k === 'ideas') go('ideas');
  else if (k === 'event') { go('today'); const r = live().find(x => !x.deal) ?? S.events[0]; if (r) openSheet(r.id); else toast('Its tips show on the first event you open'); }
  else if (k === 'outing') { const pl = WEB ? null : outingNow(); go('today'); if (pl) openOuting(pl.id); else toast('These show on your next outing day'); }
  else if (k === 'settings') { go('today'); openInfo(); }
  tourAll = true; maybeTour();
};
const playPart = k => { const p = PARTS.find(x => x[0] === k); if (!p) return; for (const t of partTips(p)) delete S.tips.seen[t.id]; goPart(k); };
const SET_ACTS = {
  look: b => { S.prefs.look = b.dataset.k; store.set('prefs', S.prefs); applyLook(); paint(); toWidget(); },
  clock: b => { S.prefs.clock = b.dataset.k; store.set('prefs', S.prefs); applyClock(); crowds.clear(); paint(); toWidget(); toNudges(); },
  lockclock: () => { try { A?.system?.('wallpaper'); } catch {} },
  dreamset: () => { try { A?.system?.('dream'); } catch {} },   // 3.4: Android's Screen saver settings (MainActivity.system)
  wallset: () => { try { A?.setWallpaper ? A.setWallpaper() : A?.system?.('wallpaper'); } catch {} },   // 2.2: Android's own preview, with Set wallpaper
  learn: () => openPage('learn'), about: () => openPage('about'), locp: () => openPnl('loc'),
  lresume: () => { const p = PARTS.find(x => partTips(x).some(t => !S.tips.seen[t.id])); if (p) goPart(p[0]); else toast('You’ve seen every tip'); },
  lstart: () => { S.tips = { on: true, seen: {} }; saveTips(); H.length = 0; closeSheet(); go('today'); scrollTo(0, 0); tourAll = true; maybeTour(); },
  lpart: b => playPart(b.dataset.k),
  // the little one's page, from who's going; and the setup's daycare days
  kidset: () => { closePnl(); openPage('kid'); },
  kday: b => { const w = +b.dataset.w; S.kd ??= new Set(); S.kd.has(w) ? S.kd.delete(w) : S.kd.add(w); b.classList.toggle('on', S.kd.has(w)); b.setAttribute('aria-pressed', S.kd.has(w)); },
};
