'use strict';
// Lexington Family Events 3.0: Home (the tab is Now). The sky, and under it the day as a line; one answer at a time; then the rest of the
// day, the week, and later, each on the same line. Reading down is going forward in time.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).

// ---------- THE SKY AND THE GROUND ----------
const skyNow = day => { const c = clock(), isT = day === today(), x = D.wxDay(S.wx, day), story = D.dayStory(S.wx, day, today(), c), nw0 = isT ? S.wx?.now ?? D.wxHour(S.wx, day, Math.floor(c / 60)) : null; return { x, story, nw: nw0, phase: phaseOf(day, c), kind: nw0 ? D.skyOf(nw0.code) : story?.glyph ?? (x ? D.skyOf(x.code) : 'partly') }; };
const tempBtn = (v, l) => U.a(esc(v), 'unit', null, '', l + ' ' + v + '. Show in ' + (S.prefs.unit === 'C' ? 'Fahrenheit' : 'Celsius'));
const homeHead = (day, w, { night = false, back = false } = {}) => {
  const t = today(), { x, story, nw: n, kind } = w, hol = D.holidayOn(day), sch = D.schoolOn(day), note = hol || (sch.known && sch.out && !sch.weekend ? sch.name.toLowerCase() : ''), md = D.sayDay(day, { month: 'long', day: 'numeric' });
  const h1 = night ? 'Tomorrow' : D.sayDay(day, { weekday: 'long' }), sub = night ? D.sayDay(day, { weekday: 'long' }) + ', ' + md : day === t ? md + (note ? ', ' + note : '') : (day === t + 1 ? 'Tomorrow, ' : '') + md + (hol ? ', ' + hol : '');
  let a = '', b = '';
  if (x) {
    const words = story?.long ?? D.SKYWORD[kind], sky = words.charAt(0).toLowerCase() + words.slice(1);
    if (day === t && n) { a = tempBtn(deg(n.t), 'Now') + ', ' + esc(sky.length > 34 ? D.SKYWORD[kind].toLowerCase() : sky); const feels = Math.abs(n.a - n.t) >= 1.7, late = clock() > 1050; b = feels ? 'Feels like ' + deg(n.a) + (late ? '' : ', high of ' + deg(x.hi)) : late ? 'Low of ' + deg(x.lo) + ' tonight' : 'High of ' + deg(x.hi); if (x.p >= 30 && !/%|rain|snow|storm|drizzle/i.test(words)) b = x.p + '% chance of ' + (x.hi <= 1 ? 'snow' : 'rain') + ', high of ' + deg(x.hi); }
    else { a = tempBtn(deg(x.hi), 'High') + ', ' + esc(sky); b = night ? 'Low of ' + deg(D.wxDay(S.wx, t)?.lo ?? x.lo) + ' tonight' : 'Low of ' + deg(x.lo); }
  } else a = S.wx ? 'No forecast this far out yet' : S.loading ? 'Getting the forecast' : 'No forecast yet';
  return '<div class="hh' + (back ? ' back' : '') + '"><h1>' + esc(h1) + '</h1><p>' + esc(sub) + '</p><p class="wx" data-hold="wx">' + a + '</p>' + (b ? '<p data-hold="wx">' + esc(b) + '</p>' : '') + '</div>';
};
const homeSky = (day, { night = false, pick = null, back = false, under = 216, H: tall = null } = {}) => {
  const w = skyNow(night ? day - 1 : day), wd = night ? skyNow(day) : w, g = groundOf(day, { pick }), f = skyFile(w.phase, w.kind), H = tall ?? sideH(back ? 300 : 284, under);   // 3.4: on its side, short enough for the answer under it
  return { art: skyArt(w.phase, w.kind), html: ground({ H, inner: paintedSky({ phase: w.phase, kind: w.kind, day: night ? day - 1 : day, H }), S: g.S, marks: g.marks, dark: g.dark, at: night ? null : g.at, hold: WEB ? null : day, act: U.act('dial', { d: day }), label: 'Your day as a dial, with what’s left of it', veil: /^snow/.test(f) || /^cloud/.test(f) ? 'sn' : 'hm',
    head: U.top(back ? [U.help()] : [U.help(), WEB ? '' : U.rb('refresh', 'refresh', null, 'Get the newest events', S.loading ? 'busy' : ''), (n => U.rb('users', 'info', null, 'Settings' + (n ? ', where something needs you' : ''), n ? 'need' : ''))(needsOf().length)], { l: back ? 'left' : '' }) + homeHead(day, wd, { night, back }) }) };
};

// ---------- ONE ANSWER: a pick, a plan, a question ----------
const lead = ({ k, right = '', deck = '', h, say = '', s = '', btns = '', id = '', live = '' }) => (k || right ? '<div class="in" style="margin-top:14px"><div class="k sb"><span class="k">' + k + '</span>' + right + '</div></div>' : '') + deck + '<div class="in"' + (id ? ' id="' + id + '"' : '') + ' style="margin-top:16px"><div class="big"' + live + '>' + h + '</div>' + (say ? '<p class="say" style="margin-top:7px">' + say + '</p>' : '') + (s ? '<p class="s" style="margin-top:6px">' + s + '</p>' : '') + (btns ? '<div class="hrow" style="margin-top:18px">' + btns + '</div>' : '') + '</div>';
const solo = (k, photo, act, label) => '<div class="deck solo"><button' + act + ' aria-label="' + esc(label) + '">' + U.pic(k, photo) + '</button></div>';
const titleOf = o => (o.r ? o.r.title : o.p.n), openOfPick = o => (o.r ? U.act('open', { id: o.r.id }) : U.act('wplace', { id: o.p.id, d: o.day })), pickArt = o => [o.r ? artOf(o.r) : artOfP(o.p), ''];   // the paintings here; a thing's own photo is on its page
// a pick you've already penciled in keeps the time you gave it
const visitOfPick = o => { const pl = WEB ? null : S.plans[o.r ? planIdOf('ev', o.r.id, o.r.day) : planIdOf('idea', o.p.id, o.day)]; return visitOf(pl?.maybe && pl.start >= 0 ? { pl } : o.r ? { r: o.r } : { p: o.p, day: o.day, start: o.start, end: o.end }); };
const pickLabel = v => { const who = v.who === 'kid' ? ' for ' + (kidName() ? 'you and ' + kidName() : 'the two of you') : '', wet = !v.outd && ['rain', 'drizzle', 'storm'].includes(D.dayStory(S.wx, v.day, today(), clock())?.glyph); if (v.day !== today()) { const d = v.day === today() + 1 ? 'tomorrow' : D.sayDay(v.day, { weekday: 'long' }); return !who ? 'Best for ' + d : 'Best' + who; } const p = v.s >= 1020 ? ' for tonight' : v.nap === 'after' && clock() < v.n1 ? ' after the nap' : ' for ' + (wet ? 'a rainy ' : 'this ') + partOf(v.s); return 'Best' + p + who; };
const planOfKey = o => Object.values(S.plans).find(p => p.ref === (o.r ? o.r.id : o.p.id) && p.day === o.day);
// Plan it and its other ways, or what's true once it's planned
const planBtns = (o, v, words = 'Plan it') => {
  const key = o.r ? o.r.id : o.p.id, pp = planOfKey(o); if (WEB) return o.r ? U.gold('Add to calendar', 'addcal', { id: key }, { i: 'calplus' }) : '';
  if (pp && !pp.maybe) return U.gold(o.day - today() <= 1 ? 'Get ready' : 'You’re going', o.day - today() <= 1 ? 'outing' : o.r ? 'open' : 'wplace', { p: pp.id, id: key, d: o.day }, { i: o.day - today() <= 1 ? 'bag' : 'check' });
  if (pp) return U.gold('Going', 'rsvp', { p: pp.id, v: 'yes' }, { i: 'check' });   // 3.7: a maybe: its yes is Going, as everywhere
  return U.split(words, o.r ? 'plan' : 'planidea', { id: key, d: o.day, ...(o.p ? { a: v.s, e: v.e } : {}) }, 'planhow', { k: o.r ? 'ev' : 'idea', id: key, d: o.day, a: v.s, e: v.e });
};
const pickText = (o, v = visitOfPick(o)) => { const [k, a] = leaveOn(v), q = answerOf(v); return '<div class="big">' + esc(titleOf(o)) + '</div><p class="say" style="margin-top:7px">' + (q.k === 'n' ? answerHtml(q) : U.c(k, a) + ' ' + esc(homeSay(v))) + '</p><p class="s" style="margin-top:6px">' + esc(factsOf(v)) + (o.backup ? ' If it rains, ' + esc(titleOf(o.backup)) + '.' : '') + '</p>'; };
// 3.12: a pick for another day says which day in the big line itself ("Leave tomorrow at 2:30"); on that day's own page it's said already
const leaveOn = v => { const [k, a] = leaveSay(v), t = today(); return [k, v.day === t || S.sel === v.day ? a : a.replace(/^Leave at /, 'Leave ' + (v.day === t + 1 ? 'tomorrow' : wdLong(v.day)) + ' at ')]; };
const deckOf = (L, i) => '<div class="deck" id="deck" data-n="' + L.length + '" data-i="' + i + '">' + L.map(o => { const [k, ph] = pickArt(o); return '<button' + openOfPick(o) + ' aria-label="' + esc(titleOf(o) + ', opens its page') + '">' + U.pic(k, ph) + '</button>'; }).join('') + '</div>';
const picksLead = L => { const i = Math.min(S.nextI ?? 0, L.length - 1), o = L[i], v = visitOfPick(o); return '<div id="picks">' + lead({ k: '<span id="pkk">' + esc(pickLabel(v)) + '</span>', right: L.length > 1 ? '<span id="pkd">' + U.dots(L.length, i) + '</span>' : '', deck: L.length > 1 ? deckOf(L, i) : '<div class="deck solo"><button' + openOfPick(o) + ' aria-label="' + esc(titleOf(o)) + '">' + U.pic(...pickArt(o)) + '</button></div>', h: '', id: 'pkt' }).replace('<div class="big"></div>', pickText(o, v)) + '<div class="in" id="pkb" style="margin-top:18px"><div class="hrow">' + pickBtns(L, i, v) + '</div></div></div>'; };
const pickBtns = (L, i, v, words) => (L.length > 1 ? U.btn('Another', 'nxanother', null, { i: 'shuffle' }) : '') + planBtns(L[i], v, words);
// the deck and the words under it move together: swipe it, or tap Another
let deckT = 0; const homePicks = () => (S.sel == null || S.sel === today() ? nextList() : dayPicks(S.sel)).filter(o => !o.pl);
const deckTo = i => { const L = homePicks(), o = L[i]; if (!o || !$('#pkt')) return; S.nextI = i; const v = visitOfPick(o); $('#pkk').textContent = pickLabel(v); $('#pkd').innerHTML = U.dots(L.length, i); $('#pkt').innerHTML = pickText(o, v); $('#pkb').innerHTML = '<div class="hrow">' + pickBtns(L, i, v) + '</div>'; };
const deckLeft = i => { const d = $('#deck'), b = d?.children[i]; return b ? b.offsetLeft - gE() : 0; };
if (!BG) document.addEventListener('scroll', e => { const d = e.target; if (d.id !== 'deck') return; clearTimeout(deckT); deckT = setTimeout(() => { const L = [...d.children].map((_, i) => Math.abs(deckLeft(i) - d.scrollLeft)), i = L.indexOf(Math.min(...L)); if (i !== (S.nextI ?? 0)) deckTo(i); if (d.isConnected && +d.dataset.i !== (S.nextI ?? 0)) paint(); }, 90); }, true);   // once it's still, the page is drawn again: the day's line leaves out the one now showing

// a plan's day: when to leave, counting down, and what's left to pack
const leaveHead = ms => { const m = Math.round((ms - now()) / 60000); return m > 90 ? 'Leave at ' + hmS(D.clockOf(ms)) : m > 1 ? 'Leave in ' + (m < 20 ? m + ' minutes' : durSay(m)) : 'Time to leave'; };
if (!BG) setInterval(() => { if (document.visibilityState !== 'visible') return; for (const e of document.querySelectorAll('[data-leave]')) { const s = leaveHead(+e.dataset.leave); if (e.textContent !== s) e.textContent = s; } }, 15000);
const packLeft = pl => { const L = packOf(pl), got = new Set(pl.pack ?? []); return L.filter(i => !got.has(i.k)).length; };
const planLead = pl => {
  const v = visitOf({ pl }), c = clock(), lv = leaveAt(pl), by = pl.start >= 0 ? thereBy(pl) : -1, n = packLeft(pl), tx = TIXON ? tixOf(pl.id).length : 0, art = artOfPlan(pl), o = srcOf(pl), act = o.r ? U.act('open', { id: o.r.id }) : o.p ? U.act('wplace', { id: o.p.id, d: pl.day }) : U.act('outing', { p: pl.id });
  const before = lv != null && !pl.gone && c < lv + 1; let h, say, live = '';
  if (lv == null) { h = 'Any time today'; say = n ? U.N(cap(plur(n, 'thing'))) + ' still to pack.' : U.Y('Everything’s packed.'); }
  else if (before) { h = esc(leaveHead(D.msOf(pl.day, lv))); live = ' data-leave="' + D.msOf(pl.day, lv) + '"'; const dress = lv - 10; say = (coldFor(pl) && dress > c ? 'Coats at ' + hm0(dress) + ', and ' : '') + (n ? U.N(plur(n, 'thing')) + ' still to pack.' : 'everything’s packed.'); say = say.charAt(0) === '<' ? say.replace(/>(.)/, (m, q) => '>' + q.toUpperCase()) : cap(say); }
  else if (!pl.gone && c < by) { h = 'Time to leave'; say = 'You’d be there by ' + U.B(hmS(Math.max(by, c + driveOf(pl)))) + '.'; }
  else if (pl.gone && !pl.inside && c < by) { h = 'There by ' + hmS(by); say = pl.parked ? U.Y('You’re parked.') + ' ' + (tx ? 'Your tickets are ready.' : 'Walk in when you’re ready.') : U.Y('You’re on your way.') + (pl.lot ? ' Park at ' + esc(pl.lot.n) + '.' : ''); }
  else { h = 'On now, until ' + hmS(endOf(pl)); say = 'You’d be home by ' + U.B(hmS(v.hm)) + '. ' + (v.nap === 'before' && v.gap > 10 ? cap(durSay(v.gap)) + ' before the nap.' : 'Leaving early is fine.'); }
  return lead({ k: 'Next, ' + esc(nameShort(pl.title)), deck: solo(art, '', act, pl.title + ', opens its page'), h, live, say, s: planNews(pl), btns: (goesTo(pl) ? U.btn('Directions', 'nxdir', { p: pl.id }, { i: 'go', em: minsShort(driveOf(pl)) }) : '') + U.gold(pl.gone ? 'The outing' : 'Get ready', 'outing', { p: pl.id }, { i: 'bag' }) });
};
// what changed this morning, and Plan B: one line, with a link to what to do about it. The check is kept by the plan's own event, so it's said even once that's gone from the listings
const planNews = pl => { const r = srcOf(pl).r, dc = pl.src === 'ev' ? dayOfOf({ id: pl.ref }) : null, b = planB(pl), L = []; if (dc?.ok === false) L.push(r ? U.N('Their page changed.') + ' ' + U.a('See what it says', 'open', { id: r.id }) : U.N(esc(dc.notes[0] ?? 'It isn’t listed any more.'))); else if (r && dayOfGood(r, dc)) L.push(dayOfGood(r, dc) === 'page' ? 'Checked their page this morning: still on.' : 'Still on their list this morning.'); if (b?.swaps?.length) L.push(U.N(b.why + '.') + ' ' + U.a('There’s a plan B', 'outing', { p: pl.id })); const lt = pl.src === 'idea' ? 0 : lvLate(pl); if (pl.lotMv && pl.leave == null) L.push('Parking moved the time to leave from ' + hmS(pl.lotMv.was) + '.'); else if (lt) L.push('Moved ' + Math.abs(lt) + ' minutes' + (lt < 0 ? ' earlier.' : '.')); return L.join(' '); };   // 3.6: from the app's own time
// a question from the other phone comes before any pick of the app's own
const askLead = a => {
  const r = find(a.ev.id) ?? a.ev, v = visitOf({ r }), q = answerOf(v), name = a.name || askName() || 'They';
  return lead({ k: '<b class="who">' + esc(name.slice(0, 1).toUpperCase()) + '</b><span>' + esc(name + ' asks, ' + agoWords(a.at)) + '</span>', deck: solo(artOf(r), '', U.act('open', { id: r.id }), r.title + ', opens its page'), h: esc(r.title) + (/[?!.]$/.test(r.title) ? '' : ',') + ' ' + esc(dayAtSay(r.day, r.start).toLowerCase().replace(/^(mon|tues|wednes|thurs|fri|satur|sun)/, m => cap(m))) + '?', say: answerHtml(q), s: esc(factsOf(v)), btns: U.btn('No', 'ano', { id: r.id }) + U.btn('Write back', 'writeback', { id: r.id }, { i: 'chat' }) + U.gold('Yes', 'ayes', { id: r.id }, { i: 'check' }) });
};
// after an outing: how was it, in one drag; the rest of the questions are a tap away
const SCORESAY = ['', 'Not good', 'Not good', 'So-so', 'So-so', 'Fine', 'Good', 'A good one', 'A good one', 'Loved it', 'Loved it'];
const rateLead = pl => { const n = S.hrate?.id === pl.id ? S.hrate.n : 8; return lead({ k: esc((pl.day === today() ? 'This ' + partOf(Math.max(0, pl.start)) : pl.day === today() - 1 ? 'Yesterday' : D.sayDay(pl.day, { weekday: 'long' })) + (pl.place ? ' at ' + shortPlace(pl.place) : '')), h: 'How was ' + esc(pl.title) + '?', say: '', s: slideOne('hr', n, 1, 10, pl.id) + '<span class="hrow s" style="justify-content:space-between;margin-top:6px"><span>Not good</span><b id="hrw">' + n + ', ' + SCORESAY[n].toLowerCase() + '</b><span>Loved it</span></span>', btns: U.btn('Not now', 'rateno', { p: pl.id }) + U.gold('Keep it', 'hrkeep', { p: pl.id }, { i: 'check' }) }).replace('<p class="s"', '<div class="s"').replace(/<\/span><\/span><\/p>/, '</span></span></div>') + '<div class="in" style="margin-top:14px">' + U.a('Say more: how busy, how it went, a note', 'rateit', { p: pl.id }) + '</div>'; };
const slideOne = (id, v, a, b, data = '') => '<span class="slide one" style="display:block"><span class="hl" style="display:block"><i class="sg-ink" style="left:0;width:' + (v - a) / (b - a) * 100 + '%"></i></span><input type="range" id="' + id + '" min="' + a + '" max="' + b + '" step="1" value="' + v + '" data-p="' + esc(data) + '" aria-label="From ' + a + ' to ' + b + '"><em style="left:calc(7px + (100% - 14px) * ' + (v - a) / (b - a) + ')"></em></span>';
if (!BG) document.addEventListener('input', e => { const s = e.target; if (s.id !== 'hr' && s.id !== 'rr') return; const n = +s.value, w = s.closest('.slide'), f = (n - 1) / 9; if (s.id === 'hr') S.hrate = { id: s.dataset.p, n }; else if (S.rate) S.rate.score = n; w.querySelector('.hl i').style.width = f * 100 + '%'; w.querySelector('em').style.left = 'calc(7px + (100% - 14px) * ' + f + ')'; $('#' + s.id + 'w').textContent = n + ', ' + SCORESAY[n].toLowerCase(); });
// before bed: what tomorrow needs
const nightLead = d => {
  const pl = plansOn(d).find(p => !p.maybe), L = pl ? [] : picksFor(d), work = isWork(d), kn = kidName();
  if (pl) { const n = packLeft(pl), lv = leaveAt(pl); return lead({ k: 'Before you go to bed', deck: solo(artOfPlan(pl), '', U.act('outing', { p: pl.id }), pl.title), h: n ? 'Pack for ' + esc(pl.title) : esc(pl.title) + ' is packed', say: (lv != null ? U.B('You leave at ' + hmS(lv) + '.') + ' ' : '') + (n ? esc(cap(plur(n, 'thing')) + ' to put in the bag.') : 'Nothing left to do tonight.'), btns: U.btn('Not tonight', 'nightx') + U.gold(n ? 'Pack now' : 'The outing', 'outing', { p: pl.id }, { i: 'bag' }) }); }
  const rows = L.slice(0, 2).map(o => { const v = visitOfPick(o); return U.row(esc(titleOf(o)), esc(cap((v.nap === 'after' ? 'after the nap' : 'at ' + hmS(v.s)) + ', ' + homeSay(v).replace(/^You’re /, '').replace(/\.$/, ''))), { act: o.r ? 'open' : 'wplace', d: { id: o.r ? o.r.id : o.p.id, d: o.day }, pic: U.pic(...pickArt(o)) }); });
  rows.push(U.row('Stay in', keptFree(d) ? 'Kept free, on purpose' : 'Nothing to pack. It counts', { act: 'ofree', d: { d }, pic: U.pic('storytime') }));
  return lead({ k: 'Before you go to bed', h: 'Nothing to pack tonight', say: esc('Tomorrow’s open' + (work ? ', and it’s just ' + (kn ? 'you and ' + kn : 'the two of you') + ' until ' + hmS(winOf(d)[0]) : '') + '.') }) + '<div class="in" style="margin-top:28px">' + U.rows(rows) + (L.length ? '<div class="hrow" style="margin-top:24px">' + U.btn('Decide tomorrow', 'nightx') + U.gold('Plan one', 'wday', { d }, { i: 'calplus' }) + '</div>' : '') + '</div>';
};
const nightOn = () => !WEB && clock() >= Math.max(BED() + 30, 1200) && S.nightx !== today() && !outingNow();

// ---------- THE DAY'S LINE ----------
const priceR = r => { const p = priceOf(r); return p.length > 13 ? /\$\s?\d+(\.\d\d)?/.exec(p)?.[0] ?? '$' : p; };
const evStop = (r, { v = visitOf({ r }), day = false, note = '' } = {}) => { const long = v.flex && !v.allday, tt = r.start < 0 ? 'Any' : hm0(Math.max(r.start, 0)); return { at: r.start < 0 ? 540 : r.start, t: day ? esc(D.sayDay(r.day, { weekday: 'short' })) : tt, t2: day ? (r.start < 0 ? 'any time' : D.hm(r.start)) : r.start < 0 ? 'time' : '', i: icOf(r), h: esc(r.title), p: (long ? 'Until ' + hmS(v.open[1]) + '. ' : '') + (note || lineOf(r, v)), r: esc(priceR(r)), open: ['open', { id: r.id }], label: r.title + ', ' + when(r) + (r.place ? ', ' + placeLine(r) : '') }; };
const plStop = (p, day, at) => { const sw = statusWords(p, day), v = visitOf({ p, day, start: at, end: at + 90 }); return { at, t: hm0(at), i: p.cat.icon, h: esc(p.n), p: esc(cap(awaySay(v.dr)) + ', ' + sw.t.replace(/^Open now · /, 'open ').replace(/^Open /, 'open ').replace(' · ', ', ') + '.'), r: p.cost === 0 ? 'Free' : '$'.repeat(p.cost ?? 1), open: ['wplace', { id: p.id, d: day }], label: p.n }; };
const evRank = (r, v) => (S.saved[r.id] ? 30 : 0) + (r.tots ? 12 : 0) + (r.free ? 4 : 0) - crowd(r).level * 3 + taste(D.seriesOf(r)) + (answerOf(v).k === 'y' ? 10 : 0) - (v.flex ? 3 : 0) + (r.src === 'L' ? 1 : 0);
// what's on a day, in order: what fits, your own entries, the shift, the nap, the dark, bedtime. leads: what's already said above it
const dayLine = (day, who, leads = new Set(), max = 6) => {
  const t = today(), c = day === t ? clock() : -1, kid = little(), [n0, n1] = NAP(day), L = [], plans = plansOn(day), work = isWork(day) ? winOf(day) : null, put = (at, o) => L.push({ at, ...o });
  const m = dayModel(day), pool = (who === 'kid' ? kidDay(day).ok.map(o => o.r) : [...m.open, ...m.iffy].map(o => o.r)).filter(r => !leads.has(r.id) && !plans.some(p => p.ref === r.id)), seen = new Set();
  const busy = plans.filter(p => !p.maybe && p.start >= 0 && !(c >= 0 && endOf(p) < c)).map(p => [leaveAt(p), homeOf(p)]);   // while you're out, nothing else is suggested
  let evs = pool.map(r => ({ r, v: visitOf({ r }, who) })).filter(o => !o.v.over && !(c >= 0 && o.v.gone && !o.v.flex) && !busy.some(([a, b]) => o.v.s < b && o.v.e > a)).sort((a, b) => evRank(b.r, b.v) - evRank(a.r, a.v)).filter(({ r }) => { const k = D.seriesOf(r); if (seen.has(k)) return false; seen.add(k); return true; });
  const lit = evs.filter(o => o.v.car && LIGHTWORDS.test(o.r.title)); if (lit.length > 1) evs = evs.filter(o => o === lit[0] || !lit.includes(o));   // light shows run every night: the best one, and how many more
  if (busy.length && day === t && evs.length) { const at = Math.max(...busy.map(b => b[1])), from = kid && at > n0 - 120 && at < n1 ? n1 : at, fit = evs.filter(o => o.v.s >= from && answerOf(o.v).k === 'y'); put(from + 1, { t: hm0(from), i: 'ring', h: 'Nothing planned', p: fit.length ? U.a(cap(plur(fit.length, 'thing')), 'allday', { d: day }) + (fit.length === 1 ? ' fits' : ' fit') + ' before bed.' : 'The rest of the day is yours.' }); }
  else for (const { r, v } of evs.slice(0, max)) { const s = evStop(r, { v, note: lit.length > 1 && r === lit[0].r ? 'From the car. ' + cap(plur(lit.length - 1, 'more light show')) + ' tonight.' : '' }); if (v.flex && c > s.at) { s.at = c + 1; s.t = 'Now'; } put(s.at, { ...s, c: work && who === 'kid' && s.at < work[0] ? 'shift' : '' }); }
  if (evs.length < 3 && !WEB && !busy.length) { const w = IDS.dayWeather(S.wx, day, t, clock()), had = new Set(); let n = 0; for (const o of placesOn().filter(p => !hardP(p) && !farP(p) && !leads.has(p.id) && p.c !== 'trip').map(p => { const at = slotFor(p, day, c < 0 ? -1 : Math.ceil((c + 30) / 15) * 15)?.[0] ?? null, sc = at == null ? null : IDS.scoreOf(p, day, at, S.wx, w, work && who !== 'kid' ? work : null, true); return sc && { p, at, s: sc.s }; }).filter(Boolean).sort((a, b) => b.s - a.s)) { if (had.has(o.p.c)) continue; had.add(o.p.c); const s = plStop(o.p, day, o.at); put(o.at + n, s); if (++n >= 3 - Math.min(2, evs.length)) break; } }
  for (const p of plans) { const o = srcOf(p), open = o.r ? ['open', { id: o.r.id }] : o.p ? ['wplace', { id: o.p.id, d: day }] : [p.src === 'invite' ? 'invite' : 'outing', { p: p.id }], lv = leaveAt(p), i = o.r ? icOf(o.r) : o.p ? o.p.cat.icon : 'gift';
    if (p.start < 0) { put(541, { t: 'Any', t2: 'time', i, h: esc(p.title), p: U.Y('You’re going.'), open, label: p.title }); continue; }
    if (day === t && !p.maybe && c < endOf(p)) { if (c < lv) put(lv, { t: hm0(lv), i: 'car', h: 'Leave home', p: p.lot ? 'Park at ' + esc(nameIn(p.lot)) + '.' : goesTo(p) ? esc(cap(driveOf(p) + ' minutes’ drive.')) : '' }); const n = TIXON ? tixOf(p.id).length : 0; put(p.start, { t: hm0(p.start), t2: 'to ' + hmB(endOf(p)), i, big: esc(p.title), p: (n ? U.a(cap(plur(n, 'ticket')) + ',', 'tixin', { p: p.id }) + ' saved here. ' : '') + esc(o.r ? cap(ACTSAY[D.actOf(o.r, aboutOf(o.r)).n]) + '.' : p.place ? p.place + '.' : ''), c: 'on', open, label: p.title }); const hm = homeOf(p); if (hm < G19 + 60) put(hm, { t: hm0(hm), i: 'home', h: 'Home', p: kid && hm < n0 && n0 - hm >= 20 ? esc(cap(durSay(n0 - hm)) + ' to eat before the nap.') : '' }); }
    else put(p.start, { t: hm0(p.start), i, h: esc(p.title), p: p.maybe ? 'A maybe, until you say ' + U.a('Going', 'rsvp', { p: p.id, v: 'yes' }) + '.' : c >= 0 && c >= endOf(p) ? U.Y('Done.') : U.Y('You’re going.') + (lv != null ? ' Leave at ' + hmS(lv) + '.' : ''), open, label: p.title, c: c >= 0 && c >= endOf(p) ? 'past' : '' }); }
  for (const [s, e, ti] of S.cal?.busy?.[day] ?? []) { if (plans.some(p => p.title === ti || ti.startsWith(p.title.slice(0, 18))) || (c >= 0 && e <= c)) continue; const all = s <= 0 && e >= 1440; put(all ? 400 : s, { t: all ? 'All day' : hm0(s), i: 'calendar', h: esc(ti), p: all ? 'On your calendar.' : 'On your calendar, until ' + hmS(e) + '.' }); }
  if (work && !WEB) {   // her shift, by its own hours: first on the line when it starts before the family time, else at its time; until it's over
    const [a, b] = shiftOf(day); if (c < Math.max(b, work[0])) put(a < work[0] ? Math.min(a, 419) : a, { t: hm0(a), t2: 'to ' + hmB(b), i: 'brief', h: esc((herName() || 'She') + ' works'), p: U.a('Change ' + (herName() ? 'her' : 'the') + ' hours', 'whours', { d: day }), c: 'work', hold: ['shift', { d: day }] });
    if (c < work[0]) put(work[0], { t: hm0(work[0]), i: 'users', h: esc((herName() || 'She') + '’s home'), p: 'Family time until ' + hmS(work[1]) + '.' });
  }
  if (kid && (c < 0 || c < n1)) { const on = c >= n0; put(on ? c - 1 : n0, { ...U.nap(on ? c : n0, n1, false, WEB ? null : day), ...(on ? { t: 'Now', p: (w => 'The next ' + w + (/minutes|hours/.test(w) ? ' are' : ' is') + ' yours.')(durSay(n1 - c).replace(/^an? /, '')) } : {}) }); }
  L.sort((a, b) => a.at - b.at); const set = sunSet(day), bed = BED();
  if (L.some(s => s.at > set) && c < set && set < bed - 20) { const i = L.findIndex(s => s.at > set); L.splice(i, 0, { at: set, t: hm0(set), i: 'sunset', h: 'Dark' }); }
  if (kid && (c < 0 || c < bed)) L.push({ at: 1500, ...U.bedtime(bed) }); else if (L.length) L[L.length - 1].c = (L[L.length - 1].c ?? '') + ' end';
  let was = ''; for (const s of L) { if (s.t === was && !s.t2) s.t = ''; else was = s.t || was; }
  return { L, n: seen.size + plans.length, more: Math.max(0, evs.length - max), evs };
};

// ---------- THE WEEK, the best thing for each day; and later ----------
const bookSoon = r => { const b = bookedOfEv(r, S.plans[planIdOf('ev', r.id, r.day)]) ? null : D.bookOf(r, aboutOf(r), r.src === 'L' ? S.reg[r.lid] : null, today(), now()); return b && b.state === 'open' && b.risk >= 2 && b.by <= today() + 1 ? b : null; };
// the event most worth that day: it works out, and the ones on only once or twice come before those that run all month
const bestEvent = (d, used) => { const who = modeOf(d); let best = null; for (const r of live().filter(r => r.day === d && !r.deal && !r.town && !farEv(r) && !used.has(D.seriesOf(r)) && taste(D.seriesOf(r)) > -100)) { const v = visitOf({ r }, who), q = answerOf(v); if (q.k !== 'y') continue; const n = seriesCount(r), s = evRank(r, v) + (n <= 1 ? 18 : n <= 3 ? 10 : n <= 8 ? 3 : 0) + (r.kind === 2 ? 4 : 0) - (v.car ? 14 : 0); if (!best || s > best.s) best = { s, key: r.id, r, day: d, start: v.s, end: v.e, hz: hassleOf({ r }), outd: v.outd }; } return best && best.s >= 8 ? best : null; };
let wkMemo = { k: '', v: null };
const weekBest = (from, n) => {
  const k = worldKey() + '|' + from + '|' + n + '|' + (S.htop ? S.htop.day + S.htop.key : '') + '|' + Object.keys(S.off).length + JSON.stringify(S.rest) + JSON.stringify(S.book).length; if (wkMemo.k === k && wkMemo.v) return wkMemo.v;
  const used = new Set((S.htop ? [S.htop] : homePicks().slice(0, 1)).map(o => o.r ? D.seriesOf(o.r) : o.p.id)), out = [];   // 3.12: the day the pick at the top is for has that pick, so a day never has two answers
  for (let d = from; d < from + n; d++) { const pl = (WEB ? (S.rplans ?? []).filter(p => p.day === d) : plansOn(d))[0]; if (pl) { out.push({ d, pl }); if (pl.ref) used.add(pl.ref); continue; } if (keptFree(d)) { out.push({ d, free: true }); continue; } if (isTop(d)) { out.push({ d, o: S.htop, top: true }); continue; } const ev = bestEvent(d, used), L = ev ? [] : picksFor(d, 3).filter(o => !used.has(o.r ? D.seriesOf(o.r) : o.p.id)), o = ev ?? L.find(x => x.r) ?? L[0] ?? picksFor(d, 3)[0]; if (o) used.add(o.r ? D.seriesOf(o.r) : o.p.id); out.push({ d, o }); }
  wkMemo = { k, v: out }; return out;
};
const wxGlyph = d => { const x = D.wxDay(S.wx, d); return x ? '<span class="wxi">' + I.sky(D.dayStory(S.wx, d, today(), clock())?.glyph ?? D.skyOf(x.code)) + '</span>' : 'ring'; };
const weekStop = ({ d, pl, free, o, top = false }, i, L) => {
  // 3.12: her first on every one of them, kept free or planned, as in Our week (herDay, week.js): a day kept free used to hide her shift
  const x = D.wxDay(S.wx, d), work = isWork(d), hol = D.holidayOn(d), kn = kidName(), her = herDay(d), off = her?.k === 'off', c = 'dy' + (work ? ' work' : off ? ' lt' : '') + (i === L.length - 1 ? ' end' : ''), base = { t: esc(D.sayDay(d, { weekday: 'short' }) + ' ' + D.partsOf(d).n), t2: x ? deg(x.hi) : '', i: wxGlyph(d), c };
  const hw = her ? (off ? herMark(her) : '') + her.w + ' ' : work ? U.W(WEB ? 'You work.' : (herName() || 'She') + ' works.') + ' ' : '', wk = work ? U.W((WEB ? 'You work' : (herName() || 'She') + ' works') + ',') + ' ' : '', day = '<button class="hit day" style="right:auto;width:calc(var(--ct) + var(--cl));z-index:2"' + U.act('wday', { d }) + ' aria-label="' + esc(longDay(d) + ', the whole day') + '"></button>';
  if (pl) { const p2 = pl.maybe ? 'A maybe' + (pl.start >= 0 ? ', at ' + hmS(pl.start) : '') + '.' : U.Y('You’re going.') + (WEB || pl.start < 0 ? '' : ' Leave at ' + hmS(leaveAt(pl)) + '.'), s = WEB ? {} : srcOf(pl); return { ...base, h: esc(pl.title), p: hw + p2, r: U.tn(WEB ? 'family' : artOfPlan(pl), '', pl.id), open: WEB ? null : s.r ? ['open', { id: s.r.id }] : s.p ? ['wplace', { id: s.p.id, d }] : [pl.src === 'invite' ? 'invite' : 'outing', { p: pl.id }], label: pl.title, x: day }; }
  if (free) return { ...base, h: '<span class="s">Kept free, on purpose</span>', p: hw + esc(hol ? hol + '.' : ''), x: day, open: ['wday', { d }], label: longDay(d) };
  if (!o) return { ...base, h: '<span class="s">' + (hol ? esc(hol) : 'Nothing listed yet') + '</span>', p: wk ? wk + 'a quiet day.' : hw, x: day, open: ['wday', { d }], label: longDay(d) };
  if (top) return { ...base, h: esc(titleOf(o)), p: hw + 'It’s the pick above.', x: day, open: o.r ? ['open', { id: o.r.id }] : ['wplace', { id: o.p.id, d }], label: titleOf(o) + ', ' + longDay(d) };
  const v = visitOfPick(o), b = o.r && bookSoon(o.r), at = v.flex || o.p ? '' : hmS(v.s) + '. ', wet = !v.outd && ['rain', 'storm', 'snow'].includes(D.dayStory(S.wx, d, today(), clock())?.glyph);
  const p = b ? hw + U.N(b.how === 'Tickets' ? 'Book today.' : 'Sign up today.') + ' ' + esc(cap(at) || cap(when(o.r)) + '.') : work ? wk + esc(v.who === 'kid' && v.s < winOf(d)[0] ? 'so ' + (kn ? 'you and ' + kn : 'just the two of you') + '.' : 'so after ' + hmS(winOf(d)[0]) + '.') : hw + esc(cap(at) + (wet ? 'Out of the ' + (D.dayStory(S.wx, d, today(), clock()).glyph === 'snow' ? 'snow' : 'rain') + '.' : v.p ? cap(awaySay(v.dr)) + '.' : hol ? hol + '.' : o.r.free ? 'Free.' : cap(awaySay(v.dr)) + '.'));
  return { ...base, h: esc(titleOf(o)), p, r: U.tn(...pickArt(o), o.key), open: o.r ? ['open', { id: o.r.id }] : ['wplace', { id: o.p.id, d }], label: titleOf(o) + ', ' + longDay(d), x: day };
};
// later: a sign-up that opens, a big one coming, last year's favorite, a day worth asking off. In the order they happen (3.12: a day's own
// were out of order), each as { d, m its minute or -1, h, p what's special about it, just: no need to book, free, price } (drawn in homes.js)
const laterItems = from => {
  const L = [], had = new Set(), put = (d, o, key) => { if (had.has(key)) return; had.add(key); L.push({ d, m: -1, p: '', just: false, ...o }); }, of = r => ({ m: r.start, i: icOf(r), h: r.title, price: priceR(r), free: priceR(r) === 'Free', open: ['open', { id: r.id }] });
  const tr = WEB ? null : tradNow(); if (tr) put(tr.r.day, { ...of(tr.r), i: 'star', p: U.Y('A favorite is back.') + (tr.h.score != null ? ' You gave it ' + tr.h.score + ' last year.' : '') }, D.seriesOf(tr.r));
  for (const o of bookList()) { if (L.length >= 5) break; if (o.b.state === 'soon' && D.dayOf(o.b.opens) >= today()) put(D.dayOf(o.b.opens), { ...of(o.r), m: D.clockOf(o.b.opens), i: 'bell', h: o.r.title + ' opens', p: esc('Sign up then. It’s on ' + D.sayDay(o.r.day, { month: 'long', day: 'numeric' }) + '.') }, o.k); }
  for (const o of askOff().slice(0, 1)) put(o.r.day, { ...of(o.r), p: esc('A good one for ' + (herName() || 'her') + ' to ask off.') }, o.k);
  for (const r of S.events.filter(r => r.day >= from && r.day <= from + 21 && !r.deal && !r.town && !hidEv(r) && !farEv(r) && seriesCount(r) <= 2 && !hardFor(r) && !['out', 'clash'].includes(D.fitOf(r, S.cal).s)).sort((a, b) => evRank(b, visitOf({ r: b })) - evRank(a, visitOf({ r: a }))).slice(0, 6)) { if (L.length >= 4) break; const b = bookSoon(r), nb = D.bookOf(r, aboutOf(r), r.src === 'L' ? S.reg[r.lid] : null, today(), now()); put(r.day, { ...of(r), p: b ? U.N(b.how === 'Tickets' ? 'Book today.' : 'Sign up today.') : nb ? 'No rush to book.' : '', just: !b && !nb }, D.seriesOf(r)); }
  return L.sort((a, b) => a.d - b.d || a.m - b.m).slice(0, 5);
};
// the lists behind a day's page: what doesn't fit, and why (3.12: Home's own "Everything else" went; each of these is on its day's page and in Find)
const HLISTS = { trips: ['Day trips nearby', 'A drive, and worth it.'], risk: ['Weather risk', 'Outdoors, with rain, snow or real cold likely.'], big: ['', 'Hikes, sports and older kids’ programs.'], clash: ['Clash with your plans', 'Something’s on your calendar then.'], out: ['', 'Too early or too late for all of you that day.'], care: ['', 'On while daycare is.'], bed: ['Too close to bedtime', 'They’d end late.'], soon: ['Coming up', 'The next two weeks, one of each.'] };
const hlistRows = (k, d) => { const m = dayModel(d), kd = kidDay(d); return k === 'trips' ? m.trips.map(o => o.r) : k === 'risk' ? m.risky.map(o => o.r) : k === 'big' ? m.big.map(o => o.r) : k === 'clash' ? m.clash.map(o => o.r) : k === 'out' ? m.out.map(o => o.r) : k === 'care' ? kd.care.map(o => o.r) : k === 'bed' ? kd.bed.map(o => o.r) : m.coming; };
const hlistName = k => k === 'big' ? 'When ' + kidOr('they') + (kidName() ? '’s' : '’re') + ' older' : k === 'out' ? 'Outside family time' : k === 'care' ? 'While ' + kidOr() + '’s at daycare' : HLISTS[k][0];
const hlistView = () => { const { k, d } = S.hl, L = hlistRows(k, d), multi = k === 'soon'; return U.plain(esc(hlistName(k)), '<div style="height:28px"></div>' + (L.length ? U.line(L.map((r, i) => { const s = evStop(r, { day: multi }); return { ...s, c: i === L.length - 1 ? 'end' : '' }; })) : '<div class="in">' + U.note('Nothing here any more.') + '<div style="margin-top:18px">' + (multi ? U.btn('Everything this week', 'allweek', null, { i: 'search' }) : U.btn('Everything that day', 'allday', { d }, { i: 'search' })) + '</div></div>'), { say: esc(HLISTS[k][1]), k: multi ? '' : esc(longDay(d)), art: skyArt('day', 'partly') }); };
const chipsFor = (day, who) => {
  const m = dayModel(day), kd = who === 'kid' ? kidDay(day) : null, hl = (k, n, w) => n ? U.ch(esc(w ?? hlistName(k)), 'hlist', { k, d: day }, { n }) : '';
  return [kd ? hl('care', kd.care.length) : '', kd ? hl('bed', kd.bed.length) : '', hl('trips', m.trips.length, 'Day trips'), hl('risk', m.risky.length), hl('big', m.big.length), hl('clash', m.clash.length), hl('out', m.out.length), ...m.deals.slice(0, 2).map(r => U.ch(/eat/i.test(r.title) ? 'Kids eat free' : esc(r.title.slice(0, 26)), 'url', { url: r.url }, { n: day === today() ? 'today' : '' })), U.ch('Places open that day', 'openplaces', { d: day }), hl('soon', m.coming.length)].filter(Boolean);
};

// ---------- WHAT NEEDS YOU (one or two lines, never a wall of them) ----------
const homeNotes = () => {
  const L = [], warn = (h, p, x, i = 'alert') => L.push('<div class="warn">' + ic(i) + '<div><h3>' + h + '</h3>' + (p ? '<p class="s">' + p + '</p>' : '') + (x ? '<div class="acts">' + x + '</div>' : '') + '</div></div>');
  if (S.err) warn(S.events.length ? 'Some of this may be old' : 'No events yet', esc(S.err), U.sm('Try again', 'refresh', null, { i: 'refresh' }), 'nosig');
  if (WEB) return L.slice(0, 2);
  const an = asksAll().filter(askNew).filter(a => a.by === P?.me?.().id); for (const a of an.slice(0, 1)) { const n = a.rname || askName() || 'They'; warn(esc(n + (a.state === 'yes' ? ' said yes' : a.state === 'no' ? ' said no' : ' wrote back')), esc(a.state === 'said' ? '“' + a.reply + '” ' + a.ev.title + '.' : a.ev.title + ', ' + shortDay(a.ev.day) + '.'), U.sm('See it', 'open', { id: a.ev.id }), a.state === 'yes' ? 'check' : 'chat'); }
  if (setupDue()) warn('Two minutes of setup', 'Your calendar, ' + (herName() ? hers() : 'her') + ' shifts and the nap, so the picks fit your days.', U.sm('Start', 'setup', null, { i: 'right' }) + U.sm('Later', 'setuplater'), 'adjust');
  else if (A && S.calState !== 'granted' && S.prefs.calCard) warn('What fits your day?', 'Let the app read your phone’s calendar. It never leaves your phone.', U.sm(S.calState === 'blocked' ? 'Open app settings' : 'Allow it', S.calState === 'blocked' ? 'settings' : 'askcal') + U.sm('Not now', 'nocal'), 'calendar');
  else if (S.cal?.guess && S.prefs.shift == null) warn('Are these her work shifts?', esc(S.cal.guess.n + ' entries in the next six weeks are called “' + S.cal.guess.title + '”. If they’re hers, those days are planned around them.'), U.sm('Yes, they’re hers', 'shiftyes', null, { i: 'check' }) + U.sm('No', 'shiftno'), 'brief');
  const ns = schedNote(); if (ns) warn(ns.h, ns.p, ns.x, 'calendar');
  return L.slice(0, 2);
};
const notesPart = L => (L.length ? '<div class="in" style="margin-top:32px"><div class="rows" style="gap:22px">' + L.join('') + '</div></div>' : '');

// ---------- HOME ----------
const todayView = () => {
  if (WEB && !P?.paired()) return webWelcome();
  const t = today(), sel = S.sel != null && S.sel > t ? S.sel : t, isT = sel === t; if (!isT) return dayPage(sel);
  textZoom(); const night = nightOn(), c = clock(), who = modeOf(t), asks = P?.ready && P.paired() ? asksAll().filter(a => askNew(a) && a.by !== P.me().id && a.state === 'asked') : [], pl = WEB ? null : outingNow(), hp = WEB && !night ? herNow() : null, rate0 = WEB ? null : toRate(), low = lowOn() && !WEB;
  // 3.13: a low day, and a day kept empty, are pages of their own in Home's place (low.js), until you've left for something or it's night
  if (low && !night && !pl?.left) { S.htop = null; return lowView(homeSky(t, { under: 251 })); }
  if (!WEB && emptyToday() && !night && !asks.length && !rate0) { S.htop = null; return emptyView(homeSky(t, { H: emptyH(), under: 251 })); }
  const picks = asks.length || pl || hp || night ? [] : nextList().filter(o => !o.pl), i = Math.min(S.nextI ?? 0, Math.max(0, picks.length - 1)), first = asks[0] ? visitOf({ r: find(asks[0].ev.id) ?? asks[0].ev }) : picks.length && picks[i].day === t ? visitOfPick(picks[i]) : null;
  const kind = homeKind(), alone = !night && !onSide() && picks.length > 0 && !rate0, one = kind === 'one' && alone, boxes = kind === 'boxes' && alone;
  S.htop = WEB || rate0 ? null : picks.length ? picks[i] : night && !plansOn(t + 1).some(p => !p.maybe) ? picksFor(t + 1, 1)[0] ?? null : null;   // what the week's own day repeats as "the pick above" (homes.js)
  const sky = homeSky(night ? t + 1 : t, { night, H: one ? oneFits().H : null, pick: first && first.day === t && !night ? [first.lv, first.hm] : null, under: asks.length || night || pl || hp || rate0 || !picks.length ? 251 : 216 });   // 3.4: a pick has no label over it on its side; the rest do
  const leads = new Set([...(!rate0 && picks[i]?.day === t ? [picks[i].key] : []), ...(asks[0] ? [asks[0].ev.id] : []), ...(WEB ? (S.rplans ?? []).filter(p => p.day === t).map(p => herEvent(p)?.id) : [])]);
  let h = sky.html;
  if (asks.length) h += askLead(asks[0]);
  else if (night) h += nightLead(t + 1);
  else if (pl) h += planLead(pl);
  else if (hp) h += herLead(hp);
  else if (rate0) h += rateLead(rate0);
  else if (!S.events.length && !picks.length) h += S.loading ? '<div class="in" style="margin-top:22px"><div class="k">Getting the newest events</div><div style="height:14px"></div><div class="sk" style="height:176px;border-radius:26px"></div><div class="sk" style="width:70%;height:30px;margin-top:16px"></div><div class="sk" style="height:26px"></div></div>' : lead({ k: 'Nothing to show yet', h: WEB ? 'Waiting for the events' : 'No events yet', say: WEB ? esc('They come from ' + theirs() + ' phone each time it opens the app.') : 'Get the newest ones, and this page fills in.', btns: WEB ? '' : U.gold('Get events', 'refresh', null, { i: 'refresh' }) });
  else if (picks.length) { h += one ? oneLead(picks, i, who) : boxes ? boxLead(picks, i) : picksLead(picks); if (!BG) ledNow(picks[0]); }
  else h += lead({ k: esc(partOf(c) === 'evening' ? 'Tonight' : 'Today'), h: 'Nothing left that fits', say: 'Rest counts. ' + U.a('See tomorrow', 'wday', { d: t + 1 }), btns: '' });
  const top = h; h = '';   // 3.4: the sky and the answer; on its side the rest of the day is beside them
  if (rate0 && (asks.length || pl)) h += '<div class="in" style="margin-top:28px">' + U.row('How was ' + esc(rate0.title) + '?', 'One drag, 1 to 10', { act: 'rateit', d: { p: rate0.id } }) + '</div>';
  const notes = notesPart(homeNotes()) + (WEB ? herPlans(asks.length ? null : hp?.id) + (S.week?.text && wkKey(t) <= S.week.wk ? weekNote() : '') : '');
  h += homeUnder({ t, who, leads, pl, night, one, boxes, notes });   // 3.12: the bar, then the rest in the layout he picked (homes.js)
  return U.page([top, h], { art: sky.art });
};
const allBtn = () => { const n = live().filter(r => r.day <= today() + 6 && !r.deal).length; return '<button' + U.act('allweek') + '>All ' + n + '</button>'; };
const weekTip = () => { const w = tidbits(today(), dayModel(today())).find(x => x.icon === 'sun'), s = tidbits(today(), dayModel(today())).find(x => x.icon === 'school' && /starts|No school (tomorrow|on|Mon|Tue|Wed|Thu|Fri)/.test(x.text)); return w ? esc(w.text.replace(/ looks best for outdoor plans this weekend: /, ' looks best for going outside: ')) + '.' : s ? esc(s.text) + '.' : 'The best thing for each day.'; };
const whoBtn = (d, who) => '<button' + U.act('who', { d }) + '>' + esc(who === 'kid' ? (kidName() ? 'You and ' + kidName() : 'You two') : 'Family') + ic('down') + '</button>';
// ANOTHER DAY: the same page, for that day
const dayPage = d => {
  textZoom(); const t = today(), who = modeOf(d), L = dayPicks(d), pl = plansOn(d).find(p => !p.maybe), i = Math.min(S.nextI ?? 0, Math.max(0, L.length - 1)), v = !pl && L.length ? visitOfPick(L[i]) : null, sky = homeSky(d, { back: true, pick: v ? [v.lv, v.hm] : null, under: v && !keptFree(d) ? 216 : 251 }), leads = new Set(!pl && !keptFree(d) && L.length ? [L[i].key] : []);
  let h = sky.html;
  if (pl) { const lv = leaveAt(pl), n = packLeft(pl), o = srcOf(pl); h += lead({ k: 'You’re going', deck: solo(artOfPlan(pl), o.r ? photoOf(o.r) : o.p ? photoOfP(o.p) : '', o.r ? U.act('open', { id: o.r.id }) : o.p ? U.act('wplace', { id: o.p.id, d }) : U.act('outing', { p: pl.id }), pl.title), h: esc(pl.title), say: (lv != null ? U.B('Leave at ' + hmS(lv) + '.') + ' ' : '') + (d - t <= 1 && n ? esc(cap(plur(n, 'thing')) + ' to pack.') : ''), s: esc([pl.place, pl.start >= 0 ? hmS(pl.start) : 'any time'].filter(Boolean).join(', ')), btns: U.gold('Get ready', 'outing', { p: pl.id }, { i: 'bag' }) }); }
  else if (keptFree(d)) h += lead({ k: 'On purpose', h: 'Kept free', say: 'Nothing to plan, and nothing to pack.', btns: U.btn('Plan something after all', 'ounfree', { d }) });
  else if (L.length) h += picksLead(L); else h += lead({ k: 'Nothing that fits yet', h: 'An open day', say: 'Events show up as they’re listed, up to six weeks ahead. Or add your own.', btns: WEB ? U.btn('Add from a link', 'lkpaste', null, { i: 'web' }) : U.btn('Add a plan', 'planadd', null, { i: 'add' }) });   // 3.5: an empty page says what goes there, with the button that puts it there
  const top = h; h = '';
  const dl = dayLine(d, who, leads, 7);
  h += U.head('Your ' + esc(D.sayDay(d, { weekday: 'long' })), WEB ? '' : whoBtn(d, who)) + (dl.L.length ? U.line(dl.L) : '');
  h += '<div class="in" style="margin-top:28px">' + U.chs([live().filter(r => r.day === d && !r.deal).length ? U.ch('All ' + nw(live().filter(r => r.day === d && !r.deal).length) + ' that day', 'allday', { d }) : '', !pl && !keptFree(d) && !WEB ? U.ch('Keep it empty', 'ofree', { d }, { i: 'moon' }) : '', ...chipsFor(d, who)]) + '</div>';
  h += '<div class="in sec"><div class="hrow">' + (d > t + 1 ? U.sm(esc(D.sayDay(d - 1, { weekday: 'long' })), 'wday', { d: d - 1, hop: 1 }, { i: 'left' }) : '') + U.sm(esc(D.sayDay(d + 1, { weekday: 'long' })), 'wday', { d: d + 1, hop: 1 }) + '</div></div>';
  return U.page([top, h], { art: sky.art });
};

// ---------- THE DIAL: tap the ground, and it closes into a circle that says how much is left ----------
const dialView = () => {
  const t = today(), d = S.dialD ?? t, c = d === t ? clock() : 480, g = groundOf(d), kid = little(), [n0, n1] = NAP(d), set = sunSet(d), bed = BED(), w = skyNow(d), pl = d === t && !WEB ? outingNow() : null, lv = pl && !pl.gone ? leaveAt(pl) : null, L = d === t && !pl ? nextList().filter(o => o.day === t) : picksFor(d), v = L.length ? visitOfPick(L[0]) : null;
  let big, small, h, say; const left = [];
  const until = [[lv, 'until you leave'], [kid && c >= n0 && c < n1 ? n1 : null, 'left of the nap'], [kid && c < n0 ? n0 : null, 'until the nap'], [c < set ? set : null, 'of daylight left'], [c < bed ? bed : null, 'until bedtime']].find(([m]) => m != null && m > c);
  if (until) { big = durNum(until[0] - c); small = until[1]; } else { big = 'Done'; small = 'for today'; }
  const fitN = L.length, one = v && !['cuts'].includes(v.nap);
  if (pl) { const out = visitOf({ pl }); h = lv != null && lv > c ? 'Then ' + durSay(out.hm - lv) + ' out' : 'You’re out until ' + hmS(out.hm); say = 'Home by ' + hmS(out.hm) + (out.nap === 'before' && out.gap >= 20 ? ', with ' + U.Y(durSay(out.gap)) + ' to eat before the nap.' : '.'); }
  else if (c >= bed) { h = 'That’s the day'; say = 'Tomorrow starts fresh.'; } else if (one) { h = 'Enough for one outing'; say = U.Y((v.r ? v.r.title : v.p.n) + ' fits,') + ' ' + esc(homeSay(v).replace(/^You’re/, 'and you’re').replace(/^The/, 'and the')); } else { h = c >= set ? 'Too late for the park' : 'A short one, or stay in'; say = 'Rest counts, too.'; }
  if (lv != null && lv > c) left.push(['ink', 'Leave', lv]); if (kid && c < n0) left.push(['nap', 'Nap', n0]); else if (kid && c < n1) left.push(['nap', 'Nap ends', n1]); if (c < set) left.push(['gl', 'Dark', set]); if (c < bed) left.push(['gn', 'Bedtime', bed]);
  const inner = Df => { const g0 = skyGeo(Df + 60, Df + 59); return '<img src="sky/' + skyFile(w.phase, w.kind) + '.webp" alt="" style="left:' + f1(g0.x - 30) + 'px;top:' + f1(g0.y + 6) + 'px;width:' + f1(g0.w) + 'px;height:' + f1(g0.h) + 'px">'; };
  return U.plain('', '', { art: skyArt(w.phase, w.kind) }).replace(/<div class="in" style="padding-top:64px">.*?<\/div>/, '').replace(/<\/div>$/, '') + '<div style="height:52px"></div>' + dial({ inner, at: c, S: g.S, dark: set, big: esc(big), small: esc(small) }) + '<div class="in" style="margin-top:8px"><div class="big">' + esc(h) + '</div><p class="say" style="margin-top:7px">' + say + '</p></div><div class="in" style="margin-top:26px"><div class="left">' + left.map(([k, w0, m]) => '<div><i style="background:var(--' + k + ')"></i><h3>' + w0 + '</h3><span>' + hm0(m) + '</span><b>' + esc(durNum(m - c)) + '</b></div>').join('') + '</div></div>' + U.bar(U.btn('Close', 'close') + (pl ? U.gold('Get ready', 'outing', { p: pl.id }, { i: 'bag' }) : fitN ? U.gold('See ' + (fitN === 1 ? 'the one that fits' : 'the ' + nw(fitN) + ' that fit'), 'onefits', { d }) : U.gold('See tomorrow', 'wday', { d: t + 1 }))) + '</div>';
};

// ---------- PLAN A DAY (3.8; it was Plan my Saturday): the week on its hill, then one proposal for the day picked, and one thing to change ----------
// 3.13 ("make them better", 29 Dec): the same seven days as Home's, with her shifts under them, so her days off are the first thing it says,
// and it opens on one. What's wrong with a proposal is a tap (Closer, Indoors, Shorter, After the nap), not a setting. A day with nothing
// that fits says so, and offers the next one that has something
const dayTitle = d => (d === today() ? 'Today' : d === today() + 1 ? 'Tomorrow' : wdLong(d));
const mysatView = () => {
  const t = today(); let d = S.wkplan?.d ?? S.wkday; if (d == null || d < t || d > t + 6) d = dayFirst(); planDayOf(d);
  const o = S.wkplan, e = S.ci?.energy ?? 'ok', pl = plansOn(d), wd = D.partsOf(d).weekday, sat = wd === 0 ? d - 1 : d, wk = (wd === 6 || wd === 0) && sat >= t && weekendOf(sat).s === 'open', named = d === t ? 'today' : d === t + 1 ? 'tomorrow' : wdLong(d), W1 = S.want ?? {}, wants = WANTS.filter(([k]) => W1[k]).length + (e === 'ok' ? 0 : 1);
  const days = homeWeek(t), side = onSide() && splitNow(), her = herWeekSay(days.map(x => x.d));
  const strip = '<div class="in">' + (her ? '<p class="wks">' + (days.some(x => dayOff(x.d)) ? '<span class="hs">' + ic('home') + '</span>' : '') + '<span>' + her + '</span></p>' : '') + homeHill(days, d, { act: 'wkday' }) + '</div>', name = '<div class="in" style="padding-top:calc(var(--safe-t) + 64px)"><h1>Plan a day</h1></div>';
  // each of these is a switch: what the next idea has to be. Easier and A day trip are the week's energy (the check-in's question)
  const change = '<div class="in" style="margin-top:26px"><p class="lab">Change one thing</p>' + U.chs([...WANTS.filter(([k]) => (k !== 'nap' || little()) && (k !== 'near' || Object.keys(GEO).length)).map(([k, w]) => U.ch(w, 'wkwant', { v: k }, { on: !!W1[k] })), U.ch('Easier', 'cienergy', { v: e === 'low' ? 'ok' : 'low' }, { on: e === 'low' }), U.ch('A day trip', 'cienergy', { v: e === 'good' ? 'ok' : 'good' }, { on: e === 'good' })]) + '</div>';
  const keep = '<div class="in" style="margin-top:22px">' + U.btn(wk ? 'Keep the weekend empty' : 'Keep ' + named + ' empty', 'wkrest', { d }, { i: 'moon', c: 'full' }) + '</div>';   // an open weekend rests whole, as before; any other day, that day (wkrest, shell.js)
  const put = (main, more, art, bar = '') => U.page([side ? name + main : name + strip + main, (side ? strip : '') + more], { art, cls: bar ? 'barred' : '', bar }).replace(/^(<div class="pg[^>]*>)/, '$1' + U.top([U.help()], { l: 'x', bare: true })), words = (h, say, k = dayTitle(d)) => '<div class="in" id="wkp" style="margin-top:24px"><div class="k">' + esc(k) + '</div><div class="big" style="margin-top:4px">' + esc(h) + '</div>' + (say ? '<p class="say" style="margin-top:7px">' + say + '</p>' : '') + '</div>';
  if (o.none) {   // nothing to pick that day, and why
    const art = skyArt('day', 'partly');
    if (pl.length) return put(words('It’s planned', U.Y('Nothing more to decide.')), '<div class="in" style="margin-top:24px">' + U.rows(pl.map(p => { const s = srcOf(p); return U.row(esc(p.title), esc((p.start >= 0 ? cap(hmS(p.start)) : 'Any time') + (p.maybe ? ', a maybe' : '')), { act: s.r ? 'open' : s.p ? 'wplace' : 'outing', d: { id: p.ref ?? '', d: p.day, p: p.id }, pic: U.pic(artOfPlan(p), '', { seed: p.id }) }); })) + '</div>', art);
    if (keptFree(d)) return put(words((wd === 6 || wd === 0) && S.rest[sat] ? 'A rest weekend' : 'Kept free', U.Y('On purpose.') + ' Nothing to plan, and nothing to pack.'), '<div class="in" style="margin-top:20px">' + U.btn('Plan something after all', 'wkfree', { d }, { c: 'full' }) + '</div>', art);
    const more = !!o.skip?.length, w1 = wants > 0 && !!dayPick(d, o.skip ?? [], 'ok'), nx = more || w1 ? null : dayNext(d), x = nx == null ? null : dayPick(nx), late = d === t && clock() + READY + 45 > SLOTS(d).at(-1)[1] - 45, nxw = nx === t ? 'today' : nx === t + 1 ? 'tomorrow' : wdLong(nx);
    const say = w1 ? esc('Without ' + (wants === 1 ? 'that' : 'those') + ', there’s one for ' + named + '.') : [more ? esc('That was every one for ' + named + '.') : late ? U.B('It’s late in the day for one.') : '', more ? '' : x ? esc('There’s one ' + (nx > t + 1 ? 'on ' : '') + nxw + ': ' + titleOf(x) + '.') : esc('No other day this week has one, either.')].filter(Boolean).join(' ');
    return put(words(w1 ? 'Nothing’s all of that' : more ? 'Nothing else fits' : 'Nothing fits', say), change + keep + '<div class="in" style="margin-top:22px">' + U.row('Look in Find', 'Everything that’s on', { act: 'allday', d: { d } }) + '</div>', art, w1 ? U.bar(U.gold(wants === 1 ? 'Take it off' : 'Take those off', 'wkclear', null, { i: 'x' })) : more ? U.bar(U.gold('Start over', 'wkday', { d }, { i: 'shuffle' })) : x ? U.bar(U.gold('Try ' + nxw, 'wkday', { d: nx }, { i: 'right' })) : '');
  }
  const v = visitOfPick(o), [k, a] = leaveSay(v), [ak] = pickArt(o), b = o.backup;
  const main = '<div class="deck solo" style="margin-top:20px"><button' + openOfPick(o) + ' aria-label="' + esc(titleOf(o) + ', its page') + '">' + U.pic(ak) + '</button></div>' + words(titleOf(o), U.c(k, a) + ' ' + esc(homeSay(v)), dayTitle(d) + (v.who === 'kid' ? ', for ' + (kidName() ? 'you and ' + kidName() : 'the two of you') : '')).replace('margin-top:24px', 'margin-top:16px') +
    '<p class="s in" style="margin-top:7px">' + esc(factsOf(v)) + (b ? ' If it rains, ' + U.a(esc(titleOf(b)), b.r ? 'open' : 'wplace', { id: b.key, d: o.day }) + ', indoors.' : '') + '</p>';
  return put(main, change + keep, ak, U.bar(U.btn('Another', 'wkmore', null, { i: 'shuffle' }) + U.gold('Plan ' + esc(d <= t + 1 ? named : wdLong(d)), 'wkok', null, { i: 'calplus' })));
};

// ---------- PANELS FROM HOME ----------
PANELS.who = ({ d }) => { const w = modeOf(d), work = isWork(d); return U.hd('Who’s going?') + U.rows([choice('The whole family', work ? esc('After ' + hmS(winOf(d)[0]) + ', once ' + herOr('she') + '’s home') : 'All of you', 'mode', { m: 'family' }, w === 'family' ? 'check' : 'users'), choice(esc(kidName() ? 'You and ' + kidName() : 'You and your little one'), esc(work ? 'While ' + herOr('she') + ' works' : 'Just the two of you'), 'mode', { m: 'kid' }, w === 'kid' ? 'check' : 'smile'), choice(esc(kidName() ? kidName() + '’s details' : 'Your little one’s details'), 'Name, birth month, nap and daycare', 'kidset', null)]); };
PANELS.planhow = ({ t: k, id, d, a, e }) => { const r = k === 'ev' ? find(id) : null, p = r ? null : ideaById(id), paired = !!(P?.ready && P.paired()), nm = askName() || herName() || 'her', big = (w, s, act, i, dd) => choice(w, s, act, { id, d, a, e, s: a, ...(dd ?? {}) }, i); return U.hd('Plan it, your way') + U.rows([big('Plan it', 'In your plans and on your calendar', r ? 'plan' : 'planidea', 'calplus'), big('Pencil it in', 'A maybe, until you both say yes', 'pencil', 'clock'), r && paired && !askOf(id) ? big('Ask ' + esc(nm), esc((/^her$/.test(nm) ? 'She' : nm) + ' answers yes, no or a message'), 'ask', 'chat') : '', r ? big('Calendar only', 'Not in your plans', 'addcal', 'calendar') : '', choice('Not for us', 'It never comes up again', 'notforus', r ? { id } : { p: id }, 'eyeoff')], 'tight'); };
PANELS.whours = ({ d }) => { return U.hd(esc(cap(hers()) + ' ' + D.sayDay(d, { weekday: 'long' })), S.wins[d] ? '<button' + U.act('wreset', { d }) + '>Reset</button>' : '') + '<p class="s" style="margin-top:-10px">Drag the ends to when all of you could go out.</p>' + winSlide(d) + '<div class="foot">' + U.btn(herName() ? esc(herName()) + '’s page' : 'Every work day', 'optpg', { k: 'her' }) + U.btn('Done', 'pnlx') + '</div>'; };
PANELS.write = ({ id }) => { const r = find(id); return U.hd('Write back') + '<p class="s" style="margin-top:-8px">' + esc(r ? r.title + ', ' + shortDay(r.day) + '.' : '') + '</p><label class="fld" style="margin-top:16px">' + ic('chat') + '<input id="askmsg" data-id="' + esc(id) + '" type="text" maxlength="300" placeholder="Write a message" enterkeyhint="send" autocomplete="off"></label><div class="foot">' + U.btn('Not now', 'pnlx') + U.gold('Send', 'asend', { id }, { i: 'send' }) + '</div>'; };

const HOME_ACTS = {   // nxanother: on its side (3.4) the deck isn't shown, so the page is drawn again with the next one
  nxanother: () => { const L = homePicks(), n = L.length; if (!n) return; const i = ((S.nextI ?? 0) + 1) % n, d = $('#deck'); if (!d || !d.offsetParent) { S.nextI = i; paint(); return; } deckTo(i); d.scrollTo({ left: deckLeft(i), behavior: still() ? 'auto' : 'smooth' }); },
  // a day, from anywhere: Home, for that day. Hopping from day to day is one step: Back returns to where it started
  wday: b => { const d = +b.dataset.d; if (S.pnl) closePnl(); if (!b.dataset.hop) remember(); if (S.dlead?.day !== d) S.dlead = null; S.sel = d <= today() ? null : d; S.nextI = 0; if (S.open || S.info || S.idea) { S.open = null; S.info = false; S.idea = null; S.fromIdea = null; SHEET.hidden = true; PANEL.innerHTML = ''; document.documentElement.classList.remove('locked'); } S.tab = 'today'; history.replaceState(null, '', '#today'); VIEW.innerHTML = ''; paint(); scrollTo(0, 0); },
  dial: b => { S.dialD = +b.dataset.d || today(); openPage('dial'); },
  onefits: b => { const d = +b.dataset.d; if (d === today()) { closeSheet(); go('today'); scrollTo(0, 0); } else ACTS.wday({ dataset: { d: String(d) } }); },
  // 3.8: Plan a day, on the day asked (d) or the next good one; a chip picks another, fresh (wkday); a day kept free, freed again (wkfree)
  mysat: b => { S.ci = { ...(S.ci ?? {}), step: 0, energy: S.ci?.energy ?? null }; const d = +b?.dataset?.d; S.wkplan = null; S.want = {}; planDayOf(d >= today() && d <= today() + 6 ? d : dayFirst()); openPage('mysat'); },
  wkday: b => { S.wkplan = null; planDayOf(+b.dataset.d); paintSheet(); },
  wkwant: b => { const k = b.dataset.v, d = S.wkplan?.d ?? S.wkday ?? today(); S.want = { ...S.want, [k]: !S.want?.[k] }; S.wkplan = null; planDayOf(d); paintSheet(); },
  wkclear: () => { const d = S.wkplan?.d ?? S.wkday ?? today(); S.want = {}; S.ci = { ...(S.ci ?? { step: 0 }), energy: 'ok' }; S.wkplan = null; planDayOf(d); paintSheet(); },
  wkfree: b => { ACTS.ounfree(b); S.wkplan = null; planDayOf(+b.dataset.d); paintSheet(); },
  who: b => openPnl('who', { d: +b.dataset.d }), mode: b => { const d = S.pnl?.d ?? S.sel ?? today(); S.mode = { d, m: b.dataset.m }; S.nextI = 0; closePnl(); paint(); },
  planhow: b => openPnl('planhow', { t: b.dataset.k, id: b.dataset.id, d: +b.dataset.d, a: +b.dataset.a, e: +b.dataset.e }),
  whours: b => openPnl('whours', { d: +b.dataset.d }), writeback: b => { openPnl('write', { id: b.dataset.id }); setTimeout(() => $('#askmsg')?.focus(), 260); }, pnlx: () => closePnl(),
  hlist: b => { S.hl = { k: b.dataset.k, d: +b.dataset.d }; openPage('hlist'); },
  allday: b => { S.fsort = 'day'; S.when = 'day'; S.wday = +b.dataset.d; resetFind(); go2('explore'); }, allweek: () => { S.fsort = 'day'; S.when = 'week'; resetFind(); go2('explore'); },
  openplaces: b => { S.iday = +b.dataset.d; S.iflags = new Set(); S.isort = 'near'; go2('ideas'); },
  nightx: () => { S.nightx = today(); paint(); scrollTo(0, 0); },
  hrkeep: b => { const pl = S.plans[b.dataset.p]; if (!pl) return; const k = rateKey(pl), n = S.hrate?.id === pl.id ? S.hrate.n : 8; S.rate = { id: pl.id, score: n, kid: null, busy: null, again: null, taps: { ...(k ? S.taps[k] ?? {} : {}) }, note: k ? S.notes[k] ?? '' : '' }; rateSave(); S.rate = null; S.hrate = null; toast('Kept. The picks learn from it'); paint(); },
};
// to another tab, with the page you left kept for Back
const go2 = tab => { if (S.pnl) closePnl(); remember(); if (S.open || S.info || S.idea) { S.open = null; S.info = false; S.idea = null; S.fromIdea = null; SHEET.hidden = true; PANEL.innerHTML = ''; document.documentElement.classList.remove('locked'); } if (S.tab === tab) { VIEW.innerHTML = ''; paint(); scrollTo(0, 0); } else go(tab); };
