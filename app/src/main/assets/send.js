'use strict';
// Lexington Family Events 2.0: Share it or Invite them, on every event and place (2.0 batch 2; the canvas's Share 1 to 3).
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (core.js first, shell.js last).

// What goes: a plain text, a calendar file, and a link to a details page that needs no app. The page is on the GitHub Pages site
// (family-events/e/), and the event rides inside the link after the #: a browser never sends that part to the server, so nothing is
// stored and GitHub never sees it. Only what's in the box goes: nothing from either calendar
const DETAILS = 'https://misjif.github.io/family-events/e/#';
const b64u = s => { let b = ''; for (const x of new TextEncoder().encode(s)) b += String.fromCharCode(x); return btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
// the thing being sent, the same shape for an event and a place: day null when a place has no plan yet
const sendThing = s => {
  if (s.k === 'ev') {
    const r = find(s.id); if (!r) return null;
    const a = aboutOf(r), kn = D.knownOf(r), pl = WEB ? null : S.plans[planIdOf('ev', r.id, r.day)], plan = pl && !pl.maybe ? pl : null;
    return { title: r.title, day: r.day, start: r.start, end: r.start >= 0 ? (r.end > r.start ? r.end : r.start + 60) : -1, where: kn ? kn.where.split(',')[0] : r.place || '', addr: kn ? kn.addr : whereTo(r), at: kn ? kn.where.split(',').slice(1).join(',').trim() : '',
      cost: r.free ? 'Free' : (r.cost || a?.cost || ''), ages: a?.ages || '', url: /^https:\/\//.test(r.url ?? '') ? r.url : '', drive: !!(D.driveThru(r) || r.drive), kind: D.KINDS[r.kind]?.name ?? '',
      tip: kn ? 'Use the ' + kn.where.split(',')[0] + ', ' + kn.addr.replace(/, Lexington, KY \d{5}$/, '') + '.' : '', lv: r.start >= 0 && r.day >= today() ? (plan ? leaveAt(plan) : leaveOf({ src: 'ev', ref: r.id, day: r.day, start: r.start })) : null, by: plan ? thereBy(plan) : r.start };
  }
  if (s.k === 'idea') {
    const p = ideaById(s.id); if (!p) return null;
    const d = s.d ?? ideaDay(), pl = WEB ? null : Object.values(S.plans).find(x => x.src === 'idea' && x.ref === p.id && x.day >= today() && !x.maybe), w = IDS.whereOf(p, pl ? pl.day : d);
    return { title: p.n, day: pl ? pl.day : null, start: pl ? pl.start : -1, end: pl ? endOf(pl) : -1, where: w.where || p.area || '', addr: w.a || '', at: '', cost: p.cost === 0 ? 'Free' : p.costNote || '', ages: p.ages || '',
      url: /^https:\/\//.test(p.url ?? '') ? p.url : '', drive: false, kind: p.cat?.name ?? '', tip: '', lv: pl ? leaveAt(pl) : null, by: pl ? pl.start : -1 };
  }
  return null;
};
const relDay = (day, start) => { const t = today(); return day === t ? (start >= 1020 ? 'tonight' : 'today') : day === t + 1 ? (start >= 1020 ? 'tomorrow night' : 'tomorrow') : 'on ' + D.sayDay(day, { weekday: 'long' }); };
const costWords = c => /^free$/i.test(c) ? 'free' : /^[A-Z][a-z]/.test(c) ? c[0].toLowerCase() + c.slice(1) : c;
const sendOpts = (o, s) => { const inv = s.m === 'invite', canLeave = inv && o.lv != null && o.day != null && o.day >= today(); return { inv, canLeave, leave: canLeave && s.leave !== false, ics: o.day != null && s.ics !== false, link: s.link !== false }; };
// the words, as a friend would write them
const sendWords = (o, opt) => {
  const date = o.day != null ? D.sayDay(o.day, { weekday: 'short', month: 'short', day: 'numeric' }) : '', at = o.at ? ' at the ' + o.at.replace(/^the /i, '') : '';
  let t;
  if (opt.inv) t = 'Want to come with us? ' + o.title + (o.day != null ? ', ' + relDay(o.day, o.start) + ' (' + date + ').' : '?') +
    (opt.leave ? ' We’re leaving at ' + D.hm(o.lv) + ' and getting there about ' + D.hm(o.by) + '.' : o.day != null && o.start >= 0 ? ' It’s ' + D.span(o.start, o.end) + '.' : '');
  else t = o.title + (o.day != null ? ': ' + date + (o.start >= 0 ? ', ' + D.span(o.start, o.end) : '') : '') + (o.where && !o.tip && !o.title.includes(o.where) ? ', at ' + o.where + at : '') + '.';
  if (o.cost) t += ' It’s ' + costWords(o.cost) + '.';
  if (o.tip) t += ' ' + o.tip; else if (opt.inv && o.addr && o.day != null) t += ' It’s at ' + (o.where && !o.title.includes(o.where) ? o.where + ', ' : '') + o.addr.replace(/, Lexington, KY \d{5}$/, '') + '.';
  return t;
};
// the link: everything the details page shows, inside it
const sendLink = (o, opt) => {
  const d = { v: 1, m: opt.inv ? 'i' : 's', t: o.title, k: o.kind || undefined, w: o.where || undefined, n: o.at || undefined, d: o.addr || undefined, c: o.cost || undefined, g: o.ages || undefined, u: o.url || undefined, x: o.tip || undefined, r: o.drive ? 1 : undefined };
  if (o.day != null) { if (o.start >= 0) { d.b = D.msOf(o.day, o.start); d.f = D.msOf(o.day, o.end); } else { d.b = D.msOf(o.day, 0); d.a = 1; } if (opt.leave) { d.l = D.msOf(o.day, o.lv); d.y = D.msOf(o.day, o.by); } }
  if (clock24()) d.h = 1;
  return DETAILS + b64u(JSON.stringify(d));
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
// THE SHEET: Share it or Invite them, what they get, three switches, Send and Copy
const sendSheet = () => {
  const s = S.send; if (!s) return ''; const o = sendThing(s); if (!o) return '';
  const opt = sendOpts(o, s), words = sendWords(o, opt), sw = (k, w, on) => '<div class="srow sw ss-sw"><span class="sx"><b>' + esc(w) + '</b></span><button class="switch' + (on ? ' on' : '') + '" role="switch" aria-checked="' + on + '" aria-label="' + esc(w) + '" data-act="sendtog" data-k="' + k + '"><i></i></button></div>';
  const short = shortTitle(o.title), card = short + (o.day != null ? ' · ' + relDay(o.day, o.start).replace(/^on /, '') : '');
  return '<div class="ss-scrim" data-act="sendclose"></div><section class="sendsheet" role="dialog" aria-modal="true" aria-label="Share or invite"><div class="ss-top"><b>Send ' + esc(short) + '</b><button class="round" data-act="sendclose" aria-label="Close">' + ic('x') + '</button></div>' +
    '<div class="seg ss-seg" role="radiogroup" aria-label="Share or invite"><button role="radio" aria-checked="' + !opt.inv + '" data-act="sendmode" data-m="share"' + (opt.inv ? '' : ' class="on"') + '>Share it</button><button role="radio" aria-checked="' + opt.inv + '" data-act="sendmode" data-m="invite"' + (opt.inv ? ' class="on"' : '') + '>Invite them</button></div>' +
    '<div class="ss-box"><span class="k">What they get</span><p>' + esc(words) + '</p>' +
    (opt.link ? '<div class="ss-card"><span class="ss-th" aria-hidden="true">' + ic(opt.inv ? 'userplus' : 'web') + '</span><span><b>' + esc(card) + '</b><i>Details, directions' + (o.day != null ? ', add to calendar' : '') + '</i></span></div>' : '') +
    (opt.ics ? '<div class="ss-card"><span class="ss-th" aria-hidden="true">' + ic('calplus') + '</span><span><b>' + esc(icsName(o)) + '</b><i>A calendar file: a tap adds it to theirs</i></span></div>' : '') + '</div>' +
    (opt.canLeave ? sw('leave', 'Say when we’re leaving', opt.leave) : '') + (o.day != null ? sw('ics', 'Add a calendar file', opt.ics) : '') + sw('link', 'A link to a details page', opt.link) +
    '<p class="ss-note">Only what’s in the box is sent, nothing from your calendars. They don’t need the app.</p>' +
    '<div class="row ss-b"><button class="btn gold grow" data-act="sendgo">' + ic('send') + 'Send</button><button class="btn glass" data-act="sendcopy">' + ic('copy') + 'Copy</button></div></section>';
};
const sendNow = copy => {
  const s = S.send, o = s && sendThing(s); if (!o) return;
  const opt = sendOpts(o, s), link = opt.link ? sendLink(o, opt) : '', text = sendWords(o, opt) + (link ? '\n' + link : ''), ics = opt.ics ? icsOf(o, link) : '';
  if (copy) { if (A?.copy) A.copy(text); else navigator.clipboard?.writeText(text).catch(() => {}); S.send = null; paintSheet(); toast('Copied'); return; }
  if (A) { if (ics && A.shareFile) A.shareFile(o.title, text, icsName(o), ics); else A.share(o.title, text); }
  else if (navigator.share) {
    const f = ics && typeof File === 'function' ? new File([ics], icsName(o), { type: 'text/calendar' }) : null;
    (f && navigator.canShare?.({ files: [f] }) ? navigator.share({ title: o.title, text, files: [f] }) : navigator.share({ title: o.title, text })).catch(() => {});
  } else navigator.clipboard?.writeText(text).then(() => toast('Copied')).catch(() => {});
  S.send = null; paintSheet();
};
const SEND_ACTS = {
  sendopen: b => { S.evMore = null; S.send = { k: b.dataset.k, id: b.dataset.id, d: b.dataset.d ? +b.dataset.d : null, m: b.dataset.m || 'share' }; paintSheet(); },
  sendmode: b => { if (!S.send) return; S.send.m = b.dataset.m; paintSheet(); },
  sendtog: b => { if (!S.send) return; const k = b.dataset.k; S.send[k] = S.send[k] === false; paintSheet(); },
  sendgo: () => sendNow(false),
  sendcopy: () => sendNow(true),
  sendclose: () => { S.send = null; paintSheet(); },
  evmore: b => { S.evMore = S.evMore === b.dataset.id ? null : b.dataset.id; paintSheet(); },
};
