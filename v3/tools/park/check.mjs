// 3.6, plan 10-parking.md, P3: the parking rules, checked in Node against the real map answers saved in answers/ (P2) and small made-up
// cases. It loads the page's own code the way the stand-in loads data.js: data.js as it is, and from tix.js what's between PARKING-RULES-START
// and PARKING-RULES-END. Nothing is asked of any server.
//   node tools/park/check.mjs          the checks on this version; writes tools/park/picks.md, the app's picks for each venue, for the owner
//   node tools/park/check.mjs --old    the same checks on the version before (git HEAD's tix.js, 3.6): the 3.7 ones fail, as they should
// 3.7: Free and Paid, each led by its best; the most he'll pay; the price for a visit; the busy streets a walk crosses; the cost/benefit card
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
let run;   // (answer, venue, visit, his spot or the organizer's words) → parkChoose's answer, with the lots the map gave
{
  const src = OLD ? execSync('git show HEAD:v3/app/src/main/assets/tix.js', { cwd: v3, encoding: 'utf8' }) : fs.readFileSync(path.join(assets, 'tix.js'), 'utf8'), a = src.indexOf('// PARKING-RULES-START'), b = src.indexOf('// PARKING-RULES-END');
  if (a < 0 || b < a) throw new Error('tix.js has no PARKING-RULES block');
  const NEW = ['parkRate', 'parkPrice', 'parkWeigh', 'parkOverSay', 'parkCol', 'parkFeeSay', 'crossOf', 'roadName', 'lotName'];   // 3.7's: null in a version without them
  vm.runInContext(src.slice(a, b) + '\nglobalThis.R = { parkRead, parkChoose, parkWords, spotParse, spotNear, walkMin, lotFee, PARKASK, PARKAT, LX, ' + NEW.map(k => k + ': typeof ' + k + ' === "function" ? ' + k + ' : null').join(', ') + ' };', ctx, { filename: OLD ? 'tix.js@HEAD (rules)' : 'tix.js (rules)' });
  run = (ans, v, vis, o = {}) => { const A0 = ctx.R.parkRead(JSON.stringify(ans), v.at), c = ctx.R.parkChoose(v, A0, vis, o); return { ...c, all: A0.L, kept: A0 }; };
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
  for (const j of answers) { const x = await run(j, venueOfA(j), vis0()); for (const l of x.L) { const w = ctx.R.lotFee(l); if (/^Free/.test(w) && !(l.fee === 'free' && (l.from === 'list' ? l.fee === 'free' : /^no$/i.test(l.fee0 ?? (j.elements.find(e => e.tags?.amenity === 'parking' && (e.type.charAt(0) + e.id) === l.i)?.tags?.fee ?? ''))))) return { ok: false, why: j.venue.id + ': ' + (l.n || l.i) + ' says ' + w }; } }
  return true;
});
const SAYS = ['Free parking is available in the lot behind the library.', 'Please park in the Helix Garage on Main Street; the library validates two hours.', 'Parking is free on weekends at the meters nearby.', 'Park in the overflow lot across Alumni Drive and walk up.', 'Parking is limited, so come early or carpool.', 'Street parking is available on Short Street.', 'Guests can park at the church lot next door.', 'You can park behind the building after 5 PM.', 'Parking validation is available at the front desk.', 'The parking lot is located behind the gym, off Euclid Avenue.'];
const NOTS = ['The festival is held in the parking lot of the old mall.', 'This park opened on an old parking lot in 2019.', 'Join us for a parking lot party with food trucks!', 'Trunk-or-treat in the church parking lot.', 'The market takes place in the parking lot at the corner of Main and Vine.', 'A car show fills the parking lot all afternoon.', 'Meet in the parking lot of the visitor center to start the hike.', 'The park has a playground, a pond and picnic tables.', 'Bring the kids to the park for storytime.', 'We gather at the parking lot behind the school.'];
await check('The organizer’s sentence is found in ten descriptions, and not in ten that only mention a parking lot (made up, like real ones)', async () => {
  const hit = SAYS.filter(s => ctx.R.parkWords('We read stories and sing songs. ' + s + ' See you there.') === s).length, miss = NOTS.filter(s => ctx.R.parkWords('Come and play. ' + s) !== '').length;
  return { ok: hit === 10 && miss === 0, why: hit + ' of 10 found, ' + miss + ' of 10 wrongly' };
});
await check('The organizer naming a lot the map knows picks it (Sure)', async () => {
  const j = answers.find(x => x.venue.id === 'kytheatre'), r = await run(j, { ...venueOfA(j), w: 'Somewhere downtown' }, vis0(), { said: 'Please park in the Helix Garage on Main Street.' });
  return { ok: /helix/i.test(r.pick?.n ?? '') && r.sure === 'sure', why: 'picked ' + (r.pick?.n ?? 'nothing') + ' ' + r.sure };
});
await check('Time: a lot by the door keeps today’s leave time; an 8-minute walk to a 10:30 storytime, 15 minutes away, says 9:55', async () => {
  const lv = (start, drive, park, walk) => Math.floor((start - drive - 10 - Math.max(0, park + walk - 3)) / 5) * 5, w8 = ctx.R.walkMin(450, false);
  return { ok: lv(630, 15, 2, 1) === Math.floor((630 - 15 - 10) / 5) * 5 && w8 === 8 && lv(630, 15, 2, w8) === 595, why: 'walk ' + w8 + ', leave ' + D.hm(lv(630, 15, 2, w8)) };
});
await check('His own spot: map links, geo: links, coordinates in the usual forms, a short link said as one, an address left for the Geocoder', async () => {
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

// 3.7: FREE AND PAID, THE MOST HE'LL PAY, AND COST/BENEFIT (his words, 27 Dec: "the best/nearest/safest "Free" Parking suggestion, and the
// best/nearest/safest "Paid" parking suggestion, with the ability to adjust price points on what you're willing to spend on parking, and a
// cost/benefit/analysis between two chosen spots ... that only pops up when it's relevant"). Each fails on 3.6
const R = ctx.R, TOY = { at: P0, n: 'A Toy Shop', w: 'A Toy Shop' }, TUE0 = { day: TUE, wd: 2 }, kinds = r => [r.free, r.paid, r.unk].every(Array.isArray);
const way = (id, tags, A, B) => ({ type: 'way', id, tags, geometry: [A, B].map(([lat, lon]) => ({ lat, lon })) });
const MIX = { elements: [lot(1, east(200), { name: 'Near Free Lot', access: 'yes', fee: 'no' }), lot(2, east(-350), { name: 'Far Free Lot', access: 'yes', fee: 'no' }), lot(3, north(80), { name: 'Paid Garage', access: 'yes', fee: 'yes', parking: 'multi-storey' }), lot(4, north(-300), { name: 'Far Paid Lot', access: 'yes', fee: 'yes' }), lot(5, north(150, 50), { name: 'Who Knows Lot', access: 'yes' })] };
// a paid garage 60 m from the door ($2 an hour) and a free lot 400 m away; and the other way round
const TRADE = { elements: [lot(11, east(400), { name: 'Open Lot', access: 'yes', fee: 'no' }), lot(12, north(60), { name: 'Test Garage', access: 'yes', fee: 'yes', parking: 'multi-storey', charge: '2 USD/hour' })] };
const NOTRADE = { elements: [lot(11, north(60), { name: 'Open Lot', access: 'yes', fee: 'no' }), lot(12, east(400), { name: 'Test Garage', access: 'yes', fee: 'yes', parking: 'multi-storey', charge: '2 USD/hour' })] };
const names2 = c => (c ?? []).map(y => y.n).sort().join(' and ');
await check('3.7: the best Free and the best Paid are found, each kind led by its best (made up), and at the Kentucky Theatre on a Saturday', async () => {
  const r = await run(MIX, TOY, vis0()), j = answers.find(x => x.venue.id === 'kytheatre'), k = await run(j, venueOfA(j), vis0());
  if (!kinds(r)) return { ok: false, why: 'no Free and Paid parts' };
  const got = [r.free[0]?.n, r.paid[0]?.n, r.unk[0]?.n, k.free?.[0]?.n, k.paid?.[0]?.n];
  return { ok: got.join('|') === 'Near Free Lot|Paid Garage|Who Knows Lot|Phoenix Garage surface lot|Helix Garage', why: got.map(x => x ?? 'none').join(', ') };
});
await check('3.7: Free only never shows a paid spot (made up, and every real venue, Saturday and Tuesday)', async () => {
  for (const [j, v] of [[MIX, TOY], [TRADE, TOY], ...answers.map(j => [j, venueOfA(j)])]) for (const o of [{}, TUE0]) {
    const r = await run(j, v, vis0({ ...o, max: 0 })); if (!kinds(r)) return { ok: false, why: 'no Free and Paid parts' };
    const bad = [r.pick, ...(r.L ?? []), ...r.free, ...r.paid, ...r.unk].filter(y => y && y.fee === 'paid'); if (bad.length) return { ok: false, why: (j.venue?.id ?? 'made up') + ': ' + bad.map(y => y.n || y.i).join(', ') };
  }
  return true;
});
await check('3.7: a $10 limit leaves out the High Street lot’s $12 and says so (real: Rupp Arena), and keeps the $8 garage', async () => {
  const j = answers.find(x => x.venue.id === 'rupp'), v = venueOfA(j), all = await run(j, v, vis0()), ten = await run(j, v, vis0({ max: 10 })), hi = y => /high street/i.test(y?.n ?? '');
  if (!kinds(ten) || !R.parkOverSay) return { ok: false, why: 'no limit in this version' };
  const was = all.paid.find(hi), now = [ten.pick, ...(ten.L ?? []), ...ten.paid].some(hi), say = R.parkOverSay(ten.over, 10), kept = ten.paid.find(y => /west short/i.test(y.n));
  return { ok: was?.pr?.usd === 12 && !now && ten.over === 1 && say === '1 paid spot costs more than your $10.' && kept?.pr?.usd === 8, why: '$' + was?.pr?.usd + ' without a limit; with $10: “' + say + '”, and ' + (kept?.n ?? 'no garage') + ' at $' + kept?.pr?.usd };
});
await check('3.7: LEXPARK’s price for 2 hours, and the Transit Center’s for 2½ hours, are parkat.md’s ($8 and $5), every step of both, and the lot at 168 N Upper St’s', async () => {
  if (!R.parkRate) return { ok: false, why: 'no price for a visit in this version' };
  const T = [[R.LX.short.r, [[30, 3], [31, 4], [60, 4], [61, 8], [120, 8], [121, 12], [180, 12], [181, 16], [240, 16], [241, 19], [600, 19]]], [R.LX.helix.r, [[120, 8]]], [R.LX.court.r, [[120, 8]]], [R.LX.transit.r, [[30, 1], [31, 2], [150, 5], [300, 10], [600, 10]]], [R.LX.upper.r, [[180, 8], [181, 12], [360, 12], [720, 15]]]];
  const bad = T.flatMap(([r, L], i) => L.filter(([m, d]) => R.parkRate(r, m) !== d).map(([m]) => ['West Short', 'Helix', 'Courthouse', 'Transit', 'N Upper'][i] + ' at ' + m + ' min'));
  // a visit: the Transit Center, a 3-minute walk, 10 to noon: parked 2 hours 10 minutes, so five half hours; from January, with its month
  const tp = R.parkPrice({ ...R.LX.transit, from: 'list', walk: 3, park: 4 }, vis0({ a: 600, e: 720 }));
  return { ok: !bad.length && R.parkRate(R.LX.short.r, 120) === 8 && R.parkRate(R.LX.transit.r, 150) === 5 && tp?.usd === 5 && tp.old === 'Dec 2026', why: bad.length ? 'wrong ' + bad.join(', ') : '$8 and $5; the Transit Center for 2 h 10 min: $' + tp?.usd + ' (' + tp?.old + ' price)' };
});
await check('3.7: the cost/benefit card comes for a real trade-off, and not when one spot wins on everything (made up)', async () => {
  const r = await run(TRADE, TOY, vis0()), n = await run(NOTRADE, TOY, vis0()), f0 = await run(TRADE, TOY, vis0({ max: 0 }));
  if (!kinds(r)) return { ok: false, why: 'no card in this version' };
  const say = r.cmp ? R.parkWeigh(r.cmp[0], r.cmp[1], vis0()) : '';
  return { ok: names2(r.cmp) === 'Open Lot and Test Garage' && say === 'Test Garage costs $4 for your 1½ hours and saves 14 minutes on foot, 7 each way: about 29¢ a minute.' && r.pick?.n === 'Test Garage' && n.cmp === null && f0.cmp === null && f0.pick?.n === 'Open Lot', why: (say || 'no card') + ' · the other way round: ' + (n.cmp ? 'a card' : 'none') + ' · Free only: ' + (f0.cmp ? 'a card' : 'none') + ', ' + (f0.pick?.n ?? 'nothing') };
});
await check('3.7: two free spots, the closer one across Main Street: the card says so (made up)', async () => {
  const r = await run({ elements: [lot(21, east(150), { name: 'Across Main Lot', access: 'yes', fee: 'no' }), lot(22, north(260), { name: 'Quiet Side Lot', access: 'yes', fee: 'no' }), way(90, { highway: 'primary', name: 'Main Street' }, north(-400, 100), north(400, 100))] }, TOY, vis0());
  if (!kinds(r)) return { ok: false, why: 'no card in this version' };
  const say = r.cmp ? R.parkWeigh(r.cmp[0], r.cmp[1], vis0()) : '';
  return { ok: names2(r.cmp) === 'Across Main Lot and Quiet Side Lot' && say === 'Across Main Lot is 2 minutes closer each way, but its walk crosses Main St.', why: say || 'no card' };
});
await check('3.7: two paid spots: the dearer one saves 3 minutes or more and costs $2 or more extra; not when the cheaper one is closer too (made up)', async () => {
  const P = (a, b) => ({ elements: [lot(31, a, { name: 'Close Garage', access: 'yes', fee: 'yes', parking: 'multi-storey', charge: '4 USD/hour' }), lot(32, b, { name: 'Cheap Lot', access: 'yes', fee: 'yes', charge: '1 USD/hour' })] });
  const r = await run(P(north(60), east(300)), TOY, vis0()), n = await run(P(east(300), north(60)), TOY, vis0());
  if (!kinds(r)) return { ok: false, why: 'no card in this version' };
  const say = r.cmp ? R.parkWeigh(r.cmp[0], r.cmp[1], vis0()) : '';
  return { ok: names2(r.cmp) === 'Cheap Lot and Close Garage' && say === 'Close Garage costs $6 more and saves 10 minutes on foot, 5 each way: about 60¢ a minute.' && n.cmp === null, why: (say || 'no card') + ' · the cheaper one closer: ' + (n.cmp ? 'a card' : 'none') };
});
await check('3.7: the weather, from the app’s own forecast, when it matters: rain likely at 10 and the garage covered; 27° at 10; within his $10', async () => {
  const wet = vis0({ wx: [{ h: 10, p: 70, c: 8 }, { h: 12, p: 30, c: 9 }] }), cold = vis0({ wx: [{ h: 10, p: 10, c: -3 }, { h: 12, p: 10, c: 0 }] }), mild = vis0({ wx: [{ h: 10, p: 20, c: 15 }, { h: 12, p: 20, c: 17 }], max: 10 });
  if (!R.parkWeigh) return { ok: false, why: 'no card in this version' };
  const say = async vis => { const r = await run(TRADE, TOY, vis); return r.cmp ? R.parkWeigh(r.cmp[0], r.cmp[1], vis) : 'no card'; }, w = await say(wet), c = await say(cold), m = await say(mild);
  return { ok: w.endsWith(' Rain is likely at 10 AM, and Test Garage is covered.') && c.endsWith(' It’ll be 27° at 10 AM.') && m.endsWith('a minute. Within your $10.'), why: [w, c, m].map(x => '“' + x.split('. ').slice(1).join('. ') + '”').join(' · ') };
});
await check('3.7: his own spot keeps the card away, unless he asks for it (made up)', async () => {
  const r = await run(TRADE, TOY, vis0(), { mine: { n: 'Your spot', at: east(40), why: 'Your own spot' } });
  if (!kinds(r) || !R.parkCol) return { ok: false, why: 'no card in this version' };
  const asked = R.parkWeigh(r.pick, r.paid[0], vis0()), col = R.parkCol(r.pick, vis0());
  return { ok: r.pick?.from === 'you' && r.cmp === null && col.k === 'Your spot' && asked === 'Your spot is 1 minute closer each way.', why: 'by itself: ' + (r.cmp ? 'a card' : 'none') + '; asked: “' + asked + '”' };
});
await check('3.7: busy streets are named from the real map (the walk from the 350 West Short Garage to the Opera House crosses N Broadway), and every name is one the map gives', async () => {
  if (!R.roadName) return { ok: false, why: 'no busy streets in this version' };
  for (const j of answers) {
    const ok = new Set(j.elements.filter(e => /^(primary|secondary)$/.test(e.tags?.highway ?? '')).map(e => R.roadName(e.tags.name || e.tags.ref || '') || 'a busy street')), r = await run(j, venueOfA(j), vis0({ kid: false }));
    for (const y of [...r.free, ...r.paid, ...r.unk]) for (const n of y.bz ?? []) if (!ok.has(n)) return { ok: false, why: j.venue.id + ': ' + n };
  }
  const j = answers.find(x => x.venue.id === 'opera'), g = (await run(j, venueOfA(j), vis0())).paid.find(y => /west short/i.test(y.n));
  return { ok: !!g?.bz?.includes('N Broadway'), why: (g?.n ?? 'no garage') + ': ' + (g?.bz?.join(', ') || 'nothing') };
});
await check('3.7: no “Free” without a source: every Free spot at every venue, Saturday and Tuesday, is fee=no on the map or free on its own page; a weekends-free lot is Free on Saturday, Paid on Tuesday', async () => {
  for (const j of answers) for (const o of [{}, TUE0]) {
    const r = await run(j, venueOfA(j), vis0(o)); if (!kinds(r)) return { ok: false, why: 'no Free part' };
    for (const y of r.free) { const t = j.elements.find(e => e.tags?.amenity === 'parking' && (e.type.charAt(0) + e.id) === y.i)?.tags ?? {}, L = R.PARKAT.flatMap(e => e.lots).find(x => x.n === y.n); if (!(y.from === 'list' ? L && (L.fee === 'free' || L.fr || L.f2) : t.fee === 'no' || /^\s*no\s*@/i.test(t['fee:conditional'] ?? ''))) return { ok: false, why: j.venue.id + ': ' + (y.n || y.i) }; }
  }
  const W = { elements: [lot(41, east(120), { name: 'Weekend Lot', access: 'yes', fee: 'yes', 'fee:conditional': 'no @ (Sa,Su)' }), lot(42, east(-150), { name: 'Nobody Says Lot', access: 'yes' })] }, sat = await run(W, TOY, vis0()), tue = await run(W, TOY, vis0(TUE0));
  return { ok: names(sat.free) + '' === 'Weekend Lot' && names(tue.paid) + '' === 'Weekend Lot' && !tue.free.length && ![...sat.free, ...tue.free].some(y => y.n === 'Nobody Says Lot'), why: 'Saturday Free: ' + names(sat.free).join(', ') + '; Tuesday Paid: ' + names(tue.paid).join(', ') };
});

// THE LIST FOR THE OWNER: the app's pick at each venue, its best Free and best Paid, and whether the cost/benefit card would show, on a
// Saturday morning with the little one (10:30 to noon), no limit on the price
const rows = [];
if (!OLD) for (const j of answers.sort((a, b) => a.venue.n.localeCompare(b.venue.n))) {
  const v = venueOfA(j), r = await run(j, v, vis0()), p = r.pick ?? r.close, lvl = r.sure === 'you' || r.sure === 'sure' ? 'Sure' : r.sure === 'likely' ? 'Likely' : 'Not sure';
  const why = r.pick ? r.why : r.close ? 'Closest on the map: ' + (r.close.cust ? 'a customer lot, whose isn’t known' : r.close.across ? (r.close.across === 'h' ? 'across the highway' : 'across the tracks') : r.close.acc ? 'access=' + r.close.acc : 'no name and no access on the map') : 'No lot on the map within a ' + ctx.R.PARKASK.little + '-minute walk';
  const nm = y => (y.n || (y.k === 'garage' ? 'Parking garage' : y.k === 'street' ? 'Street parking' : 'Parking lot')) + (y.i && !y.n ? ' (' + y.i + ')' : '');
  const crosses = y => (y.across ? (y.across === 'h' ? 'across the highway' : 'across the tracks') : '') + (y.bz == null ? '' : (y.across ? ', ' : '') + (y.bz.length ? 'crosses ' + y.bz.join(' and ') : y.across ? '' : 'nothing busy to cross'));
  const cell = y => (!y ? '–' : nm(y) + ': ' + (y.walk != null ? y.walk + ' min' : 'walk from its address, on the phone') + ', ' + ctx.R.parkFeeSay(y).replace(/\.$/, '').replace(/\. /g, '; ') + (crosses(y) ? ', ' + crosses(y) : '') + (y.sure === 'likely' ? ' (Likely)' : y.from === 'list' || y.sure === 'sure' ? '' : ' (Not sure)'));
  const F = r.free[0], P = r.paid[0], card = r.cmp ? 'Shows: “' + ctx.R.parkWeigh(r.cmp[0], r.cmp[1], vis0()) + '”' : 'No: ' + (F && P ? ([F, P].find(y => y.from === 'map' && !y.sure) ? 'the ' + (F.from === 'map' && !F.sure ? 'free' : 'paid') + ' one is Not sure, so it’s only shown' : 'one is better on every count') : !F && !P ? 'no free or paid spot' : (F ? 'no paid spot' : 'no free spot') + ', and no trade-off within one kind');
  rows.push('| ' + j.venue.n + ' | ' + (p ? (r.pick ? '' : 'Closest: ') + nm(p) : '–') + ' | ' + (p ? lvl : 'Not sure') + ' | ' + why + (p?.from === 'list' ? ' (' + [p.by, p.src].filter(Boolean).map(u => u.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]).filter((x, i, a) => a.indexOf(x) === i).join(', ') + ')' : '') + ' | ' + cell(F) + ' | ' + cell(P) + ' | ' + card + ' |');
}
if (!OLD) fs.writeFileSync(path.join(here, 'picks.md'), ['# Where the app would park: one row a venue, for the owner to check', '', 'Made by `node v3/tools/park/check.mjs` from the real OpenStreetMap answers in `answers/` (asked 27 Dec 2026, with the busy streets) and the hand-checked list (PARKAT in `tix.js`, read 27 Dec 2026). The visit: a Saturday, 10:30 to noon, with the little one, so the walk is at 60 m a minute and ' + ctx.R.PARKASK.little + ' minutes at most, and no limit on the price. **Sure** and **Likely** are picked by themselves and Directions go there; **Not sure** is only shown, and Directions go to the door. A lot named on a page by its address gets its walk from the phone’s Geocoder, which this list can’t use.', '', '**Free** and **Paid** are the best of each kind (3.7): the fewest minutes on foot plus the time to park, 2 more for each busy street the walk crosses. The price is for this visit, from parking to back at the car, from the rates on the garages’ and venues’ own pages; “price not known” when no page gives one. **Cost/benefit** says whether the card would come up by itself, and what it would say.', '', 'Please mark any that are wrong: a wrong lot is worse than none.', '', '| Venue | The app’s pick | How sure | Why | Free | Paid | Cost/benefit |', '|---|---|---|---|---|---|---|', ...rows, '', 'Map data © OpenStreetMap contributors (ODbL).', ''].join('\n'));
await check('3.8.1: a place on the hand-checked list whose point isn’t known yet still gets its lot, and nothing throws (on his phone this stopped 3.6 and 3.7 from drawing, 28 Dec)', async () => {
  const j = answers.find(a => a.venue.id === 'lib-central'), v = { at: null, n: 'Central Library', w: 'Central Library 140 E Main St' };
  const r = await run(j, v, vis0()), all = [...(r.free ?? []), ...(r.paid ?? []), ...(r.unk ?? []), ...(r.L ?? [])];
  return { ok: all.some(x => /library/i.test(x.n || '')), why: names(all).slice(0, 3).join(', ') };
});

console.log((OLD ? 'The version before (git HEAD, 2.12 to 3.5):' : 'This version:') + '\n' + results.join('\n') + '\n' + (failed ? failed + ' of ' + results.length + ' failed' : 'all ' + results.length + ' passed') + (OLD ? '' : '\nwrote tools/park/picks.md'));
process.exit(failed && !OLD ? 1 : 0);
