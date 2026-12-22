'use strict';
// Lexington Family Events 2.0: Decide, and the week's day rows (2.0 batch 3).
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (core.js first, shell.js last).

// DECIDE (rule 3: two good options beat twenty): an open stretch of a day gets two picks, each with why, Pick it, Pick for me,
// Ask her (paired) and Pencil it in. "Two more" skips to the next two. The full list is a tap away in Find
const SLOTWORD = (a, e) => a < 720 ? 'morning' : a < 1020 ? 'afternoon' : 'evening';
// the options for a stretch [a, e] of a day: events that start in it and fit, places open then; best first
const optionsFor = (day, a, e, skip = []) => {
  const t = today(), w = IDS.dayWeather(S.wx, day, t, clock()), wet = !!w && (w.wet || (w.x?.p ?? 0) >= 40), energy = lowOn() && day === t ? 'low' : S.ci?.energy ?? 'ok', limit = energy === 'low' ? 1 : energy === 'ok' ? 2 : 3, out = [];
  for (const r of S.events) {
    if (r.day !== day || r.deal || r.start < 0 || skip.includes(r.id) || hardFor(r)) continue;
    if (r.start < a - 15 || r.start > e - 30 || (day === t && r.start < clock() + 45)) continue;
    const f = D.fitOf(r, S.cal); if (f.s === 'out' || f.s === 'clash') continue;
    if (taste(D.seriesOf(r)) <= -100) continue; const hz = hassleOf({ r }); if (hz.n > limit) continue;
    const outd = D.isOutdoor(r, aboutOf(r)), c = crowd(r), why = [];
    if (f.s === 'iffy') why.push('after ' + hers() + ' shift'); if (r.free) why.push('it costs nothing'); if (wet && !outd) why.push('indoors, with rain about'); if (c.level <= 1) why.push('not too busy');
    if (taste(D.seriesOf(r)) > 5) why.push('you liked it before'); if (r.tots) why.push('made for little ones'); if (r.drive || D.driveThru(r)) why.push('from the car, in pajamas');
    out.push({ key: r.id, r, hz, outd, day, start: r.start, end: r.end > r.start ? r.end : r.start + 60, why, s: 50 - hz.n * 10 + (S.saved[r.id] ? 15 : 0) + (r.tots ? 8 : 0) - (f.s === 'iffy' ? 6 : 0) - c.level * 3 - (wet && outd ? 25 : 0) + taste(D.seriesOf(r)) });
  }
  for (const p of IDS.LIST) {
    if (skip.includes(p.id) || (little() && p.hard) || taste('i|' + p.id) <= -100) continue;
    const st = Math.max(a, day === t ? Math.ceil((clock() + 30) / 15) * 15 : a); if (st > e - 45) continue;
    const sc = IDS.scoreOf(p, day, st, S.wx, w, isWork(day) ? winOf(day) : null, true, little()); if (!sc) continue;
    const hz = hassleOf({ p }); if (hz.n > limit) continue;
    const why = sc.why.map(x => ({ wet: 'indoors, with rain about', cold: 'warm inside', nice: 'a nice day to be out', hot: 'out of the heat', quiet: 'quiet then', free: 'it costs nothing' }[x])).filter(Boolean);
    if (taste('i|' + p.id) > 5) why.push('you liked it before');
    out.push({ key: p.id, p, hz, outd: p.io === 'out', day, start: st, end: Math.min(e, st + (minsOf(p.time) ?? 90)), why, s: sc.s - hz.n * 10 + taste('i|' + p.id) });
  }
  for (const sd of Object.values(S.someday ?? {})) if (!skip.includes(sd.id) && e - a >= 90) { const st = Math.max(a, day === t ? Math.ceil((clock() + 30) / 15) * 15 : a); if (st <= e - 60) out.push({ key: sd.id, sd, hz: { n: 1, why: [] }, outd: false, day, start: st, end: Math.min(e, st + 90), why: ['from your Someday list'], s: 36 }); }   // 2.3: Someday comes back when it fits
  return out.sort((x, y) => y.s - x.s);
};
const openDecide = (day, a, e) => { remember(); S.dec = { day, a, e, skip: [] }; S.info = 'decide'; S.open = null; S.idea = null; SHEET.hidden = false; document.documentElement.classList.add('locked'); PANEL.innerHTML = decideView(); PANEL.scrollTop = 0; deep(); };
const decTwo = () => { const d = S.dec; return d ? optionsFor(d.day, d.a, d.e, d.skip).slice(0, 2) : []; };
const decideView = () => {
  const d = S.dec; let h = '<div class="info-top dtop"><div class="ot-t"><small>' + esc(cap(D.sayDay(d?.day ?? today(), { weekday: 'short', month: 'short', day: 'numeric' })) + (d ? ' · ' + (isWork(d.day) ? hers() + ' work day' : hers() + ' day off') : '')) + '</small><h1>Two for the ' + esc(d ? SLOTWORD(d.a, d.e) : 'day') + '</h1></div><button class="round" data-act="close" aria-label="Close">' + ic('x') + '</button></div><div class="info-body dec">';
  if (!d) return h + '</div>';
  const L = decTwo(), nap = NAP(), ends = L.length && L.every(o => o.end <= nap[0] || o.start >= nap[1]);
  if (!L.length) return h + '<p class="ci-p">Nothing else fits ' + esc(D.span(d.a, d.e)) + '. Rest counts as a plan, too.</p><div class="row"><button class="btn glass" data-act="decrest">' + ic('moon') + 'Keep it free, on purpose</button>' + (d.skip.length ? '<button class="linkbtn" data-act="decback">Start over</button>' : '') + '</div></div>';
  h += '<p class="ci-p">' + esc((ends && d.a < 1020 ? 'Both work around the nap. ' : '') + 'Pick one, or let the app pick.') + '</p>';
  h += L.map((o, i) => {
    const k = o.r ? D.KINDS[o.r.kind] : o.p ? o.p.cat : D.KINDS[5], title = o.r ? o.r.title : o.p ? o.p.n : o.sd.title, where = o.r ? (o.r.place || '') : o.p ? o.p.area || '' : o.sd.place || '', chips = o.sd ? [['star', 'Someday']] : [[o.outd ? 'tree' : 'house', o.outd ? 'Outdoors' : 'Indoors'], [o.hz.n <= 1 ? 'check' : 'bolt', HWORD[o.hz.n] || 'Easy']];
    if (o.r?.free || o.p?.cost === 0) chips.push(['tag', 'Free']);
    return '<article class="dopt" style="' + kStyle(k) + '"><div class="dart"><span class="dl">' + 'AB'[i] + '</span>' + ic(k.icon) + '</div><div class="db"><button class="dt" data-act="' + (o.r ? 'open' : o.p ? 'wplace' : 'url') + '" data-id="' + esc(o.key) + '" data-d="' + o.day + '"' + (o.sd ? ' data-url="' + esc(o.sd.url) + '"' : '') + '><h2>' + esc(title) + '</h2><span>' + esc(D.span(o.start, o.end) + (where ? ' · ' + where : '')) + '</span></button>' +
      '<div class="dchips">' + chips.map(([c, w]) => '<span class="chip2">' + ic(c) + esc(w) + '</span>').join('') + '</div><div class="dwhy"><span><b>Why:</b> ' + esc(o.why.length ? cap(o.why.slice(0, 2).join(', ')) + '.' : 'it fits the time.') + '</span><button class="btn glass" data-act="decpick" data-i="' + i + '">' + ic('check') + 'Pick</button></div></div></article>';
  }).join('<div class="dor" aria-hidden="true">or</div>');
  const paired = !!(P?.ready && P.paired()) && L.some(o => o.r);
  h += '<div class="row two dbtns"><button class="btn glass" data-act="decany">' + ic('sparkle') + 'Pick for me</button>' + (paired ? '<button class="btn glass" data-act="decask">' + ic('chat') + 'Ask ' + esc(askName() || 'her') + '</button>' : '<button class="btn glass" data-act="decmore">' + ic('refresh') + 'Two more</button>') + '</div>';
  h += '<button class="dpencil" data-act="decpencil">' + ic('adjust') + '<span><b>Pencil it in</b><i>The first one, as a maybe until you both say yes</i></span>' + ic('right') + '</button>';
  return h + '</div>';
};
const decPlan = (o, maybe) => {
  if (o.sd) { const r = { id: 'U:' + hashOf(o.sd.url + '|' + o.day + '|' + o.start), src: 'U', title: o.sd.title, day: o.day, start: o.start, end: o.end, place: o.sd.place || '', town: '', url: o.sd.url, kind: D.kind(o.sd.title + ' ' + (o.sd.text ?? ''), o.sd.place || ''), free: /^free$/i.test(o.sd.cost ?? ''), cost: /^free$/i.test(o.sd.cost ?? '') ? '' : o.sd.cost ?? '', tots: false }; S.mine[r.id] = r; S.about[D.seriesOf(r)] = { text: o.sd.text ?? '', ages: o.sd.ages ?? '', cost: o.sd.cost ?? '', addr: o.sd.addr ?? '', at: now() }; delete S.someday[o.sd.id]; saveMine(); store.set('about', S.about); addMine(); o = { ...o, r }; }   // a Someday link, given this day and time
  const np = o.r ? planOfEvent(o.r) : planOfPlace(o.p, o.day, o.start, o.end); addPlan(maybe ? { ...np, maybe: true } : np); return np;
};
const DECIDE_ACTS = {
  decide: b => openDecide(+b.dataset.d, +b.dataset.a, +b.dataset.e),
  decpick: b => { const o = decTwo()[+b.dataset.i]; if (!o) return; const np = decPlan(o); closeSheet(); toast('Planned: ' + np.title); },
  decany: () => { const L = decTwo(); if (!L.length) return; const o = L[L.length > 1 && Math.random() < .5 ? 1 : 0], np = decPlan(o); closeSheet(); toast('The app picked ' + np.title); },
  decmore: () => { if (!S.dec) return; S.dec.skip = [...S.dec.skip, ...decTwo().map(o => o.key)]; paintSheet(); PANEL.scrollTop = 0; },
  decback: () => { if (!S.dec) return; S.dec.skip = []; paintSheet(); },
  decask: () => { const o = decTwo().find(x => x.r); if (o) ACTS.ask({ dataset: { id: o.r.id } }); },
  decpencil: () => { const o = decTwo()[0]; if (!o) return; const np = decPlan(o, true); closeSheet(); toast('Penciled in: ' + np.title + ', a maybe'); },
  move: b => { const pl = S.plans[b.dataset.p], r = find(b.dataset.id); if (!pl || !r) return; const keep = { own: pl.own, pack: pl.pack, conf: pl.conf }; fromCal(pl); delete S.plans[pl.id]; const np = planOfEvent(r); addPlan({ ...np, ...keep }); S.open = r.id; toast('Moved to ' + pickDay(r.day) + (P?.ready && P.paired() ? '. ' + cap(askName() || 'her') + ' app has it' : '')); paint(); },
  wday: b => { remember(); const d = +b.dataset.d; S.sel = d === today() ? null : d; go('today'); },
  decrest: () => { const d = S.dec?.day; if (d == null) return; S.off[d] = 1; store.set('off', S.off); closeSheet(); toast('Kept free, on purpose'); },
};

// TRADITIONS (idea 7): a favorite from about a year ago, back in the listings, with its rating, before it starts. Not once it's planned
const tradNow = () => {
  const t = today();
  for (const [k, h] of Object.entries(S.history ?? {})) {
    if (k.startsWith('i|') || !(h?.score >= 7 || (h?.score == null && h?.liked)) || h.again === false || t - (h.at ?? t) < 300 || t - (h.at ?? t) > 400) continue;
    const L = S.events.filter(r => !r.deal && r.day >= t && r.day <= t + 30 && D.seriesOf(r) === k).sort(byTime);
    if (!L.length || L[0].day <= t || L.some(r => Object.values(S.plans).some(p => p.src === 'ev' && p.ref === r.id))) continue;
    return { h, r: L[0], n: L.length };
  }
  return null;
};
const tradCard = () => { const o = tradNow(); if (!o) return ''; return '<button class="trad2" data-act="open" data-id="' + esc(o.r.id) + '"><span class="chip2 g">' + ic('star') + 'A favorite is back</span><b>' + esc(o.r.title) + '</b><span>' + esc((o.h.score != null ? 'You gave it ' + o.h.score + ' of 10 last year. ' : 'You liked it last year. ') + (o.n > 1 ? 'From ' + shortDay(o.r.day) + ', ' + o.n + ' dates.' : shortDay(o.r.day) + '.')) + '</span></button>'; };

// OUR WEEK'S DAYS (batch 3, as drawn): each day of the week on one row, with a line from 8 AM to 8 PM: her shift, daycare, plans, and the
// open stretches (dashed). An open stretch has "2 ideas", which opens Decide. Rest kept on purpose shows as a win, a holiday as a family day
const W0 = 480, W1 = 1200, wx = m => ((Math.max(W0, Math.min(W1, m)) - W0) / (W1 - W0) * 100).toFixed(1) + '%';
const wseg = (a, b, cls) => b > W0 && a < W1 ? '<i class="' + cls + '" style="left:' + wx(a) + ';width:calc(' + wx(Math.max(b, a + 12)) + ' - ' + wx(a) + ')"></i>' : '';
// the open stretches of a day: the family window on her work days; otherwise the morning before the nap and the afternoon after it,
// less what's planned, daycare and what's past
const openOf = d => {
  const t = today(), [n0, n1] = NAP(), care = S.prefs.kid?.care, cd = care?.days?.includes(D.partsOf(d).weekday), pl = plansOn(d), c = d === t ? clock() : 0;
  let L = isWork(d) ? [[...winOf(d)]] : [[540, Math.max(600, n0 - 15)], [n1 + 15, 1110]];
  const cut = (x, y) => { L = L.flatMap(([a, b]) => y <= a || x >= b ? [[a, b]] : [[a, x], [y, b]]).filter(([a, b]) => b - a >= 60); };
  if (cd && care.from != null) cut(care.from, care.to);
  for (const p of pl) cut(p.start >= 0 ? p.start - 30 : 0, p.start >= 0 ? endOf(p) + 30 : 1440);
  if (c) cut(0, c + 30);
  return L;
};
const weekDays = () => {
  const t = today(), mon = t - ((D.partsOf(t).weekday + 6) % 7), care = S.prefs.kid?.care;
  let h = '<section class="wdays" aria-label="This week, day by day"><div class="wlegend"><span><i class="lg shift"></i>' + esc(cap(hers())) + ' shift</span><span><i class="lg plan"></i>Plan</span><span><i class="lg open"></i>Open</span><span class="r">' + esc(D.hm(W0) + ' → ' + D.hm(W1)) + '</span></div>';
  for (let d = mon; d < mon + 7; d++) {
    const P0 = D.partsOf(d), pl = WEB ? (S.rplans ?? []).filter(p => p.day === d).sort((a, b) => a.start - b.start) : plansOn(d), work = isWork(d), hol = D.holidayOn(d), rest = keptFree(d), past = d < t, cd = care?.days?.includes(P0.weekday) && care.from != null, op = past || WEB ? [] : openOf(d);
    let title, sub = [], kind;
    if (pl.length) { const p = pl[0]; title = (p.maybe ? 'Maybe: ' : '') + p.title + (p.start >= 0 ? ', ' + D.hm(p.start) : ''); kind = p.maybe ? 'maybe' : 'plan'; sub.push(work && p.start >= 0 && p.start < winOf(d)[0] ? 'during ' + hers() + ' shift' : work ? 'after ' + hers() + ' shift' : hers() + ' day off'); if (p.own) sub.push(ownWord(p)); if (pl.length > 1) sub.push('and ' + (pl.length - 1) + ' more'); if (!past && d === t && leaveAt(p) != null && leaveAt(p) > clock()) sub.push('leave ' + D.hm(leaveAt(p))); }
    else if (rest) { title = 'Rest, on purpose'; sub.push('Kept free together'); kind = 'rest'; }
    else if (hol) { title = hol; sub.push(work ? hers() + ' work day' : 'Family day · nothing needed'); kind = 'fam'; }
    else if (op.length) { title = cap(SLOTWORD(op[0][0], op[0][1])) + ' open'; sub.push(work ? 'after ' + hers() + ' shift' : hers() + ' day off'); kind = 'open'; }
    else { title = past || WEB ? 'Nothing planned' : work ? cap(hers()) + ' work day' : 'Nothing open'; sub.push(work ? 'family time ' + D.span(...winOf(d)) : 'a quiet day'); kind = 'none'; }   // 2.7: her app doesn't work out open stretches
    if (cd && !past) sub.push('daycare ' + D.span(care.from, care.to));
    const bar = '<div class="wbar">' + (work ? wseg(420, winOf(d)[0], 'shift') : '') + (cd ? wseg(care.from, care.to, 'care') : '') + (kind === 'open' || kind === 'plan' || kind === 'maybe' ? op.map(([a, b]) => wseg(a, b, 'open')).join('') : '') + pl.map(p => wseg(p.start >= 0 ? p.start : W0, p.start >= 0 ? endOf(p) : W1, 'plan' + (p.maybe ? ' maybe' : ''))).join('') + (d === t && clock() >= W0 && clock() <= W1 ? '<i class="now" style="left:' + wx(clock()) + '"></i>' : '') + '</div>';
    const act = kind === 'open' ? '<button class="btn glass wideas" data-act="decide" data-d="' + d + '" data-a="' + op[0][0] + '" data-e="' + op[0][1] + '" aria-label="' + esc('Two ideas for ' + D.sayDay(d, { weekday: 'long' }) + ' ' + SLOTWORD(op[0][0], op[0][1])) + '">' + ic('sparkle') + '2 ideas</button>'
      : '<span class="wico ' + kind + '" aria-hidden="true">' + ic({ plan: 'check', maybe: 'adjust', rest: 'moon', fam: 'smile', none: 'dot' }[kind]) + '</span>';
    const open = pl.length && !WEB ? 'data-act="' + (pl[0].src === 'ev' && find(pl[0].ref) ? 'open' : pl[0].src === 'idea' ? 'wplace' : 'outing') + '" data-id="' + esc(pl[0].ref ?? '') + '" data-p="' + esc(pl[0].id) + '" data-d="' + d + '"' : 'data-act="wday" data-d="' + d + '"';
    h += '<div class="wday' + (d === t ? ' today' : '') + (past ? ' past' : '') + '"><button class="wmain" ' + open + '><span class="wbadge"><small>' + esc(D.sayDay(d, { weekday: 'short' }).toUpperCase()) + '</small><b>' + P0.n + '</b></span><span class="wt"><b>' + esc(title) + '</b><small>' + esc(cap(sub.join(' · '))) + '</small>' + bar + '</span></button>' + act + '</div>';
  }
  return h + '</section>';
};
