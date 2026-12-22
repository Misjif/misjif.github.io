'use strict';
// The page a shared event opens (2.1). It reads the event from the link (after the #) and shows it: when, where, the cost, when they're
// leaving (an invite), Add to calendar (a calendar file made here, in the browser), Directions and the event's own page.
// Nothing is fetched and nothing is kept. Every value goes in as text, never as markup
(() => {
  const ZONE = 'America/New_York', $ = document.getElementById('page');
  const ICON = {
    car: '<path d="M5.2 16.6v-4.4l1.7-4.5A2 2 0 0 1 8.8 6.4h6.4a2 2 0 0 1 1.9 1.3l1.7 4.5v4.4"/><path d="M4 12.2h16v4.4H4zM6 16.6v2.2M18 16.6v2.2"/>',
    pin: '<path d="M12 21s-6.6-6.1-6.6-11.1a6.6 6.6 0 0 1 13.2 0C18.6 14.9 12 21 12 21z"/><circle cx="12" cy="9.9" r="2.4"/>',
    cal: '<rect x="3.6" y="5" width="16.8" height="15.4" rx="2.6"/><path d="M3.6 9.8h16.8M8 3.2v3.6M16 3.2v3.6M12 12.6v5M9.5 15.1h5"/>',
    web: '<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2M12 3.4c2.4 2.4 3.6 5.3 3.6 8.6s-1.2 6.2-3.6 8.6c-2.4-2.4-3.6-5.3-3.6-8.6S9.6 5.8 12 3.4z"/>',
    user: '<circle cx="9.4" cy="8.4" r="3.6"/><path d="M3.4 19.8c.6-3.5 3-5.6 6-5.6s5.4 2.1 6 5.6M18.6 8.2v6.2M15.5 11.3h6.2"/>',
    share: '<circle cx="17.4" cy="5.6" r="2.5"/><circle cx="6.6" cy="12" r="2.5"/><circle cx="17.4" cy="18.4" r="2.5"/><path d="m8.8 10.8 6.4-3.9M8.8 13.2l6.4 3.9"/>',
  };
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
  // the painting at the top: the sky at the event's time of day, from the app's own pictures
  const hour = b != null && !allDay ? Number(fmt(b, { hour: 'numeric', hourCycle: 'h23' })) : 12;
  const sky = hour < 8 ? 'dawn-clear' : hour < 16 ? 'day-clear' : hour < 18 ? 'dusk-clear' : 'night-clear';
  // THE PAGE
  const top = el('div', 'top'), img = el('img'); img.src = '../sky/' + sky + '.webp'; img.alt = ''; img.decoding = 'async'; top.append(img);
  const chip = el('span', 'chip'); chip.append(icon(inv ? 'user' : 'share'), document.createTextNode(inv ? 'You’re invited' : 'Shared with you')); top.append(chip);
  const body = el('div', 'body');
  body.append(el('h1', null, T));
  if (b != null) body.append(el('p', 'when', [rel(b), fmt(b, { weekday: 'short', month: 'short', day: 'numeric' })].filter(Boolean).join(', ') + (allDay ? ' · All day' : f != null ? ' · ' + span(b, f) : ' · ' + hm(b))));
  if (inv && l != null) { const c = el('div', 'leave'); c.append(icon('car')); const s = el('span'); const bb = el('b', null, 'We’re leaving at ' + hm(l) + ','); s.append(bb, document.createTextNode(' there about ' + hm(y ?? b ?? l))); c.append(s); body.append(c); }
  const rows = el('div', 'rows'), row = (k, v, s) => { const r = el('div', 'row'); r.append(el('span', 'k', k), el('b', null, v)); if (s) r.append(el('span', 's', s)); rows.append(r); };
  if (where || addr) row('Where', where || addr, [addr && where ? addr.replace(/, Lexington, KY \d{5}$/, '') : '', near ? 'at the ' + near.replace(/^the /i, '') : ''].filter(Boolean).join(', '));
  if (cost) row('Cost', /^free$/i.test(cost) ? 'Free' : cost, d.r === 1 ? 'It’s a drive-through.' : '');
  if (ages) row('Ages', ages);
  if (tip) row('Good to know', tip);
  body.append(rows);
  // Add to calendar: a calendar file, made here; and Google Calendar for phones whose calendar won't open one
  const btns = el('div', 'btns');
  if (b != null) {
    const z = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''), d8 = ms => dayKey(ms).replace(/(\d+)\/(\d+)\/(\d+)/, '$3$1$2');
    const esc = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
    const end = f ?? b + 3600000, loc = [where, addr].filter(Boolean).join(', ');
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lexington Family Events//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT', 'UID:' + b + '-' + T.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) + '@family-events', 'DTSTAMP:' + z(Date.now()),
      ...(allDay ? ['DTSTART;VALUE=DATE:' + d8(b), 'DTEND;VALUE=DATE:' + d8(b + 86400000)] : ['DTSTART:' + z(b), 'DTEND:' + z(end)]), 'SUMMARY:' + esc(T), ...(loc ? ['LOCATION:' + esc(loc)] : []), 'DESCRIPTION:' + esc([cost ? 'Cost: ' + cost : '', tip, url].filter(Boolean).join('\n')), ...(url ? ['URL:' + url] : []), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n') + '\r\n';
    const a = el('a', 'main'); a.append(icon('cal'), document.createTextNode('Add to calendar')); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = (T.split(/\s+(?:at|in|on|with)\s+/i)[0].replace(/[^\p{L}\p{N} ]+/gu, ' ').trim().slice(0, 40) || 'Event') + '.ics';
    btns.append(a);
    const g = el('a', 'small', 'Or add it to Google Calendar'); g.href = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(T) + '&dates=' + (allDay ? d8(b) + '/' + d8(b + 86400000) : z(b) + '/' + z(end)) + '&location=' + encodeURIComponent(loc) + '&details=' + encodeURIComponent([cost, tip, url].filter(Boolean).join('\n')); g.rel = 'noopener'; g.target = '_blank';
    btns.append(g);
  }
  const two = el('div', 'two');
  if (addr || where) { const m = el('a', 'glass'); m.append(icon('pin'), document.createTextNode('Directions')); m.href = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(addr || where); m.rel = 'noopener'; m.target = '_blank'; two.append(m); }
  if (url) { const p = el('a', 'glass'); p.append(icon('web'), document.createTextNode('Event’s page')); p.href = url; p.rel = 'noopener noreferrer'; p.target = '_blank'; two.append(p); }
  if (two.childElementCount) btns.append(two);
  body.append(btns, el('p', 'fine', 'Sent with Family Events. Nothing is stored anywhere: what’s on this page is all inside the link.'));
  document.title = T + ' · Family Events';
  $.replaceChildren(top, body);
})();
