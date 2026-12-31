'use strict';
// Lexington Family Events 3.16: TICKETS AND BOOKINGS, made to be relied on.
// First asked for on 23 Dec 08:29 ("save/bank/store any purchased tickets, reservations, booking information inside the app itself, tied to the
// trip that's planned"). Asked for on 31 Dec: "the whole save my ticket feature kinda sucks, like all the options and UI is there for it, but
// the actual execution and functionality of it is janky, clunky and inconsistent. It needs some MAJOR TLC, so look up how experts advise to
// make it reliable and actually work then do it." What was wrong, and what it is now:
//  - each picture went through the phone's security chip, which is made for keys: up to a minute to save one, and again to show it, with
//    nothing on the screen to say so. Now only the key goes through it (Sealed.java), and saving says how far it is
//  - one picture at a time, and three questions first. Now all of them at once, kept the moment they're picked; what each is and whose comes after
//  - one shared from another app was thrown away on Back, or with no plan yet. Now it's kept first, and waits here until it has a plan
//  - a file it couldn't take said "No ticket saved", the same as picking nothing. Now it says why, and what works instead
//  - at the door the whole screenshot showed, with a small code in it. Now its QR code is found and shown by itself, large, on white, a code a
//    screen; anything else gets bigger with two fingers or two taps, and stays the way he leaves it if he says so
//  - its picture was loaded again with every repaint behind it. Now a page that hasn't changed isn't drawn again
//  - Remove was two taps with no way back. Now it's one, with Undo, and Put it back for a day
//  - there was no one place with all of them. Now there is (Tickets, on Plans)
// The advice it rests on: only the key in the secure hardware (Android's keystore page; KeyDroid, arxiv.org/html/2507.07927v1), the phone's own
// picker with several at once (Android's photo picker page), Undo rather than "are you sure" (Nielsen Norman Group), and a large code on
// white, on a bright screen, with nothing over it. Codes that change every few seconds (Ticketmaster SafeTix, AXS) only scan in their own app,
// so those are kept as "in its app".
// Only on his phone (his answer, 23 Dec): locked, never backed up, never sent, not to her phone either. Her app has none of it.

// S.tix = { [plan id]: { t: title, d: day, L: [ticket] }, in: { L }: not with a plan yet, bin: { L }: removed, gone for good after a day }.
// A ticket: { at, k: kind (pic, pdf, code, app, link), w: what it is (ticket, res, park), who ('' is all of us), n: its file's or app's name,
// nt: his note, c: a number, app, url, id and p: its pictures (Tix.java) and how many pages, q: its codes [page, x, y, side, dark] by the
// picture's width, qs: looked for, v: how he left it zoomed { page: [z, x, y] } }
const TIXON = !WEB && typeof A?.sealRead === 'function', TIXBIN = 86400000;
let tixLocked = '';   // 'locked': not readable just now; 'lost': the phone has no such key any more. Either way nothing is written over it
const tixRead = () => {
  const raw = String(A.sealRead('tix') ?? '');
  if (raw === '!') { let s = ''; try { s = String(A.sealState?.('tix') ?? ''); } catch { } tixLocked = s === 'lost' ? 'lost' : 'locked'; return null; }
  tixLocked = ''; try { const o = raw ? JSON.parse(raw) : {}; return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; }
};
const tixLoad = () => (TIXON ? tixRead() ?? {} : {});
S.tix = BOOT.step('tixLoad', tixLoad, null) ?? (tixLocked = 'locked', {});   // 3.8: if the phone's seal throws: nothing written over it, and the start goes on
// 3.16: locked at the start isn't locked for good: it's tried again a little later, and each time he opens them
const tixAgain = () => { if (!TIXON || !tixLocked) return true; const o = tixRead(); if (!o) return false; S.tix = o; tixTidy(); return true; };
const tixSave = () => {
  if (!TIXON) return false;
  if (tixLocked) { toast('The tickets are locked just now. Open Tickets, on Plans, to try again'); return false; }
  const ok = A.sealWrite('tix', JSON.stringify(S.tix)) === true; if (!ok) toast('Couldn’t lock the tickets away. Try again');
  return ok;
};
const tixOf = id => S.tix[id]?.L ?? [], tixIn = () => S.tix.in?.L ?? [], tixBin = () => S.tix.bin?.L ?? [];
const tixSets = () => Object.entries(S.tix).filter(([id, e]) => id !== 'in' && id !== 'bin' && e?.L?.length);   // [plan id, its tickets]
const tixDropFiles = L => { for (const t of L) if (t.id) try { A.tixDrop(t.id); } catch { } };
const tixPut = (pid, L) => {   // with a plan, or 'in': not with one yet
  const pl = pid === 'in' ? null : S.plans[pid] ?? offOf(pid); if (!TIXON || (pid !== 'in' && !pl)) return false;
  const was = JSON.stringify(S.tix), e = S.tix[pid] ??= { L: [] }; if (pl) { e.t = pl.title; e.d = pl.day; } e.L.push(...L);
  if (!tixSave()) { S.tix = JSON.parse(was); return false; }
  if (pl && !pl.st?.booked && L.some(t => t.w !== 'park')) { pl.st = { ...pl.st, booked: true }; savePlans(); }   // saving one marks it booked (Plans, Your plan)
  if (pl?.cal) reCal(pl);   // 3.5: its calendar entry says the tickets are in the app (never what they are)
  return true;
};
const tixAdd = (pid, t) => tixPut(pid, [{ at: now(), w: 'ticket', who: '', ...t }]);
const tixSpot = t => { for (const [id, e] of Object.entries(S.tix)) { const i = (e?.L ?? []).indexOf(t); if (i >= 0) return [id, i]; } return null; };
const tixTake = t => { const s = tixSpot(t); if (!s) return null; S.tix[s[0]].L.splice(s[1], 1); if (!S.tix[s[0]].L.length) delete S.tix[s[0]]; return s; };
// Remove: one tap, with Undo; its pictures stay a day, then go for good
const tixRemove = t => {
  const s = tixSpot(t); if (!s) return; const e = { t: S.tix[s[0]].t, d: S.tix[s[0]].d };
  tixTake(t); (S.tix.bin ??= { L: [] }).L.push({ ...t, off: now(), from: s[0], ix: s[1], ft: e.t, fd: e.d }); tixSave(); const b = tixBin().at(-1);
  if (S.plans[s[0]]?.cal) reCal(S.plans[s[0]]);   // 3.5: the last one gone: its calendar entry stops saying so
  toast(cap(tixName(t)) + ' removed', 'Undo', () => { tixBack([b]); repaint(); });
};
const tixBack = L => {
  for (const b of [...L]) { if (!tixTake(b)) continue; const { off, from, ix, ft, fd, ...t } = b, to = from === 'in' || !(S.plans[from] ?? offOf(from) ?? S.tix[from]) ? 'in' : from, e = S.tix[to] ??= { L: [], ...(to === 'in' ? {} : { t: ft, d: fd }) }; e.L.splice(Math.min(ix ?? 99, e.L.length), 0, t); if (S.plans[to]?.cal) reCal(S.plans[to]); }
  tixSave();
};
// to another plan (or to their first): out of where they are, into it
const tixTo = (L, pid) => { const was = JSON.stringify(S.tix), from = new Set(); for (const t of L) { const s = tixTake(t); if (s) from.add(s[0]); } if (!tixPut(pid, L)) { S.tix = JSON.parse(was); return false; } for (const id of from) if (id !== pid && S.plans[id]?.cal) reCal(S.plans[id]); return true; };
// a plan that moved or was swapped (another day of it, Plan B): its tickets go with it
const tixMove = (from, to) => {
  if (!S.tix[from] || from === to) return;
  const e = S.tix[from], p = S.plans[to];
  S.tix[to] = { t: p?.title ?? e.t, d: p?.day ?? e.d, L: [...(S.tix[to]?.L ?? []), ...e.L] };
  delete S.tix[from]; tixSave();
  if (p?.cal) reCal(p);   // 3.5: the plan they moved to says so in its calendar entry
};
// two months after their day, tickets go (their pictures too); what was removed goes after a day; and a picture no list knows of (the app
// closed between the two, before 3.16) is found and put with the ones not with a plan yet
const tixTidy = () => {
  if (!TIXON || tixLocked) return;
  const t = today(); let n = 0;
  for (const [id, e] of tixSets()) if ((e.d ?? t) < t - 60) { tixDropFiles(e.L); delete S.tix[id]; n++; }
  const old = tixBin().filter(b => now() - (b.off ?? 0) > TIXBIN); if (old.length) { tixDropFiles(old); S.tix.bin.L = tixBin().filter(b => !old.includes(b)); if (!S.tix.bin.L.length) delete S.tix.bin; n++; }
  try {
    const have = JSON.parse(A.tixFiles?.() ?? '{}'), known = new Set(Object.values(S.tix).flatMap(e => (e?.L ?? []).map(x => x.id))), lost = S.tixBusy ? [] : Object.entries(have).filter(([id]) => !known.has(id));
    if (lost.length) { (S.tix.in ??= { L: [] }).L.push(...lost.map(([id, p]) => ({ at: now(), k: p > 1 ? 'pdf' : 'pic', w: 'ticket', who: '', id, p, n: '' }))); n++; }
  } catch (e) { console.log('tickets: ' + e.message); }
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

// ---------- THEIR NAMES ----------
const TIXW = [['ticket', 'Ticket', 'ticket'], ['res', 'Reservation', 'calendar'], ['park', 'Parking pass', 'parking']];
const tixCount = L => { const by = {}; for (const t of L) by[t.w || 'ticket'] = (by[t.w || 'ticket'] ?? 0) + 1;
  return Object.entries(by).map(([w, n]) => n + ' ' + (w === 'res' ? (n === 1 ? 'reservation' : 'reservations') : w === 'park' ? (n === 1 ? 'parking pass' : 'parking passes') : n === 1 ? 'ticket' : 'tickets')).join(', '); };
const whoChoices = () => { const kid = S.prefs.kid?.name, her = herName() || ''; return [['', 'Everyone’s'], ['Me', 'Mine'], [her || 'Her', her ? her + '’s' : 'Hers'], [kid || 'Little one', kid ? kid + '’s' : 'The little one’s']]; };
const tixWhose = w => (whoChoices().find(x => x[0] === (w || '')) ?? [w, w + '’s'])[1], tixThing = t => (t.w === 'res' ? 'reservation' : 'ticket');
const tixName = t => (t.w === 'park' ? 'Parking pass' : (!t.who ? '' : t.who === 'Me' ? 'My ' : t.who === 'Her' ? 'Her ' : tixWhose(t.who) + ' ') + tixThing(t));
const tixNm = (t, L) => { const b = cap(tixName(t)), same = (L ?? []).filter(x => cap(tixName(x)) === b); return same.length > 1 ? b + ' ' + (same.indexOf(t) + 1) : b; };   // two alike: Ticket 1, Ticket 2
const tixNext = (t, L) => { const n = tixNm(t, L); return /\d$/.test(n) ? n.charAt(0).toLowerCase() + n.slice(1) : t.w === 'park' ? 'the parking pass' : t.who === 'Me' ? 'your ' + tixThing(t) : t.who ? tixWhose(t.who).replace(/^The /, 'the ').replace(/^Hers$/, 'her') + ' ' + tixThing(t) : 'the next ' + tixThing(t); };
const tixKindIcon = t => (t.k === 'code' ? 'tag' : t.k === 'app' ? 'phone' : t.k === 'link' ? 'web' : t.k === 'pdf' ? 'list' : 'image');
const tixNt = t => t.nt || (t.k === 'code' && t.n && t.n !== 'Confirmation' ? t.n : '');   // up to 3.15 a number's note was its n
const tixKindSay = t => (t.k === 'code' ? t.c : t.k === 'app' ? (t.app === WALLET ? 'In Google Wallet' : 'Opens in ' + (t.n || 'its app')) : t.k === 'link' ? 'Opens ' + (D.hostOf(t.url) || 'its page') : (t.q?.length ? (t.q.length > 1 ? cap(nw(t.q.length)) + ' codes, large' : 'Its code, large') : t.k === 'pdf' ? (t.p > 1 ? 'A PDF, ' + nw(t.p) + ' pages' : 'A PDF') : 'A picture'));
const tixSub = t => [tixNt(t), tixKindSay(t)].filter(Boolean).join('. ');

// ---------- ITS CODE: found once, on this phone (qr.js, the reader the pairing has), so it can be shown by itself, large ----------
const tixSrc = (t, g = 0) => 'tix/' + t.id + '-' + g, tixPages = t => (t.k === 'pic' ? 1 : Math.max(1, Math.min(12, t.p || 1)));
const tixImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('picture')); i.src = src; }), tick0 = () => new Promise(ok => setTimeout(ok, 30));
// the reader, off to the side (tixscan.js); a phone that won't start it reads on the page, and then only looks at each picture whole
let tixW = null, tixWn = 0; const tixWq = new Map(), tixWoff = () => { try { tixW?.terminate(); } catch { } tixW = false; for (const f of tixWq.values()) f(undefined); tixWq.clear(); };
const tixAsk = (px, w, h) => new Promise(ok => {
  if (tixW === null) try { tixW = new Worker('tixscan.js'); tixW.onmessage = e => { const f = tixWq.get(e.data.n); tixWq.delete(e.data.n); f?.(e.data.r); }; tixW.onerror = e => { console.log('the reader: ' + (e.message ?? '')); tixWoff(); }; } catch { tixW = false; }
  const here = () => { const r = QR.jsQR(px, w, h, { inversionAttempts: 'attemptBoth' }); ok(r && (r.data || r.binaryData?.length) ? r : null); };
  if (!tixW) { here(); return; } const n = ++tixWn; tixWq.set(n, r => (r === undefined ? here() : ok(r))); const b = px.slice().buffer; tixW.postMessage({ n, w, h, px: b }, [b]);
});
// where to look: the whole picture, then its halves, thirds and quarters, each a little over the next, since several codes at once confuse the reader
const TIXAT = [[0, 0, 1, 1], [0, 0, 1, .6], [0, .4, 1, .6], [0, 0, 1, .4], [0, .3, 1, .4], [0, .6, 1, .4], [0, 0, .55, .55], [.45, 0, .55, .55], [0, .45, .55, .55], [.45, .45, .55, .55]];
// every QR code in a picture: [x, y, side, dark] by its width, with two squares of the code's own size around it (scanners want room)
const tixCodes = async (img, sizes) => {
  const W = img.naturalWidth, H = img.naturalHeight, out = [];
  for (const side of sizes) {
    const z = Math.min(1, side / Math.max(W, H)), w = Math.max(1, Math.round(W * z)), h = Math.max(1, Math.round(H * z)), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
    c.width = w; c.height = h; g.fillStyle = '#FFF'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
    for (const [fx, fy, fw, fh] of TIXAT) for (let n = 0; n < 8 && out.length < 12 && (tixW !== false || fw * fh === 1); n++) {
      await tick0(); const ox = Math.round(fx * w), oy = Math.round(fy * h), rw = Math.min(w - ox, Math.round(fw * w)), rh = Math.min(h - oy, Math.round(fh * h)), r = await tixAsk(g.getImageData(ox, oy, rw, rh).data, rw, rh);
      if (!r) break; const px = g.getImageData(0, 0, w, h), at0 = k => (k = r.location[k]) && { x: k.x + ox, y: k.y + oy };
      const P = ['topLeftCorner', 'topRightCorner', 'bottomRightCorner', 'bottomLeftCorner'].map(at0), X = P.map(p => p.x), Y = P.map(p => p.y), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), s = Math.max(x1 - x0, y1 - y0); if (!(s > 24)) break;
      const dim = 17 + 4 * (r.version || 3), m = s / dim * 2, a = P[0], b = P[2], at = k => { const x = Math.round(a.x + (b.x - a.x) * k), y = Math.round(a.y + (b.y - a.y) * k), i = (Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))) * 4; return px.data[i] + px.data[i + 1] + px.data[i + 2]; };
      out.push([(((x0 + x1) / 2 - s / 2 - m) / w), (((y0 + y1) / 2 - s / 2 - m) / w), (s + 2 * m) / w].map(v => +v.toFixed(4)).concat(at(.5 / dim) > at(-1.2 / dim) + 90 ? 1 : 0));   // light on dark: shown the usual way round
      g.fillStyle = '#FFF'; g.fillRect(x0 - m, y0 - m, x1 - x0 + 2 * m, y1 - y0 + 2 * m);   // painted over, to look for the next
    }
    if (out.length || z === 1) break;
  }
  return out.sort((p, q) => (Math.abs(p[1] - q[1]) > p[2] / 2 ? p[1] - q[1] : p[0] - q[0]));
};
const TIXQ = []; let tixQon = false;
const tixScan = t => { if (!TIXON || BG || !t?.id || t.qs || TIXQ.includes(t)) return; TIXQ.push(t); if (!tixQon) { tixQon = true; setTimeout(tixScanGo, 250); } };
const tixScanGo = async () => {
  while (TIXQ.length) {
    const t = TIXQ[0], q = []; let ok = true;
    for (let g = 0; g < tixPages(t); g++) try { for (const c of await tixCodes(await tixImg(tixSrc(t, g)), t.k === 'pdf' ? [1700, 2600] : [1200, 2000])) q.push([g, ...c]); } catch (e) { ok = false; console.log('its code: ' + e.message); }
    TIXQ.shift(); if (!ok || !tixSpot(t)) continue;   // couldn't be opened: looked for again next time
    t.qs = 1; if (q.length) t.q = q; if (!tixLocked) A.sealWrite('tix', JSON.stringify(S.tix));
    if (['tix', 'tixin', 'tixall'].includes(S.info) && !document.activeElement?.matches('input')) paintSheet();
  }
  tixQon = false;
};

// ---------- SHOWN SMALL: its code, its picture, its number, or what it is ----------
const tixCrop = (t, c) => '<span class="tqc' + (c[4] ? ' inv' : '') + '"><img data-tx="' + esc(t.id) + '-' + c[0] + '" src="' + esc(tixSrc(t, c[0])) + '" alt="" style="width:' + (100 / c[3]).toFixed(2) + '%;left:' + (-100 * c[1] / c[3]).toFixed(2) + '%;top:' + (-100 * c[2] / c[3]).toFixed(2) + '%"></span>';
const tixThumb = t => '<span class="tth">' + (t.id ? (t.q?.length ? tixCrop(t, t.q[0]) : '<img data-tx="' + esc(t.id) + '-0" src="' + esc(tixSrc(t)) + '" alt="">') : ic(tixKindIcon(t))) + '</span>';
const tixRow = (t, L, act, d, r = 'right') => U.row(esc(tixNm(t, L)), esc(tixSub(t)), { act, d, r, pic: tixThumb(t), label: tixNm(t, L) + ', ' + tixSub(t) });
// what a file that wasn't kept was, and what works instead
const TIXERR = { big: ['That file is too big', 'Over 30 MB. A screenshot of the ticket works.'], pass: ['That PDF has a password', 'Open it in its own app, take a screenshot, and save that.'], read: ['The other app wouldn’t hand it over', 'Take a screenshot of the ticket, and save that.'], kind: ['That isn’t a picture or a PDF', 'Take a screenshot of the ticket, and save that.'], lock: ['The phone couldn’t lock it away', 'Nothing was saved. Try it again.'], camera: ['The camera didn’t open', 'Android may not let this app use it. Take the picture with your camera, then pick it with Screenshots or photos.'], picker: ['The picker didn’t open', 'Share the ticket to this app instead, from Photos or Gmail.'] };
const tixWarn = (h, p, btn = '') => '<div class="in" style="margin-top:22px"><div class="warn">' + ic('alert') + '<div><h3>' + h + '</h3><p class="s">' + p + '</p>' + (btn ? '<div class="acts" style="margin-top:12px">' + btn + '</div>' : '') + '</div></div></div>';
const tixTop = () => {   // what's going on right now, above everything else on the page
  let h = '';
  if (tixLocked === 'lost') h += tixWarn('These can’t be opened any more', 'The phone’s own key for them is gone, as after a reset of its security. Save them again from the email or the app they came from.', U.sm('Start again', 'tixfresh', null, { i: 'refresh' }));
  else if (tixLocked) h += tixWarn('Locked just now', 'The phone couldn’t open the tickets’ lock. They’re still here.', U.sm('Try again', 'tixretry', null, { i: 'refresh' }));
  if (S.tixBusy) h += '<div class="in" style="margin-top:22px" id="tixbusy"><p class="say tbusy" role="status"><i></i>' + (S.tixBusy.n > 1 ? 'Saving ' + Math.min(S.tixBusy.n, S.tixBusy.done + 1) + ' of ' + S.tixBusy.n : 'Saving it') + '</p></div>';
  for (const e of S.tixErr ?? []) h += tixWarn(...(TIXERR[e] ?? TIXERR.kind));
  return h;
};
const tixLockNote = () => U.note('Locked on this phone. Never backed up or sent, not even to ' + esc(herName() ? herName() + '’s' : 'her') + ' phone.', 'lock');

// ---------- A PLAN'S TICKETS (S.info = 'tix', S.tixPlan) ----------
const TIXK = [['pic', 'Screenshots or photos', 'All of them at once', 'image'], ['cam', 'Take a picture', 'Of a paper ticket', 'camera'], ['file', 'PDFs, or any files', '', 'list'], ['code', 'A confirmation number', '', 'tag'], ['link', 'A link to its page', '', 'web'], ['app', 'It’s in an app', 'Google Wallet, Ticketmaster or AXS', 'phone']];
const WALLET = 'com.google.android.apps.walletnfcrel', walletCan = () => { try { return A?.walletCan?.() === true; } catch { return false; } };
const tixWhatWhose = (t, p) => '<p class="lab">What is it?</p>' + U.chs(TIXW.map(([k, w]) => U.ch(w, 'tixw', { ...p, w: k }, { on: t.w === k }))) + '<p class="lab">Whose is it?</p>' + U.chs(whoChoices().map(([k, w]) => U.ch(esc(w), 'tixwho', { ...p, who: k }, { on: (t.who || '') === k })));
const tixView = () => {
  const off = offOf(S.tixPlan), pl = S.plans[S.tixPlan] ?? off; if (!pl) return U.plain('Tickets', '', { say: 'This plan isn’t planned any more.' });   // 3.7: or one called off, to see about the money back
  const L = tixOf(pl.id), f = S.tixForm, k = esc(pl.title + ', ' + (pl.day < today() + 7 ? dayWord(pl.day).replace(/^To/, 'to') : monDay(pl.day))), art = artOfPlan(pl), W0 = (h, body, say, b) => U.plain(h, '<div class="in" style="margin-top:22px">' + body + '</div>', { k, say, art, b });
  if (f === 'code') return W0('Its number', '<label class="fld"><input id="tixc" type="text" maxlength="60" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="The confirmation or booking number"></label><p class="lab">A note, if you like</p><label class="fld">' + ic('note') + '<input id="tixn" type="text" maxlength="80" placeholder="Whose name it’s under, or the table" autocomplete="off"></label>', 'The confirmation or booking number.', U.btn('Cancel', 'tixadd', { k: '' }) + U.gold('Save it', 'tixsave', { k: 'code' }, { i: 'check' }));
  if (f === 'link') return W0('Its link', '<label class="fld">' + ic('web') + '<input id="tixu" type="url" maxlength="600" placeholder="https://" autocomplete="off" spellcheck="false" aria-label="The link to the tickets"></label>', 'From the email, or their site. It needs a signal at the door, so a screenshot is safer.', U.btn('Cancel', 'tixadd', { k: '' }) + U.gold('Save it', 'tixsave', { k: 'link' }, { i: 'check' }));
  // 3.16: Google lets an app open Wallet, but not see what's in it or open one ticket there (only whoever issued a pass can link to it), so this says so, and
  // offers what does work: a screenshot of it (Android allows one unless the ticket's maker blocks it), which opens here straight to its code
  if (f === 'wallet') return W0('It’s in Google Wallet', U.line([
    { t: '1', i: 'wallet', h: 'Open Wallet, and the ticket', p: 'Google doesn’t let another app open one ticket in it.' }, { t: '2', i: 'phone', h: 'Take a screenshot', p: 'Hold the power and volume down buttons together for a moment.' }, { t: '3', i: 'image', h: 'Come back here, and add it', p: 'It’s the first picture. Then it opens here, large, with its plan.' }]) +
    '<p class="links" style="margin-top:22px !important">' + U.a('Only note that it’s in Wallet', 'tixsave', { k: 'app', pkg: WALLET, n: 'Google Wallet' }) + '</p>', 'A screenshot brings it here in three steps.', U.btn('Open Wallet', 'tixapp', { pkg: WALLET, n: 'Google Wallet' }, { i: 'wallet' }) + U.gold('Add it', 'tixadd', { k: 'pic' }, { i: 'image' }));
  if (f === 'app') {
    let list = []; try { list = JSON.parse(A?.apps?.('tix') ?? '[]'); } catch { }
    const fit = list.filter(a => a.fit), rest = list.filter(a => !a.fit), row = a => U.row(esc(a.n), a.p === WALLET ? 'Bring a ticket here from it' : '', { act: a.p === WALLET ? 'tixadd' : 'tixsave', d: a.p === WALLET ? { k: 'wallet' } : { k: 'app', pkg: a.p, n: a.n }, pic: '<span class="appl">' + esc(a.n.charAt(0)) + '</span><img class="appi" src="appicon/' + encodeURIComponent(a.p) + '.png" alt="" loading="lazy">' });
    return W0('Which app is it in?', (fit.length ? U.rows(fit.map(row), 'apps') : '<p class="para">No ticket or wallet apps found. Pick it from all your apps.</p>') + (rest.length ? (S.tixAll || !fit.length ? '<div style="margin-top:24px">' + U.rows(rest.map(row), 'apps') + '</div>' : '<div style="margin-top:24px">' + U.chs([U.ch('Every other app', 'tixall', null, { n: rest.length })]) + '</div>') : ''), 'Codes that change every few seconds only scan there, so a screenshot won’t work.', U.btn('Cancel', 'tixadd', { k: '' }, { c: 'w1' }));
  }
  L.forEach(tixScan); let h = tixTop();
  if (L.length) h += '<div class="in" style="margin-top:22px">' + U.rows(L.map((t, i) => '<div class="tixr">' + tixRow(t, L, 'tixshow', { p: pl.id, i }, '') + U.rb('adjust', 'tixed', { p: pl.id, i }, 'Change ' + tixNm(t, L)) + '</div>')) + '</div>';
  const url = off ? srcOf(off).r?.url || srcOf(off).p?.url || '' : '', add = K => U.rows(K.map(([k1, w, s, i]) => U.row(w, s, { act: 'tixadd', d: { k: k1 }, i })), 'tight');
  if (off) h += url ? '<div class="in" style="margin-top:28px">' + U.rows([U.row('Their page', esc(D.hostOf(url) || ''), { act: 'url', d: { url }, r: 'web' })]) + '</div>' : '';
  else if (!tixLocked) h += '<div class="in' + (L.length ? ' sec' : '') + '"' + (L.length ? '' : ' style="margin-top:22px"') + '>' + (L.length ? U.hd('Add more') : '') + add(L.length ? TIXK : TIXK.slice(1)) + '</div><div class="in" style="margin-top:22px">' + U.note('Or from Photos or Gmail: tap Share, then this app. It’s kept at once.', 'share') + '</div>';
  h += '<div class="in" style="margin-top:14px">' + tixLockNote() + (!L.length && !off && !tixLocked && tixNeed(pl) ? '<p style="margin-top:20px">' + (pl.tixNo ? 'Marked as not needed. ' + U.a('Undo', 'tixno', { p: pl.id }) : U.a('No tickets needed for this one', 'tixno', { p: pl.id })) + '</p>' : '') + '</div>';
  return U.plain('Tickets', h, { k, say: off ? 'You’re not going. Where you got them says if you can get your money back: the email, the app or their page.' : tixLocked ? '' : L.length ? 'They open bright, one a screen, with no signal needed.' : 'Save them now, so you’re not looking in line.', art, b: L.length ? U.gold(L.length > 1 ? 'Show them' : 'Show it', 'tixshow', { p: pl.id, i: 0 }, { i: 'ticket', c: 'w1' }) : off || tixLocked ? '' : U.gold('Add screenshots or photos', 'tixadd', { k: 'pic' }, { i: 'image', c: 'w1' }) });
};
// one ticket, changed whenever he likes: what it is, whose, a note, another plan, or gone
PANELS.tixed = ({ p, i }) => {
  const L = p === 'in' ? tixIn() : tixOf(p), t = L[+i]; if (!t) return ''; const d = { p, i };
  return U.hd(esc(tixNm(t, L))) + tixWhatWhose(t, d) + (t.k === 'code' ? '<p class="lab">The number</p><label class="fld">' + ic('tag') + '<input id="tixec" type="text" maxlength="60" autocomplete="off" spellcheck="false" value="' + esc(t.c) + '" aria-label="The number"></label>' : t.k === 'link' ? '<p class="lab">The link</p><label class="fld">' + ic('web') + '<input id="tixeu" type="url" maxlength="600" autocomplete="off" spellcheck="false" value="' + esc(t.url) + '" aria-label="The link"></label>' : '') +
    '<p class="lab">A note, if you like</p><label class="fld">' + ic('note') + '<input id="tixen" type="text" maxlength="80" placeholder="A seat, or whose name it’s under" autocomplete="off" value="' + esc(tixNt(t)) + '" aria-label="A note"></label>' +
    '<p class="links" style="margin-top:22px !important">' + U.a(p === 'in' ? 'Put it with a plan' : 'Move it to another plan', 'tixmv', d) + U.a('Remove it', 'tixdrop', d) + '</p>' + (t.id && walletCan() ? '<p class="links">' + U.a('Put it in Google Wallet, too', 'tixwal', d) + '</p>' : '') + '<div class="foot">' + U.gold('Done', 'tixedok', d, { c: 'full' }) + '</div>';
};

// ---------- WHICH PLAN ARE THEY FOR (S.info = 'tixin', S.tixSel): shared from another app, or moved. They're kept already, whatever he does here ----------
const tixInView = () => {
  const sel = (S.tixSel ?? []).filter(tixSpot), n = sel.length, L = Object.values(S.plans).filter(p => p.day >= today() - 1).sort((a, b) => a.day - b.day || a.start - b.start).slice(0, 25), moving = n && tixSpot(sel[0])[0] !== 'in', it = n > 1 ? 'them' : 'it'; sel.forEach(tixScan);
  let h = tixTop();
  if (n) h += '<div class="in tixs" style="margin-top:22px">' + sel.map(tixThumb).join('') + '</div>';
  if (n && !S.tixBusy) h += '<div class="in" style="margin-top:20px">' + U.rows(L.filter(p => !sel.every(t => tixSpot(t)[0] === p.id)).map(p => U.row(esc(p.title), esc(longDay(p.day) + (p.start >= 0 ? ' at ' + hmS(p.start) : '') + (tixOf(p.id).length ? '. ' + cap(plur(tixOf(p.id).length, 'saved', 'saved')) : '')), { act: 'tixinto', d: { p: p.id }, pic: U.pic(artOfPlan(p)) })).concat(U.row('Make a plan for ' + it, 'Any day, any time', { act: 'tixplan', i: 'add' }))) + '</div>';
  return U.plain(!n && !S.tixBusy ? 'Not saved' : n > 1 ? 'Which plan are they for?' : 'Which plan is it for?', h, { say: n && !S.tixBusy ? (moving ? '' : (n > 1 ? cap(nw(n)) + ' saved' : 'Saved') + ' on this phone already. Pick the plan now, or later.') : '', l: 'x', b: S.tixBusy ? '' : U.btn(!n ? 'Close' : moving ? 'Leave ' + it + ' there' : 'Later', 'tixlater', null, { c: 'w1' }) });
};

// ---------- ALL OF THEM (S.info = 'tixall'; from Plans, and Settings) ----------
const tixAllView = () => {
  const t = today(), inn = tixIn(), bin = tixBin(), P = Object.values(S.plans), sets = tixSets().map(([id, e]) => { const pl = S.plans[id], o = pl ?? offOf(id); return { id, pl, o, L: e.L, d: o?.day ?? e.d ?? t, t: o?.title ?? e.t ?? 'A plan', s: o?.start ?? -1 }; }).sort((a, b) => a.d - b.d || a.s - b.s);
  const up = sets.filter(x => x.pl && x.d >= t), off = sets.filter(x => !x.pl && x.d >= t), past = sets.filter(x => x.d < t).reverse(), none = P.filter(p => p.day >= t && !p.gone && tixNeed(p) && !p.tixNo && !tixOf(p.id).length).sort((a, b) => a.day - b.day);
  const row = (x, s = '') => U.row(esc(x.t), esc(cap(x.d < t + 7 && x.d >= t ? dayWord(x.d) : monDay(x.d)) + (x.s >= 0 ? ' at ' + hmS(x.s) : '') + '. ' + cap(tixCount(x.L).replace(/\d+/g, q => nw(+q))) + (s ? '. ' + s : '')), { act: x.o ? 'tix' : 'tixshow', d: { p: x.id, i: 0 }, r: x.o ? 'right' : '', pic: tixThumb(x.L[0]) }), orph = x => (x.o ? row(x) : '<div class="tixr">' + row(x) + U.rb('add', 'tixorph', { p: x.id }, 'Put them with another plan') + '</div>');   // its plan is gone from the app: they still show, and can go with another
  let h = tixTop(); inn.forEach(tixScan);
  if (inn.length) h += U.sec('Not with a plan yet', U.rows(inn.map((x, i) => '<div class="tixr">' + tixRow(x, inn, 'tixshow', { p: 'in', i }, '') + U.rb('adjust', 'tixed', { p: 'in', i }, 'Change ' + tixNm(x, inn)) + '</div>')) + '<p class="links" style="margin-top:18px !important">' + U.a(inn.length > 1 ? 'Put them with a plan' : 'Put it with a plan', 'tixmvall') + '</p>');
  if (up.length) h += U.sec('Coming up', U.rows(up.map(x => row(x))));
  if (none.length) h += U.sec('None saved yet', U.rows(none.slice(0, 8).map(p => U.row(esc(p.title), esc(cap(p.day < t + 7 ? dayWord(p.day) : monDay(p.day)) + (p.start >= 0 ? ' at ' + hmS(p.start) : '') + '. It needs a ticket or a booking.'), { act: 'tix', d: { p: p.id }, i: 'add', r: '' }))));
  if (off.length) h += U.sec('Not going', U.rows(off.map(orph)));
  if (past.length) h += U.sec('Been and gone', U.rows(past.slice(0, 12).map(orph))) + '<div class="in" style="margin-top:14px"><p class="s">They go for good two months after their day.</p></div>';
  if (bin.length) h += '<div class="in" style="margin-top:28px"><p class="s">' + cap(plur(bin.length, 'ticket')) + ' removed, gone for good in a day. ' + U.a(bin.length > 1 ? 'Put them back' : 'Put it back', 'tixunbin') + '</p></div>';
  h += '<div class="in" style="margin-top:28px">' + tixLockNote() + '</div>';
  const has = inn.length || sets.length; return U.plain('Tickets', h, { say: tixLocked ? '' : has ? '' : 'None saved yet. Screenshots, PDFs, numbers and links all work.', art: 'page', b: tixLocked ? '' : U.gold('Add tickets', 'tixnew', null, { i: 'add', c: 'w1' }) });
};
const tixAllRow = () => { if (!TIXON) return ''; const n = tixSets().filter(([id]) => (S.plans[id]?.day ?? -1) >= today()).reduce((s, [, e]) => s + e.L.length, 0), i = tixIn().length; return U.row('Tickets', i ? cap(plur(i, 'one', 'saved')).replace(/^One one/, 'One') + ', not with a plan yet' : n ? cap(nw(n)) + ' saved, for what’s coming up' : 'Screenshots, PDFs and numbers, in one place', { act: 'tixs' }); };

// ---------- AT THE DOOR (S.info = 'tixshow', S.tixS = { p, only, at, whole }): one code a screen on black, the screen all the way up, swipe to the next ----------
const tixOrder = (pid, only) => { const L = (pid === 'in' ? tixIn() : tixOf(pid)).map((t, i) => ({ t, i })); return only === 'park' ? [...L.filter(x => x.t.w === 'park'), ...L.filter(x => x.t.w !== 'park')] : only === 'in' ? [...L.filter(x => x.t.w !== 'park'), ...L.filter(x => x.t.w === 'park')] : L; };
const tixFaces = L => L.flatMap(({ t, i }) => !t.id || !(t.k === 'pic' || t.k === 'pdf') ? [{ t, i }] : t.q?.length ? t.q.map((c, n) => ({ t, i, c, n, of: t.q.length })) : Array.from({ length: tixPages(t) }, (_, g) => ({ t, i, g, n: g, of: tixPages(t) })));
const tixBad = '<p class="tbad">The picture didn’t open. ' + U.a('Try again', 'tixpic') + '</p>';
const tixPage = ({ t, i, c, g, n, of }, L, whole) => {
  const nm = tixNm(t, L), sub = [of > 1 ? (c ? 'Code ' : 'Page ') + (n + 1) + ' of ' + of : '', tixNt(t)].filter(Boolean).join('. '), key = i + '.' + (n ?? 0), img = q => '<img data-tx="' + esc(t.id) + '-' + q + '" src="' + esc(tixSrc(t, q)) + '" alt="' + esc(nm + (tixPages(t) > 1 ? ', page ' + (q + 1) : '')) + '">';
  const open = (icon, h, p, btn) => '<div class="code"><span class="tico">' + ic(icon) + '</span><b>' + h + '</b><small>' + p + '</small>' + btn + '</div>', all = c && whole === key, v = t.v?.[g ?? 0];
  const pic = Q => '<div class="tpaper" data-k="' + i + '.' + (g ?? 0) + '"' + (v && !c ? ' data-v="' + v.join(',') + '"' : '') + '>' + Q.map(img).join('') + tixBad + '</div>';
  const body = c && !all ? '<div class="code tqr">' + tixCrop(t, c) + '<b>' + esc(nm) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + tixBad + '</div>' + '<p class="tmore">' + U.a('See the whole ' + (t.k === 'pdf' ? 'PDF' : 'picture'), 'tixwhole', { k: key }) + '</p>'
    : c ? pic(Array.from({ length: tixPages(t) }, (_, q) => q)) + '<p class="tmore">' + U.a('Only its code', 'tixwhole', { k: '' }) + '</p>'
    : g != null ? pic([g]) + '<p class="tmore">' + (sub ? esc(sub) + '. ' : '') + (v ? 'Kept this way. ' + U.a('Show all of it', 'tixkeep', { k: '' }) : '<span class="tz0">Two taps make it bigger.</span>' + U.a('Keep it like this', 'tixkeep', { k: key }, 'tz1')) + '</p>'
    : t.k === 'code' ? '<div class="code"><small>' + esc(nm) + '</small><b class="tnum' + (t.c.length > 14 ? ' long' : '') + '">' + esc(t.c) + '</b><small>' + (tixNt(t) ? esc(tixNt(t)) : 'Show this at the door or the box office.') + '</small></div>'
    : t.k === 'app' ? open(t.app === WALLET ? 'wallet' : 'phone', esc('It’s in ' + (t.n || 'its app')), (t.app === WALLET ? 'This opens Wallet, and you pick the ticket there. A screenshot of it, saved here, opens straight to its code.' : 'Codes that change every few seconds only scan there.') + (tixNt(t) ? '<br>' + esc(tixNt(t)) : ''), U.gold(esc('Open ' + (t.n || 'the app')), 'tixapp', { pkg: t.app, n: t.n || '' }))
    : t.k === 'link' ? open('web', esc(D.hostOf(t.url) || 'Its page'), 'The tickets are on their page.' + (tixNt(t) ? '<br>' + esc(tixNt(t)) : ''), U.gold('Open it', 'url', { url: t.url })) : open('alert', 'This one can’t be shown', 'Its picture is missing. Remove it, and save it again.', '');
  return '<section class="tpage' + (g != null || all ? ' full' : '') + '" data-i="' + i + '" data-n="' + esc((of > 1 && n ? (c ? 'code ' : 'page ') + (n + 1) : tixNext(t, L))) + '" aria-label="' + esc(nm + (sub ? ', ' + sub : '')) + '">' + body + '</section>';
};
const tixDoorSub = pl => { if (!pl) return 'Not with a plan yet'; const t = today(), m = pl.day === t && pl.start >= 0 ? pl.start - clock() : null; return m == null ? shortDay(pl.day) + (pl.start >= 0 ? ', ' + D.hm(pl.start) : '') : m > 0 && m < 240 ? cap(hmS(pl.start)) + ', starts in ' + (m < 20 ? plur(m, 'minute') : durSay(m)) : hmS(pl.start); };
const tixShowView = () => {
  const s = S.tixS ?? {}, pl = S.plans[s.p] ?? offOf(s.p), L0 = tixOrder(s.p, s.only), all = L0.map(x => x.t), F = tixFaces(L0), t = today(), c = clock(); all.forEach(tixScan);
  const top = '<div class="tv-top">' + U.rb('x', 'close', null, 'Close') + '<div><h3>' + esc(pl ? pl.title : S.tix[s.p]?.t || 'Tickets') + '</h3><p class="s tv-n" aria-live="polite">' + esc(tixDoorSub(pl)) + '</p></div>' + (pl ? U.rb('adjust', 'tix', { p: pl.id }, 'Change the tickets') : '<i></i>') + '</div>';
  if (!F.length) return '<div class="pg tshow" data-h="250" data-c=".02">' + top + '<p class="s" style="text-align:center;margin-top:80px">No tickets saved for this plan.</p></div>';
  const many = F.length > 1, inn = !!pl && !!S.plans[pl.id] && pl.day === t && !pl.inside && !pl.left && pl.start >= 0 && c < endOf(pl);
  const own = all.some(x => x.k === 'app' || x.k === 'link'), we = own ? U.btn('We’re in', 'oin', { p: pl?.id }, { i: 'check', c: 'w1' }) : U.gold('We’re in', 'oin', { p: pl?.id }, { i: 'check' });   // one gold button a screen: a ticket with its own (Open it) keeps it, and We're in is a plain one
  return '<div class="pg tshow" data-h="250" data-c=".02">' + top + '<div class="tstrip" tabindex="0" aria-label="Tickets, swipe for the next">' + F.map(x => tixPage(x, all, s.whole)).join('') + '</div>' + (many ? '<div class="tfoot">' + U.dots(F.length, 0) + '<p class="s" id="tixnx">1 of ' + F.length + '. Swipe for ' + esc(F[1].of > 1 && F[1].n ? (F[1].c ? 'code ' : 'page ') + (F[1].n + 1) : tixNext(F[1].t, all)) + '.</p></div>' : '<div class="tfoot"></div>') + '<div class="bar">' + (many ? U.btn('Next one', 'tixstep', { d: 1 }, { i: 'right', c: inn ? '' : 'w1' }) : '') + (inn ? we : many ? '' : U.btn('Done', 'close', null, { c: 'w1' })) + '</div></div>';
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
// 3.16: a page of tickets that came out the same isn't drawn again (shell.js asks): its pictures would all be opened and drawn anew, a flicker
// at the door each time anything behind it changed. The line under its name is brought up to date by itself
let tixWas = ''; const tixSame = (h, fresh) => { const mine = ['tix', 'tixshow', 'tixall', 'tixin'].includes(S.info), k = mine ? S.info + h.replace(/<p class="s tv-n"[^>]*>[^<]*<\/p>/, '') : '', same = mine && !fresh && k === tixWas && !!PANEL.firstElementChild; tixWas = k; if (same) { const e = $('.tv-n'); if (e && S.info === 'tixshow') e.textContent = tixDoorSub(S.plans[S.tixS?.p] ?? offOf(S.tixS?.p)); } return same; };
// after a repaint, the viewer stays on the ticket it was on, and each picture is the way he kept it
const tixAfter = () => {
  tixBright(); if (S.info !== 'tixshow') return;
  if (S.tixS?.at) { const st = $('.tstrip'); if (st && tixAt() !== S.tixS.at) { st.scrollLeft = S.tixS.at * st.clientWidth; tixMark(S.tixS.at); } }
  for (const e of document.querySelectorAll('.tpaper[data-v]')) if (e.classList.contains('ok')) tixAsKept(e);
};
const tixAsKept = e => { const [z, x, y] = e.dataset.v.split(',').map(Number); e.dataset.z = z; e.style.setProperty('--z', z); e.classList.toggle('big', z > 1.02); e.scrollLeft = x * e.scrollWidth; e.scrollTop = y * e.scrollHeight; };
// TWO FINGERS, OR TWO TAPS: a picture as big as he needs, with the spot under his fingers kept where it is; one finger moves it around
const tixZoom = (e, z, cx, cy) => { const z0 = +e.dataset.z || 1; z = Math.min(8, Math.max(1, z)); const x = (e.scrollLeft + cx) / z0, y = (e.scrollTop + cy) / z0; e.dataset.z = z; e.style.setProperty('--z', z); e.classList.toggle('big', z > 1.02); e.scrollLeft = x * z - cx; e.scrollTop = y * z - cy; };
if (!BG && TIXON) {
  let e0 = null, d0 = 0, z0 = 1, tap = 0, tx = 0, ty = 0; const D2 = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY), mid = (e, t) => { const r = e.getBoundingClientRect(); return [(t[0].clientX + t[1].clientX) / 2 - r.left, (t[0].clientY + t[1].clientY) / 2 - r.top]; };
  document.addEventListener('touchstart', ev => { const e = ev.target.closest?.('.tshow .tpaper'); if (!e) return; if (ev.touches.length === 2) { e0 = e; d0 = D2(ev.touches); z0 = +e.dataset.z || 1; tap = 0; } }, { passive: true });
  document.addEventListener('touchmove', ev => { if (!e0 || ev.touches.length !== 2) return; ev.preventDefault(); tixZoom(e0, z0 * D2(ev.touches) / Math.max(20, d0), ...mid(e0, ev.touches)); }, { passive: false });
  document.addEventListener('touchend', ev => { if (e0 && ev.touches.length < 2) { e0 = null; tap = 0; return; } const e = ev.target.closest?.('.tshow .tpaper'), t = ev.changedTouches[0]; if (!e || !t || ev.touches.length) return; const n = Date.now(); if (n - tap < 320 && Math.hypot(t.clientX - tx, t.clientY - ty) < 36) { const r = e.getBoundingClientRect(); tixZoom(e, (+e.dataset.z || 1) > 1.02 ? 1 : 2.5, t.clientX - r.left, t.clientY - r.top); tap = 0; } else { tap = n; tx = t.clientX; ty = t.clientY; } }, { passive: true });
  // a picture that's in: its box stops saying Opening; one that didn't come is tried once more by itself, then says so, with Try again
  const box = i => i.closest('.tpaper, .tqr, .tth');
  document.addEventListener('load', ev => { const i = ev.target; if (i?.tagName !== 'IMG' || !i.dataset.tx) return; const b = box(i); b?.classList.remove('bad'); b?.classList.add('ok'); if (b?.dataset.v) tixAsKept(b); }, true);
  document.addEventListener('error', ev => { const i = ev.target; if (i?.tagName !== 'IMG' || !i.dataset.tx) return; if (!i.dataset.r) { i.dataset.r = 1; setTimeout(() => { i.src = 'tix/' + i.dataset.tx + '?r=' + now(); }, 500); return; } box(i)?.classList.add('bad'); }, true);
}
const openTix = (pid, only = null) => { tixAgain(); if (!tixOrder(pid).length) { if (pid !== 'in') openTixPage(pid); return; } S.tixS = { p: pid, only, at: 0 }; openPage('tixshow'); };
const openTixPage = pid => { tixAgain(); S.tixPlan = pid; S.tixForm = null; S.tixAll = false; S.tixErr = null; openPage('tix'); };

// ---------- WHAT THE PHONE SENDS BACK ----------
const tixSeen = () => ['tix', 'tixin', 'tixall'].includes(S.info) && !SHEET.hidden;
// one file kept (or why it wasn't), k of n: it goes with its plan at once, or with the ones that have none yet
const tixCame = (pid, it, k, n) => {
  if (S.tixBusy) S.tixBusy.done = k + 1; const g = S.tixGot ??= [];
  if (it?.id) {
    tixAgain(); const t = { at: now(), k: it.kind === 'pdf' ? 'pdf' : 'pic', id: String(it.id), p: +it.pages || 1, n: String(it.name || '').slice(0, 80), w: 'ticket', who: '' };
    const dup = Object.values(S.tix).flatMap(e => e?.L ?? []).find(x => x.id === t.id); if (dup) tixTake(dup);   // found by tixTidy before this word of it came
    if (tixPut(S.plans[pid] ? pid : 'in', [t])) { g.push(t); tixScan(t); } else if (!tixLocked) (S.tixErr ??= []).push('lock');   // locked out just now: its picture is safe, and tixTidy finds it
  } else if (it?.err && !(S.tixErr ??= []).includes(it.err)) S.tixErr.push(it.err);
  if (k < n - 1) { if (tixSeen()) paintSheet(); return; }
  S.tixBusy = null; S.tixGot = null; const at = g.length ? tixSpot(g[0])?.[0] : null;
  if (S.info === 'tixin') S.tixSel = g; else if (at === 'in') { S.tixSel = g; openPage('tixin'); return; }
  if (g.length && at !== 'in') toast(g.length > 1 ? cap(plur(g.length, 'ticket')) + ' saved' : 'Saved'); else if (!g.length && S.tixErr?.length && !tixSeen()) toast((TIXERR[S.tixErr[0]] ?? TIXERR.kind)[0]);
  if (tixSeen()) { paintSheet(); if (S.tixErr?.length) PANEL.scrollTop = 0; } else repaint();
};
Object.assign(window.FEnative, {
  tixBusy: (n, shared) => { if (BG) return; S.tixBusy = { n, done: 0 }; S.tixErr = null; S.tixGot = []; if (shared) { S.tixSel = []; H.length = 0; if (S.pnl) closePnl(); if (S.tab !== 'today') go('today'); openPage('tixin'); } else if (tixSeen()) paintSheet(); },
  // tickets picked for a plan ('in': for none yet); null: he picked nothing, which needs no words
  tix: (pid, it, k = 0, n = 1) => { if (it == null) { S.tixBusy = null; if (tixSeen()) paintSheet(); return; } tixCame(pid, it, k, n); },
  // a picture or PDF shared to the app from another app (Gmail's attachment, a screenshot)
  tixShared: (it, k = 0, n = 1) => { if (BG) return; if (S.info !== 'tixin') { S.tixSel = []; H.length = 0; if (S.tab !== 'today') go('today'); openPage('tixin'); } tixCame('in', it, k, n); },
  // what was locked the slow way is done with: the codes in what's coming up are found now, not at the door
  tixUp: n => { if (n) console.log('tickets locked again the quick way: ' + n); for (const [id, e] of tixSets()) if ((S.plans[id]?.day ?? -1) >= today()) e.L.forEach(tixScan); },
});
// once the app is up: a second try at the lock if it was shut, then what's still locked the slow way, in the background
if (TIXON && !BG) setTimeout(() => { if (tixLocked && tixAgain()) repaint(); try { A.sealUpgrade?.(); } catch { } }, 4000);

const tixOne = b => { const L = b.dataset.p === 'in' ? tixIn() : tixOf(b.dataset.p); return L[+b.dataset.i]; };
const tixKept = () => { const o = S.pnl, t = o?.k === 'tixed' ? tixOne({ dataset: o }) : null; if (!t) return; const v = i => document.getElementById(i)?.value.trim(); const c = v('tixec'), u = v('tixeu'), n = v('tixen'); if (c) t.c = c.slice(0, 60); if (u && /^https:\/\/[^\s]+\.[^\s]+/i.test(u)) t.url = u.slice(0, 600); if (n != null) { if (n) t.nt = n.slice(0, 80); else delete t.nt; if (t.k === 'code') t.n = ''; } tixSave(); };
const TIXP_ACTS = {
  tix: b => openTixPage(b.dataset.p), tixs: () => { tixAgain(); tixTidy(); S.tixErr = null; openPage('tixall'); },
  tixshow: b => { const pid = b.dataset.p, L = pid === 'in' ? tixIn() : tixOf(pid); if (!L.length) return; const i = +b.dataset.i || 0, at = () => tixFaces(tixOrder(pid, S.tixS?.only)).findIndex(x => x.i === i); if (S.info === 'tixshow') { tixGo(at()); return; } openTix(pid); if (i) setTimeout(() => tixGo(at()), 60); },
  tixin: b => openTix(b.dataset.p, 'in'), tixpark: b => openTix(b.dataset.p, 'park'), tixstep: b => tixGo(tixAt() + (+b.dataset.d || 0)),
  tixwhole: b => { if (S.tixS) S.tixS.whole = b.dataset.k; paintSheet(); },
  // the way it is now, or (from a kept one) all of it again
  tixkeep: b => { const e = b.closest('.tpage')?.querySelector('.tpaper'), pid = S.tixS?.p; if (!e) return; const [i, g] = e.dataset.k.split('.').map(Number), t = (pid === 'in' ? tixIn() : tixOf(pid))[i]; if (!t) return; if (b.dataset.k) (t.v ??= {})[g] = [+(+e.dataset.z || 1).toFixed(2), +(e.scrollLeft / e.scrollWidth).toFixed(4), +(e.scrollTop / e.scrollHeight).toFixed(4)]; else { delete t.v?.[g]; if (t.v && !Object.keys(t.v).length) delete t.v; } tixSave(); toast(b.dataset.k ? 'It opens like this from now on' : 'All of it again'); paintSheet(); },
  tixpic: () => { for (const i of document.querySelectorAll('.bad img[data-tx]')) { i.closest('.bad').classList.remove('bad', 'ok'); i.src = 'tix/' + i.dataset.tx + '?r=' + now(); } },
  tixretry: () => { const ok = tixAgain(); if (!ok) toast('Still locked. Close the app, open it again, and try once more'); paintSheet(); },
  tixfresh: () => { let ok = false; try { ok = A.sealAside?.('tix') === true; } catch { } if (ok) { tixLocked = ''; S.tix = {}; } else toast('Couldn’t start again just now'); paintSheet(); },
  tixw: b => { const t = tixOne(b); if (!t) return; tixKept(); t.w = b.dataset.w; tixSave(); paintPnl(); paintSheet(); if (S.plans[b.dataset.p]?.cal) reCal(S.plans[b.dataset.p]); },
  tixwho: b => { const t = tixOne(b); if (!t) return; tixKept(); t.who = b.dataset.who; tixSave(); paintPnl(); paintSheet(); },
  tixed: b => openPnl('tixed', { p: b.dataset.p, i: b.dataset.i }), tixedok: () => { tixKept(); closePnl(); paintSheet(); },
  tixdrop: b => { const t = tixOne(b); if (!t) return; if (S.pnl) closePnl(); tixRemove(t); paintSheet(); },
  tixmv: b => { const t = tixOne(b); if (!t) return; tixKept(); closePnl(); S.tixSel = [t]; S.tixErr = null; openPage('tixin'); }, tixmvall: () => { S.tixSel = [...tixIn()]; openPage('tixin'); },
  tixorph: b => { S.tixSel = [...tixOf(b.dataset.p)]; openPage('tixin'); }, tixunbin: () => { tixBack(tixBin()); paintSheet(); toast('Back where they were'); },
  tixall: () => { S.tixAll = true; paintSheet(); },
  tixnew: () => { S.tixErr = null; try { A?.tixPick?.('file', 'in'); } catch { toast('Couldn’t open the picker'); } },
  tixadd: b => {
    const k = b.dataset.k, pid = S.tixPlan; S.tixErr = null;
    if (k === 'pic' || k === 'cam' || k === 'file') { S.tixForm = null; try { A?.tixPick?.(k, pid); } catch { S.tixErr = ['picker']; paintSheet(); } return; }
    S.tixForm = S.tixForm === k || !k ? null : k; S.tixAll = false; paintSheet(); PANEL.scrollTop = 0;
    if (S.tixForm === 'code') setTimeout(() => $('#tixc')?.focus(), 80); else if (S.tixForm === 'link') setTimeout(() => $('#tixu')?.focus(), 80);
  },
  tixsave: b => {
    const k = b.dataset.k, pid = S.tixPlan; let t = null;
    if (k === 'code') { const c = ($('#tixc')?.value ?? '').trim().slice(0, 60), nt = ($('#tixn')?.value ?? '').trim().slice(0, 80); if (!c) { toast('Type the number first'); return; } t = { k: 'code', c, ...(nt ? { nt } : {}) }; }
    else if (k === 'link') { const u = ($('#tixu')?.value ?? '').trim(); if (!/^https:\/\/[^\s]+\.[^\s]+/i.test(u)) { toast('That doesn’t look like a link (https://…)'); return; } t = { k: 'link', url: u.slice(0, 600) }; }
    else if (k === 'app') { const p = b.dataset.pkg; if (!/^[A-Za-z0-9_]+(\.[A-Za-z0-9_]+)+$/.test(p ?? '')) return; t = { k: 'app', app: p, n: String(b.dataset.n || '').slice(0, 40) }; }
    if (!t) return;
    if (tixAdd(pid, t)) { S.tixForm = null; S.tixAll = false; toast('Saved'); paintSheet(); }
  },
  tixno: b => { const pl = S.plans[b.dataset.p]; if (!pl) return; pl.tixNo = !pl.tixNo; savePlans(); paintSheet(); },
  tixwal: b => { const t = tixOne(b); if (!t?.id) return; closePnl(); let ok = false; try { ok = A?.tixWallet?.(t.id, t.q?.[0]?.[0] ?? 0) === true; } catch { } if (!ok) toast('Couldn’t hand it to Wallet'); },
  tixapp: b => { const ok = A?.openApp?.(b.dataset.pkg) === true; if (!ok) toast((b.dataset.n || 'That app') + ' isn’t on this phone anymore'); },
  tixinto: b => { const L = (S.tixSel ?? []).filter(tixSpot), p = S.plans[b.dataset.p]; if (!L.length || !p) return; if (tixTo(L, p.id)) { S.tixSel = null; toast((L.length > 1 ? cap(plur(L.length, 'ticket')) + ' with ' : 'With ') + p.title); openTixPage(p.id); H.pop(); } },
  tixplan: () => { const L = (S.tixSel ?? []).filter(tixSpot); ACTS.planown({ dataset: { d: String(today()) } }); S.tixWait = L; },   // the sheet that plans anything (when.js); once it's saved, they go with it (tixPlanned)
  tixlater: () => { const L = (S.tixSel ?? []).filter(tixSpot), inn = L.length && tixSpot(L[0])[0] === 'in'; S.tixSel = null; S.tixErr = null; if (H.length) back(); else closeSheet(); if (inn) toast('Kept in Tickets, on Plans'); },
};
const tixPlanned = pid => { const L = (S.tixWait ?? []).filter(tixSpot); S.tixWait = null; if (!L.length || !tixTo(L, pid)) return; S.tixSel = null; if (S.info === 'tixin') { openTixPage(pid); H.pop(); } };
