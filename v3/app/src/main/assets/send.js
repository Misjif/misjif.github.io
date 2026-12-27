'use strict';
// Lexington Family Events 3.0: Share it or Invite them, for every event and place.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).

// What goes: a plain text, a calendar file, and a link to a details page that needs no app. The page is on the GitHub Pages site
// (family-events/e/), and the event rides inside the link after the #: a browser never sends that part to the server, so nothing is
// stored and GitHub never sees it. The words are his to change, but the link and the calendar file carry their own copy of the details
// (the link: the address, price, ages, its painting, and with leaving on, when they leave and get there), and the page says so. Nothing
// from either calendar goes. 3.5: the link goes to its painting's own copy of the page (e/party/#…), whose picture and "Come with us" a
// message shows before it's opened; the event itself is still only after the #
const DETAILS = 'https://misjif.github.io/family-events/e/';
const b64u = s => { let b = ''; for (const x of new TextEncoder().encode(s)) b += String.fromCharCode(x); return btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
// the thing being sent, the same shape for an event and a place: day null when a place has no plan yet
const sendThing = s => {
  if (s.k === 'ev') {
    const r = find(s.id); if (!r) return null;
    const a = aboutOf(r), kn = D.knownOf(r), pl = WEB ? null : S.plans[planIdOf('ev', r.id, r.day)], plan = pl && !pl.maybe ? pl : null;
    return { title: r.title, day: r.day, start: r.start, end: r.start >= 0 ? (r.end > r.start ? r.end : r.start + 60) : -1, where: kn ? kn.where.split(',')[0] : r.place || '', addr: kn ? kn.addr : whereTo(r), at: kn ? kn.where.split(',').slice(1).join(',').trim() : '',
      cost: r.free ? 'Free' : (r.cost || a?.cost || ''), ages: a?.ages || '', url: /^https:\/\//.test(r.url ?? '') ? r.url : '', drive: !!(D.driveThru(r) || r.drive), art: artOf(r), kind: D.KINDS[r.kind]?.name ?? '',
      tip: kn ? 'Use the ' + kn.where.split(',')[0] + ', ' + kn.addr.replace(/, Lexington, KY \d{5}$/, '') + '.' : '', lv: r.start >= 0 && r.day >= today() ? (plan ? leaveAt(plan) : leaveOf({ src: 'ev', ref: r.id, day: r.day, start: r.start })) : null, by: plan ? thereBy(plan) : r.start };
  }
  if (s.k === 'idea') {
    const p = ideaById(s.id); if (!p) return null;
    const d = s.d ?? ideaDay(), pl0 = WEB || d < today() ? null : S.plans[planIdOf('idea', p.id, d)], pl = pl0 && !pl0.maybe ? pl0 : null, w = IDS.whereOf(p, d);   // 3.2: the plan for the day its page shows, not its first one
    return { title: p.n, day: pl ? pl.day : null, start: pl ? pl.start : -1, end: pl ? endOf(pl) : -1, where: w.where || p.area || '', addr: w.a || '', at: '', cost: p.cost === 0 ? 'Free' : p.costNote || '', ages: p.ages || '',
      url: /^https:\/\//.test(p.url ?? '') ? p.url : '', drive: false, art: artOfP(p), kind: p.cat?.name ?? '', tip: '', lv: pl ? leaveAt(pl) : null, by: pl ? pl.start : -1 };
  }
  return null;
};
const relDay = (day, start) => { const t = today(), md = D.sayDay(day, { month: 'long', day: 'numeric' }); return day === t ? (start >= 1020 ? 'tonight' : 'today') + ', ' + md + ',' : day === t + 1 ? 'tomorrow' + (start >= 1020 ? ' night' : '') + ', ' + md + ',' : D.sayDay(day, { weekday: 'long' }) + ', ' + md; };   // the date is always in it: a message is read on another day, too
const costWords = c => /^free$/i.test(c) ? 'free' : /^[A-Z][a-z]/.test(c) ? c[0].toLowerCase() + c.slice(1) : c;
const sendOpts = (o, s) => { const inv = s.m === 'invite', canLeave = inv && o.lv != null && o.day != null && o.day >= today(); return { inv, canLeave, leave: canLeave && s.leave !== false, ics: o.day != null && s.ics !== false, link: s.link !== false }; };
// the words, as a friend would write them. Shared: what, when and where, a line each
const sendWords = (o, opt) => {
  const st = s => { let x = s.replace(/,?\s*Lexington,\s*KY,?\s*\d{5}$/i, '').trim(); while (o.where && x.toLowerCase().startsWith(o.where.toLowerCase() + ',')) x = x.slice(o.where.length + 1).trim(); return x || s; }, at = o.where && !o.title.includes(o.where) ? o.where.replace(/^The /, 'the ') : '', in1 = o.at ? ', ' + o.at.replace(/^the /i, 'the ') : '', tm = o.start >= 0 ? hmS(o.start).replace('\u00a0', ' ') : '', span = o.start >= 0 ? D.span(o.start, o.end).replace(' – ', ' to ') : '';
  if (!opt.inv) return [o.title, o.day != null ? D.sayDay(o.day, { weekday: 'long', month: 'long', day: 'numeric' }) + (span ? ', ' + span : '') : '', [at ? 'At ' + at + in1 : o.addr ? 'At ' + st(o.addr) : '', o.cost ? (at || o.addr ? costWords(o.cost) : cap(costWords(o.cost))) : ''].filter(Boolean).join(', '), o.tip].filter(Boolean).join('\n');
  let t = 'Want to come with us? ' + o.title + (o.day != null ? ', ' + relDay(o.day, o.start) + (tm ? ' at ' + tm : '') : '') + (at ? ' at ' + at : '') + '.';
  t = t.replace(/,(\.| at )/, '$1'); if (opt.leave) t += ' We leave at ' + hmS(o.lv).replace('\u00a0', ' ') + '.'; if (o.cost) t += ' It’s ' + costWords(o.cost) + '.'; if (o.tip) t += ' ' + o.tip; else if (o.addr && o.day != null) t += ' The address is ' + st(o.addr) + '.';
  return t;
};
// the link: everything the details page shows, inside it
const sendLink = (o, opt) => {
  const d = { v: 1, m: opt.inv ? 'i' : 's', t: o.title, k: o.kind || undefined, w: o.where || undefined, n: o.at || undefined, d: o.addr || undefined, c: o.cost || undefined, g: o.ages || undefined, u: o.url || undefined, x: o.tip || undefined, r: o.drive ? 1 : undefined, p: o.art || undefined };   // 3.0: p, its painting
  if (o.day != null) { if (o.start >= 0) { d.b = D.msOf(o.day, o.start); d.f = D.msOf(o.day, o.end); } else { d.b = D.msOf(o.day, 0); d.a = 1; } if (opt.leave) { d.l = D.msOf(o.day, o.lv); d.y = D.msOf(o.day, o.by); } }
  if (clock24()) d.h = 1;
  return DETAILS + (/^[a-z]+$/.test(o.art ?? '') && ART[o.art]?.length > 2 ? o.art + '/' : '') + '#' + b64u(JSON.stringify(d));   // 3.5: a painting with a page of its own (web/build.mjs makes one for each)
};
// 3.5: A FAMILY EVENTS LINK OPENED ON HIS PHONE. The app answers its own links (MainActivity, …/family-events/e/), and reads the event
// out of the link as the page there would. One of the app's own events or places opens its page; anything else opens the way a link
// shared to the app does (Add from a link), already filled in, to add or keep for someday. Nothing is fetched: it's all in the link
const sendRead = url => {
  try {
    const h = String(url ?? '').split('#')[1] ?? ''; if (!/^[\w-]{4,8000}$/.test(h)) return null;
    const b = atob(h.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((h.length + 3) % 4)), d = JSON.parse(new TextDecoder().decode(Uint8Array.from(b, c => c.charCodeAt(0))));
    return d && typeof d === 'object' && typeof d.t === 'string' && d.t.trim() ? d : null;
  } catch { return null; }
};
const sendIn = url => {
  if (BG || WEB) return;
  const d = sendRead(url); H.length = 0; if (S.pnl) closePnl(); if (S.open || S.info || S.idea) closeSheet();
  if (!d) { toast('That link is missing its details'); return; }
  const str = v => (typeof v === 'string' ? v.trim().slice(0, 300) : ''), num = v => (typeof v === 'number' && isFinite(v) ? v : null), key = s => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const title = str(d.t).slice(0, 140), b = num(d.b), f = num(d.f), all = d.a === 1, day = b == null ? null : D.dayOf(b), start = b == null || all ? -1 : D.clockOf(b), end = f == null || all ? -1 : D.clockOf(f), u = /^https:\/\/[^\s"<>]+$/.test(str(d.u)) ? str(d.u) : '';
  // the app's own: the same name (or its page) on that day at that time
  const same = r => !!r && day != null && r.day === day && (all ? r.start < 0 : r.start === start) && (key(r.title ?? '') === key(title) || (!!u && r.url === u));
  const r = S.events.find(same) ?? Object.values(S.saved ?? {}).find(same);
  if (r) { window.FEnative.go({ open: r.id }); return; }
  const p = IDS.LIST.find(q => key(q.n ?? '') === key(title));   // a place: its name is the title
  if (p) { window.FEnative.go({ idea: p.id, ...(day != null && day >= today() ? { day } : {}) }); return; }
  S.lk = { url: u || String(url).slice(0, 2000), hint: title, state: 'read', got: { title, times: day != null ? [{ day, start, end: end > start ? end : -1 }] : [], place: str(d.w).slice(0, 100), addr: str(d.d).slice(0, 160), cost: str(d.c).slice(0, 40), ages: str(d.g).slice(0, 60), text: str(d.x), from: 'the link' }, pick: 0, v: {}, why: '', info: null, many: 0 };
  openPage('link');
};
// THE CALENDAR FILE (iCalendar): times in UTC, so every calendar shows them in its own zone
const icsEsc = s => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const icsFold = l => { const enc = new TextEncoder(), out = []; let s = l; while (enc.encode(s).length > 74) { let n = Math.min(s.length, 74); while (n > 1 && enc.encode(s.slice(0, n)).length > 74) n--; if (/[\uD800-\uDBFF]/.test(s[n - 1])) n--; out.push(s.slice(0, n)); s = ' ' + s.slice(n); } out.push(s); return out.join('\r\n'); };
const icsZ = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const icsOf = (o, link) => {
  if (o.day == null) return '';
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lexington Family Events//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    'UID:' + (D.isoOf(o.day) + '-' + o.title).toLowerCase().replace(/[^a-z0-9-]+/g, '-').slice(0, 60) + '@family-events', 'DTSTAMP:' + icsZ(now()),
    ...(o.start >= 0 ? ['DTSTART:' + icsZ(D.msOf(o.day, o.start)), 'DTEND:' + icsZ(D.msOf(o.day, o.end))] : ['DTSTART;VALUE=DATE:' + D.isoOf(o.day).replace(/-/g, ''), 'DTEND;VALUE=DATE:' + D.isoOf(o.day + 1).replace(/-/g, '')]),
    'SUMMARY:' + icsEsc(o.title), ...(o.where || o.addr ? ['LOCATION:' + icsEsc([o.where, o.addr].filter(Boolean).join(', '))] : []),
    'DESCRIPTION:' + icsEsc([o.cost ? 'Cost: ' + o.cost : '', o.tip, link].filter(Boolean).join('\n')), ...(o.url ? ['URL:' + o.url] : []), 'END:VEVENT', 'END:VCALENDAR'];
  return L.map(icsFold).join('\r\n') + '\r\n';
};
const shortTitle = t => { if (t.length <= 28) return t; let s = t.split(/\s*:\s+|\s+(?:at|in|on|with|-|–|—)\s+/i)[0]; if (s.length > 32) s = s.slice(0, 33).replace(/\s+\S*$/, ''); return s.replace(/[\s,;:–—-]+$/, '') || t.slice(0, 32); };   // 2.7: ends on a whole word
const icsName = o => (shortTitle(o.title).replace(/'/g, '’').replace(/&/g, ' and ').replace(/[^\p{L}\p{N}’ ]+/gu, ' ').replace(/\s+/g, ' ').trim() || 'Event') + '.ics';
// THE PAGE: Share it or Invite them, the message itself (change any word), and what goes with it
const sendText = (o, opt) => S.send.text ?? sendWords(o, opt);
// what goes besides the words, plainly: the link carries its own copy of the details, whatever the bubble says (3.2: it said only the bubble went)
const sendCarry = (o, opt) => { const where = o.addr ? 'the address' : o.where ? 'the place' : ''; return opt.link ? 'The link also carries ' + andList([where, o.cost ? 'the price' : '', o.ages ? 'the ages' : '', o.art ? 'its painting' : '', opt.leave ? 'when you leave and get there' : ''].filter(Boolean)) + '.' : opt.ics && (where || o.cost) ? 'The calendar file has ' + andList([where, o.cost ? 'the price' : ''].filter(Boolean)) + ' too.' : 'Only what’s in the bubble is sent.'; };
const sendView = () => {
  const s = S.send, o = s && sendThing(s); if (!o) return U.plain('Send it', '', { say: 'It isn’t listed any more.' });
  const opt = sendOpts(o, s), row = (h, p, k, on) => U.row(h, p, { r: U.sw(on, 'sendtog', { k }, h) }), art = s.k === 'ev' ? artOf(find(s.id) ?? {}) : artOfP(ideaById(s.id));
  return U.plain(opt.inv ? 'Ask them along' : 'Send it', '<div class="in" style="margin-top:22px">' + U.seg([['share', 'Share it'], ['invite', 'Invite them']], opt.inv ? 'invite' : 'share', 'sendmode', { key: 'm', label: 'Share or invite' }) + '<div class="bub" id="sendtxt" role="textbox" aria-multiline="true" aria-label="The message. Change any word" contenteditable="plaintext-only" style="margin-top:22px">' + esc(sendText(o, opt)) + '</div></div><div class="in" style="margin-top:34px">' +
    U.rows([opt.canLeave ? row('Say when we’re leaving', esc(hmS(o.lv)) + ', from home', 'leave', opt.leave) : '', row('Link to the details', 'A page of its own, with directions. They don’t need the app', 'link', opt.link), o.day != null ? row('Add a calendar file', 'So it goes on theirs in one tap', 'ics', opt.ics) : '']) + '<div style="margin-top:30px">' + U.note(esc(sendCarry(o, opt)) + ' Nothing from your calendars.', 'lock') + '</div></div>',
    { say: opt.inv ? 'Change any word before it goes.' : 'To anyone, in any app.', art, b: U.btn('Copy', 'sendcopy', null, { i: 'copy' }) + U.gold('Send', 'sendgo', null, { i: 'send' }) });
};
if (!BG) document.addEventListener('input', e => { if (e.target.id === 'sendtxt' && S.send) S.send.text = e.target.innerText; });
const sendNow = copy => {
  const s = S.send, o = s && sendThing(s); if (!o) return;
  const opt = sendOpts(o, s), link = opt.link ? sendLink(o, opt) : '', text = sendText(o, opt).trim() + (link ? '\n' + link : ''), ics = opt.ics ? icsOf(o, link) : '';
  if (copy) { if (A?.copy) A.copy(text); else navigator.clipboard?.writeText(text).catch(() => {}); toast('Copied'); return; }
  if (A) { if (ics && A.shareFile) A.shareFile(o.title, text, icsName(o), ics); else A.share(o.title, text); }
  else if (navigator.share) {
    const f = ics && typeof File === 'function' ? new File([ics], icsName(o), { type: 'text/calendar' }) : null;
    (f && navigator.canShare?.({ files: [f] }) ? navigator.share({ title: o.title, text, files: [f] }) : navigator.share({ title: o.title, text })).catch(() => {});
  } else navigator.clipboard?.writeText(text).then(() => toast('Copied')).catch(() => {});
};
const SEND_ACTS = {
  sendopen: b => { S.send = { k: b.dataset.k, id: b.dataset.id, d: b.dataset.d ? +b.dataset.d : null, m: b.dataset.m || 'share' }; openPage('send'); },
  sendmode: b => { if (!S.send) return; S.send.m = b.dataset.m; delete S.send.text; paintSheet(); },
  sendtog: b => { if (!S.send) return; const k = b.dataset.k; S.send[k] = S.send[k] === false; if (k === 'leave') delete S.send.text; paintSheet(); },
  sendgo: () => sendNow(false),
  sendcopy: () => sendNow(true),
};
