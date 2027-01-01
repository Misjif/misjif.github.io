'use strict';
// Lexington Family Events 2.0: Painting, Back, taps, and the start.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).
// PAINTING
// Five tabs that never move. Their keys stay 1.x's (today is Now, explore is Find, plan is Our week), so links from the widget, the nudges
// and Back keep working; Settings is the round button at the top of Now
const TABS = [['today', 'Now', 'sunset'], ['explore', 'Find', 'search'], ['plan', 'Our week', 'calendar'], ['plans', 'Plans', 'list'], ['ideas', 'Ideas', 'ideas']];
const tabs = () => { const need = !WEB && bookList().some(o => o.u?.band === 'red' && o.b.state === 'open'); $('#tabs').innerHTML = TABS.filter(([k]) => !(WEB && k === 'plans')).map(([k, l, i]) =>   // 2.11: her app has his plans on Now, and none of its own: no Plans tab
 '<button class="tab' + (S.tab === k ? ' on' : '') + '" data-act="tab" data-tab="' + k + '" aria-current="' + (S.tab === k ? 'page' : 'false') + '" aria-label="' + l + (k === 'plan' && need ? ', something to book today' : '') + '">' + ic(i) + '<span class="lbl">' + l + '</span>' + (k === 'plan' && need && S.tab !== k ? '<i class="bdg"></i>' : '') + '</button>').join(''); };
// 3.11: Our week's tab has two sides: Our week, and Our month (S.mon, month.js)
const VIEWS = { today: () => todayView(), plan: () => (S.mon ? ourMonthView() : ourWeekView()), plans: () => plansPage(), ideas: () => ideasView() };
// 3.1: WHAT YOU'RE TYPING OR DRAGGING ISN'T LOST WHEN NEWS COMES IN: the page over the tab, and its panel, wait to be drawn again until you're
// done. A tap or Enter of yours still draws them at once. (A half-typed note went when a refresh finished; so did a slider under a finger)
let dragged = false, owed = false, tapAt = -1e9;
const handsOn = () => dragged || (performance.now() - tapAt > 500 && !!document.activeElement?.matches?.('#panel input:not([type=range]), #panel textarea, #panel [contenteditable], #pnl input:not([type=range]), #pnl textarea, #pnl [contenteditable]')), handsOff = () => { if (owed && !handsOn()) { owed = false; paint(); } };
if (!BG) {
  for (const k of ['pointerdown', 'touchstart']) addEventListener(k, e => { dragged = e.target?.type === 'range' || !!e.target?.closest?.('.slide'); }, { passive: true, capture: true });
  for (const k of ['pointerup', 'touchend', 'touchcancel']) addEventListener(k, () => { if (dragged) { dragged = false; setTimeout(handsOff, 0); } }, { passive: true, capture: true });
  addEventListener('click', () => { tapAt = performance.now(); }, true); addEventListener('keydown', e => { if (e.key === 'Enter') tapAt = performance.now(); }, true); addEventListener('focusout', () => setTimeout(handsOff, 60));
}
const paint = () => {
  if (BG) return; if (dragged) { owed = true; return; }
  toWidget(); toNudges(); syncPlans(); calSync(); toLeave(); toCountdown();
  const y = scrollY; document.documentElement.classList.toggle('mapon', S.tab === 'explore' && !!S.fmap && !WEB);   // the big map has the whole screen, whichever way it's opened or closed
  if (S.tab === 'explore') exploreView();
  else {
    icrowds.clear(); const oldSky = VIEW.querySelector('.psky'), side = [...VIEW.querySelectorAll('.deck, .chs.run, .dts')].map(e => e.scrollLeft);   // the painted sky keeps its element, so what moves in it doesn't jump; what was swiped stays swiped
    VIEW.innerHTML = (VIEWS[S.tab] ?? VIEWS.today)(); keepSky(oldSky); [...VIEW.querySelectorAll('.deck, .chs.run, .dts')].forEach((e, i) => { if (side[i]) e.scrollLeft = side[i]; });
    if (S.tab === 'today' && S.nextI && $('#deck') && !side[0]) $('#deck').scrollLeft = deckLeft(S.nextI);
    snagLine();
  }
  if (S.tab !== 'explore' || !document.activeElement || document.activeElement.id !== 'q') scrollTo(0, y);
  tint(document.documentElement); tabs();
  if (handsOn()) owed = true; else if (S.open || S.info || S.idea) paintSheet();
  deep(); if (S.pnl && !handsOn()) paintPnl();
};
// 3.8: a start that hit a snag says so on Home, in one quiet line over the rest of the day, that opens How it started (settings.js). It
// comes once (BOOT.snag), and stays until it's tapped or the app closes
const snagLine = () => {
  if (!S.snag || S.tab !== 'today' || (S.sel != null && S.sel !== today())) return;
  const pg = VIEW.querySelector('.pg'), box = pg?.querySelector(':scope > .pgr') ?? pg; if (!box) return;
  const el = document.createElement('div'); el.className = 'in'; el.id = 'snag'; el.style.marginTop = '26px';
  el.innerHTML = '<p class="s">The app hit a snag while starting. ' + U.a('See what happened', 'started') + '</p>';
  box.insertBefore(el, [...box.children].find(e => e.matches('.sec') || e.querySelector(':scope > .rows > .warn')) ?? null);
};
// the phone turned on its side, or a folding one opened: every picture and hill is drawn to the screen's width, so they're drawn again. Not while he's typing
// 3.4: and turned back, the page is where it was that way up: where each way up was scrolled is kept (not while it turns), for the page it was on
if (!BG) {
  const wide = () => document.documentElement.clientWidth, pgSig = () => [S.tab, S.mon, S.sel, S.open, S.idea, S.info].join('|'), was = {}; let w = wide(), rz = 0, up0 = onSide(), turning = false;
  const keepAt = () => { if (!turning) was[up0] = { k: pgSig(), y: scrollY, py: SHEET.hidden ? 0 : PANEL.scrollTop }; };
  addEventListener('scroll', keepAt, { passive: true }); PANEL.addEventListener('scroll', keepAt, { passive: true });
  addEventListener('resize', () => { if (onSide() !== up0) turning = true; clearTimeout(rz); rz = setTimeout(() => {
    if (wide() === w || document.activeElement?.matches('input, textarea')) return; w = wide(); const turned = onSide() !== up0; up0 = onSide(); VIEW.querySelector('.psky')?.remove(); paint();
    const b = was[up0]; if (turned && b && b.k === pgSig()) { scrollTo(0, b.y); if (!SHEET.hidden) PANEL.scrollTop = b.py; } turning = false; }, 90); });
}
// the pages over a tab, by S.info
const PAGES = { checkin: () => checkinView(), outing: () => outingView(), decide: () => decideView(), link: () => linkView(), rate: () => rateView(), learn: () => learnView(), wtaps: () => wtapsView(), wtapfor: () => wtapForView(), knows: () => knowsView(), setup: () => setupView(), year: () => yearView(), srcs: () => srcsView(), srcadd: () => srcAddView(), tix: () => tixView(), kid: () => kidView(), her: () => herView(), you: () => youView(), notif: () => notifView(), look: () => lookView(), hidden: () => hiddenView(), news: () => newsView(), optfind: () => optFindView(), shiftsee: () => shiftSeeView(), srcone: () => srcOneView(), times: () => lookView(), nudges: () => notifView(), apps: () => youView(), about: () => aboutView(), pairs: () => pairsView(), invite: () => inviteView(), tixshow: () => tixShowView(), tixin: () => tixInView(), tixall: () => tixAllView(), mailset: () => mailSetView(), shifts: () => shiftsView(), mailcheck: () => mailCheckView(), calpick: () => calPickView(), dial: () => dialView(), mysat: () => mysatView(), hlist: () => hlistView(), send: () => sendView(), bookall: () => bookAllView(), saved: () => savedView(), undo: () => undoView(), howto: () => howView(), started: () => startedView() };
const paintSheet = (fresh = false) => {
  if (S.info === 'pair') return; if (S.info === 'optfind' && !fresh && $('#ofres')) { $('#ofres').innerHTML = foundIn(); if (S.pnl) paintPnl(); return; }   // 3.1: what he's typing stays
  const oldSky = fresh ? null : PANEL.querySelector('.psky:not(.wgp .psky)'), y = PANEL.scrollTop, side = fresh ? [] : [...PANEL.querySelectorAll('.chs.run, .dts')].map(e => e.scrollLeft);
  const html = S.info ? (PAGES[S.info] ?? settingsView)() : S.idea ? ideaSheet(S.idea) : S.open ? sheetView(S.open) : ''; if (tixSame(html, fresh)) { if (S.pnl) paintPnl(); tixAfter(); return; }   // 3.16: a page of tickets that hasn't changed isn't drawn again
  PANEL.innerHTML = html; tint(SHEET); keepSky(oldSky, PANEL);
  PANEL.scrollTop = y; [...PANEL.querySelectorAll('.chs.run, .dts')].forEach((e, i) => { if (side[i]) e.scrollLeft = side[i]; }); if (S.pnl) paintPnl(); tixAfter();
};
const repaint = () => (SHEET.hidden ? paint() : paintSheet());   // whichever is on top: the tab, or the page over it
// open the sheet on what S says, from its top
const showSheet = () => { if (S.pnl) closePnl(); const was = SHEET.hidden; SHEET.hidden = false; document.documentElement.classList.add('locked'); paintSheet(true); PANEL.scrollTop = 0; SHEET.classList.remove('scrolled'); PANEL.classList.remove('opn'); if (!still()) { void PANEL.offsetWidth; PANEL.classList.add('opn'); } deep(); };
const openPage = (info, keep = false) => { if (!keep) remember(); S.info = info; S.open = null; S.idea = null; showSheet(); };
// the clock and the signs at the very top of the screen: white over a painting or a shade, dark over a light page
let toneWas = null; const tone = () => {
  if (WEB || !A?.tone) return; let w = document.documentElement.dataset.look !== 'light' || !!document.getElementById('tour') || !!document.querySelector('.yr-big');
  if (!w) { const g = (SHEET.hidden ? VIEW : PANEL).querySelector('.gr'), r = g?.getBoundingClientRect(); w = !!r && r.top < 24 && r.bottom > 70; }
  if (w !== toneWas) { toneWas = w; try { A.tone(w); } catch {} }
};
const deep = () => { tone(); try { A?.deep(!!(tour || S.pnl || H.length || S.open || S.info || S.idea || S.tab !== 'today' || (S.sel != null && S.sel !== today()))); } catch {} tixBright(); };   // 2.12: and the screen's brightness, back once a ticket isn't showing
// BACK: the pages he went through, newest last. Back returns to the one before, scrolled where he left it. Today is the start:
// the last page before the app closes, and its tab starts the trail over
const H = [];
const here = () => ({ tab: S.tab, mon: S.mon, mlook: S.mlook, mday: S.mday, mopen: S.mopen, sel: S.sel, open: S.open, idea: S.idea, info: S.info, fromIdea: S.fromIdea, y: scrollY, py: SHEET.hidden ? 0 : PANEL.scrollTop });
const remember = () => { H.push(here()); if (H.length > 40) H.shift(); };
const restore = p => {
  const moved = S.tab !== p.tab || S.mon !== !!p.mon;
  S.tab = p.tab; S.mon = !!p.mon; S.mlook = p.mlook ?? null; S.mday = p.mday ?? null; S.mopen = p.mopen ?? []; S.oplan = null; S.sel = p.sel; history.replaceState(null, '', '#' + S.tab);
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
// 3.7: Not going is one control everywhere (plans.js: Going, Maybe, Not going; callOff, goAgain), where 2.11's was a menu on the bar
const closeSheet = () => {
  const backTo = S.open && S.fromIdea; if (S.pnl) closePnl(); S.open = null; S.info = false; S.idea = null; S.fromIdea = null; tixBright();
  if (backTo) { openIdea(backTo); return; }   // an event opened from a place goes back to the place
  SHEET.hidden = true; PANEL.innerHTML = ''; document.documentElement.classList.remove('locked'); paint();
};
const go = tab => { const mon = S.mon; S.mon = false; S.oplan = null; if (S.tab === tab && !mon) { scrollTo({ top: 0, behavior: 'smooth' }); return; } S.tab = tab; history.replaceState(null, '', '#' + tab); VIEW.innerHTML = ''; paint(); scrollTo(0, 0); };
const back = () => {
  if (tour) { tourNap = screenNow(); endTour(); return true; }   // 1.15: Back closes a tip first (2.1: and the rest of that screen's tips wait)
  if (closePnl()) return true;   // then a panel
  P?.stop();   // the pairing camera, if it is on
  if (S.tab === 'explore' && SHEET.hidden && findBack()) return true;   // Find: a pin's card, the open map, what's typed, then the sentence
  if (H.length) { restore(H.pop()); return true; }
  // nothing remembered (the app opened from the widget, say): close what is open, then Today, then out
  if (S.open || S.info || S.idea) { closeSheet(); return true; }
  if (S.mon && S.tab === 'plan') { go('plan'); return true; }   // 3.11: Our month, back to Our week
  if (S.tab !== 'today') { go('today'); return true; }
  if (S.sel != null && S.sel !== today()) { S.sel = null; paint(); scrollTo(0, 0); return true; }
  return false;
};
let tt, toastDo = null; const toast = (msg, label = '', fn = null) => { const el = $('#toast'); el.innerHTML = '<span>' + esc(msg) + '</span>' + (fn ? '<button data-act="toastdo">' + esc(label) + '</button>' : ''); toastDo = fn; el.classList.toggle('act', !!fn); el.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => { el.classList.remove('show', 'act'); toastDo = null; }, fn ? 5200 : 2400); };

// 3.16: REFRESH, PRESSED OR PULLED: his calendar at once, Google asked for its newest (what comes in shows by itself: calChanged), then the sites. It
// says when it's done, both ways; the button said nothing before
const refreshAsked = async () => { try { A?.calSyncNow?.(); } catch { } await refresh(); if (!toastDo) toast(S.err ? 'Couldn’t reach every site' : 'Up to date'); };   // never over a message with an Undo on it

// TAPS
const find = id => S.events.find(x => x.id === id) ?? (S.twinOf[id] ? S.events.find(x => x.id === S.twinOf[id]) : null) ?? S.saved[id] ?? askOf(id)?.ev ?? null;   // 2.6: an event two sources listed is the one that stayed
const ACTS = {
  ...SET_ACTS,   // 2.0: Learn the app, the look, the time (settings.js)
  ...OPT_ACTS,   // 3.1: Settings, finding an option, holding something (options.js)
  ...NEXT_ACTS,   // 2.0: the picks and the low-energy day (next.js)
  ...HOME_ACTS,   // 3.0: Home, the dial, one at a time, and Plan it's arrow (home.js)
  ...FIND_ACTS,   // 3.0: the sentence, the sorts, the panels (find.js)
  ...PLACE_ACTS,   // 3.0: Ideas, a place's page, where home is (places.js)
  ...HOMES_ACTS, ...LOW_ACTS,   // 3.12: Home's four layouts, the week's day opened, One screen's week (homes.js)
  ...MONTH_ACTS,   // 3.11: Our month, the switch, a day tapped, her days off (month.js)
  ...WEEK_ACTS,   // 3.0: Our week and its lists, and the way back from everything (week.js)
  ...OUT_ACTS,   // 3.0: outing day (outing.js)
  ...PLAN_ACTS,   // 3.0: Plans, and Plan the week (plans.js)
  toastdo: () => { const f = toastDo; $('#toast').classList.remove('show', 'act'); toastDo = null; f?.(); },
  ...SEND_ACTS,   // 2.0: Share it or Invite them (send.js)
  ...DECIDE_ACTS,   // 2.2: Decide, and Our week's days (decide.js)
  ...WHEN_ACTS,   // 3.15: any plan, any day, any time (when.js)
  ...LINK_ACTS,   // 2.3: events from links, Someday (links.js)
  ...MAP_ACTS,   // 2.3: the map in Find (map.js)
  ...WTAP_ACTS,   // 2.4: the widget, explained, and what its spots open (widgettaps.js)
  ...YEAR_ACTS,   // 2.5: Our year (year.js)
  ...SRC_ACTS,   // 2.6: Event sources, and adding his own (sources.js)
  ...DETAIL_ACTS,   // 2.9: Entry (tickets, sign-up), Did you book it?, I booked it (detail.js)
  ...TIX_ACTS,   // 2.12: tickets and bookings, parking, the steps after leaving, your apps, the widget's email (tix.js)
  tab: b => { const to = b.dataset.tab; if (to === 'plan' && S.tab === 'plan' && S.mon) { MONTH_ACTS.mweek(); return; }   // 3.11: from Our month, Our week is Our week again
    if (to === 'today' && S.tab === 'today' && S.sel != null && S.sel !== today()) { S.sel = null; S.nextI = 0; H.length = 0; paint(); scrollTo(0, 0); return; }   // 3.0: from another day's page, Now is today again
    if (to !== S.tab) { if (to === 'today') H.length = 0; else remember(); } go(to); },
  // hopping from day to day is one step: back returns to where the hopping started
  day: b => ACTS.wday(b),
  open: b => { remember(); openSheet(b.dataset.id); },
  close: () => back(),
  checkin: () => openCheckin(0),
  cinext: () => { S.ci.step = Math.min(CISTEPS.length - 1, S.ci.step + 1); ciFresh(); paintSheet(true); PANEL.scrollTop = 0; },
  ciback: () => { S.ci.step = Math.max(0, S.ci.step - 1); ciFresh(); paintSheet(true); PANEL.scrollTop = 0; },
  // 3.8: the same three on Plan a day (S.info 'mysat') are about its day (plans.js, planDayOf); in the check-in, about the weekend as before
  cienergy: b => { S.ci = { ...(S.ci ?? { step: 0 }), energy: b.dataset.v }; if (S.info === 'mysat') { const d = S.wkplan?.d ?? S.wkday ?? today(); S.wkplan = null; planDayOf(d); paintSheet(); return; } S.wkplan = null; if (weekendOf(satOf(today())).s === 'open') planWeekend(); paint(); },
  wkmore: () => { if (S.wkplan && !S.wkplan.none) S.wkplan.skip = [...(S.wkplan.skip ?? []), S.wkplan.key]; if (S.info === 'mysat') { planDayOf(S.wkplan?.d ?? S.wkday ?? today()); paintSheet(); return; } planWeekend(); paint(); },
  wkok: () => { const o = S.wkplan; if (!o || o.none) return; addPlan({ ...(o.r ? planOfEvent(o.r) : planOfPlace(o.p, o.day, o.start, o.end)), ...(o.r && o.r.start < 0 ? { start: o.start, end: o.end } : {}), rain: o.backup ? { src: o.backup.r ? 'ev' : 'idea', ref: o.backup.r ? o.backup.r.id : o.backup.p.id, title: o.backup.r ? o.backup.r.title : o.backup.p.n } : null }); S.wkplan = null; if (S.info === 'mysat') closeSheet(); toast('Planned for ' + inDay(o.day), 'Undo', () => planBack(planIdOf(o.r ? 'ev' : 'idea', o.r ? o.r.id : o.p.id, o.day))); paint(); },
  wkrest: b => {
    const d = b?.dataset?.d ? +b.dataset.d : null; if (d == null) { S.rest[satOf(today())] = { at: now() }; S.wkplan = null; savePlans(); if (S.info === 'mysat') closeSheet(); toast('Rest weekend, on purpose', 'Undo', () => ACTS.wkunrest()); paint(); return; }
    // 3.8: Plan a day's Keep it empty: on an open weekend the rest weekend, as before (S.rest, by its Saturday); any other day, that day kept
    // free on purpose (S.off, as Keep today empty and her days off keep one)
    const wd = D.partsOf(d).weekday, sat = wd === 0 ? d - 1 : d, wk = (wd === 6 || wd === 0) && sat >= today() && weekendOf(sat).s === 'open';
    if (wk) { S.rest[sat] = { at: now() }; savePlans(); } else { S.off[d] = { at: now() }; saveOff(); }
    S.wkplan = null; if (S.info === 'mysat') closeSheet();
    toast(wk ? 'Rest weekend, on purpose' : (d === today() ? 'Today’s' : D.sayDay(d, { weekday: 'long' }) + '’s') + ' kept free, on purpose', 'Undo', () => { if (wk) { delete S.rest[sat]; savePlans(); } else { delete S.off[d]; saveOff(); } paint(); }); paint();
  },
  wkunrest: () => { delete S.rest[satOf(today())]; savePlans(); paint(); },
  plan: b => { const r = find(b.dataset.id); if (!r) return; const np = planOfEvent(r); if (offOf(np.id)) { rsvpSet(np.id, 'yes'); if (b.dataset.one) closeSheet(); return; } addPlan(np); closePnl(); if (b.dataset.one) closeSheet(); const k = S.plans[np.id]?.lot; if (k) toast('Planned. Park at ' + k.n + (k.walk > 1 ? ', ' + walkWords(k.walk) : ''), 'Change', () => openPnl('lots', { p: np.id })); else toast('Planned for ' + inDay(r.day), 'Undo', () => planBack(np.id)); paint(); },   // 3.6: parking is part of the plan, with no question (3.7: one called off comes back: Going after all)
  plantrip: b => { const p = ideaById(b.dataset.id), d = +b.dataset.d; if (!p) return; addPlan(planOfPlace(p, d, +b.dataset.a, +b.dataset.e)); if (S.idea === p.id) S.iday = d; toast('Planned for ' + inDay(d) + ', around the nap', 'Undo', () => planBack(planIdOf('idea', p.id, d))); paint(); },   // 2.3: a nap-smart day trip
  planidea: b => { const p = ideaById(b.dataset.id), d = +b.dataset.d, a0 = +b.dataset.a, slot = a0 > 0 ? [a0, +b.dataset.e || a0 + 90] : SLOTS(d).find(([a]) => d > today() || a > clock() + 30); if (!p || !slot) return; const np = planOfPlace(p, d, slot[0], slot[1]); if (offOf(np.id)) { rsvpSet(np.id, 'yes'); if (b.dataset.one) closeSheet(); return; } addPlan(np); closePnl(); if (S.idea === p.id) S.iday = d; if (b.dataset.one) closeSheet(); toast('Planned for ' + inDay(d), 'Undo', () => planBack(np.id)); paint(); },
  // 2.8: Your plans: open it, a place's page on its day, Find from the empty list. 3.7: Not going is one tap with Undo, never a second tap
  plans: () => { if (S.open || S.info || S.idea) closeSheet(); if (S.tab !== 'plans') remember(); go('plans'); },   // 2.11: its tab
  pidea: b => { S.iday = +b.dataset.d; remember(); openIdea(b.dataset.id); },
  pfind: () => { closeSheet(); go('explore'); },
  pdrop: b => rsvpSet(b.dataset.p, 'no'),   // the older names for Not going, kept for older taps: one tap now
  unplan: b => callOff(b.dataset.p),
  calback: b => { const p = S.plans[b.dataset.p]; if (!p) return; p.cal = null; delete p.calno; toCal(p); store.set('plans', S.plans); toast(p.cal ? 'It’s in your calendar again' : 'Couldn’t add it to your calendar'); paintSheet(); },   // 2.12
  calask: () => { askedWrite = false; askCalWrite(); },
  outing: b => openOuting(b.dataset.p),
  // 2.0: the outing on one screen: a step ticked, We're leaving (directions open), Running late (it all moves 10 min), Plan B's swap
  ostep: b => { const pl = S.plans[S.out?.id]; if (!pl) return; const k = b.dataset.k; if (k === 'door') { ACTS.ogo({ dataset: { p: pl.id } }); return; } if (k === 'park' || k === 'walk') { const f = k === 'park' ? 'parked' : 'inside'; if (pl[f]) { pl[f] = null; if (k === 'park') pl.inside = null; savePlans(); paintSheet(); } else ACTS[k === 'park' ? 'opark' : 'oin']({ dataset: { p: pl.id } }); return; } pl.steps = { ...pl.steps, [k]: !pl.steps?.[k] }; savePlans(); paintSheet(); },   // 2.12: parked and in, from the steps too
  ogo: b => { const pl = S.plans[b.dataset.p]; if (!pl) return; pl.gone = now(); savePlans(); const o = srcOf(pl), where = o.r ? whereTo(o.r) : o.p ? IDS.whereOf(o.p, pl.day)?.a || '' : pl.place || ''; const toLot = lotGo(pl, where); toast(toLot ? 'Off to ' + pl.lot.n : 'Have a good drive'); paint(); },   // 2.12: to the parking he picked, in his maps app (3.6: or the app's, when it's sure of it)
  odir: b => { const pl = S.plans[b.dataset.p]; if (!pl) return; lotGo(pl, goesTo(pl)); },   // 3.6: the lot until We've parked, then the door
  olate: b => { const pl = S.plans[b.dataset.p]; if (!pl || !setLeave(pl, leaveAt(pl) + 10)) return; toast('Moved 10 min: leave at ' + D.hm(leaveAt(pl))); paint(); },   // 2.12: its calendar entry moves too, in place
  bswap: b => { const pl = S.plans[b.dataset.p]; if (!pl) return; const r = b.dataset.k === 'ev' ? find(b.dataset.id) : null, p = b.dataset.k === 'idea' ? ideaById(b.dataset.id) : null; if (!r && !p) return; const np = r ? planOfEvent(r) : planOfPlace(p, pl.day, pl.start >= 0 ? pl.start : SLOTS(pl.day)[0][0], pl.start >= 0 ? endOf(pl) : SLOTS(pl.day)[0][1]); const back = swapUndo(pl, np.id); swapPlan(pl, np, { swapped: pl.title }); toast('Swapped to ' + np.title, 'Undo', back); paint(); },
  opack: b => { const pl = S.plans[S.out?.id]; if (!pl) return; const k = b.dataset.k, got = pl.pack ?? []; pl.pack = got.includes(k) ? got.filter(x => x !== k) : [...got, k]; pl.st = { ...pl.st, packed: packOf(pl).every(i => pl.pack.includes(i.k)) }; savePlans(); paintSheet(); },
  onote: () => { const pl = S.plans[S.out?.id], k = pl && rateKey(pl); if (!k) return; const v = ($('#onote')?.value ?? '').trim().slice(0, 500); if (v) S.notes[k] = v; else delete S.notes[k]; store.set('notes', S.notes); closePnl(); paintSheet(); toast('Kept for next time'); },
  odone: b => { const pl = S.plans[b.dataset.p]; if (!pl) return; pl.st = { ...pl.st, done: true }; savePlans(); closeSheet(); },
  oswitch: b => { const pl = S.plans[b.dataset.p], bk = pl?.rain; if (!bk) return; const r = bk.src === 'ev' ? find(bk.ref) : null, p = bk.src === 'idea' ? ideaById(bk.ref) : null; if (!r && !p) { toast('The backup isn’t listed anymore'); return; } const np = r ? planOfEvent(r) : planOfPlace(p, pl.day, pl.start, pl.end); const back = swapUndo(pl, np.id); swapPlan(pl, np, { own: undefined, pack: undefined }); toast('Switched to ' + np.title, 'Undo', back); paint(); },
  claim: b => { const id = b.dataset.p, pl = WEB ? S.rplans?.find(x => x.id === id) : S.plans[id]; if (!pl) return; const own = pl.own && mine(pl) ? null : meOwn(); pl.own = own; if (!WEB) store.set('plans', S.plans); if (P?.ready && P.paired()) P.claim(id, own).catch(e => toast('Couldn’t share it just now')); toast(own ? 'You’ve got this' : 'Handed back'); if (S.open || S.idea || S.info) paintSheet(); paint(); },
  tnext: () => { if (!tour) return; if (tour.i < tour.L.length - 1) { tour.i++; showTip(); } else { if (tour.part) partDone(tour.part); endTour(); } },   // 3.5: one of Learn the app's tours, to its end: on to the next
  tback: () => { if (!tour || !tour.i) return; tour.i--; showTip(); },
  tskip: () => { if (!tour) return; const s = screenNow(); for (const t of TIPS) if (t.s === s) S.tips.seen[t.id] = 1; if (tour.part) partDone(tour.part); saveTips(); endTour(); },
  toff: () => { S.tips.on = false; saveTips(); endTour(); toast('Off. The ? at the top of a page still plays them'); if (!SHEET.hidden) paintSheet(); },
  tipq: () => { if (tour) { endTour(); return; } const L = tipsHere(true).filter(t => t.id !== 'q-help3'); if (L.length) startTour(L); else toast('No tips for this page'); },   // 2.7.2: the "?": a second tap stops them
  oplan: b => { const d = +b.dataset.d, pick = planMyDay(d, 'ok', []); S.oplan = pick ? { ...pick, day: d, skip: [] } : { none: true, day: d, skip: [] }; repaint(); },
  oomore: () => { const o = S.oplan; if (!o) return; const skip = [...(o.skip ?? []), o.key].filter(Boolean), pick = planMyDay(o.day, 'ok', skip); S.oplan = pick ? { ...pick, day: o.day, skip } : { none: true, day: o.day, skip }; repaint(); },
  oook: () => { const o = S.oplan; if (!o || o.none) return; addPlan(pickPlan(o)); S.oplan = null; toast('Planned for ' + inDay(o.day)); paint(); },
  ofree: b => { const d = +b.dataset.d; S.off[d] = { at: now() }; saveOff(); S.oplan = null; if (d === today() && S.tab === 'today' && !S.info && !plansOn(d).length) { paint(); scrollTo(0, 0); return; } toast((d === today() ? 'Today’s' : D.sayDay(d, { weekday: 'long' }) + '’s') + ' kept free, on purpose', 'Undo', () => ACTS.ounfree({ dataset: { d: String(d) } })); paint(); },
  ounfree: b => { const d = +b.dataset.d; delete S.off[d]; if (S.rest[d] || S.rest[d - 1]) { delete S.rest[D.partsOf(d).weekday === 0 ? d - 1 : d]; savePlans(); } saveOff(); paint(); },
  rtap: b => { if (!S.rate) return; S.rate.note = $('#rnote')?.value ?? S.rate.note; const k = b.dataset.k, v = S.rate.taps?.[k] ?? 0; S.rate.taps = { ...S.rate.taps, [k]: v === 0 ? 1 : v === 1 ? -1 : 0 }; paintSheet(); },
  ratex: b => { ACTS.rateno(b); closeSheet(); }, oplanx: () => { S.oplan = null; repaint(); },
  rpick: b => { if (!S.rate) return; S.rate.note = $('#rnote')?.value ?? S.rate.note; const k = b.dataset.k; S.rate[k] = S.rate[k] === b.dataset.v ? null : b.dataset.v; paintSheet(); },
  rsave: () => { rateSave(); toast('Saved. The picks learn from it'); closeSheet(); },
  rateit: b => openRate(b.dataset.p),
  rateno: b => { const pl = S.plans[b.dataset.p]; if (!pl) return; pl.st = { ...pl.st, done: true }; pl.skipRate = true; savePlans(); paint(); },
  locon: () => A?.askLoc?.(), locno: () => { S.prefs.locNo = true; store.set('prefs', S.prefs); toast('Settings turns it on later'); paint(); },
  cifav: () => { S.prefs.herfav = ($('#herfav')?.value ?? '').split(',').map(x => x.trim()).filter(Boolean).slice(0, 12); store.set('prefs', S.prefs); S.ci.favEdit = false; S.ci.herSkip = []; paintSheet(); },
  cifavedit: () => { S.ci.favEdit = true; paintSheet(); },
  ciherplan: () => { const s = forHer(); if (!s) return; if (s.r) addPlan(planOfEvent(s.r)); else { const slot = SLOTS(s.d)[0]; addPlan(planOfPlace(s.p, s.d, slot[0], slot[1])); } toast('Planned'); paint(); },
  cisend: () => { if (!WEB && P?.ready && P.paired()) { S.week = { at: now(), wk: ciWeek(), text: weekSummary() }; store.set('week', S.week); share(); toast('Sent to ' + hers() + ' app'); paint(); } else shareOut('The week ahead', weekSummary()); },
  cidone: () => finishCheckin(),
  notifyon: () => { A?.askNotify?.(); },
  pairshow: () => openPair('show'),
  ask: async b => { const r = find(b.dataset.id); if (!r) return; S.askEdit = null; try { await P.ask(r); toast('Asked ' + (askName() || 'them')); } catch (e) { toast('Couldn’t ask (' + e.message + ')'); } },
  ayes: b => answer(b.dataset.id, 'yes'), ano: b => answer(b.dataset.id, 'no'),
  asend: b => { const t = ($('#askmsg')?.value ?? '').trim(); if (!t) { $('#askmsg')?.focus(); return; } $('#askmsg')?.blur(); closePnl(); answer(b.dataset.id, 'said', t); },
  achange: b => { S.askEdit = b.dataset.id; if (S.open === b.dataset.id) paintSheet(); else ACTS.open(b); },
  adrop: async b => { try { await P.drop(b.dataset.id); toast('Taken back'); } catch (e) { toast('Couldn’t take it back (' + e.message + ')'); } },
  pairscan: () => openPair('scan'),
  pairs: () => { S.unpair = false; openPage('pairs'); }, pairdone: () => { const n = ($('#pairname')?.value ?? '').trim(); if (n && n !== P.name()) { P.name(n); P.hello(WEB ? 'web' : 'android').catch(() => {}); } back(); },
  unpair: async () => { if (!S.unpair) { S.unpair = true; paintSheet(); setTimeout(() => { if (S.unpair) { S.unpair = false; if (['pairs', 'her'].includes(S.info)) paintSheet(); } }, 5000); return; } S.unpair = false; await P.leave(); memberOff?.(); memberOff = null; S.members = {}; asksOff?.(); asksOff = null; S.asks = {}; plansOff?.(); plansOff = null; sentPlans = {}; S.rplans = null; if (WEB) { feedOff?.(); feedOff = null; } else sharedJ = ''; toast('This phone stopped sharing'); if (S.info) paintSheet(); else paint(); },
  info: () => { remember(); openInfo(); },
  save: b => { const r = find(b.dataset.id); if (!r) return; if (S.saved[r.id]) { const was = S.saved[r.id]; delete S.saved[r.id]; toast('Removed from Saved', 'Undo', () => { S.saved[r.id] = was; store.set('saved', S.saved); paint(); }); } else { S.saved[r.id] = r; toast('Saved'); } store.set('saved', S.saved); paint(); },
  refresh: () => refreshAsked(),
  unit: b => { S.prefs.unit = b.dataset.u || (S.prefs.unit === 'C' ? 'F' : 'C'); store.set('prefs', S.prefs); paint(); },
  askcal: () => { if (S.calState === 'blocked') A?.settings(); else A?.askCalendar(); },
  nocal: () => { S.prefs.calCard = false; store.set('prefs', S.prefs); paint(); toast('You can connect it later, in Settings'); },
  // her shifts: which entries they are lives in the phone's settings only
  booked: b => { const r = find(b.dataset.id); if (!r) return; S.book[D.seriesOf(r)] = { s: 'booked', id: r.id, r, at: now() }; store.set('book', S.book); const pid = planIdOf('ev', r.id, r.day); if (S.plans[pid]) { S.plans[pid].st = { ...S.plans[pid].st, booked: true }; savePlans(); toCal(S.plans[pid]); } else addPlan({ ...planOfEvent(r), st: { booked: true, packed: false, done: false } }); paint(); bookedSaid(S.plans[pid], 'Marked booked, and planned'); },   // 1.16: booked is a plan, and goes on his calendar
  remind: b => { const r = find(b.dataset.id), o = r && S.reg[r.lid]?.opens; if (!o) return; calAdd({ title: 'Sign-up opens: ' + r.title, begin: o, end: o + 15 * 60000, allDay: false, where: '', about: r.url }); },
  bskip: b => { const k = b.dataset.k, was = S.book[k]; S.book[k] = { s: 'skip', at: now() }; store.set('book', S.book); paint(); toast('Skipped', 'Undo', () => { if (was) S.book[k] = was; else delete S.book[k]; store.set('book', S.book); paint(); }); },
  bunskip: () => { for (const k in S.book) if (S.book[k].s === 'skip') delete S.book[k]; store.set('book', S.book); paint(); },
  bunmark: b => { delete S.book[b.dataset.k]; store.set('book', S.book); paint(); },
  schedok: () => { delete S.prefs.newSched; store.set('prefs', S.prefs); paint(); },
  askoff: () => { const L = askOff(); if (L.length) shareOut('Days to ask off', 'Days to ask off, for things to book:\n' + L.map(o => shortDay(o.r.day) + ': ' + o.r.title).join('\n')); },
  wplace: b => { remember(); S.iday = +b.dataset.d; openIdea(b.dataset.id); },
  adjust: b => { const d = +b.dataset.d; S.adjust = S.adjust === d ? null : d; paint(); },
  wreset: b => { const d = +b.dataset.d; const w0 = famWin(); setWin(d, w0[0], w0[1]); paint(); },
  settings: () => A?.settings(),
  url: b => A ? A.open(b.dataset.url) : window.open(b.dataset.url),
  dir: b => { const r = find(b.dataset.id); if (!r) return; navTo(whereTo(r)); },   // 2.12: in his maps app (Settings, You)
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
  ishare: b => SEND_ACTS.sendopen({ dataset: { k: 'idea', id: b.dataset.id, d: String(ideaDay()), m: 'share' } }),
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; ACTS[b.dataset.act]?.(b, e); });   // 2.1: a menu's choice closes the menu
// 1.15: the tour follows whatever the screen shows: a new screen's tips, or a tip moved by a redraw
if (!BG) { S.tips.seen ??= {}; let mo = 0; const look = () => { clearTimeout(mo); mo = setTimeout(() => { if (tour) showTip(); else maybeTour(); }, 120); }; new MutationObserver(look).observe(VIEW, { childList: true }); new MutationObserver(look).observe(PANEL, { childList: true }); addEventListener('resize', look); look(); }
document.addEventListener('error', e => { if (e.target?.tagName === 'IMG') e.target.remove(); }, true);   // a picture that doesn't load leaves the drawing under it
let qT = 0; document.addEventListener('input', e => { if (e.target.id !== 'q') return; S.q = e.target.value; $('#clearq').hidden = !S.q; $('#fbtns').hidden = !!S.q; clearTimeout(qT); qT = setTimeout(() => { S.fmore = S.fneed = false; if (S.tab === 'explore') exploreParts(); }, 110); });
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('a[role=button]')) { e.preventDefault(); e.target.click(); return; } if (e.key === 'Escape') back(); if (e.key === 'Enter' && e.target.id === 'q') e.target.blur(); if (e.key === 'Enter' && e.target.id === 'askmsg') { e.preventDefault(); ACTS.asend(e.target); } if (e.key === 'Enter' && e.target.id === 'offnote') { e.preventDefault(); ACTS.offnotesave(e.target); } });
// left open: every 5 minutes, what is over goes and his calendar is read again; a new day or old news brings a refresh
setInterval(() => { if (BG || document.visibilityState !== 'visible') return; if (stale()) { refresh(); return; } calNow().then(dayOfRun); }, 5 * 60000);

// START: what was kept shows at once, then the newest
if (BG) {
  (async () => {
    try { await readCalendar(); calGone(); if (FORCE || stale()) await refresh(); await details(); await Promise.race([shareNow(), new Promise(r => setTimeout(r, 10000))]); }
    catch (e) { console.log('widget refresh: ' + e.message); BOOT.fail('widget refresh', e); }
    try { A?.widget?.(JSON.stringify(widgetModel())); A?.nudges?.(JSON.stringify(nudgesOf())); A?.leave?.(JSON.stringify(outingsOut())); A?.countdown?.(JSON.stringify(countdownOf())); } catch (e) { BOOT.fail('widget refresh', e); } finally { A?.done?.(); }
  })();
} else {   // 2.0: an else, not a return: the parts are classic scripts, where a return at the top isn't allowed
// 3.8: each step of the start on its own (BOOT.step, boot.js): one that throws is written down, and the rest, the first paint and ready
// still come. Before, any one stopped everything after it, and the start picture stayed
BOOT.lap('scripts');
BOOT.step('setRoom', () => { if (!WEB) setRoom(A?.room?.() ?? '24,16,0'); });   // her iPhone's room at the top and bottom comes from web.css
// once the page or an event's panel scrolls, the clock and icons get a backing
addEventListener('scroll', () => { document.documentElement.classList.toggle('scrolled', scrollY > 4); tone(); }, { passive: true });
// 3.10: PULL DOWN FOR THE NEWEST, on any tab, from its very top. A sideways swipe, a panel, an open event and the map keep their own drags
if (!WEB) BOOT.step('pull', () => {
  const P = document.createElement('div'); P.id = 'pull'; P.setAttribute('aria-hidden', 'true'); P.innerHTML = ic('refresh'); document.body.append(P); let y0 = null, x0 = 0, d = 0;
  const put = (y, on) => { P.style.opacity = on; P.style.transform = 'translateY(' + y + 'px)'; }, home = () => { P.classList.add('go'); P.classList.remove('spin'); put(-64, 0); };
  // only a touch that starts at the very top is followed, and only then with a listener that can hold the page still (or the WebView would
  // send its moves five times a second, and the arrow would jump)
  const stop = () => { y0 = null; removeEventListener('touchmove', move); }, move = e => {
    if (y0 == null) return; const t = e.touches[0], dy = t.clientY - y0; if (scrollY > 0 || heldAt?.on || dy < -4 || (dy < 24 && Math.abs(t.clientX - x0) > Math.abs(dy) + 6)) { stop(); home(); return; }
    if (dy > 0 && e.cancelable) e.preventDefault(); d = Math.max(0, dy); put(Math.min(96, d * .5) - 40, Math.min(1, Math.max(0, (d - 20) / 60))); P.firstElementChild.style.transform = 'rotate(' + Math.round(d * 2) + 'deg)';
  };
  addEventListener('touchstart', e => {
    stop(); d = 0; if (e.touches.length !== 1 || scrollY > 0 || !SHEET.hidden || S.pnl || S.fmap || S.imap || e.target.closest?.('#deck, .slide, .map, .lmap, input, [data-drag], .hdrag')) return;
    y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; P.classList.remove('go'); addEventListener('touchmove', move, { passive: false });
  }, { passive: true });
  addEventListener('touchcancel', () => { if (y0 != null) { stop(); home(); } }, { passive: true });
  addEventListener('touchend', async () => {
    if (y0 == null) return; stop(); P.classList.add('go'); if (d < 130) { home(); return; }
    P.firstElementChild.style.transform = ''; P.classList.add('spin'); put(24, 1); try { await refreshAsked(); } catch { } home();
  }, { passive: true });
});
PANEL.addEventListener('scroll', () => { SHEET.classList.toggle('scrolled', PANEL.scrollTop > 200); tone(); }, { passive: true });
for (const [k, f] of [['takeWidgetSkips', () => takeWidgetSkips()], ['takeWidgetStars', () => takeWidgetStars()], ['takeRest', () => takeRest()], ['takeRates', () => takeRates()], ['takeLeft', () => takeLeft()], ['takeLate', () => takeLate()], ['tidyPlans', () => tidyPlans()], ['tixMigrate', () => tixMigrate()], ['tixTidy', () => tixTidy()]]) BOOT.step(k, f);
S.tab = { saved: 'plan', now: 'today', find: 'explore', week: 'plan' }[location.hash.slice(1)] ?? (['today', 'explore', 'ideas', 'plan', ...(WEB ? [] : ['plans'])].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'today');
BOOT.step('pastEvents', () => { if (D.dayOf(S.at) !== today()) S.events = S.events.filter(r => r.day >= today()); });
BOOT.step('addLights', () => addLights());
S.snag = BOOT.snag();   // 3.8: this start, or the one before, had a problem: Home says so once (snagLine)
BOOT.step('paint', () => paint());
BOOT.ready();
BOOT.step('first', () => { const to = A?.first?.(); if (to) window.FEnative.go(JSON.parse(to)); else newsAuto(); });   // a tap on the widget; 3.5: or What's new, once after an update
BOOT.step('readCalendar', () => readCalendar().then(() => { fresh(); paint(); share(); dayOfRun(); }));
BOOT.step('refresh', () => { if (now() - S.at > 3 * HOUR || !S.events.length || D.dayOf(S.at) !== today()) refresh(); else { details(); places(); bookDetails(); } });
S.members = {}; S.asks = {};
BOOT.step('pairing', () => { if (P?.ready && P.paired()) { watchMembers(); watchAsks(); watchPlans(); startFeed(); } });
}
// the paintings, ready before they're needed: they're in the app, so this only keeps them at hand
if (!BG && !WEB) setTimeout(() => { const L = Object.keys(ART).filter(k => ART[k].length > 2); window.__art = []; const next = () => { const k = L.shift(); if (!k) return; const i = new Image(); i.onload = i.onerror = () => setTimeout(next, 30); i.src = 'art/' + k + '.webp'; window.__art.push(i); }; next(); }, 2500);
window.FE = { S, H, refresh, readCalendar, paint, openSheet, openIdea, back, crowd, widgetModel, ideas: IDS, ACTS, today, dayOfRun, destOf };   // 2.0: ACTS, today and dayOfRun for the tests
