'use strict';
// Lexington Family Events 3.0: Find. One field and one sentence, four ways to sort, and each thing listed once. What you type is understood
// on the phone (a day, a time of day, free, quiet, indoors, and the rest are words to look for), and the sentence says it back.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).

Object.assign(S, { fsort: 'best', fmore: false, fneed: false, fwho: null, wday: null, wr: null, whenQ: 'all', fopen: false });
const WHENS = [['today', 'Today'], ['tomorrow', 'Tomorrow'], ['weekend', 'Weekend'], ['week', 'This week'], ['all', 'Any day']];
const FLAGS = [['free', 'Free'], ['quiet', 'Quiet'], ['easy', 'Easygoing'], ['inside', 'Indoors'], ['outside', 'Outdoors'], ['tots', 'Made for ages 0 to 3'], ['new', 'New'], ['trips', 'A day trip']];
const FKINDS = ['Stories', 'Shows', 'Holiday', 'Making', 'Moving', 'Family'], FKINDSAY = ['Stories', 'Shows', 'Holiday things', 'Things to make', 'Ways to get moving', 'Family things'], FKINDTILE = ['Stories', 'Shows', 'Holiday', 'Make things', 'Get moving', 'Family fun'];
const rangeOf = w => { const t = today(), wd = D.partsOf(t).weekday; if (w === 'today') return [t, t]; if (w === 'tomorrow') return [t + 1, t + 1]; if (w === 'weekend') return wd === 0 ? [t, t] : wd === 6 ? [t, t + 1] : [t + 6 - wd, t + 7 - wd]; if (w === 'week') return [t, t + 6]; if (w === 'day' && S.wday >= t) return [S.wday, S.wday]; if (w === 'days' && S.wr) return [Math.max(t, S.wr[0]), Math.max(t, S.wr[1])]; return w === 'all' ? [t, t + 400] : [t, t + 6]; };
const fits = r => { const s = D.fitOf(r, S.cal).s; return s === 'open' || s === 'iffy'; };   // iffy ones still fit
// the words an event can be found by, kept until its details change
const hays = new Map();
const hayFor = r => { const a = aboutOf(r), k = r.title + '|' + (a?.at ?? 0) + '|' + !!r.drive; let h = hays.get(r.id); if (h?.k !== k) { h = D.hayOf([r.title, r.place, r.town, D.KINDS[r.kind]?.name, a?.text, a?.ages, a?.addr, r.free ? 'free' : '', r.drive ? 'drive-through' : ''].join(' ')); h.k = k; hays.set(r.id, h); } return h; };
// SEASONAL PACKS. A few kinds of outing that only make sense part of the year: their events, and the places that go with them
const PACKS = [
  { k: 'lights', n: 'Holiday lights', say: 'Holiday lights', i: 'sparkle', art: 'drive', m: [11, 12, 1], re: /\b(lights?|luminar\w*|light show|drive[- ]?thru|drive[- ]?through)\b/i, ideas: /\blights?\b/i },
  { k: 'santa', n: 'Santa and winter fun', say: 'Santa and winter fun', i: 'gift', art: 'holiday', m: [11, 12], re: /\b(santa|claus|elf|elves|gingerbread|grinch|polar express|nutcracker|snow|sleigh|reindeer|ice skat\w*)\b/i, ideas: /\b(skat\w*|snow)\b/i },
  { k: 'eggs', n: 'Egg hunts', say: 'Egg hunts', i: 'sun', art: 'park', m: [3, 4], re: /\b(egg hunts?|easter|bunny|bunnies)\b/i },
  { k: 'splash', n: 'Splash pads and pools', say: 'Splash pads and pools', i: 'drop', art: 'moving', m: [5, 6, 7, 8, 9], re: /\b(splash|spray ?(pad|park|ground)|pools?|water play|swim\w*)\b/i, ideas: /\b(splash|spray|pool|aquatic|water)\b/i },
  { k: 'pumpkins', n: 'Pumpkins and fall', say: 'Pumpkins and fall', i: 'leaf', art: 'nature', m: [9, 10, 11], re: /\b(pumpkins?|hayrides?|corn maze|fall festival|harvest|halloween|trick[- ]or[- ]treat|trunk[- ]or[- ]treat)\b/i, ideas: /\b(farm|orchard|pumpkin|maze)\b/i },
];
const packsNow = () => { const m = D.partsOf(today()).month; return PACKS.filter(p => p.m.includes(m)); };
const seasonPack = () => PACKS.find(p => p.k === S.pack && packsNow().includes(p)) ?? null, inPack = (pk, r) => pk.re.test(r.title + ' ' + (r.place ?? '') + ' ' + (r.drive || D.driveThru(r) ? 'drive thru' : ''));
const phays = new Map();
const phayFor = p => { let h = phays.get(p.id); if (!h) { h = D.hayOf([p.n, p.what, p.area, p.cat?.name, p.ages, p.io === 'in' ? 'indoors indoor inside' : p.io === 'out' ? 'outdoors outdoor outside' : 'indoors outdoors', p.cost === 0 ? 'free' : '', ...(p.tips ?? [])].join(' ')); phays.set(p.id, h); } return h; };

// ---------- WHAT WAS TYPED ----------
const READS = [[/\b(for )?free\b/, 'free', 'Free'], [/\b(quiet(er)?|calm(er)?|un ?crowded|(not|less) (too )?(busy|crowded))\b/, 'quiet', 'Quiet'], [/\b(easy( ?going)?|low energy|low key|relax(ed|ing))\b/, 'easy', 'Easy'], [/\b(indoors?|inside)\b/, 'inside', 'Indoor'], [/\b(outdoors?|outside)\b/, 'outside', 'Outdoor'], [/\b(a )?day ?trips?\b/, 'trips', 'Day-trip'], [/\b(for )?little ones?\b/, 'tots', 'Little-kid']];
const DAYPARTS = [[/\b(this |in the )?mornings?\b/, 0, 720, 'morning'], [/\b(this |in the )?afternoons?\b/, 720, 1020, 'afternoon'], [/\b(this |in the )?evenings?\b|\bafter dinner\b/, 1020, 1441, 'evening']];
let qMemo = { k: null, v: null };
const readQ = () => {
  const q = S.q.trim(), key = q + '|' + today(); if (qMemo.k === key) return qMemo.v;
  let s = ' ' + q.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9/]+/g, ' ') + ' '; const F = new Set(), say = []; let part = null;
  if (/ tonight /.test(s)) part = [1020, 1441, ''];
  for (const [re, a, b, w] of DAYPARTS) { if (part && w !== 'evening') continue; const m = re.exec(s); if (m) { part = [a, b, part ? '' : w]; s = s.replace(m[0], ' '); break; } }
  for (const [re, k, w] of READS) { const m = re.exec(s); if (m) { F.add(k); say.push(w); s = s.replace(m[0], ' '); } }
  const kn = kidName().toLowerCase(); if (kn) s = s.replace(new RegExp(' (for|with) ' + kn.replace(/[^a-z ]/g, '') + ' '), ' ');
  s = s.replace(/ (things?|stuff|places?|something|anything|events?) /g, ' ');
  const f = D.finder(s, today()), v = { q, F, say, part, f, day: f.when.day, to: f.when.to, label: f.when.label, words: f.words };
  qMemo = { k: key, v }; return v;
};
const findRange = Q => (Q.day != null ? [Q.day, Q.to] : rangeOf(Q.words.length ? S.whenQ : Q.q && Q.part && S.when === 'week' ? 'today' : S.when));
// THE LIST: everything in those days that's what was asked for. words: also with every word typed (or the most of them)
const findFlags = Q => new Set([...S.flags, ...Q.F]);
const passes = (r, F, Q, pk) => {
  if (r.deal || (S.kind >= 0 && r.kind !== S.kind) || (pk && !inPack(pk, r))) return false; const ab = aboutOf(r);
  if (F.has('free') && !r.free) return false; if (F.has('tots') && (!(r.tots || /bab|toddler|infant/i.test(ab?.ages ?? '')) || hardFor(r))) return false; if (F.has('fits') && !fits(r)) return false;
  if (F.has('quiet') && crowd(r).level > 0 && !(crowd(r).level === 1 && crowd(r).s < 45)) return false; if (F.has('easy') && D.actOf(r, ab).n > 1) return false;
  if (F.has('inside') && D.isOutdoor(r, ab)) return false; if (F.has('outside') && !D.isOutdoor(r, ab)) return false; if (F.has('new') && !isNew(r)) return false; if (F.has('trips') && !r.town) return false;
  if (Q.part) { const a = r.start < 0 ? 540 : r.start, b = r.start < 0 ? 1200 : r.end > r.start ? r.end : r.start + 60; if (b - a >= LONGDAY ? b <= Q.part[0] || a >= Q.part[1] : a < Q.part[0] || a >= Q.part[1]) return false; }
  if (F.has('nonap') || F.has('noclash') || F.has('nohard')) { const v = visitMemo(r, S.fwho); if (F.has('nonap') && v.nap === 'cuts') return false; if (F.has('noclash') && (v.fit.s === 'clash' || (v.fit.s === 'out' && S.fwho !== 'kid'))) return false; if (F.has('nohard') && v.hard) return false; }
  return true;
};
const exploreList = (Q = readQ(), range = findRange(Q)) => {
  const [a, b] = range, F = findFlags(Q), pk = seasonPack(), typed = !!Q.words.length, list = (typed ? liveAll() : live()).filter(r => r.day >= a && r.day <= b && (typed || !farEv(r)) && passes(r, F, Q, pk));   // 3.1: hidden and far ones only by searching
  S.qinfo = { part: false, more: 0 }; if (!Q.words.length) return list.sort(byTime);
  const pool = liveAll().filter(r => !r.deal); Q.f.prep(pool.map(hayFor));
  const n = list.map(r => Q.f.count(hayFor(r))), best = Math.max(0, ...n), whole = Q.words.length;
  S.qinfo.part = best > 0 && best < whole;   // no event has every word: these have the most of them
  S.qinfo.more = pool.filter(r => Q.f.count(hayFor(r)) === whole).length - n.filter(x => x === whole).length;   // all the words, but other days or left out
  return list.filter((r, i) => best > 0 && n[i] === best).sort(byTime);
};
const placeHits = (Q = readQ()) => {
  const pk = seasonPack(); if (!Q.words.length && !pk?.ideas) return []; let L = (Q.words.length ? IDS.LIST : placesOn()).filter(p => !hardP(p) && (Q.words.length || !farP(p))); if (pk?.ideas) L = L.filter(p => pk.ideas.test(p.n + ' ' + (p.what ?? '')));
  if (Q.words.length) { Q.f.prep(L.map(phayFor)); L = L.filter(p => Q.f.count(phayFor(p)) === Q.words.length); } return L.slice(0, 6);
};
// EACH THING ONCE: a storytime on twenty days is one thing, shown on its best day
const onceEach = list => {
  const G = new Map(); for (const r of list) { const k = D.seriesOf(r); G.get(k)?.rs.push(r) ?? G.set(k, { k, rs: [r] }); }
  for (const g of G.values()) { let best = null; for (const r of g.rs.slice(0, 9)) { const v = visitMemo(r, S.fwho), q = v.q; if (!best || (q.k === 'y' && best.q.k !== 'y')) best = { r, v, q }; if (q.k === 'y') break; } Object.assign(g, best, { days: [...new Set(g.rs.map(r => r.day))], ok: best.q.k === 'y' || (best.q.k === 'w' && best.v.fit.s === 'iffy') }); }
  return [...G.values()];
};
// 3.14: how many things those days have, counted as this page counts them: each thing once, not the far ones. Now, Plans and the day pages say this number
const thingsIn = (a, b = a) => new Set(live().filter(r => r.day >= a && r.day <= b && !r.deal && !farEv(r)).map(D.seriesOf)).size;
const rankOf = g => evRank(g.r, g.v) + (g.days.length <= 1 ? 8 : g.days.length <= 3 ? 5 : 0) - Math.min(12, g.r.day - today()) * 1.3 - (g.r.town ? 6 : 0) + (bookSoon(g.r) ? 3 : 0);
const rankAll = L => { const top3 = homePicks().map(o => o.r && D.seriesOf(o.r)).filter(Boolean), at = g => { const i = top3.indexOf(g.k); return i < 0 ? 9 : i; }; return [...L].sort((a, b) => at(a) - at(b) || rankOf(b) - rankOf(a)); };   // Home's picks lead here too, in the same order

// ---------- WORDS ----------
const allSay = () => (little() && (herName() || askName() || kidName()) ? 'all three of you' : 'all of you'), whoSay = () => (S.fwho === 'kid' ? (kidName() ? 'you and ' + kidName() : 'you two') : allSay());
const runs = g => { const n = g.days.length, span = g.days[n - 1] - g.days[0] + 1; const soon = g.r.day <= today() + 1 && !g.v.car; return n < 5 || soon ? '' : n >= span * .9 ? (g.r.start >= 1020 ? 'Any night' : 'Any day') : n >= span * .5 ? 'Most days' : ''; };
const whenG = g => { const { r, v } = g, any = runs(g); if (any) return any + (r.start >= 0 && !v.flex ? ' at ' + hmB(r.start) : '') + '.'; if (r.start < 0) return dayAtSay(r.day) + ', any time.'; return v.flex && r.start < 1020 ? dayAtSay(r.day) + ', ' + span0(r.start, r.end) + '.' : dayAtSay(r.day, r.start) + ' at ' + (r.start === 720 ? 'noon' : hmB(r.start)) + '.'; };
const factG = g => { const { r, v } = g, pr = priceR(r), b = bookSoon(r), lit = LIGHTWORDS.test(r.title); return cap([pr === 'Free' ? 'free' : pr, b ? 'book soon' : crowd(r).level === 0 ? 'usually quiet' : lit && r.start >= 960 ? 'best after dark' : ACTSAY[D.actOf(r, aboutOf(r)).n], g.r.town ? 'in ' + r.town : ''].filter(Boolean).join(', ')) + '.'; };
const findSay = Q => {
  const pk = seasonPack(), kind = pk ? pk.say : S.kind >= 0 ? FKINDSAY[S.kind] : 'Anything', F = S.flags, link = (w, a, y = '') => U.a(esc(w), a, null, y), mine = Q.say.length ? link(Q.say.map((w, i) => (i ? w.toLowerCase() : w)).join(', '), 'fwhat', 'y') + ' ' : '';
  const words = Q.words.length ? Q.q.split(/\s+/).filter(w => Q.words.includes(w.toLowerCase().replace(/[^a-z0-9]/g, ''))).join(' ') || Q.words.join(' ') : '', what = words ? (mine ? mine + 'things' : link(kind, 'fwhat')) + ' about ' + link(words + ',', 'ffocus', S.qinfo?.none ? 'n' : 'y') : mine ? mine + (kind === 'Anything' ? 'things' : kind.toLowerCase()) : link(kind, 'fwhat');
  const [a, b] = findRange(Q), w0 = Q.words.length ? S.whenQ : S.when, dn = d => (d === today() ? 'today' : d === today() + 1 ? 'tomorrow' : d < today() + 7 ? D.sayDay(d, { weekday: 'long' }) : D.sayDay(d, { month: 'long', day: 'numeric' })), part = Q.part?.[2] ?? '';
  let when = Q.day != null ? (/^(Tonight|Today|Tomorrow|This weekend)$/.test(Q.label) ? Q.label.toLowerCase() : Q.label.replace(/, .*$/, m => (a - today() < 7 ? '' : m))) : w0 === 'days' || w0 === 'day' ? (a === b ? dn(a) : dn(a) + ' to ' + dn(b)) : { today: 'today', tomorrow: 'tomorrow', weekend: 'this weekend', week: 'this week', all: 'any day' }[w0];
  if (part) when = when === 'today' || (Q.day == null && w0 === 'week') ? 'this ' + part : when === 'any day' ? 'any ' + part : when + ' ' + part;
  const extra = [...F].filter(k => !Q.F.has(k)), ex = extra.length ? ', ' + link(extra.length === 1 ? ({ free: 'free', quiet: 'and quiet', easy: 'easygoing', inside: 'indoors', outside: 'outdoors', tots: 'for ages 0 to 3', new: 'new to the list', trips: 'a drive away', nonap: 'around the nap', noclash: 'clear of your calendar', nohard: 'not too much', fits: 'that fits' })[extra[0]] : plur(extra.length, 'filter'), 'fwho') : '';
  return what + ' ' + link(when, 'fwhen', Q.day != null || part ? 'y' : '') + ' for ' + link(whoSay(), 'fwho') + ex;
};

// ---------- THE FOUR WAYS TO SEE IT ----------
const rkRow = (n, g) => '<button class="rk"' + U.act('open', { id: g.r.id }) + ' aria-label="' + esc(n + ', ' + g.r.title + ', ' + whenG(g)) + '"><b>' + n + '</b><div><h3>' + esc(g.r.title) + '</h3><p><span class="kw">' + esc(whenG(g)) + '</span> ' + esc(factG(g)) + '</p></div>' + U.tn(artOf(g.r), '', g.k) + '</button>';
const needStop = (g, last) => { const s = evStop(g.r, { v: g.v, day: true }); return { ...s, t: esc(g.r.day - today() < 7 ? D.sayDay(g.r.day, { weekday: 'short' }) : monDay(g.r.day)), t2: g.r.start < 0 ? 'any time' : esc(D.hm(g.r.start)), p: g.q.k === 'y' ? s.p : U.c(g.q.k === 'm' ? '' : g.q.k, g.q.sh + '.'), c: last ? 'end' : '' }; };
const bestView = (L, Q) => {
  const R = rankAll(L.filter(g => g.ok)), rest = L.filter(g => !g.ok).sort((a, b) => a.r.day - b.r.day || a.r.start - b.r.start), top5 = R.slice(0, S.fmore ? 40 : 5), [one, ...more] = top5; let h = '';
  if (one) h += '<div class="in" style="margin-top:26px"><button class="hero" style="height:168px"' + U.act('open', { id: one.r.id }) + ' aria-label="' + esc(one.r.title + ', opens its page') + '">' + U.pic(artOf(one.r)) + '</button><button class="rk one"' + U.act('open', { id: one.r.id }) + '><b>1</b><div><div class="big">' + esc(one.r.title) + '</div><p class="say" style="margin-top:5px">' + U.Y(whenG(one)) + ' ' + esc(factG(one) + ' ' + homeSay(one.v)) + '</p></div></button>' + more.map((g, i) => rkRow(i + 2, g)).join('') + (R.length > top5.length ? '<div style="margin-top:22px">' + U.sm(cap(nw(R.length - top5.length)) + ' more that ' + (R.length - top5.length === 1 ? 'fits' : 'fit'), 'fmore', null, { i: 'down' }) + '</div>' : '') + '</div>';
  if (rest.length) { const n = S.fneed ? 60 : 4, V = rest.slice(0, n); h += '<div class="in sec">' + U.hd(one ? 'Needs a small change' : 'Each needs a small change', String(rest.length)) + '</div>' + U.line(V.map((g, i) => needStop(g, i === V.length - 1))) + (rest.length > n ? '<div class="in" style="margin-top:22px">' + U.sm(cap(nw(rest.length - n)) + ' more', 'fneed', null, { i: 'down' }) + '</div>' : ''); }
  return h;
};
// by day: what runs most days is said once, at the top
const patOf = g => { const wds = [...new Set(g.days.map(wdOf))].sort((a, b) => (a + 6) % 7 - (b + 6) % 7), span = g.days.at(-1) - g.days[0] + 1, S3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']; return g.days.length >= span * .94 ? 'daily' : wds.length === 6 ? 'not ' + S3[[0, 1, 2, 3, 4, 5, 6].find(w => !wds.includes(w))] : wds.length <= 3 ? wds.map(w => S3[w]).join(' ') : g.days.length + ' days'; };
const dayStop2 = (g, last) => { const { r, v, q } = g, s = evStop(r, { v }), late = v.flex && q.k === 'y' && v.s > v.open[0] + 60; return { ...s, t: r.start < 0 ? 'Any' : r.start === 720 ? 'Noon' : hm0(r.start), t2: r.start < 0 ? 'time' : r.end - r.start >= LONGDAY ? 'to ' + hmN(r.end) : '', p: q.k !== 'y' && q.k !== 'm' ? U.c(q.k, q.sh + '.') : (late ? U.Y('Go ' + (v.nap === 'after' || v.nap === 'wake' ? 'after the nap.' : 'around ' + hmS(v.s) + '.')) + ' ' : '') + s.p.replace(/^Until [^.]*\. /, ''), c: last ? 'end' : '' }; };
const dayView = (list, Q, range) => {
  const t = today(), [a, b] = range, n = Math.min(b, a + 60) - a + 1, G = onceEach(list), often = n >= 5 ? G.filter(g => g.days.length >= Math.max(4, Math.min(8, Math.ceil(n * .45)))) : [], lit = often.filter(g => g.v.car && LIGHTWORDS.test(g.r.title)), kO = new Set(often.map(g => g.k)), wk0 = Math.max(t, a);
  let h = '<div class="wk" style="margin-top:22px">' + Array.from({ length: 7 }, (_, i) => wk0 + i).map(d => { const x = D.wxDay(S.wx, d), P1 = D.partsOf(d); return '<button class="' + (d === wk0 ? 'on' : '') + '" style="' + (isWork(d) && !WEB ? '--u:var(--work)' : plansOn(d).length ? '--u:var(--ink)' : '') + '"' + U.act('fjump', { d }) + ' aria-label="' + esc(longDay(d) + (isWork(d) && !WEB ? ', ' + herOr('she') + ' works' : '')) + '">' + esc(D.sayDay(d, { weekday: 'short' })) + '<b>' + P1.n + '</b><span>' + (x ? I.sky(D.dayStory(S.wx, d, t, clock())?.glyph ?? D.skyOf(x.code)) + deg(x.hi) : '&nbsp;') + '</span><u></u></button>'; }).join('') + '</div>';
  if (often.length) {
    const O = []; if (lit.length >= 2) { const nm = lit.map(g => g.r.title.split(/[:,]| at | Christmas /)[0]); O.push({ at: 1, t: 'Nightly', t2: 'to ' + esc(monDay(Math.max(...lit.map(g => g.days.at(-1))))), i: 'gift', h: cap(nw(lit.length)) + ' light shows', p: esc(nm.slice(0, 2).join(lit.length === 2 ? ' and ' : ', ') + (lit.length > 2 ? ' and ' + nw(lit.length - 2) + ' more' : '') + '.'), r: '<span style="display:block;transform:rotate(' + (S.fopen ? 180 : 0) + 'deg)">' + ic('down') + '</span>', open: ['fopen', null], label: 'The light shows' }); if (S.fopen) for (const g of lit) O.push({ ...dayStop2(g), at: 2, t: hm0(g.r.start), t2: '' }); }
    for (const g of often.filter(g => !(lit.length >= 2 && lit.includes(g))).sort((x, y) => (x.r.start < 0) - (y.r.start < 0) || x.r.start - y.r.start)) O.push({ ...dayStop2(g), t: g.r.start < 0 ? 'Any' : hm0(g.r.start), t2: esc(patOf(g)), p: g.ok ? lineOf(g.r) : U.c(g.q.k, g.q.sh + '.') });
    O[O.length - 1].c = 'end'; h += '<div class="in" style="margin-top:34px">' + U.hd('Most days', 'Listed once') + '</div>' + U.line(O);
  }
  const by = new Map(); for (const r of list) { if (kO.has(D.seriesOf(r))) continue; by.get(r.day)?.push(r) ?? by.set(r.day, [r]); }
  let shown = 0; for (const [d, rs] of by) {
    if (shown > 90) { h += '<p class="in s" style="margin-top:30px">Only the first ' + shown + ' are here. Pick fewer days to see the rest.</p>'; break; } shown += rs.length;
    const x = D.wxDay(S.wx, d), sky = x ? D.dayStory(S.wx, d, t, clock())?.glyph ?? D.skyOf(x.code) : '', wx = x ? deg(x.hi) + (['snow', 'rain', 'storm', 'drizzle'].includes(sky) ? ', ' + D.SKYWORD[sky].toLowerCase() : '') : '', Gd = rs.map(r => { const v = visitMemo(r, S.fwho); return { r, v, q: v.q }; });
    h += '<div class="in sec" id="fd-' + d + '">' + U.hd(esc(d === t ? 'Today' : d === t + 1 ? 'Tomorrow' : d < t + 7 ? D.sayDay(d, { weekday: 'long' }) : longDay(d)), esc(wx)) + (isWork(d) && !WEB ? '<p style="margin:-12px 0 20px">' + U.W(herOr('She') + ' works until ' + hmN(winOf(d)[0]) + '.') + '</p>' : '') + '</div>' + U.line(Gd.map((g, i) => dayStop2(g, i === Gd.length - 1)));
  }
  return h;
};
// 3.12: the day's meal deals (Kids eat free). They aren't events, so the lists leave them out; Home's chip was the only way to them, and it went.
// One row for each kind, for the first of those days that has it; with words typed, only when they're about eating
const DEALWORDS = /\b(eats?|eating|dinners?|lunch|suppers?|food|meals?|deals?|restaurants?|kids eat)\b/i;
const dealName = r => (/eat/i.test(r.title) ? 'Kids eat free' : r.title);
const dealRows = (Q, [a, b]) => {
  if (S.flags.size || S.kind >= 0 || S.pack || S.fsort === 'near' || S.fsort === 'kind' ? !DEALWORDS.test(Q.q) : Q.words.length && !DEALWORDS.test(Q.q)) return ''; const had = new Set(), t = today();
  const L = live().filter(r => r.deal && !r.town && r.day >= a && r.day <= b).sort(byTime).filter(r => !had.has(dealName(r)) && had.add(dealName(r))).slice(0, 2);
  return L.length ? '<div class="in sec" id="deals">' + U.hd('Dinner out') + U.rows(L.map(r => U.row(esc(dealName(r)), esc((r.day === t ? 'Today' : r.day === t + 1 ? 'Tomorrow' : wdLong(r.day)) + '. The restaurants with a deal for kids.'), { act: 'open', d: { id: r.id }, i: 'tag' }))) + '</div>' : '';
};
// near: the map, and the same line measured in minutes from home
const nearView = (list, Q) => {
  const N = nearGroups(onceEach(list), Q), L = N.slice(0, S.fmore ? 60 : 14), trip = m => m >= 40;
  const rowsN = L.map((g, i) => { const one = g.gs.length === 1 ? g.gs[0] : null, x = one?.r ?? null, p = !g.gs.length ? g.pls[0] : null, sw = p ? statusWords(p, ideaDay()) : null, nm = x ? x.title : p ? p.n : g.name, nap = little() && carNap() && g.m >= 40 && g.m <= 75, sub = one ? esc([x.place && !x.title.includes(shortPlace(x.place)) ? shortPlace(x.place) : '', whenG(one).replace(/\.$/, '').replace(/^\w/, c => (x.place && !x.title.includes(shortPlace(x.place)) ? c.toLowerCase() : c))].filter(Boolean).join(', ').replace(/\b((mon|tues|wednes|thurs|fri|satur|sun)day|january|february|march(?= \d)|april|may(?= \d)|june|july|august|september|october|november|december)\b/g, c => cap(c))) + '.' : p ? esc(sw.t + '.') : esc(g.gs.slice(0, 2).map(q => q.r.title).join(g.gs.length > 2 ? ', ' : ' and ') + (g.gs.length > 2 ? ' and ' + nw(g.gs.length - 2) + ' more' : '') + '.');
    return { t: g.at ? esc(minsShort(g.m)) : 'About', t2: g.at ? '' : esc(minsShort(g.m)), i: g.pin ? '<span class="pi">' + g.pin + '</span>' : trip(g.m) ? 'car' : 'ring', h: esc(nm), p: (nap ? U.Z(cap(kidWord()) + ' could nap on the way.') : one && !one.ok ? U.c(one.q.k, one.q.sh + '.') : sub), r: one ? esc(priceR(x)) : p ? esc(priceOfP(p)) : cap(nw(g.gs.length)) + ' things', c: i < L.length - 1 && !trip(g.m) && trip(L[i + 1].m) ? 'far' : i === L.length - 1 ? 'end' : '', open: one ? ['open', { id: x.id }] : p ? ['wplace', { id: p.id, d: ideaDay() }] : ['fhere', { k: g.k }], label: nm }; });
  return (WEB ? '' : '<div class="map" id="fnear" data-act="fmap" role="button" aria-label="The whole map"></div>') + '<div style="margin-top:' + (WEB ? 26 : 0) + 'px">' + U.line([{ t: 'Home', i: 'home', h: '<span class="s">' + (homeName() ? 'You’re here' : 'From downtown') + '</span>', p: homeName() ? '' : U.a('Say where home is', 'homeset') }, ...rowsN]) + '</div>' + (N.length > L.length ? '<div class="in" style="margin-top:22px">' + U.sm(cap(nw(N.length - L.length)) + ' farther away', 'fmore', null, { i: 'down' }) + '</div>' : '');
};
// by kind: here a picture is right, because you're browsing
const kindView = (list, Q) => {
  const G = onceEach(list), w = Q.words.length ? S.whenQ : S.when, ww = { today: ' today', tomorrow: ' tomorrow', weekend: ' this weekend', week: ' this week' }[w] ?? '', tile = (art, t, n, a, d) => '<button' + U.act(a, d) + '><span class="tl">' + U.pic(art) + '</span><h3>' + esc(t) + '</h3><p>' + esc(n) + '</p></button>';
  const T = packsNow().map(p => ({ p, n: G.filter(g => inPack(p, g.r)).length })).filter(o => o.n).map(({ p, n }) => tile(p.art, p.n, cap(nw(n)) + (p.k === 'lights' ? ', most nights' : ww), 'pack', { k: p.k })), arts = ['storytime', 'shows', 'party', 'make', 'moving', 'family'];
  D.KINDS.forEach((_, i) => { const n = G.filter(g => g.r.kind === i).length; if (n) T.push(tile(arts[i], FKINDTILE[i], cap(nw(n)) + ww, 'kind', { k: i })); });
  const P0 = placesOn().filter(p => !farP(p)), P1 = [['park', 'Parks', ['park']], ['nature', 'Trails and gardens', ['nature']], ['museum', 'Museums', ['museum']], ['play', 'Indoor play', ['play']], ['horse', 'Horse farms', ['horse']], ['trip', 'Day trips', ['trip']]].map(([art, n, c]) => tile(art, n, cap(nw(P0.filter(p => c.includes(p.c)).length)), 'fplaces', { k: c[0] }));   // 3.2: as many as Ideas shows
  return '<div class="in tls" style="margin-top:24px">' + T.join('') + '</div><div class="in sec">' + U.hd('Places, any day', '<button' + U.act('fplaces', { k: 'all' }) + '>All ' + P0.length + '</button>') + '<div class="tls">' + P1.join('') + '</div></div>';
};
// words typed: what's about it, then what only mentions it, with where it says so. hidSay: one he hid, found by searching, says so
const hidSay = k => (S.hid[k] ? 'You hid this. ' + U.a('Show it again', 'unhide', { k }) + '. ' : '');
const quoteOf = (r, Q) => { const t = (aboutOf(r)?.text ?? '').replace(/\s+/g, ' '); for (const w of Q.words) { const s = w.replace(/s$/, ''), m = new RegExp('\\b(\\w+ )?(' + s.replace(/[^a-z0-9]/gi, '') + '\\w*)( \\w+)?', 'i').exec(t); if (!m) continue; const at = m.index, a = Math.max(0, t.lastIndexOf(' ', Math.max(0, at - 26)) + 1), b = Math.min(t.length, at + m[0].length + 34), cut = t.slice(a, b).replace(/\s+\S*$/, x => (b < t.length ? '' : x)), i = cut.toLowerCase().indexOf(m[2].toLowerCase()); return '“' + (a > 0 ? '…' : '') + esc(cut.slice(0, i)) + '<mark>' + esc(cut.slice(i, i + m[2].length)) + '</mark>' + esc(cut.slice(i + m[2].length)) + (b < t.length ? '…' : '') + '”'; } return ''; };
const wordView = (list, Q) => {
  const G = onceEach(list), inTitle = g => { const h = D.hayOf(g.r.title + ' ' + (D.KINDS[g.r.kind]?.name ?? '')); return Q.f.count(h) === Q.words.length; }, A = rankAll(G.filter(inTitle)), B = rankAll(G.filter(g => !inTitle(g))), P0 = placeHits(Q), days = g => { const L = g.days.slice(0, 3).map(d => (d === today() ? 'today' : d === today() + 1 ? 'tomorrow' : d < today() + 7 ? D.sayDay(d, { weekday: 'long' }) : D.sayDay(d, { month: 'long', day: 'numeric' }))); return runs(g) || cap(L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L.at(-1) : L[0]); };
  let h = ''; const nA = S.fmore ? 60 : 8;
  if (A.length) h += '<div class="in" style="margin-top:24px">' + U.rows(A.slice(0, nA).map(g => U.row(esc(g.r.title), hidSay(g.k) + (g.ok ? '<span class="kw">' : '<span>') + esc(days(g)) + (g.days.length === 1 && g.r.start >= 0 ? ' at ' + esc(hmB(g.r.start)) : '') + '.</span> ' + (g.ok ? esc(priceR(g.r) ? priceR(g.r) + '.' : '') : U.c(g.q.k, g.q.sh + '.')), { act: 'open', d: { id: g.r.id }, pic: U.pic(artOf(g.r), '', { seed: g.k }) }))) + (A.length > nA ? '<div style="margin-top:20px">' + U.sm(cap(nw(A.length - nA)) + ' more', 'fmore', null, { i: 'down' }) + '</div>' : '') + '</div>';
  if (P0.length) h += '<div class="in ' + (A.length ? 'sec' : '') + '" style="' + (A.length ? '' : 'margin-top:24px') + '">' + (A.length ? U.hd('Places, any day') : '') + U.rows(P0.slice(0, 4).map(p => U.row(esc(p.n), hidSay('i|' + p.id) + esc(statusWords(p, ideaDay()).t + '. ' + priceOfP(p) + (p.cost === 0 ? '.' : '')), { act: 'wplace', d: { id: p.id, d: ideaDay() }, pic: U.pic(artOfP(p), '', { seed: p.id }) }))) + '</div>';
  if (B.length) h += '<div class="in sec">' + U.hd('Mentions ' + esc(Q.words.length > 1 ? 'them' : 'it')) + '</div>' + U.line(B.slice(0, S.fmore ? 60 : 6).map((g, i, L) => ({ ...needStop(g, i === L.length - 1), ...(runs(g) ? { t: g.r.start >= 1020 ? 'Nightly' : 'Daily', t2: '' } : {}), p: hidSay(g.k) + (quoteOf(g.r, Q) || lineOf(g.r)) })));
  return { h, a: A.length, b: B.length, p: P0.length };
};
// nothing has it: the closest things, and where else to look
const noneView = (Q, range) => {
  const pool = live().filter(r => !r.deal), near = [], seen = new Set(); for (const w of Q.words) for (const p of IDS.LIST) { const h = phayFor(p); if (!seen.has(p.id) && h.words.some(x => x.length >= 4 && (x.startsWith(w.slice(0, 4)) || w.startsWith(x.slice(0, 5))))) { seen.add(p.id); near.push(p); } }
  const any = Q.words.length ? pool.filter(r => Q.f.count(hayFor(r)) >= Q.words.length).length : exploreList(Q, rangeOf('all')).length, F = findFlags(Q), rowsL = [];
  if (any && range[1] < today() + 300) rowsL.push(U.row('Any day, not just ' + esc(S.when === 'week' ? 'this week' : 'then'), cap(plur(any, 'thing')) + ' on other days', { act: 'fwide' }));
  if (S.flags.size || S.kind >= 0 || S.pack) rowsL.push(U.row('Without the filters', 'Any kind, busy or not', { act: 'reset' })); if (S.q) rowsL.push(U.row('Clear the search', 'Back to everything this week', { act: 'clearq' })); if (!rowsL.length) rowsL.push(U.row('Add from a link', 'A page you found, read for its date and place', { act: 'lkpaste' }));   // 3.5: never a page with nothing to do
  return '<div class="in" style="margin-top:26px">' + (near.length ? U.rows(near.slice(0, 3).map(p => U.row(esc(p.n), esc(p.what.split(/[:.]/)[0]), { act: 'wplace', d: { id: p.id, d: ideaDay() }, pic: U.pic(artOfP(p), '', { seed: p.id }) }))) : '') + (rowsL.length ? '<div' + (near.length ? ' class="sec"' : '') + '>' + (near.length ? U.hd('Or look further') : '') + U.rows(rowsL) + '</div>' : '') + '</div>';
};

// ---------- THE PAGE. The field stays in place while the rest is drawn again, so typing never loses its spot ----------
const findTop = () => '<div class="pg fnd" data-h="255" data-c=".045" style="--h:255;--c:.045"><div class="in" style="padding-top:calc(var(--safe-t) + 10px)"><div class="fhead"><label class="fld">' + ic('search') + '<input id="q" type="search" placeholder="' + (gW() < 400 ? 'Search, or say it' : 'Search, or say what you want') + '" value="' + esc(S.q) + '" autocomplete="off" autocorrect="off" enterkeyhint="search" aria-label="Search, or say what you want"><button class="rb" id="clearq" data-act="clearq" aria-label="Clear the search">' + ic('x') + '</button></label><span id="fbtns">' + U.rb('q', 'tipq', null, 'Tips for this screen', 'fl qb') + U.rb('add', 'lkpaste', null, 'Add something from a link', 'fl') + '</span></div><h1 class="ask" id="fsay"></h1><p class="s" id="fcount" style="margin-top:8px" aria-live="polite"></p><div id="fseg" style="margin-top:20px"></div></div><div id="results"></div></div>';
const exploreView = () => { if (!$('#q')) VIEW.innerHTML = findTop(); exploreParts(); };
const exploreParts = () => {
  if (S.fmap && !WEB) { bigMap(); return; }
  if (!$('#fsay')) { VIEW.innerHTML = findTop(); } const Q = readQ(), range = findRange(Q), typed = !!Q.words.length, list = exploreList(Q, range), v = $('#results'), side = v.querySelector('.wk')?.scrollLeft ?? 0; $('#clearq').hidden = !S.q; $('#fbtns').hidden = !!S.q;
  if (!S.events.length) { S.qinfo.none = false; $('#fsay').innerHTML = findSay(Q); $('#fcount').textContent = S.loading ? 'Getting the events…' : ''; $('#fseg').innerHTML = ''; v.innerHTML = S.loading ? '<div class="in" style="margin-top:26px"><div class="sk" style="height:168px;border-radius:26px"></div><div class="sk"></div><div class="sk"></div></div>' : '<div class="in" style="margin-top:36px"><h2>No events yet</h2><p class="s" style="margin-top:6px">' + esc(S.err || 'Nothing has come in.') + '</p><div class="acts" style="margin-top:18px">' + U.sm('Try again', 'refresh', null, { i: 'refresh' }) + '</div></div>'; return; }
  const G = onceEach(list), n = G.length, ok = G.filter(g => g.ok).length; let h = '', count = '';
  if (typed) { const w = wordView(list, Q); S.qinfo.none = !w.a && !w.b && !w.p; h = S.qinfo.none ? noneView(Q, range) : w.h; count = S.qinfo.none ? 'Nothing yet.' + (h.includes('class="pc"') ? ' These come closest.' : '') : S.qinfo.part ? 'Nothing has every word. These have the most of them.' : [w.a ? U.B(cap(plur(w.a, 'event')) + (w.a === 1 ? ' is' : ' are') + ' about it' + (w.b ? ',' : '.')) : '', w.b ? (w.a ? 'and ' + nw(w.b) + (w.b === 1 ? ' mentions it.' : ' mention it.') : U.B(cap(plur(w.b, 'event')) + (w.b === 1 ? ' mentions' : ' mention') + ' it.')) : '', w.p && !w.a && !w.b ? U.B(cap(plur(w.p, 'place')) + '.') : ''].filter(Boolean).join(' '); if (S.qinfo.more > 0 && !S.qinfo.none) h += '<div class="in" style="margin-top:28px">' + U.sm(cap(plur(S.qinfo.more, 'date')) + ' on other days', 'fwide', null, { i: 'calendar' }) + '</div>'; }
  else if (!n) { S.qinfo.none = true; h = noneView(Q, range); count = 'Nothing listed that’s all of that.'; }
  else { S.qinfo.none = false; h = ({ day: () => dayView(list, Q, range), near: () => nearView(list, Q), kind: () => kindView(list, Q) }[S.fsort] ?? (() => bestView(G, Q)))(); count = U.B(cap(plur(n, 'thing')).replace(/^(\w+)/, x => (n > 12 ? String(n) : x)) + ',') + ' and ' + (ok === n ? (n === 1 ? 'it fits just as it is.' : 'they all fit just as they are.') : ok ? nw(ok) + (ok === 1 ? ' fits just as it is.' : ' fit just as they are.') : 'each needs a small change.'); }
  if (!typed && (S.kind >= 0 || S.pack || S.flags.size || S.fwho || S.when !== 'week')) count += ' ' + U.a('Start over', 'fover');   // 3.10: back to everything this week in one tap
  $('#fsay').innerHTML = findSay(Q); $('#fcount').innerHTML = count; $('#fseg').innerHTML = typed ? '' : U.seg([['best', 'Best'], ['day', 'Day'], ['near', 'Near'], ['kind', 'Kind']], S.fsort, 'fsort', { key: 'k', label: 'Sort by' }); $('#fseg').style.marginTop = typed ? 0 : '20px';
  h += dealRows(Q, range); v.innerHTML = h; keepWhole(v); for (const e of [...v.querySelectorAll('.rk, .row, .st, .tls > button')].slice(0, 2)) e.classList.add('f2');   // 3.4: on its side with the keyboard up, only these two show (app.css)
  if (v.querySelector('.wk')) v.querySelector('.wk').scrollLeft = side; if ($('#fnear')) nearMap();
};
const paintFind = () => { exploreView(); if (S.pnl) paintPnl(); };
// Back, in Find: the big map, then what's typed, then the sentence back to how it starts
const findBack = () => { if (S.fmap) { MAP_ACTS.fmap(); return true; } if (S.q) { FIND_ACTS.clearq(); return true; } if (S.kind >= 0 || S.pack || S.flags.size || S.fwho || S.when !== 'week') { resetFind(); S.when = 'week'; paint(); scrollTo(0, 0); return true; } return false; };
const resetFind = () => { S.flags.clear(); S.kind = -1; S.pack = null; S.q = ''; S.fwho = null; S.whenQ = 'all'; S.fmore = S.fneed = false; const q = $('#q'); if (q) q.value = ''; };

// ---------- ITS PANELS: a word in the sentence, tapped ----------
// the chips count the way the list is drawn (exploreList): hidden and far ones only by searching, and with words, the ones with the most of them
const asListed = (L, Q) => { if (!Q.words.length) return L; const wc = Q.wc ??= new Map(), n = L.map(r => wc.get(r.id) ?? wc.set(r.id, Q.f.count(hayFor(r))).get(r.id)), best = Math.max(0, ...n); return L.filter((r, i) => best > 0 && n[i] === best); };
const cnt = f => { const Q = readQ(), [a, b] = findRange(Q), F = findFlags(Q), typed = !!Q.words.length; return new Set(asListed((typed ? liveAll() : live()).filter(r => r.day >= a && r.day <= b && (typed || !farEv(r)) && f(r, F, Q)), Q).map(D.seriesOf)).size; };
const showBtn = () => { const n = onceEach(exploreList()).length; return '<div class="foot">' + U.gold(n ? 'Show ' + (n > 12 ? n : nw(n)) + (n === 1 ? ' thing' : ' things') : 'Nothing is all of that', 'pnlx') + '</div>'; };
PANELS.fwhat = () => {
  const P0 = placesOn().filter(p => !farP(p)), keep = [S.kind, S.pack], cK = i => { S.kind = i; S.pack = null; const n = cnt((r, F, Q) => passes(r, F, Q, null)); [S.kind, S.pack] = keep; return n; }, cP = p => { S.kind = -1; const n = cnt((r, F, Q) => passes(r, F, Q, p)); [S.kind, S.pack] = keep; return n; };
  return U.hd('What?') + U.chs([U.ch('Anything', 'kind', { k: -1 }, { on: S.kind < 0 && !seasonPack(), n: cK(-1) }), ...D.KINDS.map((k, i) => U.ch(FKINDS[i], 'kind', { k: i }, { on: S.kind === i, n: cK(i), i: k.icon }))]) + (packsNow().length ? '<p class="lab">While they last</p>' + U.chs(packsNow().map(p => U.ch(esc(p.n), 'pack', { k: p.k }, { on: S.pack === p.k, n: cP(p) }))) : '') + '<p class="lab">Or somewhere to go, any day</p>' + U.chs([['park', 'Parks'], ['museum', 'Museums'], ['play', 'Indoor play'], ['nature', 'Trails'], ['trip', 'Day trips']].map(([k, n]) => U.ch(n, 'fplaces', { k }, { n: P0.filter(p => p.c === k).length })).concat(U.ch('All of them', 'fplaces', { k: 'all' }, { n: P0.length }))) + showBtn();
};
PANELS.fwhen = () => {
  const t = today(), Q = readQ(), F = findFlags(Q), pk = seasonPack(), w0 = Q.words.length ? S.whenQ : S.when, [a, b] = Q.day != null ? [Q.day, Q.to] : rangeOf(w0), per = new Map(), typed = !!Q.words.length; for (const r of asListed((typed ? liveAll() : live()).filter(r => r.day < t + 42 && (typed || !farEv(r)) && passes(r, F, Q, pk)), Q)) { const x = per.get(r.day) ?? per.set(r.day, new Set()).get(r.day); x.add(D.seriesOf(r)); }
  const nR = ([x, y]) => { const s = new Set(); for (const [d, v] of per) if (d >= x && d <= y) for (const k of v) s.add(k); return s.size; }, d0 = t - wdOf(t), sel = S.wpick, on = d => (sel != null ? d === sel : w0 !== 'all' && d >= a && d <= b);
  let c = '<div class="cal">' + ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(x => '<i>' + x + '</i>').join(''); for (let d = d0; d < d0 + 35; d++) { if (d < t) { c += '<span></span>'; continue; } const o = on(d), wd = wdOf(d), P1 = D.partsOf(d); c += '<button class="' + (o ? 'on' + (!on(d - 1) || wd === 0 || d === t ? ' a1' : '') + (!on(d + 1) || wd === 6 ? ' z1' : '') : '') + '" style="' + (isWork(d) && !WEB ? '--u:var(--work)' : '') + '"' + U.act('fday', { d }) + ' aria-pressed="' + o + '" aria-label="' + esc(longDay(d) + ', ' + (per.get(d)?.size ?? 0) + ' things') + '"><b>' + (P1.n === 1 || d === t ? '<small class="mo">' + esc(D.sayDay(d, { month: 'short' })) + '</small>' : '') + P1.n + '</b><s>' + (per.get(d)?.size || '') + '</s><u></u></button>'; } c += '</div>';
  return U.hd('When?') + U.chs(WHENS.map(([k, n]) => U.ch(n, 'when', { w: k }, { on: Q.day == null && w0 === k, n: k === 'all' ? '' : nR(rangeOf(k)) }))) + '<p class="lab">' + (sel != null ? 'And the last day? Or tap it again for just that one' : 'Or tap a day, or the first and the last') + '</p>' + c + (Object.keys(S.cal?.work ?? {}).length && !WEB ? '<p class="key" style="margin-top:12px"><span><i style="background:var(--work)"></i>' + esc(herOr('She')) + ' works</span></p>' : '') + showBtn();
};
PANELS.fwho = () => {
  const F = S.flags, base = [...F], n = k => { const had = F.has(k); F.add(k); const x = cnt((r, F1, Q) => passes(r, F1, Q, seasonPack())); if (!had) F.delete(k); return x; }, kn = kidName(), sw = (k, h) => '<div class="row"><div><h3>' + h + '</h3></div>' + U.sw(F.has(k), 'flag', { k }, h) + '</div>';
  return U.hd('Who’s going?', base.length || S.fwho ? '<button' + U.act('fclear') + '>Clear</button>' : '') + (little() ? U.seg([['', cap(allSay())], ['kid', kn ? 'You and ' + esc(kn) : 'You and the little one']], S.fwho ?? '', 'fwhom', { key: 'k', label: 'Who’s going' }) : '') + '<p class="lab">And only if it’s</p>' + U.chs(FLAGS.map(([k, l]) => U.ch(l, 'flag', { k }, { on: F.has(k), n: n(k) }))) + '<p class="lab" style="margin-bottom:4px">Leave out what</p><div class="rows tight">' + (little() ? sw('nonap', 'Cuts into the nap') : '') + (S.cal ? sw('noclash', 'Clashes with your calendar') : '') + (little() ? sw('nohard', 'Is too much for ' + esc(kn || 'a little one')) : '') + '</div>' + showBtn();
};
// a When chip (or Any day) over a day he typed: that day comes out of the search, and the rest of what he typed stays: its time of day, its
// filters, its words (3.2: it was rebuilt from the sentence's labels, so "for little ones" became a search for "little kid", and "morning" went)
const dropDay = () => { const w = D.finder(S.q, today()).when; if (w.day == null) return; S.q = (w.rest + (w.label === 'Tonight' ? ' evening' : '')).trim(); const q = $('#q'); if (q) q.value = S.q; };
const FIND_ACTS = {
  fsort: b => { S.fsort = b.dataset.k; S.fmore = S.fneed = false; exploreParts(); }, fmore: () => { S.fmore = true; exploreParts(); }, fneed: () => { S.fneed = true; exploreParts(); }, fopen: () => { S.fopen = !S.fopen; exploreParts(); },
  fwhat: () => openPnl('fwhat'), fwhen: () => { S.wpick = null; openPnl('fwhen'); }, fwho: () => openPnl('fwho'), ffocus: () => { const q = $('#q'); q?.focus(); q?.setSelectionRange(q.value.length, q.value.length); },
  kind: b => { const k = +b.dataset.k; S.kind = S.kind === k ? -1 : k; S.pack = null; S.fmore = false; if (S.fsort === 'kind' && !S.pnl) S.fsort = 'best'; paintFind(); if (!S.pnl) scrollTo(0, 0); }, pack: b => { const k = b.dataset.k; S.pack = S.pack === k ? null : k; S.kind = -1; S.fmore = false; if (S.fsort === 'kind' && !S.pnl) S.fsort = 'best'; paintFind(); if (!S.pnl) scrollTo(0, 0); },
  when: b => { S.when = b.dataset.w; S.whenQ = b.dataset.w; S.wpick = null; if (readQ().day != null) dropDay(); S.fmore = false; paintFind(); },
  fday: b => { const d = +b.dataset.d; if (readQ().day != null) dropDay(); if (S.wpick == null) { S.wpick = d; S.when = S.whenQ = 'day'; S.wday = d; } else { const p = S.wpick; S.wpick = null; if (d === p) { S.when = S.whenQ = 'day'; S.wday = d; } else { S.wr = [Math.min(p, d), Math.max(p, d)]; S.when = S.whenQ = 'days'; } } S.fmore = false; paintFind(); },
  flag: b => { const k = b.dataset.k; S.flags.has(k) ? S.flags.delete(k) : S.flags.add(k); if (k === 'inside') S.flags.delete('outside'); if (k === 'outside') S.flags.delete('inside'); S.fmore = false; paintFind(); },
  fwhom: b => { S.fwho = b.dataset.k || null; paintFind(); }, fclear: () => { S.flags.clear(); S.fwho = null; paintFind(); },
  clearq: () => { S.q = ''; S.fmore = false; const q = $('#q'); if (q) q.value = ''; exploreParts(); scrollTo(0, 0); }, reset: () => { const q = S.q; resetFind(); S.q = q; const e = $('#q'); if (e) e.value = q; S.when = 'week'; paintFind(); scrollTo(0, 0); },
  fover: () => { resetFind(); S.when = 'week'; paint(); scrollTo(0, 0); },
  fwide: () => { S.when = S.whenQ = 'all'; if (readQ().day != null) dropDay(); paintFind(); scrollTo(0, 0); }, qwide: () => FIND_ACTS.fwide(),
  fjump: b => { const d = +b.dataset.d, e = document.getElementById('fd-' + d); if (e) scrollTo({ top: e.getBoundingClientRect().top + scrollY - 70, behavior: still() ? 'auto' : 'smooth' }); else { const [a, z] = findRange(readQ()); if (d < a || d > z) { S.when = 'day'; S.wday = d; exploreParts(); } else toast('Only what runs most days, up at the top'); } },
  fplaces: b => { if (S.pnl) closePnl(); S.icat = b.dataset.k; S.iflags.clear(); S.isort = 'best'; go2('ideas'); },
  findlike: b => { resetFind(); S.kind = +b.dataset.k; S.when = 'week'; S.fsort = 'best'; go2('explore'); }, findhere: b => { resetFind(); S.q = b.dataset.q; VIEW.innerHTML = ''; go2('explore'); },
  fhere: b => openPnl('fhere', { g: b.dataset.k }),
};
// everything at one place, from Near and the map
PANELS.fhere = ({ g: k }) => { const g = (S.fmap ? FM?.groups : S.fnear)?.find(x => x.k === k); if (!g) return ''; const x = g.gs[0]?.r; return U.hd(esc(g.name)) + '<p class="s" style="margin-top:-10px">' + esc(cap(awaySay(g.m)) + '.') + '</p><div style="margin-top:22px;margin-left:calc(var(--e) * -1);margin-right:calc(var(--e) * -1)">' + U.line([...g.gs.slice(0, 12).map(q => ({ ...needStop(q), p: q.ok ? esc(factG(q)) : U.c(q.q.k, q.q.sh + '.') })), ...g.pls.map(p => ({ t: 'Any', t2: 'day', i: p.cat.icon, h: esc(p.n), p: esc(statusWords(p, ideaDay()).t + '.'), r: esc(priceOfP(p)), open: ['wplace', { id: p.id, d: ideaDay() }], label: p.n }))].map((s, i, L) => ({ ...s, c: i === L.length - 1 ? 'end' : '' }))) + '</div><div class="foot">' + U.btn('Close', 'pnlx') + (x ? U.btn('Directions', 'dir', { id: x.id }, { i: 'go', c: 'w1' }) : U.btn('Directions', 'idir', { id: g.pls[0].id }, { i: 'go', c: 'w1' })) + '</div>'; };
