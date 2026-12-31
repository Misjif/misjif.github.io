'use strict';
// Lexington Family Events 3.13: THE LOW-ENERGY DAY, and a day kept empty. Asked for 29 Dec: "I do want to keep the "low energy" functionality,
// so improve on it and what it does ... The functionality behind it should be improved upon big time". It was two outings and "Stay in", then
// it stopped, and its "easy" never looked at the drive or at how much chasing there'd be. Now Home itself turns into a shorter day: how long
// until help comes, one easy thing for right now that says what YOU would be doing, the rest of the day in three lines, and a text ready to
// send. Nothing has to be answered: it starts at Stay in, and slides up (One easy outing) or down (Bare minimum). Until tomorrow the app
// reminds only of a plan that's kept. "Pull the trigger on all of it": the two other ways it was drawn are choices in Settings, Look: one idea
// at a time, and only a countdown. They all sit in Home, whichever of its four layouts it has. Words here: kind and plain, never a score,
// never guilt, and nothing about screens.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).

const LOWSTYLES = [['day', 'A shorter day', 'How long until help, one idea, and a text ready'], ['ideas', 'One at a time', 'Three easy ideas, then it stops'], ['count', 'A countdown', 'Only how long is left']];
const lowStyle = () => (LOWSTYLES.some(([k]) => k === S.prefs.lowstyle) ? S.prefs.lowstyle : 'day');
const LOWLEVS = [['out', 'One easy outing'], ['in', 'Stay in'], ['min', 'Bare minimum']];
// today's: lev, how much; i, which idea; go, the one being done; keep, a plan already decided on; ask, the countdown's one idea asked for. Fresh each low day
const lowNow = () => { if (S.lowd?.d !== today()) S.lowd = { d: today(), lev: 'in', i: 0, go: null, keep: null, ask: false }; return S.lowd; };
S.lowd = store.get('lowd', null);
const lowKeep = o => { Object.assign(lowNow(), o); store.set('lowd', S.lowd); };

// ---------- THINGS TO DO AT HOME, by age. you: what the grown-up does. When you're lying down, it's something that's fine with a tired
// grown-up beside them: nothing small, nothing hot, no water, nothing to climb onto, no food ----------
// [id, its name, the rest, you, painting, from and to in months, when: 'eve' for the last two hours before bed, 'day' for before it]
const HOMEIDEAS = [
  ['books', 'A pile of books on the floor', 'Let them pick, even if it’s the same one five times.', 'lying', 'storytime', 6, 72],
  ['songs', 'Their songs, on repeat', 'Pick three they know. You only have to clap.', 'sitting', 'shows', 0, 60],
  ['basket', 'A basket to empty', 'Socks, soft toys, a hat. They fill it and dump it.', 'sitting', 'shop', 9, 30],
  ['window', 'The window', 'Cars, birds, a dog. Say what you see.', 'sitting', 'park', 3, 60, 'day'],
  ['cushions', 'Couch cushions on the floor', 'All of them, flat. You’re the hill they crawl over.', 'lying', 'moving', 12, 48, 'day'],
  ['call', 'Call somebody who loves them', 'On speaker. Ten minutes go by themselves.', 'sitting', 'family', 9, 72],
  ['laundry', 'The clean laundry', 'They pull it all out. Nobody’s folding today.', 'lying', 'shop', 12, 36],
  ['peekaboo', 'Peekaboo with a blanket', 'You’re already under it.', 'lying', 'storytime', 12, 30],
  ['tent', 'A blanket over the coffee table', 'It’s a tent. You’re the one camping in it.', 'lying', 'trip', 18, 72],
  ['patient', 'You’re the patient', 'Lie still. The doctor will see you now.', 'lying', 'make', 24, 72],
  ['parade', 'A parade of soft toys', 'They bring them one at a time, and you say hello to each.', 'lying', 'family', 12, 60],
  ['blocks', 'Big soft blocks', 'You stack them, they knock them down. That’s the whole game.', 'sitting', 'play', 9, 36],
  ['box', 'An empty cardboard box', 'In, out, in, out.', 'sitting', 'train', 12, 60, 'day'],
  ['ball', 'Roll a big soft ball', 'Back and forth, legs out on the floor.', 'sitting', 'moving', 9, 48],
  ['cups', 'Which cup is it under?', 'Three big cups, and one soft toy that’s too big to swallow.', 'sitting', 'party', 10, 36],
  ['copy', 'Copy everything they do', 'They pat the floor, you pat the floor.', 'lying', 'moving', 12, 48],
  ['photos', 'Photos of people they know', 'A printed album, or the ones on the fridge. Name everybody.', 'sitting', 'museum', 9, 72],
  ['judge', 'You’re the judge', 'Three songs. They dance, you clap for all of them.', 'sitting', 'shows', 18, 72, 'day'],
  ['bus', 'The couch is a bus', 'You’re the passenger. Ask where it goes.', 'sitting', 'drive', 24, 72],
  ['whisper', 'The whispering game', 'The whole house is a secret.', 'lying', 'trip', 30, 72],
  ['paper', 'Paper taped to the floor', 'And a few big crayons.', 'sitting', 'make', 30, 72, 'day'],
  ['movie', 'A movie under a blanket', 'One they’ve seen. Nobody has to follow it.', 'lying', 'shows', 30, 72],
  ['cuddle', 'Just a cuddle', 'Nothing else has to happen.', 'sitting', 'family', 0, 72],
  ['slow', 'Slow music, lights down', 'The same songs as every night.', 'sitting', 'storytime', 0, 72, 'eve'],
  ['shadows', 'Shadows on the wall', 'One lamp and two hands. Start with a bird.', 'sitting', 'nature', 12, 72, 'eve'],
  ['early', 'Pajamas, a little early', 'One book after that, and it’s nearly done.', 'sitting', 'storytime', 6, 72, 'eve'],
].map(([id, n, say, you, art, a, b, when = '']) => ({ id, n, say, you, art, a, b, when }));
// while they sleep, it's about you
const NAPIDEAS = [['rest', 'Lie down, too', 'The dishes will still be there.', 'lying', 'storytime'], ['warm', 'Something warm to drink', 'Sitting down, all the way to the bottom of the cup.', 'sitting', 'family'], ['nothing', 'Nothing at all', 'Ten quiet minutes. That’s the whole idea.', 'sitting', 'nature']].map(([id, n, say, you, art]) => ({ id, n, say, you, art }));
const asleepNow = () => { const [a, b] = NAP(today()), c = clock(); return little() && c >= a && c < b; };
// the ones for today: their age (when it isn't in the app, only what suits every toddler), the time of day, and a different first one each day
const homeIdeas = () => {
  if (asleepNow()) return NAPIDEAS;
  const m = monthsOld(today()), eve = clock() >= BED() - 120, L = HOMEIDEAS.filter(o => (m == null ? o.a <= 18 && o.b >= 36 : m >= o.a && m < o.b) && (!o.when || (o.when === 'eve') === eve));
  const first = L.filter(o => (eve ? o.when === 'eve' : o.you === 'lying')), rest = L.filter(o => !first.includes(o)), n = today(), turn = X => X.map((_, i) => X[(i + n) % X.length]), A1 = turn(first), B1 = turn(rest), out = []; while (A1.length || B1.length) { if (A1.length) out.push(A1.shift()); if (B1.length) out.push(B1.shift()); }
  return out;
};
const youSay = o => 'You: ' + (o.you === 'lying' ? 'lying down.' : 'sitting down.');

// ---------- AN EASY OUTING. Easy is close (a quarter of an hour, or 20 minutes when nothing's closer), nothing to book, not crowded, and not
// something you'd run after them at. In 3.12 the first "easy" one could be a walk 20 minutes away ----------
const easyOuts = () => {
  const L = dayRank(today(), 'low', true).out.map(o => ({ o, v: visitOfPick(o) }));
  const near = L.filter(x => x.v.dr <= 15); return (near.length ? near : L).sort((a, b) => a.v.dr - b.v.dr || b.o.s - a.o.s).slice(0, 5).map(x => x.o);
};
// a drive while they sleep: nobody has to get out
const napDrive = () => { const t = today(), [n0] = NAP(t), lv = n0 - 10; return little() && carNap() && clock() < lv ? lv : null; };

// ---------- HOW LONG: when help comes, else the nap, else bedtime ----------
const helpAt = () => { const t = today(); if (WEB || !isWork(t)) return null; const h = Math.max(winOf(t)[0], shiftOf(t)[1]); return clock() < h && h < BED() ? h : null; };   // one that ends after bedtime isn't help today
const atHome = () => { const t = today(); return !WEB && knownWork() && (isWork(t) ? clock() >= Math.max(winOf(t)[0], shiftOf(t)[1]) : dayOff(t)); };   // she's home by now, or off
const lowWords = lev => {
  const t = today(), c = clock(), bed = BED(), [n0, n1] = little() ? NAP(t) : [0, 0], h = helpAt(), nm = theirNm(), asleep = c >= n0 && c < n1, off = dayOff(t);
  if (c >= bed) return ['That’s the day', 'You made it. Tomorrow starts fresh.'];
  if (lev === 'min') return [c < n0 ? 'Food, the nap, bed' : 'Food, then bed', 'That’s the whole list today. It counts.'];
  if (lev === 'out') return S.plans[lowNow().keep] ? ['One easy thing', 'It’s planned. Nothing more to decide.'] : easyOuts().length ? ['One easy thing', 'Close by, with nothing to book.'] : napDrive() ? ['A drive, maybe', 'Nobody has to get out.'] : ['Not today, and that’s fine', 'Staying in is still a day.'];
  if (h != null) return ['Just until ' + hmB(h), asleep ? 'They’re asleep. You can rest, too.' : c < n0 && n0 < h ? 'The nap comes first, then ' + nm + '’s home.' : nm + '’s home in ' + durSay(h - c) + '.'];
  const with1 = atHome() ? nm + '’s ' + (off ? 'off' : 'home') + ', so it isn’t all on you.' : '';
  if (bed - c <= 150) return [cap(durSay(bed - c)) + ' to bedtime', with1 || 'Nearly there.'];
  if (c < n0) return ['Just until the nap', with1 || 'It’s at ' + hmB(n0) + ', and bedtime’s at ' + hmB(bed) + '.'];
  return ['Just until ' + hmB(bed), with1 || (asleep ? 'They’re asleep. You can rest, too.' : 'Then it’s bedtime.')];
};
// asking for help is the best thing to do on a low day, and the hardest to write. The words are ready; a tap opens the phone's own share
// screen with them in it, and nothing goes anywhere unless he sends it
const askWords = lev => { const h = helpAt(); return h == null ? 'Low day. Could you take the next hour?' : lev === 'min' ? 'Running on empty. Can you take over at ' + hmB(h) + '?' : 'Low day here. Could you bring dinner?'; };
const askRow = lev => (WEB ? '' : '<div class="in" style="margin-top:22px"><button class="bx bxa"' + U.act('lowask') + ' aria-label="' + esc('Text ' + (herName() || 'her') + ': ' + askWords(lev) + ' It opens your share screen, and nothing is sent until you send it') + '">' + ic('chat') + '<div><h3>Text ' + esc(herName() || 'her') + '</h3><p>“' + esc(askWords(lev)) + '”</p></div>' + ic('right') + '</button></div>');

// ---------- WHAT'S ALREADY PLANNED: keep it, or move it with one tap. After 5 PM, tomorrow's ----------
const lowPlan = () => { const t = today(), c = clock(), of = d => plansOn(d).find(p => !p.maybe && !p.st?.done && !p.left && (d > t || (p.start >= 0 ? endOf(p) > c : true))); return of(t) ?? (c >= 1020 ? of(t + 1) : null) ?? null; };
// where it could go: an event only to another of its own dates; a place to the next open day it works on;
// one with tickets saved isn't moved with a tap (they may be for that date)
const lowMoveTo = pl => { if (TIXON && tixOf(pl.id).length) return null; const t = today(), r = srcOf(pl).r, p = srcOf(pl).p; if (r) { const o = moveDays(pl).find(o => o.day > pl.day && o.day <= t + 14); return o ? { day: o.day, id: o.id } : null; } if (p) for (let d = Math.max(t, pl.day) + 1; d <= t + 7; d++) { if (!dayOpen(d)) continue; const sl = placeDay(p, d, modeOf(d) === 'kid'); if (sl) return { day: d, s: sl[0], e: sl[1] }; } return null; };
const lowPlanCard = () => {
  const pl = lowPlan(), d = lowNow(); if (!pl) return ''; const t = today(), when0 = (pl.day === t ? 'Today' : 'Tomorrow') + (pl.start >= 0 ? ', still at ' + hmS(pl.start) : ', any time'), kept = d.keep === pl.id, to = kept ? null : lowMoveTo(pl);
  return '<div class="in" style="margin-top:22px"><div class="bx" id="lowpl"><p>' + esc(when0) + '</p><h3>' + esc(pl.title) + '</h3>' + (kept ? '<p style="margin-top:2px">' + U.Y('Keeping it.') + (pl.start < 0 ? '' : leaveAt(pl) == null ? ' ' + cap(hmS(pl.start)) + '.' : ' Leave at ' + hmS(leaveAt(pl)) + '.') + ' ' + U.a('Get ready', 'outing', { p: pl.id }) + '</p>' : '<div class="hrow" style="margin-top:12px">' + U.sm('Keep it', 'lowkeep', { p: pl.id }) + (to ? U.sm('Move it to ' + esc(to.day === t + 1 ? 'tomorrow' : to.day < t + 7 ? wdLong(to.day) : monDay(to.day)), 'lowmove', { p: pl.id, d: to.day, id: to.id ?? '', s: to.s ?? '', e: to.e ?? '' }, { c: 'w1' }) : offOk(pl) ? U.sm('Not today', 'lowdrop', { p: pl.id }, { c: 'w1' }) : '') + '</div>') + '</div></div>';
};

// ---------- THE REST OF THE DAY, in a few lines ----------
const lowLine = lev => {
  const t = today(), c = clock(), bed = BED(), [n0, n1] = NAP(t), kid = little(), h = helpAt(), L = [], nd = lev === 'out' ? napDrive() : null, min = lev === 'min';
  if (min && c < 1020) L.push({ at: c, t: 'Now', i: 'ring', h: 'Something to eat', p: 'Whatever’s easiest.' });
  if (nd) L.push({ at: nd, t: 'Or', i: 'car', h: 'A drive for the nap', p: 'Leave at ' + esc(hmS(nd)) + '. Nobody has to get out.' });
  else if (kid && c < n1) L.push({ at: Math.max(n0, c + 1), ...U.nap(c >= n0 ? c : n0, n1, false, t), ...(c >= n0 ? { t: 'Now' } : {}), p: min ? 'Lie down too. The rest can wait.' : lowPlan()?.day === t ? 'Rest too.' : 'Rest too. No reminders today.' });
  if (h != null) L.push({ at: h, t: hm0(h), i: 'users', h: esc(theirNm()) + '’s home', p: min ? 'You can hand over here.' : lev === 'in' ? 'Ask for an hour off, if you can.' : '' });
  if (min && c < bed - 30) { const r = live().find(r => r.deal && !r.town && r.day === t && /eat/i.test(r.title)); L.push({ at: Math.max(1050, c + 1), t: 'Dinner', i: 'tag', h: 'Somebody else cooks', p: r ? 'Kids eat free at a few places today.' : 'Takeout, toast or leftovers all count.', open: r ? ['open', { id: r.id }] : null, label: 'Kids eat free' }); }
  if (kid && c < bed) L.push({ at: 1500, ...U.bedtime(bed) }); L.sort((a, b) => a.at - b.at); return endLast(L);
};

// ---------- THE PAGE ----------
const lowTop = () => '<div class="in lowt"><p class="k sb"><span class="k">' + ic('batt') + 'Low energy, just for today</span>' + U.a('Turn off', 'lowday') + '</p></div>';
const lowCard = (small, h, p, art, btns) => '<div class="in" style="margin-top:16px"><div class="bx bxi1" id="lowi"><span class="pcw">' + U.pic(art) + '</span><p>' + esc(small) + '</p><h3 class="lh">' + esc(h) + '</h3><p>' + esc(p) + '</p><div class="hrow" style="margin-top:14px">' + btns + '</div></div></div>';
const homeCard = d => { const L = homeIdeas(); if (!L.length) return ''; const o = L[d.i % L.length], on = d.go === o.id; return lowCard((on ? 'That’s enough for now. ' : 'Something for right now. ') + youSay(o), o.n, o.say, o.art, U.btn(on ? 'Something else' : 'Another', 'lownext', null, { i: 'shuffle' }) + (on ? '' : U.gold('We’re doing it', 'lowgo', { id: o.id }, { i: 'check' }))); };
const outCard = d => {
  if (d.keep && S.plans[d.keep]) return ''; const L = easyOuts(); if (!L.length) return '<div class="in" style="margin-top:18px"><div class="bx" id="lowi"><h3>Nothing’s close and easy enough right now</h3><p style="margin-top:2px">' + (napDrive() ? 'A drive for the nap counts as an outing.' : 'Staying in counts, too.') + '</p></div></div>';
  const o = L[d.i % L.length], v = visitOfPick(o); return lowCard(cap(awaySay(v.dr)) + '. You: sitting down.', titleOf(o), (o.r && o.r.start >= 0 ? 'It’s at ' + hmN(v.s) + '. ' : '') + leaveSay(v)[1] + ' ' + (o.p ? 'Stay as long as it’s easy.' : homeSay(v)), pickArt(o)[0], (L.length > 1 ? U.btn('Another', 'lownext', null, { i: 'shuffle' }) : '') + U.gold('Let’s go', 'lowout', { id: o.key, k: o.r ? 'ev' : 'idea', d: o.day, a: v.s, e: v.e }, { i: 'go' }));
};
const lowSeg = d => '<div class="in" style="margin-top:16px">' + U.seg(LOWLEVS, d.lev, 'lowlev', { label: 'How much today' }) + '</div>';
const lowDay = d => {
  const [h, say] = lowWords(d.lev), done = clock() >= BED(), pc = lowPlanCard(), side = onSide(), card = done || d.lev === 'min' ? '' : d.lev === 'out' ? outCard(d) : homeCard(d);
  return ['<div class="in" style="margin-top:4px"><div class="big">' + esc(h) + '</div><p class="say" style="margin-top:4px">' + esc(say) + '</p></div>' + (done ? '' : lowSeg(d)) + (side ? '' : card),
    (side ? card : '') + U.line(lowLine(d.lev), 'margin-top:24px') + pc + (done ? '' : askRow(d.lev)) + (d.lev === 'min' ? '<p class="s in" style="margin-top:20px;text-align:center">No ideas and no reminders until tomorrow.</p>' : '')];
};
// one at a time: three, and then it stops
const lowIdeas = d => {
  const L = homeIdeas().slice(0, 3); if (d.i >= L.length) return ['<div class="in" style="margin-top:18px"><h1>That’s all three</h1><p class="say" style="margin-top:8px">Nothing more to look through. Resting counts.</p><div class="hrow" style="margin-top:20px">' + U.btn('Start over', 'lowagain', null, { i: 'shuffle' }) + '</div></div>', lowPlanCard() + askRow('in')];
  const o = L[d.i], on = d.go === o.id; return ['<div class="in" style="margin-top:16px"><div class="k sb"><span>' + esc((on ? 'That’s enough for now. ' : cap(nw(d.i + 1)) + ' of ' + nw(L.length) + '. ') + youSay(o)) + '</span>' + U.dots(L.length, d.i) + '</div><h1 style="margin-top:6px">' + esc(o.n) + '</h1><p class="say" style="margin-top:8px">' + esc(o.say) + '</p><div class="hrow" style="margin-top:20px">' + U.btn(on ? 'Something else' : 'Not that', 'lownext', null, { i: on ? 'shuffle' : 'x' }) + (on ? '' : U.gold('We’re doing it', 'lowgo', { id: o.id }, { i: 'check' })) + '</div><p class="s" style="margin-top:16px;text-align:center">After three, it stops.</p></div>', lowPlanCard() + askRow('in')];
};
// only how long: the day as a dial, closed around what's left until help
const lowCount = (d, w) => {
  const t = today(), c = clock(), h = helpAt(), bed = BED(), [n0, n1] = little() ? NAP(t) : [0, 0], nap = h == null && c < n0, to = h ?? (nap ? n0 : c < bed ? bed : null), g = groundOf(t), dk = sunSet(t);
  const inner = Df => { const g0 = skyGeo(Df + 60, Df + 59); return '<img src="sky/' + skyFile(w.phase, w.kind) + '.webp" alt="" style="left:' + f1(g0.x - 30) + 'px;top:' + f1(g0.y + 6) + 'px;width:' + f1(g0.w) + 'px;height:' + f1(g0.h) + 'px">'; };
  const say = to == null ? 'Tomorrow starts fresh.' : nap ? (atHome() ? theirNm() + '’s ' + (dayOff(t) ? 'off' : 'home') + ', so it isn’t all on you.' : 'Then you can rest, too.') : c < n0 ? 'The nap’s in ' + durSay(n0 - c) + '.' : c < n1 ? 'They’re asleep. You can rest, too.' : h != null ? 'Then it isn’t all on you.' : 'Nearly there.';
  const fine = '<div class="in" style="text-align:center;margin-top:6px"><div class="big">' + (to == null ? 'That’s the day' : 'You’re doing fine') + '</div><p class="say" style="margin-top:4px">' + esc(say) + '</p></div>';   // on its side the dial has the left column to itself
  return [dial({ inner, at: c, S: g.S, dark: dk, big: esc(to == null ? 'Done' : durNum(to - c)), small: esc(to == null ? 'for today' : 'until ' + (h != null ? theirNm() + '’s home' : nap ? 'the nap' : 'bedtime')) }) + (onSide() ? '' : fine),
    (onSide() ? lowTop() + fine : '') + (d.ask ? homeCard(d) : to == null ? '' : '<div class="in" style="margin-top:22px">' + U.btn('Give me one easy idea', 'lowidea', null, { i: 'sparkle', c: 'full' }) + '</div>') + lowPlanCard() + (to == null ? '' : askRow('in'))];
};
const lowView = sky => {
  const d = lowNow(), k = lowStyle(), w = skyNow(today()), t = today(); let top = '', body;
  if (k === 'ideas') { const L = homeIdeas(), o = L[Math.min(d.i, 2)], g = groundOf(t), H = sideH(Math.min(gW() < 400 ? 300 : 400, Math.round(innerHeight * .42)), 290); body = lowIdeas(d); top = o && d.i < 3 ? ground({ H, inner: sceneOf(o.art, H), S: g.S, marks: g.marks, dark: g.dark, at: g.at, veil: 'ev', head: U.top([U.help(), U.rb('users', 'info', null, 'Settings')]) }) : sky.html; }
  else if (k === 'count') { body = lowCount(d, w); top = '<div style="height:' + (onSide() ? '8px' : 'calc(var(--safe-t) + 60px)') + '"></div>' + U.top([U.help(), U.rb('users', 'info', null, 'Settings')], { bare: true }); }
  else { body = lowDay(d); top = sky.html; }
  const a = P?.ready && P.paired() ? asksAll().find(a => askNew(a) && a.by !== P.me().id && a.state === 'asked') : null, ask = a ? '<div class="in" style="margin-top:22px">' + U.row(esc((askName() || 'She') + ' asked about ' + a.ev.title), 'Any time today is fine', { act: 'open', d: { id: a.ev.id }, i: 'chat' }) + '</div>' : '';
  return U.page([top + (k === 'count' && onSide() ? '' : lowTop()) + body[0], '<div class="lowb">' + body[1] + ask + '</div>'], { art: sky.art });
};

// ---------- A DAY KEPT EMPTY. "The "plan a day" and "keep today empty" can stay, just make them better": it only changed its own button, and
// Home went on offering things to leave for. Now Home really is empty: the sky, the shape of the day, and the way back ----------
const emptyToday = () => keptFree(today()) && !plansOn(today()).length;
const emptyView = sky => {
  const t = today(), c = clock(), [n0, n1] = NAP(t), h = helpAt(), bed = BED(), L = [];
  if (little() && c < n1) L.push({ at: n0, ...U.nap(c >= n0 ? c : n0, n1, false, t), ...(c >= n0 ? { t: 'Now' } : {}) }); if (h != null) L.push({ at: h, t: hm0(h), i: 'users', h: esc(theirNm()) + '’s home' }); if (little() && c < bed) L.push({ at: 1500, ...U.bedtime(bed) });
  return U.page([sky.html + '<div class="in" id="empty" style="margin-top:18px"><div class="big">Today’s empty, on purpose</div><p class="say" style="margin-top:5px">' + (dayOff(t) ? esc(theirNm()) + '’s off, too. ' : '') + 'Nothing to plan, and nothing to pack.</p></div>', U.line(endLast(L.sort((a, b) => a.at - b.at)), 'margin-top:26px') + '<div class="in" style="margin-top:26px"><div class="hrow">' + U.btn('Plan something after all', 'ounfree', { d: t }, { c: 'w1' }) + U.btn('Low energy', 'oneone', null, { i: 'batt' }) + '</div><p class="s" style="margin-top:16px;text-align:center">Picks and reminders are back tomorrow.</p></div>'], { art: sky.art });
};
// how tall its sky is: what the few lines under it leave over
const emptyH = () => { if (onSide()) return null; const z = textZoom(); return Math.max(284, Math.min(470, Math.round(innerHeight - 560 * Math.min(1.25, z)))); };

// quiet days: a low one, and one kept empty. Only leaving for a plan that's kept still interrupts (nudgesOf, plans.js)
const quietDay = d => (d === today() && lowOn()) || (keptFree(d) && !plansOn(d).length);

const lowPick = () => '<div class="opt" data-opt="lowstyle" id="lowstyle" style="margin-top:30px"><p class="lab">A low-energy day</p>' + U.seg(LOWSTYLES.map(([k, w]) => [k, w]), lowStyle(), 'lowstyle', { label: 'A low-energy day' }) + '<p class="s" style="margin-top:10px">' + esc(LOWSTYLES.find(([k]) => k === lowStyle())[2]) + '.</p></div>';

const lowOff = () => { S.low = 0; store.set('low', 0); S.nextI = 0; };
const LOW_ACTS = {
  // one tap, and nothing to answer: Home is a shorter day, off again by itself tomorrow
  oneone: () => { if (!lowOn()) { S.low = today(); store.set('low', S.low); S.lowd = null; lowKeep({}); } if (S.info || S.open || S.idea) closeSheet(); if (S.tab !== 'today') go('today'); S.sel = null; paint(); scrollTo(0, 0); },
  lowday: () => { if (lowOn()) { lowOff(); paint(); scrollTo(0, 0); toast('Everything’s back'); } else ACTS.oneone(); },
  lowlev: b => { lowKeep({ lev: b.dataset.v, i: 0, go: null }); paint(); },
  lownext: () => { lowKeep({ i: lowNow().i + 1, go: null }); paint(); }, lowagain: () => { lowKeep({ i: 0, go: null }); paint(); },
  lowgo: b => { lowKeep({ go: b.dataset.id }); paint(); }, lowidea: () => { lowKeep({ ask: true }); paint(); },
  // an easy outing, decided: in the plans and kept, so the page doesn't ask about it again
  lowout: b => { const { k, id, d } = b.dataset; const pid = planIdOf(k, id, +d); (k === 'ev' ? ACTS.plan : ACTS.planidea)({ dataset: { id, d, a: b.dataset.a, e: b.dataset.e } }); if (S.plans[pid]) lowKeep({ keep: pid }); paint(); },
  lowkeep: b => { lowKeep({ keep: b.dataset.p }); paint(); },
  lowdrop: b => { rsvpSet(b.dataset.p, 'no'); },
  lowmove: b => { const { p, d, id, s, e } = b.dataset, pl = S.plans[p]; if (!pl) return; if (id) { ACTS.move({ dataset: { p, id } }); return; } const o = srcOf(pl).p; if (!o) return; const np = planOfPlace(o, +d, +s, +e), was = { ...pl }; callOff(p, true); addPlan(np); toast('Moved to ' + inDay(+d), 'Undo', () => { planBack(np.id); addPlan(was); paint(); }); paint(); },
  lowask: () => shareOut('', askWords(lowStyle() === 'day' ? lowNow().lev : 'in')),
  lowstyle: b => { S.prefs.lowstyle = b.dataset.v; optLog('lowstyle'); store.set('prefs', S.prefs); lowKeep({ i: 0, go: null, ask: false }); paint(); },
};
