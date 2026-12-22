// A stand-in for the app's sites on the test machine, with made-up events dated from today, so the test needs no internet.
// The test build fetches http://127.0.0.1:9334/<site's host>/<path> in place of https://<site's host>/<path>.
import http from 'node:http';
const DAY = 86400000, pad = n => String(n).padStart(2, '0');
const lex = ms => { const p = {}; for (const { type, value } of new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short' }).formatToParts(new Date(ms))) p[type] = value; return p; };
const t0 = Date.now(), days = Array.from({ length: 45 }, (_, i) => { const p = lex(t0 + i * DAY); return { i, m: +p.month, d: +p.day, y: +p.year, wd: p.weekday, iso: p.year + '-' + pad(p.month) + '-' + pad(p.day) }; });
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
const ical = slug => { const e = EVENTS.find(([n]) => slug.startsWith(n.toLowerCase().replace(/\W+/g, '-'))) ?? EVENTS[0]; const inside = !/hike|festival|lights/i.test(e[0]);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', 'UID:' + slug + '@test', 'SUMMARY:' + e[0], 'DESCRIPTION:' + (e[6] ?? 'A made-up event for the app\'s test. Bring the whole family\\, all ages welcome.\\n\\nSecond paragraph of the description.'), 'CATEGORIES:Age Range,Toddlers,Preschoolers,' + (inside ? 'Indoor Activity' : 'Outdoor Activity') + (e[4] ? ',FREE' : ''), 'LOCATION:' + e[1].replace(/, Lexington K[yY]$/, '') + '\\, 100 Test Rd\\, Lexington\\, KY\\, 40509\\, United States', 'GEO:38.03;-84.44', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n'); };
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
const seen = [];
http.createServer((q, s) => {
  const u = new URL(q.url, 'http://x'), [, host, ...rest] = u.pathname.split('/'), path = '/' + rest.join('/');
  seen.push(host + path + u.search); let body = null, type = 'text/html';
  if (host === 'lexfun4kids.com' && path === '/local-events/') body = list(+(u.searchParams.get('pno') ?? 1));
  else if (host === 'lexfun4kids.com' && /^\/events\/[\w-]+\/ical\/$/.test(path)) { body = ical(path.split('/')[2]); type = 'text/calendar'; }
  else if (host === 'lexfun4kids.com' && /^\/events\/[\w-]+\/$/.test(path)) body = '<html><body><p><strong>Date/Time</strong> today</p><p><strong>Cost:</strong> $8 per child</p><p><strong>Location</strong> here</p></body></html>';
  // a library event's own page: the LEGO club in one day is full; in four days, its sign-up opens in three days at 9 AM; the list of other events below is not its own
  else if (host === 'lexpublib.libnet.info' && /^\/event\/\d+$/.test(path)) { const i = (+path.split('/')[2] - 9000001) / 10; body = '<html><body><h1>LEGO Build Club</h1>' + (i === 1 ? '<p>This event is full</p>' : i === 4 ? '<p>Registration opens ' + longDay(days[3]) + ' at 9:00am</p>' : '<p>Register for this event</p>') + '<h2>Upcoming Events</h2><p>This event is full</p><p>Registration opens Monday, January 5 2026 at 9:00am</p></body></html>'; }
  else if (host === 'lexpublib.libnet.info' && path === '/eeventcaldata') { body = JSON.stringify(library(u.searchParams.get('req'))); type = 'application/json'; }
  else if (host === 'api.open-meteo.com') { body = JSON.stringify(weather()); type = 'application/json'; }
  else if (host === 'en.wikipedia.org') { body = JSON.stringify(WIKI); type = 'application/json'; }
  else if (host === '_seen') { body = JSON.stringify(seen); type = 'application/json'; }
  if (body == null) { s.writeHead(404); s.end('not here'); return; }
  s.writeHead(200, { 'content-type': type + '; charset=utf-8' }); s.end(body);
}).listen(9334, '127.0.0.1', () => console.log('stand-in sites on 9334, first day ' + days[0].iso));
