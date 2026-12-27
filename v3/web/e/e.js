'use strict';
// The page a shared event opens. 3.0: the app's own look: its painting, the answer in a sentence, how you get in and how you get there, and
// the visit as a line. It reads the event from the link (after the #): when, where, the cost, when they're leaving (an invite). Add to your
// calendar makes a calendar file here, in the browser.
// Nothing is fetched and nothing is kept. Every value goes in as text, never as markup.
// 3.5: the same script for e/ and each painting's page under it (e/party/): its pictures are found beside this script, inside e/
(() => {
  const ZONE = 'America/New_York', $ = document.getElementById('page'), HERE = new URL('.', document.currentScript?.src || location.href);
  const ICON = {
    car: '<path d="M4.5 16.5v-4l1.9-4.6A2 2 0 0 1 8.3 6.6h7.4a2 2 0 0 1 1.9 1.3l1.9 4.6v4a1 1 0 0 1-1 1h-1.6v-1.5H7.1v1.5H5.5a1 1 0 0 1-1-1zM4.8 12.4h14.4M7.6 14.6h1M15.4 14.6h1"/>',
    go: '<path d="M20.5 3.5 3.8 10.2l7 3 3 7z"/>', web: '<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2M12 3.4c2.4 2.4 3.6 5.3 3.6 8.6s-1.2 6.2-3.6 8.6c-2.4-2.4-3.6-5.3-3.6-8.6S9.6 5.8 12 3.4z"/>',
    ticket: '<path d="M4 8.5a1.5 1.5 0 0 1 1.5-1.5h13A1.5 1.5 0 0 1 20 8.5v1.7a1.9 1.9 0 0 0 0 3.6v1.7a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 15.5v-1.7a1.9 1.9 0 0 0 0-3.6zM14 7v2M14 11v2M14 15v2"/>',
    star: '<path d="m12 3.7 2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z"/>', cal: '<rect x="3.8" y="5" width="16.4" height="15.2" rx="3"/><path d="M3.8 9.8h16.4M8 3.2v3.4M16 3.2v3.4M12 12.4v5M9.5 14.9h5"/>', info: '<circle cx="12" cy="12" r="8.6"/><path d="M12 11v5M12 8h.01"/>',
    mail: '<rect x="3.6" y="5.6" width="16.8" height="12.8" rx="2.6"/><path d="m4.4 7.4 7.6 6 7.6-6"/>', share: '<circle cx="17.4" cy="5.6" r="2.5"/><circle cx="6.6" cy="12" r="2.5"/><circle cx="17.4" cy="18.4" r="2.5"/><path d="m8.8 10.8 6.4-3.9M8.8 13.2l6.4 3.9"/>',
  };
  // each painting's own color, for the page under it (the app's ART, ui.js)
  const HUE = { storytime: [262, 0.04], shows: [324, 0.055], holiday: [205, 0.04], make: [245, 0.036], moving: [215, 0.042], family: [340, 0.042], sled: [237, 0.045], drive: [285, 0.06], museum: [200, 0.038], train: [352, 0.034], party: [292, 0.062], horse: [225, 0.036], nature: [178, 0.04], trip: [278, 0.044], shop: [276, 0.05], play: [356, 0.044], park: [238, 0.042], sky: [240, .042], eve: [294, .045], dark: [272, .05] };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const icon = k => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'ic'); s.innerHTML = ICON[k]; return s; };
  const lost = () => { $.replaceChildren(el('h1', 'lost-h', 'This link is missing its details'), el('p', 'lost', 'Ask whoever sent it to send it again. Everything this page shows comes inside the link itself.')); };
  // the link: base64url JSON after the #
  let d;
  try {
    const h = location.hash.slice(1); if (!h) { lost(); return; }
    const b = atob(h.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((h.length + 3) % 4));
    d = JSON.parse(new TextDecoder().decode(Uint8Array.from(b, c => c.charCodeAt(0))));
    if (!d || typeof d.t !== 'string' || !d.t.trim()) { lost(); return; }
  } catch { lost(); return; }
  const str = v => (typeof v === 'string' ? v.slice(0, 300) : ''), num = v => (typeof v === 'number' && isFinite(v) ? v : null);
  const T = str(d.t).slice(0, 160), inv = d.m === 'i', b = num(d.b), f = num(d.f), allDay = d.a === 1, l = num(d.l), y = num(d.y), h24 = d.h === 1;
  const url = /^https:\/\/[^\s"<>]+$/.test(str(d.u)) ? str(d.u) : '', where = str(d.w), near = str(d.n), addr = str(d.d), cost = str(d.c), ages = str(d.g), tip = str(d.x);
  // times, in Lexington's time (where the event is)
  const fmt = (ms, o) => new Intl.DateTimeFormat('en-US', { timeZone: ZONE, ...o }).format(new Date(ms));
  const hm = ms => fmt(ms, h24 ? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } : { hour: 'numeric', minute: '2-digit' }).replace(':00', h24 ? ':00' : '');
  const dayKey = ms => fmt(ms, { year: 'numeric', month: '2-digit', day: '2-digit' });
  const rel = ms => { const t = dayKey(Date.now()), d1 = dayKey(Date.now() + 86400000); const k = dayKey(ms), late = !allDay && Number(fmt(ms, { hour: 'numeric', hourCycle: 'h23' })) >= 17; return k === t ? (late ? 'Tonight' : 'Today') : k === d1 ? 'Tomorrow' : ''; };
  const span = (a, z) => { const x = hm(a), w = hm(z); if (h24) return x + ' – ' + w; const pa = / (AM|PM)$/.exec(x)?.[1], pz = / (AM|PM)$/.exec(w)?.[1]; return (pa && pa === pz ? x.replace(/ (AM|PM)$/, '') : x) + ' – ' + w; };
  const cap = s => s.replace(/^./, c => c.toUpperCase()), dot = s => (/[.!?]$/.test(s) ? s : s + '.');
  // the painting at the top: the event's own (p, since 3.0), or the farm's sky at that hour
  const hour = b != null && !allDay ? Number(fmt(b, { hour: 'numeric', hourCycle: 'h23' })) : 12, p = str(d.p), art = HUE[p] && !/^(sky|eve|dark)$/.test(p) ? p : '';
  const sky = hour < 8 ? 'dawn-cloudy' : hour < 16 ? 'day-cloudy' : hour < 18 ? 'dusk-cloudy' : 'night-cloudy', [hh, cc] = HUE[art || (hour < 8 || (hour >= 16 && hour < 18) ? 'eve' : hour < 16 ? 'sky' : 'dark')];
  document.documentElement.style.setProperty('--h', hh); document.documentElement.style.setProperty('--c', cc);
  // THE PAGE
  const top = el('div', 'top' + (art ? ' a-' + art : '')), img = el('img'); img.src = new URL((art ? 'art/' + art : 'sky/' + sky) + '.webp', HERE).href; img.alt = ''; img.decoding = 'async'; top.append(img, el('i', 'fade'));
  const body = el('div', 'body'), k = el('p', 'k'); k.append(icon(inv ? 'mail' : 'share'), document.createTextNode(inv ? 'You’re invited' : 'Shared with you')); body.append(k, el('h1', null, T));
  const say = el('p', 'say');
  if (b != null) say.append(el('b', null, [rel(b), fmt(b, { weekday: 'long', month: 'long', day: 'numeric' }) + (allDay ? '' : ', ' + (f != null ? span(b, f).replace(' – ', ' to ') : hm(b)))].filter(Boolean).join(', ') + '.'));
  if (inv) say.append(document.createTextNode((b != null ? ' ' : '') + 'Want to come with us?')); if (say.childNodes.length) body.append(say);
  const two = el('div', 'two'), pill = (k, w, s, href) => { const a = el('a', 'pill'); a.append(icon(k), el('b', null, w)); if (s) a.append(el('span', null, s)); a.href = href; a.rel = 'noopener noreferrer'; a.target = '_blank'; two.append(a); };
  const paid = cost && !/^free$/i.test(cost); if (url) pill(paid ? 'ticket' : 'web', paid ? 'Tickets' : 'Its page', paid ? /\$\s?\d+(\.\d\d)?/.exec(cost)?.[0] ?? '' : '', url);
  if (addr || where) pill('go', 'Directions', '', 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(addr || where));
  if (two.childElementCount) body.append(two);
  // the visit, on its line
  const ol = el('ol', 'th'), stop = (t, t2, ic0, h, words, on) => { const li = el('li', on ? 'on' : ''), tm = el('div', 't'); tm.append(el('b', null, t)); if (t2) tm.append(el('span', null, t2)); const w = el('div', 'w'); w.append(el(on ? 'h2' : 'h3', null, h)); for (const x of words.filter(Boolean)) w.append(el('p', null, x)); li.append(tm, icon(ic0), w); ol.append(li); };
  const short = ms => hm(ms).replace(/ [AP]M$/, ''), at0 = ms => (s => (s.includes(':') ? s : s + ':00'))(short(ms)), road = b != null && l != null ? Math.round(((y ?? b) - l) / 60000) : 0;
  if (inv && l != null) stop(at0(l), '', 'car', 'We’re leaving', [road >= 5 ? 'There by ' + hm(y ?? b) + '.' : ''], false);
  // the place's name is the stop's own; under it only what the name doesn't say
  const bare = s => { let x = s.replace(/,?\s*Lexington,\s*KY,?\s*\d{5}$/i, '').trim(); while (where && x.toLowerCase().startsWith(where.toLowerCase() + ',')) x = x.slice(where.length + 1).trim(); return x.toLowerCase() === where.toLowerCase() ? '' : x; };
  const pl = [near ? 'At the ' + near.replace(/^the /i, '') : '', addr ? bare(addr) : ''].filter(Boolean).join(', '), forWho = !ages ? '' : /\d/.test(ages) ? cap(/^ages?\b/i.test(ages) ? ages : 'ages ' + ages) : 'For ' + ages.toLowerCase().replace(/, ([^,]*)$/, ' and $1');
  if (b != null || pl || where || ages || tip || cost) stop(b == null ? '' : allDay ? 'Any' : at0(b), b == null ? '' : allDay ? 'time' : f != null ? 'to ' + short(f) : '', 'star', where || T, [pl ? dot(pl) : '', [forWho, cost ? (paid ? cap(cost) : 'Free') : '', d.r === 1 ? 'A drive-through' : ''].filter(Boolean).map(dot).join(' '), tip ? dot(tip) : ''], true);
  if (ol.childElementCount) body.append(ol);
  // Add to calendar: a calendar file, made here; and Google Calendar for phones whose calendar won't open one
  const btns = el('div', 'bar');
  if (b != null) {
    const z = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''), d8 = ms => dayKey(ms).replace(/(\d+)\/(\d+)\/(\d+)/, '$3$1$2');
    const esc = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
    const end = f ?? b + 3600000, loc = [where, addr].filter(Boolean).join(', ');
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lexington Family Events//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT', 'UID:' + b + '-' + T.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) + '@family-events', 'DTSTAMP:' + z(Date.now()),
      ...(allDay ? ['DTSTART;VALUE=DATE:' + d8(b), 'DTEND;VALUE=DATE:' + d8(b + 86400000)] : ['DTSTART:' + z(b), 'DTEND:' + z(end)]), 'SUMMARY:' + esc(T), ...(loc ? ['LOCATION:' + esc(loc)] : []), 'DESCRIPTION:' + esc([cost ? 'Cost: ' + cost : '', tip, url].filter(Boolean).join('\n')), ...(url ? ['URL:' + url] : []), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n') + '\r\n';
    const a = el('a', 'main'); a.append(icon('cal'), document.createTextNode('Add to your calendar')); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = (T.split(/\s+(?:at|in|on|with)\s+/i)[0].replace(/[^\p{L}\p{N} ]+/gu, ' ').trim().slice(0, 40) || 'Event') + '.ics';
    btns.append(a);
    const g = el('a', 'link', 'Or to Google Calendar'); g.href = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(T) + '&dates=' + (allDay ? d8(b) + '/' + d8(b + 86400000) : z(b) + '/' + z(end)) + '&location=' + encodeURIComponent(loc) + '&details=' + encodeURIComponent([cost, tip, url].filter(Boolean).join('\n')); g.rel = 'noopener'; g.target = '_blank';
    btns.append(g);
  }
  const fine = el('p', 'fine'); fine.append(icon('info'), el('span', null, 'This is a page, not an app. Nothing to install, and it doesn’t know who opened it: everything on it came inside the link.'));
  body.append(fine, btns);
  document.title = T + ', from Family Events';
  $.replaceChildren(top, body);
})();
