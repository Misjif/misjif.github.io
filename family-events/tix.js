'use strict';
// Lexington Family Events 2.12: TICKETS AND BOOKINGS, PARKING, THE STEPS AFTER LEAVING, YOUR APPS AND THE WIDGET'S EMAIL.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (core.js first, shell.js last).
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
const tixWho = t => t.who || 'All of us';
const tixAdd = (pid, t) => {
  const pl = S.plans[pid]; if (!pl || !TIXON) return false;
  const e = S.tix[pid] ??= { t: pl.title, d: pl.day, L: [] };
  e.t = pl.title; e.d = pl.day; e.L.push({ at: now(), w: 'ticket', who: '', ...t });
  if (!tixSave()) { e.L.pop(); if (!e.L.length) delete S.tix[pid]; return false; }
  if (!pl.st?.booked) { pl.st = { ...pl.st, booked: true }; savePlans(); }   // saving one marks it booked (Plans, Your plan)
  return true;
};
const tixRemove = (pid, i) => {
  const L = tixOf(pid), t = L[i]; if (!t) return;
  L.splice(i, 1);
  if (t.id) try { A.tixDrop(t.id); } catch { }
  if (!L.length) delete S.tix[pid];
  tixSave();
};
// a plan that moved or was swapped (another day of it, Plan B): its tickets go with it
const tixMove = (from, to) => {
  if (!S.tix[from] || from === to) return;
  const e = S.tix[from], p = S.plans[to];
  S.tix[to] = { t: p?.title ?? e.t, d: p?.day ?? e.d, L: [...(S.tix[to]?.L ?? []), ...e.L] };
  delete S.tix[from]; tixSave();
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
const inApp = L => L.filter(t => t.k === 'app');
// THE BOX on each plan (the Plans tab, Your plan): saved, needed and not saved, or not needed
const tixBox = (pl, big = false) => {
  if (!TIXON || pl.maybe) return '';
  const L = tixOf(pl.id), need = tixNeed(pl), cls = 'ptix' + (big ? ' big' : '');
  const btn = (k, icon, b, i) => '<button class="' + cls + ' ' + k + '" data-act="tix" data-p="' + esc(pl.id) + '">' + ic(icon) + '<span><b>' + esc(b) + '</b>' + (i ? '<i>' + esc(i) + '</i>' : '') + '</span>' + ic('right') + '</button>';
  if (L.length) { const a = inApp(L); return btn('ok', 'check', 'Saved: ' + tixCount(L), a.length ? 'Open ' + (a[0].n || 'its app') + ' once before you leave' : big ? 'Tap to see them, or add more' : ''); }
  if (pl.tixNo) return big ? btn('no', 'ticket', 'No tickets needed', 'You said so. Tap to add one anyway') : '';
  return need ? btn('need', 'ticket', 'Tickets or a booking: none saved yet', 'Save them here before the day') : btn('none', 'ticket', 'No tickets needed', big ? 'Free entry. Tap to save one anyway' : '');
};
const tixRow = pl => tixBox(pl, true);

// THE TICKETS PAGE (S.info = 'tix', S.tixPlan): what's saved, adding more (a picture, a PDF, a number, an app, a link), and the tips
const tixKindIcon = t => t.k === 'code' ? 'tag' : t.k === 'app' ? 'phone' : t.k === 'link' ? 'web' : t.k === 'pdf' ? 'list' : 'camera';
const tixSub = t => t.k === 'code' ? t.c : t.k === 'app' ? 'In ' + (t.n || 'its app') + ': opens there' : t.k === 'link' ? (D.hostOf(t.url) || 'A link') : t.k === 'pdf' ? (t.p > 1 ? 'PDF, ' + t.p + ' pages' : 'PDF') : 'Picture';
const tixCard = (pl, t, i) => {
  const pic = (t.k === 'pic' || t.k === 'pdf') && t.id ? '<span class="tthumb"><img src="tix/' + esc(t.id) + '-0" alt="" loading="lazy"></span>' : '<span class="tthumb ic">' + ic(tixKindIcon(t)) + '</span>', drop = S.tixDrop === pl.id + ':' + i;
  return '<div class="tixc"><button class="tixc-m" data-act="tixshow" data-p="' + esc(pl.id) + '" data-i="' + i + '" aria-label="' + esc(tixWhat(t) + ' for ' + tixWho(t) + ', ' + tixSub(t) + '. Shows it') + '">' + pic +
    '<span class="sx"><b>' + esc(tixWhat(t) + ' · ' + tixWho(t)) + '</b><small>' + esc(tixSub(t)) + '</small></span></button>' +
    '<button class="linkbtn' + (drop ? ' warn' : '') + '" data-act="tixdrop" data-p="' + esc(pl.id) + '" data-i="' + i + '">' + (drop ? 'Tap again to remove' : 'Remove') + '</button></div>';
};
const whoChoices = () => { const kid = S.prefs.kid?.name, her = herName() || ''; return [['', 'All of us'], ['Me', 'Me'], [her || 'Her', her || 'Her'], [kid || 'Little one', kid || 'Little one']]; };
const tixView = () => {
  const pl = S.plans[S.tixPlan];
  let h = '<div class="info-top"><button class="round" data-act="close" aria-label="Back">' + ic('left') + '</button><h1>Tickets and booking</h1></div><div class="info-body set tixs">';
  if (!pl) return h + '<p class="ci-p">This plan isn’t planned anymore.</p></div>';
  const L = tixOf(pl.id), d = S.tixD ??= { w: 'ticket', who: '' }, f = S.tixForm;
  h += '<p class="snote tixfor">' + ic('calendar') + esc(pl.title + ' · ' + longDay(pl.day) + (pl.start >= 0 ? ', ' + D.hm(pl.start) : '')) + '</p>';
  if (tixLocked) h += '<div class="callout warn">' + ic('alert') + '<div><b>Locked right now</b><span>The phone couldn’t open the tickets’ lock. Close the app and open it again.</span></div></div>';
  if (L.length) h += slabel('Saved') + '<div class="tixl">' + L.map((t, i) => tixCard(pl, t, i)).join('') + '</div><button class="btn gold wide tixgo" data-act="tixshow" data-p="' + esc(pl.id) + '" data-i="0">' + ic('ticket') + (L.length > 1 ? 'Show them, ready to scan' : 'Show it, ready to scan') + '</button>';
  h += slabel(L.length ? 'Add another' : 'Save your tickets or booking') +
    '<div class="tixopt"><span class="tlbl">It’s a</span><div class="chips">' + TIXW.map(([k, w, i]) => '<button class="chip' + (d.w === k ? ' on' : '') + '" data-act="tixw" data-w="' + k + '" aria-pressed="' + (d.w === k) + '">' + ic(i) + esc(w) + '</button>').join('') + '</div></div>' +
    '<div class="tixopt"><span class="tlbl">For</span><div class="chips">' + whoChoices().map(([k, w]) => '<button class="chip' + (d.who === k ? ' on' : '') + '" data-act="tixwho" data-who="' + esc(k) + '" aria-pressed="' + (d.who === k) + '">' + esc(w) + '</button>').join('') + '</div></div>' +
    '<div class="tixadd">' + [['pic', 'camera', 'Screenshot or photo'], ['file', 'list', 'PDF or file'], ['code', 'tag', 'Confirmation number'], ['app', 'phone', 'It’s in an app'], ['link', 'web', 'A link']].map(([k, i, w]) =>
      '<button class="tadd' + (f === k ? ' on' : '') + '" data-act="tixadd" data-k="' + k + '"' + (tixLocked ? ' disabled' : '') + '>' + ic(i) + '<span>' + esc(w) + '</span></button>').join('') + '</div>';
  if (f === 'code') h += '<div class="box tixf"><label class="field"><span>The confirmation or booking number</span><input id="tixc" type="text" maxlength="60" autocomplete="off" autocapitalize="characters" spellcheck="false"></label><label class="field"><span>A note, if you like (whose name it’s under, the table)</span><input id="tixn" type="text" maxlength="80"></label><div class="row"><button class="btn gold" data-act="tixsave" data-k="code">' + ic('check') + 'Save it</button><button class="btn glass" data-act="tixadd" data-k="">Cancel</button></div></div>';
  if (f === 'link') h += '<div class="box tixf"><label class="field"><span>The link to the tickets (from the email, or their site)</span><input id="tixu" type="url" maxlength="600" placeholder="https://" autocomplete="off" spellcheck="false"></label><div class="row"><button class="btn gold" data-act="tixsave" data-k="link">' + ic('check') + 'Save it</button><button class="btn glass" data-act="tixadd" data-k="">Cancel</button></div></div>';
  if (f === 'app') {
    let list = []; try { list = JSON.parse(A?.apps?.('tix') ?? '[]'); } catch { }
    const fit = list.filter(a => a.fit), rest = list.filter(a => !a.fit), row = a => '<button class="wapp" data-act="tixsave" data-k="app" data-pkg="' + esc(a.p) + '" data-n="' + esc(a.n) + '"><span class="wico"><img src="appicon/' + encodeURIComponent(a.p) + '.png" alt="" loading="lazy" width="40" height="40"></span><span class="sx"><b>' + esc(a.n) + '</b></span></button>';
    h += '<div class="box tixf"><p style="margin-top:0">Tickets whose code changes every few seconds (Ticketmaster, AXS and more) only scan in their app, so a screenshot won’t work. Pick the app: on the day, the button opens it, and the app reminds you to open it once before you leave, while you have signal.</p>' +
      (fit.length ? '<div class="sgroup">' + fit.map(row).join('') + '</div>' : '<p class="snote">No ticket or wallet apps found. Pick it from all your apps:</p>') +
      (rest.length ? (S.tixAll || !fit.length ? '<div class="sgroup">' + rest.map(row).join('') + '</div>' : '<button class="btn glass wide" data-act="tixall">' + ic('list') + 'Every other app (' + rest.length + ')</button>') : '') +
      '<div class="row"><button class="btn glass" data-act="tixadd" data-k="">Cancel</button></div></div>';
  }
  if (!L.length && tixNeed(pl)) h += pl.tixNo ? '<p class="snote">Marked as not needed. <button class="linkbtn" data-act="tixno" data-p="' + esc(pl.id) + '">Undo</button></p>' : '<button class="linkbtn tixno" data-act="tixno" data-p="' + esc(pl.id) + '">No tickets needed for this one</button>';
  h += '<div class="box tixtips"><h3>' + ic('info') + 'What helps at the door</h3><ul>' +
    '<li>Save them now, not in line: screenshots and PDFs work with no signal.</li>' +
    '<li>Tickets in an app (Ticketmaster, AXS): open them once before you leave, so they load.</li>' +
    '<li>At the door the app turns the screen all the way up. Swipe to the next person’s ticket.</li>' +
    '<li>Keep the confirmation number too: the box office can look you up with it.</li>' +
    '<li>Charge the phone: it’s your tickets today.</li></ul></div>';
  return h + '<p class="snote">' + ic('house') + 'Kept only on this phone, locked with a key in its security chip. Never backed up, never sent, not to her phone either.</p></div>';
};

// THE VIEWER (S.info = 'tixshow', S.tixS = { p, i }): one ticket a screen, full width, the screen all the way up, swipe to the next
const tixOrder = (pid, only) => { const L = tixOf(pid).map((t, i) => ({ t, i })); return only === 'park' ? [...L.filter(x => x.t.w === 'park'), ...L.filter(x => x.t.w !== 'park')] : only === 'in' ? [...L.filter(x => x.t.w !== 'park'), ...L.filter(x => x.t.w === 'park')] : L; };
const tixPage = ({ t, i }) => {
  let body;
  if (t.k === 'pic' && t.id) body = '<div class="tpaper"><img src="tix/' + esc(t.id) + '-0" alt="' + esc(tixWhat(t) + ' for ' + tixWho(t)) + '"></div>';
  else if (t.k === 'pdf' && t.id) body = Array.from({ length: Math.max(1, Math.min(6, t.p || 1)) }, (_, n) => '<div class="tpaper"><img src="tix/' + esc(t.id) + '-' + n + '" alt="' + esc(tixWhat(t) + ', page ' + (n + 1)) + '"></div>').join('');
  else if (t.k === 'code') body = '<div class="tcode"><small>' + esc(t.n && t.n !== 'Confirmation' ? t.n : 'Confirmation number') + '</small><b class="num">' + esc(t.c) + '</b><span>Show this at the door or the box office.</span></div>';
  else if (t.k === 'app') body = '<div class="tapp">' + ic('phone') + '<b>' + esc('This one is in ' + (t.n || 'its app')) + '</b><span>Its code changes every few seconds, so it only scans there. A screenshot won’t work.</span><button class="btn gold wide" data-act="tixapp" data-pkg="' + esc(t.app) + '" data-n="' + esc(t.n || '') + '">' + ic('go') + esc('Open ' + (t.n || 'the app')) + '</button></div>';
  else if (t.k === 'link') body = '<div class="tapp">' + ic('web') + '<b>' + esc(D.hostOf(t.url) || 'The tickets page') + '</b><span>The tickets are on their page.</span><button class="btn gold wide" data-act="url" data-url="' + esc(t.url) + '">' + ic('go') + 'Open the tickets</button></div>';
  else body = '<div class="tapp">' + ic('alert') + '<b>This one can’t be shown</b><span>Its picture is missing. Remove it and save it again.</span></div>';
  return '<section class="tpage" data-i="' + i + '"><div class="twho"><b>' + esc(tixWhat(t)) + '</b><span>' + esc(tixWho(t)) + '</span></div>' + body + '</section>';
};
const tixShowView = () => {
  const s = S.tixS ?? {}, pl = S.plans[s.p], L = pl ? tixOrder(pl.id, s.only) : [];
  let h = '<div class="tixv"><div class="tv-top"><button class="round" data-act="close" aria-label="Close">' + ic('x') + '</button><div class="tv-t"><small>' + esc(pl ? pl.title : 'Tickets') + '</small><b class="tv-n" aria-live="polite">' + (L.length ? '1 of ' + L.length : '') + '</b></div>' +
    (pl ? '<button class="round" data-act="tix" data-p="' + esc(pl.id) + '" aria-label="Edit the tickets">' + ic('adjust') + '</button>' : '') + '</div>';
  if (!L.length) return h + '<p class="ci-p">No tickets saved for this plan.</p></div>';
  h += '<div class="tstrip" tabindex="0" aria-label="Tickets, swipe for the next">' + L.map(tixPage).join('') + '</div>';
  if (L.length > 1) h += '<div class="tdots" aria-hidden="true">' + L.map((_, k) => '<i' + (k === 0 ? ' class="on"' : '') + '></i>').join('') + '</div><div class="tv-nav"><button class="btn glass" data-act="tixstep" data-d="-1">' + ic('left') + 'Back</button><button class="btn glass" data-act="tixstep" data-d="1">Next' + ic('right') + '</button></div>';
  return h + '<p class="tv-note">' + ic('sun') + 'The screen is all the way up while a ticket shows.</p></div>';
};
// the screen at full brightness and kept on while the viewer is open, and back to normal after, whichever way it closes
let brightNow = false;
const tixBright = () => {
  const want = !BG && !SHEET.hidden && S.info === 'tixshow';
  if (want === brightNow || !A?.bright) return;
  brightNow = want; try { A.bright(want); } catch { }
};
const tixAt = () => { const st = $('.tstrip'); return st ? Math.round(st.scrollLeft / Math.max(1, st.clientWidth)) : 0; };
const tixGo = k => { const st = $('.tstrip'); if (!st) return; const n = st.children.length, i = Math.max(0, Math.min(n - 1, k)); st.scrollTo({ left: i * st.clientWidth, behavior: still() ? 'auto' : 'smooth' }); tixMark(i); };
const tixMark = i => { const n = $('.tstrip')?.children.length ?? 0, t = $('.tv-n'); if (t && n) t.textContent = (i + 1) + ' of ' + n; document.querySelectorAll('.tdots i').forEach((e, k) => e.classList.toggle('on', k === i)); if (S.tixS) S.tixS.at = i; };
document.addEventListener('scroll', e => { if (e.target?.classList?.contains('tstrip')) tixMark(tixAt()); }, true);
// after a repaint, the viewer stays on the ticket it was on
const tixAfter = () => { tixBright(); if (S.info === 'tixshow' && S.tixS?.at) { const st = $('.tstrip'); if (st && tixAt() !== S.tixS.at) { st.scrollLeft = S.tixS.at * st.clientWidth; tixMark(S.tixS.at); } } };
const openTix = (pid, only = null) => { if (!tixOf(pid).length) { openTixPage(pid); return; } remember(); S.tixS = { p: pid, only, at: 0 }; S.info = 'tixshow'; S.open = null; S.idea = null; SHEET.hidden = false; document.documentElement.classList.add('locked'); paintSheet(); PANEL.scrollTop = 0; deep(); };
const openTixPage = pid => { remember(); S.tixPlan = pid; S.tixForm = null; S.tixDrop = null; S.tixAll = false; S.info = 'tix'; S.open = null; S.idea = null; SHEET.hidden = false; document.documentElement.classList.add('locked'); paintSheet(); PANEL.scrollTop = 0; deep(); };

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
const walkWords = m => Math.max(1, Math.round(m / 80)) + ' min walk';
const lotName = x => x.n || (x.kind === 'garage' ? 'Parking garage' : x.kind === 'street' ? 'Street parking' : 'Parking lot');
const parkBox = (pl, onWay) => {
  if (WEB) return '';
  const o = srcOf(pl), d = destOf(pl), note = o.p?.park || '', st = PARKQ.get(pl.id), passes = tixOf(pl.id).filter(t => t.w === 'park');
  let h = '<div class="box opark2" id="opark"><h3>' + ic('parking') + 'Parking</h3>';
  if (note) h += '<p class="opark">' + ic('pin') + '<span>' + esc(note) + '</span></p>';
  if (passes.length) h += '<p class="ppass">' + ic('check') + '<span><b>Parking pass saved</b></span><button class="linkbtn" data-act="tixpark" data-p="' + esc(pl.id) + '">Show it</button></p>';
  const got = d.at ? PARK[parkKey(d.at)] : null;
  if (!got) {
    if (!st) parkLoad(pl);
    h += st === 'fail' ? '<p class="snote">Couldn’t look up parking just now.</p><button class="btn glass sm" data-act="parkagain" data-p="' + esc(pl.id) + '">' + ic('refresh') + 'Try again</button>' : st === 'none' ? '<p class="snote">The map couldn’t place this one, so there’s no parking list. Look for signs near the entrance.</p>' : '<p class="snote">Finding parking near it…</p>';
  } else {
    const L = parkPicks(pl, d.at, got.L), pick = pl.lot;
    h += L.length ? '<ul class="plots">' + L.map((x, i) => { const on = pick && Math.abs(pick.at[0] - x.at[0]) < 1e-4 && Math.abs(pick.at[1] - x.at[1]) < 1e-4;
      return '<li' + (on ? ' class="on"' : '') + '><span class="pl-t"><b>' + esc(lotName(x)) + '</b><i>' + esc([walkWords(x.m), x.fee === 'free' ? 'Free' : x.fee === 'paid' ? 'Paid' : 'Fee unknown', x.open === true ? 'Open then' : x.open === false ? 'Likely closed then' : x.kind === 'garage' ? 'Garage' : ''].filter(Boolean).join(' · ')) + '</i></span>' +
        '<button class="btn ' + (on ? 'gold' : 'glass') + ' sm" data-act="parkpick" data-p="' + esc(pl.id) + '" data-i="' + i + '" aria-pressed="' + !!on + '">' + (on ? ic('check') + 'Going here' : 'Park here') + '</button></li>'; }).join('') + '</ul>' +
      '<p class="snote">From OpenStreetMap: lots and garages anyone can use, closest first. ' + (pick ? 'We’re leaving takes you to the one you picked.' : 'Pick one and We’re leaving takes you there.') + '</p>'
      : '<p class="snote">No public lots on the map within a 10-minute walk. Look for street parking, or the place’s own lot.</p>';
  }
  const mtr = meterNote(d.at, pl); if (mtr) h += '<p class="pmeter">' + ic('info') + '<span>' + esc(mtr) + '</span></p>';
  if (onWay || pl.parked) h += '<label class="field"><span>Where we parked (the level, the row, a landmark)</span><input id="ospot" type="text" maxlength="80" value="' + esc(pl.spot ?? '') + '"></label><button class="btn glass sm" data-act="ospot">' + ic('check') + 'Keep it</button>';
  return h + '</div>';
};
// the outing's tickets box: always there (before, on the way, at the door), and at the top once parked
const tixOutBox = (pl, top) => {
  if (!TIXON) return '';
  const L = tixOf(pl.id), a = inApp(L);
  if (!L.length) return tixNeed(pl) && !pl.tixNo ? '<div class="box otix need">' + ic('ticket') + '<div><b>No tickets or booking saved</b><span>Save them now, so they’re here at the door.</span><div class="row"><button class="btn gold sm" data-act="tix" data-p="' + esc(pl.id) + '">' + ic('add') + 'Add them</button></div></div></div>' : '';
  return '<div class="box otix' + (top ? ' top' : '') + '">' + ic('ticket') + '<div><b>' + esc(top ? 'Your tickets are ready' : 'Saved: ' + tixCount(L)) + '</b><span>' + esc(top ? tixCount(L) + (L.length > 1 ? ', a swipe apart' : '') : a.length ? 'One is in ' + (a[0].n || 'its app') + ': open it once before you leave' : 'They show up at the door, the screen all the way up') + '</span>' +
    '<div class="row"><button class="btn gold sm" data-act="tixin" data-p="' + esc(pl.id) + '">' + ic('ticket') + (L.length > 1 ? 'Show them' : 'Show it') + '</button><button class="btn glass sm" data-act="tix" data-p="' + esc(pl.id) + '">' + ic('adjust') + 'Change</button></div></div></div>';
};

// YOUR APPS (Settings): what directions, email, the calendar, the clock and the weather open (Taps.java keeps the picks)
const appsRows = () => { const t = wtapsNow(); return [['gps', 'go', 'Directions', 'We’re leaving, Directions, parking'], ['mail', 'mail', 'Email', 'The widget’s emails open in it'], ['date', 'calendar', 'Calendar', 'The widget’s date'], ['clock', 'clock', 'Clock', 'The widget’s time'], ['wx', 'sun', 'Weather', 'The widget’s weather']]
  .map(([k, i, b, s]) => srow('wtapfor', i, b, s, wtapWord(t, k) === 'The usual' ? (WSPOT.find(x => x[0] === k)?.[5] ?? 'The usual') : wtapWord(t, k), ' data-k="' + k + '"')).join(''); };

// THE WIDGET'S EMAIL (Settings): on or off, Android's OK, which app and account, how many, and how the cover works
const mailNow = () => { try { return JSON.parse(A?.mailState?.() ?? '{}'); } catch { return {}; } };
const mailOpt = (act, k, v, cur, b, s = '') => '<button class="opt' + (cur === v ? ' on' : '') + '" data-act="' + act + '" data-' + k + '="' + esc(v) + '" aria-pressed="' + (cur === v) + '"><b>' + esc(b) + '</b>' + (s ? '<small>' + esc(s) + '</small>' : '') + '</button>';
// 2.13: GMAIL ITSELF (GmailSync.java): Sign in with Google, then the widget reads the inbox directly. What each answer means, in words
const GMWHY = {
  unregistered: ['Google doesn’t know this app yet', 'Its one-time Google registration isn’t done yet, or doesn’t match this copy of the app. Whoever set up the app does that once (PLAN.md, Gmail sign-in).'],
  cancel: ['Sign-in was cancelled', 'Nothing changed. Sign in whenever you like.'],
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
const gmailBox = gm => {
  const w = gmWhy(gm), busy = !!gm.busy, warn = w ? '<p class="snote warn">' + ic('alert') + '<b>' + esc(w[0]) + '.</b> ' + esc(w[1]) + (gm.msg ? ' <small>(' + esc(gm.msg) + ')</small>' : '') + '</p>' : '';
  if (!gm.in || gm.need) return '<div class="box gmbox"><p style="margin-top:0">' + esc(gm.need ? 'Google asks you to sign in again.' : 'Sign in with your Google account and the widget reads your inbox straight from Gmail, so it doesn’t depend on Gmail’s alerts.') + '</p>' + (gm.err === 'again' ? '' : warn) +
    '<div class="row"><button class="btn gold" data-act="gmailin"' + (busy ? ' disabled' : '') + '>' + ic('mail') + (busy ? 'Opening Google…' : gm.need ? 'Sign in again' : 'Sign in with Google') + '</button></div>' +
    '<p class="snote">Google’s own screen opens: pick your account, then Allow. The app isn’t from the Play Store, so Google may first say it hasn’t verified it: continue past that. Only who sent each email, the subject and when are read, never what it says.</p></div>';
  const which = gm.which === 'inbox' ? 'inbox' : 'primary';
  return '<div class="box gmbox"><div class="big-line ok">' + ic('check') + '<b>Signed in</b></div><p>' + esc(gm.email || 'Your Gmail') + '</p>' +
    '<p class="snote">' + esc((gm.at ? 'Checked ' + atWhen(gm.at) + (gm.n ? ': ' + gm.n + ' email' + (gm.n === 1 ? '' : 's') + ' on the widget' : ': nothing in your ' + (which === 'inbox' ? 'inbox' : 'Primary inbox')) : 'Not checked yet') + '. It checks every 15 minutes or so, and when you open the app.') + '</p>' + warn +
    '<div class="opts">' + mailOpt('gmailwhich', 'w', 'primary', which, 'Primary', 'Like Gmail’s alerts') + mailOpt('gmailwhich', 'w', 'inbox', which, 'Whole inbox', 'Promotions and Updates too') + '</div>' +
    '<div class="row"><button class="btn glass" data-act="gmailsync"' + (busy ? ' disabled' : '') + '>' + ic('refresh') + (busy ? 'Checking…' : 'Check now') + '</button><button class="btn glass" data-act="gmailout">' + ic('x') + (S.gmOut ? 'Tap again to sign out' : 'Sign out') + '</button></div></div>';
};
const mailSetView = () => {
  const m = mailNow(), on = !!m.on, ok = !!m.access, gm = m.gmail ?? {}, gin = !!gm.in && !gm.need;
  let h = '<div class="info-top"><button class="round" data-act="close" aria-label="Back">' + ic('left') + '</button><h1>The widget’s email</h1></div><div class="info-body set">';
  h += '<div class="sgroup">' + swrow('mailon', 'Newest emails on the widget', 'Beside the second and third picks, under a cover that you open.', on, 'mailbox') + '</div>';
  if (on) {
    h += slabel('Gmail') + gmailBox(gm);   // 2.13: the sure way for Gmail, first
    if (gin) h += '<p class="snote">' + esc(ok ? 'Notification access is on too, so a new email shows the moment Gmail alerts you.' : 'Optional: with Notification access on, a new email shows the moment Gmail alerts you, not within 15 minutes.') + '</p>' + (ok ? '' : '<div class="row"><button class="btn glass sm" data-act="mailaccess">' + ic('check') + 'Notification access</button></div>');
    else {
      h += slabel('Or: your email app’s alerts') + (ok ? '<div class="box"><div class="big-line ok">' + ic('check') + '<b>Allowed</b></div><p>It reads only ' + esc(m.appName || 'Gmail') + '’s new-mail alerts. Every other app’s alerts are ignored.</p>' +
          (m.listening === false ? '<p class="snote warn">' + ic('alert') + 'Android has it stopped right now, so no email can come in. Check it, below, starts it again.</p>' : '') + '</div>'
        : '<div class="box"><p style="margin-top:0">For any email app: the widget shows its new-mail alerts, so Android asks you to turn on Notification access for Family Events. No sign-in.</p><div class="row"><button class="btn glass" data-act="mailaccess">' + ic('check') + 'Turn it on</button></div>' +
          '<p class="snote">If Android says it’s a restricted setting (it does for apps not from the Play Store): tap App info, then ⋮ at the top right, then Allow restricted settings. Then Turn it on again.</p><div class="row"><button class="btn glass" data-act="mailinfo">' + ic('info') + 'App info</button></div></div>');
      h += '<div class="sgroup">' + srow('wtapfor', 'mail', 'Email app', 'Its new emails show, and a tap opens one in it', m.appName || 'Gmail', ' data-k="mail"') + '</div>' +
        '<p class="snote">' + esc('It fills as ' + (m.appName || 'Gmail') + ' alerts you to new emails, from the moment it’s on, and keeps the newest three, read or not. It can’t see emails from before, or ones ' + (m.appName || 'Gmail') + ' doesn’t alert you to: in ' + (m.appName || 'Gmail') + '’s Settings, your account, Notifications decides which.') + (m.count ? '' : ' <b>None yet.</b>') + '</p>';   // 2.12.1
      const accts = Array.isArray(m.accts) ? m.accts : [];
      if (accts.length > 1 || m.acct) h += '<div class="opts accts">' + mailOpt('mailacct', 'a', '', m.acct || '', 'Every account') + accts.map(a => mailOpt('mailacct', 'a', a, m.acct || '', a)).join('') + '</div>';
    }
    h += slabel('How many') + '<div class="opts">' + [1, 2, 3].map(n => mailOpt('mailn', 'n', String(n), String(m.n ?? 3), n === 1 ? 'The newest' : 'Newest ' + n)).join('') + '</div>';
    h += slabel('The cover') + '<div class="opts">' + mailOpt('mailhow', 'how', 'tap', m.how || 'tap', 'Tap it', 'A tap on the cover shows them') + mailOpt('mailhow', 'how', 'corner', m.how || 'tap', 'Corner button', 'A small eye at the bottom right') + mailOpt('mailhow', 'how', 'swipe', m.how || 'tap', 'Swipe it', 'Up slides the cover away, down slides it back') + '</div>';
    h += slabel('Covers them again') + '<div class="opts">' + [[1, 'After 1 min'], [5, 'After 5 min'], [15, 'After 15 min'], [0, 'Not by itself']].map(([v, b]) => mailOpt('mailauto', 'auto', String(v), String(m.auto ?? 1), b)).join('') + '</div>';
    h += slabel('Not working?') + '<div class="sgroup">' + srow('mailcheck', 'search', 'Check it', 'What’s coming in, what isn’t and why', '') + '</div>';   // 2.12.3
  }
  h += '<div class="box mailpriv"><h3>' + ic('eyeoff') + 'Private by design</h3><p style="margin-top:0">Only who each email is from, the subject and when, for the newest three, locked on this phone with its security chip. Never the email itself. Signed in, this phone asks Gmail directly (no other server); with alerts, it reads the alerts your email app already shows. Turning it off forgets them, and Sign out takes Gmail’s access back.</p></div>';
  return h + '</div>';
};

// 2.12.3: THE EMAIL CHECK (Settings, The widget's email, Check it). Asked for on 23 Dec 15:44: "the email on the widget STILL does not
// work ... I need you to do a real in depth investigation". Every step an email takes to the widget could fail without a word, so this
// asks the phone, step by step: on, Android's OK, Android running the listener (and since when), alerts from any app since (a count),
// his email app's alerts showing now and the last ones it saw (their shape and what became of each; never who from or what about),
// how many are kept, whether saving works here, and a test alert from this app run through the same steps to the widget.
const mailChk = () => { try { return JSON.parse(A?.mailCheck?.() ?? '{}'); } catch { return {}; } };
const atWhen = ms => (D.dayOf(ms) === today() ? '' : D.sayDay(D.dayOf(ms), { weekday: 'short' }) + ' ') + D.hm(D.clockOf(ms));
const MAILWHY = { kept: ['Kept on the widget', 'ok'], test: ['The test: on the widget', 'ok'], summary: ['Skipped: a summary of several (each comes on its own too)', ''], account: ['Skipped: from another account than the one picked', 'warn'],
  nosender: ['Skipped: no sender in it', 'warn'], ongoing: ['Skipped: not an email (it stays on, like syncing)', ''], call: ['Skipped: a call', ''], empty: ['Skipped: nothing in it', 'warn'],
  nosave: ['On the widget, but this phone wouldn’t save it', 'warn'], 'test-nosave': ['The test: on the widget, but not saved', 'warn'], error: ['Couldn’t be read', 'warn'] };
const mailCheckView = () => {
  if (!S.mailChk || Date.now() - (S.mailChkAt ?? 0) > 3000) { S.mailChk = mailChk(); S.mailChkAt = Date.now(); }
  const k = S.mailChk, app = k.appName || 'Gmail', log = Array.isArray(k.log) ? k.log : [], real = log.filter(o => !/^test/.test(o.why)), kept = real.filter(o => o.why === 'kept' || o.why === 'nosave');
  const verdict = (tone, title, text, acts = '') => '<div class="mchk ' + tone + '"><div class="mchk-h">' + ic(tone === 'ok' ? 'check' : 'alert') + '<b>' + esc(title) + '</b></div>' + text + (acts ? '<div class="row">' + acts + '</div>' : '') + '</div>';
  const btn = (act, icon, label, gold) => '<button class="btn ' + (gold ? 'gold' : 'glass') + '" data-act="' + act + '">' + ic(icon) + esc(label) + '</button>';
  const p = t => '<p>' + t + '</p>', gmailHelp = p(esc(app + ' doesn’t alert for every email. Out of the box it alerts only for your Primary inbox, so emails sorted into Promotions, Social or Updates never alert, and can’t reach the widget.')) +
    p(esc('In ' + app + ': ☰ Menu, Settings, your account, Notifications: All. Then Inbox notifications (and each category you want), Notify for every message. Android’s own notification page for ' + app + ' must let it alert too.'));
  let h = '<div class="info-top"><button class="round" data-act="close" aria-label="Back">' + ic('left') + '</button><h1>Check the widget’s email</h1></div><div class="info-body set">';
  const gm = k.gmail ?? {};
  if (gm.in) {   // 2.13: signed in to Gmail, its own checks are what matter (the alerts only make them sooner)
    const w = gmWhy(gm), rw = (label, val, tone = '') => '<div class="mrow"><span>' + esc(label) + '</span><b class="' + tone + '">' + esc(val) + '</b></div>';
    h += !k.on ? verdict('bad', 'It’s turned off', p('Turn on Newest emails on the widget first, on the page before this one.'))
      : gm.need ? verdict('bad', GMWHY.again[0], p(esc(GMWHY.again[1])), btn('gmailin', 'mail', 'Sign in again', true))
      : w ? verdict('warn', w[0], p(esc(w[1])) + (gm.err === 'net' && k.online === false ? p('This phone is offline right now.') : '') + (gm.msg ? p('<small>' + esc(gm.msg) + '</small>') : ''), btn('gmailsync', 'refresh', 'Check now', true))
      : gm.at ? verdict('ok', gm.n ? 'Working: ' + gm.n + ' email' + (gm.n === 1 ? '' : 's') + ' on the widget' : 'Working: signed in to Gmail', p(esc('Checked ' + atWhen(gm.at) + ', straight from Gmail' + (gm.email ? ' (' + gm.email + ')' : '') + (gm.n ? '.' : '. Nothing in your ' + (gm.which === 'inbox' ? 'inbox' : 'Primary inbox') + ' yet.'))), btn('gmailsync', 'refresh', 'Check now'))
      : verdict('warn', 'Signed in, not checked yet', p('It checks within a few minutes, or now.'), btn('gmailsync', 'refresh', 'Check now', true));
    h += slabel('Step by step') + '<div class="box mrows">' + rw('Turned on', k.on ? 'Yes' : 'No', k.on ? 'ok' : 'bad') + rw('Signed in to Gmail', gm.need ? 'Needs signing in again' : gm.email || 'Yes', gm.need ? 'bad' : 'ok') +
      rw('Last check', gm.tryAt ? atWhen(gm.tryAt) + (gm.err ? ': ' + (w?.[0] ?? gm.err) : ': it worked') : 'Not yet', gm.err ? 'bad' : gm.tryAt ? 'ok' : '') + rw('Which emails', gm.which === 'inbox' ? 'The whole inbox' : 'Primary') +
      rw('Emails on the widget', String(k.count ?? 0)) + rw('Saving on this phone', k.saveOk ? 'Works' : 'Fails', k.saveOk ? 'ok' : 'bad') + rw('Instant updates (Notification access)', k.access ? (k.listening ? 'On' : 'On, but Android has it stopped') : 'Off (it checks every 15 minutes)', k.access && k.listening ? 'ok' : '') + '</div>';
    return h + '<div class="row mchk-acts">' + btn('mailrecheck', 'refresh', 'Check again') + '</div></div>';
  }
  if (!k.on) h += verdict('bad', 'It’s turned off', p('Turn on Newest emails on the widget first, on the page before this one.'));
  else if (!k.access) h += verdict('bad', 'Android’s OK is missing', p(esc('Notification access for Family Events is off, so no alert can reach it.')), btn('mailaccess', 'check', 'Turn it on', true) + btn('mailinfo', 'info', 'App info'));
  else if (!k.installed) h += verdict('bad', 'Can’t find ' + app, p(esc('The email app it watches isn’t on this phone. Pick yours under Email app, on the page before this one.')));
  else if (!k.listening) h += verdict('bad', 'Android has it stopped', p(esc('Notification access is on, but Android isn’t running the part of Family Events that reads alerts, so nothing comes in. An update or the app being stopped can do this.')) +
    (k.bgLimited ? p(esc('Battery use for Family Events is set to Restricted, which can stop it: App info, Battery, Unrestricted.')) : '') + p(esc('Tap Restart listening. If it still says stopped, turn Notification access for Family Events off and on.')),
    btn('mailrelisten', 'refresh', 'Restart listening', true) + btn('mailaccess', 'check', 'Notification access'));
  else if (!k.saveOk) h += verdict('warn', 'This phone won’t save them', p(esc('Emails still show on the widget while the app is running, but they’re lost when it stops. What Android said: ' + (k.saveErr || 'no reason given') + '.')));
  else if (k.count > 0) h += verdict('ok', 'Working: ' + k.count + ' email' + (k.count === 1 ? '' : 's') + ' on the widget', p(esc('Under the cover, newest first. New ones come in as ' + app + ' alerts you to them.')));
  else if (real.length && !kept.length) h += verdict('warn', app + '’s alerts come in, but none were emails it could use', p(esc('What became of each is under Last ' + app + ' alerts, below.')) + gmailHelp, btn('mailappalerts', 'mail', app + '’s alerts in Android'));
  else h += verdict('warn', 'Listening, but ' + app + ' hasn’t alerted since ' + atWhen(k.conn || Date.now()), (k.any ? p(esc('Other apps’ alerts are coming in (' + k.any + ' since then), so it’s listening. ' + app + ' just hasn’t sent one.')) : p(esc('No alert from any app has come in since then, which is normal if it’s been quiet. A test, below, shows whether one would.'))) + gmailHelp, btn('mailappalerts', 'mail', app + '’s alerts in Android'));
  // the test, end to end
  const res = S.mailTestRes, how = S.mailTestHow;
  h += slabel('A test email') + '<div class="box"><p style="margin-top:0">' + esc('Sends an alert from Family Events shaped like ' + app + '’s (a sender, a subject, an account line) and checks that it reaches the widget the way an email would.') + '</p>' +
    (res === 'wait' ? '<p class="snote">' + ic('clock') + 'Sending… checking in a few seconds.</p>' : '') +
    (res === 'ok' ? '<p class="snote ok">' + ic('check') + esc(how === 'direct' ? 'Saved and put on the widget. Family Events can’t send alerts on this phone, so this tested the widget, not the listening: allow its notifications to test that too.' : 'It reached the widget: look for “Test email” under the cover. So the widget can show emails. If ' + app + '’s don’t, it’s not alerting for them (see above).') + '</p>' : '') +
    (res === 'nosave' ? '<p class="snote warn">' + ic('alert') + esc('It reached the widget, but this phone wouldn’t save it: ' + (k.saveErr || 'no reason given') + '.') + '</p>' : '') +
    (res === 'missed' ? '<p class="snote warn">' + ic('alert') + esc('It didn’t reach the widget: Android isn’t passing alerts to Family Events. Tap Restart listening, then test again. If it still doesn’t arrive, turn Notification access for Family Events off and on.') + '</p>' : '') +
    '<div class="row">' + (k.on && k.access ? btn('mailtest', 'send', res && res !== 'wait' ? 'Test again' : 'Send a test email', true) : '') + (k.testIn ? btn('mailtestclear', 'x', 'Remove the test') : '') + '</div></div>';
  // the facts, step by step
  const row = (label, val, tone = '') => '<div class="mrow"><span>' + esc(label) + '</span><b class="' + tone + '">' + esc(val) + '</b></div>';
  h += slabel('Step by step') + '<div class="box mrows">' + row('Turned on', k.on ? 'Yes' : 'No', k.on ? 'ok' : 'bad') + row('Android’s OK (Notification access)', k.access ? 'Allowed' : 'Off', k.access ? 'ok' : 'bad') +
    row('Listening', k.listening ? 'Since ' + atWhen(k.conn || Date.now()) : 'Stopped' + (k.disc ? ' since ' + atWhen(k.disc) : ''), k.listening ? 'ok' : 'bad') +
    (k.listening ? row('Alerts from any app since then', String(k.any ?? 0) + (k.anyAt ? ', the last at ' + atWhen(k.anyAt) : '')) : '') +
    row(app + ' alerts showing now', k.shown >= 0 ? String(k.shown) : 'Can’t tell (not listening)') + row(app + ' alerts it has seen', String(k.mine ?? 0)) +
    row('Emails on the widget', String(k.count ?? 0) + (k.testIn ? ' and the test' : '')) + row('Saving on this phone', k.saveOk ? 'Works' : 'Fails', k.saveOk ? 'ok' : 'bad') +
    (k.bgLimited ? row('Battery use', 'Restricted', 'bad') : '') + '</div>';
  h += slabel('Last ' + app + ' alerts') + (log.length ? '<div class="box mlog">' + log.map(o => { const w = MAILWHY[o.why] ?? [o.why, '']; return '<div class="mlg"><div><span>' + esc(atWhen(o.at)) + '</span><b class="' + w[1] + '">' + esc(w[0]) + '</b></div><small>' + esc(o.shape || '') + '</small></div>'; }).join('') + '</div>'
    : '<p class="snote">' + esc('None yet. Only its shape and what became of it show here, never who it’s from or what it says.') + '</p>');
  h += '<div class="row mchk-acts">' + btn('mailrecheck', 'refresh', 'Check again') + (k.on && k.access ? btn('mailrelisten', 'refresh', 'Restart listening') : '') + btn('mailappalerts', 'mail', app + '’s alerts in Android') + '</div>';
  return h + '</div>';
};

// WHICH CALENDAR PLANS GO INTO (Settings, Your calendar): his pick, else his Google account's own
const calPickView = () => {
  let L = []; try { L = JSON.parse(A?.calList?.() ?? '[]'); } catch { }
  let h = '<div class="info-top"><button class="round" data-act="close" aria-label="Back">' + ic('left') + '</button><h1>Plans go into</h1></div><div class="info-body set">';
  if (!L.length) return h + '<p class="ci-p">No calendar the app can add to. Allow the calendar in Settings first.</p></div>';
  h += '<p class="snote">The calendar your plans are added to. Nori shows them if it shows this calendar.</p><div class="sgroup">' + L.map(c => '<button class="wapp' + (c.on ? ' on' : '') + '" data-act="calpickset" data-id="' + esc(String(c.id)) + '" aria-pressed="' + !!c.on + '"><span class="wico g">' + ic('calendar') + '</span><span class="sx"><b>' + esc(c.name || c.acct) + '</b><small>' + esc(c.acct) + '</small></span>' + (c.on ? ic('check') : '') + '</button>').join('') + '</div>';
  return h + '<p class="snote">Plans already in a calendar stay where they are.</p></div>';
};

// the widget opens the email settings (its "Email is off" line)
{ const was = window.FEnative.go; window.FEnative.go = (to = {}) => { if (to?.page === 'mail' && !BG) { H.length = 0; if (S.tab !== 'today') go('today'); openInfo(); ACTS.mailset(); return; } was(to); }; }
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
    H.length = 0; if (S.tab !== 'today') go('today'); remember(); S.info = 'tixin'; S.open = null; S.idea = null; SHEET.hidden = false; document.documentElement.classList.add('locked'); paintSheet(); PANEL.scrollTop = 0; deep();
  },
});
// SAVE TO WHICH PLAN (a shared ticket): the plans from today on, the soonest first
const tixInView = () => {
  const x = S.tixIn, L = Object.values(S.plans).filter(p => p.day >= today() && !p.maybe).sort((a, b) => a.day - b.day || a.start - b.start).slice(0, 20);
  let h = '<div class="info-top"><button class="round" data-act="tixinno" aria-label="Cancel">' + ic('x') + '</button><h1>Save to which plan?</h1></div><div class="info-body set">';
  if (!x) return h + '</div>';
  h += '<div class="tixin-pic"><img src="tix/' + esc(x.id) + '-0" alt="The shared ticket"></div>';
  if (!L.length) return h + '<p class="ci-p">No plans yet to save it to. Plan the event first, then share it again.</p><button class="btn glass wide" data-act="tixinno">Not now</button></div>';
  const d = S.tixD ??= { w: 'ticket', who: '' };
  h += '<div class="tixopt"><span class="tlbl">It’s a</span><div class="chips">' + TIXW.map(([k, w, i]) => '<button class="chip' + (d.w === k ? ' on' : '') + '" data-act="tixw" data-w="' + k + '" aria-pressed="' + (d.w === k) + '">' + ic(i) + esc(w) + '</button>').join('') + '</div></div>' +
    '<div class="tixopt"><span class="tlbl">For</span><div class="chips">' + whoChoices().map(([k, w]) => '<button class="chip' + (d.who === k ? ' on' : '') + '" data-act="tixwho" data-who="' + esc(k) + '" aria-pressed="' + (d.who === k) + '">' + esc(w) + '</button>').join('') + '</div></div>';
  h += '<div class="sgroup">' + L.map(p => '<button class="srow" data-act="tixinto" data-p="' + esc(p.id) + '">' + ic('calendar') + '<span class="sx"><b>' + esc(p.title) + '</b><small>' + esc(longDay(p.day) + (p.start >= 0 ? ', ' + D.hm(p.start) : '') + (tixOf(p.id).length ? ' · ' + tixCount(tixOf(p.id)) + ' saved' : '')) + '</small></span>' + ic('right', 'chev') + '</button>').join('') + '</div>';
  return h + '<button class="btn glass wide" data-act="tixinno">Not now</button></div>';
};

const TIX_ACTS = {
  tix: b => openTixPage(b.dataset.p),
  tixshow: b => { const pid = b.dataset.p; if (!tixOf(pid).length) return; const i = +b.dataset.i || 0; if (S.info === 'tixshow') { tixGo(i); return; } openTix(pid); if (i) setTimeout(() => tixGo(tixOrder(pid, null).findIndex(x => x.i === i)), 60); },
  tixin: b => openTix(b.dataset.p, 'in'),
  tixpark: b => openTix(b.dataset.p, 'park'),
  tixstep: b => tixGo(tixAt() + (+b.dataset.d || 0)),
  tixw: b => { (S.tixD ??= { w: 'ticket', who: '' }).w = b.dataset.w; paintSheet(); },
  tixwho: b => { (S.tixD ??= { w: 'ticket', who: '' }).who = b.dataset.who; paintSheet(); },
  tixall: () => { S.tixAll = true; paintSheet(); },
  tixadd: b => {
    const k = b.dataset.k, pid = S.tixPlan;
    if (k === 'pic' || k === 'file') { S.tixForm = null; try { A?.tixPick?.(k, pid); } catch (e) { toast('Couldn’t open the picker'); } return; }
    S.tixForm = S.tixForm === k || !k ? null : k; S.tixAll = false; paintSheet();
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
  ospot: () => { const pl = S.plans[S.out?.id]; if (!pl) return; pl.spot = ($('#ospot')?.value ?? '').trim().slice(0, 80); savePlans(); toast(pl.spot ? 'Kept: ' + pl.spot : 'Cleared'); },
  // the steps after leaving: parked (the tickets come up), then in
  opark: b => { const pl = S.plans[b.dataset.p ?? S.out?.id]; if (!pl) return; pl.parked = now(); if (!pl.gone) pl.gone = pl.parked; savePlans(); if (tixOf(pl.id).length) { paintSheet(); openTix(pl.id, 'in'); toast('Parked. Your tickets are ready'); } else { toast('Parked. Note where, below'); paint(); setTimeout(() => $('#ospot')?.scrollIntoView({ block: 'center', behavior: still() ? 'auto' : 'smooth' }), 120); } },
  oin: b => { const pl = S.plans[b.dataset.p ?? S.out?.id]; if (!pl) return; pl.inside = now(); if (!pl.parked) pl.parked = pl.inside; if (!pl.gone) pl.gone = pl.inside; savePlans(); toast('Have fun'); paint(); },
  // Settings: your apps, the widget's email, which calendar
  mailset: () => { remember(); S.info = 'mailset'; paintSheet(); PANEL.scrollTop = 0; },
  mailon: () => {   // 2.12.1: turned on anywhere (the widget's page, the email app's page), it goes on to Android's OK if that's still needed
    const m = mailNow(); try { A?.mailSet?.(JSON.stringify({ on: !m.on })); } catch { }
    if (!m.on && !m.access && !m.gmail?.in) { if (S.info !== 'mailset') { ACTS.mailset(); toast('One more step: sign in to Gmail, or Android’s OK'); return; } toast('Next: sign in to Gmail, or Android’s OK, below'); }   // 2.13
    else toast(m.on ? 'Emails off the widget, and forgotten' : 'Your newest emails are on the widget, covered');
    paintSheet();
  },
  mailaccess: () => { try { A?.mailAccess?.(); } catch { } },
  // 2.13: Gmail itself
  gmailin: () => { try { A?.gmailSignIn?.(); } catch { toast('Couldn’t open Google’s sign-in'); } },
  gmailsync: () => { try { A?.gmailSync?.(); } catch { } toast('Checking Gmail…'); },
  gmailwhich: b => { try { A?.gmailWhich?.(b.dataset.w); } catch { } paintSheet(); toast(b.dataset.w === 'inbox' ? 'The whole inbox: checking now' : 'Primary only: checking now'); },
  gmailout: () => { if (!S.gmOut) { S.gmOut = true; paintSheet(); setTimeout(() => { if (S.gmOut) { S.gmOut = false; if (S.info === 'mailset') paintSheet(); } }, 4000); return; } S.gmOut = false; try { A?.gmailSignOut?.(); } catch { } toast('Signed out of Gmail, and its emails forgotten'); },
  // 2.12.3: the check
  mailcheck: () => { remember(); S.info = 'mailcheck'; S.mailChk = null; S.mailTestRes = null; paintSheet(); PANEL.scrollTop = 0; },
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
  mailauto: b => { try { A?.mailSet?.(JSON.stringify({ auto: +b.dataset.auto })); } catch { } paintSheet(); },
  calpick: () => { remember(); S.info = 'calpick'; paintSheet(); PANEL.scrollTop = 0; },
  calpickset: b => { const ok = A?.calPick?.(b.dataset.id) === true; toast(ok ? 'New plans go into ' + (A.calName?.() || 'that calendar') : 'Couldn’t pick that calendar'); if (ok) back(); },
};
