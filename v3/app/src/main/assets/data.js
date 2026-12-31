'use strict';
// Lexington Family Events: where the events come from, how each source is read, and what the app works out from them:
// what fits his calendar, weather risk at outdoor events, a crowd estimate, the school calendar and the day's tidbits.
// The readers of the two event sites are the Home screen widget's, which work on the live sites.
(function (root) {
const ZONE = 'America/New_York', DAY = 86400000, BUF = 30, AHEAD = 42;   // minutes to get to an event and away; days of events kept
const SITE = 'https://lexfun4kids.com/', LIST = SITE + 'local-events/', PAGE = SITE + 'events/', LIB = 'https://lexpublib.libnet.info/', BLOCK = 4;
const WX = 'https://api.open-meteo.com/v1/forecast?latitude=38.04&longitude=-84.5&current=temperature_2m,apparent_temperature,weather_code,is_day&hourly=temperature_2m,apparent_temperature,precipitation_probability,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&timezone=America%2FNew_York&forecast_days=16';
const WIKI = 'https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&redirects=1&prop=pageimages%7Cextracts&exintro=1&explaintext=1&exsentences=3&exlimit=20&piprop=thumbnail&pithumbsize=800&pilimit=50&titles=';

// DATES: a day is a whole number (days since 1970-01-01), a time of day is minutes after midnight, both in Lexington
const pad = n => String(n).padStart(2, '0');
const dayAt = (y, m, d) => Date.UTC(y, m - 1, d) / DAY;
const FORMATS = new Map(), fmt = (o, locale = 'en-US') => { const k = locale + JSON.stringify(o); if (!FORMATS.has(k)) FORMATS.set(k, new Intl.DateTimeFormat(locale, o)); return FORMATS.get(k); };
const dayOf = (when, zone = ZONE) => {
  if (typeof when === 'string' && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  const date = new Date(when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of fmt({ timeZone: zone, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, o = { weekday: 'short', month: 'short', day: 'numeric' }) => fmt({ ...o, timeZone: 'UTC' }).format(new Date(day * DAY));
const isoOf = day => { const p = partsOf(day); return p.year + '-' + pad(p.month) + '-' + pad(p.n); };
const clockOf = ms => { const p = {}; for (const { type, value } of fmt({ timeZone: ZONE, hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date(ms))) p[type] = +value; return (p.hour % 24) * 60 + p.minute; };
const offsetAt = ms => { const p = {}; for (const { type, value } of fmt({ timeZone: ZONE, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(new Date(ms))) p[type] = +value; return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute) - Math.floor(ms / 60000) * 60000) / 60000); };
const msOf = (day, minute = 0) => { const guess = day * DAY + minute * 60000; let t = guess - offsetAt(guess) * 60000; const again = guess - offsetAt(t) * 60000; return again !== t ? again : t; };   // that day and minute in Lexington, as a moment
// 2.0: the Time setting. 24-hour times are 07:30 and 17:10; 12-hour ones stay 7:30 AM and 5 PM, with a shared AM or PM in a span
let H24 = false;
const setClock = on => { H24 = !!on; };
const hm = n => { n = ((n % 1440) + 1440) % 1440; if (H24) return pad(Math.floor(n / 60)) + ':' + pad(n % 60); return (Math.floor(n / 60) % 12 || 12) + (n % 60 ? ':' + pad(n % 60) : '') + (n < 720 ? ' AM' : ' PM'); };
const span = (a, b) => { const x = hm(a), y = hm(Math.min(b, 1439)); if (H24) return x + ' – ' + y; return x.slice(-3) === y.slice(-3) ? x.slice(0, -3) + ' – ' + y : x + ' – ' + y; };

// TEXT
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', hellip: '…', eacute: 'é' };
const charOf = n => (n <= 0x10FFFF ? String.fromCodePoint(n) : '');   // a number past Unicode's last character ("&#99999999;") is dropped: it would stop the whole source
const plain = s => String(s ?? '').replace(/<[^>]*>/g, ' ').replace(/&#x([0-9a-f]+);/gi, (_, n) => charOf(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => charOf(+n)).replace(/&(\w+);/g, (a, n) => NAMED[n] ?? a).replace(/\s+/g, ' ').trim();
const paras = html => String(html ?? '').replace(/<(br|\/p|\/li|\/h\d)\b[^>]*>/gi, '\n').split(/\n+/).map(plain).filter(Boolean).join('\n');

// KINDS: the widget's six, with its colors
const KINDS = [
  { name: 'Storytime', icon: 'book', light: '#9CD1FF', deep: '#1E5A93', end: '#2C72B4' },
  { name: 'Shows', icon: 'ticket', light: '#DDBFFF', deep: '#5E3D96', end: '#7652B5' },
  { name: 'Holiday', icon: 'gift', light: '#FFA599', deep: '#93303F', end: '#B53F4F' },
  { name: 'Make and learn', icon: 'palette', light: '#8CE0C3', deep: '#1B6A58', end: '#217D68' },
  { name: 'Get moving', icon: 'bolt', light: '#C6E584', deep: '#46711C', end: '#4F8220' },
  { name: 'Family fun', icon: 'users', light: '#E6ECF8', deep: '#A34E17', end: '#B25A1A' }];
const kindOf = text => [/story ?time|story ?walk|\bbooks?\b|bookworm|\bread|author/i, /nutcracker|theat(er|re)|ballet|musical|symphony|orchestra|concert|puppet|pageant|movie|\bfilm|matinee|on ice|circus|magic show|(?<!(?:st[ea]+m|open|drop[- ]?in|sensory|free|pretend|group|indoor|outdoor|water|creative|baby|toddler|family|unstructured|loose parts) )\bplays?\b(?! ?(?:time|date|group|ground|day|area|space|room|cafe|center|zone|mat|dough|lab|and learn))|on stage|\btunes\b/i, /santa|claus|christmas|holiday|nativity|hanukkah|kwanzaa|reindeer|gingerbread|flurries|\blights\b|new year|noon year|valentine|easter|egg hunt|bunny|halloween|trick or treat|trunk or treat|pumpkin|fireworks|fourth of july|thanksgiving|mother.s day|father.s day/i,
  /gym|swim|skat|hik(e|ing)|sled|\brun\b|\b5k\b|\brace|yoga|danc|sport|soccer|baseball|basketball|leap|trampoline|climb|\bbike|\bride|playground|playdate|garden|\bfarm|nature|outdoor|walk|tumbl|splash|pony|putt|legends game|\bkick|tennis|\bgolf/i, /craft|\barts?\b|paint|clay|pottery|lego|\bste[a]?m\b|science|\blabs?\b|lab$|workshop|cod(e|ing)|robot|\bmak(e|er|ing)\b|build|draw|comic|manga|\bsew|knit|cook|bak(e|ing)|discover|museum|planetarium|learn|class|chess|\bgames?\b|homework|gallery|exhibit/i].findIndex(re => re.test(text));
const kind = (text, place = '') => { const k = [0, 1, 2, 4, 3, 5].at(kindOf(text)); return k < 5 ? k : /theat|opera|ballet/i.test(place) ? 1 : /swim|gym|skat|trampoline|ymca|\bpark\b(?!way)/i.test(place) ? 4 : /museum|science/i.test(place) ? 3 : 5; };
const TOTS = /bab(y|ies)|toddler|infant|\btots?\b|little leapers|lapsit|\b0 ?(to|-|–) ?\d|under 5|5 and under/i, KID = /bab|toddler|pre-?k|preschool|child|kid|famil|all ages|tween|elementary|school.?age|grade/i, KIDTEXT = /story ?time|famil|\bkids?\b|child|toddler|bab(y|ies)|preschool|lego|tween|puppet|all ages/i;
const minutesOf = (h, m, half) => (+h % 12 + (/p/i.test(half) ? 12 : 0)) * 60 + +m;
const keyOf = s => String(s).toLowerCase().replace(/[’'`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// LEX FUN 4 KIDS: the calendar's table, page by page
// 3.16: called off, by its own title ("CANCELLED: Story time"). Such a row was listed like any other; now it leaves the lists (merge), and a plan for it says so (core.js, planOffs)
const OFFTITLE = /\b(cancel+ed|postponed(?! from))\b/i, offTitle = t => (OFFTITLE.exec(t)?.[1] ?? '').toLowerCase().replace(/^cancel+ed$/, 'cancelled');
const tableOf = html => {
  const rows = [], links = /<a\b[^>]*href=["'](?:https?:\/\/(?:www\.)?lexfun4kids\.com)?\/events\/([\w-]+)\/?["'][^>]*>([\s\S]*?)<\/a>/gi; let from = 0, last = 0;
  for (let m; (m = links.exec(html));) {
    let t = plain(m[2]); if (!t) continue;
    const before = html.slice(from, m.index), cell = before.slice(Math.max(0, before.toLowerCase().lastIndexOf('<tr'))), words = plain(cell), dates = [...words.matchAll(/(\d\d?)\/(\d\d?)\/(\d{4})/g)].map(x => dayAt(+x[3], +x[1], +x[2])); from = links.lastIndex;
    if (!dates.length) continue;
    const d = dates[0], to = Math.min(Math.max(...dates), d + 60); last = Math.max(last, d);
    if (/lexington public library events/i.test(t)) continue;
    const deal = /click (here )?for|^kids eat free/i.test(t); t = t.replace(/^click (here )?for (today.s )?/i, '').replace(/[\s*–-]*click (here )?for.*$/i, '').replace(/\s*\*\s*/g, ' · ').replace(/(\w)\/(\w)/g, '$1 and $2');
    if (!/[\p{L}\p{N}]/u.test(t)) continue;   // a link that says only "Click for …" or "Click here for" has no name left to show
    const h = /(\d\d?):(\d\d) ?([ap])m(?: ?[-–] ?(\d\d?):(\d\d) ?([ap])m)?/i.exec(words.slice(words.lastIndexOf('/'))), place = plain(html.slice(from, from + 600).split(/<\/(?:t[dr]|li|article)>|\d\d?\/\d\d?\/\d{4}/i)[0]), at = /^(.*?),?\s*([A-Z][\w .']*?),?\s+K[Yy]\.?$/.exec(place), far = at && !/^lexin/i.test(at[2]) ? at[2].trim() : '';
    const title = t[0].toUpperCase() + t.slice(1), where = (at?.[1] || place).slice(0, 80);
    for (let day = d; day <= to; day++) rows.push({ id: 'K:' + m[1] + ':' + day, src: 'K', slug: m[1], title, kind: kind(far || !at ? t : t.replace(at[1], ''), place), free: !deal && /categories\/free|1f193|\u{1F193}/iu.test(cell), tots: TOTS.test(t) || /story ?time/i.test(t), deal, day, start: h ? minutesOf(h[1], h[2], h[3]) : -1, end: h?.[4] ? minutesOf(h[4], h[5], h[6]) : -1, place: where, town: far, url: PAGE + m[1] + '/', many: to > d, ...(offTitle(title) ? { off: offTitle(title) } : {}) });
  }
  return { rows, last, pages: Math.max(1, ...[...html.matchAll(/pno=(\d+)/g)].map(x => +x[1])) };
};
// an event's own calendar file: words, ages, address, where on the map, indoor or out
const AGES = [/^infant|^bab/i, /^toddler/i, /^preschool/i, /^elementary/i, /^tween/i, /^teen/i];
const icalOf = text => {
  const flat = String(text).replace(/\r?\n[ \t]/g, ''), get = k => (new RegExp('^' + k + '(?:;[^:\\r\\n]*)?:(.*)$', 'm').exec(flat)?.[1] ?? '').trim().replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');
  if (!/BEGIN:VEVENT/.test(flat)) throw new Error('event form');
  const cats = get('CATEGORIES').split(',').map(plain).filter(Boolean), ages = AGES.map(re => cats.find(x => re.test(x))).filter(Boolean), geo = /^(-?\d+(?:\.\d+)?)[;,]\s*(-?\d+(?:\.\d+)?)$/.exec(get('GEO')), pic = get('ATTACH');
  return { text: get('DESCRIPTION').split(/\n+/).map(plain).filter(Boolean).join('\n'), ages: ages.length > 4 ? 'Babies to teens' : ages.join(', '), addr: plain(get('LOCATION')).replace(/,\s*(United States|USA)$/i, ''),
    img: /^https:\/\/lexfun4kids\.com\/[\w./%-]+\.(jpe?g|png|webp)$/i.test(pic) ? pic : '', geo: geo ? [+geo[1], +geo[2]] : null, inside: cats.some(c => /indoor/i.test(c)) ? 1 : cats.some(c => /outdoor/i.test(c)) ? -1 : 0, cats };
};
// 2.13.1: an event's own words, for the morning's check: its calendar file's title and description, the page's title, and on the page only
// the event's own block (Date/Time to Categories; without the calendar file, on through its description). Never the whole page: every one
// ends with the site's own disclaimer (that events can be cancelled), and lists other posts and events beside it, so each plan looked changed
const ownWords = (ics, html) => {
  const file = String(ics ?? '').replace(/\r?\n[ \t]/g, ''), h = String(html ?? ''), has = /BEGIN:VEVENT/.test(file), text = has ? icalOf(ics).text : '', L = [];
  if (has) L.push(plain((/^SUMMARY(?:;[^:\r\n]*)?:(.*)$/m.exec(file)?.[1] ?? '').replace(/\\([,;\\])/g, '$1')), text, /^STATUS(?:;[^:\r\n]*)?:\s*CANCELLED/m.test(file) ? 'Cancelled' : '');
  if (h) {
    const t = plain(h.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1>/gi, ' ')), i = t.search(/Date\/Time/), ends = /Event Website|Download the event|Add this event to|Disclaimer\b|Previous article|Next article|Recent Posts/;
    L.push(plain(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(h)?.[1]));
    if (i >= 0) { const own = t.slice(i, i + 8000).split(ends)[0]; L.push(text ? own.split(/\bCategories\b/)[0] : own); }
  }
  return L.filter(Boolean).join('\n');
};
// 2.9: the organizer's own page, where its tickets or sign-up are ("Event Website" on the event's page), and only that: not a page of this site
const siteOf = html => {
  const h = String(html ?? ''), i = h.search(/Event Website/i); if (i < 0) return '';
  const near = h.slice(i, i + 900), m = /href=["'](https:\/\/[^"'\s<>]{4,400})["']/i.exec(near) ?? /Event Website\s*:?\s*(?:<[^>]*>\s*)*(https:\/\/[^\s"'<>]{4,400})/i.exec(near);
  const u = m ? m[1].replace(/&amp;/g, '&') : '';
  return u && !/^https:\/\/(www\.)?lexfun4kids\.com\//i.test(u) && !/\.ics(\?|$)|\/ical\/?$/i.test(u) ? u : '';
};
// the cost, from the event's page, when the calendar does not say free
const costOf = html => { const text = plain(String(html).replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')), c = /\bCost\b:?\s*(.{1,160}?)\s*\b(?:Location|Categor(?:y|ies)|Event Website|Map)\b/.exec(text.slice(Math.max(0, text.search(/Date\/Time/))))?.[1] ?? ''; return /not provided|^tba/i.test(c) ? '' : c.length <= 64 ? c : c.split(/[,;(]|\. /)[0].trim().slice(0, 64); };

// THE LIBRARY: its own calendar, 4 days a request; only what is for children and families, in person
const libUrl = day => LIB + 'eeventcaldata?event_type=0&req=' + encodeURIComponent(JSON.stringify({ private: false, date: isoOf(day), days: BLOCK, locations: [], ages: [], types: [] }));
const libraryRow = e => {
  const when = /^(\d{4}-\d\d-\d\d)[ T](\d\d):(\d\d)/.exec(e?.event_start ?? e?.raw_start_time ?? ''), end = /[ T](\d\d):(\d\d)/.exec(e?.event_end ?? e?.raw_end_time ?? ''), t = [plain(e?.title), plain(e?.sub_title)].filter(Boolean).join(': ');
  if (!when || !t || !+e.id || +e.private_event || +e.changed || /online|virtual/i.test(e.event_type + ' ' + e.location) || /cancell?ed/i.test(t)) return null;
  const ages = (Array.isArray(e.agesArray) && e.agesArray.length ? e.agesArray : String(e.ages ?? '').split(/,|\|/)).map(plain).filter(Boolean), text = paras(e.long_description || e.description), tags = (Array.isArray(e.tagsArray) ? e.tagsArray : []).map(plain).filter(Boolean);
  if (!(ages.length ? ages.some(a => KID.test(a)) : KIDTEXT.test(t + ' ' + text))) return null;
  const a = +when[2] * 60 + +when[3], z = end ? +end[1] * 60 + +end[2] : -1, whole = a === 0 && (z <= 0 || z >= 1435), img = String(e.event_image || e.image || ''), branch = plain(e.location) || 'Lexington Public Library', room = plain(e.venues || e.venue_name);
  return { id: 'L:' + (+e.id), src: 'L', lid: +e.id, title: t, kind: kindOf(t) < 0 ? kind(tags.join(' ').replace(/\bplay\b/gi, '')) : kind(t), free: !(+e.registration_cost > 0), cost: +e.registration_cost > 0 ? '$' + +e.registration_cost : '', tots: ages.some(x => TOTS.test(x)) || TOTS.test(t + ' ' + text), deal: false,
    day: dayOf(when[1]), start: whole ? -1 : a, end: whole || z <= a ? -1 : z, place: branch.slice(0, 80), town: '', url: /^https:\/\/lexpublib\.libnet\.info\/event\/\d+$/.test(e.url ?? '') ? e.url : LIB + 'event/' + (+e.id),
    about: { text, ages: ages.length > 4 ? 'All ages' : ages.map(x => x.replace(/ *\(.*\)/, '')).join(', '), agesLong: ages.join(', '), room, signup: !!+e.allow_reg, tags, img: /^[\w .()%&+,-]+\.(jpe?g|png)$/i.test(img) ? LIB + 'images/events/lexpublib/' + encodeURIComponent(img) : '', addr: branch + (room ? ' · ' + room : '') } };
};

// PLACES with a photo and a few words, from Wikipedia
const PLACES = [[/horse park/i, 'Kentucky Horse Park'], [/keeneland/i, 'Keeneland'], [/rupp arena/i, 'Rupp Arena'], [/opera house/i, 'Lexington Opera House'], [/^(the )?kentucky theat/i, 'Kentucky Theatre (Lexington)'], [/central library/i, 'Lexington Public Library'], [/transylvania/i, 'Transylvania University'], [/singletary/i, 'Singletary Center for the Arts'], [/mary todd/i, 'Mary Todd Lincoln House'], [/mcconnell springs/i, 'McConnell Springs Park'], [/raven run/i, 'Raven Run Nature Sanctuary'], [/arboretum|children.s garden/i, 'The Arboretum, State Botanical Garden of Kentucky'], [/^ashland|henry clay/i, 'Ashland (Henry Clay estate)'], [/waveland/i, 'Waveland State Historic Site'], [/carnegie center/i, 'Carnegie Library (Lexington, Kentucky)'], [/legends field|wild health field/i, 'Legends Field (Kentucky)'], [/shaker village/i, 'Shaker Village of Pleasant Hill'], [/boone tavern/i, 'Boone Tavern'], [/\beku\b|eastern kentucky/i, 'Eastern Kentucky University'], [/railroad museum/i, 'Bluegrass Railroad and Museum'], [/living arts and science/i, 'Living Arts and Science Center'], [/children.s museum|explorium/i, 'Lexington Children\'s Museum']];
const placeOf = ev => (PLACES.find(([re]) => re.test(ev.place + ' ' + (ev.town || ''))) ?? [])[1] ?? null;
const wikiOf = (j, titles = PLACES.map(x => x[1])) => {
  const q = j?.query ?? {}, to = new Map([...(q.normalized ?? []), ...(q.redirects ?? [])].map(x => [x.from, x.to])), out = {};
  for (const title of titles) {
    let t = title; for (let i = 0; i < 3 && to.has(t); i++) t = to.get(t);
    const page = (q.pages ?? []).find(x => x?.title === t); if (!page || page.missing) continue;
    const pic = page.thumbnail, img = /^https:\/\/upload\.wikimedia\.org\/\S+\.(jpe?g|png)$/i.test(pic?.source ?? '') && pic.width >= pic.height * 1.05 ? pic.source : '';
    const text = String(page.extract ?? '').replace(/\s+/g, ' ').trim();
    if (img || text) out[title] = { img, text: text.slice(0, 600), url: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(t.replace(/ /g, '_')) };
  }
  return out;
};
const wikiUrls = (titles = PLACES.map(x => x[1])) => { const out = []; for (let i = 0; i < titles.length; i += 11) out.push(WIKI + titles.slice(i, i + 11).map(encodeURIComponent).join('%7C')); return out; };

// THE WEATHER (°C inside): days with their hours, and now
const skyOf = c => (c == null ? 'cloud' : c === 0 ? 'clear' : c <= 2 ? 'partly' : c === 3 ? 'cloud' : c <= 48 ? 'fog' : c <= 57 ? 'drizzle' : c <= 67 || (c >= 80 && c <= 82) ? 'rain' : c <= 77 || c === 85 || c === 86 ? 'snow' : c >= 95 ? 'storm' : 'cloud');
const wetOf = c => (c >= 95 ? 't' : [56, 57, 66, 67].includes(c) ? 'i' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 's' : (c >= 61 && c <= 65) || (c >= 80 && c <= 82) ? 'r' : c >= 51 && c <= 55 ? 'd' : null);
const WET = { t: 'Storms', i: 'Icy rain', s: 'Snow', r: 'Rain', d: 'Drizzle' }, RANK = { t: 5, i: 4, s: 3, r: 2, d: 1 }, SKYWORD = { clear: 'Clear', partly: 'Partly sunny', cloud: 'Cloudy', fog: 'Foggy', drizzle: 'Drizzle', rain: 'Rain', snow: 'Snow', storm: 'Storms' };
const wetAt = o => { const w = wetOf(o.code); return !!w && o.p >= (w === 't' ? 30 : w === 'd' ? 70 : w === 'i' ? 40 : 50); };
const weatherOf = j => {
  const h = j?.hourly, d = j?.daily; if (!Array.isArray(h?.time) || !Array.isArray(d?.time) || !d.time.length) throw new Error('weather form');
  const f = dayOf(d.time[0]), num = (x, i) => (typeof x?.[i] === 'number' ? x[i] : null), minute = s => { const m = /T(\d\d):(\d\d)/.exec(s ?? ''); return m ? +m[1] * 60 + +m[2] : -1; };
  const days = d.time.map((t, i) => ({ code: num(d.weather_code, i), hi: num(d.temperature_2m_max, i), lo: num(d.temperature_2m_min, i), p: num(d.precipitation_probability_max, i) ?? 0, rise: minute(d.sunrise?.[i]), set: minute(d.sunset?.[i]), hours: Array(24).fill(null) }));
  h.time.forEach((t, i) => { const k = dayOf(t) - f, hr = +String(t).slice(11, 13), c = num(h.temperature_2m, i), code = num(h.weather_code, i); if (days[k] && hr >= 0 && hr < 24 && c != null && code != null) days[k].hours[hr] = { t: c, a: num(h.apparent_temperature, i) ?? c, p: num(h.precipitation_probability, i) ?? 0, code }; });
  const c = j.current;
  return { f, days, now: c && typeof c.temperature_2m === 'number' ? { t: c.temperature_2m, a: typeof c.apparent_temperature === 'number' ? c.apparent_temperature : c.temperature_2m, code: c.weather_code, light: !!c.is_day } : null };
};
const wxDay = (wx, day) => { const x = wx?.days?.[day - (wx?.f ?? 0)]; return x && x.hi != null && x.lo != null ? x : null; };
const wxHour = (wx, day, hr) => wxDay(wx, day)?.hours?.[hr] ?? null;
// a day in words: what the sky does from now (or 7 AM) to 9 PM
const dayStory = (wx, day, today, clock) => {
  const x = wxDay(wx, day); if (!x) return null;
  const from = day === today ? Math.min(21, Math.max(7, Math.floor(clock / 60))) : 7, hours = [];
  for (let h = from; h <= 21; h++) { const o = x.hours[h]; if (o) hours.push({ h, ...o }); }
  const wet = hours.filter(wetAt), sky = skyOf(x.code), damp = ['rain', 'snow', 'storm', 'drizzle'].includes(sky); let long, short, glyph;
  if (wet.length) { const k = wet.reduce((a, b) => (RANK[wetOf(b.code)] > RANK[wetOf(a.code)] ? b : a)), w = wetOf(k.code), s = wet[0].h, e = wet.at(-1).h + 1; short = WET[w]; glyph = skyOf(k.code); long = wet.length >= 10 ? WET[w] + ' most of the day' : s <= from ? WET[w] + ' likely until ' + hm(Math.min(e, 23) * 60) : WET[w] + ' likely after ' + hm(s * 60); }
  else { short = SKYWORD[damp ? 'cloud' : sky]; glyph = damp ? 'cloud' : sky; long = damp && x.p >= 30 ? short + ', ' + x.p + '% chance of ' + SKYWORD[sky].toLowerCase() : short; }
  const cold = hours.some(o => o.a <= -12), hot = hours.some(o => o.a >= 35);
  return { glyph, short, long: long + (cold ? ', bitter cold' : hot ? ', very hot' : ''), wet: wet.length > 0, from: wet[0]?.h ?? -1 };
};

// HIS CALENDAR (from the phone): busy times per day, as [start, end, title] in minutes
const busyOf = events => {
  const out = {};
  for (const e of events ?? []) {
    if (e.avail === 1 || !(e.end > e.begin)) continue;   // marked free
    if (e.allDay) { const a = Math.round(e.begin / DAY), b = Math.max(a + 1, Math.round(e.end / DAY)); for (let d = a; d < b; d++) (out[d] ??= []).push([0, 1440, e.title || 'Busy']); continue; }
    let s = e.begin;
    for (let guard = 0; s < e.end && guard < 40; guard++) { const d = dayOf(s), next = msOf(d + 1, 0), stop = Math.min(e.end, next), m0 = clockOf(s), m1 = stop >= next ? 1440 : clockOf(stop); (out[d] ??= []).push([m0, Math.max(m0 + 1, m1), e.title || 'Busy']); s = stop; }
  }
  for (const d in out) out[d].sort((x, y) => x[0] - y[0]);
  return out;
};
// HER SHIFTS (also in his calendar): entries whose title starts with the words he confirmed mark her work days. On those days
// family time is a window, 3:00 to 5:30 PM unless he moves it
const WIN = [900, 1050];
const SHIFTY = /\b(work|works|shift|shifts|on call|clinic|hospital|nights?)\b/i;
const shiftKey = title => String(title ?? '').split(/\s+[–—-]\s+|:\s|\s\(/)[0].trim();   // "Name work – Days" -> "Name work"
const shiftTest = prefix => { const p = keyOf(prefix ?? ''); return e => !!p && (keyOf(e?.title ?? '') + ' ').startsWith(p + ' '); };
const shiftGuess = events => {   // the shift entries he most likely means: a repeating title with a work word
  const n = new Map();
  for (const e of events ?? []) { const k = shiftKey(e?.title); if (!k || !SHIFTY.test(e.title)) continue; const o = n.get(keyOf(k)) ?? { key: k, title: e.title, n: 0 }; o.n++; n.set(keyOf(k), o); }
  return [...n.values()].filter(o => o.n >= 2).sort((a, b) => b.n - a.n)[0] ?? null;
};
const shiftDays = (events, isShift) => {   // each day a shift touches, as { t: its title }
  const out = {};
  for (const e of events ?? []) {
    if (!isShift(e) || !(e.end > e.begin)) continue;
    const a = e.allDay ? Math.round(e.begin / DAY) : dayOf(e.begin), b = e.allDay ? Math.max(a + 1, Math.round(e.end / DAY)) : dayOf(e.end - 1) + 1;
    for (let d = a; d < b && d < a + 3; d++) out[d] ??= { t: e.title || 'Work', ...(e.allDay ? {} : { s: d === a ? clockOf(e.begin) : 0, e: d === b - 1 ? clockOf(e.end - 1) + 1 : 1440 }) };   // 3.0: and its hours, for the line
  }
  return out;
};
// open, iffy (her work day, inside the window), out (her work day, outside it), a clash with his plans (with what), or not checked
const fitOf = (ev, cal) => {
  if (!cal || ev.day < cal.from || ev.day > cal.to) return { s: '?' };
  if (ev.deal) return { s: 'open' };
  let a = ev.start < 0 ? 540 : ev.start, e = ev.start < 0 ? 1200 : ev.end > ev.start ? ev.end : ev.start + 60;
  const work = cal.work?.[ev.day] ?? null, w = work ? cal.win?.[ev.day] ?? cal.w0 ?? WIN : null, car = ev.drive === true || driveThru(ev);
  let late = false;   // a drive-through that fits only because it may run past the window
  if (w) {   // an hour of it (all of it, if shorter) has to fall inside the window; his own plans are then checked there
    const end = car ? w[1] + 90 : w[1];   // 1.19: a drive-through (lights from the car) is short and fine in pajamas: up to 90 minutes past it, before bed, and half an hour is enough
    if (Math.min(e, end) - Math.max(a, w[0]) < Math.min(e - a, car ? 30 : 60)) return { s: 'out', why: a + e < w[0] + end ? 'shift' : 'bed', w, work };
    late = car && Math.min(e, w[1]) - Math.max(a, w[0]) < Math.min(e - a, 60);
    a = Math.max(a, w[0]); e = Math.min(e, end);
  }
  const need = Math.min(e - a, car ? 45 : 90);
  let x = a, best = 0, hit = null;
  for (const [s0, e0, title] of cal.busy[ev.day] ?? []) { const s = Math.max(0, s0 - BUF), t = Math.min(1440, e0 + BUF); if (t <= x || s >= e) continue; hit ??= { s: s0, e: e0, title }; if (s > x) best = Math.max(best, s - x); x = Math.max(x, t); }
  if (e > x) best = Math.max(best, e - x);
  if (hit && best < need) return { s: 'clash', by: hit };
  return w ? { s: 'iffy', w, work, near: hit, car: late } : { s: 'open', near: hit };
};

// BOOKING AHEAD: what needs a sign-up or tickets, and by when. The library posts when sign-up opens, and whether an event is full,
// on the event's own page; the other site says neither, so for its events the day to book by is an estimate, with its reason
const NEEDS = /\btickets?\b|\bregist(er|ration)\b|\bsign[- ]?up\b|\breserv(e|ation|ations)\b|\brsvp\b|\bsold[- ]out\b|\bsells? out\b|limited (space|spots|seats|seating|tickets|capacity)|space is limited|advance (purchase|tickets)|purchase (your )?tickets|\bbought online\b|\bbuy (them |your |car )?(passes |tickets )?online\b|no (gate|door) sales|\bpasses? (are|must be) (bought|purchased) (online|in advance|ahead|before)|\bonline only\b/i;   // 2.9: and passes bought online, with no gate sales
const NOT_NEEDED = /no (registration|tickets?|sign[- ]?ups?|rsvp)( is| are)? (needed|required|necessary)|(registration|sign[- ]?up) (is )?not (required|needed)|recommended but not required|drop[- ]in|just show up|no need to (register|sign up)|\b(tickets?|passes?) (are )?(sold |available |bought |purchased )?at the (door|gate)\b|\bpay at the (door|gate)\b/i;   // 2.9: and pay at the door
const noSignOf = (r, a) => NOT_NEEDED.test([r.title, a?.text ?? '', r.text ?? ''].join('\n'));   // 2.9: the listing says outright no sign-up or tickets
const RUSH = /santa|claus|breakfast|brunch|tea party|train\b|nutcracker|polar express|ballet|theat(er|re)|musical|on ice|circus|concert|\bshow\b|princess|character|camp\b|workshop/i;
const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const regOf = (html, now) => {   // the library event's own page, before its list of other events
  const main = plain(String(html).replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')).split(/Upcoming Events/i)[0];
  const m = /Registration opens\s+(?:[A-Z][a-z]+day,?\s+)?([A-Z][a-z]+)\.?\s+(\d{1,2}),?\s+(\d{4})\s+at\s+(\d{1,2}):(\d{2})\s*([ap])\.?\s*m/i.exec(main), mon = m ? MON.indexOf(m[1].slice(0, 3).toLowerCase()) : -1;
  return { opens: mon >= 0 ? msOf(dayAt(+m[3], mon + 1, +m[2]), (+m[4] % 12 + (/p/i.test(m[6]) ? 12 : 0)) * 60 + +m[5]) : null, full: /this event is full|registration is full|\bevent is full\b/i.test(main), closed: /registration (is )?(now )?closed/i.test(main), at: now };
};
const bookOf = (r, a, reg, today, now) => {
  if (r.deal) return null;
  const text = [r.title, a?.text ?? '', a?.cost ?? '', r.cost ?? ''].join('\n'), paid = !r.free && !!(r.cost || a?.cost || /\$\s?\d/.test(text)), rush = RUSH.test(r.title);
  const listed = (a?.cats ?? []).some(c => /advance registration|registration required|tickets? required|reservations? required/i.test(c));   // 2.9: the listing's own category
  if (!((r.src === 'L' && a?.signup) || listed || (NEEDS.test(text) && !NOT_NEEDED.test(text)) || (paid && rush))) return null;
  const how = r.src === 'L' || !paid ? 'Sign-up' : 'Tickets', full = !!reg?.full || /\bsold[- ]out\b/i.test(text), opens = reg?.opens > now ? reg.opens : null;
  if (full) return { how, state: 'full', by: today, risk: 3, why: r.src === 'L' ? 'The library says it’s full' : 'It says it’s sold out' };
  if (reg?.closed) return { how, state: 'closed', by: today, risk: 3, why: 'The library says sign-up has closed' };
  if (opens) return { how, state: 'soon', opens, by: dayOf(opens), risk: 2, why: 'The library opens sign-up then; spots can go fast' };
  if (r.src === 'L') return { how, state: 'open', by: Math.min(Math.max(today, r.day - 1), today + 2), risk: 2, why: reg ? 'Sign-up is open on the library’s page' : 'The library asks for a sign-up' };
  if (rush && paid) return { how, state: 'open', by: today, risk: 3, why: 'Shows and holiday events like this often sell out weeks ahead' };
  if (paid) return { how, state: 'open', by: Math.max(today, r.day - 14), risk: 2, why: 'Paid events can sell out: two weeks ahead is safe' };
  return { how, state: 'open', by: Math.max(today, r.day - 7), risk: 1, why: 'Spots may be limited: a week ahead is safe' };
};

// HOW URGENT TO BOOK (checkpoint 10). Not the event's date: when its spots usually run out. Each event that needs booking gets a lead
// (how many days before it the spots run out) and a chance of running out at all; book-by = its day minus the lead. The days left
// to book-by set the band: red 0–2, yellow 3–6, green 7–20, blue 21 and up. One that rarely runs out is blue, even on its own day.
// Leads come from the event's own words, its kind, how busy it looks, the weekend, and what the app saw before (history).
const BANDS = [['red', 2], ['yellow', 6], ['green', 20], ['blue', Infinity]];
const SCARCE = /few (tickets|seats|spots|places) (are )?left|almost (full|sold out)|selling fast|limited (number of )?(seats|seating|spots|space|tickets|availability)|only \d+ (tickets|seats|spots|places)|wait ?list|sells? out (fast|quickly)|do sell out|sold out (last|every|each) year|sells? out (every|each) year/i;
const LEADS = [   // what kinds of local events run out, how many days ahead, and how likely: estimates from local listings (see PLAN.md, 10)
  [/polar express/i, 42, .95, 'Polar Express trains sell out weeks ahead'],
  [/santa (train|express)|north pole express|holiday express|christmas train/i, 28, .9, 'Santa trains sell out weeks ahead'],
  [/keeneland kids club|brunch with buckles/i, 28, .9, 'Keeneland Kids Club holiday events sold out the last two years'],
  [/(breakfast|brunch|lunch|dinner|tea|cookies|story ?time) with (santa|mrs\.? claus|the grinch|the clauses|elsa|a princess)|(santa|grinch|claus|elf|princess)(’s|'s)? (breakfast|brunch|lunch|dinner|tea)|tea party|princess/i, 21, .85, 'Meals with Santa and tea parties have few seats'],
  [/nutcracker|ballet|theat(er|re)|musical|on ice|circus|concert|\bshow\b/i, 14, .7, 'Shows like this often sell out ahead'],
  [/\bcamp\b|workshop|\bclass\b|cooking/i, 10, .6, 'Classes and camps have few spots'],
  [/santa|claus|character|meet (and|&) greet/i, 10, .6, 'Visits with characters book up'],
];
const bandOf = left => BANDS.find(([, hi]) => left <= hi)[0];
const titleKey = t => keyOf(String(t ?? '').replace(/\b(19|20)\d\d\b/g, ''));
const wideKey = r => { const k = titleKey(r.title); return k.split(' ').length >= 3 ? 't|' + k : null; };   // by title only when it's specific (not just "Storytime")
const histOf = (r, hist) => hist?.[seriesOf(r)] ?? (wideKey(r) ? hist?.[wideKey(r)] : null) ?? null;
const urgencyOf = (r, a, reg, today, now, hist = null, busy = 1) => {
  const b = bookOf(r, a, reg, today, now); if (!b) return null;
  if (b.state === 'full' || b.state === 'closed') return { ...b, band: 'shut', left: 0, score: 1, p: 1, lead: 0, why: [b.why] };
  const why = [], h = histOf(r, hist), wk = partsOf(r.day).weekday;
  if (b.state === 'soon') {   // the library opens sign-up on a day: that day is the one to act
    const left = Math.max(0, b.by - today);
    return { ...b, band: bandOf(left), left, lead: r.day - b.by, p: .85, score: Math.min(1, .55 + .45 * (1 - left / 3)), why: [b.why] };
  }
  let lead = 7, p = .3;
  if (r.src === 'L') { lead = 3; p = .6; why.push('Library sign-ups fill in a few days'); }
  else if (b.how === 'Tickets') { lead = 14; p = .45; why.push('Paid events can sell out'); }
  for (const [re, l, q, w] of LEADS) if (re.test(r.title)) { lead = Math.max(lead, l); p = Math.max(p, q); why.unshift(w); break; }
  const text = r.title + '\n' + (a?.text ?? '');
  if (SCARCE.test(text)) { p = Math.max(p, .95); lead = Math.max(lead, r.day - today); why.unshift('It says spots go fast or are limited'); }
  if (Number.isFinite(h?.lead)) {   // lead 0: it sold out on its own day, which counts too
    const ago = h.y && h.y < partsOf(r.day).year ? 'last year' : 'before'; lead = Math.max(lead, h.lead + 2); p = Math.max(p, .9);
    why.unshift(!h.lead ? (ago === 'before' ? 'Has sold out on the day' : 'Sold out on the day last year') : 'Sold out ' + (h.lead >= 14 ? Math.round(h.lead / 7) + ' weeks' : h.lead === 1 ? '1 day' : h.lead + ' days') + ' ahead ' + ago);
  }
  else if ((h?.open ?? 0) >= 2) { p = Math.min(p, .25); why.unshift('It didn’t sell out before'); }
  lead = Math.round(lead * (.5 + .5 * p) * (1 + .12 * (busy - 1)) * (wk === 0 || wk === 6 ? 1.15 : 1));   // less sure, less lead; busier days and weekends run out sooner
  if (p < .35) return { ...b, band: 'blue', left: Infinity, lead, p, by: r.day, score: .2 * p, why: ['Rarely sells out', ...why.filter(x => !/can sell out|fill in/.test(x))] };
  const by = Math.max(today, r.day - lead), left = by - today, band = bandOf(left), [lo, hi] = band === 'red' ? [0, 2] : band === 'yellow' ? [3, 6] : band === 'green' ? [7, 20] : [21, 60];
  const score = Math.max(0, Math.min(1, .7 * (1 - (Math.min(left, hi) - lo) / (hi - lo + 1)) + .3 * p));   // within its band: 1 is the most urgent
  return { ...b, by, band, left, lead, p, score, why };
};
// what the app learns at each refresh: when a series first showed full or sold out (how many days ahead), and library dates that
// reached their day with spots open (only the library says when a date is full). Kept on the phone (and sent to her app), by series and by title, so next year's dates count too
const learnBook = (hist, rows, aboutOf, regOf, today, now) => {
  const out = { ...(hist ?? {}) }; let changed = false;
  for (const r of rows) {
    if (r.deal || r.day < today) continue;
    const b = bookOf(r, aboutOf(r), regOf(r), today, now); if (!b) continue;
    for (const k of [seriesOf(r), wideKey(r)].filter(Boolean)) {
      const h = out[k] ?? {};
      if (b.state === 'full') { const lead = r.day - today; if (!(h.lead >= lead) || h.y !== partsOf(r.day).year) { out[k] = { ...h, lead, y: partsOf(r.day).year, at: today }; changed = true; } }
      else if (r.src === 'L' && regOf(r) && r.day === today && b.state === 'open' && h.od !== r.day) { out[k] = { ...h, open: (h.open ?? 0) + 1, od: r.day }; changed = true; }
    }
  }
  return changed ? out : hist;
};

// OUTDOORS, and the weather there
const DRIVE = /drive[- ]?(thru|through|in)\b|from (the comfort of )?your car|southern lights/i, OUT = /\bhik(e|es|ing)\b|\btrails?\b|parade|nativity|\b5k\b|fun run|sledd?ing|egg hunt|pumpkin patch|corn maze|hayride|fireworks|bonfire|campfire|picnic|outdoor|tree lighting|light (walk|stroll)|stroll|nature walk|bird walk|stargaz|splash pad/i;
const OUTSIDE = /\bpark\b(?!ing)|garden|arboretum|\bfarm\b|orchard|\bzoo\b|sanctuary|springs|preserve|pinnacles|raven run|keeneland|\bfield\b|plaza|\bsquare\b|downtown|\blake\b|reservoir|\bcreek\b|nature/i, SOFTOUT = /festival|\bfair\b|market|\bwalk\b|skating|flurries|carnival/i, INSIDE = /indoor|library|museum|theat|opera|cent(er|re)\b|church|cathedral|chapel|\bmall\b|\bgym\b|ymca|ice center|planetarium|explorium|school|\bhall\b|arena|auditorium|studio|store|restaurant|cafe|home depot|lowe|barnes|bookstore|convention|hotel|lodge|bowling|trampoline|\blanes\b|\bhouse\b/i;
const driveThru = ev => DRIVE.test(ev.title + ' ' + ev.place);
const isOutdoor = (ev, about) => {
  const t = ev.title, w = ev.place ?? '';
  if (ev.deal || ev.drive === true || driveThru(ev) || /indoor/i.test(t)) return false;
  if (about?.inside === 1 && !OUT.test(t)) return false;
  if (about?.inside === -1 || OUT.test(t)) return true;
  if (ev.src === 'L' || INSIDE.test(w) || INSIDE.test(t)) return false;
  return OUTSIDE.test(w) || OUTSIDE.test(t) || SOFTOUT.test(t);
};
const riskOf = (ev, wx, about) => {
  if (!wx || !isOutdoor(ev, about)) return null;
  const from = ev.start < 0 ? 600 : ev.start - 60, to = ev.start < 0 ? 1020 : (ev.end > ev.start ? ev.end : ev.start + 120) + 60; let worst = null;
  for (let m = Math.floor(from / 60) * 60; m < to; m += 60) {
    const o = wxHour(wx, ev.day + Math.floor(m / 1440), (((m % 1440) + 1440) % 1440) / 60); if (!o) continue;
    const wet = wetAt(o), x = o.a <= -12 ? 'k' : o.a >= 35 ? 'h' : null, rank = wet ? RANK[wetOf(o.code)] + 1 : x ? 1 : 0;
    if (rank && (!worst || rank > worst.rank)) worst = { rank, k: wet ? wetOf(o.code) : x, p: o.p, t: o.a, at: m };
  }
  return worst;
};
// the weather at the event's hour (or noon for all-day ones)
const weatherAt = (ev, wx) => { const h = ev.start < 0 ? 12 : Math.min(23, Math.floor(ev.start / 60)), o = wxHour(wx, ev.day, h), x = wxDay(wx, ev.day); return o ? { ...o, h, sky: skyOf(o.code), set: x?.set ?? -1, dayP: x?.p ?? 0 } : null; };

// THE SCHOOL CALENDAR: Fayette County Public Schools, 2026-27 (the district's calendar; snow days can move the end)
const FCPS = { first: dayAt(2026, 8, 12), last: dayAt(2027, 5, 26), out: [
  [dayAt(2026, 9, 7), dayAt(2026, 9, 7), 'Labor Day'], [dayAt(2026, 9, 28), dayAt(2026, 10, 2), 'Fall break'], [dayAt(2026, 10, 5), dayAt(2026, 10, 5), 'No school'], [dayAt(2026, 11, 3), dayAt(2026, 11, 3), 'No school'],
  [dayAt(2026, 11, 25), dayAt(2026, 11, 27), 'Thanksgiving break'], [dayAt(2026, 12, 21), dayAt(2027, 1, 1), 'Winter break'], [dayAt(2027, 1, 4), dayAt(2027, 1, 4), 'No school'], [dayAt(2027, 1, 18), dayAt(2027, 1, 18), 'No school'],
  [dayAt(2027, 2, 15), dayAt(2027, 2, 15), 'No school'], [dayAt(2027, 3, 19), dayAt(2027, 3, 19), 'Maybe no school'] /* 3.0.1: off, unless it makes up a snow day */, [dayAt(2027, 4, 5), dayAt(2027, 4, 9), 'Spring break'], [dayAt(2027, 4, 12), dayAt(2027, 4, 12), 'No school'], [dayAt(2027, 5, 18), dayAt(2027, 5, 18), 'No school']], summerEnd: dayAt(2027, 8, 10) };
const schoolOn = day => {
  const wd = partsOf(day).weekday;
  if (day < FCPS.first) return { out: true, name: 'Summer break', known: day >= dayAt(2026, 5, 28) };
  if (day > FCPS.last) return { out: true, name: 'Summer break', known: day <= FCPS.summerEnd };
  const o = FCPS.out.find(([a, b]) => day >= a && day <= b);
  if (o) return { out: true, name: o[2], known: true };
  return { out: wd === 0 || wd === 6, name: wd === 0 || wd === 6 ? 'Weekend' : 'School day', known: true, weekend: wd === 0 || wd === 6 };
};
const backToSchool = day => { for (let d = day; d < day + 120; d++) { const s = schoolOn(d); if (!s.out) return d; if (!s.known) return null; } return null; };

// HOLIDAYS, worked out
const nthWd = (y, m, wd, n) => { const first = dayAt(y, m, 1), shift = (wd - partsOf(first).weekday + 7) % 7; return first + shift + (n - 1) * 7; };
const lastWd = (y, m, wd) => { const last = dayAt(y, m + 1, 1) - 1; return last - ((partsOf(last).weekday - wd + 7) % 7); };
const easter = y => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return dayAt(y, mo, da); };
const HOLIDAYS = new Map();
const holidaysOf = y => [[dayAt(y, 1, 1), 'New Year’s Day'], [nthWd(y, 1, 1, 3), 'Martin Luther King Jr. Day'], [dayAt(y, 2, 14), 'Valentine’s Day'], [nthWd(y, 2, 1, 3), 'Presidents’ Day'], [dayAt(y, 3, 17), 'St. Patrick’s Day'], [easter(y), 'Easter'], [nthWd(y, 5, 6, 1), 'Kentucky Derby'], [nthWd(y, 5, 0, 2), 'Mother’s Day'], [lastWd(y, 5, 1), 'Memorial Day'], [nthWd(y, 6, 0, 3), 'Father’s Day'], [dayAt(y, 6, 19), 'Juneteenth'], [dayAt(y, 7, 4), 'Independence Day'], [nthWd(y, 9, 1, 1), 'Labor Day'], [dayAt(y, 10, 31), 'Halloween'], [dayAt(y, 11, 11), 'Veterans Day'], [nthWd(y, 11, 4, 4), 'Thanksgiving'], [dayAt(y, 12, 24), 'Christmas Eve'], [dayAt(y, 12, 25), 'Christmas Day'], [dayAt(y, 12, 31), 'New Year’s Eve']];
const holidayOn = day => { const y = partsOf(day).year; if (!HOLIDAYS.has(y)) HOLIDAYS.set(y, new Map(holidaysOf(y))); return HOLIDAYS.get(y).get(day) ?? null; };

// THE CROWD ESTIMATE. No attendance numbers are published for these events, so this adds up what is known to move crowds.
const LEVELS = ['Light', 'Moderate', 'Busy', 'Very busy'];
const BASE = ['Storytimes are small, cozy groups', 'Shows fill seats, then cap there', 'Holiday events draw some of the biggest crowds', 'Hands-on events have a steady flow', 'Active events have a steady flow', 'Family events draw a fair crowd'];
const crowdOf = (ev, { wx, dates = 1, about } = {}) => {
  const k = ev.kind, reasons = [], p = partsOf(ev.day), wd = p.weekday, weekend = wd === 0 || wd === 6, st = ev.start, daytime = st < 0 || st < 17 * 60, sch = schoolOn(ev.day), hol = holidayOn(ev.day), out = isOutdoor(ev, about);
  let s = [22, 45, 50, 32, 32, 38][k];
  const add = (n, why) => { s += n; reasons.push({ n, why }); };
  reasons.push({ n: 0, why: BASE[k] });
  if (/sensory[- ]friendly|quiet (hour|time)|low[- ]sensory|calm(er)? hours?/i.test(ev.title)) add(-15, 'Sensory-friendly hours keep the crowd small on purpose');
  if (weekend) add(daytime ? 12 : 8, daytime ? 'Weekend daytime is the busiest time for family outings' : 'Weekend evening');
  else if (sch.out && sch.known && daytime) add(12, sch.name + ': school-age kids are free on a weekday');
  else if (wd === 5 && st >= 17 * 60) add(8, 'Friday evening');
  else if (!sch.out && st >= 510 && st < 900) add(-12, 'School day: mostly little ones and their grown-ups');
  if (hol === 'Christmas Day' || hol === 'Thanksgiving' || hol === 'New Year’s Day') add(k === 2 ? 6 : -14, k === 2 ? hol + ': a holiday outing for many families' : hol + ': most families are home');
  else if (hol === 'Christmas Eve') add(k === 2 ? 8 : -8, k === 2 ? 'Christmas Eve outing' : 'Christmas Eve: many families are busy at home');
  else if (hol && !weekend && /Day$/.test(hol) && !/Valentine|Patrick|Mother|Father|Christmas|Halloween/.test(hol)) add(10, hol + ': a day off for many parents');
  if (k === 2 && p.month === 12 && p.n >= 17 && p.n <= 23) add(12, 'The last week before Christmas is the peak for holiday events');
  if (ev.free) add(6, 'Free events draw more people'); else if (ev.cost || about?.cost) add(-5, 'Paid entry thins the crowd');
  if (about?.signup) add(-10, 'Sign-up caps the group size');
  if (dates >= 10) add(-10, 'It runs on ' + dates + ' days, so crowds spread out'); else if (dates <= 1 && k !== 0) add(8, 'One date only, so everyone comes at once');
  const w = weatherAt(ev, wx), risk = out ? riskOf(ev, wx, about) : null;
  if (risk) add(-15, 'Bad weather keeps people away from outdoor events');
  else if (w && out && w.a >= 15 && w.a <= 27 && w.p < 30) add(weekend ? 10 : 5, 'Nice weather brings people outside');
  else if (w && !out && !(ev.drive === true || driveThru(ev)) && (weekend || sch.out) && (wetAt(w) || w.a <= 0)) add(8, (wetAt(w) ? 'Rain' : 'Cold') + ' pushes families indoors');
  if (weekend && st >= 600 && st < 720) add(4, 'Late morning is peak time for young kids');
  if (ev.drive === true || driveThru(ev)) reasons.push({ n: 0, why: 'Drive-thru: busy means a line of cars at the gate, longest after dark on weekends' });
  s = Math.max(5, Math.min(95, Math.round(s)));
  const level = s < 35 ? 0 : s < 55 ? 1 : s < 72 ? 2 : 3;
  return { s, level, word: LEVELS[level], reasons: [reasons[0], ...reasons.slice(1).sort((a, b) => Math.abs(b.n) - Math.abs(a.n))].slice(0, 5) };
};

// LOADING: every source, side by side; a source that fails keeps what was there before
const pool = async (items, n, f) => { const out = []; let i = 0; await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const k = i++; try { out[k] = await f(items[k], k); } catch (e) { out[k] = e instanceof Error ? e : new Error(String(e)); } } })); return out; };
const lexfun = async (get, today, onPage) => {
  const first = tableOf(await get(LIST)), rows = [...first.rows]; let last = first.last, n = 2, ok = true;
  if (!last) throw new Error('calendar form');
  onPage?.(rows);
  while (n <= first.pages && n <= 16 && last < today + AHEAD) {
    const pages = [n, n + 1, n + 2].filter(k => k <= first.pages && k <= 16); n += 3;
    for (const p of await pool(pages, 3, k => get(LIST + '?pno=' + k).then(tableOf))) { if (p instanceof Error) { ok = false; continue; } rows.push(...p.rows); last = Math.max(last, p.last); }
    onPage?.(rows);
    if (!ok) break;
  }
  return { rows, upto: ok && (n > first.pages || last >= today + AHEAD) ? today + AHEAD : last };
};
const library = async (get, today) => {
  const blocks = []; for (let b = Math.floor(today / BLOCK); b * BLOCK <= today + AHEAD; b++) blocks.push(b);
  const got = await pool(blocks, 4, async b => { const list = JSON.parse(await get(libUrl(b * BLOCK))); if (!Array.isArray(list)) throw new Error('library form'); return list.map(libraryRow).filter(r => r && Math.floor(r.day / BLOCK) === b); });
  return { rows: got.filter(Array.isArray).flat(), blocks: blocks.filter((b, i) => Array.isArray(got[i])), failed: got.filter(x => x instanceof Error).length, err: got.find(x => x instanceof Error) ?? null };
};
// keep each event once: the same title, day, time and place from two pages of one source is one event (2.6: two sources' are D.twins')
const tidy = rows => { const seen = new Set(), out = []; for (const r of rows.sort((a, b) => a.day - b.day || a.start - b.start || a.title.localeCompare(b.title))) { const twin = [r.src + (r.sid ?? ''), keyOf(r.title), r.day, r.start, keyOf(r.place)].join('|'); if (seen.has(twin) || seen.has(r.id)) continue; seen.add(twin); seen.add(r.id); out.push(r); } return out; };
const merge = (old, fresh, today, covers) => tidy([...(old ?? []).filter(r => r.day >= today && !covers(r)), ...fresh.filter(r => !r.off && r.day >= today && r.day <= today + AHEAD + 2)]);
const seriesOf = r => r.src + '|' + keyOf(r.title) + '|' + keyOf(r.place);

// HOW ACTIVE: 1 low (mostly sitting), 2 medium (on your feet), 3 high (hikes, sports, jumping). The title decides first, then the
// place, then the event's own words; with no clue, its kind does.
const ACT = [
  [DRIVE, 1, 'You stay in your car'],
  [/\bhik(e|es|ing)\b|trail (walk|run)/i, 3, 'A trail hike'],
  [/\b(5|10) ?k\b|fun run|\brace\b|marathon|\btrot\b/i, 3, 'A run or a race'],
  [/\bclimb|boulder|ninja|parkour|obstacle/i, 3, 'Climbing'],
  [/skat(e|es|ing)\b/i, 3, 'Skating'],
  [/sledd?(ing)?\b|\bski(ing)?\b|snowboard/i, 3, 'Sledding or skiing'],
  [/\bbik(e|es|ing)\b|cycling|\bbmx\b/i, 3, 'Biking'],
  [/kayak|canoe|paddl/i, 3, 'Paddling'],
  [/\bbaby (time|play|story|bounce)|\blapsit|mother goose|\btummy time/i, 1, 'On your lap'],
  [/trampoline|sky ?zone|leapers|bounc(e|y) (house|castle|zone|park)|inflatables?\b|\bjump/i, 3, 'Jumping'],
  [/open gym|gymnastic|tumbl|\bcheer/i, 3, 'Tumbling and running around'],
  [/soccer|basketball|baseball|softball|football|volleyball|tennis|pickleball|lacrosse|hockey|\bgolf|martial|karate|taekwondo|dodgeball|\bsports?\b/i, 3, 'Sports'],
  [/\bswim/i, 3, 'Swimming'],
  [/boot ?camp|workout|zumba|fitness/i, 3, 'A workout'],
  [/yoga|movement|danc(e|ing)/i, 2, 'Moving to music'],
  [/story ?walk|walk[- ]?(thru|through)|light walk|stroll|nature walk|bird walk|scavenger|egg hunt|parade/i, 2, 'Some walking'],
  [/story ?time|lapsit|book club|read(ing)? to|puppet|bingo|trivia|chess|homework/i, 1, 'Mostly sitting'],
  [/\bshows?\b|theat(er|re)|concert|symphony|orchestra|ballet|nutcracker|musical|\bopera\b|movie|\bfilm\b|matinee|magic|circus/i, 1, 'A seated show'],
  [/tea party|breakfast|brunch|\blunch\b|dinner|santa|claus|photos? with|meet (and|&) greet/i, 1, 'A sit-down visit'],
  [/craft|lego|\barts?\b|paint|draw|workshop|\bclass\b|cook|bak(e|ing)|\bsew|knit|clay|pottery|science|\bste(a)?m\b/i, 1, 'A table activity, mostly sitting'],
  [/party|celebrat|\bbash\b/i, 2, 'A party, on your feet'],
  [/\bzoo\b|aquarium|museum|exhibit|festival|\bfair\b|market|carnival|winter village|garden|\bfarm\b|orchard|pumpkin|corn maze|hayride|pony|\bpark\b/i, 2, 'Walking around'],
  [/play ?(date|group|time)|open play|playground|splash|discover|explor/i, 2, 'Playtime, on the move']];
const ACTKIND = [[1, 'Mostly sitting'], [1, 'A seated show'], [2, 'Some walking'], [1, 'A table activity, mostly sitting'], [3, 'Running around'], [2, 'Some moving around']];
const actOf = (r, about) => {
  if (r.drive === true) return { n: 1, why: 'You stay in your car' };   // 2.7: the lights guide's, whatever their names say
  for (const s of [r.title, r.place ?? '', about?.text ?? '']) for (const [re, n, why] of ACT) if (re.test(s)) return { n, why };
  const [n, why] = ACTKIND[r.kind] ?? ACTKIND[5]; return { n, why };
};

// HARD WITH A LITTLE ONE (a baby or a toddler): trail hikes, races, climbing, skating, sports, workouts, and programs for older
// children. Anything made for babies or toddlers (or strollers) never is; "all ages welcome" alone doesn't make a hike one.
const HARD = [[/\bhik(e|es|ing)\b/i, 'a trail hike'], [/\b(5|10) ?k\b|fun run|\brace\b|marathon/i, 'a run or a race'], [/\bclimb|boulder|ninja|parkour/i, 'climbing'],
  [/skat(e|es|ing)\b/i, 'skating'], [/sledd?(ing)?\b|\bski(ing)?\b|snowboard/i, 'sledding or skiing'], [/\bbik(e|es|ing)\b|cycling|\bbmx\b/i, 'biking'], [/kayak|canoe|paddl/i, 'paddling'],
  [/soccer|basketball|baseball|softball|football|volleyball|tennis|pickleball|lacrosse|hockey|\bgolf|martial|karate|taekwondo|dodgeball/i, 'a sport for older kids'], [/boot ?camp|workout|zumba|fitness/i, 'a workout'],
  [/\b(teens?|tweens?)\b|adults? only|\b(18|21) ?\+|\bgrades? ?(\d|k\b)|kindergarten and up|\bages? ([4-9]|1\d) ?(\+|and up|or older|(to|-|–) ?\d+)/i, 'for older kids']];
const TINY = /bab(y|ies)|toddler|infant|\btots?\b|little leapers|lapsit|stroller|\b0 ?(to|-|–) ?\d|under ?[2-5]\b|[2-5] and under/i, OLDER = /^\s*(children|tween|teen|adult)/i;
const babyHard = (r, about) => {
  const words = (r.title + ' ' + (about?.text ?? '')).replace(/\b(not|no|isn.t|aren.t|never|without)\b[^.\n]{0,24}\b(strollers?|toddlers?|bab(y|ies)|infants?)\b/gi, ''), ages = String(about?.agesLong || about?.ages || '').split(/,\s*/).filter(Boolean);
  // made for little ones: its own words say so, or every age group it lists is babies or toddlers (a list that only includes toddlers among
  // older groups is a family listing: a trail hike tagged "Toddlers, Preschoolers, Elementary" is still a trail hike)
  if (r.tots || TINY.test(words) || (ages.length && ages.every(a => /bab|toddler|infant/i.test(a)))) return '';
  if (ages.length && ages.every(a => OLDER.test(a))) { const m = /(\d+)\s*[-–]\s*(\d+)\s*y/i.exec(ages.join(' ')); return m ? 'for ages ' + m[1] + ' to ' + m[2] : 'for older kids'; }
  for (const [re, why] of HARD) if (re.test(words)) return why;
  return '';
};

// 1.19: DRIVE-THROUGHS: lights seen from the car. Known by their own words (title, place or details) or by name
const isDrive = (ev, about) => !!ev && (driveThru(ev) || DRIVE.test(about?.text ?? ''));

// 1.19: HOLIDAY LIGHTS that no event calendar lists: the public ones in Lex Fun 4 Kids' Holiday Lights Guide (read 21 Dec 2026), and
// Lights Under Louisville (its 2026 listing). One row a night through each season; Southern Lights comes from the calendar itself.
// Displays at private homes stay on the guide, which these rows link to. The dates are this season's: update them each November
const GUIDE = SITE + 'christmas-lights-lexington-central-ky/', GUIDE_SRC = 'Lex Fun 4 Kids’ Holiday Lights Guide';
const LIGHTS = [
  { k: 'lightuplex', title: 'Light Up Lex: drive-in Christmas light show', place: 'Ashland Avenue Baptist Church', addr: '483 W. Reynolds Road, Lexington, KY 40503', from: [2026, 12, 1], to: [2026, 12, 31], start: 1080, end: 1320, free: true, url: GUIDE, src: GUIDE_SRC,
    text: 'A free drive-in Christmas light show set to music. Stay in your car and tune the radio to 89.5 FM.\nNightly, 6 to 10 pm, December 1 to 31.' },
  { k: 'station20', title: 'Fire Station #20 Christmas light show', place: 'Lexington Fire Station #20', addr: '3001 Arrowhead Drive, Lexington, KY 40514', from: null, to: [2026, 12, 31], start: 1050, end: -1, free: true, url: GUIDE, src: GUIDE_SRC,
    text: 'The firefighters’ light show, set to music: watch from your car and tune the radio to 91.1 FM. It starts daily at 5:30 pm, through the end of the year.\nFree. If you like, bring a new, unwrapped toy for their toy drive. Please don’t park in the grass, and turn off your headlights.' },
  { k: 'luville', title: 'Lights Under Louisville: drive-through lights in a cavern', place: 'Louisville Mega Cavern', addr: '1841 Taylor Ave, Louisville, KY 40213', town: 'Louisville', from: [2026, 11, 13], to: [2027, 1, 2], start: 540, end: 1320, xmas: [1050, 1320], url: 'https://lightsunderlouisville.com/', src: 'Lights Under Louisville’s 2026 listing',
    text: 'A 30-minute drive through underground passages lit with more than 7 million lights.\nCar passes (from $42.99) are bought online before you go; there are no gate sales. Open daily, 9 am to 10 pm; Christmas Day, 5:30 to 10 pm.' }];
const holidayLights = today => {
  const rows = [];
  for (const L of LIGHTS) {
    const a = L.from ? dayAt(...L.from) : today, b = dayAt(...L.to);
    for (let d = Math.max(a, today); d <= Math.min(b, today + AHEAD); d++) {
      const p = partsOf(d), [s, e] = L.xmas && p.month === 12 && p.n === 25 ? L.xmas : [L.start, L.end];
      rows.push({ id: 'G:' + L.k + ':' + d, src: 'G', slug: L.k, title: L.title, kind: 2, free: !!L.free, tots: false, deal: false, day: d, start: s, end: e, place: L.place, town: L.town ?? '', url: L.url, many: b > a, drive: true, from: L.src,
        about: { text: L.text, ages: 'All ages', addr: L.addr, img: '', geo: null, inside: 0, cats: [], cost: L.free ? 'Free' : '' } });
    }
  }
  return rows;
};

// 1.20: KNOWN PLACES that a listing gets wrong. Southern Lights (Lex Fun 4 Kids' own page, read 22 Dec 2026): the drive starts at the Kentucky
// Horse Park's Campground Entrance, not at the park's main gate, and it's closed on Christmas Day, a night the calendar still lists
const KNOWN = [{ m: /^southern lights\b(?!.*\b(5k|stroll|run|race|walk)\b)/i, where: 'Campground Entrance, Kentucky Horse Park', addr: '3785 Campground Road, Lexington, KY 40511', closed: [[12, 25]],
  tips: [['pin', 'Go in at the Campground Entrance, 3785 Campground Road. The drive starts there, not at the park’s main gate.'], ['car', 'From I-75, Exit 115 (Newtown Pike) skips the backup at Exit 120.'], ['calx', 'Closed on Christmas Day.']] }];
const knownOf = r => (r?.title && KNOWN.find(k => k.m.test(r.title))) || null;
const closedOn = r => { const k = knownOf(r); if (!k?.closed) return false; const p = partsOf(r.day); return k.closed.some(([m, n]) => p.month === m && p.n === n); };

// 1.19: SEARCH. Every word typed has to turn up, in any order: as a word of the event (its title, place, town, kind, ages or details),
// the start or the end of one ("story" finds "Storytime", "ball" finds "baseball"), its singular or plural, a word that means the same here
// ("holiday" or "xmas" for "Christmas", "drive thru" for "drive-through"), or, when no event has the word at all, with one slip of the keys
// (two in long words). Little words ("the", "near", "events") don't count. A day in it ("Christmas Eve", "tonight", "Saturday", "Dec 24",
// "12/24") picks that day. When no event has every word, the ones with the most of them are shown, and the app says so
const STOP = new Set(('a an and the of at in on for to with near by from my our me us we i is are be some any this that these those there here what where whats ' +
  'event events thing things stuff something do go see find want like please lexington lex ky kentucky').split(' '));
const ALSO = { christmas: 'xmas christmastime holiday holidays santa nativity yuletide noel', xmas: 'christmas christmastime holiday holidays santa',
  holiday: 'christmas xmas', light: 'lights lighting lit illumination illuminations illuminated glow lantern lanterns twinkle candlelight',
  drivethrough: 'drivethru drivein driveby carload', drivethru: 'drivethrough drivein driveby carload', drivein: 'drivethrough drivethru', driveby: 'drivethrough drivethru drivein',
  kid: 'kids children child childrens family families', child: 'children kid kids childrens family families', children: 'child kid kids childrens family families',
  family: 'families kid kids children', movie: 'movies film films cinema screening', film: 'films movie movies cinema screening', theater: 'theatre', theatre: 'theater',
  indoor: 'indoors inside', outdoor: 'outdoors outside', free: 'nocost nocharge', storytime: 'stories story', pajama: 'pajamas pjs', pj: 'pajama pajamas pjs' };
const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’'`]/g, '').replace(/&/g, ' and ')
  .replace(/\bdrive[\s-]*(thru|through)\b/g, 'drivethrough').replace(/\bdrive[\s-]*in\b/g, 'drivein').replace(/\bdrive[\s-]*by\b/g, 'driveby').replace(/[^a-z0-9]+/g, ' ').trim();
const stem = w => w.length > 4 && w.endsWith('ies') ? w.slice(0, -3) + 'y' : w.length > 4 && /(ch|sh|x|z|ss)es$/.test(w) ? w.slice(0, -2) : w.length > 3 && w.endsWith('s') && !/(ss|us|is)$/.test(w) ? w.slice(0, -1) : w;
// the words an event can be found by: each word, its singular, and each two neighbours run together ("story time" is also "storytime")
const hayOf = text => { const w = norm(text).split(' ').filter(Boolean), set = new Set(); for (let i = 0; i < w.length; i++) { set.add(w[i]); set.add(stem(w[i])); if (i + 1 < w.length) set.add(w[i] + w[i + 1]); } return { set, words: [...set] }; };
// how many single-key slips apart two words are (a swap of neighbours counts as one); gives up past k
const slips = (a, b, k) => {
  if (Math.abs(a.length - b.length) > k) return k + 1;
  let p2 = null, p = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const c = [i]; let low = i;
    for (let j = 1; j <= b.length; j++) { let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1); c.push(v); low = Math.min(low, v); }
    if (low > k) return k + 1; p2 = p; p = c;
  }
  return p[b.length];
};
// a day in the search: the words it took, and the days it means
const whenOf = (query, today) => {
  let s = ' ' + norm(query) + ' ', day = null, to = null, label = '';
  const year = partsOf(today).year, next = (mo, n) => { const x = dayAt(year, mo, n); return x < today ? dayAt(year + 1, mo, n) : x; };
  const take = (re, f) => { if (day !== null) return; const m = re.exec(s); if (!m) return; const r = f(m); if (!r) return; [day, to, label] = r; s = s.replace(m[0], ' '); };
  const slash = /\b(\d{1,2})\/(\d{1,2})\b/.exec(query);
  if (slash && +slash[1] >= 1 && +slash[1] <= 12 && +slash[2] >= 1 && +slash[2] <= 31) { const x = next(+slash[1], +slash[2]); day = to = x; label = sayDay(x, { weekday: 'long', month: 'long', day: 'numeric' }); s = s.replace(' ' + +slash[1] + ' ' + +slash[2] + ' ', ' ').replace(' ' + slash[1] + ' ' + slash[2] + ' ', ' '); }
  take(/ (christmas|xmas) eve /, () => { const x = next(12, 24); return [x, x, 'Christmas Eve']; });
  take(/ (christmas|xmas) day /, () => { const x = next(12, 25); return [x, x, 'Christmas Day']; });
  take(/ new ?years? eve /, () => { const x = next(12, 31); return [x, x, 'New Year’s Eve']; });
  take(/ new ?years? day /, () => { const x = next(1, 1); return [x, x, 'New Year’s Day']; });
  take(/ tonight /, () => [today, today, 'Tonight']);
  take(/ today /, () => [today, today, 'Today']);
  take(/ tomorrow /, () => [today + 1, today + 1, 'Tomorrow']);
  take(/ (this )?weekend /, () => { const wd = partsOf(today).weekday, a = wd === 0 || wd === 6 ? today : today + 6 - wd, b = wd === 0 ? today : a + 1; return [a, b, 'This weekend']; });
  take(/ (sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)(day|sday|nesday|rsday|urday)? /, m => { const x = today + (('sunmontuewedthufrisat'.indexOf(m[1].slice(0, 3)) / 3 - partsOf(today).weekday + 7) % 7); return [x, x, sayDay(x, { weekday: 'long' })]; });
  take(/ (jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|nov|november|dec|december) (\d{1,2})(st|nd|rd|th)? /, m => { const n = +m[2]; if (n < 1 || n > 31) return null; const x = next(MON.indexOf(m[1].slice(0, 3)) + 1, n); return [x, x, sayDay(x, { weekday: 'long', month: 'long', day: 'numeric' })]; });
  return { day, to, label, rest: s.trim() };
};
const finder = (query, today) => {
  const when = whenOf(query, today), words = [...new Set(norm(when.rest).split(' ').filter(w => w && !STOP.has(w)))];
  const grow = (set, key) => { for (const x of (ALSO[key] ?? '').split(' ')) if (x) { set.add(x); set.add(stem(x)); } };
  const terms = words.map(q => { const s = stem(q), also = new Set([q, s]); grow(also, q); grow(also, s); return { q, s, also, k: q.length >= 8 ? 2 : q.length >= 5 ? 1 : 0, fuzzy: false }; });
  const hit = (t, h) => {
    for (const x of t.also) if (h.set.has(x)) return true;
    if (t.q.length >= 3) for (const w of h.words) if (w.startsWith(t.q) || (t.s.length >= 3 && w.startsWith(t.s)) || (t.q.length >= 4 && (w.endsWith(t.q) || (t.s.length >= 4 && w.endsWith(t.s))))) return true;
    if (t.fuzzy) for (const w of h.words) if (w.length >= 4 && slips(w, t.q, t.k) <= t.k) return true;
    return false;
  };
  return { words, when,
    // a word no event has at all is likely a slip of the keys: then a near word counts, and so does what a near known word means
    prep(hays) { for (const t of terms) if (t.k && !hays.some(h => hit(t, h))) { t.fuzzy = true; for (const key of Object.keys(ALSO)) if (slips(key, t.q, t.k) <= t.k) { t.also.add(key); grow(t.also, key); } } },
    count(h) { let n = 0; for (const t of terms) if (hit(t, h)) n++; return n; } };
};

root.D = { ZONE, DAY, AHEAD, BLOCK, LIST, PAGE, LIB, WX, KINDS, LEVELS, SKYWORD, WET, FCPS, BANDS, urgencyOf, learnBook, histOf,
  dayAt, dayOf, partsOf, sayDay, isoOf, clockOf, msOf, hm, span, setClock, plain, paras, keyOf, kind, kindOf, tableOf, icalOf, costOf, siteOf, ownWords, noSignOf, libUrl, libraryRow, PLACES, placeOf, wikiOf, wikiUrls,
  skyOf, wetOf, wetAt, weatherOf, wxDay, wxHour, dayStory, busyOf, WIN, shiftKey, shiftTest, shiftGuess, shiftDays, fitOf, regOf, bookOf, driveThru, isDrive, holidayLights, GUIDE, knownOf, closedOn, hayOf, finder, whenOf, isOutdoor, riskOf, actOf, babyHard, weatherAt, schoolOn, backToSchool, holidayOn, holidaysOf, crowdOf, pool, lexfun, library, tidy, merge, seriesOf };
})(typeof window !== 'undefined' ? window : globalThis);
