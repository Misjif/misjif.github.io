// 3.6, plan 10-parking.md, P3: the parking rules, checked in Node against the real map answers saved in answers/ (P2) and small made-up
// cases. It loads the page's own code the way the stand-in loads data.js: data.js as it is, and from tix.js what's between PARKING-RULES-START
// and PARKING-RULES-END. Nothing is asked of any server.
//   node tools/park/check.mjs          the checks on this version; writes tools/park/picks.md, the app's pick for each venue, for the owner
//   node tools/park/check.mjs --old    the same checks on the version before (git HEAD's tix.js, 2.12 to 3.5): most fail, as they should
// The made-up cases are labelled as such; the venues' points and lots are OpenStreetMap's (© OpenStreetMap contributors, ODbL).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), v3 = path.resolve(here, '../..'), assets = path.join(v3, 'app/src/main/assets');
const OLD = process.argv.includes('--old'), NOW = Date.parse('2026-12-27T12:00:00-05:00');
const ctx = vm.createContext({ console, URL, Intl });
vm.runInContext(fs.readFileSync(path.join(assets, 'data.js'), 'utf8'), ctx, { filename: 'data.js' });
const D = ctx.D; Object.assign(ctx, { DAYMS: 86400000, now: () => NOW, cap: s => s.charAt(0).toUpperCase() + s.slice(1) });
const day = (y, m, d) => D.dayAt(y, m, d), SAT = day(2027, 1, 9), TUE = day(2027, 1, 12);   // a Saturday and a Tuesday in January
let run;   // (answer, venue, visit) → { pick, sure, L } with the lots as each version shows them
if (!OLD) {
  const src = fs.readFileSync(path.join(assets, 'tix.js'), 'utf8'), a = src.indexOf('// PARKING-RULES-START'), b = src.indexOf('// PARKING-RULES-END');
  if (a < 0 || b < a) throw new Error('tix.js has no PARKING-RULES block');
  vm.runInContext(src.slice(a, b) + '\nglobalThis.R = { parkRead, parkChoose, parkWords, spotParse, spotNear, walkMin, lotFee, PARKASK, PARKAT };', ctx, { filename: 'tix.js (rules)' });
  run = (ans, v, vis, o = {}) => { const A0 = ctx.R.parkRead(JSON.stringify(ans), v.at), c = ctx.R.parkChoose(v, A0, vis, o); return { ...c, all: A0.L, kept: A0 }; };
} else {
  const src = execSync('git show HEAD:v3/app/src/main/assets/tix.js', { cwd: v3, encoding: 'utf8' }), a = src.indexOf('// PARKING NEAR A PLAN'), b = src.indexOf('const lotName');
  let reply = ''; Object.assign(ctx, { store: { get: (k, d) => d, set() { } }, S: {}, WEB: false, A: null, IDS: { closedOn: () => false }, endOf: pl => pl.end, srcOf: () => ({}), whereTo: () => '', evGeo: () => null, geoOf: () => null, geoKey: q => q, GEO: {}, geoDue: () => false, geoSave() { }, call: async () => 'null', paintSheet() { }, get: async () => reply });
  vm.runInContext(src.slice(a, b) + '\nglobalThis.O = { parkAsk, parkPicks };', ctx, { filename: 'tix.js@HEAD' });
  // the old question: lots only, 800 m, and the server stops at 60 (out body center 60), in its own order (qt), not by distance
  run = (ans, v, vis) => { const els = (ans.elements ?? []).filter(e => e.tags?.amenity === 'parking' && dist(v.at, [e.lat ?? e.center?.lat, e.lon ?? e.center?.lon]) <= 800).slice(0, 60); reply = ans.remark || ans.html ? (ans.html ?? JSON.stringify({ ...ans, elements: els })) : JSON.stringify({ ...ans, elements: els });
    return ctx.O.parkAsk(v.at).then(L0 => { const L = ctx.O.parkPicks({ day: vis.day, start: vis.a, end: vis.e }, v.at, L0); return { pick: L[0] ?? null, sure: L[0] ? 'shown first' : '', L, all: L0, kept: L0 }; }); };
}
const dist = (a, b) => { const R = 6371000, r = x => x * Math.PI / 180, dl = r(b[0] - a[0]), dn = r(b[1] - a[1]), h = Math.sin(dl / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const vis0 = (o = {}) => ({ day: SAT, wd: 6, a: 630, e: 720, kid: true, busy: false, no: [], hard: [], ...o });
// made-up places: a point downtown, and lots so many meters east (+) or north (n)
const P0 = [38.04, -84.5], east = m => [P0[0], +(P0[1] + m / (111320 * Math.cos(P0[0] * Math.PI / 180))).toFixed(6)], north = (m, e = 0) => [+(P0[0] + m / 110540).toFixed(6), east(e)[1]];
const lot = (id, at, tags) => ({ type: 'node', id, lat: at[0], lon: at[1], tags: { amenity: 'parking', ...tags } });
const names = L => (L ?? []).map(x => x.n || '(no name)');
const results = []; let failed = 0;
const check = async (name, f) => { let ok = false, why = ''; try { const r = await f(); ok = r === true || r?.ok === true; why = r?.why ?? ''; } catch (e) { why = 'threw: ' + e.message; } if (!ok) failed++; results.push((ok ? 'ok    ' : 'FAIL  ') + name + (why ? ' (' + why + ')' : '')); };
const answers = fs.readdirSync(path.join(here, 'answers')).filter(f => f.endsWith('.json')).map(f => JSON.parse(fs.readFileSync(path.join(here, 'answers', f), 'utf8')));
const venueOfA = j => ({ at: j.geo.at, n: j.venue.n, w: j.venue.n + ' ' + [].concat(j.venue.q).join(' ') + ' ' + j.geo.name });

await check('The own lot at 40 m beats the public one at 200 m (made up)', async () => {
  const r = await run({ elements: [lot(1, east(200), { name: 'City Lot', access: 'yes', fee: 'no' }), lot(2, north(40), { name: 'Library Parking', operator: 'Lexington Public Library', access: 'customers' })] }, { at: P0, n: 'Eastside Library', w: 'Eastside Library' }, vis0());
  return { ok: r.pick?.n === 'Library Parking', why: 'picked ' + (r.pick?.n ?? 'nothing') };
});
await check('…and on the real map, the Central Library gets its own garage', async () => { const j = answers.find(x => x.venue.id === 'lib-central'), r = await run(j, venueOfA(j), vis0()); return { ok: /library/i.test(r.pick?.n ?? ''), why: 'picked ' + (r.pick?.n ?? 'nothing') }; });
await check('Another shop’s customer lot is never offered as a pick (made up, and every real venue)', async () => {
  const r = await run({ elements: [lot(1, east(30), { access: 'customers', operator: 'Pazzo’s Pizza' }), lot(2, east(300), { name: 'Short Street Lot', access: 'yes' })] }, { at: P0, n: 'Story Hour Books', w: 'Story Hour Books' }, vis0());
  if (/pazzo/i.test(r.pick?.op ?? '') || (!r.pick?.n && r.pick)) return { ok: false, why: 'picked the pizza place’s lot' };
  for (const j of answers) { const x = await run(j, venueOfA(j), vis0({ kid: false })); const p = x.pick; if (p && /^(customers|destination)$/i.test(p.acc ?? '') && !p.own && x.sure !== 'sure') return { ok: false, why: j.venue.id + ': ' + (p.n || p.op) }; }
  return true;
});
await check('Private, permit, closed and too-far lots never show (made up)', async () => {
  const r = await run({ elements: [lot(1, east(20), { name: 'Private Lot', access: 'private' }), lot(2, east(30), { name: 'Permit Lot', access: 'permit' }), lot(3, east(40), { name: 'Weekday Lot', access: 'yes', opening_hours: 'Mo-Fr 08:00-17:00' }), lot(4, east(1100), { name: 'Far Lot', access: 'yes' }), lot(5, east(300), { name: 'Open Lot', access: 'yes' })] }, { at: P0, n: 'A Toy Shop', w: 'A Toy Shop' }, vis0());
  return { ok: names(r.L).join() === 'Open Lot', why: 'shows ' + names(r.L).join(', ') };
});
await check('A lot that closes during the event is left out (made up: closes at noon, the event is 11 to 1)', async () => {
  const r = await run({ elements: [lot(1, east(60), { name: 'Morning Lot', access: 'yes', opening_hours: 'Mo-Su 08:00-12:00' }), lot(2, east(250), { name: 'All Day Lot', access: 'yes' })] }, { at: P0, n: 'A Toy Shop', w: 'A Toy Shop' }, vis0({ a: 660, e: 780 }));
  return { ok: !names(r.L).includes('Morning Lot'), why: 'shows ' + names(r.L).join(', ') };
});
await check('With 300 lots in the answer, the closest is still found (made up; the real Central Library has 238)', async () => {
  const els = []; for (let i = 0; i < 299; i++) els.push(lot(10 + i, north(500 + (i % 40) * 10, -300 + (i % 23) * 25), { name: 'Lot ' + i, access: 'yes' })); els.push(lot(9, east(60), { name: 'Closest Lot', access: 'yes' }));
  const r = await run({ elements: els }, { at: P0, n: 'A Toy Shop', w: 'A Toy Shop' }, vis0());
  return { ok: r.pick?.n === 'Closest Lot', why: 'picked ' + (r.pick?.n ?? 'nothing') + ', of ' + (r.all?.length ?? 0) + ' it saw' };
});
await check('A remark, an HTML error page, no list: a failure, nothing kept; an empty list: nothing found', async () => {
  const v = { at: P0, n: 'A Toy Shop', w: 'A Toy Shop' }, bad = [{ remark: 'runtime error: Query timed out in "query" at line 1 after 25 seconds.', elements: [lot(1, east(500), { name: 'Far Lot', access: 'yes' })] }, { html: '<!DOCTYPE html><html><body>504 Gateway Timeout</body></html>' }, { version: 0.6 }];
  for (const b of bad) { let kept = null; try { kept = (await run(b, v, vis0())).kept; } catch { } if (kept && (kept.L ?? kept).length !== undefined) return { ok: false, why: 'kept an answer from ' + (b.remark ? 'a remark' : b.html ? 'an HTML page' : 'no list') }; }
  const e = await run({ elements: [] }, v, vis0()); return { ok: !e.pick && !e.L.length, why: 'empty: ' + names(e.L).join() };
});
await check('Across a highway: shown, never picked (made up: a motorway between the door and the lot)', async () => {
  const hw = { type: 'way', id: 77, tags: { highway: 'motorway' }, geometry: [north(-400, 75), north(400, 75)].map(([lat, lon]) => ({ lat, lon })) };
  const r = await run({ elements: [lot(1, east(150), { name: 'Over The Road Lot', access: 'yes', fee: 'no' }), hw] }, { at: P0, n: 'A Toy Shop', w: 'A Toy Shop' }, vis0());
  return { ok: !r.pick && names(r.L).includes('Over The Road Lot') && (r.L[0]?.across === 'h'), why: 'picked ' + (r.pick?.n ?? 'nothing') + ', shows ' + names(r.L).join(', ') };
});
await check('…and no real venue’s pick is across a highway or the tracks', async () => { for (const j of answers) for (const kid of [true, false]) { const x = await run(j, venueOfA(j), vis0({ kid })); if (x.pick?.across) return { ok: false, why: j.venue.id + ': ' + (x.pick.n || 'a lot') + ' ' + x.pick.across }; } return true; });
await check('“Free” only when the data says so: every lot shown at every venue', async () => {
  if (OLD) { for (const j of answers) { const x = await run(j, venueOfA(j), vis0()); for (const l of x.L) if (l.fee === 'free' && !(j.elements.find(e => e.tags?.amenity === 'parking' && Math.abs((e.lat ?? e.center?.lat) - l.at[0]) < 1e-4)?.tags?.fee === 'no')) return { ok: false, why: j.venue.id }; } return true; }
  for (const j of answers) { const x = await run(j, venueOfA(j), vis0()); for (const l of x.L) { const w = ctx.R.lotFee(l); if (/^Free/.test(w) && !(l.fee === 'free' && (l.from === 'list' ? l.fee === 'free' : /^no$/i.test(l.fee0 ?? (j.elements.find(e => e.tags?.amenity === 'parking' && (e.type.charAt(0) + e.id) === l.i)?.tags?.fee ?? ''))))) return { ok: false, why: j.venue.id + ': ' + (l.n || l.i) + ' says ' + w }; } }
  return true;
});
const SAYS = ['Free parking is available in the lot behind the library.', 'Please park in the Helix Garage on Main Street; the library validates two hours.', 'Parking is free on weekends at the meters nearby.', 'Park in the overflow lot across Alumni Drive and walk up.', 'Parking is limited, so come early or carpool.', 'Street parking is available on Short Street.', 'Guests can park at the church lot next door.', 'You can park behind the building after 5 PM.', 'Parking validation is available at the front desk.', 'The parking lot is located behind the gym, off Euclid Avenue.'];
const NOTS = ['The festival is held in the parking lot of the old mall.', 'This park opened on an old parking lot in 2019.', 'Join us for a parking lot party with food trucks!', 'Trunk-or-treat in the church parking lot.', 'The market takes place in the parking lot at the corner of Main and Vine.', 'A car show fills the parking lot all afternoon.', 'Meet in the parking lot of the visitor center to start the hike.', 'The park has a playground, a pond and picnic tables.', 'Bring the kids to the park for storytime.', 'We gather at the parking lot behind the school.'];
await check('The organizer’s sentence is found in ten descriptions, and not in ten that only mention a parking lot (made up, like real ones)', async () => {
  if (OLD) return { ok: false, why: 'the version before reads no descriptions' };
  const hit = SAYS.filter(s => ctx.R.parkWords('We read stories and sing songs. ' + s + ' See you there.') === s).length, miss = NOTS.filter(s => ctx.R.parkWords('Come and play. ' + s) !== '').length;
  return { ok: hit === 10 && miss === 0, why: hit + ' of 10 found, ' + miss + ' of 10 wrongly' };
});
await check('The organizer naming a lot the map knows picks it (Sure)', async () => {
  if (OLD) return { ok: false, why: 'the version before reads no descriptions' };
  const j = answers.find(x => x.venue.id === 'kytheatre'), r = await run(j, { ...venueOfA(j), w: 'Somewhere downtown' }, vis0(), { said: 'Please park in the Helix Garage on Main Street.' });
  return { ok: /helix/i.test(r.pick?.n ?? '') && r.sure === 'sure', why: 'picked ' + (r.pick?.n ?? 'nothing') + ' ' + r.sure };
});
await check('Time: a lot by the door keeps today’s leave time; an 8-minute walk to a 10:30 storytime, 15 minutes away, says 9:55', async () => {
  if (OLD) return { ok: false, why: 'the version before has one flat 10 minutes' };
  const lv = (start, drive, park, walk) => Math.floor((start - drive - 10 - Math.max(0, park + walk - 3)) / 5) * 5, w8 = ctx.R.walkMin(450, false);
  return { ok: lv(630, 15, 2, 1) === Math.floor((630 - 15 - 10) / 5) * 5 && w8 === 8 && lv(630, 15, 2, w8) === 595, why: 'walk ' + w8 + ', leave ' + D.hm(lv(630, 15, 2, w8)) };
});
await check('His own spot: map links, geo: links, coordinates in the usual forms, a short link said as one, an address left for the Geocoder', async () => {
  if (OLD) return { ok: false, why: 'the version before can’t take a spot' };
  const p = ctx.R.spotParse, near = (r, la, lo) => !!r?.at && Math.abs(r.at[0] - la) < 1e-3 && Math.abs(r.at[1] - lo) < 1e-3, L = [
    ['https://www.google.com/maps/@38.0465,-84.497,18z', r => near(r, 38.0465, -84.497)],
    ['https://www.google.com/maps/place/Helix+Garage/@38.0451,-84.4958,17z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d38.04533!4d-84.49601', r => near(r, 38.04533, -84.49601)],
    ['https://maps.google.com/?q=38.0465,-84.4970', r => near(r, 38.0465, -84.497)],
    ['https://www.google.com/maps/search/?api=1&query=38.0465%2C-84.4970', r => near(r, 38.0465, -84.497)],
    ['geo:38.0465,-84.4970?z=17', r => near(r, 38.0465, -84.497)], ['geo:0,0?q=38.0465,-84.4970(Our spot)', r => near(r, 38.0465, -84.497)],
    ['https://maps.apple.com/?ll=38.0465,-84.4970&q=Parked', r => near(r, 38.0465, -84.497)], ['https://maps.apple.com/?q=38.0465,-84.4970', r => near(r, 38.0465, -84.497)],
    ['38.0465, -84.4970', r => near(r, 38.0465, -84.497)], ['38.0465 -84.4970', r => near(r, 38.0465, -84.497)], ['38.0465° N, 84.4970° W', r => near(r, 38.0465, -84.497)],
    ['38°02\'47.4"N 84°29\'49.2"W', r => near(r, 38.0465, -84.497)], ['N 38° 02.790\' W 084° 29.820\'', r => near(r, 38.0465, -84.497)],
    ['https://maps.app.goo.gl/AbCdEf123', r => r?.short === true], ['https://goo.gl/maps/xyz', r => r?.short === true],
    ['https://www.google.com/maps/search/?api=1&query=156+E+Main+St+Lexington', r => /156 E Main/.test(r?.q ?? '')], ['156 E Main St, Lexington', r => r?.q === '156 E Main St, Lexington'],
  ], bad = L.filter(([s, f]) => !f(p(s))).map(([s]) => s);
  const fix = ctx.R.spotNear([38.0465, 84.497], [38.045, -84.4967]); return { ok: !bad.length && Math.abs(fix[1] + 84.497) < 1e-6, why: bad.length ? 'missed ' + bad.join(' · ') : 'a west without its minus turned the right way' };
});

// THE LIST FOR THE OWNER: the app's pick at each venue, on a Saturday morning with the little one (10:30 to noon)
const rows = [];
if (!OLD) for (const j of answers.sort((a, b) => a.venue.n.localeCompare(b.venue.n))) {
  const v = venueOfA(j), r = await run(j, v, vis0()), p = r.pick ?? r.close, lvl = r.sure === 'you' || r.sure === 'sure' ? 'Sure' : r.sure === 'likely' ? 'Likely' : 'Not sure';
  const why = r.pick ? r.why + (r.pick.across ? '' : '') : r.close ? 'Closest on the map: ' + (r.close.cust ? 'a customer lot, whose isn’t known' : r.close.across ? (r.close.across === 'h' ? 'across the highway' : 'across the tracks') : r.close.acc ? 'access=' + r.close.acc : 'no name and no access on the map') : 'No lot on the map within a ' + ctx.R.PARKASK.little + '-minute walk';
  const fee = p ? ctx.R.lotFee(p).replace(/\.$/, '') : '';
  rows.push('| ' + j.venue.n + ' | ' + (p ? (r.pick ? '' : 'Closest: ') + (p.n || (p.k === 'garage' ? 'Parking garage' : p.k === 'street' ? 'Street parking' : 'Parking lot')) + (p.i ? ' (' + p.i + ')' : '') : '–') + ' | ' + (p ? lvl : 'Not sure') + ' | ' + (p?.walk != null ? p.walk + ' min' : p ? 'from its address, on the phone' : '–') + ' | ' + fee + ' | ' + why + (p?.from === 'list' ? ' (' + [p.by, p.src].filter(Boolean).map(u => u.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]).filter((x, i, a) => a.indexOf(x) === i).join(', ') + ')' : '') + ' |');
}
if (!OLD) fs.writeFileSync(path.join(here, 'picks.md'), ['# Where the app would park: one row a venue, for the owner to check', '', 'Made by `node v3/tools/park/check.mjs` from the real OpenStreetMap answers in `answers/` (asked 27 Dec 2026) and the hand-checked list (PARKAT in `tix.js`, read 27 Dec 2026). The visit: a Saturday, 10:30 to noon, with the little one, so the walk is at 60 m a minute and ' + ctx.R.PARKASK.little + ' minutes at most. **Sure** and **Likely** are picked by themselves and Directions go there; **Not sure** is only shown, and Directions go to the door. A lot named on a page by its address gets its walk from the phone’s Geocoder, which this list can’t use.', '', 'Please mark any that are wrong: a wrong lot is worse than none.', '', '| Venue | The app’s pick | How sure | Walk | Fee, as it says | Why |', '|---|---|---|---|---|---|', ...rows, '', 'Map data © OpenStreetMap contributors (ODbL).', ''].join('\n'));
console.log((OLD ? 'The version before (git HEAD, 2.12 to 3.5):' : 'This version:') + '\n' + results.join('\n') + '\n' + (failed ? failed + ' of ' + results.length + ' failed' : 'all ' + results.length + ' passed') + (OLD ? '' : '\nwrote tools/park/picks.md'));
process.exit(failed && !OLD ? 1 : 0);
