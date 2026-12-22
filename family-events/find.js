'use strict';
// Lexington Family Events 2.0: Find (1.x Explore): every event, with filters, and the search.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (core.js first, shell.js last).
// EXPLORE
const WHEN = [['today', 'Today'], ['tomorrow', 'Tomorrow'], ['weekend', 'Weekend'], ['week', '7 days'], ['all', 'All']];
const FLAGS = [['free', 'Free', 'tag'], ['tots', 'Ages 0–3', 'smile'], ['fits', 'Fits my calendar', 'check'], ['quiet', 'Less crowded', 'people'], ['easy', 'Low activity', 'walk'], ['inside', 'Indoors', 'house'], ['outside', 'Outdoors', 'tree'], ['new', 'New', 'sparkle'], ['trips', 'Day trips', 'car']];
const rangeOf = w => { const t = today(), wd = D.partsOf(t).weekday; if (w === 'today') return [t, t]; if (w === 'tomorrow') return [t + 1, t + 1]; if (w === 'weekend') return wd === 0 ? [t, t] : wd === 6 ? [t, t + 1] : [t + 6 - wd, t + 7 - wd]; if (w === 'week') return [t, t + 6]; return [t, t + 400]; };
const fits = r => { const s = D.fitOf(r, S.cal).s; return s === 'open' || s === 'iffy'; };   // iffy ones still fit, in yellow
// 1.19: the words an event can be found by, kept until its details change
const hays = new Map();
const hayFor = r => { const a = aboutOf(r), k = r.title + '|' + (a?.at ?? 0) + '|' + !!r.drive; let h = hays.get(r.id); if (h?.k !== k) { h = D.hayOf([r.title, r.place, r.town, D.KINDS[r.kind]?.name, a?.text, a?.ages, a?.addr, r.free ? 'free' : '', r.drive ? 'drive-through' : ''].join(' ')); h.k = k; hays.set(r.id, h); } return h; };
// 2.3: SEASONAL PACKS. A few kinds of outing that only make sense part of the year, each a tap: its events, and the places that go with it
const PACKS = [
  { k: 'lights', n: 'Holiday lights', i: 'sparkle', m: [11, 12, 1], re: /\b(lights?|luminar\w*|light show|drive[- ]?thru|drive[- ]?through)\b/i, ideas: /\blights?\b/i },
  { k: 'santa', n: 'Santa and winter fun', i: 'gift', m: [11, 12], re: /\b(santa|claus|elf|elves|gingerbread|grinch|polar express|nutcracker|snow|sleigh|reindeer|ice skat\w*)\b/i, ideas: /\b(skat\w*|snow)\b/i },
  { k: 'eggs', n: 'Egg hunts', i: 'sun', m: [3, 4], re: /\b(egg hunts?|easter|bunny|bunnies)\b/i },
  { k: 'splash', n: 'Splash pads and pools', i: 'drop', m: [5, 6, 7, 8, 9], re: /\b(splash|spray ?(pad|park|ground)|pools?|water play|swim\w*)\b/i, ideas: /\b(splash|spray|pool|aquatic|water)\b/i },
  { k: 'pumpkins', n: 'Pumpkins and fall', i: 'leaf', m: [9, 10, 11], re: /\b(pumpkins?|hayrides?|corn maze|fall festival|harvest|halloween|trick[- ]or[- ]treat|trunk[- ]or[- ]treat)\b/i, ideas: /\b(farm|orchard|pumpkin|maze)\b/i },
];
const packsNow = () => { const m = D.partsOf(today()).month; return PACKS.filter(p => p.m.includes(m)); };
const seasonPack = () => PACKS.find(p => p.k === S.pack && packsNow().includes(p)) ?? null;
// 2.3: ONE SEARCH for events and places: the places whose name, kind, area or what they're like have every word
const phays = new Map();
const phayFor = p => { let h = phays.get(p.id); if (!h) { h = D.hayOf([p.n, p.what, p.area, p.cat?.name, p.ages, p.io === 'in' ? 'indoors indoor inside' : p.io === 'out' ? 'outdoors outdoor outside' : 'indoors outdoors', p.cost === 0 ? 'free' : '', ...(p.tips ?? [])].join(' ')); phays.set(p.id, h); } return h; };
const placeHits = () => {
  const pk = seasonPack(), f = D.finder(S.q, today());
  if (!f.words.length && !pk?.ideas) return [];
  let L = IDS.LIST.filter(p => !(little() && p.hard));
  if (pk?.ideas) L = L.filter(p => pk.ideas.test(p.n + ' ' + (p.what ?? '')));
  if (f.words.length) { f.prep(L.map(phayFor)); L = L.filter(p => f.count(phayFor(p)) === f.words.length); }
  return L.slice(0, 6);
};
const placesPart = () => {
  const L = placeHits(); if (!L.length) return '';
  const day = ideaDay();
  return '<div class="fplaces"><div class="dayhead"><b>Places</b><span class="w">' + L.length + (L.length === 6 ? '+' : '') + '</span></div>' + L.map(p => { const sw = statusWords(p, day); return '<button class="fprow" data-act="wplace" data-id="' + p.id + '" data-d="' + day + '" style="' + kStyle(p.cat) + '"><span class="fpi">' + ic(p.cat.icon) + '</span><span class="fpt"><b>' + esc(p.n) + '</b><i>' + esc([p.area, sw.t].filter(Boolean).join(' · ')) + '</i></span>' + ic('right') + '</button>'; }).join('') + '</div>';
};
const exploreList = () => {
  const f = D.finder(S.q, today()), [a, b] = f.when.day !== null ? [f.when.day, f.when.to] : rangeOf(S.when), F = S.flags, pk = seasonPack();
  const list = live().filter(r => {
    if (r.day < a || r.day > b || r.deal || (S.kind >= 0 && r.kind !== S.kind)) return false;
    if (pk && !pk.re.test(r.title + ' ' + (r.place ?? '') + ' ' + (r.drive || D.driveThru(r) ? 'drive thru' : ''))) return false;
    const ab = aboutOf(r);
    if (F.has('free') && !r.free) return false;
    if (F.has('tots') && (!(r.tots || /bab|toddler|infant/i.test(ab?.ages ?? '')) || hardFor(r))) return false;
    if (F.has('fits') && !fits(r)) return false;
    if (F.has('quiet') && crowd(r).level > 1) return false;
    if (F.has('easy') && D.actOf(r, ab).n > 1) return false;
    if (F.has('inside') && D.isOutdoor(r, ab)) return false;
    if (F.has('outside') && !D.isOutdoor(r, ab)) return false;
    if (F.has('new') && !isNew(r)) return false;
    if (F.has('trips') && !r.town) return false;
    return true;
  });
  S.qinfo = { label: f.when.label, words: f.words, part: false, more: 0 };
  if (!f.words.length) return list.sort(byTime);
  const pool = live().filter(r => !r.deal); f.prep(pool.map(hayFor));
  const n = list.map(r => f.count(hayFor(r))), best = Math.max(0, ...n), whole = f.words.length;
  S.qinfo.part = best > 0 && best < whole;   // no event has every word: these have the most of them
  S.qinfo.more = pool.filter(r => (f.when.day === null || (r.day >= a && r.day <= b)) && f.count(hayFor(r)) === whole).length - n.filter(x => x === whole).length;   // all the words, but other days or filters
  return list.filter((r, i) => best > 0 && n[i] === best).sort(byTime);
};
const exploreTop = () => '<div class="top"><h1>Find<small id="cnt"></small><button class="btn glass sm addlink" data-act="lkpaste">' + ic('web') + 'Add from a link</button></h1><label class="search">' + ic('search') + '<input id="q" type="search" placeholder="Search events, places, days, ages" value="' + esc(S.q) + '" autocomplete="off" enterkeyhint="search"><button data-act="clearq" aria-label="Clear the search"' + (S.q ? '' : ' hidden') + '>' + ic('x') + '</button></label>' +
  '<div class="seg" id="when" role="tablist">' + WHEN.map(([k, l]) => '<button data-act="when" data-w="' + k + '" role="tab" aria-selected="' + (S.when === k) + '"' + (S.when === k ? ' class="on"' : '') + '>' + l + '</button>').join('') + '</div><div class="fchips"><div class="chips" id="packs"></div><div class="chips" id="flags"></div><div class="chips" id="kinds"></div></div></div><div id="results"></div>';
const exploreParts = () => {
  const pn = packsNow(); $('#packs').innerHTML = pn.length ? pn.map(p => '<button class="chip pack' + (S.pack === p.k ? ' on' : '') + '" data-act="pack" data-k="' + p.k + '" aria-pressed="' + (S.pack === p.k) + '">' + ic(p.i) + esc(p.n) + '</button>').join('') : ''; $('#packs').hidden = !pn.length;
  $('#flags').innerHTML = FLAGS.map(([k, l, i]) => '<button class="chip' + (S.flags.has(k) ? ' on' : '') + '" data-act="flag" data-k="' + k + '" aria-pressed="' + S.flags.has(k) + '"' + (k === 'fits' && !S.cal ? ' disabled' : '') + '>' + ic(i) + l + '</button>').join('');
  $('#kinds').innerHTML = D.KINDS.map((k, i) => '<button class="chip' + (S.kind === i ? ' on' : '') + '" style="--kl:' + k.light + '" data-act="kind" data-k="' + i + '" aria-pressed="' + (S.kind === i) + '"><span class="dot"></span>' + k.name + '</button>').join('');
  for (const b of document.querySelectorAll('#when button')) { const on = b.dataset.w === S.when; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }
  const list = exploreList(), shown = list.slice(0, 160), byDay = new Map();
  if (S.fmap && !WEB) { $('#cnt').textContent = ''; mapPaint(list); return; }   // 2.3: the same results on a map (map.js)
  for (const r of shown) byDay.get(r.day)?.push(r) ?? byDay.set(r.day, [r]);
  const qi = S.qinfo ?? {}, said = '“' + esc(S.q.trim()) + '”';
  let h = (qi.label ? '<div class="qwhen">' + ic('calendar') + esc(qi.label) + (qi.words?.length ? ' · ' + esc(qi.words.join(' ')) : '') + '</div>' : '') + (qi.part && list.length ? '<div class="count">Nothing has every word of ' + said + '. These have the most of them.</div>' : '');
  if (!S.events.length) h = S.loading ? '<div style="height:12px"></div>' + skeleton(4) : empty('calendar', 'No events yet', 'Pull the newest events from Today.');
  else if (!list.length) h += empty('search', 'Nothing matches' + (S.q.trim() ? ' ' + said : ''), qi.more > 0 ? qi.more + ' event' + (qi.more === 1 ? '' : 's') + ' with those words ' + (qi.more === 1 ? 'is' : 'are') + ' on other days or hidden by a filter.' : 'Try other words, a wider date range or fewer filters.', qi.more > 0 ? '<button class="btn glass" data-act="qwide">Show ' + (qi.more === 1 ? 'it' : 'them') + '</button>' : '<button class="btn glass" data-act="reset">Clear filters</button>');
  else { const free = list.filter(r => r.free).length; h += (qi.more > 0 ? '<button class="linkbtn qmore" data-act="qwide">' + ic('search') + qi.more + ' more on other days or hidden by a filter</button>' : '') + '<div class="count">' + list.length + ' event' + (list.length === 1 ? '' : 's') + ' · ' + free + ' free' + (S.cal ? ' · ' + list.filter(fits).length + ' fit your calendar' : '') + '</div>';
    for (const [d, rows] of byDay) { const x = D.wxDay(S.wx, d); h += '<div class="dayhead' + (isWork(d) ? ' work' : '') + '"><b>' + esc(dayWord(d) === D.sayDay(d, { weekday: 'long' }) ? shortDay(d) : dayWord(d) + ', ' + D.sayDay(d, { month: 'short', day: 'numeric' })) + '</b>' + (isWork(d) ? '<span class="wk">' + ic('alert') + 'Work day</span>' : '') + (x ? '<span class="w">' + I.sky(D.dayStory(S.wx, d, today(), clock())?.glyph ?? D.skyOf(x.code)) + deg(x.hi) + '</span>' : '') + '<span class="n">' + rows.length + '</span></div>' + rows.map(r => card(r, { risk: D.riskOf(r, S.wx, aboutOf(r)), fit: D.fitOf(r, S.cal) })).join(''); }
    if (list.length > shown.length) h += '<div class="count" style="text-align:center">Showing the first ' + shown.length + '. Narrow the dates to see the rest.</div>'; }
  $('#results').innerHTML = placesPart() + h + (WEB ? '' : '<button class="fm-tog float" data-act="fmap" aria-label="Show these on a map">' + ic('map') + 'Map</button>');   // 2.3: places that match come first
  $('#cnt').textContent = '';
};
const exploreView = () => { if (!$('#q')) VIEW.innerHTML = exploreTop(); exploreParts(); };

