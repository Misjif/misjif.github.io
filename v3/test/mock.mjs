// A stand-in for the app's sites on the test machine, with made-up events dated from today, so the test needs no internet.
// The test build fetches http://127.0.0.1:9334/<site's host>/<path> in place of https://<site's host>/<path>.
import http from 'node:http'; import zlib from 'node:zlib';
const DAY = 86400000, pad = n => String(n).padStart(2, '0');
const lex = ms => { const p = {}; for (const { type, value } of new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short' }).formatToParts(new Date(ms))) p[type] = value; return p; };
const t0 = Date.now() + (Number(process.env.FE_CLOCK_OFF) || 0), days = Array.from({ length: 45 }, (_, i) => { const p = lex(t0 + i * DAY); return { i, m: +p.month, d: +p.day, y: +p.year, wd: p.weekday, iso: p.year + '-' + pad(p.month) + '-' + pad(p.day) }; });   // 3.8: from the phone's pinned clock (phone.sh), when it has one
const us = x => pad(x.m) + '/' + pad(x.d) + '/' + x.y;
// made-up events: [name, place, from minute or -1, to minute, free, days (offsets) ]
const EVENTS = [
  ['Test Storytime', 'Maple Street Books, Lexington Ky', 630, 660, true, days.map(x => x.i).filter(i => i < 30)],
  ['Winter Lights Drive', 'Kentucky Horse Park, Lexington KY', 1050, 1320, false, [0, 1, 2, 3, 4, 5, 6, 7, 8]],
  ['Puppet Show Spectacular', 'Downtown Theatre, Lexington KY', 840, 900, true, [2]],
  ['Saturday Nature Hike', 'Raven Run Nature Sanctuary, Lexington KY', 600, 720, true, [1, 8, 15]],
  ['Open Gym for Toddlers', 'Bounce Gym, Lexington KY', 600, 780, false, [0, 1, 3, 5, 7]],
  ['Science Saturday', 'Test Science Center, Lexington KY', 600, 840, true, [5, 12]],
  ['Holiday Festival', 'Main Street Park, Georgetown KY', 600, 960, true, [6]],
  ['Santa Breakfast', 'Test Hall, Lexington KY', 540, 660, false, [9], 'Breakfast with Santa. Tickets are $15 per person, and it sells out every year.'],
];
const longDay = x => new Date(t0 + x.i * DAY).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/New_York' }).replace(/, (\d{4})$/, ' $1');
const list = page => {
  const from = page === 1 ? 0 : 10 * (page - 1), to = Math.min(44, from + 9);
  let h = '<!DOCTYPE html><html><head><title>Local Events</title></head><body><h3>Upcoming Featured Events</h3>';
  for (const x of days.slice(from, to + 1)) {
    h += '<h2>' + x.wd + ', ' + x.m + '/' + x.d + '/' + x.y + '</h2><table class="events-table"><tbody>';
    h += '<tr><td><a href="https://lexfun4kids.com/events/categories/free/" title="Free">&#x1f193;</a></td><td>' + us(x) + '<br />All Day</td><td><a href="https://lexfun4kids.com/events/click-here-for-todays-kids-eat-free-cheap-deals-' + x.iso + '/">Click HERE for today&#8217;s Kids Eat Free/Cheap Deals</a></td></tr>';
    h += '<tr><td></td><td>' + us(x) + '<br />All Day</td><td><a href="https://lexfun4kids.com/events/todays-lexington-public-library-events-' + x.iso + '/">Today&#8217;s Lexington Public Library Events</a></td></tr>';
    for (const [name, place, a, b, free, on] of EVENTS) if (on.includes(x.i)) {
      const tm = m => (Math.floor(m / 60) % 12 || 12) + ':' + pad(m % 60) + ' ' + (m < 720 ? 'am' : 'pm');
      h += '<tr><td>' + (free ? '<a href="https://lexfun4kids.com/events/categories/free/" title="Free">&#x1f193;</a>' : '') + '</td><td>' + us(x) + '<br />' + tm(a) + ' - ' + tm(b) + '</td><td><a href="https://lexfun4kids.com/events/' + name.toLowerCase().replace(/\W+/g, '-') + '-' + x.iso + '/">' + name + '</a><br /><i>' + place + '</i></td></tr>';
    }
    h += '</tbody></table>';
  }
  return h + '<span class="em-pagination"><a href="/local-events/?pno=1">1</a> <a href="/local-events/?pno=2">2</a> <a href="/local-events/?pno=3">3</a> <a href="/local-events/?pno=4">4</a> <a href="/local-events/?pno=5">5</a></span></body></html>';
};
// 2.13.1: what an event's organizer says today, added by the test (/_say?slug=…&words=…): "Tonight is SOLD OUT."
const SAY = {}, sayOf = slug => Object.entries(SAY).find(([k]) => slug.startsWith(k))?.[1] ?? '';
// 2.13.1: an event's page, laid out as the real site's are, with what the morning's check must not take for this event's news: words in
// the scripts, the site's own disclaimer at the end of every page, the events before and after it, and the posts beside it
const evPage = (slug, { cost = '$8 per child', site = '' } = {}) => { const name = EVENTS.find(([n]) => slug.startsWith(n.toLowerCase().replace(/\W+/g, '-')))?.[0] ?? 'An event';
  return '<!DOCTYPE html><html><head><title>' + name + ' - Test Site</title><script>var EM = {"bb_booked":"Sold Out","cancelled":"Event cancelled"};</script></head><body><nav><a href="/">Home</a></nav><main><ul><li>Test Site .</li></ul>' +
    '<p><strong>Date/Time</strong><br>Date(s) - today<br>Cost: ' + cost + '</p><p><strong>Location</strong><br><a href="/l">here</a></p><p><strong>Categories</strong></p><ul><li><a>Toddlers</a></li></ul><div><p>A made-up event. ' + sayOf(slug) + '</p></div>' +
    (site ? '<h3>Event Website</h3>Event Website: <a href="' + site + '" target="_blank">' + site + '</a>' : '') + '<p>Download the event (.ics format): <a href="https://lexfun4kids.com/events/' + slug + '/ical/">iCal</a></p>' +
    '<p>Disclaimer: please check with the organizer, as events can be cancelled and details can change after we add them.</p><div><a>Previous article</a><h3>Winter Concert (SOLD OUT)</h3><a>Next article</a><h3>Cookie Night, postponed</h3></div></main>' +
    '<aside><h3>Recent Posts</h3><h3>Breakfast with Santa: sold out!</h3><h3>Skate night cancelled</h3></aside></body></html>'; };
const ical = slug => { const e = EVENTS.find(([n]) => slug.startsWith(n.toLowerCase().replace(/\W+/g, '-'))) ?? EVENTS[0]; const inside = !/hike|festival|lights/i.test(e[0]);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', 'UID:' + slug + '@test', 'SUMMARY:' + e[0], 'DESCRIPTION:' + (e[6] ?? 'A made-up event for the app\'s test. Bring the whole family\\, all ages welcome.\\n\\nSecond paragraph of the description.') + (sayOf(slug) && '\\n\\n' + sayOf(slug)), 'CATEGORIES:Age Range,Toddlers,Preschoolers,' + (inside ? 'Indoor Activity' : 'Outdoor Activity') + (e[4] ? ',FREE' : ''), 'LOCATION:' + e[1].replace(/, Lexington K[yY]$/, '') + '\\, 100 Test Rd\\, Lexington\\, KY\\, 40509\\, United States', 'GEO:38.03;-84.44', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'); };
const library = req => {
  // the app asks in blocks of four days, so a block can start before today: answer for the days of it this stand-in has (from today on)
  const q = JSON.parse(req), end = new Date(Date.parse(q.date + 'T12:00:00Z') + q.days * DAY).toISOString().slice(0, 10), out = [];
  for (const x of days.filter(x => x.iso >= q.date && x.iso < end)) {
    out.push({ id: String(9000000 + x.i * 10), title: 'Library Baby Time', sub_title: '', description: 'Songs and books for babies.', long_description: '<p>Songs, rhymes and books for babies and their grown-ups.</p>', event_start: x.iso + ' 10:00:00', event_end: x.iso + ' 10:30:00', event_type: 'INPERSON', private_event: '0', changed: '0', location: 'Test Branch', location_id: '1', venues: 'Story Room', venue_name: '', registration_cost: '0', allow_reg: '0', event_image: '', url: 'https://lexpublib.libnet.info/event/' + (9000000 + x.i * 10), tagsArray: ['Storytime'], agesArray: ['Babies (0-18 months)'] });
    if (x.i % 3 === 1) out.push({ id: String(9000001 + x.i * 10), title: 'LEGO Build Club', sub_title: '', description: 'Build with LEGO.', long_description: '<p>Build anything with our LEGO bricks.</p><p>Registration is required.</p>', event_start: x.iso + ' 16:00:00', event_end: x.iso + ' 17:00:00', event_type: 'INPERSON', private_event: '0', changed: '0', location: 'Test Branch', location_id: '1', venues: 'Meeting Room', venue_name: '', registration_cost: '0', allow_reg: '1', event_image: '', url: 'https://lexpublib.libnet.info/event/' + (9000001 + x.i * 10), tagsArray: ['STEAM'], agesArray: ['Preschool (3-5 years)', 'Children (6-11 years)'] });
    out.push({ id: String(9000003 + x.i * 10), title: 'Homework Help', sub_title: '', description: 'Help with homework.', long_description: '<p>Drop in for homework help for grades 1 to 6.</p>', event_start: x.iso + ' 15:30:00', event_end: x.iso + ' 16:30:00', event_type: 'INPERSON', private_event: '0', changed: '0', location: 'Test Branch', location_id: '1', venues: 'Meeting Room', venue_name: '', registration_cost: '0', allow_reg: '0', event_image: '', url: 'https://lexpublib.libnet.info/event/' + (9000003 + x.i * 10), tagsArray: ['Education'], agesArray: ['Children (6-11 years)'] });   // for older kids: folded away for a little one
    out.push({ id: String(9000002 + x.i * 10), title: 'Adult Book Talk', sub_title: '', description: 'For grown-ups.', long_description: '', event_start: x.iso + ' 18:00:00', event_end: x.iso + ' 19:00:00', event_type: 'INPERSON', private_event: '0', changed: '0', location: 'Test Branch', location_id: '1', venues: '', venue_name: '', registration_cost: '0', allow_reg: '0', event_image: '', url: '', tagsArray: [], agesArray: ['Adults'] });
  }
  return out;
};
const weather = () => {
  const time = [], temp = [], app = [], pp = [], code = [], dt = [], hi = [], lo = [], pmax = [], dcode = [], rise = [], set = [];
  for (const x of days.slice(0, 16)) {
    dt.push(x.iso); const rainy = x.i === 1, snowy = x.i === 3;
    let mx = -99, mn = 99, pm = 0;
    for (let h = 0; h < 24; h++) { const c = 2 + 6 * Math.sin((h - 9) / 24 * 2 * Math.PI) + (x.i % 4), p = rainy && h >= 13 ? 80 : snowy ? 60 : 5, k = rainy && h >= 13 ? 63 : snowy ? 73 : h > 9 && h < 16 ? 2 : 0; time.push(x.iso + 'T' + pad(h) + ':00'); temp.push(+c.toFixed(1)); app.push(+(c - 4).toFixed(1)); pp.push(p); code.push(k); mx = Math.max(mx, c); mn = Math.min(mn, c); pm = Math.max(pm, p); }
    hi.push(+mx.toFixed(1)); lo.push(+mn.toFixed(1)); pmax.push(pm); dcode.push(rainy ? 63 : snowy ? 73 : 2); rise.push(x.iso + 'T07:50'); set.push(x.iso + 'T17:25');
  }
  return { current: { temperature_2m: 4.5, apparent_temperature: 1.2, weather_code: 2, is_day: 1 }, hourly: { time, temperature_2m: temp, apparent_temperature: app, precipitation_probability: pp, weather_code: code }, daily: { time: dt, weather_code: dcode, temperature_2m_max: hi, temperature_2m_min: lo, precipitation_probability_max: pmax, sunrise: rise, sunset: set } };
};
const WIKI = { batchcomplete: true, query: { pages: [{ title: 'Kentucky Horse Park', extract: 'A made-up line about the park, for the test.' }, { title: 'Raven Run Nature Sanctuary', extract: 'A made-up line about the sanctuary, for the test.' }] } };
// 2.3: the map's stand-ins. A tile is a light square with white "roads"; the Geocoder puts an address near downtown by its words
const crcT = [...Array(256)].map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = b => { let c = 0xFFFFFFFF; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const chunk = (t, d) => { const n = Buffer.alloc(4), c = Buffer.alloc(4), td = Buffer.concat([Buffer.from(t), d]); n.writeUInt32BE(d.length); c.writeUInt32BE(crc(td)); return Buffer.concat([n, td, c]); };
const tilePng = (x, y) => { const w = 256, raw = Buffer.alloc((w * 3 + 1) * w);
  for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const o = j * (w * 3 + 1) + 1 + i * 3, v = i === 0 || j === 0 ? [196, 202, 210] : (i + x * 37) % 97 < 4 || (j + y * 53) % 89 < 4 ? [255, 255, 255] : (x + y) % 2 ? [233, 237, 229] : [226, 232, 222]; raw[o] = v[0]; raw[o + 1] = v[1]; raw[o + 2] = v[2]; }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(w, 4); ih[8] = 8; ih[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]); };
const geoOf = q => { if (!q || /online|virtual/i.test(q)) return null; let h = 0; for (const c of q) h = (h * 31 + c.charCodeAt(0)) >>> 0; return [38.04 + ((h % 1000) / 1000 - .5) * .12, -84.5 + ((Math.floor(h / 1000) % 1000) / 1000 - .5) * .16].map(v => +v.toFixed(5)); };
const tileHeads = [];
// 2.3: an event page to share into the app: its details in the page's own event data (JSON-LD)
const shared = () => '<html><head><title>The Nutcracker Jr. | Lex Fun 4 Kids</title><script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', '@type': 'TheaterEvent', name: 'The Nutcracker Jr.', startDate: days[3].iso + 'T10:00:00', endDate: days[3].iso + 'T11:00:00',
  location: { '@type': 'Place', name: 'Example Playhouse', address: { '@type': 'PostalAddress', streetAddress: '100 Example Way', addressLocality: 'Lexington', addressRegion: 'KY', postalCode: '40507' } }, offers: { '@type': 'Offer', price: '10', priceCurrency: 'USD' } }) + '</script></head><body><h1>The Nutcracker Jr.</h1></body></html>';
// 2.6: one of his own event sources, on a made-up site (".test" goes to this stand-in in test builds): a page whose Subscribe link
// is its calendar feed. Its Science Saturdays are Lex Fun 4 Kids' too (one event from two sources); its dance party is its own; the
// grown-ups' trivia night stays out
const studio = () => { const d8 = x => x.iso.replace(/-/g, ''), sat = days.find(x => x.wd === 'Sat'), L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'X-WR-CALNAME:Bluegrass Dance Studio', 'X-WR-TIMEZONE:America/New_York'];
  for (const i of [5, 12]) L.push('BEGIN:VEVENT', 'UID:science-' + i + '@studio.test', 'DTSTART;TZID=America/New_York:' + d8(days[i]) + 'T100000', 'DTEND;TZID=America/New_York:' + d8(days[i]) + 'T140000', 'SUMMARY:Science Saturday at the Center', 'LOCATION:Test Science Center\\, Lexington\\, KY', 'END:VEVENT');
  L.push('BEGIN:VEVENT', 'UID:dance@studio.test', 'DTSTART;TZID=America/New_York:' + d8(sat) + 'T090000', 'DTEND;TZID=America/New_York:' + d8(sat) + 'T094500', 'RRULE:FREQ=WEEKLY;COUNT=5', 'SUMMARY:Toddler Dance Party', 'LOCATION:Bluegrass Dance Studio\\, 55 W Main St\\, Lexington\\, KY 40507', 'DESCRIPTION:Music and movement for ages 1 to 4.', 'END:VEVENT');
  L.push('BEGIN:VEVENT', 'UID:trivia@studio.test', 'DTSTART;TZID=America/New_York:' + d8(days[2]) + 'T200000', 'SUMMARY:Adults Only Trivia Night', 'LOCATION:Bluegrass Dance Studio', 'END:VEVENT', 'END:VCALENDAR');
  return L.join('\r\n'); };
// 2.12: OpenStreetMap's parking around a point: a private lot (the closest, left out), a free lot, a paid garage, a shop's lot, one too far.
// 3.7: the garage is open around the clock, so a plan the step makes late in the evening (90 minutes on, then Running late) still has it
const overpass = q => {
  const m = /around:\d+,([-\d.]+),([-\d.]+)/.exec(q); if (!m) return JSON.stringify({ elements: [] });   // 3.6: asked 900 m around (400 when that's too many)
  const la = +m[1], lo = +m[2], n = (id, dla, dlo, tags) => ({ type: 'node', id, lat: +(la + dla).toFixed(6), lon: +(lo + dlo).toFixed(6), tags: { amenity: 'parking', ...tags } });
  return JSON.stringify({ version: 0.6, elements: [n(1, .00005, 0, { access: 'private', name: 'Private Lot' }), n(2, .0011, 0, { name: 'Free Lot', fee: 'no', access: 'yes', opening_hours: '24/7' }),
    { type: 'way', id: 3, center: { lat: la, lon: +(lo + .0034).toFixed(6) }, tags: { amenity: 'parking', parking: 'multi-storey', name: 'Test Garage', fee: 'yes', opening_hours: '24/7', capacity: '600' } },
    n(4, -.0007, 0, { access: 'customers', name: 'Store Lot' }), n(5, .02, 0, { name: 'Too Far' })] });
};
const seen = [];
http.createServer((q, s) => {
  const u = new URL(q.url, 'http://x'), [, host, ...rest] = u.pathname.split('/'), path = '/' + rest.join('/');
  seen.push(host + path + u.search); let body = null, type = 'text/html';
  // 2.13: Add from a link's reasons and routes: a link that lands on Facebook's sign-in page, a refusal, and a Google Maps route's short
  // link (made-up stops; the app reads them from the address it's sent to, and never fetches Google)
  if (host === 'lexfun4kids.com' && path === '/fe-test/wall') { s.writeHead(302, { location: 'https://www.facebook.com/login/?next=https%3A%2F%2Fwww.facebook.com%2Fevents%2F123%2F' }); s.end(); return; }
  if (host === 'lexfun4kids.com' && path === '/fe-test/gone') { s.writeHead(403, { 'content-type': 'text/html; charset=utf-8' }); s.end('<html><body>Forbidden</body></html>'); return; }
  if (host === 'lexfun4kids.com' && path === '/fe-test/route') { s.writeHead(302, { location: 'https://www.google.com/maps/dir/Example+Cocoa+&+Cream+(Main)/100+Example+Way/Example+Park+on+the+Branch/200+Sample+Rd/Example+Cocoa+&+Cream+(Main)/data=!4m32!4m31!1m5!1m4!1s0x0:0x1!8m2!3d38.0100001!4d-84.5000001!1m5!1m4!1s0x0:0x2!8m2!3d38.0200002!4d-84.4900002!1m5!1m4!1s0x0:0x3!8m2!3d38.0300003!4d-84.4800003!1m5!1m4!1s0x0:0x4!8m2!3d38.0400004!4d-84.4700004!1m5!1m4!1s0x0:0x1!8m2!3d38.0100001!4d-84.5000001!3e0' }); s.end(); return; }
  if (host === 'lexfun4kids.com' && path === '/local-events/') body = list(+(u.searchParams.get('pno') ?? 1));
  else if (host === 'lexfun4kids.com' && /^\/events\/[\w-]+\/ical\/$/.test(path)) { body = ical(path.split('/')[2]); type = 'text/calendar'; }
  else if (host === 'lexfun4kids.com' && path === '/events/the-nutcracker-jr/') body = shared();
  // 2.9: the Santa breakfast's page gives the organizer's own page, where its tickets are ("Event Website")
  else if (host === 'lexfun4kids.com' && /^\/events\/santa-breakfast-[\w-]+\/$/.test(path)) body = evPage(path.split('/')[2], { cost: '$15 per person', site: 'https://santa-tickets.test/breakfast' });
  else if (host === 'lexfun4kids.com' && /^\/events\/winter-lights-drive-[\w-]+\/$/.test(path)) body = evPage(path.split('/')[2], { cost: '$20 a car', site: 'https://winter-lights.test/tickets' });   // 2.13.1: one with its own ticket page today, for the morning's check
  else if (host === 'lexfun4kids.com' && /^\/events\/[\w-]+\/$/.test(path)) body = evPage(path.split('/')[2]);
  // a library event's own page: the LEGO club in one day is full; in four days, its sign-up opens in three days at 9 AM; the list of other events below is not its own
  else if (host === 'lexpublib.libnet.info' && /^\/event\/\d+$/.test(path)) { const i = (+path.split('/')[2] - 9000001) / 10; body = '<html><body><h1>LEGO Build Club</h1>' + (i === 1 ? '<p>This event is full</p>' : i === 4 ? '<p>Registration opens ' + longDay(days[3]) + ' at 9:00am</p>' : '<p>Register for this event</p>') + '<h2>Upcoming Events</h2><p>This event is full</p><p>Registration opens Monday, January 5 2026 at 9:00am</p></body></html>'; }
  else if (host === 'lexpublib.libnet.info' && path === '/eeventcaldata') { body = JSON.stringify(library(u.searchParams.get('req'))); type = 'application/json'; }
  else if (host === 'bluegrass-studio.test' && path === '/events/') body = '<html><head><title>Events | Bluegrass Dance Studio</title></head><body><h1>Classes and events</h1><p>Our calendar: <a href="webcal://bluegrass-studio.test/calendar.ics">Subscribe to our calendar</a></p></body></html>';
  else if (host === 'bluegrass-studio.test' && path === '/calendar.ics') { body = studio(); type = 'text/calendar'; }
  else if (host === 'api.open-meteo.com') { body = JSON.stringify(weather()); type = 'application/json'; }
  else if (host === 'en.wikipedia.org') { body = JSON.stringify(WIKI); type = 'application/json'; }
  else if (host === 'overpass-api.de' && path === '/api/interpreter') { body = overpass(u.searchParams.get('data') ?? ''); type = 'application/json'; }   // 2.12: parking
  else if (host === '_say') { const k = u.searchParams.get('slug') ?? ''; if (u.searchParams.get('words')) SAY[k] = u.searchParams.get('words'); else delete SAY[k]; body = JSON.stringify(SAY); type = 'application/json'; }
  else if (host === '_seen') { body = JSON.stringify(seen); type = 'application/json'; }
  else if (host === 'tile.openstreetmap.org' && /^\/\d+\/\d+\/\d+\.png$/.test(path)) { tileHeads.push({ ua: q.headers['user-agent'] ?? '', ref: q.headers.referer ?? '' }); const [, , x, y] = path.split(/[/.]/); body = tilePng(+x, +y); type = 'image/png'; }
  else if (host === 'geo') { const at = geoOf(u.searchParams.get('q')); if (at) { body = JSON.stringify(at); type = 'application/json'; } }
  else if (host === '_tiles') { body = JSON.stringify(tileHeads); type = 'application/json'; }
  if (body == null) { s.writeHead(404); s.end('not here'); return; }
  s.writeHead(200, { 'content-type': type === 'image/png' ? type : type + '; charset=utf-8' }); s.end(body);
}).listen(9334, '127.0.0.1', () => console.log('stand-in sites on 9334, first day ' + days[0].iso));
