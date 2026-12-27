'use strict';
// Lexington Family Events 2.6: HIS OWN EVENT SOURCES, read the way event sites publish their events, with no code for any one site:
// a calendar feed (iCalendar: .ics and webcal links, Google and Outlook calendars, with their repeats), the event data in a page
// (schema.org's Event, which most event pages publish for search engines), and the feeds of common event systems: The Events
// Calendar (WordPress), Squarespace and Localist. A link he pastes is read once to find the best of these; the source then keeps
// that address and kind, and is read on every refresh, six weeks ahead.
// And ONE EVENT FROM TWO SOURCES (twins): the same start, the same place and a word in common in the titles make one event.
// Pure: no page, no phone. Its parts join D (data.js), so the screens and the tests reach them the same way.
(function (root) {
const D = root.D, ZONE = D.ZONE, DAY = D.DAY, AHEAD = D.AHEAD;

// TIME ZONES: a wall-clock time in any zone, as a moment (D.msOf is Lexington's own)
const ZF = new Map();
const zoneOk = z => { if (!z) return false; if (ZF.has(z)) return !!ZF.get(z); let f = null; try { f = new Intl.DateTimeFormat('en-US', { timeZone: z, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }); } catch { } ZF.set(z, f); return !!f; };
const offsetIn = (z, ms) => { const p = {}; for (const { type, value } of ZF.get(z).formatToParts(new Date(ms))) p[type] = +value; return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute) - Math.floor(ms / 60000) * 60000) / 60000); };
const msIn = (z, day, minute) => { const guess = day * DAY + minute * 60000; if (z === 'UTC' || !zoneOk(z)) return z === 'UTC' ? guess : D.msOf(day, minute); const t = guess - offsetIn(z, guess) * 60000, again = guess - offsetIn(z, t) * 60000; return again !== t ? again : t; };
const at = ms => ({ day: D.dayOf(ms), min: D.clockOf(ms), ms });   // a moment, in Lexington's days and minutes
// the zone a feed names: IANA ("America/New_York", also inside longer ids), Windows' ("Eastern Standard Time"), or Lexington's
const WINZ = { 'eastern standard time': 'America/New_York', 'eastern daylight time': 'America/New_York', 'us eastern standard time': 'America/Indiana/Indianapolis', 'central standard time': 'America/Chicago', 'central daylight time': 'America/Chicago',
  'mountain standard time': 'America/Denver', 'us mountain standard time': 'America/Phoenix', 'pacific standard time': 'America/Los_Angeles', utc: 'UTC', gmt: 'UTC', 'coordinated universal time': 'UTC', 'greenwich standard time': 'UTC' };
const zoneOf = (tzid, fallback = ZONE) => {
  const z = String(tzid ?? '').replace(/^"|"$/g, '').trim(); if (!z) return fallback;
  if (WINZ[z.toLowerCase()]) return WINZ[z.toLowerCase()];
  const m = /([A-Z][A-Za-z_]+(?:\/[A-Za-z_+-]+){1,2})$/.exec(z); if (m && zoneOk(m[1])) return m[1];   // "/mozilla.org/20050126_1/America/New_York"
  if (zoneOk(z)) return z;
  return /eastern/i.test(z) ? 'America/New_York' : /central/i.test(z) ? 'America/Chicago' : fallback;
};

// WORDS
const hash36 = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const clean = s => D.plain(D.plain(s ?? ''));   // twice: some sites send their titles' entities twice ("&amp;#8217;")
const textOf = s => { let t = String(s ?? ''); if (/&lt;\/?[a-z]/i.test(t)) t = t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&');
  return (/<[a-z][\s\S]*>/i.test(t) ? D.paras(t) : t.split(/\n+/).map(D.plain).filter(Boolean).join('\n')).slice(0, 1200); };
const https = (u, base) => { try { const x = new URL(String(u ?? '').trim(), base); return x.protocol === 'https:' ? x.href : ''; } catch { return ''; } };
const hostOf = u => { try { return new URL(u).hostname.toLowerCase().replace(/^www\./, ''); } catch { return ''; } };
const geoPt = (a, b) => { const x = +a, y = +b; return isFinite(x) && isFinite(y) && x > 33 && x < 43 && y > -92 && y < -78 ? [x, y] : null; };   // only near Kentucky (a site's default spot is often New York)
const townOf = s => { const m = /(?:^|,)\s*([A-Za-z][A-Za-z .'-]{1,40}?),?\s+(?:KY|Kentucky|OH|Ohio|IN|Indiana|TN|Tennessee|WV)\b/.exec(String(s ?? '')); return m ? m[1].trim() : ''; };
// a place as one line of words ("Explorium of Lexington, 440 W Short St, Lexington, KY 40507, USA"): its name and its address
const placeOf = s => {
  const seg = clean(s).replace(/,?\s*(United States( of America)?|USA|US)$/i, '').split(/\s*,\s*/).filter(Boolean);
  if (!seg.length) return { place: '', addr: '' };
  if (seg.length === 1) return { place: seg[0].slice(0, 80), addr: /^\d/.test(seg[0]) ? seg[0] : '' };
  return /^\d/.test(seg[0]) ? { place: seg[0].slice(0, 80), addr: seg.join(', ') } : { place: seg[0].slice(0, 80), addr: seg.slice(1).join(', ') };
};
const ONLINE = /^(online|virtual|zoom|webinar|livestream|live stream|facebook live|youtube)\b|^https?:\/\//i;

// WHO IT'S FOR. Events for grown-ups only never come in; a source can also keep only what says it's for kids or families
const ADULT = /\badults? only\b|\b(18|21) ?\+|\b(18|21) and (over|up|older)\b|\bages? (18|21)\b|\bfor adults\b|\b(bar|pub) crawl\b|\bhappy hour\b|\bwine (tasting|walk|dinner|night)\b|\bbeer (tasting|fest|garden)\b|\bspeed dating\b|\bburlesque\b|\bdate night\b(?!.*\b(kid|child|sitter))/i;
const FAMILY = /\b(kids?|child(ren)?|children.s|famil(y|ies)|toddlers?|bab(y|ies)|infants?|pre-?k|preschool(ers)?|tweens?|youth|all ages|story ?time|elementary|grades? ?\d|homeschool(ers)?|little ones?|tots?|parents?|sensory|junior|jr\.?|camp|puppets?|santa|teens?|ages? \d)\b/i;
const TOTS = /bab(y|ies)|toddler|infant|\btots?\b|lapsit|\b0 ?(to|-|–) ?\d|under ?[2-5]\b|[2-5] and under/i;
const freeOf = (cost, title, text) => /^\s*(free|\$?0(\.00)?)\s*$/i.test(cost ?? '') || /\bfree\b/i.test(title ?? '') && !/\$\s?\d/.test(cost ?? '') || /\b(admission is free|free admission|free and open to|free event|free for (all|everyone|kids|families)|no cost|at no charge)\b/i.test(text ?? '');

// ONE OCCURRENCE: a start and an end (Lexington's days and minutes), as { day, start, end, last }: all day is start -1; several days
// end on `last`, with the same hours each day; one that ends after midnight is one evening
const spanOf = (a, b) => {
  if (!a) return null;
  if (a.min < 0 || (a.min === 0 && (!b || b.min <= 0 || b.min >= 1435))) return { day: a.day, start: -1, end: -1, last: Math.max(a.day, !b ? a.day : b.min === 0 && b.day > a.day ? b.day - 1 : b.day) };   // midnight to midnight is all day
  if (b && b.min < 0 && b.day > a.day) return { day: a.day, start: a.min, end: -1, last: b.day };   // a start time and an end date alone (a festival): its days, no end time
  if (!b || !(b.ms > a.ms)) return { day: a.day, start: a.min, end: -1, last: a.day };
  if (b.day === a.day) return { day: a.day, start: a.min, end: b.min, last: a.day };
  if (b.ms - a.ms < 20 * 3600000) return { day: a.day, start: a.min, end: -1, last: a.day };
  return { day: a.day, start: a.min, end: b.min > a.min ? b.min : -1, last: b.min === 0 ? b.day - 1 : b.day };
};
// an ISO date and time as a page writes it: with its offset ("…T10:00:00-05:00", "…Z"), or none (Lexington's time), or a date alone
const isoWhen = s => {
  s = String(s ?? '').trim();
  let m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s); if (m) return { day: D.dayAt(+m[1], +m[2], +m[3]), min: -1 };
  m = /^(\d{4})-(\d\d)-(\d\d)[T ](\d\d):(\d\d)(?::\d\d(?:\.\d+)?)?\s*(Z|[+-]\d\d:?\d\d)?$/i.exec(s); if (!m) return null;
  const day = D.dayAt(+m[1], +m[2], +m[3]), min = +m[4] * 60 + +m[5], o = m[6];
  return at(o ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) - (/z/i.test(o) ? 0 : (o[0] === '-' ? -1 : 1) * (+o.slice(1, 3) * 60 + +o.slice(-2)) * 60000) : D.msOf(day, min));
};

// iCALENDAR (RFC 5545): unfold the lines, read each property with its parameters, keep the calendar's name and zone and its events
const icsLines = text => String(text).replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n');
const icsProp = line => {
  let i = 0, q = false; for (; i < line.length; i++) { const c = line[i]; if (c === '"') q = !q; else if (c === ':' && !q) break; }
  const parts = line.slice(0, i).split(';'), params = {};
  for (const p of parts.slice(1)) { const k = p.indexOf('='); if (k > 0) params[p.slice(0, k).toUpperCase()] = p.slice(k + 1).replace(/^"|"$/g, ''); }
  return { name: parts[0].toUpperCase(), params, value: line.slice(i + 1) };
};
const icsText = v => String(v ?? '').replace(/\\([nN,;\\])/g, (_, c) => (c === 'n' || c === 'N' ? '\n' : c));
const icsParse = text => {
  const cal = { name: '', zone: '', events: [] }, depth = []; let ev = null;
  for (const line of icsLines(text)) {
    if (!line.trim()) continue;
    const p = icsProp(line);
    if (p.name === 'BEGIN') { depth.push(p.value.trim().toUpperCase()); if (depth.at(-1) === 'VEVENT') ev = {}; continue; }
    if (p.name === 'END') { if (depth.pop() === 'VEVENT' && ev) { cal.events.push(ev); ev = null; } continue; }
    if (ev && depth.at(-1) === 'VEVENT') { (ev[p.name] ??= []).push(p); continue; }   // what's inside an alarm stays out
    if (depth.length === 1 && p.name === 'X-WR-CALNAME') cal.name = icsText(p.value).trim();
    if (depth.length === 1 && p.name === 'X-WR-TIMEZONE') cal.zone = p.value.trim();
  }
  return cal;
};
// a DATE or DATE-TIME as the feed wrote it: the day and minute in its own zone (UTC for "Z"), or a date
const icsWhen = (p, czone) => {
  const v = String(p?.value ?? '').trim(), m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?$/i.exec(v); if (!m) return null;
  const day = D.dayAt(+m[1], +m[2], +m[3]);
  if (!m[4] || /^DATE$/i.test(p.params?.VALUE ?? '')) return { day, min: -1, zone: null, date: true };
  return { day, min: +m[4] * 60 + +m[5], zone: m[7] ? 'UTC' : zoneOf(p.params?.TZID, czone) };
};
const durOf = s => { const m = /^([+-])?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(String(s ?? '').trim()); return m ? ((+m[2] || 0) * 10080 + (+m[3] || 0) * 1440 + (+m[4] || 0) * 60 + (+m[5] || 0)) * (m[1] === '-' ? -1 : 1) : null; };   // minutes
// REPEATS (RRULE): the days a rule gives, in its own zone's days, from its first day through `last` (and UNTIL); COUNT counts from the
// first. Daily, weekly, monthly and yearly, with INTERVAL, BYDAY (with "2SA" or "-1FR"), BYMONTHDAY, BYMONTH and BYSETPOS
const WD = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const ruleOf = v => { const o = {}; for (const kv of String(v ?? '').split(';')) { const k = kv.indexOf('='); if (k > 0) o[kv.slice(0, k).trim().toUpperCase()] = kv.slice(k + 1).trim().toUpperCase(); } return o; };
const monthDays = (y, m) => { const a = D.dayAt(y, m, 1); return [a, D.dayAt(m === 12 ? y + 1 : y, m === 12 ? 1 : m + 1, 1) - 1]; };
const ruleDays = (rule, first, last, untilDay = Infinity) => {
  const freq = rule.FREQ, n = Math.max(1, +rule.INTERVAL || 1), count = +rule.COUNT || Infinity, stop = Math.min(last, untilDay, first + 366 * 30), out = [];
  if (!['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].includes(freq) || rule.BYWEEKNO || rule.BYYEARDAY || rule.BYHOUR || rule.BYMINUTE) return [first];
  const byday = rule.BYDAY ? rule.BYDAY.split(',').map(s => /^([+-]?\d{1,2})?(SU|MO|TU|WE|TH|FR|SA)$/.exec(s.trim())).filter(Boolean).map(m => ({ k: m[1] ? +m[1] : 0, wd: WD.indexOf(m[2]) })) : null;
  const bymd = rule.BYMONTHDAY ? rule.BYMONTHDAY.split(',').map(Number).filter(x => x && Math.abs(x) <= 31) : null, bymo = rule.BYMONTH ? rule.BYMONTH.split(',').map(Number).filter(x => x >= 1 && x <= 12) : null;
  const pos = rule.BYSETPOS ? rule.BYSETPOS.split(',').map(Number).filter(Boolean) : null, P0 = D.partsOf(first), wkst = Math.max(0, WD.indexOf(rule.WKST || 'MO'));
  const take = d => { if (d < first || d > stop || out.length >= count) return; out.push(d); };
  // the days of one month or year that a rule's BY parts pick (before BYSETPOS)
  const pick = (a, b, scope) => {
    const L = [], P = D.partsOf(a);
    for (let d = a; d <= b; d++) {
      const p = D.partsOf(d);
      if (bymo && !bymo.includes(p.month)) continue;
      if (bymd) { const [, me] = monthDays(p.year, p.month), from = me - d + 1; if (!bymd.some(x => (x > 0 ? x === p.n : -x === from))) continue; }
      if (byday) {
        const [s0, e0] = scope === 'year' && !bymo ? [D.dayAt(P.year, 1, 1), D.dayAt(P.year, 12, 31)] : monthDays(p.year, p.month);
        if (!byday.some(x => x.wd === p.weekday && (!x.k || (x.k > 0 ? Math.floor((d - s0) / 7) + 1 === x.k : Math.floor((e0 - d) / 7) + 1 === -x.k)))) continue;
      } else if (!bymd && (scope === 'month' ? p.n !== P0.n : p.n !== P0.n || (!bymo && p.month !== P0.month))) continue;
      L.push(d);
    }
    return pos ? pos.map(x => L.at(x > 0 ? x - 1 : x)).filter(x => x != null).sort((x, y) => x - y) : L;
  };
  if (freq === 'DAILY') { for (let d = first; d <= stop && out.length < count; d += n) { const p = D.partsOf(d); if ((!bymo || bymo.includes(p.month)) && (!bymd || bymd.includes(p.n)) && (!byday || byday.some(x => x.wd === p.weekday))) take(d); } }
  else if (freq === 'WEEKLY') {
    const days = byday ? [...new Set(byday.map(x => x.wd))] : [P0.weekday], w0 = first - ((P0.weekday - wkst + 7) % 7);
    for (let w = w0; w <= stop && out.length < count; w += 7 * n) for (let i = 0; i < 7; i++) { const d = w + i; if (days.includes(D.partsOf(d).weekday) && (!bymo || bymo.includes(D.partsOf(d).month))) take(d); }
  } else if (freq === 'MONTHLY') {
    for (let y = P0.year, m = P0.month; ; m += n) { while (m > 12) { m -= 12; y++; } const [a, b] = monthDays(y, m); if (a > stop || out.length >= count) break; for (const d of pick(a, b, 'month')) take(d); }
  } else {
    for (let y = P0.year; ; y += n) { const a = D.dayAt(y, 1, 1); if (a > stop || out.length >= count) break; for (const d of pick(a, D.dayAt(y, 12, 31), 'year')) take(d); }
  }
  return out;
};
// a feed's events between two days (Lexington's): each event once a day it happens, its repeats worked out, its exceptions and moved
// dates (RECURRENCE-ID) applied, cancelled ones left out
const icsItems = (text, from, to) => {
  if (!/BEGIN:VCALENDAR/i.test(String(text).slice(0, 4000))) throw new Error('calendar form');
  const cal = icsParse(text), cz = zoneOf(cal.zone, ZONE), first = p => p?.[0], val = (ev, k) => String(first(ev[k])?.value ?? '').trim();
  const keyOfWhen = w => (w.date ? 'd' + w.day : 'm' + msIn(w.zone, w.day, w.min)), moved = new Map(), items = [];
  for (const ev of cal.events) { const r = first(ev['RECURRENCE-ID']), w = r && icsWhen(r, cz); if (w) { const u = val(ev, 'UID'); (moved.get(u) ?? moved.set(u, new Set()).get(u)).add(keyOfWhen(w)).add('d' + w.day); } }
  for (const ev of cal.events) {
    const s = icsWhen(first(ev.DTSTART), cz); if (!s || /^CANCEL/i.test(val(ev, 'STATUS'))) continue;
    const e = icsWhen(first(ev.DTEND), cz), uid = val(ev, 'UID'), own = !first(ev['RECURRENCE-ID']);
    const len = e ? (s.date ? (e.day - s.day) * 1440 : (msIn(e.zone ?? s.zone, e.day, Math.max(0, e.min)) - msIn(s.zone, s.day, s.min)) / 60000) : durOf(val(ev, 'DURATION')) ?? (s.date ? 1440 : 0);
    let days = [s.day];
    const rr = own && first(ev.RRULE) ? ruleOf(first(ev.RRULE).value) : null;
    if (rr) { const u = rr.UNTIL ? icsWhen({ value: rr.UNTIL, params: {} }, cz) : null, uday = !u ? Infinity : u.date || u.zone !== 'UTC' ? u.day : at(msIn('UTC', u.day, u.min)).day; days = ruleDays(rr, s.day, to + 2, uday); }
    const extra = []; for (const p of ev.RDATE ?? []) for (const v of p.value.split(',')) { const w = icsWhen({ value: v, params: p.params }, cz); if (w) extra.push(w); }
    const ex = new Set(); for (const p of ev.EXDATE ?? []) for (const v of p.value.split(',')) { const w = icsWhen({ value: v.trim(), params: p.params }, cz); if (w) { ex.add(keyOfWhen(w)); if (w.date) ex.add('d' + w.day); } }
    const skip = own ? moved.get(uid) ?? new Set() : new Set(), starts = [];
    for (const w of [...days.map(d => ({ ...s, day: d })), ...extra]) {
      if (w.day > to + 2) continue;
      const k = s.date || w.date ? 'd' + w.day : 'm' + msIn(w.zone, w.day, w.min); if (ex.has(k) || ex.has('d' + w.day) || skip.has(k) || skip.has('d' + w.day)) continue;
      if (s.date || w.date) { const n = Math.max(1, Math.round(len / 1440)); if (w.day + n - 1 >= from && w.day <= to) starts.push({ day: w.day, start: -1, end: -1, last: w.day + n - 1 }); continue; }
      const a = at(msIn(w.zone, w.day, w.min)), sp = spanOf(a, len > 0 ? at(a.ms + len * 60000) : null);
      if (sp && sp.last >= from && sp.day <= to) starts.push(sp);
    }
    if (!starts.length) continue;
    const L = placeOf(icsText(val(ev, 'LOCATION'))), geo = /^(-?\d+(?:\.\d+)?)[;,]\s*(-?\d+(?:\.\d+)?)$/.exec(val(ev, 'GEO')), text = textOf(icsText(val(ev, 'DESCRIPTION'))), cats = (ev.CATEGORIES ?? []).flatMap(p => icsText(p.value).split(',')).map(clean).filter(Boolean);
    items.push({ uid: uid || hash36(val(ev, 'SUMMARY') + s.day), title: clean(icsText(val(ev, 'SUMMARY'))), text, url: https(val(ev, 'URL')), place: L.place, addr: L.addr, town: townOf(L.addr), geo: geo ? geoPt(geo[1], geo[2]) : null,
      cost: '', cats, online: ONLINE.test(L.place) && !/\d/.test(L.addr), starts });
  }
  return { items, name: cal.name };
};

// THE EVENT DATA IN A PAGE (schema.org, JSON-LD): every Event in it, also inside @graph, lists (ItemList) and series (subEvent)
const attr = (tag, k) => { const m = new RegExp('\\b' + k + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i').exec(tag); return m ? (m[1] ?? m[2] ?? m[3] ?? '').replace(/&amp;/g, '&') : ''; };
const types = x => [].concat(x?.['@type'] ?? []).map(t => String(t).replace(/^https?:\/\/schema\.org\//i, '')).join(' ');
const isEvent = x => /(^|\s)(\w*Event|Festival|EventSeries)(\s|$)/.test(types(x));
const ldFind = html => {
  const out = [], seen = new Set();
  const walk = (x, d = 0) => {
    if (!x || typeof x !== 'object' || d > 8 || seen.has(x)) return; seen.add(x);
    if (Array.isArray(x)) { for (const y of x.slice(0, 400)) walk(y, d + 1); return; }
    if (isEvent(x)) out.push(x);
    for (const k of ['@graph', 'itemListElement', 'item', 'subEvent', 'subEvents', 'event', 'events', 'mainEntity', 'hasPart']) if (x[k]) walk(x[k], d + 1);
  };
  for (const m of String(html).matchAll(/<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) {
    const s = m[1].trim().replace(/^<!\[CDATA\[|\]\]>$/g, '').replace(/^<!--|-->$/g, '').trim();
    let j = null; try { j = JSON.parse(s); } catch { try { j = JSON.parse(s.replace(/[\u0000-\u001f]+/g, ' ').replace(/,\s*([}\]])/g, '$1')); } catch { continue; } }
    walk(j);
  }
  return out;
};
const ldPlace = loc => {
  const o = { place: '', addr: '', town: '', geo: null, online: false, real: false };
  for (const x of [].concat(loc ?? [])) {
    if (typeof x === 'string') { const p = placeOf(x); if (ONLINE.test(p.place)) { o.online = true; continue; } o.real = true; o.place ||= p.place; o.addr ||= p.addr; continue; }
    if (!x || typeof x !== 'object') continue;
    if (/VirtualLocation/i.test(types(x))) { o.online = true; continue; }
    o.real = true; o.place ||= clean(x.name).slice(0, 80);
    const a = x.address;
    if (typeof a === 'string') o.addr ||= placeOf(a).addr || clean(a);
    else if (a && typeof a === 'object') { const city = clean(a.addressLocality); o.addr ||= [clean(a.streetAddress), city, [clean(a.addressRegion), clean(a.postalCode)].filter(Boolean).join(' ')].filter(Boolean).join(', '); o.town ||= city; }
    const g = x.geo; if (g && !o.geo) o.geo = geoPt(g.latitude, g.longitude);
  }
  if (!o.town) o.town = townOf(o.addr);
  if (o.real && ONLINE.test(o.place) && !/\d/.test(o.addr)) { o.online = true; o.real = false; }
  return o;
};
const ldCost = e => {
  if (e.isAccessibleForFree === true || /^true$/i.test(e.isAccessibleForFree ?? '')) return 'Free';
  const o = [].concat(e.offers ?? [])[0]; if (!o || typeof o !== 'object') return '';
  const num = v => (typeof v === 'number' || /\d/.test(v ?? '') ? Number(v) : NaN), p = isFinite(num(o.price)) ? num(o.price) : num(o.lowPrice);   // "" or words: not known (Number('') is 0, which said Free)
  if (p === 0) return 'Free';
  return isFinite(p) && p > 0 ? '$' + (p % 1 ? p.toFixed(2) : p) + (Number(o.highPrice) > p ? '–' + Number(o.highPrice) : '') : '';
};
const ldTix = (e, base) => { const o = [].concat(e.offers ?? [])[0], u = o && typeof o === 'object' ? https(o.url, base) : ''; return u && u !== https(e.url, base) ? u : ''; };   // 2.9: where its tickets are
const ldAges = e => { const r = clean(e.typicalAgeRange ?? ''), a = [].concat(e.audience ?? [])[0]; if (r) return r.replace(/^(\d+)-$/, '$1 and up'); if (a && typeof a === 'object') { const lo = a.suggestedMinAge, hi = a.suggestedMaxAge; if (lo != null || hi != null) return lo != null && hi != null ? lo + '–' + hi : lo != null ? lo + ' and up' : 'Up to ' + hi; return clean(a.audienceType ?? ''); } return ''; };
const ldItems = (html, base) => {
  const out = [];
  for (const e of ldFind(html)) {
    if (/EventSeries/.test(types(e)) && e.subEvent) continue;   // its own dates are the run's; its events come one by one
    const status = String(e.eventStatus ?? ''), mode = String(e.eventAttendanceMode ?? ''), L = ldPlace(e.location);
    if (/cancel|postpone|movedonline/i.test(status)) continue;
    const sp = spanOf(isoWhen(e.startDate), isoWhen(e.endDate)); if (!sp) continue;
    out.push({ uid: String(e['@id'] ?? '') || https(e.url, base) || clean(e.name) + sp.day, title: clean(e.name).slice(0, 140), text: textOf(e.description), url: https(e.url, base), place: L.place, addr: L.addr, town: L.town, geo: L.geo,
      cost: ldCost(e), tix: ldTix(e, base), ages: ldAges(e), cats: [].concat(e.keywords ?? []).flatMap(k => String(k).split(',')).map(clean).filter(Boolean).slice(0, 12), online: (L.online || /OnlineEventAttendanceMode/i.test(mode)) && !L.real, starts: [sp] });
  }
  return out;
};
// a list page's next page, on the same site: <link rel="next">, or a "Next" link
const nextOf = (html, base) => {
  const s = String(html), cand = [];
  for (const m of s.matchAll(/<link\b[^>]*>/gi)) if (/\brel\s*=\s*["']?next\b/i.test(m[0])) cand.push(attr(m[0], 'href'));
  for (const m of s.matchAll(/<a\b([^>]*)>([\s\S]{0,160}?)<\/a>/gi)) if (/\brel\s*=\s*["']?next\b/i.test(m[1]) || (/class\s*=\s*["'][^"']*\bnext\b/i.test(m[1]) && /next|older|›|»|→/i.test(D.plain(m[2]) || attr(m[1], 'aria-label')))) cand.push(attr(m[1], 'href'));
  for (const c of cand) { const u = https(c, base); if (u && hostOf(u) === hostOf(base) && u.split('#')[0] !== base.split('#')[0]) return u; }
  return '';
};
const siteName = (html, url) => { const s = String(html), og = /<meta\b[^>]*property=["']og:site_name["'][^>]*>/i.exec(s), t = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(s);
  const n = (og && clean(attr(og[0], 'content'))) || clean(t?.[1] ?? '').replace(/^(upcoming )?(events|calendar)\s*[|–—-]\s*/i, '').replace(/\s*[|–—-]\s*(upcoming )?(events|calendar|event calendar|events calendar)$/i, '').split(/\s+[|–—]\s+/)[0];
  return (n || hostOf(url)).slice(0, 60); };

// THE EVENTS CALENDAR (WordPress), Squarespace and Localist: their own feeds, as JSON
const utcWhen = s => { const m = /^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)/.exec(String(s ?? '')); return m ? at(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5])) : null; };
const localWhen = (s, z) => { const m = /^(\d{4})-(\d\d)-(\d\d)(?:[ T](\d\d):(\d\d))?/.exec(String(s ?? '')); if (!m) return null; const day = D.dayAt(+m[1], +m[2], +m[3]); return m[4] == null ? { day, min: -1 } : at(msIn(z, day, +m[4] * 60 + +m[5])); };
const tecItems = j => (Array.isArray(j?.events) ? j.events : []).filter(e => e && e.title && !e.hide_from_listings).map(e => {
  const v = e.venue && typeof e.venue === 'object' && !Array.isArray(e.venue) ? e.venue : null, z = zoneOf(e.timezone, ZONE), all = e.all_day === true || e.all_day === 'true';
  const sp = all ? spanOf(localWhen(String(e.start_date).slice(0, 10), z), localWhen(String(e.end_date ?? e.start_date).slice(0, 10), z)) : spanOf(utcWhen(e.utc_start_date) ?? localWhen(e.start_date, z), utcWhen(e.utc_end_date) ?? localWhen(e.end_date, z));
  const city = clean(v?.city);
  return sp && { uid: String(e.id ?? e.url ?? ''), title: clean(e.title).slice(0, 140), text: textOf(e.description), url: https(e.url), place: clean(v?.venue).slice(0, 80), addr: [clean(v?.address), city, [clean(v?.stateprovince || v?.state || v?.province), clean(v?.zip)].filter(Boolean).join(' ')].filter(Boolean).join(', '),
    town: city, geo: geoPt(v?.geo_lat, v?.geo_lng), cost: clean(e.cost), tix: https(e.website), cats: (Array.isArray(e.categories) ? e.categories : []).map(c => clean(c?.name)).filter(Boolean), online: /virtual|online/i.test(clean(v?.venue)) && !v?.address, starts: [sp] };
}).filter(Boolean);
const sqsItems = (j, base) => (Array.isArray(j?.upcoming) ? j.upcoming : Array.isArray(j?.items) ? j.items : []).filter(x => x && typeof x.startDate === 'number' && x.title).map(x => {
  const l = x.location ?? {}, line2 = clean(l.addressLine2), sp = spanOf(at(x.startDate), typeof x.endDate === 'number' ? at(x.endDate) : null);
  return { uid: String(x.id ?? x.fullUrl ?? ''), title: clean(x.title).slice(0, 140), text: textOf(x.excerpt || x.body || ''), url: https(x.fullUrl, base), place: clean(l.addressTitle).slice(0, 80), addr: [clean(l.addressLine1), line2].filter(Boolean).join(', '), town: townOf(', ' + line2),
    geo: geoPt(l.markerLat ?? l.mapLat, l.markerLng ?? l.mapLng), cost: '', cats: (x.categories ?? []).map(clean).filter(Boolean), online: false, starts: [sp] };
});
const localistItems = j => (Array.isArray(j?.events) ? j.events : []).map(w => w?.event).filter(e => e && e.title).map(e => {
  const g = e.geo ?? {}, starts = (Array.isArray(e.event_instances) ? e.event_instances : []).map(x => x?.event_instance).filter(Boolean).map(x => x.all_day ? spanOf(isoWhen(String(x.start).slice(0, 10)), x.end ? isoWhen(String(x.end).slice(0, 10)) : null) : spanOf(isoWhen(x.start), isoWhen(x.end))).filter(Boolean);
  return { uid: String(e.id ?? e.urlname ?? ''), title: clean(e.title).slice(0, 140), text: textOf(e.description_text || e.description || ''), url: https(e.localist_url || e.url), place: clean(e.location_name || e.location).slice(0, 80), addr: clean(e.address) || [clean(g.street), clean(g.city), [clean(g.state), clean(g.zip)].filter(Boolean).join(' ')].filter(Boolean).join(', '),
    town: clean(g.city), geo: geoPt(g.latitude, g.longitude), cost: e.free ? 'Free' : clean(e.ticket_cost), tix: https(e.ticket_url), cats: [...(e.filters?.event_types ?? []), ...(e.filters?.event_target_audience ?? [])].map(x => clean(x?.name)).filter(Boolean), online: e.experience === 'virtual', starts };
});
const withQ = (u, q) => u + (u.includes('?') ? '&' : '?') + q;
const tecRoot = r => /rest_route=/.test(r) ? r.replace(/rest_route=.*$/, 'rest_route=/tribe/events/v1/events') : r.replace(/\/?$/, '/') + 'tribe/events/v1/events';
const json = s => { const j = JSON.parse(String(s).replace(/^\uFEFF/, '')); if (!j || typeof j !== 'object') throw new Error('feed form'); return j; };

// READING A SOURCE: its kind's own way, from today through six weeks ahead. A site that answers with something else throws "form"
const READ = {
  ics: async (get, feed, from, to) => icsItems(await get(feed), from, to),
  tec: async (get, feed, from, to) => { const items = []; let u = withQ(feed, 'per_page=50&start_date=' + D.isoOf(from) + '&end_date=' + D.isoOf(to) + '%2023%3A59%3A59');
    for (let i = 0; u && i < 6; i++) { const j = json(await get(u)); if (!Array.isArray(j.events)) throw new Error('feed form'); items.push(...tecItems(j)); u = typeof j.next_rest_url === 'string' && hostOf(j.next_rest_url) === hostOf(feed) ? https(j.next_rest_url) : ''; }
    return { items, name: '' }; },
  sqs: async (get, feed) => { const j = json(await get(feed)); if (!Array.isArray(j.upcoming) && !Array.isArray(j.items)) throw new Error('feed form'); return { items: sqsItems(j, feed), name: clean(j.collection?.title ? (j.website?.siteTitle ? j.website.siteTitle + ' ' + j.collection.title : j.collection.title) : '') }; },
  localist: async (get, feed) => { const items = []; for (let p = 1; p <= 5; p++) { const j = json(await get(withQ(feed, 'days=' + (AHEAD + 1) + '&pp=100&page=' + p))); if (!Array.isArray(j.events)) throw new Error('feed form'); items.push(...localistItems(j)); if (!(+j.page?.total > p)) break; } return { items, name: '' }; },
  ld: async (get, feed, from, to, first = '') => { const items = []; let u = feed, name = '';
    for (let i = 0; u && i < 4; i++) { const h = !i && first ? first : await get(u); if (!i) name = siteName(h, feed); const L = ldItems(h, u); items.push(...L); const last = Math.max(-1, ...L.map(x => x.starts[0]?.day ?? -1)); u = L.length && last < to ? nextOf(h, u) : ''; }
    return { items, name }; },
};
const readSource = async (get, s, today) => { const f = READ[s.kind]; if (!f) throw new Error('source form'); return f(get, s.feed, today, today + AHEAD); };

// FINDING A PAGE'S EVENTS. The link he pasted, as https (webcal is a calendar feed; a Google Calendar link is its public calendar file),
// then what it answers: a calendar feed, a known feed (JSON), or a page. A page is searched for the calendar feed it links to, the
// event system it runs on, and its own event data; the one with the most events in the next six weeks wins
const NOPE = /(^|\.)(facebook\.com|fb\.com|fb\.me|instagram\.com|tiktok\.com|x\.com|twitter\.com|threads\.net|nextdoor\.com)$/i, BUILTIN = /(^|\.)(lexfun4kids\.com|lexpublib\.libnet\.info)$/i;
const linkOf = raw => { const m = /(?:https?|webcals?):\/\/[^\s<>"']+/i.exec(String(raw ?? '')); if (!m) return ''; return https(m[0].replace(/^webcals?:/i, 'https:').replace(/^http:/i, 'https:').replace(/[).,;]+$/, '')); };
const googleIcs = u => {
  let x; try { x = new URL(u); } catch { return []; } if (!/^calendar\.google\.com$/i.test(x.hostname)) return [];
  if (/\/calendar\/ical\//.test(x.pathname)) return [u];
  const ids = [...x.searchParams.getAll('src')];
  for (const c of x.searchParams.getAll('cid')) { if (/@/.test(c)) { ids.push(c); continue; } try { const b = c.replace(/-/g, '+').replace(/_/g, '/'), s = atob(b + '='.repeat((4 - b.length % 4) % 4)); if (/^[\w.+-]+@[\w.-]+$/.test(s)) ids.push(s); } catch { } }
  return ids.map(id => 'https://calendar.google.com/calendar/ical/' + encodeURIComponent(id) + '/public/basic.ics');
};
const feedLinks = (html, base) => {
  const s = String(html), out = [], add = (u, score, kind = 'ics') => { const v = https(String(u).replace(/^webcals?:/i, 'https:'), base); if (v && !out.some(c => c.feed === v)) out.push({ kind, feed: v, score }); };
  for (const m of s.matchAll(/<link\b[^>]*>/gi)) if (/type\s*=\s*["']?text\/calendar/i.test(m[0])) add(attr(m[0], 'href'), 9);
  for (const m of s.matchAll(/calendar\.google\.com\/calendar\/(?:u\/\d+\/)?(?:embed|r)?\?[^"'<>\s]+/gi)) for (const g of googleIcs('https://' + m[0].replace(/&amp;/g, '&'))) add(g, 8);
  const ics = [];
  for (const m of s.matchAll(/<a\b([^>]*)>([\s\S]{0,300}?)<\/a>/gi)) {
    const h = attr(m[1], 'href'), words = D.plain(m[2]) + ' ' + attr(m[1], 'title') + ' ' + attr(m[1], 'aria-label');
    if (!/^webcals?:|\.ics(\?|#|$)|\/ical\/?(\?|#|$)|[?&]ical=1|format=ical|ical_subscribe|icalendar\.aspx|calendar\/ical\/|outlook-ical|\/feeds?\/ics|ics\.teamup\.com|tockify\.com\/api\/feeds\/ics|trumba\.com\/calendars\/.+\.ics/i.test(h)) continue;
    const whole = /subscribe|all (upcoming )?events|whole calendar|full calendar|calendar feed|export (all|events|the calendar)/i.test(words);
    ics.push({ h, whole, score: 5 + (whole ? 2 : 0) + (/^webcal/i.test(h) ? 1 : 0) });
  }
  // many links of one shape are each event's own "add to calendar" file: worth little, unless one says it's the whole calendar
  const shape = h => { try { const x = new URL(h.replace(/^webcals?:/i, 'https:'), base); return x.hostname + x.pathname.replace(/[^/]+\/(ical\/?)?$/, '*'); } catch { return h; } }, n = new Map();
  for (const c of ics) n.set(shape(c.h), (n.get(shape(c.h)) ?? 0) + 1);
  for (const c of ics) add(c.h, n.get(shape(c.h)) >= 3 && !c.whole ? 2 : c.score);
  return out.sort((a, b) => b.score - a.score);
};
const systemsOf = (html, base) => {
  const s = String(html), o = new URL(base).origin, out = [], api = /<link\b[^>]*rel\s*=\s*["']https:\/\/api\.w\.org\/["'][^>]*>/i.exec(s), root0 = api ? https(attr(api[0], 'href'), base) : '';
  if (/the-events-calendar|tribe-events|tribe_events/i.test(s)) { out.push({ kind: 'tec', feed: tecRoot(root0 || o + '/wp-json/'), score: 8 }); out.push({ kind: 'ics', feed: withQ(base.split('#')[0], 'ical=1'), score: 6 }); }
  if (/plugins\/events-manager/i.test(s)) out.push({ kind: 'ics', feed: o + '/events.ics', score: 7 });
  if (/squarespace/i.test(s)) out.push({ kind: 'sqs', feed: withQ(base.split('#')[0], 'format=json'), score: 7 });
  if (/localist/i.test(s)) out.push({ kind: 'localist', feed: o + '/api/2/events', score: 7 });
  const tk = /data-tockify-calendar\s*=\s*["']([\w-]+)["']/i.exec(s); if (tk) out.push({ kind: 'ics', feed: 'https://tockify.com/api/feeds/ics/' + tk[1], score: 8 });
  return out;
};
// how good a reading is: its events in the next six weeks (one per event and day), then its kind's score
const countIn = (items, from, to) => { let n = 0; for (const it of items) for (const s of it.starts ?? []) if (s && s.last >= from && s.day <= to) n++; return n; };
const findSource = async (get, raw, today, tries = 5) => {
  const from = today, to = today + AHEAD, page = linkOf(raw);
  if (!page) throw new Error('link');
  const host = hostOf(page);
  if (NOPE.test(host)) throw new Error('social');
  if (BUILTIN.test(host)) throw new Error('builtin');
  const cands = googleIcs(page).map(f => ({ kind: 'ics', feed: f, score: 9 }));
  if (/(^|\.)meetup\.com$/.test(host)) { const g = /^\/([\w-]+)/.exec(new URL(page).pathname)?.[1]; if (g && !/^(find|topics|cities|apps|lp)$/i.test(g)) cands.push({ kind: 'ics', feed: 'https://www.meetup.com/' + g + '/events/ical/', score: 9 }); }
  let best = null, err = null; const results = [];
  const judge = (c, r) => { const n = countIn(r.items, from, to); results.push({ ...c, n, items: r.items, name: r.name }); if (!best || n > best.n || (n === best.n && c.score > best.score)) best = results.at(-1); };
  const attempt = async c => { try { judge(c, await READ[c.kind](get, c.feed, from, to)); } catch (e) { err ??= e; } };
  for (const c of cands) await attempt(c);
  if ((!best || best.n < 1) && cands.length && /calendar\.google\.com$/.test(host) && /HTTP 40[134]/.test(String(err?.message))) throw new Error('private');
  if (!best || best.n < 1) {
    let body; try { body = await get(page); } catch (e) { if (!results.length) throw new Error('net ' + (e?.message ?? e)); body = ''; }
    const head = String(body).replace(/^\uFEFF/, '').trimStart();
    if (/^BEGIN:VCALENDAR/i.test(head)) judge({ kind: 'ics', feed: page, score: 9 }, icsItems(head, from, to));
    else if (/^[[{]/.test(head)) { let j = null; try { j = json(head); } catch { }
      if (j && Array.isArray(j.events) && j.events.some(e => e?.start_date || e?.utc_start_date)) judge({ kind: 'tec', feed: page.split('?')[0], score: 8 }, { items: tecItems(j), name: '' });
      else if (j && Array.isArray(j.events) && j.events.some(e => e?.event)) judge({ kind: 'localist', feed: page.split('?')[0], score: 7 }, { items: localistItems(j), name: '' });
      else if (j && (Array.isArray(j.upcoming) || Array.isArray(j.items))) judge({ kind: 'sqs', feed: page, score: 7 }, { items: sqsItems(j, page), name: '' }); }
    else if (head) {
      const own = ldItems(head, page), name = siteName(head, page);
      if (own.length) judge({ kind: 'ld', feed: page, score: 6 }, { items: own, name });
      const more = [...feedLinks(head, page), ...systemsOf(head, page)].filter(c => c.score > 2 && !results.some(r => r.feed === c.feed)).sort((a, b) => b.score - a.score).slice(0, tries);   // not each event's own file
      for (const c of more) { if (best && best.n >= 12 && best.score >= c.score) break; await attempt(c); }
      if (best && !best.name) best.name = name;
      // a page whose own events go past one page: read them as the source does, with its next pages
      if (best?.kind === 'ld' && best.feed === page) { try { const r = await READ.ld(get, page, from, to, head); best.items = r.items; best.n = countIn(r.items, from, to); } catch { } }
    }
  }
  if (!best) throw new Error('none');   // a feed that reads, with nothing in the next six weeks, still makes a source: a seasonal one posts its next events later
  return { kind: best.kind, feed: best.feed, page, name: (best.name || hostOf(page)).slice(0, 60), items: best.items, n: best.n };
};

// ITS EVENTS, as the app's rows: one a day it happens (several-day ones on each day, up to six weeks), with the details for its page.
// Grown-ups-only events stay out; with "only kids and families" on, so does anything that doesn't say it's for them
const sourceRows = (s, items, today) => {
  const from = today, to = today + AHEAD, out = [], seen = new Set();
  for (const it of items ?? []) {
    if (!it || it.online || !it.title || ADULT.test(it.title) || /^\s*(adults?|18|21)\b(?!.*\b(kid|child|famil|teen|youth))/i.test(it.ages ?? '')) continue;
    if (s.kids && !FAMILY.test([it.title, it.ages, ...(it.cats ?? []), String(it.text ?? '').slice(0, 500)].join(' '))) continue;
    const key = hash36(it.uid || it.url || it.title + '|' + it.place), title = it.title.slice(0, 140), place = (it.place || (it.addr ?? '').split(',')[0] || '').slice(0, 80), town = it.town && !/^lexington$/i.test(it.town) ? it.town.slice(0, 40) : '';
    const cost = it.cost ?? '', free = freeOf(cost, title, it.text), cats = (it.cats ?? []).join(' ');
    const about = { text: it.text ?? '', ages: it.ages ?? '', addr: it.addr ?? '', img: '', geo: it.geo ?? null, inside: /\bindoors?\b/i.test(cats) ? 1 : /\boutdoors?\b/i.test(cats) ? -1 : 0, cats: (it.cats ?? []).slice(0, 12), cost: free ? 'Free' : cost, tix: it.tix ?? '' };
    for (const st of it.starts ?? []) {
      if (!st) continue;
      const last = Math.min(st.last ?? st.day, st.day + 180, to);
      for (let d = Math.max(st.day, from); d <= last; d++) {
        let id = 'H:' + s.id + ':' + key + ':' + d; if (seen.has(id)) id += ':' + (st.start < 0 ? 'a' : st.start); if (seen.has(id)) continue; seen.add(id);
        out.push({ id, src: 'H', sid: s.id, title, kind: D.kind(title + ' ' + cats, place), free, cost: free ? '' : cost.slice(0, 40), tots: TOTS.test(title + ' ' + (it.ages ?? '')), deal: false, day: d, start: st.start, end: st.end > st.start ? st.end : -1,
          place, town, url: it.url || s.page, many: last > st.day, from: s.name, about });
      }
    }
  }
  return out.sort((a, b) => a.day - b.day || a.start - b.start).slice(0, 250);
};
// how many of a reading's events are for kids or families, for the "only kids and families" choice
const familyShare = items => { const L = (items ?? []).filter(it => it && !it.online && it.title && !ADULT.test(it.title)); return { all: L.length, fam: L.filter(it => FAMILY.test([it.title, it.ages, ...(it.cats ?? []), String(it.text ?? '').slice(0, 500)].join(' '))).length }; };

// ONE EVENT FROM TWO SOURCES. Two listings from different sources are the same event when they start at the same minute (all-day ones:
// the same day), at the same place (the same street address, points within 150 m, or the same place name), and their titles share a
// word ("Story Time" and "Storytime" do). When one could be either of two, the closer title wins. The one kept is the first of the
// library, Lex Fun 4 Kids, the lights guide, his links and his sources (in the order he added them); `pri` gives that order
const ROADS = { street: 'st', avenue: 'ave', road: 'rd', drive: 'dr', boulevard: 'blvd', lane: 'ln', parkway: 'pkwy', circle: 'cir', court: 'ct', place: 'pl', highway: 'hwy', terrace: 'ter', trail: 'trl', square: 'sq', pike: 'pike', north: 'n', south: 's', east: 'e', west: 'w' };
const streetOf = s => { for (const seg of String(s ?? '').split(/\s*[,·|\n]\s*/)) { const m = /^(\d{1,6}[a-z]?)\s+(.*[a-z]{2}.*)$/i.exec(seg.trim()); if (m) return m[1].toLowerCase() + ' ' + D.keyOf(m[2].replace(/\s*(#|\b(suite|ste|unit|room|apt|floor)\b).*$/i, '')).split(' ').map(w => ROADS[w] ?? w).join(' '); } return ''; };
const PLACEWORDS = new Set(['the', 'of', 'at', 'in', 'lexington', 'ky', 'kentucky', 'usa']);
const nameKey = s => D.keyOf(String(s ?? '').split(/\s*[,·|(]\s*/)[0]).split(' ').filter(w => w && !PLACEWORDS.has(w)).join(' ');
const kmTo = (a, b) => { const y = (a[0] - b[0]) * 111.2, x = (a[1] - b[1]) * 111.2 * Math.cos(a[0] * Math.PI / 180); return Math.sqrt(x * x + y * y); };
const samePlace = (x, y) => {
  if (x.street && y.street) { if (x.street === y.street) return true; return !!(x.geo && y.geo) && kmTo(x.geo, y.geo) < 0.15; }
  if (x.geo && y.geo && kmTo(x.geo, y.geo) < 0.15) return true;
  if (!x.name || !y.name) return false;
  if (x.name === y.name) return true;
  const [s, l] = x.name.length < y.name.length ? [x.name, y.name] : [y.name, x.name];
  return s.split(' ').length >= 2 && (' ' + l + ' ').includes(' ' + s + ' ');   // "horse park" in "horse park campground entrance"
};
const TSTOP = new Set('the and for with from your our you kids kid family families free event events day days night nights jr annual edition fun all ages'.split(' '));
const titleWords = t => { const w = D.keyOf(String(t ?? '').replace(/\b(19|20)\d\d\b/g, '')).split(' ').filter(Boolean), set = new Set();
  for (let i = 0; i < w.length; i++) { const a = w[i]; if (a.length > 2 && !TSTOP.has(a)) { set.add(a); set.add(a.replace(/(e?s)$/, '')); } if (i + 1 < w.length && (a + w[i + 1]).length > 5) set.add(a + w[i + 1]); }
  return set; };
const titleSim = (a, b) => { const A = titleWords(a), B = titleWords(b); if (!A.size || !B.size) return 0; let n = 0; for (const x of A) if (B.has(x)) n++; return n / Math.min(A.size, B.size); };
const twins = (rows, infoOf, pri) => {
  const groups = new Map(), gone = new Map(), srcKey = r => (r.src === 'H' ? 'H:' + r.sid : r.src);
  for (const r of rows) { if (r.deal) continue; const k = r.day + '|' + (r.start < 0 ? -1 : r.start); (groups.get(k) ?? groups.set(k, []).get(k)).push(r); }
  for (const g of groups.values()) {
    if (g.length < 2 || new Set(g.map(srcKey)).size < 2) continue;
    const info = new Map(g.map(r => [r, infoOf(r)])), pairs = [];
    for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) {
      const a = g[i], b = g[j]; if (srcKey(a) === srcKey(b) || !samePlace(info.get(a), info.get(b))) continue;
      const s = titleSim(a.title, b.title); if (s > 0) pairs.push([s, a, b]);
    }
    if (!pairs.length) continue;
    pairs.sort((x, y) => y[0] - x[0]);
    const cl = new Map(g.map(r => [r, { rows: [r], srcs: new Set([srcKey(r)]) }]));
    for (const [, a, b] of pairs) { const A = cl.get(a), B = cl.get(b); if (A === B || [...B.srcs].some(s => A.srcs.has(s))) continue; A.rows.push(...B.rows); for (const s of B.srcs) A.srcs.add(s); for (const r of B.rows) cl.set(r, A); }
    for (const c of new Set(cl.values())) { if (c.rows.length < 2) continue; c.rows.sort((x, y) => pri(x) - pri(y) || x.id.localeCompare(y.id)); for (const r of c.rows.slice(1)) gone.set(r.id, { keep: c.rows[0], r }); }
  }
  return gone;   // each listing that goes → the one it's part of now
};

Object.assign(D, { msIn, zoneOf, isoWhen, spanOf, icsParse, icsItems, ruleOf, ruleDays, durOf, ldFind, ldItems, nextOf, siteName, tecItems, sqsItems, localistItems, READ, readSource, linkOf, googleIcs, feedLinks, systemsOf,
  findSource, sourceRows, familyShare, FAMILY, ADULT, streetOf, nameKey, samePlace, titleSim, twins, hostOf, hash36 });
})(typeof window !== 'undefined' ? window : globalThis);
