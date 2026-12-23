'use strict';
// Lexington Family Events 2.0: Outing day and its screen.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (core.js first, shell.js last).
// OUTING DAY (1.13): a plan's day, one step at a time: pack, get ready, go, there, and after (two taps)
// Drive minutes from Lexington for an event in another town (a place has its own). Leave by = start − drive − 10 (a little one into the car)
const TOWNMIN = { Georgetown: 25, Versailles: 25, Nicholasville: 25, Winchester: 25, Midway: 25, Paris: 30, Wilmore: 30, Frankfort: 35, Richmond: 35, Lawrenceburg: 35, 'Mount Sterling': 40, Cynthiana: 40, Berea: 45, Danville: 45, Harrodsburg: 45, Shelbyville: 50, Louisville: 80, Cincinnati: 90 };
const minsOf = s => { const h = /(\d+)\s*hr/.exec(s || ''), m = /(\d+)\s*min/.exec(s || ''); return h || m ? (h ? +h[1] * 60 : 0) + (m ? +m[1] : 0) : null; };
const srcOf = pl => pl.src === 'ev' ? { r: find(pl.ref) } : pl.src === 'idea' ? { p: ideaById(pl.ref) } : {};
const driveOf = pl => { const o = srcOf(pl); if (o.p) return minsOf(o.p.drive) ?? 20; const town = o.r?.town || ''; return town ? TOWNMIN[town] ?? 45 : 20; };
const leaveOf = pl => pl.start >= 0 ? Math.floor((pl.start - driveOf(pl) - 10) / 5) * 5 : null;
const endOf = pl => pl.end > pl.start ? pl.end : pl.start >= 0 ? pl.start + 90 : 1080;
const inWords = m => m < 1 ? 'now' : 'in ' + (m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '') : m + ' min');
const outingNow = () => { const t = today(), c = clock(); return plansOn(t).find(p => !p.maybe && !p.st?.done && !p.left && endOf(p) > c) ?? null; };   // 2.0: a penciled-in maybe isn't an outing yet   // 1.17: once he has left, it's over for him
const rateKey = pl => { const o = srcOf(pl); return o.p ? 'i|' + o.p.id : o.r ? D.seriesOf(o.r) : pl.src === 'ev' ? 'p|' + D.keyOf(pl.title) : null; };
// after an outing (today once it's over, or the two days before): how was it? Invitations aren't asked about
const toRate = () => Object.values(S.plans).filter(p => p.left && p.score == null && !p.st?.done && p.src !== 'invite' && p.day >= today() - 3).sort((a, b) => b.left - a.left)[0] ?? null;   // 1.17: only once he has left it
const outdoorPlan = pl => { const o = srcOf(pl); return o.p ? o.p.io === 'out' || ['park', 'nature', 'horse'].includes(o.p.c) : o.r ? D.isOutdoor(o.r, aboutOf(o.r)) : false; };
const rainLikely = pl => { const w = IDS.dayWeather(S.wx, pl.day, today(), clock()); return !!w && (w.wet || (w.x?.p ?? 0) >= 50); };
const rainBanner = pl => pl.rain && outdoorPlan(pl) && rainLikely(pl) ? '<div class="callout rainsw">' + ic('umbrella') + '<div><b>Rain is likely</b><span>Switch to the backup, ' + esc(pl.rain.title) + '?</span><button class="btn glass sm" data-act="oswitch" data-p="' + esc(pl.id) + '" style="margin-top:8px">Switch</button></div></div>' : '';
// the packing list: from the kind of outing, the weather, and a little one's needs
const packOf = pl => {
  const o = srcOf(pl), w = IDS.dayWeather(S.wx, pl.day, today(), clock()), out = outdoorPlan(pl), L = [], add = (k, t, i) => L.push({ k, t, i });
  const cat = o.p?.c ?? '', words = (o.p ? o.p.n + ' ' + (o.p.what ?? '') : o.r ? o.r.title + ' ' + (aboutOf(o.r)?.text ?? '') : pl.title).toLowerCase();
  if (little()) { add('diapers', 'Diapers and wipes', 'bag'); add('clothes', 'A change of clothes', 'shirt'); }
  add('snacks', 'Snacks and water', 'drop');
  if (little()) add('toy', 'A favorite toy or book', 'smile');
  if (w?.wet || (w?.x?.p ?? 0) >= 40) add('rain', 'Rain jackets or an umbrella', 'umbrella');
  if (w?.x && w.x.hi <= 7) add('warm', 'Coats, hats and mittens', 'snow');
  if (w?.x && w.x.hi >= 27 && out) add('sun', 'Sun hats and sunscreen', 'sun');
  if (out && little()) add('stroller', 'Stroller or carrier', 'walk');
  if ((o.r && !o.r.free) || (o.p && o.p.cost && !/^free/i.test(o.p.cost))) add('pay', TIXON && tixOf(pl.id).length ? 'A way to pay, for extras' : 'Tickets, or a way to pay', 'ticket');   // 2.12: the tickets are in the app
  if (cat === 'library' || o.r?.src === 'L') add('card', 'Library card', 'book');
  if (/splash|spray|pool|water play|swim/.test(words) && (w?.x?.hi ?? 0) >= 22) add('swim', 'Swimsuits and a towel', 'drop');
  if (cat === 'play' || /trampoline|indoor play|play ?place/.test(words)) add('socks', 'Socks for the play area', 'shirt');
  if (/farm|zoo|animal|petting|pony/.test(words) || cat === 'horse') add('hands', 'Hand wipes', 'drop');
  if (pl.src === 'invite') add('gift', 'The gift', 'gift');
  if (TIXON && tixOf(pl.id).length) add('charge', 'The phone charged: your tickets are on it', 'phone');   // 2.12: the pros' first rule
  return L;
};
const rateCard = pl => '<section class="wkend rate" id="rate" aria-label="How was it?"><div class="wkend-h">' + ic('smile') + '<h2>' + esc('How was ' + pl.title + '?') + '</h2></div><div class="row"><button class="btn gold" data-act="rateit" data-p="' + esc(pl.id) + '">' + ic('star') + 'Rate it, 1 to 10</button><button class="linkbtn" data-act="rateno" data-p="' + esc(pl.id) + '">Not now</button></div></section>';   // 1.17: only once he has left it
const rate = (pl, liked) => { const k = rateKey(pl); if (k) { S.history[k] = { ...(S.history[k] ?? {}), liked, at: pl.day, title: pl.title }; store.set('history', S.history); } pl.rated = liked ? 1 : 0; if (!liked) pl.st = { ...pl.st, done: true }; savePlans(); };
const again = (pl, yes) => { const k = rateKey(pl); if (k && S.history[k]) { S.history[k].again = yes; store.set('history', S.history); } pl.again = yes; pl.st = { ...pl.st, done: true }; savePlans(); };
// a "Liked it" or "Not really" tapped on the evening's notification, with the app closed
const takeRates = () => { try { const q = JSON.parse(A?.takeRates?.() ?? 'null'); if (!Array.isArray(q) || !q.length) return; for (const x of q) { const pl = S.plans[x?.p]; if (pl && pl.rated == null) rate(pl, x.v === 1); } } catch (e) { console.log('rates: ' + e.message); } };
// last year's liked outings, back as traditions in the check-in
const traditions = () => {
  const t = today(), out = [];
  for (const [k, h] of Object.entries(S.history)) {
    if (!h?.liked || h.again === false || t - h.at < 350 || t - h.at > 380) continue;
    if (k.startsWith('i|')) { const p = ideaById(k.slice(2)); if (p) out.push({ p, title: p.n }); continue; }
    const r = S.events.find(r => r.day >= t && r.day <= t + 21 && !r.deal && D.seriesOf(r) === k); if (r) out.push({ r, title: r.title });
  }
  return out.slice(0, 2);
};
const tradBox = () => { const L = traditions(); return L.length ? '<div class="box trad"><h3>A year ago, you liked</h3>' + L.map(o => '<button class="wkp" data-act="' + (o.r ? 'open' : 'wplace') + '" data-id="' + esc(o.r ? o.r.id : o.p.id) + '" data-d="' + (o.r ? o.r.day : satOf(today())) + '"><b>' + esc(o.r ? D.sayDay(o.r.day, { weekday: 'short', month: 'short', day: 'numeric' }) : 'Again?') + '</b><span>' + esc(o.title) + '</span>' + ic('right') + '</button>').join('') + '</div>' : ''; };

// 2.0 (batch 2): the outing on one screen, as drawn. A ring counts down to leaving, the steps have their times and their if-thens
// (rule 4: the app remembers), "Running late" moves it all, and We're leaving opens directions. Packing, tickets, notes and How was it stay
const leaveAt = pl => { const lv = leaveOf(pl); return lv == null ? null : lv + (pl.late ?? 0); };
const thereBy = pl => pl.start + (pl.src === 'idea' ? 0 : pl.late ?? 0);   // a place moves with its plan; an event's start stays, so it's when you get there
const openOuting = id => { const pl = S.plans[id]; if (!pl) return; remember(); S.out = { id }; S.info = 'outing'; S.open = null; S.idea = null; SHEET.hidden = false; document.documentElement.classList.add('locked'); PANEL.innerHTML = outingView(); PANEL.scrollTop = 0; deep(); };
const coldFor = pl => { const w = IDS.dayWeather(S.wx, pl.day, today(), clock()); return !!w?.x && w.x.hi <= 7; };
// the steps: when, then what. Times come from leaving; the if-thens come from the kind of outing, the nap, the weather and a little one
const outSteps = pl => {
  const lv = leaveAt(pl), L = [], kid = S.prefs.kid?.name || 'the little one', o = srcOf(pl), drive = !!(o.r && (o.r.drive || D.driveThru(o.r))), pack = packOf(pl), got = new Set(pl.pack ?? []), packed = !!pack.length && pack.every(i => got.has(i.k));
  if (lv != null) {
    const tx = TIXON ? tixOf(pl.id) : [], ap = tx.find(t => t.k === 'app');
    L.push({ k: 'pack', at: lv - 30, w: 'pack: ' + pack.slice(0, 2).map(i => i.t.toLowerCase()).join(', ') + (pack.length > 2 ? ' and ' + (pack.length - 2) + ' more' : ''), done: packed });
    if (ap) L.push({ k: 'tixapp', at: lv - 15, w: 'open your tickets in ' + (ap.n || 'their app') + ' once, while you have signal, so they load', done: !!pl.steps?.tixapp });   // 2.12: a code that changes every few seconds
    L.push({ k: 'dress', at: lv - 10, w: coldFor(pl) ? 'coats, hats and shoes' : little() ? 'shoes on, a fresh diaper' : 'shoes on', done: !!pl.steps?.dress });
    L.push({ k: 'door', at: lv, w: 'out the door' + (pl.lot ? ' to ' + pl.lot.n : '') + (driveOf(pl) >= 30 ? ', about ' + driveOf(pl) + ' min in the car' : ''), done: !!pl.gone });
    if (!drive) {   // 2.12 (Brian, 23 Dec): then parked, then the walk in, with the tickets coming up
      L.push({ k: 'park', at: lv + driveOf(pl), w: 'park' + (pl.lot ? ' at ' + pl.lot.n : '') + (pl.spot ? ' (' + pl.spot + ')' : ''), done: !!pl.parked });
      L.push({ k: 'walk', at: lv + driveOf(pl) + 5, w: 'walk in' + (tx.length ? ': your ' + (tx.length > 1 ? 'tickets come' : 'ticket comes') + ' up' : ''), done: !!pl.inside });
    }
  }
  const dr = driveOf(pl), [n0] = NAP();
  if (little() && dr >= 40 && pl.start >= 0 && Math.abs(leaveAt(pl) - n0) <= 20) L.push({ k: 'if-trip', w: 'The nap is the drive: ' + (S.prefs.kid?.name || 'the little one') + ' sleeps on the way there. Keep the car quiet, and the snacks for after.' });
  else if (little() && dr >= 40 && pl.start >= 0 && Math.abs(endOf(pl) + 10 - n0) <= 30) L.push({ k: 'if-trip', w: 'Head home at ' + D.hm(endOf(pl)) + ': the nap is the drive home.' });
  if (little() && drive) L.push({ k: 'if-sleep', w: 'If ' + kid + ' falls asleep: keep driving the loop. Seeing it once is enough.' });
  else if (little() && pl.start >= 0 && napClash(pl.start, endOf(pl))) L.push({ k: 'if-nap', w: 'If the nap runs late: leave anyway, ' + kid + ' can finish it in the car.' });
  if (pl.rain && outdoorPlan(pl)) L.push({ k: 'if-rain', w: 'If it rains: switch to ' + pl.rain.title + '.' });
  else if (outdoorPlan(pl) && coldFor(pl)) L.push({ k: 'if-cold', w: 'If it’s too cold: keep it short. The car is the warm-up spot.' });
  L.push({ k: 'if-much', w: 'If it’s too much: leave early. A short trip still counts.' });
  return L;
};
// the ring: the last hour before leaving, with each step's time on it and where now is; the car at the top is leaving
const outRing = (pl, c, today_) => {
  const lv = leaveAt(pl), R = 118, C = 140, W = 60, pt = f => [C + R * Math.cos(Math.PI * (2 * f - .5)), C + R * Math.sin(Math.PI * (2 * f - .5))];
  const live = today_ && lv != null && !pl.gone && c < lv, f = live ? Math.max(0, Math.min(1, 1 - (lv - c) / W)) : 1;
  const arc = f >= .999 ? '<circle cx="' + C + '" cy="' + C + '" r="' + R + '" fill="none" stroke="url(#og)" stroke-width="12"/>' : f > .002 ? (() => { const [x, y] = pt(f); return '<path d="M' + C + ' ' + (C - R) + 'A' + R + ' ' + R + ' 0 ' + (f > .5 ? 1 : 0) + ' 1 ' + x.toFixed(1) + ' ' + y.toFixed(1) + '" fill="none" stroke="url(#og)" stroke-width="12" stroke-linecap="round"/>'; })() : '';
  const marks = lv == null ? '' : outSteps(pl).filter(x => x.at != null && x.at < lv && x.at > lv - W).map(x => { const [mx, my] = pt(1 - (lv - x.at) / W); return '<circle cx="' + mx.toFixed(1) + '" cy="' + my.toFixed(1) + '" r="7" class="' + (x.done || (today_ && x.at <= c) ? 'mk done' : 'mk') + '"/>'; }).join('');
  const [kx, ky] = pt(f);
  return '<svg class="oring" viewBox="0 0 280 280" aria-hidden="true"><defs><linearGradient id="og" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFC75A"/><stop offset="1" stop-color="#FF8A7A"/></linearGradient></defs><circle cx="' + C + '" cy="' + C + '" r="' + R + '" class="otrack" stroke-width="14" fill="none"/>' + arc + marks +
    (live ? '<circle cx="' + kx.toFixed(1) + '" cy="' + ky.toFixed(1) + '" r="13" class="oknob"/>' : '') + '<circle cx="' + C + '" cy="' + (C - R) + '" r="17" class="ocar"/><g transform="translate(' + (C - 9) + ' ' + (C - R - 9) + ') scale(.75)" class="ocar-ic">' + I.ic('car').replace(/^<svg[^>]*>|<\/svg>$/g, '') + '</g></svg>';
};
const bigTime = m => { const t = D.hm(m), x = /^(.*?)\s?(AM|PM)$/.exec(t); return x ? esc(x[1]) + '<small>' + x[2] + '</small>' : esc(t); };   // 5:40 PM, the PM smaller so it fits the ring
const minsWords = m => m >= 60 ? '<b>' + Math.floor(m / 60) + '</b><i>h</i>' + (m % 60 ? ' <b>' + (m % 60) + '</b><i>min</i>' : '') : '<b>' + Math.max(0, m) + '</b><i>min</i>';
const outingView = () => {
  const pl = S.out && S.plans[S.out.id];
  let h = '<div class="info-top otop"><button class="round" data-act="close" aria-label="Close">' + ic('x') + '</button><div class="ot-t"><small>Outing</small><h1>' + esc(pl ? pl.title : 'Outing') + '</h1></div>' + (pl ? '<span class="chip2">' + ic('clock') + esc(D.hm(clock())) + '</span>' : '') + '</div><div class="info-body ci out">';
  if (!pl) return h + '<p class="ci-p">This outing isn’t planned anymore.</p></div>';
  const t = today(), isToday = pl.day === t, c = clock(), lv = leaveAt(pl), by = pl.start >= 0 ? thereBy(pl) : null, end = endOf(pl), o = srcOf(pl), drive = !!(o.r && (o.r.drive || D.driveThru(o.r)));
  let k, big, sub;
  if (!isToday) { k = pickDay(pl.day) + (lv != null ? ' · leave at' : ''); big = lv != null ? bigTime(lv) : 'Any time'; sub = lv != null ? 'there by ' + D.hm(by) : 'No set time'; }
  else if (lv == null) { k = 'Today'; big = 'Any time'; sub = 'Go when it suits the nap'; }
  else if (c < lv && !pl.gone) { k = 'Leave in'; big = minsWords(lv - c); sub = 'at ' + D.hm(lv); }
  else if (c < by) { k = pl.gone ? 'On the way' : 'Time to leave'; big = pl.gone ? bigTime(by) : 'Now'; sub = pl.gone ? 'there by then' : 'there by ' + D.hm(by); }
  else if (c < end) { k = 'On now, till'; big = bigTime(end); sub = 'Have fun'; }
  else { k = 'All done'; big = '<b>' + ic('check') + '</b>'; sub = 'How was it?'; }
  h += '<div class="oring-w">' + outRing(pl, c, isToday) + '<div class="oring-c"><span class="k">' + esc(k) + '</span><span class="big num">' + big + '</span><span class="sub">' + esc(sub) + '</span></div></div>';
  const chips = []; if (driveOf(pl) && !drive) chips.push(['car', 'About ' + driveOf(pl) + ' min in the car', '']); if (drive) chips.push(['car', 'From the car', ''], ['moon', 'Pajamas fine', 'g']); if (pl.late) chips.push(['clock', 'Moved ' + pl.late + ' min', 'a']);
  h += '<div class="ochips">' + chips.map(([i, w, cl]) => '<span class="chip2 ' + cl + '">' + ic(i) + esc(w) + '</span>').join('') + '</div>' + ownBox(pl) + planBBox(pl) + rainBanner(pl);
  // 2.12: what comes first follows the day: before leaving, the packing; on the way, where to park; parked, the tickets, at the top
  const phase = !isToday || !pl.gone ? 'before' : !pl.parked ? 'drive' : !pl.inside ? 'parked' : 'in';
  if (phase === 'parked') h += tixOutBox(pl, true);
  if (phase === 'drive' && !drive) h += parkBox(pl, true);
  // the steps
  const L = outSteps(pl), nowK = !isToday ? null : (pl.gone && L.find(x => (x.k === 'park' || x.k === 'walk') && !x.done)?.k) || L.find(x => x.at != null && !x.done && x.at + 10 > c)?.k;
  h += '<ol class="osteps">' + L.map(x => { const st = x.done ? 'done' : x.k === nowK ? 'now' : x.at == null ? 'if' : 'next', soon = x.k === nowK && x.at > c ? inWords(x.at - c) : '';
    return '<li class="' + st + '"><button data-act="ostep" data-k="' + x.k + '"' + (x.at == null ? ' disabled' : ' aria-pressed="' + !!x.done + '"') + '><span class="odot">' + (x.done ? ic('check') : x.at == null ? ic('info') : '') + '</span><span class="ow">' + (x.at != null ? '<em>At ' + esc(D.hm(x.at)) + ':</em> ' : '') + esc(x.w) + '</span>' + (soon ? '<i>' + esc(soon) + '</i>' : '') + '</button></li>'; }).join('') + '</ol>';
  h += phase === 'before' ? oPackBox(pl) + tixOutBox(pl, false) + (drive ? '' : parkBox(pl, false)) : (phase === 'parked' ? '' : tixOutBox(pl, false)) + (phase === 'drive' || drive ? '' : parkBox(pl, true)) + oPackBox(pl);
  h += oThereBox(pl, isToday && (pl.gone || c >= (lv ?? 0)));
  // the bottom: We're leaving (then Directions, then How was it) and Running late
  const dirAct = o.r ? 'data-act="dir" data-id="' + esc(o.r.id) + '"' : o.p ? 'data-act="idir" data-id="' + esc(o.p.id) + '"' : '';
  let bar = '';
  const tx = TIXON ? tixOf(pl.id) : [], pid = esc(pl.id);
  if (isToday && c >= end || isToday && c >= (by ?? end) && (pl.inside || (drive && pl.gone))) bar = pl.src === 'invite' ? '<button class="btn gold grow" data-act="odone" data-p="' + esc(pl.id) + '">' + ic('check') + 'Done</button>' : pl.score != null ? '<p class="ci-ok">' + ic('check') + 'Rated ' + pl.score + ' of 10. The picks learn from it.</p>' : '<button class="btn gold grow" data-act="rateit" data-p="' + esc(pl.id) + '">' + ic('star') + 'How was it?</button>';
  else if (isToday && !pl.gone && lv != null) bar = '<button class="btn gold grow" data-act="ogo" data-p="' + pid + '">' + ic('car') + 'We’re leaving</button><button class="btn glass grow" data-act="olate" data-p="' + pid + '">' + ic('clock') + 'Running late? Move it all 10 min</button>';
  else if (isToday && pl.gone && !pl.parked && !drive) bar = '<button class="btn gold grow" data-act="opark" data-p="' + pid + '">' + ic('parking') + 'We’ve parked</button>' + (dirAct ? '<button class="btn glass grow" data-act="odir" data-p="' + pid + '">' + ic('go') + 'Directions</button>' : '');   // 2.12
  else if (isToday && pl.parked && !pl.inside && !drive) bar = '<button class="btn gold grow" data-act="oin" data-p="' + pid + '">' + ic('check') + 'We’re in</button>' + (tx.length ? '<button class="btn glass grow" data-act="tixin" data-p="' + pid + '">' + ic('ticket') + (tx.length > 1 ? 'Show the tickets' : 'Show the ticket') + '</button>' : '');
  else if (isToday && pl.inside && tx.length) bar = '<button class="btn glass grow" data-act="tixin" data-p="' + pid + '">' + ic('ticket') + (tx.length > 1 ? 'Show the tickets' : 'Show the ticket') + '</button>';
  else if (dirAct) bar = '<button class="btn gold grow" ' + (isToday && pl.gone ? 'data-act="odir" data-p="' + pid + '"' : dirAct) + '>' + ic('go') + 'Directions</button>';
  return h + (bar ? '<div class="obar">' + bar + '</div>' : '') + '</div>';
};
const oPackBox = pl => {
  const L = packOf(pl), got = new Set(pl.pack ?? []), all = L.every(i => got.has(i.k));
  return '<div class="box opack"><h3>Pack</h3><ul class="pack">' + L.map(i => '<li><button data-act="opack" data-k="' + i.k + '" aria-pressed="' + got.has(i.k) + '"' + (got.has(i.k) ? ' class="on"' : '') + '><span class="tick">' + (got.has(i.k) ? ic('check') : '') + '</span>' + ic(i.i) + esc(i.t) + '</button></li>').join('') + '</ul>' + (all ? '<p class="ci-ok">' + ic('check') + 'Packed</p>' : '') + '</div>';
};
// there: what it's like, the tickets, and notes for next time (the last two also before, so nothing is lost)
const oThereBox = (pl, there) => {
  const o = srcOf(pl), k = rateKey(pl), url = o.r?.url || o.p?.url || '', tags = [], park = o.p?.park ?? '';
  if (o.r) { const a = aboutOf(o.r), c = crowd(o.r), act = D.actOf(o.r, a); tags.push([D.isOutdoor(o.r, a) ? 'tree' : 'house', D.isOutdoor(o.r, a) ? 'Outdoors' : 'Indoors'], ['people', c.word], ['walk', ACTWORD[act.n]]); }
  else if (o.p) { tags.push([o.p.io === 'out' ? 'tree' : 'house', o.p.io === 'out' ? 'Outdoors' : o.p.io === 'both' ? 'Indoors and out' : 'Indoors']); if (o.p.act) tags.push(['walk', ACTWORD[o.p.act[0]]]); }
  let h = '<div class="box othere"><h3>' + (there ? 'There' : 'When you get there') + '</h3>' + (tags.length ? '<div class="tags otags">' + tags.map(([i, w]) => '<span class="tag">' + ic(i) + esc(w) + '</span>').join('') + '</div>' : '');
  if (park && WEB) h += '<p class="opark">' + ic('pin') + '<span><b>Parking:</b> ' + esc(park) + '</span></p>';   // 2.12: on his phone it's in Parking
  if (o.p?.tips?.length) h += '<ul class="otips">' + o.p.tips.slice(0, 2).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>';
  const link = url ? '<button class="linkbtn" data-act="url" data-url="' + esc(url) + '">' + ic('web') + 'Their page</button>' : '';
  h += link;   // 2.12: tickets and confirmations have their own box (tix.js)
  if (k) h += '<label class="field"><span>Notes for next time: parking, the best spot, what to bring</span><textarea id="onote" rows="3" maxlength="500">' + esc(S.notes[k] ?? '') + '</textarea></label><button class="btn glass sm" data-act="onote">' + ic('check') + 'Keep it</button>';
  return h + '</div>';
};
// PLAN B FOR WEATHER (idea 2): rain or real cold on an outdoor plan brings indoor swaps at the same time, two at most, each one tap
const threatOf = pl => {
  if (!outdoorPlan(pl) || pl.day < today()) return null;
  const w = IDS.dayWeather(S.wx, pl.day, today(), clock()); if (!w?.x) return null;
  const hr = pl.start >= 0 ? D.wxHour(S.wx, pl.day, Math.min(23, Math.floor(pl.start / 60))) : null, p = hr?.p ?? w.x.p ?? 0;
  if (w.wet || p >= 50) return { k: 'rain', why: (p ? p + '% chance of ' + (w.x.hi <= 1 ? 'snow' : 'rain') : 'Rain') + (pl.start >= 0 ? ' around ' + D.hm(pl.start) : '') };
  if (w.x.hi <= 0 || (hr?.a ?? 99) <= -6) return { k: 'cold', why: 'Below freezing' + (hr?.a != null ? ', feels like ' + deg(hr.a) : '') };
  return null;
};
const planB = pl => {
  const th = threatOf(pl); if (!th) return null;
  const a = pl.start >= 0 ? pl.start : SLOTS()[0][0], e = pl.start >= 0 ? endOf(pl) : SLOTS()[0][1], L = [], wd = IDS.dayWeather(S.wx, pl.day, today(), clock());
  for (const r of S.events) {
    if (r.day !== pl.day || r.deal || r.id === pl.ref || hardFor(r) || D.isOutdoor(r, aboutOf(r)) || r.start < 0 || Math.abs(r.start - a) > 90) continue;
    const f = D.fitOf(r, S.cal); if (f.s === 'out' || f.s === 'clash') continue;
    L.push({ k: 'ev', id: r.id, title: r.title, at: r.start, s: 40 - Math.abs(r.start - a) / 6 + taste(D.seriesOf(r)) - crowd(r).level * 3 });
  }
  for (const p of IDS.LIST) {
    if (p.io !== 'in' || p.id === pl.ref || (little() && p.hard)) continue;
    const sc = IDS.scoreOf(p, pl.day, a, S.wx, wd, null, true, little()); if (!sc) continue;
    L.push({ k: 'idea', id: p.id, title: p.n, at: a, s: sc.s / 2 + taste('i|' + p.id) });
  }
  L.sort((x, y) => y.s - x.s);
  return { ...th, a, e, swaps: L.slice(0, 2) };
};
const planBBox = pl => {
  const b = planB(pl); if (!b || !b.swaps.length) return '';
  return '<div class="box planb"><div class="pb-h">' + ic(b.k === 'rain' ? 'umbrella' : 'snow') + '<div><b>Plan B, indoors</b><span>' + esc(b.why) + '. Same time, nothing lost:</span></div></div>' +
    b.swaps.map(x => '<div class="pb-r"><span><b>' + esc(x.title) + '</b><i>' + esc(x.k === 'ev' ? D.hm(x.at) : D.span(b.a, b.e)) + ' · indoors</i></span><button class="btn glass sm" data-act="bswap" data-p="' + esc(pl.id) + '" data-k="' + x.k + '" data-id="' + esc(x.id) + '">Swap</button></div>').join('') + '</div>';
};
// 2.2: the countdown to leaving on the lock screen (Countdown.java): today's outing, or nothing once he's left
const countdownOf = () => {
  const pl = outingNow(); if (!pl || pl.gone) return null;
  const t = today(), lv = leaveAt(pl); if (lv == null) return null;
  const o = srcOf(pl), where = o.r ? whereTo(o.r) : o.p ? IDS.whereOf(o.p, pl.day)?.a || '' : pl.place || '';
  return { id: pl.id, title: pl.title, leave: D.msOf(t, lv), start: D.msOf(t, thereBy(pl)), moves: pl.src === 'idea', where, steps: outSteps(pl).filter(x => x.at != null && !['door', 'park', 'walk'].includes(x.k)).map(x => ({ at: D.msOf(t, x.at), w: x.w })) };
};
let cdSent = '';
const toCountdown = () => { if (WEB || !A?.countdown) return; try { const j = JSON.stringify(countdownOf()); if (j !== cdSent) { cdSent = j; A.countdown(j); } } catch (e) { console.log('countdown: ' + e.message); } };
// "+10 min" tapped on the countdown with the app closed: the plan moves here too
const takeLate = () => { try { const q = JSON.parse(A?.takeLate?.() ?? 'null'); if (!Array.isArray(q) || !q.length) return; for (const x of q) { const pl = S.plans[x?.p], m = Math.max(0, Math.min(120, +x?.m || 0)); if (!pl || !m) continue; if (pl.src === 'idea') { pl.start += m; pl.end = (pl.end > 0 ? pl.end : pl.start + 80) + m; reCal(pl); } else pl.late = (pl.late ?? 0) + m; } savePlans(); } catch (e) { console.log('late: ' + e.message); } };
const outingModel = () => { const pl = outingNow(); if (!pl) return null; const t = today(), lv = leaveAt(pl); return { t: pl.title, leave: lv == null ? 0 : D.msOf(t, lv), start: pl.start >= 0 ? D.msOf(t, pl.start) : 0, end: D.msOf(t, endOf(pl)) }; };

// "I'VE GOT THIS" (1.14): a plan has an owner, him or her. Her app sees his plans and how far along each is, and can take one
const meOwn = () => ({ id: P?.ready && P.paired() ? P.me().id : 'me', name: P?.ready && P.paired() ? (P.me().name || '') : '' });
const mine = pl => !!pl.own && (pl.own.id === (WEB ? '' : 'me') || (!!P?.ready && P.paired() && pl.own.id === P.me().id));
const ownWord = pl => !pl.own ? '' : mine(pl) ? 'You’ve got this' : (pl.own.name || askName() || (WEB ? 'He' : 'She')) + ' has this';
const needsBook = pl => { const o = srcOf(pl); return !!(o.r && D.bookOf(o.r, aboutOf(o.r), o.r.src === 'L' ? S.reg[o.r.lid] : null, today(), now())); };
const bookedOf = pl => { const o = srcOf(pl); return !!(pl.st?.booked || (o.r && S.book[o.r.id]?.s === 'booked')); };
const progOf = pl => { const L = [['Planned', true]]; if (pl.need ?? needsBook(pl)) L.push(['Booked', bookedOf(pl)]); L.push(['Packed', !!pl.st?.packed], ['Done', !!pl.st?.done]); return L; };
const progLine = pl => '<span class="prog" aria-label="' + esc(progOf(pl).map(([w, on]) => w + (on ? ' yes' : ' not yet')).join(', ')) + '">' + progOf(pl).map(([w, on]) => '<em' + (on ? ' class="on"' : '') + '>' + (on ? ic('check') : '') + w + '</em>').join('') + '</span>';
const ownBox = pl => pl.own ? '<p class="own">' + ic(mine(pl) ? 'check' : 'users') + '<b>' + esc(ownWord(pl)) + '</b>' + (mine(pl) ? '<button class="linkbtn" data-act="claim" data-p="' + esc(pl.id) + '">Hand it back</button>' : '') + '</p>'
  : '<button class="btn glass sm gotit" data-act="claim" data-p="' + esc(pl.id) + '">' + ic('check') + 'I’ve got this</button>';
const ownTag = pl => pl.own ? '<em class="ownt">' + esc(mine(pl) ? 'You' : pl.own.name || askName() || (WEB ? 'Him' : 'Her')) + '</em>' : '';
// small wins: outings this month (done, or their day has passed)
const outingsThisMonth = () => { const t = today(), P0 = D.partsOf(t); return Object.values(S.plans).filter(p => p.src !== 'invite' && (p.st?.done || p.day < t) && D.partsOf(p.day).month === P0.month && D.partsOf(p.day).year === P0.year).length; };
const restThisMonth = () => { const t = today(), P0 = D.partsOf(t), m = d => { const p = D.partsOf(d); return p.month === P0.month && p.year === P0.year; }; return Object.keys(S.rest).map(Number).filter(m).length + Object.keys(S.off).map(Number).filter(d => m(d) && D.partsOf(d).weekday !== 0 && D.partsOf(d).weekday !== 6).length; };   // 2.2: rest kept on purpose is a win (rule 7)
const winsLine = () => { const n = outingsThisMonth(), r = restThisMonth(), k = weeksPlanned(), L = []; if (n) L.push(n + (n === 1 ? ' outing' : ' outings') + ' this month'); if (r) L.push(r + (r === 1 ? ' rest day' : ' rest days') + ', on purpose'); if (k > 1) L.push(k + ' weeks planned'); return L.join(' · '); };

// his phone: the plans to her app, one node each (title, day, time, place, who has it, how far along). No calendar entries go
let planT = 0, sentPlans = {}, plansOff = null;
const planOut = pl => ({ id: pl.id, t: pl.title, day: pl.day, s: pl.start, e: endOf(pl), place: pl.place || '', need: needsBook(pl), b: bookedOf(pl), p: !!pl.st?.packed, d: !!pl.st?.done });
const syncPlans = () => {
  if (WEB || BG || !P?.ready || !P.paired()) return;
  clearTimeout(planT);
  planT = setTimeout(async () => {
    try {
      const t = today(), keep = new Set();
      for (const pl of Object.values(S.plans)) { if (pl.day < t - 2) continue; keep.add(pl.id); const o = planOut(pl), j = JSON.stringify(o); if (sentPlans[pl.id] !== j) { await P.planPut(o); sentPlans[pl.id] = j; } }
      for (const id of Object.keys(sentPlans)) if (!keep.has(id)) { await P.planDrop(id); delete sentPlans[id]; }
    } catch (e) { console.log('plans: ' + e.message); }
  }, 1200);
};
const watchPlans = async () => {
  if (plansOff || !P?.ready || !P.paired()) return;
  try {
    plansOff = await P.plans(m => {
      if (WEB) { S.rplans = Object.values(m).filter(x => x?.id).map(x => ({ id: x.id, title: x.t, day: x.day, start: x.s, end: x.e, place: x.place, need: !!x.need, st: { booked: !!x.b, packed: !!x.p, done: !!x.d }, own: x.own ?? null })); if (!S.open && !S.info && !S.idea) paint(); return; }
      let ch = false;
      for (const x of Object.values(m)) {
        const pl = x?.id && S.plans[x.id];
        if (!pl) { if (x?.id && !sentPlans[x.id]) P.planDrop(x.id).catch(() => {}); continue; }   // gone from his phone
        const o = x.own ?? null; if (JSON.stringify(o) !== JSON.stringify(pl.own ?? null)) { pl.own = o; ch = true; }
      }
      if (ch) { store.set('plans', S.plans); if (S.info === 'outing' || S.open || S.idea) paintSheet(); else paint(); }
    });
  } catch (e) { console.log('plans: ' + e.message); }
  syncPlans();
};
// her app: his plans, the next two weeks, with who has each and how far along it is
const herPlans = () => {
  const t = today(), L = (S.rplans ?? []).filter(p => p.day >= t && p.day <= t + 14 && !p.st.done).sort((a, b) => a.day - b.day || a.start - b.start);
  if (!L.length) return '';
  return '<section class="wkend planned herplans" aria-label="Plans"><div class="wkend-h">' + ic('calendar') + '<h2>Plans</h2><span>' + esc(partner() ? 'From ' + partner() : '') + '</span></div>' + L.map(p => '<div class="hp"><div class="hp-t"><b>' + esc(D.sayDay(p.day, { weekday: 'short', month: 'short', day: 'numeric' }) + (p.start >= 0 ? ' · ' + D.hm(p.start) : '')) + '</b><span>' + esc(p.title) + '</span>' + (p.place ? '<i>' + esc(p.place) + '</i>' : '') + '</div>' + progLine(p) + ownBox(p) + '</div>').join('') + '</section>';
};

