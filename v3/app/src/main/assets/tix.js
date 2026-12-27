'use strict';
// Lexington Family Events 3.0: tickets and bookings, parking, the steps after leaving, the widget's email and which calendar.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).
// Asked for on 23 Dec 08:29: "save/bank/store any purchased tickets, reservations, booking information inside the app itself, tied to the
// trip that's planned, and is part of the step by step day of action plan": leaving, driving (with parking: the closest likely open,
// a pass, change for a meter), parked, then the walk in with every ticket popping up; viewable any time, and a little box on each
// plan in Plans saying whether they're saved. What the pros say, built in:
//  - everything for a trip in one place, before the day: screenshots, PDFs, confirmation numbers, links (TripIt's way)
//  - tickets whose code changes every few seconds (Ticketmaster SafeTix, AXS) only scan in their own app, so a screenshot won't do:
//    they're kept as "in its app", and opened once before leaving, while there's signal
//  - at the door: the screen all the way up, each ticket a swipe apart, the confirmation number as a backup, the phone charged
//  - parking: planned ahead, free or paid and how to pay, and a note of where you parked
// Only on his phone (his answer, 23 Dec): sealed with a key in its security chip (Sealed.java), never backed up, never sent, not to
// her phone either. Her app has none of it.

// THE TICKETS: S.tix = { [plan id]: { t: title, d: day, L: [ticket] } }. A ticket: { k: kind (pic, pdf, code, app, link), w: what
// it is (ticket, res, park), who ('' is all of us), n: its name, c: a confirmation number, app: the app it lives in, url, id and p:
// its pictures (Tix.java) and how many pages, at }
const TIXON = !WEB && typeof A?.sealRead === 'function';
let tixLocked = false;   // sealed but not readable now: nothing is written over it
const tixLoad = () => {
  if (!TIXON) return {};
  const raw = String(A.sealRead('tix') ?? '');
  if (raw === '!') { tixLocked = true; return {}; }
  try { const o = raw ? JSON.parse(raw) : {}; return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; }
};
S.tix = tixLoad();
const tixSave = () => {
  if (!TIXON) return false;
  if (tixLocked) { toast('The tickets are locked right now. Close the app and open it again'); return false; }
  const ok = A.sealWrite('tix', JSON.stringify(S.tix)) === true;
  if (!ok) toast('Couldn’t lock the tickets away');
  return ok;
};
const tixOf = id => S.tix[id]?.L ?? [];
const TIXW = [['ticket', 'Ticket', 'ticket'], ['res', 'Reservation', 'calendar'], ['park', 'Parking pass', 'parking']];
const tixWhat = t => (TIXW.find(x => x[0] === t.w) ?? TIXW[0])[1];
const tixAdd = (pid, t) => {
  const pl = S.plans[pid]; if (!pl || !TIXON) return false;
  const e = S.tix[pid] ??= { t: pl.title, d: pl.day, L: [] };
  e.t = pl.title; e.d = pl.day; e.L.push({ at: now(), w: 'ticket', who: '', ...t });
  if (!tixSave()) { e.L.pop(); if (!e.L.length) delete S.tix[pid]; return false; }
  if (!pl.st?.booked) { pl.st = { ...pl.st, booked: true }; savePlans(); }   // saving one marks it booked (Plans, Your plan)
  if (pl.cal) reCal(pl);   // 3.5: its calendar entry says the tickets are in the app (never what they are)
  return true;
};
const tixRemove = (pid, i) => {
  const L = tixOf(pid), t = L[i]; if (!t) return;
  L.splice(i, 1);
  if (t.id) try { A.tixDrop(t.id); } catch { }
  if (!L.length) delete S.tix[pid];
  tixSave();
  if (S.plans[pid]?.cal) reCal(S.plans[pid]);   // 3.5: the last one gone: its calendar entry stops saying so
};
// a plan that moved or was swapped (another day of it, Plan B): its tickets go with it
const tixMove = (from, to) => {
  if (!S.tix[from] || from === to) return;
  const e = S.tix[from], p = S.plans[to];
  S.tix[to] = { t: p?.title ?? e.t, d: p?.day ?? e.d, L: [...(S.tix[to]?.L ?? []), ...e.L] };
  delete S.tix[from]; tixSave();
  if (p?.cal) reCal(p);   // 3.5: the plan they moved to says so in its calendar entry
};
// two months after their day, tickets go (their pictures too)
const tixTidy = () => {
  if (!TIXON || tixLocked) return;
  const t = today(); let n = 0;
  for (const [id, e] of Object.entries(S.tix)) if ((e?.d ?? t) < t - 60) { for (const x of e.L ?? []) if (x.id) try { A.tixDrop(x.id); } catch { } delete S.tix[id]; n++; }
  if (n) tixSave();
};
// 1.13's "Tickets: a confirmation, or a note" field becomes a saved confirmation number, once
const tixMigrate = () => {
  if (!TIXON || tixLocked) return;
  const L = Object.values(S.plans).filter(pl => pl.conf); if (!L.length) return;
  for (const pl of L) { const e = S.tix[pl.id] ??= { t: pl.title, d: pl.day, L: [] }; if (!e.L.some(x => x.k === 'code' && x.c === pl.conf)) e.L.push({ at: now(), k: 'code', w: 'ticket', who: '', n: 'Confirmation', c: pl.conf }); }
  if (A.sealWrite('tix', JSON.stringify(S.tix)) === true) { for (const pl of L) delete pl.conf; store.set('plans', S.plans); }
};
// does it need tickets or a booking? Sign-ups, paid entry, a place that charges. He can say a plan doesn't
const tixNeed = pl => { const o = srcOf(pl); return !pl.maybe && pl.src !== 'invite' && !!(needsBook(pl) || pl.need || (o.r && !o.r.free && !o.r.deal) || (o.p && o.p.cost && !/^free/i.test(o.p.cost))); };
const tixCount = L => { const by = {}; for (const t of L) by[t.w || 'ticket'] = (by[t.w || 'ticket'] ?? 0) + 1;
  return Object.entries(by).map(([w, n]) => n + ' ' + (w === 'res' ? (n === 1 ? 'reservation' : 'reservations') : w === 'park' ? (n === 1 ? 'parking pass' : 'parking passes') : n === 1 ? 'ticket' : 'tickets')).join(', '); };
// THE TICKETS PAGE (S.info = 'tix', S.tixPlan): what you show at the door comes first; then adding one: what it is, whose, and where it is now
const tixKindIcon = t => t.k === 'code' ? 'tag' : t.k === 'app' ? 'phone' : t.k === 'link' ? 'web' : t.k === 'pdf' ? 'list' : 'camera';
const tixSub = t => t.k === 'code' ? t.c : t.k === 'app' ? 'Opens in ' + (t.n || 'its app') : t.k === 'link' ? 'Opens ' + (D.hostOf(t.url) || 'its page') : t.k === 'pdf' ? (t.p > 1 ? 'A PDF, ' + nw(t.p) + ' pages' : 'A PDF') : 'A picture';
const whoChoices = () => { const kid = S.prefs.kid?.name, her = herName() || ''; return [['', 'Everyone’s'], ['Me', 'Mine'], [her || 'Her', her ? her + '’s' : 'Hers'], [kid || 'Little one', kid ? kid + '’s' : 'The little one’s']]; };
const tixWhose = w => (whoChoices().find(x => x[0] === (w || '')) ?? [w, w + '’s'])[1], tixThing = t => (t.w === 'res' ? 'reservation' : 'ticket'), tixName = t => (t.w === 'park' ? 'Parking pass' : (!t.who ? '' : t.who === 'Me' ? 'My ' : t.who === 'Her' ? 'Her ' : tixWhose(t.who) + ' ') + tixThing(t)), tixNext = t => (t.w === 'park' ? 'the parking pass' : t.who === 'Me' ? 'your ' + tixThing(t) : t.who ? tixWhose(t.who).replace(/^The /, 'the ').replace(/^Hers$/, 'her') + ' ' + tixThing(t) : 'the next ' + tixThing(t));
const TIXK = [['pic', 'A screenshot or photo', ''], ['link', 'A link to its page', ''], ['file', 'A PDF, or any file', ''], ['code', 'A confirmation number', ''], ['app', 'In an app', 'Ticketmaster, Eventbrite or AXS']];
const tixChoose = d => '<p class="lab">What is it?</p>' + U.chs(TIXW.map(([k, w]) => U.ch(w, 'tixw', { w: k }, { on: d.w === k }))) + '<p class="lab">Whose is it?</p>' + U.chs(whoChoices().map(([k, w]) => U.ch(esc(w), 'tixwho', { who: k }, { on: d.who === k })));
const tixFace = t => (t.k === 'pic' || t.k === 'pdf') && t.id ? '<img src="tix/' + esc(t.id) + '-0" alt="">' : t.k === 'code' ? '<b class="tnum">' + esc(t.c) + '</b>' : '<span class="tico">' + ic(tixKindIcon(t)) + '</span>';
const tixView = () => {
  const pl = S.plans[S.tixPlan]; if (!pl) return U.plain('Tickets', '', { say: 'This plan isn’t planned any more.' });
  const L = tixOf(pl.id), d = S.tixD ??= { w: 'ticket', who: '' }, f = S.tixForm, k = esc(pl.title + ', ' + (pl.day < today() + 7 ? dayWord(pl.day).replace(/^To/, 'to') : monDay(pl.day))), art = artOfPlan(pl), W0 = (h, body, say, b) => U.plain(h, '<div class="in" style="margin-top:22px">' + body + '</div>', { k, say, art, b });
  if (f === 'code') return W0('Its number', '<label class="fld"><input id="tixc" type="text" maxlength="60" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="The confirmation or booking number"></label><p class="lab">A note, if you like</p><label class="fld">' + ic('note') + '<input id="tixn" type="text" maxlength="80" placeholder="Whose name it’s under, or the table" autocomplete="off"></label>', 'The confirmation or booking number.', U.btn('Cancel', 'tixadd', { k: '' }) + U.gold('Save it', 'tixsave', { k: 'code' }, { i: 'check' }));
  if (f === 'link') return W0('Its link', '<label class="fld">' + ic('web') + '<input id="tixu" type="url" maxlength="600" placeholder="https://" autocomplete="off" spellcheck="false" aria-label="The link to the tickets"></label>', 'From the email, or their site.', U.btn('Cancel', 'tixadd', { k: '' }) + U.gold('Save it', 'tixsave', { k: 'link' }, { i: 'check' }));
  if (f === 'app') {
    let list = []; try { list = JSON.parse(A?.apps?.('tix') ?? '[]'); } catch { }
    const fit = list.filter(a => a.fit), rest = list.filter(a => !a.fit), row = a => U.row(esc(a.n), '', { act: 'tixsave', d: { k: 'app', pkg: a.p, n: a.n }, pic: '<span class="appl">' + esc(a.n.charAt(0)) + '</span><img class="appi" src="appicon/' + encodeURIComponent(a.p) + '.png" alt="" loading="lazy">' });
    return W0('Which app is it in?', (fit.length ? U.rows(fit.map(row), 'apps') : '<p class="para">No ticket or wallet apps found. Pick it from all your apps.</p>') + (rest.length ? (S.tixAll || !fit.length ? '<div style="margin-top:24px">' + U.rows(rest.map(row), 'apps') + '</div>' : '<div style="margin-top:24px">' + U.chs([U.ch('Every other app', 'tixall', null, { n: rest.length })]) + '</div>') : ''), 'Codes that change every few seconds only scan there, so a screenshot won’t work.', U.btn('Cancel', 'tixadd', { k: '' }, { c: 'w1' }));
  }
  let h = '';
  if (tixLocked) h += '<div class="in" style="margin-top:24px"><div class="warn">' + ic('alert') + '<div><h3>Locked right now</h3><p class="s">The phone couldn’t open the tickets’ lock. Close the app, and open it again.</p></div></div></div>';
  if (L.length) {
    const t0 = L[0], e = S.tixEdit, row = (t, i) => { const drop = S.tixDrop === pl.id + ':' + i; return U.row(esc(cap(tixName(t))), esc(tixSub(t)), { act: e ? null : 'tixshow', d: { p: pl.id, i }, r: e ? U.sm(drop ? 'Tap again' : 'Remove', 'tixdrop', { p: pl.id, i }, { c: drop ? 'n' : '', label: 'Remove ' + tixName(t) }) : 'right', label: tixName(t) + ', ' + tixSub(t) + '. Shows it' }); };
    h += '<div class="in" style="margin-top:22px"><button class="qrc"' + U.act('tixshow', { p: pl.id, i: 0 }) + ' aria-label="' + esc(tixName(t0) + ', full screen and bright') + '">' + tixFace(t0) + '<b>' + esc(cap(tixName(t0))) + '</b>' + (t0.k === 'code' ? (t0.n ? '<small>' + esc(t0.n) + '</small>' : '') : '<small>' + esc(tixSub(t0)) + '</small>') + '</button><p class="m" style="text-align:center;margin-top:12px">Tap it for full brightness.</p></div>' +
      '<div class="in" style="margin-top:28px">' + (L.length > 1 || e ? U.rows((e ? L : L.slice(1)).map((t, i) => row(t, e ? i : i + 1))) : '') + '<p class="links" style="margin-top:' + (L.length > 1 || e ? 20 : 0) + 'px !important">' + U.a(e ? 'Done' : L.length > 1 ? 'Take one off' : 'Take it off', 'tixedit') + '</p></div>';
  }
  h += '<div class="in' + (L.length ? ' sec' : '') + '"' + (L.length ? '' : ' style="margin-top:20px"') + '>' + (L.length ? U.hd('Add another') : '') + tixChoose(d) + '<p class="lab">Where is it now?</p>' + U.rows(TIXK.map(([k1, w, s]) => U.row(w, s, { act: 'tixadd', d: { k: k1 } })), 'tight') + '</div>';
  if (!L.length) h += U.head('What helps at the door') + U.line([{ t: 'Now', i: 'ticket', h: 'Save them here', p: 'Screenshots and files work with no signal.' }, { t: 'Before', i: 'phone', h: 'Open app tickets once', p: 'So they’re loaded. And charge your phone.' }, { t: 'There', i: 'sun', h: 'The screen goes all the way up', p: 'Swipe to the next person’s.', c: 'end' }]);
  h += '<div class="in" style="margin-top:32px">' + (!L.length && tixNeed(pl) ? '<p style="margin-bottom:18px">' + (pl.tixNo ? 'Marked as not needed. ' + U.a('Undo', 'tixno', { p: pl.id }) : U.a('No tickets needed for this one', 'tixno', { p: pl.id })) + '</p>' : '') + U.note('Locked on this phone. Never backed up or sent, not even to ' + esc(herName() ? herName() + '’s' : 'her') + ' phone.', 'lock') + '</div>';
  return U.plain('Tickets', h, { k, say: L.length ? '' : 'Save them now, so you’re not looking in line.', art });
};

// THE VIEWER (S.info = 'tixshow', S.tixS = { p, i }): one ticket a screen on black, the screen all the way up, swipe to the next
const tixOrder = (pid, only) => { const L = tixOf(pid).map((t, i) => ({ t, i })); return only === 'park' ? [...L.filter(x => x.t.w === 'park'), ...L.filter(x => x.t.w !== 'park')] : only === 'in' ? [...L.filter(x => x.t.w !== 'park'), ...L.filter(x => x.t.w === 'park')] : L; };
const tixPage = ({ t, i }) => {
  const nm = cap(tixName(t)), img = n => '<img src="tix/' + esc(t.id) + '-' + n + '" alt="' + esc(nm + (t.p > 1 ? ', page ' + (n + 1) : '')) + '">', open = (icon, h, p, btn) => '<div class="code"><span class="tico">' + ic(icon) + '</span><b>' + h + '</b><small>' + p + '</small>' + btn + '</div>';
  const body = (t.k === 'pic' || t.k === 'pdf') && t.id ? Array.from({ length: t.k === 'pic' ? 1 : Math.max(1, Math.min(6, t.p || 1)) }, (_, n) => '<div class="tpaper">' + img(n) + '</div>').join('')
    : t.k === 'code' ? '<div class="code"><small>' + esc(t.n && t.n !== 'Confirmation' ? t.n : nm) + '</small><b class="tnum' + (t.c.length > 14 ? ' long' : '') + '">' + esc(t.c) + '</b><small>Show this at the door or the box office.</small></div>'
    : t.k === 'app' ? open('phone', esc('It’s in ' + (t.n || 'its app')), 'Its code changes every few seconds, so it only scans there.', U.gold(esc('Open ' + (t.n || 'the app')), 'tixapp', { pkg: t.app, n: t.n || '' }))
    : t.k === 'link' ? open('web', esc(D.hostOf(t.url) || 'Its page'), 'The tickets are on their page.', U.gold('Open it', 'url', { url: t.url })) : open('alert', 'This one can’t be shown', 'Its picture is missing. Remove it, and save it again.', '');
  return '<section class="tpage" data-i="' + i + '" data-n="' + esc(tixNext(t)) + '" aria-label="' + esc(nm) + '">' + body + '</section>';
};
const tixShowView = () => {
  const s = S.tixS ?? {}, pl = S.plans[s.p], L = pl ? tixOrder(pl.id, s.only) : [], t = today(), c = clock(), m = pl && pl.day === t && pl.start >= 0 ? pl.start - c : null, sub = !pl ? '' : m == null ? shortDay(pl.day) + (pl.start >= 0 ? ', ' + D.hm(pl.start) : '') : m > 0 && m < 240 ? cap(hmS(pl.start)) + ', starts in ' + (m < 20 ? plur(m, 'minute') : durSay(m)) : hmS(pl.start);
  const top = '<div class="tv-top">' + U.rb('x', 'close', null, 'Close') + '<div><h3>' + esc(pl ? pl.title : 'Tickets') + '</h3><p class="s tv-n" aria-live="polite">' + esc(sub) + '</p></div>' + (pl ? U.rb('adjust', 'tix', { p: pl.id }, 'Change the tickets') : '<i></i>') + '</div>';
  if (!L.length) return '<div class="pg tshow" data-h="250" data-c=".02">' + top + '<p class="s" style="text-align:center;margin-top:80px">No tickets saved for this plan.</p></div>';
  const many = L.length > 1, inn = pl.day === t && !pl.inside && !pl.left && pl.start >= 0 && c < endOf(pl);
  const own = L.some(x => x.t.k === 'app' || x.t.k === 'link'), we = own ? U.btn('We’re in', 'oin', { p: pl.id }, { i: 'check', c: 'w1' }) : U.gold('We’re in', 'oin', { p: pl.id }, { i: 'check' });   // one gold button a screen: a ticket with its own (Open it) keeps it, and We're in is a plain one
  return '<div class="pg tshow" data-h="250" data-c=".02">' + top + '<div class="tstrip" tabindex="0" aria-label="Tickets, swipe for the next">' + L.map(tixPage).join('') + '</div>' + (many ? '<div class="tfoot">' + U.dots(L.length, 0) + '<p class="s" id="tixnx">Swipe for ' + esc(tixNext(L[1].t)) + '.</p></div>' : '') + '<div class="bar">' + (many ? U.btn('Next one', 'tixstep', { d: 1 }, { i: 'right', c: inn ? '' : 'w1' }) : '') + (inn ? we : many ? '' : U.btn('Done', 'close', null, { c: 'w1' })) + '</div></div>';
};
// the screen at full brightness and kept on while the viewer is open, and back to normal after, whichever way it closes
let brightNow = false;
const tixBright = () => {
  const want = !BG && !SHEET.hidden && S.info === 'tixshow';
  if (want === brightNow || !A?.bright) return;
  brightNow = want; try { A.bright(want); } catch { }
};
const tixAt = () => { const st = $('.tstrip'); return st ? Math.round(st.scrollLeft / Math.max(1, st.clientWidth)) : 0; };
const tixGo = k => { const st = $('.tstrip'); if (!st) return; const n = st.children.length, i = ((k % n) + n) % n; st.scrollTo({ left: i * st.clientWidth, behavior: still() ? 'auto' : 'smooth' }); tixMark(i); };
const tixMark = i => { const st = $('.tstrip'), n = st?.children.length ?? 0, nx = $('#tixnx'); document.querySelectorAll('.tshow .dds i').forEach((e, k) => e.classList.toggle('on', k === i)); if (nx && n > 1) nx.textContent = (i + 1) + ' of ' + n + (i < n - 1 ? '. Swipe for ' + st.children[i + 1].dataset.n + '.' : '.'); if (S.tixS) S.tixS.at = i; };
document.addEventListener('scroll', e => { if (e.target?.classList?.contains('tstrip')) tixMark(tixAt()); }, true);
// after a repaint, the viewer stays on the ticket it was on
const tixAfter = () => { tixBright(); if (S.info === 'tixshow' && S.tixS?.at) { const st = $('.tstrip'); if (st && tixAt() !== S.tixS.at) { st.scrollLeft = S.tixS.at * st.clientWidth; tixMark(S.tixS.at); } } };
const openTix = (pid, only = null) => { if (!tixOf(pid).length) { openTixPage(pid); return; } S.tixS = { p: pid, only, at: 0 }; openPage('tixshow'); };
const openTixPage = pid => { S.tixPlan = pid; S.tixForm = null; S.tixDrop = null; S.tixAll = false; S.tixEdit = false; openPage('tix'); };

// DIRECTIONS IN HIS APP (Settings, Your apps: Waze for him). Nav.java opens it; with no pick, Google Maps as before
const navTo = (q, at = null, label = '') => {
  if (!q && !at) return;
  let ok = false; try { ok = A?.nav?.(JSON.stringify({ q: q || '', ll: at, label })) === true; } catch { }
  if (ok) return;
  const u = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(at ? at[0] + ',' + at[1] : q);
  A ? A.open(u) : window.open(u);
};

// PARKING, PART OF EVERY PLAN (3.6, plan 10-parking.md). Where to park is the first of these that has an answer, each fact with its source
// and date: his own spot (or a lot he used here and didn't call hard), the organizer's own words, the hand-checked list (PARKAT), the venue's
// own lot on OpenStreetMap, then public lots by total minutes. A wrong lot is worse than no lot: Directions go to a lot by themselves only
// when the app is sure of it (Sure or Likely), and otherwise to the event, with the lot a tap away. All of it is rules, no AI.
// PARKING-RULES-START (tools/park/check.mjs runs what's between these two lines in Node, against the saved map answers)
// HIS TWO ANSWERS (the plan's "Ask the owner, once"), not given yet, so these are the plan's guesses, here and nowhere else: how many more
// minutes of walking free parking is worth, and the longest walk with the little one (without one it's 15)
const PARKASK = { free: 5, little: 10 };
// THE HAND-CHECKED LIST (P4): the venues' own pages, the city's and LEXPARK's, read on 27 Dec 2026, with the page each fact is from (src; by:
// the page that names the lot for this venue). Only what a page says: what it doesn't say stays empty. A lot is found on the map by its name
// (osm) or by its address (a, the phone's Geocoder); with neither, it's on the venue's own ground. A price shows as it is for six months, then
// with its month ("in Dec 2026"), and after a year only as Paid; old: the month shows from that day on (a price expected to change)
const PON = '2026-12-27', LXS = 'https://lexpark.org/rates-hours/', LXF = 'https://lexpark.org/find-parking/', LXP = '$3 for 30 minutes, $4 for an hour, $8 for 2 hours, up to $19 a day';
const LXEV = 'events and evenings as posted', LXN = 'Open 24 hours. Card only during events.';
const LX = {
  short: { n: '350 West Short Garage', a: '350 West Short Street, Lexington, KY', osm: /victorian square/i, k: 'garage', fee: 'paid', price: LXP, ev: LXEV, note: LXN, src: LXS, on: PON },
  helix: { n: 'Helix Garage', a: '156 East Main Street, Lexington, KY', osm: /^helix\b/i, k: 'garage', fee: 'paid', price: LXP, ev: LXEV, note: LXN, src: LXS, on: PON },
  court: { n: 'Courthouse Garage', a: '105 Barr Street, Lexington, KY', k: 'garage', fee: 'paid', price: LXP, ev: LXEV, note: LXN, src: LXS, on: PON },
  transit: { n: 'Transit Center Garage', a: '150 East Vine Street, Lexington, KY', k: 'garage', fee: 'paid', price: '$1 each half hour, $10 a day', old: '2027-01-01', ev: LXEV, note: LXN, src: LXS, on: PON },
  upper: { n: 'The lot at 168 N Upper St', a: '168 North Upper Street, Lexington, KY', k: 'lot', fee: 'paid', price: '$8 for up to 3 hours, $12 for 6, $15 for 12', note: 'It charges at all hours, weekends and holidays too. PayByPhone or Proximity.', src: LXF, on: PON },
};
const PARKAT = [
  { m: /central (branch|library)|140 e(ast|\.)? main/i, lots: [{ n: 'The library’s garage', a: '140 East Main Street, Lexington, KY', osm: /^library parking$/i, own: 1, k: 'garage', fee: 'paid', f2: 120, price: LXP, note: 'Card only. Turn right out of the elevators for the Phoenix Park door.', in: 'Going west on Main Street, the entrance is on the left, before Limestone.', src: 'https://www.lexpublib.org/parking', on: PON }] },
  { m: /kentucky theat(re|er)|214 e(ast|\.)? main/i, lots: [
    { n: 'Phoenix Garage surface lot', osm: /^phoenix lot$/i, k: 'lot', fee: '', fr: 'Mo-Fr 17:00-24:00; Sa,Su 00:00-24:00', note: 'Behind the Government Center, on Water Street. Free after 5 PM on weekdays, and all day on weekends.', src: 'https://kentuckytheatre.org/parking', on: PON },
    { ...LX.helix, by: 'https://kentuckytheatre.org/parking' }] },
  { m: /opera house|401 w(est|\.)? short/i, lots: [{ ...LX.short, by: LXF }], note: 'The circle drive at the Short Street door is for drop-off only: cars left there are towed.', nsrc: 'https://www.centralbankcenter.com/plan-your-visit/parking-2/loh-directions-parking' },
  { m: /rupp arena|central bank center/i, lots: [{ n: 'The High Street lot', osm: /rupp arena/i, own: 1, k: 'lot', fee: 'paid', price: '$12 plus tax', ev: 'up to $27 for special events', note: 'Across High Street from the arena. Card or phone, no cash.', src: 'https://centralbankcenter.com/plan-your-visit/parking-2/cbc-directions-parking', on: PON }, { ...LX.short, by: LXF }] },
  { m: /gatton park|795 manchester/i, lots: [
    { n: 'Pivot Parking Lot', a: '812 Manchester Street, Lexington, KY', k: 'lot', fee: 'paid', note: 'Next to the park.', src: 'https://gattonpark.org/visit/parking-and-directions/', on: PON },
    { n: 'The Central Bank Center lot', osm: /rupp arena/i, k: 'lot', fee: 'paid', note: 'Across from the main entrance. It can fill up during arena events.', src: 'https://gattonpark.org/visit/parking-and-directions/', on: PON },
    { n: 'Main Street Baptist Church lot', a: '582 West Main Street, Lexington, KY', k: 'lot', fee: 'paid', note: 'Next to the park. It can fill up during services and events.', src: 'https://gattonpark.org/visit/parking-and-directions/', on: PON },
    { ...LX.short, by: 'https://lexpark.org/gatton-park/' }], note: 'No cars inside the park. Parking prices can change during special events.', nsrc: 'https://gattonpark.org/visit/parking-and-directions/' },
  { m: /arboretum|500 alumni/i, lots: [{ n: 'The Arboretum’s lot', own: 1, k: 'lot', fee: 'free', oh: 'Mo-Su 08:00-20:00', note: 'Open 8 AM to 8 PM. Closed on UK home football days. Only while you visit.', src: 'https://arboretum.mgcafe.uky.edu/visit/directions-parking', on: PON }] },
  { m: /horse park|4089 iron works/i, lots: [{ n: 'The park’s lots', own: 1, k: 'lot', fee: 'free', ev: 'a $10 parking fee may apply for events', note: 'Free for touring the park and many events.', src: 'https://kyhorsepark.com/park-information/hours-admission/', on: PON }] },
  { m: /louisville zoo|1100 trevilian/i, lots: [{ n: 'The zoo’s lot', own: 1, k: 'lot', fee: 'paid', price: '$7 a car', ev: 'prices vary for special events', note: 'Members park free during regular hours. Pay at the ticket windows, or online.', src: 'https://louisvillezoo.org/plan/prices/', on: PON }] },
  { m: /kentucky science center|727 w(est|\.)? main st\w*,? louisville/i, lots: [{ n: 'The lot behind the center', a: '801 West Washington Street, Louisville, KY', osm: /^kentucky science center/i, own: 1, k: 'lot', fee: 'paid', price: '$15 a day, $8 for members', note: 'The kiosk takes cards only. With cash, pay inside before you leave.', src: 'https://kysciencecenter.org/visit/', on: PON }] },
  { m: /living arts|362 n(orth|\.)? (martin luther king|mlk)/i, lots: [{ n: 'Its own lot', own: 1, k: 'lot', fee: '', note: 'Parking on site.', src: 'https://www.lasclex.org/rentals', on: PON }] },
];
const distM = (a, b) => { const R = 6371000, r = x => x * Math.PI / 180, dl = r(b[0] - a[0]), dn = r(b[1] - a[1]), h = Math.sin(dl / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const parkKey = at => (+at[0]).toFixed(4) + ',' + (+at[1]).toFixed(4);
// THE QUESTION (P1): lots, the entrances a car turns in at, and the highways and railways a walk can't simply cross, 900 m around the place's
// point (4 decimals: about 10 m, never his location). Sorted by distance here, so a cut list loses the far ones, not the close ones
const parkQuery = (k, r) => '[out:json][timeout:25];nwr["amenity"="parking"](around:' + r + ',' + k + ');out tags center qt 400;node["amenity"="parking_entrance"](around:' + r + ',' + k + ');out body qt 200;way["highway"~"^(motorway|trunk)$"](around:' + r + ',' + k + ');out geom qt 100;way["railway"="rail"](around:' + r + ',' + k + ');out geom qt 50;';
const parkUrl = (k, r) => 'https://overpass-api.de/api/interpreter?data=' + encodeURIComponent(parkQuery(k, r));
const P5 = x => +(+x).toFixed(5);
// an answer, or a failure that's never kept: a page that isn't JSON (an error page), a remark (it timed out, so the list is partial), no list.
// Tracks and highways on a bridge or in a tunnel don't count: the walk goes under or over them. All railways count, yards and sidings too
const parkRead = (txt, at) => {
  let j = null; try { j = JSON.parse(txt); } catch { } if (!j || typeof j !== 'object') throw new Error('not JSON');
  if (j.remark) throw new Error('remark: ' + String(j.remark).slice(0, 80)); if (!Array.isArray(j.elements)) throw new Error('no list');
  const L = [], E = [], X = [], tg = e => e.tags ?? {};
  for (const e of j.elements) {
    const t = tg(e);
    if (t.amenity === 'parking') { const la = +(e.lat ?? e.center?.lat), lo = +(e.lon ?? e.center?.lon); if (!Number.isFinite(la) || !Number.isFinite(lo)) continue; const p = String(t.parking || ''); L.push({ i: String(e.type || 'n').charAt(0) + e.id, n: String(t.name || '').slice(0, 60), at: [P5(la), P5(lo)], acc: String(t.access || ''), fee: String(t.fee || ''), fc: String(t['fee:conditional'] || '').slice(0, 80), ch: String(t.charge || '').slice(0, 40), ms: String(t.maxstay || ''), op: String(t.operator || '').slice(0, 60), oh: String(t.opening_hours || '').slice(0, 120), k: /multi-storey|underground|rooftop/.test(p) ? 'garage' : /street_side|lane|on_street|on_kerb|half_on_kerb/.test(p) ? 'street' : 'lot', cap: +t.capacity || 0 }); }
    else if (t.amenity === 'parking_entrance' && Number.isFinite(+e.lat)) E.push([P5(e.lat), P5(e.lon)]);
    else if ((t.highway || t.railway) && Array.isArray(e.geometry) && t.bridge !== 'yes' && !t.tunnel && !(+t.layer < 0)) X.push({ k: t.railway ? 'r' : 'h', p: e.geometry.flatMap(g => [P5(g.lat), P5(g.lon)]) });
  }
  for (const g of E) { let best = null, bm = 80; for (const x of L) { if (x.k === 'street') continue; const m = distM(g, x.at); if (m < bm) { bm = m; best = x; } } if (best && (!best.go || distM(at, g) < distM(at, best.go))) best.go = g; }   // a garage's own entrance: where Directions go
  L.sort((a, b) => distM(at, a.at) - distM(at, b.at));
  return { L, X, n: j.elements.filter(e => tg(e).amenity === 'parking').length };
};
// opening hours, the simple kinds ("24/7", "Mo-Fr 07:00-18:00; Sa 08:00-14:00", "Su off"): true, false, or null when it can't tell
const OHD = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const ohOpen = (oh, wd, tm) => {
  const s = String(oh || '').trim(); if (!s) return null; if (s === '24/7') return true;
  let hit = null;
  for (const part of s.split(';').map(x => x.trim()).filter(Boolean)) {
    const m = /^((?:Mo|Tu|We|Th|Fr|Sa|Su)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?(?:,(?:Mo|Tu|We|Th|Fr|Sa|Su)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?)*)?\s*(off|closed|(?:\d{1,2}:\d\d-\d{1,2}:\d\d,?\s*)+)$/i.exec(part.replace(/\s*([,-])\s*/g, '$1'));
    if (!m) return null;
    const days = new Set(); if (!m[1]) OHD.forEach((_, i) => days.add(i)); else for (const r of m[1].split(',')) { const [a, b] = r.split('-').map(x => OHD.indexOf(x)); if (b == null || b < 0) days.add(a); else for (let k = a; ; k = (k + 1) % 7) { days.add(k); if (k === b) break; } }
    if (!days.has(wd)) { hit ??= false; continue; }   // a day no rule names is closed, as in OpenStreetMap
    if (/off|closed/i.test(m[2])) { hit = false; continue; }   // a later rule for the same day wins
    hit = m[2].split(',').map(x => x.trim()).filter(Boolean).some(r => { const [a, b] = r.split('-').map(x => { const [h, mm] = x.split(':').map(Number); return h * 60 + mm; }); return tm >= a && tm < (b <= a ? b + 1440 : b); });
  }
  return hit;
};
// open the whole time, from getting there to the end (each half hour): false if it closes at any point, null if it can't tell
const ohSpan = (oh, wd, a, e) => { if (!oh) return null; let any = null; const n = Math.max(1, Math.ceil((e - a) / 30)); for (let i = 0; i <= n; i++) { const o = ohOpen(oh, wd, Math.min(e - 1, a + i * 30) % 1440); if (o === false) return false; if (o) any = true; } return any; };
const stayMin = s => { const m = /^\s*(\d+(?:\.\d+)?)\s*(min|minutes?|h|hrs?|hours?|d|days?)\b/i.exec(s || ''); return m ? +m[1] * ({ m: 1, h: 60, d: 1440 })[m[2].charAt(0).toLowerCase()] : null; };
// free, paid or '' (nobody says): the fee, its condition at that hour ("no @ (Sa,Su)"), and a charge
const feeOf = (x, wd, a) => { let f = /^no$/i.test(x.fee) ? 'free' : /^yes$|\d/i.test(x.fee) ? 'paid' : ''; const c = /^\s*(yes|no)\s*@\s*\((.+)\)\s*$/i.exec(x.fc || ''); if (c && ohOpen(c[2], wd, a) === true) f = /no/i.test(c[1]) ? 'free' : 'paid'; return f || (x.ch ? 'paid' : ''); };
// WALKING: the straight line × 1.3 for the streets, at 80 m a minute, or 60 with a little one, rounded up. Crossing a highway or tracks on
// the straight line from the lot to the door: shown, never picked by itself
const walkMin = (m, kid) => Math.max(1, Math.ceil(m * 1.3 / (kid ? 60 : 80)));
const xyOf = (o, a) => [(a[1] - o[1]) * 111320 * Math.cos(o[0] * Math.PI / 180), (a[0] - o[0]) * 110540];
const cross2 = (p, q, r, s) => { const d = (q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0]); if (!d) return false; const t = ((r[0] - p[0]) * (s[1] - r[1]) - (r[1] - p[1]) * (s[0] - r[0])) / d, u = ((r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0])) / d; return t > 0 && t < 1 && u >= 0 && u <= 1; };
const DIRS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'], dirOf = (a, b) => { const [x, y] = xyOf(a, b); return DIRS[Math.round((Math.atan2(x, y) * 180 / Math.PI + 360) % 360 / 45) % 8]; };   // a lot with no name: which way
const acrossOf = (door, lot, X) => { const Q = xyOf(door, lot); let k = ''; for (const w of X ?? []) for (let i = 2; i < w.p.length; i += 2) if (cross2([0, 0], Q, xyOf(door, [w.p[i - 2], w.p[i - 1]]), xyOf(door, [w.p[i], w.p[i + 1]]))) { if (w.k === 'h') return 'h'; k = 'r'; } return k; };
// WHOSE LOT: its name or operator shares the venue's own words (two of them, or its one), not the words every place has. Calvary Baptist's lot is
// Calvary Baptist Church's; a "Central Parking" lot isn't the Central Library's
const OWNSTOP = new Set('the and for lexington louisville kentucky center centre central park parking lot lots garage deck public street main north south east west new old city county downtown house hall building plaza square visitor visitors field branch town first church baptist methodist catholic united christian school university college high'.split(' '));
const nameWords = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '').split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !OWNSTOP.has(w));
const ownBy = (vn, x) => { const W = new Set(nameWords(vn)), L = new Set(nameWords((x.n || '') + ' ' + (x.op || ''))); return W.size > 0 && L.size > 0 && ([...W].filter(w => L.has(w)).length >= Math.min(2, W.size) || [...L].every(w => W.has(w))); };   // "Library Parking" is the Eastside Library's
// THE CHOICE (P3), in minutes, so the reason can be said: the walk, the time to park (2 for a lot, 4 for a garage or the street, 3 more when
// it's busy), 5 if paid (PARKASK.free), 1 if nobody says. Left out: no entry, closed at any point of the visit, too short a stay, someone
// else's customers, too far (15 minutes, or PARKASK.little with a little one), and what he said Not this one to. The venue's own lot (by
// name) comes first: Sure. A public lot (access yes, or one with a name) with nothing to cross: Likely. Anything else: Not sure
const PARKOUT = /^(private|no|permit|residents|employees|delivery|agricultural|forestry|military|emergency)$/i;
const parkRank = (v, ans, vis) => {
  const kid = !!vis.kid, most = kid ? PARKASK.little : 15, out = [], same = (L, x) => (L ?? []).some(p => p && distM(p, x.at) < 20);
  for (const x of ans?.L ?? []) {
    if (PARKOUT.test(x.acc) || same(vis.no, x) || (x.n && (vis.non ?? []).includes(x.n))) continue;
    const m = distM(v.at, x.at), walk = walkMin(m, kid); if (walk > most) continue;
    if (ohSpan(x.oh, vis.wd, vis.a, vis.e) === false) continue;
    const ms = stayMin(x.ms); if (ms != null && ms < vis.e - vis.a) continue;
    const own = ownBy(v.n, x), cust = /^(customers|destination)$/i.test(x.acc);
    if (cust && !own && (x.n || x.op)) continue;
    const lx = Object.values(LX).find(g => g.osm && (g.osm.test(x.n) || g.osm.test(x.op))), fee = lx ? 'paid' : feeOf(x, vis.wd, vis.a), park = (x.k === 'lot' ? 2 : 4) + (vis.busy ? 3 : 0), across = acrossOf(v.at, x.at, ans.X), hard = same(vis.hard, x);   // a LEXPARK garage on the map: its prices from LEXPARK
    const sure = across || (cust && !own) ? '' : own ? 'sure' : x.acc === 'yes' || x.n ? 'likely' : '';
    out.push({ ...x, ...(lx ? { price: lx.price, ev: lx.ev, note: lx.note, src: lx.src, lx: lx.on } : {}), m: Math.round(m), dir: dirOf(v.at, x.at), walk, park, fee, own, cust: cust && !own, across, hard, sure, from: 'map', on: ans.at ? D.isoOf(D.dayOf(ans.at)) : '', s: walk + park + (fee === 'paid' ? PARKASK.free : fee ? 0 : 1) + (hard ? 10 : 0) - (sure === 'sure' ? 1000 : 0) });
  }
  // a customer lot whose owner isn't known, 2 minutes or more closer than a Likely one, may well be the place's own (a shopping center's
  // lots are its shops' customers'): then nobody knows which is right, so it's Not sure, and Directions go to the door
  for (const x of out) if (x.sure === 'likely' && out.some(y => y.cust && y.walk + 2 <= x.walk)) x.sure = '';
  return out.sort((a, b) => a.s - b.s || a.m - b.m);
};
// a lot of the hand-checked list, worked out for this visit: its point (the map's lot of that name, else the Geocoder's answer for its address,
// else the venue's own ground), its fee then (free in its free hours, or for the first two hours with a validated ticket), closed or not
const parkatLot = (v, ans, vis, x, geo) => {
  const hit = x.osm ? (ans?.L ?? []).filter(y => x.osm.test(y.n) || x.osm.test(y.op)).sort((a, b) => distM(v.at, a.at) - distM(v.at, b.at))[0] : null;
  const at = hit?.at ?? (x.a ? geo(x.a) : null) ?? (!x.a && !x.osm && x.own ? v.at : null), m = at ? distM(v.at, at) : null, kid = !!vis.kid;
  const open = x.oh ? ohSpan(x.oh, vis.wd, vis.a, vis.e) : null, free = x.fee === 'free' || (x.fr && ohSpan(x.fr, vis.wd, vis.a, vis.e)) || (x.f2 && vis.e - vis.a <= x.f2);
  return { ...x, at, go: hit?.go, m: m == null ? null : Math.round(m), walk: m == null ? null : at === v.at ? 1 : walkMin(m, kid), park: (x.k === 'lot' ? 2 : 4) + (vis.busy ? 3 : 0), fee: free ? 'free' : x.fee === 'paid' ? 'paid' : '', open, sure: 'sure', from: 'list' };
};
// the organizer's own words (source 2): the sentences of a description that give parking advice, the best one word for word. Not one that only
// says where it's held ("in the parking lot of") or what a place once was ("opened on an old parking lot"). Park, the verb, not the park
const PARKSAY = /((^|[.!?]\s+|\b(please|you can|you may|guests can|visitors can|families can|free to|feel free to|and|or)\s+)park (in|at|on|behind|across|along|near|beside|next to|for free|free|anywhere)\b|\b(free|paid|street|overflow|ample|plenty of|limited) parking\b|\bparking (is|will be|are) (free|available|limited|located|provided|in|at|on|behind|across|next)|\bparking (lots?|garages?|deck|area) (is|are) (located|available|behind|across|next|on|at)|\bvalidat\w*)/i;
const PARKNOT = /\b((held|hosted|located|set up|takes place|take place|meet|meets|gather|happens|happening) (in|on|at) (the|a|an)? ?.{0,25}parking lot\b|parking lot (of|at|behind|outside)\b|(opened|built|sits|stands|was) on (an?|the) .{0,20}parking lot|parking[- ]lot (party|sale|concert|carnival|market|show|fair)|tailgat|trunk.or.treat|car show)/i;
const parkWords = t => { const L = String(t || '').replace(/\s+/g, ' ').split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(s => s.length >= 12 && s.length <= 220 && /\bpark/i.test(s) && PARKSAY.test(s) && !PARKNOT.test(s)); return L.sort((a, b) => (/\bpark (in|at|on|behind|across)\b/i.test(b) - /\bpark (in|at|on|behind|across)\b/i.test(a)) || a.length - b.length)[0] ?? ''; };
const saysLot = (s, x) => { const W = [...new Set(nameWords(x.n))], L = new Set(nameWords(s)); return W.length > 0 && W.every(w => L.has(w)); };
// THE PICK, from the first source with an answer. v: { at (the door), n (its name), w (its words) }; ans: the map's answer or null; vis: { wd,
// a (getting there), e (the end), kid, busy, no, hard }; mine: his spot or a lot he used ({ n, at, why }); said: the organizer's sentence;
// geo: an address to a point, or null. Returns { pick, sure, why, from, L (the pick and two others), close (the closest when it isn't sure) }
const parkChoose = (v, ans, vis, { mine = null, said = '', geo = () => null } = {}) => {
  const rank = v.at ? parkRank(v, ans, vis) : [], at = PARKAT.find(e => e.m.test(v.w || '')), lots = at ? at.lots.map(x => parkatLot(v, ans, vis, x, geo)).filter(x => x.open !== false && (x.walk == null || x.walk <= (vis.kid ? PARKASK.little : 15)) && !(vis.no ?? []).some(p => p && x.at && distM(p, x.at) < 20) && !(vis.non ?? []).includes(x.n)) : [];
  const out = (pick, why, L0) => { const L = [pick, ...L0.filter(x => x !== pick && !(pick.at && x.at && distM(pick.at, x.at) < 20))].filter(Boolean).slice(0, 3); return { pick, sure: pick.sure, why, from: pick.from, L, close: null, said, note: at?.note ?? '', nsrc: at?.nsrc ?? '' }; };
  if (mine) return out({ ...mine, sure: 'you', from: 'you', walk: mine.at && v.at ? walkMin(distM(v.at, mine.at), vis.kid) : null, park: 2 + (vis.busy ? 3 : 0) }, mine.why, [...lots, ...rank]);
  if (said) { const x = [...lots, ...rank].find(y => saysLot(said, y)); if (x) return out({ ...x, sure: 'sure', from: 'said' }, 'The organizer says to park here', [...lots, ...rank]); }
  const mins = x => x.walk + x.park + (x.fee === 'paid' ? PARKASK.free : x.fee ? 0 : 1);
  if (lots.length) { const p = lots.filter(x => x.walk != null).sort((a, b) => mins(a) - mins(b))[0] ?? lots[0]; return out(p, p.own ? 'Its own parking' : /lexpark/.test(p.by ?? '') ? 'LEXPARK lists it for this place' : 'Its own page names it', [...lots, ...rank]); }
  const p = rank.find(x => x.sure);
  if (p) { const S0 = rank.filter(x => x.sure), near = S0.every(x => x.m >= p.m), free = p.fee === 'free' && S0.filter(x => x.fee === 'free').every(x => x.m >= p.m); return out(p, p.sure === 'sure' ? 'Its own lot' : near ? 'Likely the closest' : free ? 'Likely the closest that’s free' : 'Likely the best, counting the walk and the fee', rank); }
  return { pick: null, sure: '', why: rank.length ? 'Closest on the map' : '', from: rank.length ? 'map' : '', L: rank.slice(0, 3), close: rank[0] ?? null, said, note: at?.note ?? '', nsrc: at?.nsrc ?? '' };
};
// WORDS. Fees: "Free" only when a source says so; prices with their month after six months, and after a year only "Paid"
const parkAge = on => (now() - Date.parse(on + 'T12:00:00')) / DAYMS;
const priceNow = x => { if (!x.price) return ''; const age = parkAge(x.on), mo = D.sayDay(D.dayOf(Date.parse(x.on + 'T12:00:00')), { month: 'short', year: 'numeric' }); return age > 365 ? '' : age > 182 || (x.old && now() >= Date.parse(x.old + 'T00:00:00')) ? x.price + ' in ' + mo : x.price; };
const lotFee = x => {
  if (x.w || x.from === 'you') return x.w || ''; if (x.cust) return 'Customer lot: check the sign.';   // his own spot: nothing to say about its fee
  if (x.from === 'list' || x.lx) { const pr = priceNow({ ...x, on: x.lx || x.on }), ev = x.ev ? ' ' + cap(x.ev) + '.' : ''; if (x.fee === 'free') return (x.f2 ? 'Free for 2 hours, with a ticket validated inside.' : 'Free.') + (/\$/.test(x.ev ?? '') ? ev : ''); return (x.f2 ? 'Free for 2 hours with a ticket validated inside, then paid.' : pr ? cap(pr) + '.' : x.fee === 'paid' ? 'Paid.' : 'Fee unknown. Check the sign.') + ev; }
  return x.fee === 'free' ? 'Free.' : x.fee === 'paid' ? 'Paid.' : 'Fee unknown. Check the sign.';
};
// HIS OWN SPOT (27 Dec: "the ability to link my own parking gps coordinates/addresses"): a map link (Google Maps with @lat,lon, q= or query=,
// a geo: link, Apple Maps with ll= or q=), coordinates as people write them (38.0465, -84.4970 · 38.0465° N, 84.4970° W · 38°02'47.4"N
// 84°29'49.2"W · N 38° 02.79' W 084° 29.82'), or an address. A short link can't be opened without a new site, so it says how to copy the
// coordinates instead. Returns { at } or { q } (an address, for the Geocoder) or { short } or null
const spotParse = s => {
  s = String(s || '').trim(); if (!s) return null;
  if (/^(https?:\/\/)?(maps\.app\.goo\.gl|goo\.gl)\//i.test(s)) return { short: true };
  const two = t => { t = String(t || '').replace(/%2C/gi, ',').replace(/\+/g, ' ').trim(); const m = /^\(?\s*(-?\d{1,3}(?:\.\d+)?)\s*[, ]\s*(-?\d{1,3}(?:\.\d+)?)\s*\)?$/.exec(t); return m ? [+m[1], +m[2]] : null; };
  if (/^geo:/i.test(s)) { const q = /[?&]q=([^&(]+)/i.exec(s); const g = (q && two(decodeURIComponent(q[1]))) || two(/^geo:([^?;]+)/i.exec(s)?.[1]); if (g && (g[0] || g[1])) return { at: g }; if (q) return { q: decodeURIComponent(q[1]).replace(/\+/g, ' ') }; return null; }
  if (/^https?:\/\//i.test(s)) {
    let u = null; try { u = new URL(s); } catch { return null; }
    const d3 = /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(s), at = /@(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/.exec(s), P = u.searchParams;
    if (d3) return { at: [+d3[1], +d3[2]] };   // the place itself, not the middle of the screen
    for (const k of ['ll', 'q', 'query', 'destination', 'daddr', 'sll', 'center']) { const g = two(P.get(k)); if (g) return { at: g }; }
    if (at) return { at: [+at[1], +at[2]] };
    for (const k of ['q', 'query', 'address', 'destination', 'daddr']) { const w = P.get(k); if (w && w.trim()) return { q: w.trim() }; }
    const place = /\/maps\/place\/([^/@]+)/.exec(u.pathname); if (place) return { q: decodeURIComponent(place[1]).replace(/\+/g, ' ') };
    return null;
  }
  const g = two(s); if (g) return { at: g };
  // degrees with N S E W, and minutes and seconds: two halves, split at a comma, after a trailing N or S, or before a leading E or W
  const t = s.toUpperCase().replace(/[′’']/g, "'").replace(/[″”"]/g, '"').replace(/º/g, '°').trim();
  if (/^[\s\dNSEW.°'"\-,]+$/.test(t) && /[NSEW°'"]/.test(t)) {
    const H = t.includes(',') ? t.split(',') : /^(.*?\d.*?[NS])\s*(\d.*)$/.exec(t)?.slice(1) ?? /^([NS].*?)\s*([EW].*)$/.exec(t)?.slice(1) ?? null;
    const half = h => { const L = /[NSEW]/.exec(h)?.[0] ?? '', n = [...h.matchAll(/-?\d+(?:\.\d+)?/g)].map(m => +m[0]); return n.length && n.length <= 3 ? { L, v: (/[SW]/.test(L) || n[0] < 0 ? -1 : 1) * (Math.abs(n[0]) + (n[1] || 0) / 60 + (n[2] || 0) / 3600) } : null; };
    const [x, y] = (H?.length === 2 ? H : []).map(half);
    if (x && y) { const at = /[EW]/.test(x.L) && !/[EW]/.test(y.L) ? [y.v, x.v] : [x.v, y.v]; if (Math.abs(at[0]) <= 90 && Math.abs(at[1]) <= 180) return { at }; }
    return null;
  }
  return /[a-z]{3}/i.test(s) && s.length >= 6 ? { q: s } : null;
};
// a point that's meant to be near the place: written without the minus for west, or the two the other way round, it's turned the right way.
// Farther than 3 km either way: it isn't kept (the words say how far it is)
const spotNear = (g, v) => { if (!g || !v) return g; const L = [g, [g[0], -g[1]], [g[1], g[0]], [g[1], -g[0]], [-g[1], g[0]]].filter(p => Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180); return L.find(p => distM(p, v) <= 3000) ?? g; };
// PARKING-RULES-END
// what's kept on the phone. 'park' (2.12 to 3.5) stays as it was, for 2.13.2; the new answers are kept by the place's point: fresh for 30 days,
// used up to 180 when the server doesn't answer. His own spots are kept for good, and his Not this one and the lots he used, by place
const PARK2 = store.get('park2', {});   // "lat,lon" → { at: asked, L: lots [{ i, n, at, go, acc, fee, fc, ch, ms, op, oh, k, cap }], X: [{ k: 'r' or 'h', p: [lat, lon, …] }] }
const SPOTS = store.get('spots', []);   // [{ v: the place's point, vn: its name, n: his name for it, at: [lat, lon], a: the address he typed, on }]
const PARKME = store.get('parkme', { x: [], u: [] });   // x: Not this one [{ v, at, n, on }]; u: lots he parked at [{ v, n, at, on, e: 1 easy, -1 hard }]
const PARKN = store.get('parkn', { d: 0, n: 0, w: 0, f: 0 });   // the day's questions (20 at most), and after a 429 or a 504: wait until w (f: how many in a row)
S.parkV = 0;   // goes up when anything parking reads changes, so worked-out times start again
const parkSave = () => { const k = Object.keys(PARK2); for (const x of k) if (now() - PARK2[x].at > 180 * DAYMS) delete PARK2[x]; const left = Object.keys(PARK2); if (left.length > 24) for (const x of left.sort((a, b) => PARK2[a].at - PARK2[b].at).slice(0, left.length - 24)) delete PARK2[x]; store.set('park2', PARK2); S.parkV++; };
const meSave = () => { PARKME.x = PARKME.x.slice(-80); PARKME.u = PARKME.u.slice(-60); store.set('parkme', PARKME); store.set('spots', SPOTS.slice(-80)); S.parkV++; };
const near40 = (a, b) => !!a && !!b && distM(a, b) <= 40;   // the same place (one address can come back a few meters apart)
// the place a visit goes to: its point (the Geocoder's, kept in GEO), its address, and its name (to know its own lot). x: { pl }, { r } or { p, day }
const venueOf = x => {
  const pl = x.pl ?? null, o = pl ? srcOf(pl) : x, r = o.r ?? null, p = o.p ?? null, day = pl?.day ?? r?.day ?? x.day ?? today();
  if (r) { const q = whereTo(r) || whereOf(r) || '', kn = D.knownOf(r); return { q, at: evGeo(r) ?? (q ? geoOf(q) : null) ?? geoOf(whereOf(r) || ''), n: kn?.where?.split(',')[0] || shortPlace(r.place || ''), w: (r.place || '') + ' ' + q + ' ' + (kn?.where || '') }; }
  if (p) { const q = IDS.whereOf(p, day)?.a || p.addr || ''; return { q, at: q ? geoOf(q) : null, n: p.n, w: p.n + ' ' + q }; }
  if (pl) return { q: pl.place || '', at: pl.place ? geoOf(pl.place) : null, n: shortPlace(pl.place || ''), w: pl.place || '', inv: pl.src === 'invite' };
  return { q: '', at: null, n: '', w: '' };
};
const destOf = pl => venueOf({ pl });
const geoOne = async q => {
  if (!q || WEB || !A?.geocode) return null;
  const g = geoOf(q); if (g) return g;
  if (!geoDue(q)) return null;
  const v = JSON.parse(await call(id => A.geocode(id, q), 15000));
  const at = Array.isArray(v) && Number.isFinite(+v[0]) && Number.isFinite(+v[1]) && +v[0] !== 0 ? [+(+v[0]).toFixed(5), +(+v[1]).toFixed(5)] : null;
  GEO[geoKey(q)] = at ? [at[0], at[1], now()] : [0, 0, now()]; geoSave();
  return at;
};
// the visit, as the choice needs it: the weekday, getting there and the end (an all-day one: 10 to 5), a little one, busy, and what he said
const visOf = (x, v) => {
  const pl = x.pl ?? null, o = pl ? srcOf(pl) : x, r = o.r ?? null, p = o.p ?? null, day = pl?.day ?? r?.day ?? x.day ?? today(), s = pl ? pl.start : r ? r.start : x.start ?? -1;
  const a = s >= 0 ? s : 600, e = pl ? (s >= 0 ? endOf(pl) : 1020) : r ? (r.end > r.start ? r.end : s >= 0 ? s + 90 : 1020) : x.end > a ? x.end : a + 90, lv = r ? crowd(r).level : p && s >= 0 ? IDS.crowdOf(p, day, s, S.wx).level : 0;
  const X = v.at ? PARKME.x.filter(y => near40(y.v, v.at)) : [], mine = v.at ? { no: X.filter(y => y.at).map(y => y.at), non: X.filter(y => !y.at && y.n).map(y => y.n), hard: PARKME.u.filter(y => y.e < 0 && near40(y.v, v.at)).map(y => y.at) } : {};   // Not this one: by its point, or by its name when it had none
  return { wd: D.partsOf(day).weekday, a, e: Math.max(e, a + 30), kid: little(), busy: lv >= 2, ...mine };
};
// his own: a spot he kept for this place, else the last lot he parked at here and didn't call hard
const spotOf = at => (at ? SPOTS.filter(s => near40(s.v, at)).at(-1) ?? null : null);
const mineOf = at => { const s = spotOf(at); if (s) return { n: s.n || 'Your spot', at: s.at, a: s.a, why: 'Your own spot', on: s.on, mine: 1 }; const u = at ? PARKME.u.filter(y => near40(y.v, at) && y.e >= 0 && !PARKME.x.some(z => near40(z.v, at) && (z.at ? distM(z.at, y.at) < 20 : z.n === y.n))).at(-1) : null; return u ? { n: u.n, at: u.at, why: u.e > 0 ? 'You said it was easy here' : 'Where you parked last time', on: u.on } : null; };
const isCar = x => { const o = x.pl ? srcOf(x.pl) : x; return !!(o.r && (o.r.drive || D.driveThru(o.r))); };
// THE PICK FOR A VISIT, worked out once until something changes (Find works out every event's leave time)
const PICKM = new Map(); let pickK = '';
const parkPickOf = x => {
  const v = venueOf(x), car = isCar(x), k0 = S.parkV + '|' + today() + '|' + little(); if (k0 !== pickK) { PICKM.clear(); pickK = k0; }
  if (car) return { v, st: 'car', pick: null, L: [], sure: '' };
  const vis = visOf(x, v), r = (x.pl ? srcOf(x.pl) : x).r ?? null, key = (v.at ? parkKey(v.at) : v.q) + '|' + vis.wd + '|' + vis.a + '|' + vis.e + '|' + vis.busy + '|' + (r?.id ?? '');
  let c = PICKM.get(key); if (c) return c;
  const ans = v.at ? PARK2[parkKey(v.at)] ?? null : null, said = r ? parkWords(aboutOf(r)?.text) : '', mine = mineOf(v.at);
  c = { v, vis, ans, ...parkChoose(v, ans, vis, { mine, said, geo: q => geoOf(q) }) };
  c.st = !c.pick && !c.L.length ? (v.inv && !x.pl?.parkAsk ? 'inv' : !v.at ? (v.q ? 'place' : 'none') : ans ? 'empty' : 'look') : ans && now() - ans.at > 30 * DAYMS && c.from === 'map' ? 'old' : 'ok';
  PICKM.set(key, c); return c;
};
// TIME FOR PARKING (P5), one answer for every leave time, before planning and after it, so the two always agree: { lot, sure, park, walk,
// back, extra }. extra = park + walk − 3 (the flat 10 minutes already cover a lot by the door), only for a lot it's sure of, or his. A plan's
// own lot is kept on it, so the day works with no signal; nothing found: the times are what they always were
const accessOf = x => {
  if (WEB || isCar(x)) return { lot: null, sure: '', park: 0, walk: 0, back: 0, extra: 0 };
  const pl = x.pl ?? null, lot = pl?.lot ?? null;
  if (lot) { const v = lot.walk == null && lot.at ? venueOf(x) : null, walk = lot.walk ?? (v?.at ? walkMin(distM(v.at, lot.at), little()) : 1), park = lot.park ?? 2; return { lot, sure: lot.sure || 'you', park, walk, back: walk, extra: Math.max(0, park + walk - 3) }; }
  const c = parkPickOf(x), p = c.pick; if (!p) return { lot: null, sure: '', park: 0, walk: 0, back: 0, extra: 0, c };
  const walk = p.walk ?? 1; return { lot: p, sure: p.sure, park: p.park ?? 2, walk, back: walk, extra: Math.max(0, (p.park ?? 2) + walk - 3), c };
};
// a pick as the plan keeps it: pl.lot is { n, at } as 2.13.2 reads it, and beside them where it's from and how sure (auto: the app picked it,
// so it may change until 3 hours before leaving; without auto he picked it, and nothing changes it). Only with a point: 2.13.2 reads at[0]
const lotRec = (p, auto = 1) => (!p?.at ? null : { n: lotName(p).slice(0, 60), at: p.at ?? null, ...(p.go ? { go: p.go } : {}), ...(p.a ? { a: p.a } : {}), walk: p.walk ?? null, park: p.park ?? 2, sure: p.sure || 'you', from: p.from || 'you', on: typeof p.on === 'number' ? D.isoOf(D.dayOf(p.on)) : p.on || D.isoOf(today()), w: lotFee(p).slice(0, 90), ...(p.src ? { src: p.src } : {}), ...(auto ? { auto: 1 } : {}) });
const sameLot = (a, b) => !!a && !!b && (a.at && b.at ? distM(a.at, b.at) < 20 : a.n === b.n);
const walkWords = n => (n == null ? '' : n <= 1 ? 'a minute’s walk' : n + ' minutes’ walk');
const lotName = x => x.n || (x.op ? x.op + (x.k === 'garage' ? ' garage' : x.k === 'street' ? ' street parking' : ' lot') : x.k === 'garage' || x.kind === 'garage' ? 'Parking garage' : x.k === 'street' || x.kind === 'street' ? 'Street parking' : 'Parking lot') + (x.dir ? ' to the ' + x.dir : '');
const acrossSay = k => (k === 'h' ? 'Across the highway' : k === 'r' ? 'Across the tracks' : '');
// where it's from, in small type: "From OpenStreetMap, 27 Dec." An answer over a month old: "From October"
const parkFrom = (c, p) => {
  if (!p) return c.ans ? (now() - c.ans.at > 30 * DAYMS ? 'From ' + D.sayDay(D.dayOf(c.ans.at), { month: 'long' }) + ', on OpenStreetMap.' : 'From OpenStreetMap, ' + D.sayDay(D.dayOf(c.ans.at), { month: 'short', day: 'numeric' }) + '.') : '';
  if (p.from === 'you') return 'From what you told the app.';
  if (p.from === 'said') return 'From the organizer’s own words.';
  if (p.from === 'list') { const hs = [...new Set([p.by, p.src].filter(Boolean).map(u => D.hostOf(u)))]; return 'From ' + hs.join(' and ') + ', read ' + D.sayDay(D.dayOf(Date.parse(p.on + 'T12:00:00')), { month: 'short', day: 'numeric', year: 'numeric' }) + '.'; }
  return c.ans ? parkFrom(c, null) : '';
};
// THE LOOKUP (P1): one question at a time, 20 a day at most, the app's own name (Sites.java), and after a 429 or a 504 a wait: 30 seconds,
// then an hour. Asked when an event's page has been open a second, when something is planned, and while the app is open for the next week's
// plans. An invitation is asked only when he taps Look for parking near it (it's a friend's home)
const PARKQ = new Map();   // the place's key → 'busy' or 'fail'
let parkRun = Promise.resolve();
const parkLoad = (x, force = false) => {
  if (WEB || !A?.fetch) return; const v = venueOf(x); if (v.inv && !x.pl?.parkAsk) return;
  const key = v.at ? parkKey(v.at) : 'q:' + v.q; if (PARKQ.get(key) === 'busy' || (!force && PARKQ.get(key) === 'fail')) return;
  PARKQ.set(key, 'busy');
  parkRun = parkRun.then(async () => {
    try {
      const at = v.at ?? await geoOne(v.q); if (!at) { PARKQ.delete(key); return; }
      const k = parkKey(at), had = PARK2[k], t = today();
      if (!had || now() - had.at > 30 * DAYMS || force) {
        if (PARKN.d !== t) { PARKN.d = t; PARKN.n = 0; }
        if (PARKN.n >= 20 || now() < PARKN.w) throw new Error('later');
        PARKN.n++; store.set('parkn', PARKN);
        let a; try { a = parkRead(await get(parkUrl(k, 900)), at); if (a.n >= 400) { PARKN.n++; a = parkRead(await get(parkUrl(k, 400)), at); } }
        catch (e) { if (/HTTP (429|504)|no answer/.test(e.message)) { PARKN.f++; PARKN.w = now() + (PARKN.f > 1 ? 3600000 : 30000); store.set('parkn', PARKN); } throw e; }
        PARKN.f = 0; store.set('parkn', PARKN);
        PARK2[k] = { at: now(), L: a.L, X: a.X }; parkSave();
      }
      const e = PARKAT.find(y => y.m.test(v.w || '')); for (const y of e?.lots ?? []) if (y.a && !geoOf(y.a)) { try { await geoOne(y.a); S.parkV++; } catch { } }   // the list's lots, found by address
      PARKQ.delete(key); PARKQ.delete('q:' + v.q);
    } catch (e) { console.log('parking: ' + e.message); PARKQ.set(key, 'fail'); }
    parkTend(); if (S.open || S.info || S.pnl) paintSheet(); if (S.pnl) paintPnl();
  });
};
let parkSoonAt = '';   // an event's page, open for a second
const parkSoon = x => { if (WEB) return; const id = x.r?.id ?? x.pl?.id ?? x.p?.id ?? ''; if (!id || parkSoonAt === id) return; parkSoonAt = id; setTimeout(() => { if (parkSoonAt === id && (S.open === id || S.out?.id === id || S.idea === id)) parkLoad(x); }, 1000); };
const parkWeek = () => { if (WEB || BG) return; const t = today(); for (const pl of Object.values(S.plans)) if (pl.day >= t && pl.day <= t + 7 && !pl.maybe && !pl.gone && (pl.src !== 'invite' || pl.parkAsk)) parkLoad({ pl }); };
// a plan keeps its lot (auto) and the app keeps it up to date until 3 hours before leaving; from then it stays. A change that moves the
// leave time says so on the plan (lotMv: the time before), and its calendar entry and reminder move with it: the same entry, one reminder
const parkTend = () => {
  if (WEB) return; const t = today(); let ch = false;
  for (const pl of Object.values(S.plans)) {
    if (pl.day < t || pl.day > t + 8 || pl.maybe || pl.gone || pl.st?.done || pl.start < 0 || (pl.lot && !pl.lot.auto)) continue;
    const lv0 = leaveOf(pl); if (lv0 == null) continue;
    const frozen = now() >= D.msOf(pl.day, lv0) - 3 * 3600000; if (frozen && pl.lot) continue;   // from 3 hours before, a lot it has stays; a plan made later still gets its first one, or Directions would skip it
    const c = parkPickOf({ pl: { ...pl, lot: null } }), want = c.pick && (c.sure === 'sure' || c.sure === 'likely' || c.sure === 'you') ? lotRec(c.pick) : null;   // none: the times are as they always were
    if (frozen && !want) continue;
    if (sameLot(want, pl.lot) && (want?.walk ?? null) === (pl.lot?.walk ?? null)) continue;
    if (!want && !pl.lot) continue;
    if (want) pl.lot = want; else delete pl.lot;
    const lv1 = leaveOf(pl); if (lv1 !== lv0 && pl.leave == null) pl.lotMv = { was: pl.lotMv?.was ?? lv0, at: now() }; if (pl.lotMv?.was === lv1) delete pl.lotMv;
    ch = true;
  }
  if (ch) { S.parkV++; savePlans(); for (const pl of Object.values(S.plans)) if (pl.cal && pl.day >= t) reCal(pl); }
};
// a new plan takes the pick its page showed, so planning it never moves the time
const parkNew = pl => { if (WEB || !pl || pl.lot || pl.start < 0) return; const c = parkPickOf({ pl }), k = c.pick && (c.sure === 'sure' || c.sure === 'likely' || c.sure === 'you') ? lotRec(c.pick) : null; if (k) { pl.lot = k; savePlans(); } parkLoad({ pl }); };
// WHERE TO PARK (P6), for a plan (x.pl) or an event before it's planned (x.r): the pick and why, two others, Not this one, his own spot, Look
// again, and where it's from in small type; downtown, how the meters work. The plan's own lot (his, or the app's) comes first
const parkX = d => (d.p ? (S.plans[d.p] ? { pl: S.plans[d.p] } : null) : d.id ? (find(d.id) ? { r: find(d.id) } : null) : null);
const parkD = d => (d.p ? { p: d.p } : { id: d.id });
const parkShown = x => { const pl = x.pl ?? null, c = parkPickOf(pl ? { pl: { ...pl, lot: null } } : x), k = pl?.lot ?? null; return { c, k, L: [...(k ? [{ ...k, kept: 1 }] : []), ...c.L.filter(y => !sameLot(k, y))].slice(0, 3) }; };
const parkBody = x => {
  const pl = x.pl ?? null, { c, k, L } = parkShown(x), v = c.v, o = pl ? srcOf(pl) : x, d = pl ? { p: pl.id } : { id: o.r?.id }, st = PARKQ.get(v.at ? parkKey(v.at) : 'q:' + v.q), sp = spotOf(v.at);
  if (c.st === 'car') return '<p class="s">Nothing. You stay in the car.</p>';
  const own = o.p?.park || '', pass = pl && TIXON ? tixOf(pl.id).filter(t => t.w === 'park').length : 0, mtr = v.at ? meterNote(v.at, pl ?? { day: o.r?.day ?? today(), start: o.r?.start ?? -1, end: o.r?.end ?? -1 }) : '';
  const head = (y, i) => (y.kept ? (y.auto ? (c.pick && sameLot(y, c.pick) ? c.why : 'The app’s pick') : y.from === 'you' && sp && sameLot(y, sp) ? 'Your own spot' : 'You picked it') + '. ' : !k && i === 0 ? (c.pick ? c.why : 'Closest on the map') + '. ' : '');
  const rows = L.map((y, i) => ({ ...y, say: esc(head(y, i) + lotSay(y) + (y.note ? ' ' + y.note : '') + (y.in ? ' ' + y.in : '') + (!k && i === 0 && !c.pick ? ' Directions go to the door.' : '')) + (i === 0 ? ' ' + U.a('Not this one', 'parkno', { ...d, i }) : '') }));
  const none = c.st === 'inv' ? 'It’s someone’s home, so nothing is looked up by itself. ' + U.a('Look for parking near it', 'parkask', d) : st === 'busy' || ((c.st === 'look' || c.st === 'place') && st !== 'fail') ? 'Finding parking…' : st === 'fail' && !c.ans ? 'Couldn’t check parking. ' + U.a('Look again', 'parkagain', d) : c.st === 'place' || c.st === 'none' ? 'The map couldn’t place this one. Look for signs near the entrance.' : 'No parking found on the map. Look for signs near the entrance.';
  const from = rows.length ? parkFrom(c, rows[0]) : '';
  return (own ? '<p class="s">' + esc(dotted(own)) + '</p>' : '') + (pass ? '<p class="s" style="margin-top:6px">' + U.Y('Your parking pass is saved.') + ' ' + U.a('Show it', 'tixpark', { p: pl.id }) + '</p>' : '') +
    (c.said ? '<p class="s" style="margin-top:6px">“' + esc(c.said) + '” From the organizer.</p>' : '') + (rows.length ? lotRows(rows, pl ? d : {}) : '<p class="s">' + none + '</p>') +
    (c.note ? '<p class="s" style="margin-top:12px">' + esc(c.note) + '</p>' : '') + (mtr ? '<p class="s" style="margin-top:12px">' + esc(mtr) + '</p>' : '') +
    (v.at ? '<div style="margin-top:16px">' + U.rows([sp ? U.row(esc('Your spot' + (sp.n ? ': ' + sp.n : '')), esc((sp.a ? sp.a + '. ' : '') + 'Kept for this place, and first every time.'), { x: '<div class="acts">' + U.sm('Rename', 'spotname', d) + U.sm('Remove', 'spotdrop', d) + '</div>' }) : U.row('Your own spot', 'Paste a map link or the coordinates, type an address, or use where you are', { act: 'spotadd', d, r: 'add' })]) + '</div>' : '') +
    (from || rows.length ? '<p class="m" style="margin-top:12px">' + esc(from) + ' ' + U.a('Look again', 'parkagain', d) + '</p>' : '');
};
// the stop between leaving and the event (P6): where he'd park and the walk, as sure as the app is; a tap opens Where to park
const parkStopOf = (x, at) => {
  if (WEB) return null; const pl = x.pl ?? null, { c, k } = parkShown(x), d = pl ? { p: pl.id } : { id: x.r?.id }, y = k ?? c.pick ?? null, st = PARKQ.get(c.v.at ? parkKey(c.v.at) : 'q:' + c.v.q), t = at >= 0 && at < 1440 ? hm0(at) : '';
  if (c.st === 'car') return { at, t, i: 'parking', h: 'No parking', p: 'Nothing. You stay in the car.' };
  const p = y ? lotSay(y) : c.close ? 'Closest on the map: ' + lotName(c.close) + ', ' + walkWords(c.close.walk) + '. Directions go to the door.' : c.st === 'inv' ? 'It’s someone’s home. Tap to look for parking near it.' : st === 'fail' && !c.ans ? 'Couldn’t check parking. Tap to look again.' : c.st === 'empty' || c.st === 'none' ? 'No parking found on the map. Look for signs near the entrance.' : 'Finding parking…';
  return { at, t, i: 'parking', h: y ? 'Park at ' + esc(lotName(y)) : 'Park', p: esc(p) + (pl?.lotMv && pl.leave == null ? ' ' + U.N('The time to leave moved for it.') : ''), open: ['lots', d], label: 'Where to park' };
};
// Directions: to the lot it's sure of (or his) until We've parked; then, and otherwise, to the door
const lotGo = (pl, where) => { const k = pl.lot; if (k && !pl.parked && (k.at || k.a)) { if (k.at) navTo('', k.go ?? k.at, k.n); else navTo(k.a); return true; } if (where) navTo(where); return false; };
// what he tells it (P7): We've parked keeps the lot as used here; Easy parking puts it first next time, Hard to park moves it down
const parkUsed = pl => { const k = pl.lot, v = venueOf({ pl }); if (!k?.at || !v.at) return; PARKME.u = PARKME.u.filter(y => !(near40(y.v, v.at) && distM(y.at, k.at) < 20)); PARKME.u.push({ v: v.at, n: k.n, at: k.at, on: now(), e: 0, p: pl.id }); meSave(); };
const parkTaps = (pl, pk) => { const y = PARKME.u.filter(z => z.p === pl.id).at(-1); if (!y) return; y.e = pk > 0 ? 1 : pk < 0 ? -1 : 0; meSave(); };
// "I'm here now": where the phone is, only with location allowed (the same question as How was it), kept on this phone
const hereGet = async d => {
  if (!A?.here) return; S.spotTry = { ...(S.spotTry ?? {}), at: null, say: 'Finding where you are…' }; if (S.pnl) paintPnl();
  let at = null; try { const g = JSON.parse(await call(id => A.here(id), 20000)); if (Array.isArray(g) && Number.isFinite(+g[0]) && Number.isFinite(+g[1])) at = [P5(g[0]), P5(g[1])]; } catch { }
  const x = parkX(d), v = x ? venueOf(x) : null, far = at && v?.at ? distM(at, v.at) : 0;
  S.spotTry = !at ? { say: 'The phone couldn’t tell where it is just now. Try again in a moment, or paste the coordinates.' } : far > 3000 ? { say: 'You’re ' + Math.round(far / 1609) + ' miles from ' + (v.n || 'the place') + ' now. Try it once you’re parked.' } : { at, here: 1, n: $('#spotn')?.value ?? S.spotTry?.n ?? '' }; if (S.pnl) paintPnl();
};
const hereAfter = () => { const d = S.hereWant; S.hereWant = null; if (d && ['granted', 'fg'].includes(locState())) hereGet(d); };   // the location question, answered
const spotKeep = (v, t, n) => { for (let i = SPOTS.length - 1; i >= 0; i--) if (near40(SPOTS[i].v, v.at)) SPOTS.splice(i, 1); SPOTS.push({ v: v.at, vn: (v.n || '').slice(0, 60), n: (n || '').trim().slice(0, 40), at: t.at, a: (t.a || '').slice(0, 120), on: now() }); meSave(); };
// after We've parked, with location allowed: one tap keeps where the car is for next time, nothing else asked
const keepOffer = pl => { const v = venueOf({ pl }); return v.at && A?.here && ['granted', 'fg'].includes(locState()) ? ['Keep this spot', async () => { let at = null; try { const g = JSON.parse(await call(id => A.here(id), 20000)); if (Array.isArray(g) && Number.isFinite(+g[0])) at = [P5(g[0]), P5(g[1])]; } catch { } if (at && distM(at, v.at) <= 3000) { spotKeep(v, { at }, ''); toast('Kept for next time at ' + (v.n || 'this place')); } else toast('The phone couldn’t tell where it is just now'); }] : []; };
// his own spot: one field for a link, coordinates or an address, a name if he likes, and I'm here now; found, it's shown back to keep
PANELS.spotadd = d => {
  const x = parkX(d); if (!x) return ''; const v = venueOf(x), t = S.spotTry ?? {}, D0 = parkD(d), w = t.at && v.at ? walkMin(distM(v.at, t.at), little()) : null;
  const said = t.at ? '<p class="s" style="margin-top:12px">' + U.Y(t.here ? 'Got where you are.' : 'Found it.') + ' ' + esc((w != null ? cap(walkWords(w)) + ' from ' + (v.n || 'the door') + '. ' : '') + (t.a ? '“' + t.a + '”' : t.here ? '' : t.at[0].toFixed(5) + ', ' + t.at[1].toFixed(5) + '.')) + (t.here ? '' : ' ' + U.a('See it on the map', 'spotmap')) + '</p>' : t.say ? '<p class="s" style="margin-top:12px">' + esc(t.say) + '</p>' : '';
  return U.hd('Your own spot') + '<p class="s" style="margin-top:-10px">' + esc('For ' + (v.n || 'this place') + ', and first every time after. It stays on this phone.') + '</p>' +
    '<label class="fld">' + ic('parking') + '<input id="spotq" type="text" maxlength="300" value="' + esc(t.q ?? '') + '" placeholder="A map link, coordinates or an address" aria-label="A map link, coordinates or an address" autocomplete="off" enterkeyhint="search"></label>' +
    '<label class="fld" style="margin-top:10px">' + ic('note') + '<input id="spotn" type="text" maxlength="40" value="' + esc(t.n ?? '') + '" placeholder="A name, if you like" aria-label="A name, if you like" autocomplete="off" enterkeyhint="done"></label>' + said +
    (A?.here ? '<div class="acts" style="margin-top:12px">' + U.sm('I’m here now', 'spothere', D0, { i: 'pin' }) + '</div>' : '') +
    '<div class="foot">' + U.btn('Not now', 'pnlx') + (t.at ? U.gold('Keep it', 'spotkeep', D0, { i: 'check' }) : U.gold('Find it', 'spotfind', D0, { i: 'search' })) + '</div>';
};
PANELS.spotname = d => { const x = parkX(d), sp = x ? spotOf(venueOf(x).at) : null; return sp ? U.hd('Name your spot') + '<label class="fld">' + ic('note') + '<input id="spotn" type="text" maxlength="40" value="' + esc(sp.n ?? '') + '" placeholder="Level 3, by the stairs" aria-label="Its name" autocomplete="off" enterkeyhint="done"></label><div class="foot">' + U.btn('Not now', 'pnlx') + U.gold('Keep it', 'spotrename', parkD(d), { i: 'check' }) + '</div>' : ''; };
const SPOT_ACTS = {
  spotadd: b => { S.spotTry = null; openPnl('spotadd', parkD(b.dataset)); setTimeout(() => $('#spotq')?.focus(), 260); },
  spotfind: async b => {
    const x = parkX(b.dataset); if (!x) return; const v = venueOf(x), q = ($('#spotq')?.value ?? '').trim(), n = $('#spotn')?.value ?? '', g = spotParse(q), keep = o => { S.spotTry = { q, n, ...o }; paintPnl(); };
    if (!g) { keep({ say: 'Paste a map link or the coordinates, or type an address.' }); $('#spotq')?.focus(); return; }
    if (g.short) { keep({ say: 'A short link like that can’t be opened from the app. In Google Maps, press and hold your spot: its coordinates show at the top. Copy them, and paste them here.' }); return; }
    let at = g.at ? spotNear(g.at, v.at) : null, a = '';
    if (!at && g.q) { keep({ say: 'Looking it up…' }); try { const r = JSON.parse(await call(id => A.geocode(id, g.q), 15000)); if (Array.isArray(r) && Number.isFinite(+r[0]) && +r[0] !== 0) { at = [P5(r[0]), P5(r[1])]; a = g.q; } } catch { } if (!at) { keep({ say: 'The map didn’t find that address. The coordinates work too.' }); return; } }
    if (v.at && distM(at, v.at) > 3000) { keep({ say: 'That’s ' + Math.max(2, Math.round(distM(at, v.at) / 1609)) + ' miles from ' + (v.n || 'the place') + '. Check it, or paste another.' }); return; }
    keep({ at, a });
  },
  spothere: b => { const d = parkD(b.dataset); if (['granted', 'fg'].includes(locState())) hereGet(d); else { S.hereWant = d; S.spotTry = { say: 'The phone asks first. Allow location, and it looks once.' }; paintPnl(); A?.askLoc?.(); } },
  spotkeep: b => {
    const x = parkX(b.dataset), t = S.spotTry; if (!x || !t?.at) return; const v = venueOf(x), n = ($('#spotn')?.value ?? t.n ?? '').trim(); if (!v.at) return;
    spotKeep(v, t, n); if (x.pl) { x.pl.lot = lotRec({ n: n || 'Your spot', at: t.at, a: t.a, walk: walkMin(distM(v.at, t.at), little()), park: 2, sure: 'you', from: 'you', w: '' }, 0); delete x.pl.lotMv; savePlans(); }
    S.spotTry = null; closePnl(); toast('Kept for ' + (v.n || 'this place') + (x.pl ? '. Directions go there' : '')); paint();
  },
  spotmap: () => { const t = S.spotTry; if (t?.at && !t.here) A ? A.open('https://www.google.com/maps/search/?api=1&query=' + t.at[0] + ',' + t.at[1]) : window.open('https://www.google.com/maps/search/?api=1&query=' + t.at[0] + ',' + t.at[1]); },
  spotname: b => { openPnl('spotname', parkD(b.dataset)); setTimeout(() => $('#spotn')?.focus(), 260); },
  spotrename: b => { const x = parkX(b.dataset), sp = x ? spotOf(venueOf(x).at) : null; if (!sp) return; sp.n = ($('#spotn')?.value ?? '').trim().slice(0, 40); meSave(); if (x.pl?.lot && !x.pl.lot.auto && sameLot(x.pl.lot, sp)) { x.pl.lot.n = sp.n || 'Your spot'; savePlans(); } closePnl(); toast(sp.n ? 'Called ' + sp.n : 'Name taken off'); paint(); },
  spotdrop: b => {
    const x = parkX(b.dataset), v = x ? venueOf(x) : null, sp = v ? spotOf(v.at) : null; if (!sp) return; const i = SPOTS.indexOf(sp), had = x.pl?.lot && !x.pl.lot.auto && sameLot(x.pl.lot, sp) ? x.pl.lot : null;
    SPOTS.splice(i, 1); if (had) { delete x.pl.lot; savePlans(); } meSave(); parkTend(); paint();
    toast('Your spot is gone', 'Undo', () => { SPOTS.splice(i, 0, sp); if (had) { x.pl.lot = had; savePlans(); } meSave(); paint(); });
  },
};
// downtown Lexington's street meters, from LEXPARK's own page (lexpark.org, Rates & Hours, read 27 Dec 2026): Monday to Friday, 9 AM to
// 7 PM; free on weekends and on the city's holidays (METERFREE), but the lot at 168 N Upper St charges at all hours. Card, coins or the
// PayByPhone app. Only for a place downtown; the signs win. (2.13.1; 2.12 had Monday to Saturday, till 9 PM)
const DOWNTOWN = [38.0395, 38.0555, -84.5085, -84.4875], METER = [540, 1140];
const METERFREE = { x: ['01-01', 'mlk', 'pres', 'memorial', '06-19', '07-04', 'labor', '11-11', 'thx', 'thx+1', '12-24', '12-25'] };
const meterNote = (at, pl) => {
  if (!at || at[0] < DOWNTOWN[0] || at[0] > DOWNTOWN[1] || at[1] < DOWNTOWN[2] || at[1] > DOWNTOWN[3]) return '';
  const wd = D.partsOf(pl.day).weekday, a = pl.start >= 0 ? pl.start : 600, e = pl.start >= 0 ? endOf(pl) : 1020, [m0, m1] = METER;
  const why = wd === 0 || wd === 6 ? 'a ' + (wd ? 'Saturday' : 'Sunday') : IDS.closedOn(METERFREE, pl.day) ? 'a city holiday' : a >= m1 ? 'after ' + D.hm(m1) : e <= m0 ? 'before ' + D.hm(m0) : '';
  return 'Downtown street meters: Monday to Friday, ' + D.hm(m0) + ' to ' + D.hm(m1) + '. ' + (why ? 'They’re free then: it’s ' + why + '. The lot at 168 N Upper St still charges.' : 'Pay by card or coins, or with the PayByPhone app (no change needed)' + (e > m1 ? ', up to ' + D.hm(m1) : a < m0 ? ', from ' + D.hm(m0) : '') + '.') + ' The signs win.';
};
// THE WIDGET'S EMAIL (Settings): on or off, Android's OK, which app and account, how many, and how the cover works
const mailNow = () => { try { return JSON.parse(A?.mailState?.() ?? '{}'); } catch { return {}; } };
// 2.13: GMAIL ITSELF (GmailSync.java): Sign in with Google, then the widget reads the inbox directly. What each answer means, in words
const GMWHY = {
  unregistered: ['Google doesn’t know this app yet', 'Its one-time Google registration isn’t done yet, or doesn’t match this copy of the app. Whoever set up the app does that once (PLAN.md, Gmail sign-in).'],
  cancel: ['Sign-in was cancelled', 'Nothing changed.'],
  denied: ['Gmail wasn’t allowed', 'On Google’s screen, leave the box for Gmail ticked. Sign in again.'],
  net: ['Couldn’t reach Google', 'Check the connection, then try again.'],
  gms: ['This phone needs Google Play services', 'Update Google Play services in the Play Store, then try again.'],
  again: ['Google asks you to sign in again', 'Gmail access ended (a new password, or it was taken back). Sign in again to keep your emails coming.'],
  apioff: ['Gmail isn’t turned on for this app yet', 'In the app’s Google Cloud project: APIs & Services, Library, Gmail API, Enable. Then Check now.'],
  busy: ['Gmail asked it to slow down', 'It tries again by itself in a few minutes.'],
  google: ['Gmail had a problem', 'It tries again by itself in a few minutes.'],
  shape: ['Gmail answered in a way it didn’t expect', 'It tries again by itself. If this stays, tell Claude what it says.'],
  start: ['Google’s screen didn’t open', 'Try again.'],
};
const gmWhy = gm => gm.err ? (GMWHY[gm.err] ?? ['Something went wrong', 'Its code: ' + gm.err]) : null;
const gmText = w => U.N(esc(w[0]) + '.') + ' ' + esc(w[1]);
const mailSetView = () => {
  const m = mailNow(), on = !!m.on, ok = !!m.access, gm = m.gmail ?? {}, gin = !!gm.in && !gm.need, app = m.appName || 'Gmail', w = gmWhy(gm), busy = !!gm.busy, n = m.n ?? 3, lab = x => '<p class="lab">' + x + '</p>';
  let h = '<div class="in" style="margin-top:26px" id="mailbox">' + U.row('Your newest ' + (on ? nw(n) : 'emails'), 'On the widget, behind the shutter', { r: U.sw(on, 'mailon', null, 'Newest emails on the widget') }) + '</div>';
  if (on) {
    if (gin && gm.at) h += '<div class="in" style="margin-top:22px"><p class="para">' + U.Y('Signed in') + (gm.email ? ' as ' + esc(gm.email) : '') + '. Checked ' + esc(agoWords(gm.at)) + ', ' + (gm.n ? 'and ' + esc(plur(gm.n, 'email')) + (gm.n === 1 ? ' is' : ' are') + ' on the widget.' : 'with nothing in your ' + (gm.which === 'inbox' ? 'inbox' : 'Primary inbox') + '.') + '</p></div>';
    h += U.sec('How it works', lab('How many') + U.seg([['1', '1'], ['2', '2'], ['3', '3']], String(n), 'mailn', { key: 'n', label: 'How many emails' }) + lab('The shutter opens with') + U.seg([['tap', 'A tap'], ['corner', 'A corner'], ['swipe', 'A swipe']], m.how || 'tap', 'mailhow', { key: 'how', label: 'How the shutter opens' }) + '<p class="s" style="margin-top:10px">' + ({ tap: 'A tap anywhere on it.', corner: 'Only the small eye at its right.', swipe: 'Up shows them, down shuts it again. Where it’s round, as on the dial, a tap opens it.' }[m.how || 'tap']) + '</p>' + lab('It shuts again after') + U.seg([['1', '1 min'], ['5', '5 min'], ['15', '15 min'], ['0', 'Never']], String(m.auto ?? 1), 'mailauto', { key: 'auto', label: 'It shuts again after' }) + lab('Behind it') + U.seg([['0', 'Who and what about'], ['1', 'Just who']], m.who ? '1' : '0', 'mailwho', { key: 'who', label: 'What an open email shows' }) + '<p class="s" style="margin-top:10px">Light shows between its slats when something new has come. Nobody can read a word until you open it.</p>').replace('<p class="lab">', '<p class="lab" style="margin-top:0">');
    h += U.sec('Where they come from', U.rows([
      U.row('Gmail', w && gm.err !== 'again' ? gmText(w) + (gm.msg && !/^(cancel|net|denied|busy)$/.test(gm.err) ? ' <span class="m">(' + esc(gm.msg) + ')</span>' : '') : gin ? 'It reads your inbox itself, every 15 minutes or so' : gm.need ? U.N('Google asks you to sign in again') : 'It reads your inbox itself. The sure way', gin ? { r: U.sm(busy ? 'Checking' : 'Check now', 'gmailsync', null, { i: 'refresh' }) } : { act: 'gmailin', v: busy ? 'Opening' : gm.need ? 'Sign in again' : w ? 'Try again' : 'Sign in' }),
      gin ? '' : U.row('Or your email app’s alerts', ok ? (m.listening === false ? U.N('Android has it stopped right now') : 'New ones, as ' + esc(app) + ' alerts you to them') : 'New ones, as they come in. Any email app', { act: ok ? 'mailcheck' : 'mailaccess', v: ok ? (m.listening === false ? 'Stopped' : 'Allowed') : 'Turn it on' }),
      gin && !ok ? U.row('Sooner, with alerts', 'A new email shows the moment Gmail alerts you', { act: 'mailaccess', v: 'Off' }) : '',
      U.row('Email app', 'A tap on one opens it here', { act: 'wtapfor', d: { k: 'mail' }, v: esc(app) }), U.row('Not working?', 'What’s coming in, what isn’t, and why', { act: 'mailcheck' })]) +
      (gin ? lab('Which emails') + U.seg([['primary', 'Primary'], ['inbox', 'The whole inbox']], gm.which === 'inbox' ? 'inbox' : 'primary', 'gmailwhich', { key: 'w', label: 'Which emails' }) + '<p class="links" style="margin-top:20px !important">' + U.a(S.gmOut ? 'Tap again to sign out' : 'Sign out of Gmail', 'gmailout') + '</p>'
        : '<p class="s" style="margin-top:22px">Signing in opens Google’s own screen. The app isn’t from the Play Store, so Google may first say it hasn’t verified it: continue past that.' + (ok ? '' : ' For alerts, if Android calls it a restricted setting: ' + U.a('App info', 'mailinfo') + ', then ⋮ at the top right, then Allow restricted settings.') + '</p>'));
    const accts = Array.isArray(m.accts) ? m.accts : []; if (!gin && (accts.length > 1 || m.acct)) h += U.sec('From which account', U.chs([U.ch('Every account', 'mailacct', { a: '' }, { on: !m.acct }), ...accts.map(a => U.ch(esc(a), 'mailacct', { a }, { on: m.acct === a }))]));
    if (!gin && ok && !m.count) h += '<div class="in" style="margin-top:28px"><p class="para">None yet. It fills as ' + esc(app) + ' alerts you, from the moment it’s on, and can’t see emails from before.</p></div>';
  }
  return U.plain('The widget’s email', h + '<div class="in" style="margin-top:34px">' + U.note('Who, what about, and when. Never the email itself, and it’s locked on this phone.', 'lock') + '</div>', { say: on ? '' : 'Off. On, your newest emails show beside the picks, covered until you say.' });
};

// 2.12.3: THE EMAIL CHECK (Settings, The widget's email, Check it). Asked for on 23 Dec 15:44: "the email on the widget STILL does not
// work ... I need you to do a real in depth investigation". Every step an email takes to the widget could fail without a word, so this
// asks the phone, step by step: on, Android's OK, Android running the listener (and since when), alerts from any app since (a count),
// his email app's alerts showing now and the last ones it saw (their shape and what became of each; never who from or what about),
// how many are kept, whether saving works here, and a test alert from this app run through the same steps to the widget.
const mailChk = () => { try { return JSON.parse(A?.mailCheck?.() ?? '{}'); } catch { return {}; } };
const atWhen = ms => (D.dayOf(ms) === today() ? '' : D.sayDay(D.dayOf(ms), { weekday: 'short' }) + ' ') + D.hm(D.clockOf(ms));
const MAILWHY = { kept: ['On the widget', ''], test: ['The test, on the widget', ''], summary: ['Skipped', 'A summary of several, and each one comes on its own.'], account: ['Skipped', 'From another account than the one you picked.'], nosender: ['Skipped', 'It had no sender.'], ongoing: ['Skipped', 'Not an email. It stays on, like syncing.'], call: ['Skipped', 'A call.'], empty: ['Skipped', 'It had nothing in it.'], nosave: ['On the widget', 'But this phone wouldn’t save it.'], 'test-nosave': ['The test, on the widget', 'But it wasn’t saved.'], error: ['Skipped', 'It couldn’t be read.'] };
const mailCheckView = () => {
  if (!S.mailChk || Date.now() - (S.mailChkAt ?? 0) > 3000) { S.mailChk = mailChk(); S.mailChkAt = Date.now(); }
  const k = S.mailChk, app = esc(k.appName || 'Gmail'), log = Array.isArray(k.log) ? k.log : [], real = log.filter(o => !/^test/.test(o.why)), kept = real.filter(o => o.why === 'kept' || o.why === 'nosave'), gm = k.gmail ?? {}, A1 = (...L) => '<div class="acts">' + L.map(([w, a, i]) => U.sm(w, a, null, { i })).join('') + '</div>';
  const good = (h, p) => ({ i: 'check', h, p, c: 'past' }), bad = (h, p, x = '') => ({ i: 'dot', h: U.N(h), p, x }), next = (h, p, x = '') => ({ i: 'ring', h: '<span class="s">' + h + '</span>', p, x });
  const primary = app + ' alerts only for your Primary inbox, out of the box. In ' + app + ': the menu, Settings, your account, Notifications: All. Then Inbox notifications, Notify for every message.';
  let title = 'Why no emails?', say, L = [k.on ? good('It’s turned on', 'Your newest ' + nw(mailNow().n ?? 3) + ', behind the shutter.') : bad('It’s turned off', 'Turn it on, on the page before this one.')];
  if (gm.in) {   // signed in to Gmail: its own checks are what matter (alerts only make them sooner)
    const w = gmWhy(gm);
    L.push(gm.need ? bad('Google wants you to sign in again', esc(GMWHY.again[1]), A1(['Sign in again', 'gmailin', 'mail'])) : good('Signed in to Gmail', esc(gm.email || '') + '.'));
    if (!gm.need) L.push(w ? bad(esc(w[0]), esc(w[1]) + (gm.err === 'net' && k.online === false ? ' This phone is offline right now.' : ''), A1(['Check now', 'gmailsync', 'refresh'])) : gm.at ? good('The last check worked', esc(cap(agoWords(gm.at))) + ', in ' + (gm.which === 'inbox' ? 'your whole inbox' : 'Primary') + '.') : next('Not checked yet', 'It checks within a few minutes.', A1(['Check now', 'gmailsync', 'refresh'])));
    L.push(k.saveOk ? good('This phone can save them', '') : bad('This phone won’t save them', 'They show while the app is running, then they’re lost. ' + esc(k.saveErr || '')));
    L.push(k.count > 0 ? good(esc(cap(plur(k.count, 'email')) + ' on the widget'), 'Behind the shutter, newest first.') : next('Nothing in your ' + (gm.which === 'inbox' ? 'inbox' : 'Primary inbox') + ' yet', ''));
    L.push(k.access && k.listening ? good('Alerts are on, too', 'So a new one shows right away.') : next('Every 15 minutes or so', 'Sooner with your email app’s alerts, if you turn them on.'));
  } else {
    L.push(k.access ? good('Android allows it', k.conn ? 'Since ' + esc(atWhen(k.conn)) + '.' : '') : bad('Android’s OK is missing', 'Notification access for Family Events is off, so no alert can reach it.', A1(['Turn it on', 'mailaccess', 'check'], ['App info', 'mailinfo', 'info'])));
    if (k.access) {
      L.push(k.installed ? good(app + ' is on this phone', '') : bad(app + ' isn’t on this phone', 'Pick the email app you use.', '<div class="acts">' + U.sm('Pick it', 'wtapfor', { k: 'mail' }) + '</div>'));
      L.push(k.listening ? good('It’s listening', k.any ? esc(cap(plur(k.any, 'alert')) + ' from your apps since then.') : 'No alert from any app since then, which is normal if it’s been quiet.') : bad('Android has it stopped', 'An update, or the app being closed, can do that.' + (k.bgLimited ? ' Battery use is set to Restricted: App info, Battery, Unrestricted.' : ''), A1(['Start it again', 'mailrelisten', 'refresh'], ['Notification access', 'mailaccess', 'check'])));
      L.push(k.saveOk ? good('This phone can save them', '') : bad('This phone won’t save them', 'They show while the app is running, then they’re lost. ' + esc(k.saveErr || '')));
      L.push(k.count > 0 ? good(esc(cap(plur(k.count, 'email')) + ' on the widget'), 'Behind the shutter, newest first.') : real.length && !kept.length ? bad(app + '’s alerts weren’t emails', 'See what became of each, below. ' + primary, A1([app + '’s alerts', 'mailappalerts', 'mail'])) : next('Then emails show up', (k.mine ? '' : app + ' hasn’t alerted since. ') + primary, A1([app + '’s alerts', 'mailappalerts', 'mail'])));
    }
  }
  const wrong = L.findIndex(s => s.i === 'dot'); say = wrong < 0 ? (k.count > 0 ? U.Y('It’s working.') + ' Your emails are on the widget.' : U.Y('Everything works.') + ' It’s waiting for a new email.') : U.N(L[wrong].h.replace(/<[^>]+>/g, '') + '.') + (wrong > 0 && L.filter(s => s.i === 'dot').length === 1 ? ' Everything else works.' : ''); if (wrong < 0) title = 'The widget’s email'; oneNow(L);
  const res = S.mailTestRes, how = S.mailTestHow, test = res === 'wait' ? 'Sending it. Look again in a few seconds.' : res === 'ok' ? U.Y('It reached the widget.') + (how === 'direct' ? ' This phone can’t send the app’s alerts, so it tested the widget, not the listening.' : ' Look for “Test email” under the cover.') : res === 'nosave' ? U.N('It reached the widget, but wasn’t saved.') + ' ' + esc(k.saveErr || '') : res === 'missed' ? U.N('It didn’t reach the widget.') + ' Android isn’t passing alerts on. Start it again, then test again.' : '';
  return U.plain(title, U.line(endLast(L), 'margin-top:30px').replace('<ol class="th"', '<ol class="th nt"') +
    (log.length ? U.head('The last few') + U.line(endLast(log.slice(0, 6).map(o => { const w = MAILWHY[o.why] ?? [o.why, '']; return { t: esc(hm0(D.clockOf(o.at))), t2: D.dayOf(o.at) === today() ? '' : esc(wdShort(D.dayOf(o.at))), i: 'mail', h: w[0], p: w[1] }; }))) : '') +
    '<div class="in" style="margin-top:32px">' + (test ? '<p class="para" style="margin-bottom:16px">' + test + '</p>' : '') + '<div class="chs">' + (k.on && k.access && !gm.in ? U.ch(res && res !== 'wait' ? 'Test it again' : 'Send a test email', 'mailtest', null, { i: 'send' }) : '') + (k.testIn ? U.ch('Remove the test', 'mailtestclear') : '') + U.ch('Look again', 'mailrecheck', null, { i: 'refresh' }) + (k.on && k.access && !gm.in ? U.ch('Start over', 'mailrelisten') : '') + '</div><div style="margin-top:28px">' + U.note('Only its shape and what became of it show here. Never who it’s from, or what it says.', 'lock') + '</div></div>', { say });
};

// WHICH CALENDAR PLANS GO INTO (Settings, Your calendar): his pick, else his Google account's own
const calPickView = () => {
  let L = []; try { L = JSON.parse(A?.calList?.() ?? '[]'); } catch { }
  const off = calWrite() && A.calSyncOff?.() === true, n = S.cal?.n ?? 0;
  return U.plain('Your calendar', '<div class="in" style="margin-top:28px">' + (L.length ? '<p class="lab" style="margin-top:0">Plans go in</p>' + U.rows(L.map(c => U.row(esc(c.name || c.acct), esc(c.acct), { act: 'calpickset', d: { id: String(c.id) }, pic: '<span class="appl" style="background:' + (/^#[0-9A-Fa-f]{6}$/.test(c.color ?? '') ? c.color : 'var(--fillf)') + ';color:#FFF">' + ic('calendar') + '</span>', r: c.on ? 'tick' : '', label: (c.name || c.acct) + (c.on ? ', picked' : '') })), 'apps') : '<p class="para">No calendar the app can add to yet.</p><div class="acts">' + U.sm('Allow it', 'calask', null, { i: 'calendar' }) + '</div>') + '</div>' +
    (off ? '<div class="in" style="margin-top:26px"><p class="para">' + U.N('Auto-sync is off for it,') + ' so plans stay on this phone until it’s on: Settings, Passwords and accounts, your Google account, Account sync, Calendar.</p></div>' : '') +
    U.sec('What it reads', '<p class="para">' + (S.calState === 'granted' ? U.B(cap(plur(n, 'entry', 'entries')) + ',') + ' six weeks ahead, to see what fits. Ones marked “free” don’t block anything.' : 'Nothing yet. With it, what clashes with your plans moves out of the way.') + '</p>' + (S.calState === 'granted' ? '' : '<div class="acts">' + U.sm(S.calState === 'blocked' ? 'Open app settings' : 'Allow it', S.calState === 'blocked' ? 'settings' : 'askcal', null, { i: 'calendar' }) + '</div>')) +
    '<div class="in" style="margin-top:28px">' + U.note('It’s read on this phone, and only “fits” or “doesn’t fit” is kept. Plans already in a calendar stay where they are.', 'lock') + '</div>', { say: 'What you say yes to goes in it, and comes off if you change your mind.' });
};

// the widget opens the email settings (its "Email is off" line)
{ const was = window.FEnative.go; window.FEnative.go = (to = {}) => { if (to?.page === 'wtaps' && !BG) { H.length = 0; if (S.tab !== 'today') go('today'); S.wid = +to.wid || S.wid; openInfo(); openPage('wtaps'); return; }   // 3.2: that widget's settings, from a press and hold on it
  if (to?.page === 'mail' && !BG) { H.length = 0; if (S.tab !== 'today') go('today'); openInfo(); ACTS.mailset(); return; } was(to); }; }
Object.assign(window.FEnative, {
  // 2.13: Gmail's sign-in and checks (GmailSync.java): a word when something changed, and the email pages drawn again
  gmail: st => {
    if (!st || typeof st !== 'object' || BG) return;
    const was = S.gmPrev ?? null; S.gmPrev = st;
    if (was && st.in && !st.need && (!was.in || was.need)) toast(st.n ? 'Signed in. Your newest emails are on the widget' : 'Signed in to Gmail');
    else if (was && st.err && st.tryAt !== was.tryAt && st.err !== 'cancel' && !st.busy) toast((GMWHY[st.err] ?? ['Gmail: ' + st.err])[0]);
    if (S.info === 'mailcheck') { S.mailChk = mailChk(); S.mailChkAt = Date.now(); }
    if (S.info === 'mailset' || S.info === 'mailcheck') paintSheet();
  },
  // a ticket picked for a plan (or null): kept with what he chose it is and who it's for
  tix: (pid, it) => {
    if (!it?.id) { if (it === null) toast('No ticket saved'); return; }
    const d = S.tixD ?? { w: 'ticket', who: '' };
    if (tixAdd(pid, { k: it.kind === 'pdf' ? 'pdf' : 'pic', id: String(it.id), p: +it.pages || 1, n: String(it.name || '').slice(0, 80), w: d.w, who: d.who })) toast(tixWhat(d) + ' saved');
    else try { A.tixDrop(String(it.id)); } catch { }
    S.tixForm = null; if (S.info === 'tix') paintSheet();
  },
  // a picture or PDF shared to the app from another app (Gmail's attachment, a screenshot): which plan is it for?
  tixShared: it => {
    if (!it?.id || BG) { if (!BG) toast('Couldn’t take that file'); return; }
    S.tixIn = { id: String(it.id), kind: it.kind === 'pdf' ? 'pdf' : 'pic', p: +it.pages || 1, n: String(it.name || '').slice(0, 80) };
    H.length = 0; if (S.tab !== 'today') go('today'); openPage('tixin');
  },
});
// SAVE TO WHICH PLAN (a shared ticket): the plans from today on, the soonest first
const tixInView = () => {
  const x = S.tixIn, L = Object.values(S.plans).filter(p => p.day >= today() && !p.maybe).sort((a, b) => a.day - b.day || a.start - b.start).slice(0, 20); if (!x) return U.plain('Save it to which plan?', '', { l: 'x', act: 'tixinno' });
  const d = S.tixD ??= { w: 'ticket', who: '' }, pic = '<div class="in" style="margin-top:22px"><div class="qrc"><img src="tix/' + esc(x.id) + '-0" alt="The one you shared"></div></div>';
  if (!L.length) return U.plain('No plans to save it to', pic, { say: 'Plan the event first, then share this again.', l: 'x', act: 'tixinno', b: U.btn('Not now', 'tixinno', null, { c: 'w1' }) });
  return U.plain('Save it to which plan?', pic + '<div class="in" style="margin-top:8px">' + tixChoose(d) + '<p class="lab">Which plan?</p>' + U.rows(L.map(p => U.row(esc(p.title), esc(longDay(p.day) + (p.start >= 0 ? ' at ' + hmS(p.start) : '') + (tixOf(p.id).length ? '. ' + cap(plur(tixOf(p.id).length, 'saved', 'saved')) : '')), { act: 'tixinto', d: { p: p.id }, pic: U.pic(artOfPlan(p)) }))) + '</div>', { l: 'x', act: 'tixinno', b: U.btn('Not now', 'tixinno', null, { c: 'w1' }) });
};

const TIX_ACTS = {
  ...SPOT_ACTS,   // 3.6: his own parking spot
  tix: b => openTixPage(b.dataset.p),
  tixshow: b => { const pid = b.dataset.p; if (!tixOf(pid).length) return; const i = +b.dataset.i || 0; if (S.info === 'tixshow') { tixGo(i); return; } openTix(pid); if (i) setTimeout(() => tixGo(tixOrder(pid, null).findIndex(x => x.i === i)), 60); },
  tixin: b => openTix(b.dataset.p, 'in'),
  tixpark: b => openTix(b.dataset.p, 'park'),
  tixstep: b => tixGo(tixAt() + (+b.dataset.d || 0)),
  tixw: b => { (S.tixD ??= { w: 'ticket', who: '' }).w = b.dataset.w; paintSheet(); },
  tixwho: b => { (S.tixD ??= { w: 'ticket', who: '' }).who = b.dataset.who; paintSheet(); },
  tixall: () => { S.tixAll = true; paintSheet(); }, tixedit: () => { S.tixEdit = !S.tixEdit; S.tixDrop = null; paintSheet(); },
  tixadd: b => {
    const k = b.dataset.k, pid = S.tixPlan;
    if (k === 'pic' || k === 'file') { S.tixForm = null; try { A?.tixPick?.(k, pid); } catch (e) { toast('Couldn’t open the picker'); } return; }
    S.tixForm = S.tixForm === k || !k ? null : k; S.tixAll = false; paintSheet(); PANEL.scrollTop = 0;
    if (S.tixForm === 'code') setTimeout(() => $('#tixc')?.focus(), 80); else if (S.tixForm === 'link') setTimeout(() => $('#tixu')?.focus(), 80);
  },
  tixsave: b => {
    const k = b.dataset.k, pid = S.tixPlan, d = S.tixD ?? { w: 'ticket', who: '' }; let t = null;
    if (k === 'code') { const c = ($('#tixc')?.value ?? '').trim().slice(0, 60), n = ($('#tixn')?.value ?? '').trim().slice(0, 80); if (!c) { toast('Type the number first'); return; } t = { k: 'code', c, n }; }
    else if (k === 'link') { const u = ($('#tixu')?.value ?? '').trim(); if (!/^https:\/\/[^\s]+\.[^\s]+/i.test(u)) { toast('That doesn’t look like a link (https://…)'); return; } t = { k: 'link', url: u.slice(0, 600) }; }
    else if (k === 'app') { const p = b.dataset.pkg; if (!/^[A-Za-z0-9_]+(\.[A-Za-z0-9_]+)+$/.test(p ?? '')) return; t = { k: 'app', app: p, n: String(b.dataset.n || '').slice(0, 40) }; }
    if (!t) return;
    if (tixAdd(pid, { ...t, w: d.w, who: d.who })) { S.tixForm = null; S.tixAll = false; toast(tixWhat(d) + ' saved'); paintSheet(); }
  },
  tixdrop: b => { const key = b.dataset.p + ':' + b.dataset.i; if (S.tixDrop !== key) { S.tixDrop = key; paintSheet(); setTimeout(() => { if (S.tixDrop === key) { S.tixDrop = null; if (S.info === 'tix') paintSheet(); } }, 5000); return; } S.tixDrop = null; tixRemove(b.dataset.p, +b.dataset.i); toast('Removed'); paintSheet(); },
  tixno: b => { const pl = S.plans[b.dataset.p]; if (!pl) return; pl.tixNo = !pl.tixNo; savePlans(); paintSheet(); },
  tixapp: b => { const ok = A?.openApp?.(b.dataset.pkg) === true; if (!ok) toast((b.dataset.n || 'That app') + ' isn’t on this phone anymore'); },
  tixinto: b => { const x = S.tixIn, d = S.tixD ?? { w: 'ticket', who: '' }; if (!x) return; if (tixAdd(b.dataset.p, { k: x.kind, id: x.id, p: x.p, n: x.n, w: d.w, who: d.who })) { S.tixIn = null; toast(tixWhat(d) + ' saved to ' + (S.plans[b.dataset.p]?.title ?? 'the plan')); openTixPage(b.dataset.p); H.length = 0; } },
  tixinno: () => { const x = S.tixIn; if (x?.id) try { A.tixDrop(x.id); } catch { } S.tixIn = null; closeSheet(); },
  // parking
  parkagain: b => { const x = parkX(b.dataset); if (!x) return; const v = venueOf(x); PARKQ.delete(v.at ? parkKey(v.at) : 'q:' + v.q); parkLoad(x, true); paintSheet(); if (S.pnl) paintPnl(); },   // Look again: a new answer (still 20 a day at most)
  parkask: b => { const pl = S.plans[b.dataset.p]; if (!pl) return; pl.parkAsk = 1; savePlans(); parkLoad({ pl }); paintSheet(); if (S.pnl) paintPnl(); },   // an invitation: only when he taps
  // Park here: his pick, which nothing changes; tapped again, it goes back to the app's. The app's own pick stays until he says Not this one
  parkpick: b => {
    const pl = S.plans[b.dataset.p]; if (!pl) return; const { L } = parkShown({ pl }), y = L[+b.dataset.i]; if (!y) return;
    if (y.kept) { if (pl.lot?.auto) { toast('Going here. If it’s wrong, tap Not this one'); return; } delete pl.lot; S.parkV++; parkTend(); savePlans(); toast('Parking unpicked'); paintSheet(); if (S.pnl) paintPnl(); return; }
    const k = lotRec(y, 0); if (!k) { toast('Its address isn’t found yet. Look again in a moment'); return; } pl.lot = k; delete pl.lotMv; S.parkV++; savePlans(); if (pl.gone && !pl.parked) lotGo(pl); toast('Parking: ' + lotName(y)); paintSheet(); if (S.pnl) paintPnl();
  },
  // Not this one: never again for this place (by its point, or its name when it has none)
  parkno: b => {
    const x = parkX(b.dataset); if (!x) return; const v = venueOf(x), { L } = parkShown(x), y = L[+b.dataset.i]; if (!y || !v.at) return; const was = x.pl?.lot ?? null;
    PARKME.x.push({ v: v.at, at: y.at ?? null, n: y.n || '', on: now() }); if (was && sameLot(was, y)) delete x.pl.lot; const sp = spotOf(v.at), spi = sp && sameLot(y, sp) ? SPOTS.indexOf(sp) : -1; if (spi >= 0) SPOTS.splice(spi, 1);
    meSave(); parkTend(); if (x.pl) savePlans(); paintSheet(); if (S.pnl) paintPnl();
    toast('It won’t come up here again', 'Undo', () => { PARKME.x.pop(); if (spi >= 0) SPOTS.splice(spi, 0, sp); if (was && x.pl) x.pl.lot = was; meSave(); if (x.pl) savePlans(); paintSheet(); if (S.pnl) paintPnl(); });
  },
  ospot: () => { const pl = S.plans[S.out?.id]; if (!pl) return; pl.spot = ($('#ospot')?.value ?? '').trim().slice(0, 80); savePlans(); closePnl(); paintSheet(); toast(pl.spot ? 'Kept: ' + pl.spot : 'Cleared'); },
  // the steps after leaving: parked (the tickets come up), then in
  opark: b => { const pl = S.plans[b.dataset.p ?? S.out?.id]; if (!pl) return; pl.parked = now(); if (!pl.gone) pl.gone = pl.parked; parkUsed(pl); savePlans(); const k = keepOffer(pl); if (tixOf(pl.id).length) { paintSheet(); openTix(pl.id, 'in'); toast('Parked. Your tickets are ready', ...k); } else { toast('Parked', ...k); paint(); } },   // 3.6: with location allowed, one tap keeps the spot
  oin: b => { const pl = S.plans[b.dataset.p ?? S.out?.id]; if (!pl) return; pl.inside = now(); if (!pl.parked) pl.parked = pl.inside; if (!pl.gone) pl.gone = pl.inside; savePlans(); toast('Have fun'); paint(); },
  // Settings: the widget's email, which calendar
  mailset: () => openPage('mailset'),
  mailon: () => {   // 2.12.1: turned on anywhere (the widget's page, the email app's page), it goes on to Android's OK if that's still needed
    const m = mailNow(); try { A?.mailSet?.(JSON.stringify({ on: !m.on })); } catch { }
    if (!m.on && !m.access && !m.gmail?.in) { if (S.info !== 'mailset') { ACTS.mailset(); toast('One more step: sign in to Gmail, or Android’s OK'); return; } toast('Next: sign in to Gmail, or Android’s OK, below'); }   // 2.13
    else toast(m.on ? 'Emails off the widget, and forgotten' : 'Your newest emails are on the widget, behind the shutter');
    paintSheet();
  },
  mailaccess: () => { try { A?.mailAccess?.(); } catch { } },
  // 2.13: Gmail itself
  gmailin: () => { try { A?.gmailSignIn?.(); } catch { toast('Couldn’t open Google’s sign-in'); } },
  gmailsync: () => { try { A?.gmailSync?.(); } catch { } toast('Checking Gmail…'); },
  gmailwhich: b => { try { A?.gmailWhich?.(b.dataset.w); } catch { } paintSheet(); toast(b.dataset.w === 'inbox' ? 'The whole inbox: checking now' : 'Primary only: checking now'); },
  gmailout: () => { if (!S.gmOut) { S.gmOut = true; paintSheet(); setTimeout(() => { if (S.gmOut) { S.gmOut = false; if (S.info === 'mailset') paintSheet(); } }, 4000); return; } S.gmOut = false; try { A?.gmailSignOut?.(); } catch { } toast('Signed out of Gmail, and its emails forgotten'); },
  // 2.12.3: the check
  mailcheck: () => { S.mailChk = null; S.mailTestRes = null; openPage('mailcheck'); },
  mailrecheck: () => { S.mailChk = mailChk(); S.mailChkAt = Date.now(); paintSheet(); toast('Checked again'); },
  mailrelisten: () => { try { A?.mailRelisten?.(); } catch { } toast('Asking Android to start it again…'); setTimeout(() => { S.mailChk = mailChk(); S.mailChkAt = Date.now(); if (S.info === 'mailcheck' || S.info === 'mailset') paintSheet(); toast(S.mailChk.listening ? 'Listening again' : 'Still stopped: turn Notification access off and on'); }, 6000); },
  mailappalerts: () => { try { A?.mailAppAlerts?.(); } catch { } },
  mailtest: () => {
    const t0 = Date.now(); let how = ''; try { how = A?.mailTest?.() ?? ''; } catch { }
    S.mailTestHow = how; S.mailTestRes = 'wait'; paintSheet();
    setTimeout(() => { S.mailChk = mailChk(); S.mailChkAt = Date.now(); const top = (S.mailChk.log ?? []).find(o => /^test/.test(o.why) && o.at >= t0 - 1500); S.mailTestRes = !top ? 'missed' : top.why === 'test' ? 'ok' : 'nosave'; if (S.info === 'mailcheck') paintSheet(); }, how === 'direct' ? 700 : 3500);
  },
  mailtestclear: () => { try { A?.mailTestClear?.(); } catch { } S.mailChk = mailChk(); S.mailChkAt = Date.now(); S.mailTestRes = null; paintSheet(); toast('Test removed'); },
  mailinfo: () => { try { A?.appInfo?.(); } catch { } },
  mailacct: b => { try { A?.mailSet?.(JSON.stringify({ acct: b.dataset.a ?? '' })); } catch { } paintSheet(); },
  mailn: b => { try { A?.mailSet?.(JSON.stringify({ n: +b.dataset.n })); } catch { } paintSheet(); },
  mailhow: b => { try { A?.mailSet?.(JSON.stringify({ how: b.dataset.how })); } catch { } paintSheet(); },
  mailwho: b => { try { A?.mailSet?.(JSON.stringify({ who: b.dataset.who === '1' })); } catch { } paintSheet(); },
  mailauto: b => { try { A?.mailSet?.(JSON.stringify({ auto: +b.dataset.auto })); } catch { } paintSheet(); },
  calpick: () => openPage('calpick'),
  calpickset: b => { const ok = A?.calPick?.(b.dataset.id) === true; toast(ok ? 'New plans go into ' + (A.calName?.() || 'that calendar') : 'Couldn’t pick that calendar'); if (ok) back(); },
};
