// EVENTS AND OUTINGS, second pass: the same pages, with the picture sitting on that day's line
import { E } from './events.mjs'; import { M as M2 } from './more2.mjs'; import { btn, bar } from './t.mjs'; import { ground, go, hill } from './h2.mjs';
const N0 = [12.5, 14.5, 'nap'], nm = [13.5, 'Nap', 'c', 'z'], AW = [8, 16, 'work'], ah = [16, 'Anna’s home', 'c', 'w'];
// [picture, S, marks, now, how far down the picture]
const D = {
  party: ['party', [[10.5, 13, 'ink'], [13, 15, 'nap']], [[11.75, 'Out 10:30 to 1'], [14, 'Nap', 'c', 'z']], null],
  planned: ['party', [[10.5, 13, 'ink'], [13, 15, 'nap']], [[11.75, 'Out 10:30 to 1'], [14, 'Nap', 'c', 'z']], null],
  story: ['storytime', [[10, 11.75, 'ink'], N0], [[10.9, 'Out 10 to 11:45'], nm], 9.17, .72],
  leapers: ['moving', [[9.5, 11.5, 'ink'], N0], [[10.6, 'Out until 11:30'], nm], 9.17, .3],
  train: ['train', [[9.5, 11.75, 'ink'], N0], [[10.7, 'Out until 11:45'], nm], 9.17, .82],
  lights: ['drive', [N0, [17.25, 19, 'ink']], [nm, [18.1, 'Out 5:15 to 7', 'r1']], 9.17, .5],
  asks: ['drive', [N0, [17.25, 19, 'gh']], [nm, [18.1, 'Out 5:15 to 7', 'r1']], 9.17, .5],
  tour: ['holiday', [N0, [17.67, 19, 'ink']], [nm, [18.1, 'Out 5:40 to 7', 'r1']], 9.17, .6],
  hike: ['sled', [AW, N0, [9.6, 12, 'need']], [[10.8, 'Out 9:35 to noon', 'c', 'n'], nm, ah], null, .8],
  puppet: ['shows', [AW, [12.5, 13.5, 'nap'], [13.5, 15.2, 'need']], [[12.6, 'Short nap', 'c', 'n'], [16, 'Anna’s home', 'c', 'w']], null, .72],
  maybe: ['make', [AW, [12.5, 15, 'gh']], [[13, 'Out 12:30 to 3'], ah], null, .8],
  cookie: ['make', [N0, [15.67, 17.33, 'gh']], [nm, [16.4, 'Out if a seat opens', 'c']], null, .8],
  signup: ['family', [[10, 12, 'ink'], N0], [[11, 'Out 10 to noon'], nm], null, .6],
  older: ['make', [N0, [15.75, 17.25, 'gh']], [nm, [16.5, 'Out 3:45 to 5:15']], null, .8],
  deals: ['family', [N0, [17, 18.6, 'ink']], [nm, [17.8, 'Dinner out', 'c']], 9.17, .6],
  long: ['moving', [[9.33, 12.2, 'ink'], [12.5, 13.5, 'nap'], [13.5, 14.5, 'soft']], [[10.8, 'Out 9:20 to noon'], [13.1, 'Nap', 'c', 'z'], [14.7, 'Dentist', 'c']], null, .3] };
const HH = 232;
export const lift = (h, [pic, S, marks, nowAt, at], H = HH) => { const MM = marks.map(m => m[2] === 'r1' ? [19, m[1], 'r', m[3] ?? ''] : m); return h.replace(/<div class="pic" style="height:\d+px">.*?<\/div>(?=<div class="sb">)/s, ground({ pic, H, at, S, marks: MM, nowAt, sag: 28, veil: 'background:linear-gradient(180deg,rgba(6,10,36,.3),transparent 46%,rgba(6,10,36,.2))' })).replace(/(<div class="in" style="padding-top:)\d+px/, '$14px').replace('class="k onpic"', 'class="k"'); };
export const E2 = {}; for (const [k, d] of Object.entries(D)) E2[k] = lift(E[k], d);
export const O2 = {};
O2.place = lift(M2.place, ['museum', [[9.75, 12.25, 'ink'], N0], [[11, 'Out until 12:15'], nm], 9.17, .6]);
O2.closed = lift(M2.closed, ['museum', [[10, 12, 'soft'], N0, [14.5, 17, 'ink']], [[11, 'Lunch out'], nm, [15.8, '2:30 to 5', 'c', 'y']], null, .6]);
O2.trip = lift(M2.trip, ['home-day', [[9.75, 12.33, 'ink'], [12.33, 13.08, 'nap']], [[11, 'Out until 1'], [12.8, 'Nap in the car', 'l', 'z']], 9.17, .5]);
const OUT = [9.5, 11.5, 'ink'];
for (const [k, now, m] of [['ready', 9.17, [[10.6, 'Out until 11:30'], nm]], ['driving', 9.53, [[10.75, 'There by 9:52'], nm]], ['parked', 9.87, [[10.95, 'Home by 11:30'], nm]], ['inside', 10.4, [[11.4, 'Home by 11:30'], nm]], ['rate', 12.08, [[10.5, 'Out for two hours'], nm]]]) O2[k] = lift(M2[k], ['moving', [k === 'rate' ? [9.5, 11.5, 'dn'] : OUT, N0], m, now, .3], 208);
for (const k of ['opened', 'weather', 'menu']) O2[k] = lift(M2[k], D.party);
