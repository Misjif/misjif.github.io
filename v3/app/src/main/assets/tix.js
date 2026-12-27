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

// PARKING NEAR A PLAN: OpenStreetMap's lots and garages around the place (asked by the place's point, never his location), the closest
// that are public and likely open then, free or paid; and downtown, how the city's meters work. Kept a month a place
const PARK = store.get('park', {});   // "lat,lon" → { at, L: [{ n, at, acc, fee, kind, oh, cap }] }
const parkSave = () => { const k = Object.keys(PARK); for (const x of k) if (now() - PARK[x].at > 30 * DAYMS) delete PARK[x]; const left = Object.keys(PARK); if (left.length > 40) for (const x of left.sort((a, b) => PARK[a].at - PARK[b].at).slice(0, left.length - 40)) delete PARK[x]; store.set('park', PARK); };
const parkKey = at => (+at[0]).toFixed(4) + ',' + (+at[1]).toFixed(4);
const destOf = pl => {
  const o = srcOf(pl);
  if (o.r) { const q = whereTo(o.r); return { q, at: evGeo(o.r) ?? (q ? geoOf(q) : null) }; }
  if (o.p) { const q = IDS.whereOf(o.p, pl.day)?.a || o.p.addr || ''; return { q, at: q ? geoOf(q) : null }; }
  return { q: pl.place || '', at: pl.place ? geoOf(pl.place) : null };
};
const geoOne = async q => {
  if (!q || WEB || !A?.geocode) return null;
  const g = geoOf(q); if (g) return g;
  if (!geoDue(q)) return null;
  const v = JSON.parse(await call(id => A.geocode(id, q), 15000));
  const at = Array.isArray(v) && Number.isFinite(+v[0]) && Number.isFinite(+v[1]) && +v[0] !== 0 ? [+(+v[0]).toFixed(5), +(+v[1]).toFixed(5)] : null;
  GEO[geoKey(q)] = at ? [at[0], at[1], now()] : [0, 0, now()]; geoSave();
  return at;
};
const distM = (a, b) => { const R = 6371000, r = x => x * Math.PI / 180, dl = r(b[0] - a[0]), dn = r(b[1] - a[1]), h = Math.sin(dl / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const parkAsk = async at => {
  const q = '[out:json][timeout:20];nwr["amenity"="parking"](around:800,' + at[0] + ',' + at[1] + ');out body center 60;';
  const j = JSON.parse(await get('https://overpass-api.de/api/interpreter?data=' + encodeURIComponent(q)));
  if (!Array.isArray(j?.elements)) throw new Error('no list');
  return j.elements.map(e => {
    const t = e.tags ?? {}, la = +(e.lat ?? e.center?.lat), lo = +(e.lon ?? e.center?.lon);
    if (!Number.isFinite(la) || !Number.isFinite(lo)) return null;
    return { n: String(t.name || '').slice(0, 60), at: [+la.toFixed(5), +lo.toFixed(5)], acc: String(t.access || ''), fee: String(t.fee || ''), kind: /multi-storey|underground|rooftop/.test(t.parking || '') ? 'garage' : /street_side|lane|on_street/.test(t.parking || '') ? 'street' : 'lot', oh: String(t.opening_hours || '').slice(0, 120), cap: +t.capacity || 0 };
  }).filter(Boolean).slice(0, 60);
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
    if (!days.has(wd)) continue;
    if (/off|closed/i.test(m[2])) { hit = false; continue; }   // a later rule for the same day wins, as in OpenStreetMap
    hit = m[2].split(',').map(x => x.trim()).filter(Boolean).some(r => { const [a, b] = r.split('-').map(x => { const [h, mm] = x.split(':').map(Number); return h * 60 + mm; }); return tm >= a && tm < (b <= a ? b + 1440 : b); });
  }
  return hit;
};
const parkPicks = (pl, at, L) => {
  const wd = D.partsOf(pl.day).weekday, tm = pl.start >= 0 ? Math.max(0, pl.start - 10) : 600;
  return L.filter(x => !/^(private|no|permit|delivery|residents|employees)$/i.test(x.acc)).map(x => {
    const m = distM(at, x.at), open = ohOpen(x.oh, wd, tm), fee = /^no$/i.test(x.fee) ? 'free' : x.fee && !/^no$/i.test(x.fee) ? 'paid' : '';
    return { ...x, m: Math.round(m), open, fee, s: m + (/customers/i.test(x.acc) ? 250 : 0) + (open === false ? 3000 : 0) - (fee === 'free' ? 60 : 0) - (x.kind === 'garage' ? 25 : 0) - Math.min(x.cap, 400) / 8 };
  }).filter(x => x.m <= 900).sort((a, b) => a.s - b.s).slice(0, 3);
};
// downtown Lexington's street meters, from LEXPARK's own page (lexpark.org, Rates & Hours, read 24 Dec 2026): Monday to Friday, 9 AM to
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
const PARKQ = new Map();   // plan id → 'busy', 'fail' or 'none' (no point for the place)
const parkLoad = async pl => {
  if (PARKQ.get(pl.id) === 'busy' || WEB) return;
  PARKQ.set(pl.id, 'busy');
  try {
    const d = destOf(pl), at = d.at ?? await geoOne(d.q);
    if (!at) PARKQ.set(pl.id, 'none');
    else { const k = parkKey(at); if (!PARK[k] || now() - PARK[k].at > 30 * DAYMS) { PARK[k] = { at: now(), L: await parkAsk(at) }; parkSave(); } PARKQ.delete(pl.id); }
  } catch (e) { console.log('parking: ' + e.message); PARKQ.set(pl.id, 'fail'); }
  if (S.info === 'outing' && S.out?.id === pl.id) paintSheet();
};
const walkWords = m => { const n = Math.max(1, Math.round(m / 80)); return n === 1 ? 'a minute’s walk' : n + ' minutes’ walk'; };
const lotName = x => x.n || (x.kind === 'garage' ? 'Parking garage' : x.kind === 'street' ? 'Street parking' : 'Parking lot');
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
  parkagain: b => { PARKQ.delete(b.dataset.p); paintSheet(); },
  parkpick: b => { const pl = S.plans[b.dataset.p]; if (!pl) return; const d = destOf(pl), got = d.at ? PARK[parkKey(d.at)] : null, x = got ? parkPicks(pl, d.at, got.L)[+b.dataset.i] : null; if (!x) return; const same = pl.lot && Math.abs(pl.lot.at[0] - x.at[0]) < 1e-4 && Math.abs(pl.lot.at[1] - x.at[1]) < 1e-4; pl.lot = same ? null : { n: lotName(x), at: x.at }; savePlans(); if (pl.gone && !pl.parked && pl.lot) navTo('', pl.lot.at, pl.lot.n); toast(same ? 'Parking unpicked' : 'Parking: ' + lotName(x)); paintSheet(); },
  ospot: () => { const pl = S.plans[S.out?.id]; if (!pl) return; pl.spot = ($('#ospot')?.value ?? '').trim().slice(0, 80); savePlans(); closePnl(); paintSheet(); toast(pl.spot ? 'Kept: ' + pl.spot : 'Cleared'); },
  // the steps after leaving: parked (the tickets come up), then in
  opark: b => { const pl = S.plans[b.dataset.p ?? S.out?.id]; if (!pl) return; pl.parked = now(); if (!pl.gone) pl.gone = pl.parked; savePlans(); if (tixOf(pl.id).length) { paintSheet(); openTix(pl.id, 'in'); toast('Parked. Your tickets are ready'); } else { toast('Parked'); paint(); } },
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
