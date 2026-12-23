'use strict';
// Lexington Family Events 2.0: Ideas: places to go any day.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (core.js first, shell.js last).
// IDEAS: places to go any day. Their hours, the weather, a crowd estimate, and today's best three
const ideaById = id => IDS.LIST.find(p => p.id === id) ?? null;
const ideaDays = () => { const t = today(), out = [t, t + 1]; for (let d = t + 2; d <= t + 7 && out.length < 4; d++) { const wd = D.partsOf(d).weekday; if (wd === 0 || wd === 6) out.push(d); } return out; };
// from 5:30 PM most places have closed, so the tab starts on tomorrow (Today is still a tap away)
const ideaDay = () => { const t = today(); return S.iday != null && S.iday >= t && S.iday <= t + 7 ? S.iday : clock() >= 1050 ? t + 1 : t; };
const kStyle = k => '--kd:' + k.deep + ';--ke:' + k.end + ';--kl:' + k.light;
const statusWords = (p, day) => {
  const t = today(), st = IDS.statusOf(p, day, day === t ? clock() : null, S.wx);
  const nx = () => { const n = IDS.nextOpen(p, day, S.wx); return n ? ' · opens ' + (n.d === t + 1 ? 'tomorrow' : D.sayDay(n.d, { weekday: 'short' })) + (n.a != null ? ' ' + D.hm(n.a) : '') : ''; };
  if (st.k === 'open') return { k: 'open', t: day === t ? (st.dusk ? 'Open till dusk, ' + D.hm(st.b) : 'Open now · till ' + D.hm(st.b)) : st.dusk ? 'Open dawn to dusk' : 'Open ' + D.span(st.a, st.b) };
  if (st.k === 'later') return { k: 'later', t: 'Opens at ' + D.hm(st.a) + ' · till ' + D.hm(st.b) };
  if (st.k === 'done') return { k: 'shut', t: 'Closed for today' + nx() };
  if (st.k === 'shut') return { k: 'shut', t: (st.holiday ? 'Closed for the holiday' : day === t ? 'Closed today' : 'Closed ' + D.sayDay(day, { weekday: 'long' })) + nx() };
  if (st.k === 'season') return { k: 'shut', t: st.note || 'Closed for the season' };
  if (st.k === 'daily') return { k: 'open', t: 'Open every day · hours vary' };
  return { k: 'unk', t: st.note || 'Check hours before you go' };
};
const icrowds = new Map();
const ideaCrowd = (p, day) => {
  const key = p.id + '|' + day + '|' + (day === today() ? Math.floor(clock() / 30) : 0); if (icrowds.has(key)) return icrowds.get(key);
  const min = day === today() ? clock() : 660, st = IDS.statusOf(p, day, min, S.wx), c = ['shut', 'season', 'done'].includes(st.k) ? null : IDS.crowdOf(p, day, st.k === 'later' ? st.a + 30 : min, S.wx);
  icrowds.set(key, c); return c;
};
const ioWord = p => (p.io === 'in' ? 'Indoors' : p.io === 'out' ? 'Outdoors' : 'In and out');
const ideaCard = (p, day) => {
  const sw = statusWords(p, day), c = ideaCrowd(p, day), on = !!S.ideas[p.id], tags = [];
  tags.push(p.cost === 0 ? '<span class="tag free">Free</span>' : '<span class="tag">' + (p.cost === 1 ? '$' : '$$') + '</span>');
  tags.push(p.drive ? '<span class="tag">' + ic('car') + esc(p.drive.replace(/^About /, '')) + '</span>' : '<span class="tag">' + ic(p.io === 'in' ? 'house' : 'tree') + ioWord(p) + '</span>');
  tags.push(actTag(...(p.act ?? [2, 'On your feet'])));
  if (c) tags.push('<span class="tag c' + c.level + '">' + meter() + esc(c.word) + (day === today() && sw.k === 'open' ? ' now' : '') + '</span>');
  return '<article class="ev idea' + (sw.k === 'shut' ? ' dim' : '') + '" style="' + kStyle(p.cat) + '"><button class="ev-hit" data-act="idea" data-id="' + p.id + '" aria-label="' + esc(p.n + ', ' + p.area + ', ' + sw.t + (c ? ', ' + c.word.toLowerCase() + ' crowd likely' : '')) + '"></button>' +
    '<div class="badge">' + ic(p.cat.icon) + '</div><div class="body"><div class="t">' + esc(p.n) + '</div><div class="m">' + esc(p.area) + '</div><div class="st ' + sw.k + '"><i class="dot"></i>' + esc(sw.t) + '</div>' + (little() && p.hard ? hardLine(p.hard) : '') + '<div class="tags">' + tags.join('') + '</div></div>' +
    '<button class="star' + (on ? ' on' : '') + '" data-act="isave" data-id="' + p.id + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Saved: ' : 'Save ') + esc(p.n) + '">' + ic('star') + '</button></article>';
};
const whyOf = (o, w, day) => {
  const t = today(), k = o.why[0], wet = w?.story?.wet ? D.WET[D.wetOf(D.wxDay(S.wx, day)?.hours?.[Math.max(0, w.story.from)]?.code ?? 61) ?? 'r'] ?? 'Rain' : 'Rain';
  const when2 = day === t ? (w?.story?.from > Math.floor(clock() / 60) ? ' later' : ' today') : day === t + 1 ? ' tomorrow' : ' that day';
  const main = k === 'wet' ? ['umbrella', wet + when2 + ': stays dry inside'] : k === 'cold' ? ['snow', 'High of ' + deg(w.x.hi) + ': warm and indoors'] : k === 'hot' ? ['house', 'High of ' + deg(w.x.hi) + ': cool indoors'] : k === 'nice' ? ['sun', deg(w.x.hi) + ' and ' + (w.story?.short ?? 'dry').toLowerCase() + ': a good day out'] : k === 'quiet' ? ['people', 'Likely quiet ' + (day === t ? 'now' : 'then')] : k === 'free' ? ['tag', 'Free to visit'] : ['sparkle', o.p.time + ' of fun'];
  const extra = o.why.includes('free') && k !== 'free' ? 'Free' : o.why.includes('quiet') && k !== 'quiet' ? 'Likely quiet' : '';
  return { main, extra };
};
const pickCard = (o, day, w) => {
  const p = o.p, sw = statusWords(p, day), y = whyOf(o, w, day);
  return '<button class="pick" data-act="idea" data-id="' + p.id + '" style="' + kStyle(p.cat) + '" aria-label="' + esc(p.n + '. ' + y.main[1] + '. ' + sw.t) + '"><span class="orb"></span><span class="art">' + ic(p.cat.icon) + '</span>' +
    '<span class="k">' + ic(p.cat.icon) + esc(p.cat.name) + '</span><b>' + esc(p.n) + '</b><span class="why">' + ic(y.main[0]) + esc(y.main[1]) + '</span>' + (y.extra ? '<span class="extra">' + esc(y.extra) + '</span>' : '') + '<span class="st2"><i class="dot ' + sw.k + '"></i>' + esc(sw.t) + '</span></button>';
};
const IFLAGS = [['free', 'Free', 'tag'], ['inside', 'Indoors', 'house'], ['outside', 'Outdoors', 'tree'], ['open', 'Open', 'clock'], ['tots', 'Little ones', 'smile']];
const ideaList = day => {
  const F = S.iflags, min = day === today() ? clock() : 660, w = IDS.dayWeather(S.wx, day, today(), clock());
  return IDS.LIST.filter(p => {
    if (S.icat !== 'all' && p.c !== S.icat) return false;
    if (F.has('free') && p.cost !== 0) return false;
    if (F.has('inside') && p.io === 'out') return false;
    if (F.has('outside') && p.io === 'in') return false;
    if (F.has('tots') && !p.tots) return false;
    if (F.has('open') && statusWords(p, day).k === 'shut') return false;
    return true;
  }).map(p => ({ p, sc: IDS.scoreOf(p, day, min, S.wx, w, null, false, little()) })).sort((a, b) => (b.sc?.s ?? -999) - (a.sc?.s ?? -999) || a.p.n.localeCompare(b.p.n));
};
const ideasView = () => {
  const t = today(), day = ideaDay(), c = clock();
  let h = '<div class="page-top"><h1>Ideas</h1><p>Places to go any day, not just on an event’s date</p></div>';
  h += '<div class="iseg"><div class="seg" role="tablist" aria-label="Day">' + ideaDays().map(d => '<button data-act="iday" data-d="' + d + '" role="tab" aria-selected="' + (d === day) + '"' + (d === day ? ' class="on"' : '') + '>' + (d === t ? 'Today' : d === t + 1 ? 'Tomorrow' : esc(D.sayDay(d, { weekday: 'short' }) + ' ' + D.partsOf(d).n)) + '</button>').join('') + '</div></div>';
  // on her work day the picks are places for the family window, near home (no day trips)
  const pd = day === t && c >= 1050 ? t + 1 : day, win = isWork(pd) ? winOf(pd) : null, pk = IDS.picks(pd, win ? Math.max(win[0], pd === t ? c : 0) : pd === t ? c : 600, S.wx, t, c, 3, win, little()), w = pk.w;
  if (pk.list.length) {
    h += sec(pd === t ? 'Good for today' : pd === t + 1 ? 'Good for tomorrow' : 'Good for ' + D.sayDay(pd, { weekday: 'long' }), 0, 'sparkle');
    if (win) h += '<p class="wxline iffy">' + ic('alert') + '<span>' + esc(cap(hers()) + ' work day: picks for ' + D.span(win[0], win[1]) + ', if ' + (herName() || 'she') + '’s home in time') + '</span></p>';
    if (w) h += '<p class="wxline">' + I.sky(w.story?.glyph ?? D.skyOf(w.x.code)) + '<span>' + esc((w.story?.long ?? D.SKYWORD[D.skyOf(w.x.code)]) + ' · high ' + deg(w.x.hi) + ', low ' + deg(w.x.lo)) + '</span></p>';
    h += '<div class="picks">' + pk.list.map(o => pickCard(o, pd, w)).join('') + '</div>';
  }
  h += '<div class="ichips"><div class="chips" role="group" aria-label="Kind of place">' + [['all', 'All', 'ideas'], ...IDS.CATS.map(k => [k.k, k.name, k.icon])].map(([k, l, i]) => '<button class="chip' + (S.icat === k ? ' on' : '') + '" data-act="icat" data-k="' + k + '" aria-pressed="' + (S.icat === k) + '">' + ic(i) + l + '</button>').join('') + '</div>' +
    '<div class="chips" role="group" aria-label="Filters">' + IFLAGS.map(([k, l, i]) => '<button class="chip' + (S.iflags.has(k) ? ' on' : '') + '" data-act="iflag" data-k="' + k + '" aria-pressed="' + S.iflags.has(k) + '">' + ic(i) + (k === 'open' ? 'Open ' + (day === t ? 'today' : 'that day') : l) + '</button>').join('') + '</div></div>';
  const list = ideaList(day);
  if (!list.length) return h + empty('search', 'Nothing matches', 'Try fewer filters.', '<button class="btn glass" data-act="ireset">Clear filters</button>');
  // the kinds of place in order of their best idea for the day (on a rainy day the indoor ones come first)
  const best = k => Math.max(...list.filter(o => o.p.c === k.k).map(o => o.sc?.s ?? -999)), cats = [...IDS.CATS].sort((a, b) => best(b) - best(a));
  for (const k of cats) { const rows = list.filter(o => o.p.c === k.k); if (!rows.length) continue; h += '<div class="dayhead"><b>' + esc(k.name) + '</b><span class="n">' + rows.length + '</span></div>' + rows.map(o => ideaCard(o.p, day)).join(''); }
  return h + '<div class="count fineprint">Hours and prices change: check a place’s own page before you go.</div>';
};
const busyBars = (p, day) => {
  const t = today(), sl = IDS.slotsOf(p, day, S.wx), nowAt = day === t ? clock() : -1;
  if (!sl.some(x => x.open)) return '';
  return '<div class="bars" role="img" aria-label="' + esc('Estimated crowd by hour: ' + sl.filter(x => x.open).map(x => D.hm(x.m) + ' ' + x.c.word.toLowerCase()).join(', ')) + '">' + sl.map(x => '<div class="' + (x.open ? 'c' + x.c.level : 'off') + (nowAt >= x.m && nowAt < x.m + 120 ? ' now' : '') + '"><em><i' + (x.open ? ' style="height:' + Math.max(8, x.c.s) + '%"' : '') + '></i></em><span>' + (x.m < 720 ? x.m / 60 + 'a' : x.m === 720 ? '12p' : (x.m - 720) / 60 + 'p') + '</span></div>').join('') + '</div>';
};
const PART = { 540: 'morning', 660: 'late morning', 780: 'early afternoon', 900: 'mid-afternoon', 1020: 'late afternoon', 1140: 'evening' };
const ideaSheet = id => {
  const p = ideaById(id); if (!p) return '';
  const t = today(), day = ideaDay(), k = p.cat, on = !!S.ideas[p.id], sw = statusWords(p, day), where = IDS.whereOf(p, day), pl = p.wiki ? S.places.map?.[p.wiki] ?? null : null;
  const c = ideaCrowd(p, day) ?? IDS.crowdOf(p, day, 660, S.wx), wk = IDS.weekCrowd(p, t, S.wx), dayName = day === t ? 'today' : day === t + 1 ? 'tomorrow' : D.sayDay(day, { weekday: 'long' }), dayCap = dayName.replace(/^./, m => m.toUpperCase());
  const plan = WEB ? null : S.plans[planIdOf('idea', p.id, day)] ?? null;
  let h = '<div class="banner" style="' + kStyle(k) + '"><div class="orb" style="width:240px;height:240px;left:-60px;top:-40px"></div><div class="orb" style="width:140px;height:140px;left:44%;top:30%"></div><div class="art">' + ic(k.icon) + '</div>' + (pl?.img ? '<img src="' + esc(pl.img) + '" alt="" referrerpolicy="no-referrer">' : '') +
    '<div class="bar2"><button class="round" data-act="close" aria-label="Back">' + ic('left') + '</button><span class="grow"></span><button class="round" data-act="sendopen" data-k="idea" data-id="' + p.id + '" data-d="' + day + '" data-m="share" aria-label="Share">' + ic('share') + '</button><button class="round' + (on ? ' on' : '') + '" data-act="isave" data-id="' + p.id + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Saved' : 'Save') + '">' + ic('star') + '</button></div></div>';
  // 2.9: the same build as an event's page. Its date line is whether it's open on the day you're looking at
  h += '<div class="sheet-body" style="' + kStyle(k) + '"><span class="kindpill">' + ic(k.icon) + esc(k.name) + '</span><h1>' + esc(p.n) + '</h1><div class="ev-when st ' + sw.k + '">' + esc(day === t ? sw.t : dayCap + ': ' + sw.t.replace(/^Open /, 'open ').replace(/^Closed /, 'closed ')) + '</div><p class="lead">' + esc(p.what) + '</p>';
  const tipsK = placeKnow(p), by = g => tipsK.filter(x => x.g === g), e = entryOfPlace(p, plan), more = by('entry').filter(x => x.s !== e.why).map(x => x.s);
  if (more.length) e.why = more.reduce((w, m) => { const u = dropSaid(m, w); return u ? (w ? w + ' ' + u : u) : w; }, e.why || '');
  h += actRow(e, 'data-k="idea" data-id="' + p.id + '"', dirTile('data-act="idir" data-id="' + p.id + '"', (where.where || p.area) + (p.drive ? ' · ' + p.drive.toLowerCase() : '')));
  h += bookAsk('idea', p.id, e, !!plan);
  // 2.10: AT A GLANCE, the same six as an event's (open? in place of fits?)
  const slot = SLOTS().find(([a]) => day > t || a > clock() + 30), trip = plan ? null : tripSlots(p, day), at = plan ? [plan.start, plan.end] : trip ? [trip[0].a, trip[0].e] : slot;
  const lv = at && at[0] >= 0 && !(day === t && at[0] <= clock()) ? leaveOf(plan ?? { src: 'idea', ref: p.id, day, start: at[0] }) : null;
  const [an, awhy] = p.act ?? [2, 'On your feet'], hard = little() ? p.hard : '', x = D.wxDay(S.wx, day), st = x ? D.dayStory(S.wx, day, t, clock()) : null, bad = st?.wet || x?.hi <= 0, good = x && !bad && x.hi >= 13 && x.p < 40, inside = p.io === 'in', ag = ageShort(p.ages);
  h += atGlance([
    { i: sw.k === 'open' ? 'check' : sw.k === 'shut' ? 'alert' : 'clock', k: 'Open?', v: sw.k === 'open' ? 'Open' : sw.k === 'later' ? 'Opens later' : sw.k === 'shut' ? 'Closed' : 'Check hours', s: (sw.t.split(' · ')[1] ?? '').replace(/^till/, 'till'), c: 'f-' + (sw.k === 'open' ? 'g' : sw.k === 'shut' ? 'r' : 'z'), to: 'sec-when' },
    lv != null ? { i: 'car', k: 'Leave', v: D.hm(lv), s: 'there by ' + D.hm(at[0]), to: 'sec-when' } : { i: 'clock', k: 'Time there', v: p.time, to: 'sec-when' },
    { i: 'smile', k: 'Ages', v: ag || p.ages, s: /^\d/.test(ag) ? 'years' : '', to: 'sec-expect' },
    { i: 'users', k: 'Crowd', v: c.word, s: day === t && sw.k === 'open' ? 'now' : 'estimate', c: 'c' + c.level, to: 'sec-expect' },
    { i: 'walk', k: 'Activity', v: ['', 'Low', 'Medium', 'High'][an], s: hard ? 'Hard with a little one' : '', c: 'a' + an + (hard ? ' warn' : ''), to: 'sec-expect' },
    x ? { svg: I.sky(st?.glyph ?? D.skyOf(x.code)), k: 'Weather', v: deg(x.hi), s: inside ? 'Indoors' : bad ? (st?.wet ? 'Wet' : 'Freezing') : D.SKYWORD[D.skyOf(x.code)], c: bad && !inside ? 'bad' : '', to: 'sec-expect' } : { svg: I.sky('partly'), k: 'Weather', v: '–', s: day - t > 15 ? 'Not this far out' : 'No forecast yet', to: 'sec-expect' }]);
  // YOUR PLAN, once planned (as an event's)
  if (!WEB && plan) h += plan.maybe
    ? dsec('sec-plan', 'adjust', 'Your plan', 'Penciled in: a maybe', '<p class="dsec-p">Not in your calendar yet. Make it a yes when you both say so.</p><button class="linkbtn" data-act="unplan" data-p="' + esc(plan.id) + '">Take it off</button>', 'dplan planbox')
    : dsec('sec-plan', 'check', 'Your plan', esc('Planned: ' + pickDay(day) + ' at ' + D.hm(plan.start)), '<p class="dsec-p">It’s on Now, in Our week' + (plan.cal ? ' and in your calendar.' : '.') + '</p>' + progLine(plan) + bookStep('idea', p.id, e, plan.id) + ownBox(plan) + '<button class="linkbtn" data-act="unplan" data-p="' + esc(plan.id) + '">Not going after all</button>', 'dplan planbox');
  h += notesBox('i|' + p.id);   // 2.0: your own notes from last time, first
  // WHEN: a good time that day (around the nap, or the nap-smart drive), its hours, the quietest times, its seasons and closings
  let wb = '';
  if (!WEB && !plan) wb += trip ? '<div class="planbox trip"><p>A longer drive: time it so the nap happens in the car.</p>' + trip.map(o => '<div class="trow"><span><b>' + esc(o.w) + '</b><i>' + esc(o.x) + '</i></span><button class="btn glass sm" data-act="plantrip" data-id="' + esc(p.id) + '" data-d="' + day + '" data-a="' + o.a + '" data-e="' + o.e + '">' + ic('calplus') + 'Plan this</button></div>').join('') + '</div>'
    : slot && sw.k !== 'shut' ? '<div class="fitrow"><p>' + esc('Open then' + (napClash(slot[0], slot[1]) ? '.' : ', and it doesn’t cut into nap time.')) + '</p></div>'
    : slot ? '<div class="fitrow"><p>Try another day: its hours are below.</p></div>'
    : '<div class="fitrow"><p>' + esc('Plan it for tomorrow, ' + D.span(SLOTS()[0][0], SLOTS()[0][1]) + '.') + '</p></div>';
  const wt = IDS.weekText(p, day).split('\n').filter(Boolean);
  wb += '<div class="hrs"><span class="xk">Hours</span>' + wt.map(l => { const m = /^((?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)(?:–(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun))?|Every day|Closed|In season:)\s*,?\s*(.*)$/.exec(l); return '<div class="hl">' + (m ? '<b>' + esc(m[1]) + '</b><span>' + esc(m[2]) + '</span>' : '<span>' + esc(l) + '</span>') + '</div>'; }).join('') + '</div>';
  if (wk.lo && wk.hi && wk.lo.c.s < wk.hi.c.s) wb += '<p class="quiet">' + ic('down2') + '<span>Quietest this week: <b>' + esc(D.sayDay(wk.lo.d, { weekday: 'long' }) + ' ' + PART[wk.lo.m]) + '</b>. Busiest: ' + esc(D.sayDay(wk.hi.d, { weekday: 'long' }) + ' ' + PART[wk.hi.m]) + '.</span></p>';
  wb += kList(by('when').filter(q => !(/^closed\b/i.test(q.s) && q.s.length < 48 && wt.some(l => /^Closed/.test(l))) && !mostlySaid(q.s, wt.join(' '))));   // the hours already say which days it's shut
  h += dsec('sec-when', 'calendar', 'When', esc(plan ? (plan.maybe ? 'Penciled in for ' : 'Planned for ') + pickDay(day) + ', ' + D.hm(plan.start) : trip ? 'Time it with the nap' : slot && sw.k === 'shut' ? 'Closed ' + dayName : slot ? (dayCap + ', ' + D.span(slot[0], slot[1])) : 'Too late for today'), wb);
  // WHERE: the place (a tap: directions), getting there, its own story folded away
  const pAddr = where.a.replace(/,?\s*KY,?\s*\d{5}(-\d{4})?$/i, '').replace(/,\s*Lexington$/i, '');
  let pb = '<button class="dwrow" data-act="idir" data-id="' + p.id + '" aria-label="' + esc('Directions to ' + p.n + ', ' + pAddr) + '">' + ic('pin') + '<span><b>' + esc(pAddr) + '</b><i>Get directions</i></span>' + ic('right', 'chev') + '</button>';
  pb += kList(by('go'), 'kbar');
  if (pl?.text) pb += dfold('place:' + p.id, 'About ' + (pl.title || p.n), '<div class="place">' + (pl.img ? '<img src="' + esc(pl.img) + '" alt="" referrerpolicy="no-referrer">' : '') + '<p class="about" style="font-size:14px">' + esc(pl.text.length > 320 ? pl.text.slice(0, 320).replace(/\s+\S*$/, '') + '…' : pl.text) + '</p></div><button class="linkbtn" data-act="url" data-url="' + esc(pl.url) + '">' + ic('web') + 'Read on Wikipedia</button>');
  h += dsec('sec-where', 'pin', 'Where', esc((where.where || p.area) + (p.drive ? ' · ' + p.drive.toLowerCase() : '')), pb);
  // WHAT TO EXPECT: who it's for, the crowd (by the hour), how active, the weather, what to bring, little ones, its rules
  const aw = ['', 'low', 'medium', 'high'][an];
  let xb = '<div class="xfor"><span class="tag">' + ic('smile') + esc(p.ages) + '</span><span class="tag">' + ic(inside ? 'house' : 'tree') + ioWord(p) + '</span><span class="tag">' + ic('clock') + esc(p.time) + '</span>' + (p.tots ? '<span class="tag">' + ic('sparkle') + 'Good for little ones</span>' : '') + '</div>';
  xb += sw.k === 'shut' ? '' : crowdRow(c, day === t && sw.k === 'open' ? 'Right now, an estimate' : 'An estimate for ' + dayName, busyBars(p, day), 'crowd:' + p.id, 'No place publishes its visitor counts, so this adds up what usually moves crowds: the day and hour, school breaks, holidays, the weather and the season.');
  xb += actRowX(an, awhy, hard, 'From what the place is like: an estimate.');
  xb += x ? wxRowX(I.sky(st?.glyph ?? D.skyOf(x.code)), deg(x.hi), deg(x.lo), esc((st?.long ?? D.SKYWORD[D.skyOf(x.code)]) + (x.set > 0 ? ' · sunset ' + D.hm(x.set) : '')), inside ? '<span>Indoors: the weather won’t matter much</span>' : '<span class="' + (bad ? 'no' : good ? 'ok' : '') + '">' + (bad ? (st?.wet ? 'Wet out: pick an indoor idea, or another day.' : 'Freezing out: dress warm, or pick an indoor idea.') : good ? 'A good day to be outside.' : 'Dress for the cold.') + '</span>')
    : wxRowX(I.sky('partly'), '–', '', esc(day - t > 15 ? 'The forecast reaches 16 days ahead.' : 'No forecast yet.'), '');
  xb += kGroup('wear', 'bag', 'Bring', kTiles(by('wear'))) + kGroup('kids', 'smile', 'For little ones', kList(by('kids'))) + kGroup('rules', 'alert', 'Rules', kRules(by('rules')));
  h += dsec('sec-expect', 'sparkle', 'What to expect', esc(c.word + ' · ' + aw + ' activity' + (x ? ' · ' + deg(x.hi) : '')), xb);
  // ABOUT: what's there, what's on there soon, and where this comes from (the app's own guide, and the place's website)
  const re = new RegExp(p.match, 'i'), evs = live().filter(r => !r.deal && re.test((r.place || '') + ' ' + (r.town || ''))).sort(byTime);
  let ab = kGroup('more', 'sparkle', 'What’s there', kList(by('more')));
  if (evs.length) ab += '<div class="kg"><div class="kg-h">' + ic('calendar') + '<span>' + esc('Events here soon · ' + evs.length) + '</span></div><div class="erows">' + evs.slice(0, 5).map(r => '<button class="erow" data-act="iev" data-id="' + esc(r.id) + '"><span class="leaf" style="' + kStyle(D.KINDS[r.kind]) + '"><span>' + esc(D.sayDay(r.day, { month: 'short' })) + '</span><b>' + D.partsOf(r.day).n + '</b></span><span class="et"><b>' + esc(r.title) + '</b><span>' + esc(D.sayDay(r.day, { weekday: 'short' }) + ' · ' + when(r)) + '</span></span>' + ic('right', 'sm') + '</button>').join('') + '</div>' + (evs.length > 5 ? '<p class="dsec-p">And ' + (evs.length - 5) + ' more in Find.</p>' : '') + '</div>';
  ab += '<div class="srcrow"><span>From <b>the app’s own guide</b><small>Checked December 2026. Hours and prices can change.</small></span>' + (p.url ? '<button class="btn glass sm" data-act="url" data-url="' + esc(p.url) + '">' + ic('web') + 'Website</button>' : '') + '</div>';
  h += dsec('sec-about', 'info', 'About', '', ab) + '</div>';
  return h + placeBar(p, day, plan) + sendSheet();
};
// the bar at the bottom, as an event's: Plan it (its arrow: Pencil it in) and Invite; planned, it's the calendar and Invite
const placeBar = (p, day, plan) => {
  const inv = main => '<button class="act ' + (main ? 'main' : 'wide') + '" data-act="sendopen" data-k="idea" data-id="' + p.id + '" data-d="' + day + '" data-m="invite">' + ic('userplus') + 'Invite</button>';
  if (WEB) return '<div class="actions ev">' + inv(true) + '</div>';
  if (plan && !plan.maybe) return '<div class="actions ev">' + (plan.cal ? '<button class="act wide" data-act="calopen" data-c="' + esc(plan.cal) + '">' + ic('check') + 'On your calendar</button>' : '<span class="act wide off">' + ic('check') + 'Planned</span>') + inv(true) + '</div>';
  if (plan) return '<div class="actions ev"><button class="act main" data-act="mkyes" data-p="' + esc(plan.id) + '">' + ic('check') + 'Make it a yes</button>' + inv() + '</div>';
  const slot = SLOTS().find(([a]) => day > today() || a > clock() + 30), trip = tripSlots(p, day);
  if (!slot && !trip && day === today()) return '<div class="actions ev"><button class="act main" data-act="planidea" data-id="' + p.id + '" data-d="' + (day + 1) + '">' + ic('calplus') + 'Plan it for tomorrow</button>' + inv() + '</div>';   // too late for today
  if (!slot && !trip) return '<div class="actions ev">' + inv(true) + '</div>';
  const [a, e] = trip ? [trip[0].a, trip[0].e] : slot, mid = 'idea:' + p.id;
  const menu = S.evMore === mid ? '<div class="evmenu" role="menu"><button role="menuitem" data-act="pencil" data-id="' + p.id + '" data-d="' + day + '" data-s="' + a + '" data-e="' + e + '">' + ic('adjust') + '<span><b>Pencil it in</b><i>A maybe, until you both say yes</i></span></button></div>' : '';
  return menu + '<div class="actions ev"><div class="planit" role="group" aria-label="Plan it"><button class="act main" data-act="' + (trip ? 'plantrip' : 'planidea') + '" data-id="' + p.id + '" data-d="' + day + '" data-a="' + a + '" data-e="' + e + '">' + ic('calplus') + 'Plan it</button><button class="act main sq" data-act="evmore" data-id="' + mid + '" aria-label="More ways to plan it" aria-expanded="' + (S.evMore === mid) + '">' + ic('down') + '</button></div>' + inv() + '</div>';
};

