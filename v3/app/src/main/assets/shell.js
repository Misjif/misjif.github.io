'use strict';
// Lexington Family Events 2.0: Painting, Back, taps, and the start.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (core.js first, shell.js last).
// PAINTING
// Five tabs that never move. Their keys stay 1.x's (today is Now, explore is Find, plan is Our week), so links from the widget, the nudges
// and Back keep working; Settings is the round button at the top of Now
const TABS = [['today', 'Now', 'sunset'], ['explore', 'Find', 'search'], ['plan', 'Our week', 'calendar'], ['plans', 'Plans', 'list'], ['ideas', 'Ideas', 'ideas']];
const tabs = () => { const need = !WEB && bookList().some(o => o.u?.band === 'red' && o.b.state === 'open'); $('#tabs').innerHTML = TABS.filter(([k]) => !(WEB && k === 'plans')).map(([k, l, i]) =>   // 2.11: her app has his plans on Now, and none of its own: no Plans tab
 '<button class="tab' + (S.tab === k ? ' on' : '') + '" data-act="tab" data-tab="' + k + '" aria-current="' + (S.tab === k ? 'page' : 'false') + '" aria-label="' + l + (k === 'plan' && need ? ', something to book today' : '') + '">' + ic(i) + '<span class="lbl">' + l + '</span>' + (k === 'plan' && need && S.tab !== k ? '<i class="bdg"></i>' : '') + '</button>').join(''); };
const VIEWS = { today: () => todayView(), plan: () => ourWeekView(), plans: () => plansPage(), ideas: () => ideasView() };
const paint = () => {
  if (BG) return;
  toWidget(); toNudges(); syncPlans(); calSync(); toLeave(); toCountdown();
  const y = scrollY;
  if (S.tab === 'explore') exploreView();
  else {
    icrowds.clear(); const oldSky = VIEW.querySelector('.psky'), side = [...VIEW.querySelectorAll('.deck, .chs.run, .dts')].map(e => e.scrollLeft);   // the painted sky keeps its element, so what moves in it doesn't jump; what was swiped stays swiped
    VIEW.innerHTML = (VIEWS[S.tab] ?? VIEWS.today)(); keepSky(oldSky); [...VIEW.querySelectorAll('.deck, .chs.run, .dts')].forEach((e, i) => { if (side[i]) e.scrollLeft = side[i]; });
    if (S.tab === 'today' && S.nextI && $('#deck') && !side[0]) $('#deck').scrollLeft = deckLeft(S.nextI);
  }
  if (S.tab !== 'explore' || !document.activeElement || document.activeElement.id !== 'q') scrollTo(0, y);
  tint(document.documentElement); tabs();
  if (S.open || S.info || S.idea) paintSheet();
  deep(); if (S.pnl) paintPnl();
};
// the pages over a tab, by S.info
const PAGES = { checkin: () => checkinView(), outing: () => outingView(), decide: () => decideView(), link: () => linkView(), offdays: () => offView(), rate: () => rateView(), learn: () => learnView(), wtaps: () => wtapsView(), wtapfor: () => wtapForView(), knows: () => knowsView(), setup: () => setupView(), year: () => yearView(), srcs: () => srcsView(), srcadd: () => srcAddView(), tix: () => tixView(), tixshow: () => tixShowView(), tixin: () => tixInView(), mailset: () => mailSetView(), mailcheck: () => mailCheckView(), calpick: () => calPickView(), dial: () => dialView(), one: () => oneView(), mysat: () => mysatView(), hlist: () => hlistView(), send: () => sendView(), booked: () => bookedView() };
const paintSheet = (fresh = false) => {
  if (S.info === 'pair') return; const y = PANEL.scrollTop, side = fresh ? [] : [...PANEL.querySelectorAll('.chs.run, .dts')].map(e => e.scrollLeft);
  PANEL.innerHTML = S.info ? (PAGES[S.info] ?? settingsView)() : S.idea ? ideaSheet(S.idea) : S.open ? sheetView(S.open) : ''; tint(SHEET);
  PANEL.scrollTop = y; [...PANEL.querySelectorAll('.chs.run, .dts')].forEach((e, i) => { if (side[i]) e.scrollLeft = side[i]; }); if (S.pnl) paintPnl(); tixAfter();
};
// open the sheet on what S says, from its top
const showSheet = () => { if (S.pnl) closePnl(); const was = SHEET.hidden; SHEET.hidden = false; document.documentElement.classList.add('locked'); paintSheet(true); PANEL.scrollTop = 0; SHEET.classList.remove('scrolled'); PANEL.classList.remove('opn'); if (!still()) { void PANEL.offsetWidth; PANEL.classList.add('opn'); } deep(); };
const openPage = (info, keep = false) => { if (!keep) remember(); S.info = info; S.open = null; S.idea = null; showSheet(); };
const deep = () => { try { A?.deep(!!(tour || S.pnl || H.length || S.open || S.info || S.idea || S.tab !== 'today' || (S.sel != null && S.sel !== today()))); } catch {} tixBright(); };   // 2.12: and the screen's brightness, back once a ticket isn't showing
// BACK: the pages he went through, newest last. Back returns to the one before, scrolled where he left it. Today is the start:
// the last page before the app closes, and its tab starts the trail over
const H = [];
const here = () => ({ tab: S.tab, sel: S.sel, open: S.open, idea: S.idea, info: S.info, fromIdea: S.fromIdea, y: scrollY, py: SHEET.hidden ? 0 : PANEL.scrollTop });
const remember = () => { H.push(here()); if (H.length > 40) H.shift(); };
const restore = p => {
  const moved = S.tab !== p.tab;
  S.tab = p.tab; S.sel = p.sel; history.replaceState(null, '', '#' + S.tab);
  S.open = null; S.info = false; S.idea = null; S.fromIdea = null; S.pnl = null; paintPnl();
  if (p.open && find(p.open)) { S.open = p.open; S.fromIdea = p.fromIdea; } else if (p.idea && ideaById(p.idea)) S.idea = p.idea; else if (p.info) S.info = p.info === 'pair' ? true : p.info;
  const sheet = !!(S.open || S.idea || S.info);
  SHEET.hidden = !sheet; document.documentElement.classList.toggle('locked', sheet); if (!sheet) PANEL.innerHTML = '';
  if (moved) VIEW.innerHTML = '';
  paint(); scrollTo(0, p.y); if (sheet) PANEL.scrollTop = p.py; SHEET.classList.toggle('scrolled', PANEL.scrollTop > 150);
};
const openIdea = id => { if (!ideaById(id)) return; S.idea = id; S.open = null; S.info = false; showSheet(); };
const openSheet = id => {
  const r = find(id); if (!r) return;
  S.open = id; S.info = false; S.idea = null; showSheet(); if (P?.ready && P.paired()) askSeen(id);
  if (!WEB && r.src === 'K' && !r.deal && !(now() - (aboutOf(r)?.at ?? 0) < 7 * DAYMS)) detailsFor(r).then(() => { store.set('about', S.about); delete S.failed[id]; if (S.open === id) paintSheet(); }).catch(e => { console.log('details: ' + e.message); S.failed[id] = true; if (S.open === id) paintSheet(); });
};
const openInfo = () => { S.fromIdea = null; S.open = null; S.idea = null; S.info = true; showSheet(); };
// 2.11: Not going, from anywhere (the bar's menu on its page, Your plan, the Plans tab): off the plans and off his calendar, and it says so
const dropPlan = id => { const p = S.plans[id]; if (!p) return; const had = !!p.cal, tx = TIXON && tixOf(id).length; fromCal(p); delete S.plans[id]; closePnl(); savePlans(); toast((had ? 'Taken off your plans and your calendar' : 'Taken off your plans') + (tx ? '. Its tickets stay, if you plan it again' : '')); paint(); };   // 2.12: a plan's tickets come back with it
const closeSheet = () => {
  const backTo = S.open && S.fromIdea; if (S.pnl) closePnl(); S.open = null; S.info = false; S.idea = null; S.fromIdea = null; tixBright();
  if (backTo) { openIdea(backTo); return; }   // an event opened from a place goes back to the place
  SHEET.hidden = true; PANEL.innerHTML = ''; document.documentElement.classList.remove('locked'); paint();
};
const go = tab => { if (S.tab === tab) { scrollTo({ top: 0, behavior: 'smooth' }); return; } S.tab = tab; history.replaceState(null, '', '#' + tab); VIEW.innerHTML = ''; paint(); scrollTo(0, 0); };
const back = () => {
  if (tour) { tourNap = screenNow(); endTour(); return true; }   // 1.15: Back closes a tip first (2.1: and the rest of that screen's tips wait)
  if (closePnl()) return true;   // then a panel
  P?.stop();   // the pairing camera, if it is on
  if (S.tab === 'explore' && SHEET.hidden && findBack()) return true;   // Find: a pin's card, the open map, what's typed, then the sentence
  if (H.length) { restore(H.pop()); return true; }
  // nothing remembered (the app opened from the widget, say): close what is open, then Today, then out
  if (S.open || S.info || S.idea) { closeSheet(); return true; }
  if (S.tab !== 'today') { go('today'); return true; }
  if (S.sel != null && S.sel !== today()) { S.sel = null; paint(); scrollTo(0, 0); return true; }
  return false;
};
let tt, toastDo = null; const toast = (msg, label = '', fn = null) => { const el = $('#toast'); el.innerHTML = '<span>' + esc(msg) + '</span>' + (fn ? '<button data-act="toastdo">' + esc(label) + '</button>' : ''); toastDo = fn; el.classList.toggle('act', !!fn); el.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => { el.classList.remove('show', 'act'); toastDo = null; }, fn ? 5200 : 2400); };

// TAPS
const find = id => S.events.find(x => x.id === id) ?? (S.twinOf[id] ? S.events.find(x => x.id === S.twinOf[id]) : null) ?? S.saved[id] ?? askOf(id)?.ev ?? null;   // 2.6: an event two sources listed is the one that stayed
const ACTS = {
  ...SET_ACTS,   // 2.0: Settings and Learn the app (settings.js)
  ...NEXT_ACTS,   // 2.0: the picks and the low-energy day (next.js)
  ...HOME_ACTS,   // 3.0: Home, the dial, one at a time (home.js)
  ...FIND_ACTS,   // 3.0: the sentence, the sorts, the panels (find.js)
  ...WEEK_ACTS,   // 3.0: Our week, Plans and Ideas (week.js, places.js)
  toastdo: () => { const f = toastDo; $('#toast').classList.remove('show', 'act'); toastDo = null; f?.(); },
  ...SEND_ACTS,   // 2.0: Share it or Invite them, and Plan it's arrow (send.js)
  ...DECIDE_ACTS,   // 2.2: Decide, and Our week's days (decide.js)
  ...LINK_ACTS,   // 2.3: events from links, Someday (links.js)
  ...MAP_ACTS,   // 2.3: the map in Find (map.js)
  ...WTAP_ACTS,   // 2.4: the widget, explained, and what its spots open (widgettaps.js)
  ...YEAR_ACTS,   // 2.5: Our year (year.js)
  ...SRC_ACTS,   // 2.6: Event sources, and adding his own (sources.js)
  ...DETAIL_ACTS,   // 2.9: Entry (tickets, sign-up), Did you book it?, I booked it (detail.js)
  ...TIX_ACTS,   // 2.12: tickets and bookings, parking, the steps after leaving, your apps, the widget's email (tix.js)
  tab: b => { const to = b.dataset.tab; if (to !== S.tab) { if (to === 'today') H.length = 0; else remember(); } go(to); },
  // hopping from day to day is one step: back returns to where the hopping started
  day: b => ACTS.wday(b),
  open: b => { remember(); openSheet(b.dataset.id); },
  close: () => back(),
  bsort: b => { S.prefs.bsort = b.dataset.v; store.set('prefs', S.prefs); paint(); },
  checkin: () => openCheckin(0),
  cinext: () => { S.ci.step = Math.min(CISTEPS.length - 1, S.ci.step + 1); S.ci.inv = false; paintSheet(); PANEL.scrollTop = 0; },
  ciback: () => { S.ci.step = Math.max(0, S.ci.step - 1); S.ci.inv = false; paintSheet(); PANEL.scrollTop = 0; },
  cienergy: b => { S.ci = { ...(S.ci ?? { step: 0 }), energy: b.dataset.v }; S.wkplan = null; if (weekendOf(satOf(today())).s === 'open') planWeekend(); paint(); },
  wkplan: () => { planWeekend(); paint(); },
  wkmore: () => { if (S.wkplan && !S.wkplan.none) S.wkplan.skip = [...(S.wkplan.skip ?? []), S.wkplan.key]; planWeekend(); paint(); },
  wkok: () => { const o = S.wkplan; if (!o || o.none) return; addPlan({ ...(o.r ? planOfEvent(o.r) : planOfPlace(o.p, o.day, o.start, o.end)), ...(o.r && o.r.start < 0 ? { start: o.start, end: o.end } : {}), rain: o.backup ? { src: o.backup.r ? 'ev' : 'idea', ref: o.backup.r ? o.backup.r.id : o.backup.p.id, title: o.backup.r ? o.backup.r.title : o.backup.p.n } : null }); S.wkplan = null; if (S.info === 'mysat') closeSheet(); toast('Planned for ' + pickDay(o.day)); paint(); },
  wkrest: () => { S.rest[satOf(today())] = { at: now() }; S.wkplan = null; savePlans(); if (S.info === 'mysat') closeSheet(); toast('Rest weekend, on purpose', 'Undo', () => ACTS.wkunrest()); paint(); },
  wkunrest: () => { delete S.rest[satOf(today())]; savePlans(); paint(); },
  plan: b => { const r = find(b.dataset.id); if (!r) return; const np = planOfEvent(r); addPlan(np); closePnl(); if (b.dataset.one) closeSheet(); toast('Planned for ' + pickDay(r.day), 'Undo', () => dropPlan(np.id)); paint(); },
  plantrip: b => { const p = ideaById(b.dataset.id), d = +b.dataset.d; if (!p) return; addPlan(planOfPlace(p, d, +b.dataset.a, +b.dataset.e)); toast('Planned for ' + pickDay(d) + ', around the nap'); paint(); },   // 2.3: a nap-smart day trip
  planidea: b => { const p = ideaById(b.dataset.id), d = +b.dataset.d, a0 = +b.dataset.a, slot = a0 > 0 ? [a0, +b.dataset.e || a0 + 90] : SLOTS().find(([a]) => d > today() || a > clock() + 30); if (!p || !slot) return; const np = planOfPlace(p, d, slot[0], slot[1]); addPlan(np); closePnl(); if (b.dataset.one) closeSheet(); toast('Planned for ' + pickDay(d), 'Undo', () => dropPlan(np.id)); paint(); },
  // 2.8: Your plans: open it, a place's page on its day, Find from the empty list, and a second tap to take one off
  plans: () => { if (S.open || S.info || S.idea) closeSheet(); if (S.tab !== 'plans') remember(); go('plans'); },   // 2.11: its tab
  pidea: b => { S.iday = +b.dataset.d; remember(); openIdea(b.dataset.id); },
  pfind: () => { closeSheet(); go('explore'); },
  pdrop: b => { const id = b.dataset.p; if (!S.plans[id]) return; if (S.pDrop !== id) { S.pDrop = id; paint(); setTimeout(() => { if (S.pDrop === id) { S.pDrop = null; if (S.tab === 'plans') paint(); } }, 5000); return; } S.pDrop = null; dropPlan(id); },
  unplan: b => dropPlan(b.dataset.p),
  calback: b => { const p = S.plans[b.dataset.p]; if (!p) return; p.cal = null; toCal(p); store.set('plans', S.plans); toast(p.cal ? 'It’s in your calendar again' : 'Couldn’t add it to your calendar'); paintSheet(); },   // 2.12
  calask: () => { askedWrite = false; askCalWrite(); },
  outing: b => openOuting(b.dataset.p),
  // 2.0: the outing on one screen: a step ticked, We're leaving (directions open), Running late (it all moves 10 min), Plan B's swap
  ostep: b => { const pl = S.plans[S.out?.id]; if (!pl) return; const k = b.dataset.k; if (k === 'pack') { $('.opack')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; } if (k === 'door') { ACTS.ogo({ dataset: { p: pl.id } }); return; } if (k === 'park' || k === 'walk') { const f = k === 'park' ? 'parked' : 'inside'; if (pl[f]) { pl[f] = null; if (k === 'park') pl.inside = null; savePlans(); paintSheet(); } else ACTS[k === 'park' ? 'opark' : 'oin']({ dataset: { p: pl.id } }); return; } pl.steps = { ...pl.steps, [k]: !pl.steps?.[k] }; savePlans(); paintSheet(); },   // 2.12: parked and in, from the steps too
  ogo: b => { const pl = S.plans[b.dataset.p]; if (!pl) return; pl.gone = now(); savePlans(); const o = srcOf(pl), where = o.r ? whereTo(o.r) : o.p ? IDS.whereOf(o.p, pl.day)?.a || '' : pl.place || ''; if (pl.lot?.at) navTo('', pl.lot.at, pl.lot.n); else if (where) navTo(where); toast(pl.lot ? 'Off to ' + pl.lot.n : 'Have a good drive'); paint(); },   // 2.12: to the parking he picked, in his maps app
  odir: b => { const pl = S.plans[b.dataset.p]; if (!pl) return; const o = srcOf(pl), where = o.r ? whereTo(o.r) : o.p ? IDS.whereOf(o.p, pl.day)?.a || '' : pl.place || ''; if (pl.lot?.at && !pl.parked) navTo('', pl.lot.at, pl.lot.n); else if (where) navTo(where); },
  olate: b => { const pl = S.plans[b.dataset.p]; if (!pl) return; if (pl.src === 'idea') { pl.start += 10; pl.end = (pl.end > 0 ? pl.end : pl.start + 80) + 10; reCal(pl); } else pl.late = (pl.late ?? 0) + 10; savePlans(); toast('Moved 10 min: leave at ' + D.hm(leaveAt(pl))); paint(); },   // 2.12: its calendar entry moves too, in place
  bswap: b => { const pl = S.plans[b.dataset.p]; if (!pl) return; const r = b.dataset.k === 'ev' ? find(b.dataset.id) : null, p = b.dataset.k === 'idea' ? ideaById(b.dataset.id) : null; if (!r && !p) return; const np = r ? planOfEvent(r) : planOfPlace(p, pl.day, pl.start >= 0 ? pl.start : SLOTS()[0][0], pl.start >= 0 ? endOf(pl) : SLOTS()[0][1]); swapPlan(pl, np, { swapped: pl.title }); toast('Swapped to ' + np.title); paint(); },
  opack: b => { const pl = S.plans[S.out?.id]; if (!pl) return; const k = b.dataset.k, got = pl.pack ?? []; pl.pack = got.includes(k) ? got.filter(x => x !== k) : [...got, k]; pl.st = { ...pl.st, packed: packOf(pl).every(i => pl.pack.includes(i.k)) }; savePlans(); paintSheet(); },
  onote: () => { const pl = S.plans[S.out?.id], k = pl && rateKey(pl); if (!k) return; const v = ($('#onote')?.value ?? '').trim().slice(0, 500); if (v) S.notes[k] = v; else delete S.notes[k]; store.set('notes', S.notes); toast('Kept for next time'); },
  orate: b => { const pl = S.plans[b.dataset.p]; if (!pl) return; rate(pl, b.dataset.v === '1'); toast(b.dataset.v === '1' ? 'Glad it was good' : 'Noted'); paint(); },
  oagain: b => { const pl = S.plans[b.dataset.p]; if (!pl) return; again(pl, b.dataset.v === '1'); toast(b.dataset.v === '1' ? 'It’ll come back around' : 'Noted'); paint(); },
  odone: b => { const pl = S.plans[b.dataset.p]; if (!pl) return; pl.st = { ...pl.st, done: true }; savePlans(); closeSheet(); },
  oswitch: b => { const pl = S.plans[b.dataset.p], bk = pl?.rain; if (!bk) return; const r = bk.src === 'ev' ? find(bk.ref) : null, p = bk.src === 'idea' ? ideaById(bk.ref) : null; if (!r && !p) { toast('The backup isn’t listed anymore'); return; } const np = r ? planOfEvent(r) : planOfPlace(p, pl.day, pl.start, pl.end); swapPlan(pl, np, { own: undefined, pack: undefined }); toast('Switched to ' + np.title); paint(); },
  claim: b => { const id = b.dataset.p, pl = WEB ? S.rplans?.find(x => x.id === id) : S.plans[id]; if (!pl) return; const own = pl.own && mine(pl) ? null : meOwn(); pl.own = own; if (!WEB) store.set('plans', S.plans); if (P?.ready && P.paired()) P.claim(id, own).catch(e => toast('Couldn’t share it just now')); toast(own ? 'You’ve got this' : 'Handed back'); if (S.open || S.idea || S.info) paintSheet(); paint(); },
  tnext: () => { if (!tour) return; if (tour.i < tour.L.length - 1) { tour.i++; showTip(); } else endTour(); },
  tback: () => { if (!tour || !tour.i) return; tour.i--; showTip(); },
  tskip: () => { if (!tour) return; const s = screenNow(); for (const t of TIPS) if (t.s === s) S.tips.seen[t.id] = 1; saveTips(); endTour(); },
  toff: () => { S.tips.on = false; saveTips(); endTour(); toast('Tips won’t pop up on their own now. Tap ? at the top of a screen for its tips'); if (!SHEET.hidden) paintSheet(); },
  tipq: () => { if (tour) { endTour(); return; } const L = tipsHere(true).filter(t => t.id !== 'q-help'); if (L.length) startTour(L); else toast('No tips for this screen'); },   // 2.7.2: the "?": a second tap stops them
  tips: () => { S.tips.on = !S.tips.on; saveTips(); paintSheet(); tipQ(); },
  treplay: () => { S.tips = { on: true, seen: {} }; saveTips(); H.length = 0; closeSheet(); if (S.tab !== 'today') go('today'); scrollTo(0, 0); maybeTour(); },
  offdays: () => openOffdays(),
  oplan: b => { const d = +b.dataset.d, pick = planMyDay(d, 'ok', []); S.oplan = pick ? { ...pick, day: d, skip: [] } : { none: true, day: d, skip: [] }; paintSheet(); },
  oomore: () => { const o = S.oplan; if (!o) return; const skip = [...(o.skip ?? []), o.key].filter(Boolean), pick = planMyDay(o.day, 'ok', skip); S.oplan = pick ? { ...pick, day: o.day, skip } : { none: true, day: o.day, skip }; paintSheet(); },
  oook: () => { const o = S.oplan; if (!o || o.none) return; addPlan(pickPlan(o)); S.oplan = null; toast('Planned for ' + pickDay(o.day)); paintSheet(); paint(); },
  ofree: b => { const d = +b.dataset.d; S.off[d] = { at: now() }; saveOff(); S.oplan = null; if (S.info === 'one') closeSheet(); toast((d === today() ? 'Today’s' : D.sayDay(d, { weekday: 'long' }) + '’s') + ' kept free, on purpose', 'Undo', () => ACTS.ounfree({ dataset: { d: String(d) } })); paint(); },
  ounfree: b => { const d = +b.dataset.d; delete S.off[d]; if (S.rest[d] || S.rest[d - 1]) { delete S.rest[D.partsOf(d).weekday === 0 ? d - 1 : d]; savePlans(); } saveOff(); paint(); },
  oallfree: () => { for (const d of offDays()) if (!plansOn(d).length && !keptFree(d)) S.off[d] = { at: now() }; saveOff(); S.oplan = null; toast('Kept free, on purpose'); paintSheet(); paint(); },
  rtap: b => { if (!S.rate) return; S.rate.note = $('#rnote')?.value ?? S.rate.note; const k = b.dataset.k, v = S.rate.taps?.[k] ?? 0; S.rate.taps = { ...S.rate.taps, [k]: v === 0 ? 1 : v === 1 ? -1 : 0 }; paintSheet(); },
  rscore: b => { if (!S.rate) return; S.rate.score = +b.dataset.v; paintSheet(); },
  rpick: b => { if (!S.rate) return; S.rate.note = $('#rnote')?.value ?? S.rate.note; const k = b.dataset.k; S.rate[k] = S.rate[k] === b.dataset.v ? null : b.dataset.v; paintSheet(); },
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
  unpair: async () => { await P.leave(); memberOff?.(); memberOff = null; S.members = {}; asksOff?.(); asksOff = null; S.asks = {}; plansOff?.(); plansOff = null; sentPlans = {}; S.rplans = null; if (WEB) { feedOff?.(); feedOff = null; } else sharedJ = ''; toast('Unpaired'); if (S.info) paintSheet(); else paint(); },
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
  kidsave: () => { const v = id => $('#' + id)?.value ?? ''; S.prefs.kid = { name: v('kname').trim().slice(0, 24), born: v('kyear') + '-' + v('kmon'), care: { days: [...(S.kd ?? [])].sort(), from: +v('kfrom') || 480, to: +v('kto') || 1020 } }; store.set('prefs', S.prefs); S.kidEdit = false; S.kd = null; paint(); if (S.info === 'setup') paintSheet(); toast('Saved on this phone, locked'); },
  kidedit: () => { S.kidEdit = true; S.kd = null; paint(); },
  kidcancel: () => { S.kidEdit = false; S.kd = null; paint(); if (S.info === 'setup') paintSheet(); },
  adjust: b => { const d = +b.dataset.d; S.adjust = S.adjust === d ? null : d; paint(); },
  wreset: b => { const d = +b.dataset.d; setWin(d, D.WIN[0], D.WIN[1]); paint(); },
  shiftyes: () => { const g = S.cal?.guess; if (!g) return; S.prefs.shift = g.key; store.set('prefs', S.prefs); readCalendar().then(() => { fresh(); paint(); if (S.info === 'setup') paintSheet(); toast(cap(hers()) + ' work days are marked'); }); },
  shiftno: () => { S.prefs.shift = ''; store.set('prefs', S.prefs); if (S.cal) S.cal.guess = null; paint(); if (S.info === 'setup') paintSheet(); toast('You can turn it on later under About'); },
  shiftoff: () => { S.prefs.shift = ''; store.set('prefs', S.prefs); readCalendar().then(() => { fresh(); paint(); toast('Work days are no longer marked'); }); },
  shiftfind: async () => { delete S.prefs.shift; store.set('prefs', S.prefs); await readCalendar(); fresh(); if (S.cal?.guess) { H.length = 0; closeSheet(); go('today'); scrollTo(0, 0); } else { S.prefs.shift = ''; store.set('prefs', S.prefs); toast('No repeating work entries in the next six weeks'); paint(); } },
  settings: () => A?.settings(),
  url: b => A ? A.open(b.dataset.url) : window.open(b.dataset.url),
  dir: b => { const r = find(b.dataset.id); if (!r) return; navTo(whereTo(r)); },   // 2.12: in his maps app (Settings, Your apps)
  // 1.18: "On your calendar" opens its entry (2.10.1: or its day, until the entry has reached Google). One deleted in the calendar
  // app comes back "gone": a tap here means he wants it there, so it goes back in, and opens
  calopen: b => { let how = '';
    try { how = A?.calOpen?.(String(b.dataset.c)) ?? ''; } catch (e) { console.log('cal: ' + e.message); }
    if (how !== 'gone') return;
    const p = Object.values(S.plans).find(q => String(q.cal) === b.dataset.c); if (!p) return;
    p.cal = null; toCal(p); store.set('plans', S.plans);
    if (p.cal) { try { A.calOpen(String(p.cal)); } catch (e) { console.log('cal: ' + e.message); } toast('It wasn’t in your calendar any more, so it’s back in'); }
    else toast('It isn’t in your calendar any more');
    paint(); },
  addcal: b => { const r = find(b.dataset.id); if (!r) return; const a = aboutOf(r); calAdd(({ title: r.title, begin: D.msOf(r.day, Math.max(0, r.start)), end: r.start < 0 ? D.msOf(r.day + 1, 0) : D.msOf(r.day, r.end > r.start ? r.end : r.start + 60), allDay: r.start < 0, where: whereTo(r), about: ((a?.text ?? '').slice(0, 1500) + '\n\n' + r.url).trim() })); },
  share: b => { const r = find(b.dataset.id); if (r) shareOut(r.title, r.title + '\n' + shortDay(r.day) + (r.start < 0 ? '' : ', ' + D.hm(r.start)) + (r.place ? ' · ' + placeLine(r) : '') + '\n' + r.url); },
  moretext: b => { S.more[b.dataset.id] = true; paintSheet(); },
  retry: b => { delete S.failed[b.dataset.id]; openSheet(b.dataset.id); },
  when: b => { S.when = b.dataset.w; exploreParts(); scrollTo(0, 0); },
  flag: b => { const k = b.dataset.k; S.flags.has(k) ? S.flags.delete(k) : S.flags.add(k); exploreParts(); },
  pack: b => { S.pack = S.pack === b.dataset.k ? null : b.dataset.k; exploreParts(); scrollTo(0, 0); },   // 2.3: a seasonal pack
  kind: b => { const k = +b.dataset.k; S.kind = S.kind === k ? -1 : k; exploreParts(); },
  reset: () => { S.flags.clear(); S.kind = -1; S.q = ''; S.when = 'all'; VIEW.innerHTML = ''; exploreView(); },
  qwide: () => { S.flags.clear(); S.kind = -1; S.when = 'all'; exploreParts(); },
  clearq: () => { S.q = ''; const q = $('#q'); q.value = ''; q.nextElementSibling.hidden = true; exploreParts(); },
  idea: b => { remember(); openIdea(b.dataset.id); },
  isave: b => { const id = b.dataset.id; if (S.ideas[id]) { delete S.ideas[id]; toast('Removed from Saved'); } else { S.ideas[id] = now(); toast('Saved'); } store.set('ideas', S.ideas); paint(); },
  idir: b => { const p = ideaById(b.dataset.id); if (!p) return; navTo(IDS.whereOf(p, ideaDay()).a); },
  ishare: b => SEND_ACTS.sendopen({ dataset: { k: 'idea', id: b.dataset.id, d: String(ideaDay()), m: 'share' } }),
  icat: b => { S.icat = b.dataset.k; paint(); },
  iflag: b => { const k = b.dataset.k; S.iflags.has(k) ? S.iflags.delete(k) : S.iflags.add(k); paint(); },
  iday: b => { S.iday = +b.dataset.d; paint(); },
  ireset: () => { S.icat = 'all'; S.iflags.clear(); paint(); },
  iev: b => { remember(); const from = S.idea; openSheet(b.dataset.id); S.fromIdea = from; },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; ACTS[b.dataset.act]?.(b, e); });   // 2.1: a menu's choice closes the menu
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
setInterval(() => { if (BG || document.visibilityState !== 'visible') return; if (stale()) { refresh(); return; } readCalendar().then(() => { fresh(); if (!S.open && !S.info && !S.idea) paint(); dayOfRun(); }); }, 5 * 60000);

// START: what was kept shows at once, then the newest
if (BG) {
  (async () => {
    try { await readCalendar(); if (FORCE || stale()) await refresh(); await details(); await Promise.race([shareNow(), new Promise(r => setTimeout(r, 10000))]); }
    catch (e) { console.log('widget refresh: ' + e.message); }
    try { A?.widget?.(JSON.stringify(widgetModel())); A?.nudges?.(JSON.stringify(nudgesOf())); A?.leave?.(JSON.stringify(outingsOut())); A?.countdown?.(JSON.stringify(countdownOf())); } finally { A?.done?.(); }
  })();
} else {   // 2.0: an else, not a return: the parts are classic scripts, where a return at the top isn't allowed
if (!WEB) setRoom(A?.room?.() ?? '24,16,0');   // her iPhone's room at the top and bottom comes from web.css
// once the page or an event's panel scrolls, the clock and icons get a backing
addEventListener('scroll', () => document.documentElement.classList.toggle('scrolled', scrollY > 4), { passive: true });
PANEL.addEventListener('scroll', () => SHEET.classList.toggle('scrolled', PANEL.scrollTop > 200), { passive: true });
takeWidgetSkips(); takeWidgetStars(); takeRest(); takeRates(); takeLeft(); takeLate(); tidyPlans(); tixMigrate(); tixTidy();
S.tab = { saved: 'plan', now: 'today', find: 'explore', week: 'plan' }[location.hash.slice(1)] ?? (['today', 'explore', 'ideas', 'plan', ...(WEB ? [] : ['plans'])].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'today');
if (D.dayOf(S.at) !== today()) S.events = S.events.filter(r => r.day >= today());
addLights();
paint();
try { A?.ready(); } catch {}
try { const to = A?.first?.(); if (to) window.FEnative.go(JSON.parse(to)); } catch (e) { console.log('widget tap: ' + e.message); }
readCalendar().then(() => { fresh(); paint(); share(); dayOfRun(); });
if (now() - S.at > 3 * HOUR || !S.events.length || D.dayOf(S.at) !== today()) refresh(); else { details(); places(); bookDetails(); }
S.members = {}; S.asks = {};
if (P?.ready && P.paired()) { watchMembers(); watchAsks(); watchPlans(); startFeed(); }
}
window.FE = { S, H, refresh, readCalendar, paint, openSheet, openIdea, back, crowd, widgetModel, ideas: IDS, ACTS, today, dayOfRun, destOf };   // 2.0: ACTS, today and dayOfRun for the tests
