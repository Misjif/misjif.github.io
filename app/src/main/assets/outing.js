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
const outingNow = () => { const t = today(), c = clock(); return plansOn(t).find(p => !p.st?.done && !p.left && endOf(p) > c) ?? null; };   // 1.17: once he has left, it's over for him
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
  if ((o.r && !o.r.free) || (o.p && o.p.cost && !/^free/i.test(o.p.cost))) add('pay', 'Tickets, or a way to pay', 'ticket');
  if (cat === 'library' || o.r?.src === 'L') add('card', 'Library card', 'book');
  if (/splash|spray|pool|water play|swim/.test(words) && (w?.x?.hi ?? 0) >= 22) add('swim', 'Swimsuits and a towel', 'drop');
  if (cat === 'play' || /trampoline|indoor play|play ?place/.test(words)) add('socks', 'Socks for the play area', 'shirt');
  if (/farm|zoo|animal|petting|pony/.test(words) || cat === 'horse') add('hands', 'Hand wipes', 'drop');
  if (pl.src === 'invite') add('gift', 'The gift', 'gift');
  return L;
};
const OSTEPS = ['Pack', 'Get ready', 'Go', 'There', 'After'];
const stepNow = pl => { if (pl.day !== today()) return 0; const c = clock(), lv = leaveOf(pl); if (c >= endOf(pl)) return 4; if (pl.start >= 0 && c >= pl.start) return 3; if (lv != null && c >= lv) return 2; if (lv != null && c >= lv - 30) return 1; return 0; };
const openOuting = (id, step) => { const pl = S.plans[id]; if (!pl) return; remember(); S.out = { id, step: step ?? stepNow(pl) }; S.info = 'outing'; S.open = null; S.idea = null; SHEET.hidden = false; document.documentElement.classList.add('locked'); PANEL.innerHTML = outingView(); PANEL.scrollTop = 0; deep(); };
// Today: the day's outing, with when to leave; once it's over, two taps on how it was
const outingCard = () => {
  const pl = outingNow();
  if (pl) {
    const lv = leaveOf(pl), c = clock(), when = pl.start >= 0 ? D.hm(pl.start) : 'Today';
    const sub = lv == null ? 'Packing list and directions' : c < lv ? 'Leave by ' + D.hm(lv) + ' (' + inWords(lv - c) + ')' : c < pl.start ? 'Time to leave' : 'On now, till ' + D.hm(endOf(pl));
    return '<button class="outbar" data-act="outing" data-p="' + esc(pl.id) + '">' + ic('car') + '<span><b>' + esc('Today: ' + pl.title + ' · ' + when) + '</b><i>' + esc(sub) + '</i></span>' + ic('right') + '</button>' + rainBanner(pl);
  }
  const q = toRate(); return q ? rateCard(q) : '';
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

// THE OUTING SCREEN: one step a screen, like the check-in
const outingView = () => {
  const pl = S.out && S.plans[S.out.id];
  let h = '<div class="info-top"><button class="round" data-act="close" aria-label="Close">' + ic('x') + '</button><h1>' + esc(pl ? pl.title : 'Outing') + '</h1></div><div class="info-body ci out">';
  if (!pl) return h + '<p class="ci-p">This outing isn’t planned anymore.</p></div>';
  const st = S.out.step, n = OSTEPS.length;
  h += '<p class="out-when">' + esc(pickDay(pl.day) + (pl.start >= 0 ? ' · ' + D.span(pl.start, endOf(pl)) : '') + (pl.place ? ' · ' + pl.place : '')) + '</p>' + ownBox(pl);
  h += '<div class="dots" aria-label="Step ' + (st + 1) + ' of ' + n + '">' + OSTEPS.map((x, i) => '<i class="' + (i < st ? 'done' : i === st ? 'on' : '') + '"></i>').join('') + '</div><h2 class="ci-h">' + esc(OSTEPS[st]) + '</h2>';
  h += rainBanner(pl) + [oPackStep, oReadyStep, oGoStep, oThereStep, oAfterStep][st](pl);
  return h + '<div class="ci-nav">' + (st > 0 ? '<button class="btn glass" data-act="oback">' + ic('left') + 'Back</button>' : '<span></span>') + (st < n - 1 ? '<button class="btn gold" data-act="onext">Next' + ic('right') + '</button>' : '<span></span>') + '</div></div>';
};
const oPackStep = pl => {
  const L = packOf(pl), got = new Set(pl.pack ?? []), all = L.every(i => got.has(i.k));
  return '<p class="ci-p">' + (all ? 'All packed.' : 'Tap each one as it goes in the bag.') + '</p><ul class="pack">' + L.map(i => '<li><button data-act="opack" data-k="' + i.k + '" aria-pressed="' + got.has(i.k) + '"' + (got.has(i.k) ? ' class="on"' : '') + '><span class="tick">' + (got.has(i.k) ? ic('check') : '') + '</span>' + ic(i.i) + esc(i.t) + '</button></li>').join('') + '</ul>' + (all ? '<p class="ci-ok">' + ic('check') + 'Packed</p>' : '');
};
const oReadyStep = pl => {
  const lv = leaveOf(pl), c = pl.day === today() ? clock() : -1; if (lv == null) return '<p class="ci-p">No set time, so go when it suits the nap.</p>';
  const rows = [[lv - 30, 'Start getting ready', 'shirt'], [lv, 'Out the door', 'house'], [null, 'About ' + driveOf(pl) + ' min in the car', 'car'], [pl.start, 'It starts', 'sparkle']];
  const next = c >= 0 ? rows.find(([m]) => m != null && m > c) : null;
  return '<p class="ci-p">' + (next && c >= 0 ? esc(next[1] + ' ' + inWords(next[0] - c)) + '.' : 'The times, from getting ready to the start.') + '</p><ol class="otl">' + rows.map(([m, w, i]) => '<li class="' + (m != null && c >= 0 && m <= c ? 'past' : m != null && next && m === next[0] ? 'next' : '') + '">' + ic(i) + '<b>' + (m != null ? esc(D.hm(m)) : '') + '</b><span>' + esc(w) + '</span></li>').join('') + '</ol>';
};
const oGoStep = pl => {
  const o = srcOf(pl), park = o.p?.park ?? '';
  let h = '<p class="ci-p">About ' + driveOf(pl) + ' minutes in the car' + (pl.place ? ', to ' + esc(pl.place) : '') + '.</p>';
  if (o.r) h += '<button class="btn gold" data-act="dir" data-id="' + esc(o.r.id) + '">' + ic('map') + 'Directions</button>';
  else if (o.p) h += '<button class="btn gold" data-act="idir" data-id="' + esc(o.p.id) + '">' + ic('map') + 'Directions</button>';
  if (park) h += '<div class="box"><h3>Parking</h3><p>' + esc(park) + '</p></div>';
  return h;
};
const oThereStep = pl => {
  const o = srcOf(pl), k = rateKey(pl), url = o.r?.url || o.p?.url || '', tags = [];
  if (o.r) { const a = aboutOf(o.r), c = crowd(o.r), act = D.actOf(o.r, a); tags.push([D.isOutdoor(o.r, a) ? 'tree' : 'house', D.isOutdoor(o.r, a) ? 'Outdoors' : 'Indoors'], ['people', c.word], ['walk', ACTWORD[act.n]]); }
  else if (o.p) { tags.push([o.p.io === 'out' ? 'tree' : 'house', o.p.io === 'out' ? 'Outdoors' : o.p.io === 'both' ? 'Indoors and out' : 'Indoors']); if (o.p.act) tags.push(['walk', ACTWORD[o.p.act[0]]]); }
  let h = tags.length ? '<div class="tags otags">' + tags.map(([i, w]) => '<span class="tag">' + ic(i) + esc(w) + '</span>').join('') + '</div>' : '';
  if (o.p?.tips?.length) h += '<ul class="otips">' + o.p.tips.slice(0, 2).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>';
  const link = url ? '<button class="linkbtn" data-act="url" data-url="' + esc(url) + '">' + ic('web') + 'Their page</button>' : '';
  const needs = (o.r && (!o.r.free || D.bookOf(o.r, aboutOf(o.r), o.r.src === 'L' ? S.reg[o.r.lid] : null, today(), now()))) || (o.p && o.p.cost && !/^free/i.test(o.p.cost)) || !!pl.conf;
  h += needs ? '<div class="box"><h3>Tickets</h3>' + link + '<label class="field"><span>Confirmation, or a note</span><input id="oconf" type="text" maxlength="120" value="' + esc(pl.conf ?? '') + '"></label><button class="btn glass sm" data-act="oconf">' + ic('check') + 'Save</button></div>' : link;
  if (k) h += '<div class="box"><h3>Notes for next time</h3><label class="field"><span>Parking, the best spot, what to bring</span><textarea id="onote" rows="3" maxlength="500">' + esc(S.notes[k] ?? '') + '</textarea></label><button class="btn glass sm" data-act="onote">' + ic('check') + 'Keep it</button></div>';
  return h;
};
const oAfterStep = pl => {
  if (pl.src === 'invite') return '<p class="ci-p">Have fun.</p><button class="btn gold" data-act="odone" data-p="' + esc(pl.id) + '">' + ic('check') + 'Done</button>';
  if (pl.score != null) return '<p class="ci-ok">' + ic('check') + 'Rated ' + pl.score + ' of 10. The picks learn from it.</p>';
  return '<p class="ci-p">' + (locState() === 'granted' ? 'Once you’ve left, the app asks how it was. Or now:' : 'After you’re back:') + '</p><button class="btn gold" data-act="rateit" data-p="' + esc(pl.id) + '">' + ic('star') + 'Rate it, 1 to 10</button>' + locAsk();
};
const outingModel = () => { const pl = outingNow(); if (!pl) return null; const t = today(), lv = leaveOf(pl); return { t: pl.title, leave: lv == null ? 0 : D.msOf(t, lv), start: pl.start >= 0 ? D.msOf(t, pl.start) : 0, end: D.msOf(t, endOf(pl)) }; };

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
const winsLine = () => { const n = outingsThisMonth(), k = weeksPlanned(), L = []; if (n) L.push(n + (n === 1 ? ' outing' : ' outings') + ' this month'); if (k > 1) L.push(k + ' weeks planned'); return L.join(' · '); };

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

