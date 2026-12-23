'use strict';
// Lexington Family Events 2.0: An event, in full; sharing and calendars.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (core.js first, shell.js last).
// THE EVENT, FULL
const gauge = c => {
  const R = 78, cx = 100, cy = 96, pt = a => [cx + R * Math.cos(Math.PI * (1 - a)), cy - R * Math.sin(Math.PI * (1 - a))], cuts = [0, 0.35, 0.55, 0.72, 1], cols = ['#8CE0C3', '#8ED8FF', '#FFC75A', '#FFA393'];
  let arcs = '';
  for (let i = 0; i < 4; i++) { const [x0, y0] = pt(cuts[i] + (i ? 0.03 : 0)), [x1, y1] = pt(cuts[i + 1] - (i < 3 ? 0.03 : 0)); arcs += '<path d="M' + x0.toFixed(1) + ' ' + y0.toFixed(1) + 'A' + R + ' ' + R + ' 0 0 1 ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + '" stroke="' + cols[i] + '" stroke-opacity="' + (i === c.level ? 1 : 0.28) + '"/>'; }
  const [nx, ny] = pt(c.s / 100);
  return '<svg viewBox="0 0 200 112" aria-hidden="true"><g fill="none" stroke-width="15" stroke-linecap="round">' + arcs + '</g><path d="M100 96L' + (100 + (nx - 100) * 0.62).toFixed(1) + ' ' + (96 + (ny - 96) * 0.62).toFixed(1) + '" stroke="' + cols[c.level] + '" stroke-width="5" stroke-linecap="round"/><circle cx="100" cy="96" r="8" fill="' + cols[c.level] + '"/><circle cx="' + nx.toFixed(1) + '" cy="' + ny.toFixed(1) + '" r="10" fill="#0E1633" stroke="' + cols[c.level] + '" stroke-width="5"/></svg>';
};
// 2.9: Good to know, each tip with its kind (detail.js draws them): the times on a timeline, what to bring, getting there, little ones, the fine print.
// Booking is in Entry now, and the weather's warning in Weather then: each said once
const evKnow = (r, a, w, risk, c, out, others, kn) => {
  const t = [], x = D.wxDay(S.wx, r.day), car = r.drive || D.driveThru(r), st = r.start;
  if (car) t.push({ g: 'go', i: 'car', s: 'You stay in your car. The line is longest right after dark on weekends.' });
  for (const [i, s] of kn?.tips ?? []) t.push({ g: i === 'calx' ? 'when' : i === 'pin' || i === 'car' || i === 'parking' ? 'go' : 'more', i, s });
  if (c.level >= 2) t.push(st >= 0 ? { g: 'when', i: 'clock', at: st - (c.level === 3 ? 30 : 15), s: c.level === 3 ? 'Get there early: very busy is likely (or come late)' : 'Get there early: busy is likely' } : { g: 'when', i: 'clock', s: c.level === 3 ? 'Very busy is likely: arrive early, or come late.' : 'Busy is likely: arriving early helps.' });
  if (!risk && out && w && w.a <= 5) t.push({ g: 'wear', i: 'shirt', s: 'Dress warm: it should feel like ' + deg(w.a) });
  else if (!risk && out && w && w.a >= 30) t.push({ g: 'wear', i: 'drop', s: 'Bring water: it should feel like ' + deg(w.a) });
  if (out && x?.set > 0 && st >= 0 && (r.end > st ? r.end : st + 60) > x.set + 20 && !car) t.push({ g: 'when', i: 'sunset', at: x.set + 25, s: 'Dark: a flashlight helps on the way out' });
  if (/\blights?\b/i.test(r.title) && x?.set > 0) t.push(st >= 0 ? { g: 'when', i: 'sunset', at: Math.max(x.set + 30, st), s: 'The lights look best from here' } : { g: 'when', i: 'sunset', s: 'The lights look best after ' + D.hm(x.set + 30) + '.' });
  if (r.tots || (String(a?.ages ?? '').split(/,\s*/).every(y => /bab|toddler|infant/i.test(y)) && /bab|toddler|infant/i.test(a?.ages ?? ''))) t.push({ g: 'kids', i: 'smile', s: 'Made with babies and toddlers in mind.' });
  if (r.src === 'K' || r.src === 'H') t.push({ g: 'fine', i: 'info', s: 'Times can change: check the event’s page before you go.' });
  return t;
};
// the timeline's frame: when it starts and ends
const evAnchors = r => r.start < 0 ? [] : [{ at: r.start, s: 'It starts', anchor: true }, ...(r.end > r.start ? [{ at: r.end, s: 'It ends', anchor: true }] : [])];
// where it's listed: its source, and (2.6) the other sources that list it too
const srcRow = r => '<div class="srcrow"><span>From <b>' + esc(srcName(r)) + '</b>' + (r.also?.length ? '<small>Also on ' + r.also.map(x => x.u ? '<button class="linkbtn" data-act="url" data-url="' + esc(x.u) + '">' + esc(x.n) + '</button>' : esc(x.n)).join(', ') + '</small>' : '') + '</span>' + (r.url ? '<button class="btn glass sm" data-act="url" data-url="' + esc(r.url) + '">' + ic('web') + 'Page</button>' : '') + '</div>';
// 2.0: the event page as drawn. The answer first (does it fit, when to leave, is it planned), then the facts, then the details.
// Save and Share sit over the picture; Plan it is the one yellow button, at the bottom, and its arrow has Calendar only, Pencil it in and Ask her
const FITCHIP = { open: ['check', 'Fits', 'g'], iffy: ['clock', 'Iffy', 'a'], out: ['alert', 'Not for the family', 'r'], clash: ['calx', 'Clashes', 'r'], none: ['calendar', 'Not checked', 'z'] };
const fitText = (r, fit) => {
  const s = FITCHIP[fit.s] ? fit.s : 'none', span = w => D.span(w[0], w[1]); let head, p = '';
  if (s === 'open') { head = fit.near ? 'It fits' : 'You’re free then'; p = fit.near ? 'Close to ' + (fit.near.title || 'something') + ' (' + D.span(fit.near.s, fit.near.e) + '), but it fits.' : 'Nothing on ' + (WEB ? 'the family’s' : 'your') + ' calendar then.'; }
  else if (s === 'iffy') { head = fit.car ? 'Fine from the car, before bed' : WEB ? 'If you’re home in time' : 'If ' + (herName() || 'she') + '’s home in time'; p = cap(hers()) + ' work day: family time is ' + span(fit.w) + '.' + (fit.car ? ' A drive-through is short and fine in pajamas, so it can run a little later.' : ''); }
  else if (s === 'out') { head = outWords(fit); p = 'Family time that day is ' + span(fit.w) + '.'; }
  else if (s === 'clash') { head = fit.by?.title ? 'Clashes with ' + fit.by.title : 'Busy then'; p = fit.by ? (fit.by.s <= 0 && fit.by.e >= 1440 ? 'All day' : D.span(fit.by.s, fit.by.e)) + ', on ' + (WEB ? 'the family’s' : 'your') + ' calendar.' : 'Busy then, on ' + theirs() + ' calendar.'; }
  else { head = A && S.calState !== 'granted' ? 'Your calendar isn’t connected' : WEB && !S.cal ? 'Not checked yet' : 'Too far ahead to check'; p = A && S.calState !== 'granted' ? '' : WEB && !S.cal ? 'Once your phones are paired, his phone checks what fits the family.' : WEB ? 'The calendars are read six weeks ahead.' : 'Your calendar isn’t read this far ahead.'; }   // 2.7: her app, before his phone shares what fits
  return { s, head, p };
};
// When's first line: the answer, with its reason, and a way to connect the calendar where it isn't
const fitRow = (r, fit, ask) => { const f = fitText(r, fit), k = FITCHIP[f.s][2];
  return '<div class="fitrow fit-' + k + '">' + (f.p ? '<p>' + esc(f.p) + '</p>' : '') + (f.s === 'none' && A && S.calState !== 'granted' ? '<button class="linkbtn" data-act="' + (S.calState === 'blocked' ? 'settings' : 'askcal') + '">Connect your calendar</button>' : '') + ask + '</div>'; };
const sheetView = id => {
  const r = find(id); if (!r) return '';
  const t = today(), k = D.KINDS[r.kind], a = aboutOf(r), kn = D.knownOf(r), c = crowd(r), fit = D.fitOf(r, S.cal), w = D.weatherAt(r, S.wx), risk = D.riskOf(r, S.wx, a), out = D.isOutdoor(r, a), on = !!S.saved[r.id], pl = S.places.map?.[D.placeOf(r)] ?? null;
  const others = S.events.filter(x => D.seriesOf(x) === D.seriesOf(r) && x.id !== r.id && x.day >= t).sort(byTime), img = a?.img || pl?.img || '', dd = r.day - t, ks = '--kd:' + k.deep + ';--ke:' + k.end + ';--kl:' + k.light;
  const plan = WEB ? null : S.plans[planIdOf('ev', r.id, r.day)] ?? null, ahead = !r.deal && r.day >= t, paired = !!(P?.ready && P.paired());
  const rel = dd === 0 ? 'Today' : dd === 1 ? 'Tomorrow' : dd < 0 ? 'Already happened' : '';
  let h = '<div class="banner" style="' + ks + '"><div class="orb" style="width:240px;height:240px;left:-60px;top:-40px"></div><div class="orb" style="width:140px;height:140px;left:44%;top:30%"></div><div class="art">' + ic(k.icon) + '</div>' + (img ? '<img src="' + esc(img) + '" alt="" referrerpolicy="no-referrer">' : '') +
    '<div class="bar2"><button class="round" data-act="close" aria-label="Back">' + ic('left') + '</button><span class="grow"></span><button class="round" data-act="sendopen" data-k="ev" data-id="' + esc(r.id) + '" data-m="share" aria-label="Share">' + ic('share') + '</button><button class="round' + (on ? ' on' : '') + '" data-act="save" data-id="' + esc(r.id) + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Saved' : 'Save') + '">' + ic('star') + '</button></div></div>';
  h += '<div class="sheet-body ev2" style="' + ks + '"><span class="kindpill">' + ic(k.icon) + esc(k.name) + '</span>' + (isNew(r) ? ' <span class="tag new" style="height:30px;border-radius:15px">New this week</span>' : '') + '<h1>' + esc(r.title) + '</h1>' +
    '<div class="ev-when">' + esc((rel ? rel + ', ' : '') + D.sayDay(r.day, { weekday: 'short', month: 'short', day: 'numeric' }) + ' · ' + when(r)) + (r.end > r.start && r.start >= 0 ? '<span>' + esc(length(r.end - r.start)) + '</span>' : '') + '</div>';
  // how you get in, then Directions (2.9)
  const e = entryOfEv(r, plan), ed = 'data-k="ev" data-id="' + esc(r.id) + '"', there = kn ? kn.where.split(',')[0] : r.place || 'Lexington', far = r.town ? (TOWNMIN[r.town] ?? 45) + ' min away' : '';
  h += actRow(e, ed, r.deal ? dirTile('', 'At each restaurant') : dirTile('data-act="dir" data-id="' + esc(r.id) + '"', there + (far ? ' · ' + far : '')));
  h += bookAsk('ev', r.id, e, !!plan);
  if (r.deal) return h + '<div class="box"><h3>Kids eat free or cheap</h3><p style="margin-top:0">Lex Fun 4 Kids keeps a list of the restaurants with kids’ meal deals, day by day. Their page has today’s.</p></div>' + srcRow(r) + '</div>' + evBar(r, plan, ahead, paired) + sendSheet();   // 2.7
  // 2.10: AT A GLANCE: the six things asked first, as answers. A tap goes to the section with the rest
  const f = fitText(r, fit), fc = FITCHIP[f.s], ac = D.actOf(r, a), hard = hardFor(r), late = plan?.late ?? 0;
  const lv = ahead && r.start >= 0 && !(dd === 0 && r.start <= clock()) ? leaveOf(plan ?? { src: 'ev', ref: r.id, day: r.day, start: r.start }) + late : null, ages = ageShort(a?.ages) || (r.tots ? 'Little ones' : '');
  h += atGlance([
    ahead ? { i: fc[0], k: 'Fits?', v: fc[1], s: f.head, c: 'f-' + fc[2], to: 'sec-when' } : null,
    lv != null ? { i: 'car', k: 'Leave', v: D.hm(lv), s: 'there by ' + D.hm(r.start + late), to: 'sec-when' } : { i: 'clock', k: 'When', v: dd < 0 ? 'Over' : r.start < 0 ? 'All day' : 'Under way', s: when(r), to: 'sec-when' },
    { i: 'smile', k: 'Ages', v: ages || 'Not listed', s: /^\d/.test(ages) ? 'years' : '', to: 'sec-expect' },
    { i: 'users', k: 'Crowd', v: c.word, s: 'estimate', c: 'c' + c.level, to: 'sec-expect' },
    { i: 'walk', k: 'Activity', v: ['', 'Low', 'Medium', 'High'][ac.n], s: hard ? 'Hard with a little one' : '', c: 'a' + ac.n + (hard ? ' warn' : ''), to: 'sec-expect' },
    w ? { svg: I.sky(w.sky, '', r.start >= 0 && w.set > 0 && r.start > w.set), k: 'Weather', v: deg(w.t), s: risk ? (risk.k === 'k' ? 'Frigid' : risk.k === 'h' ? 'Very hot' : D.WET[risk.k] + ' likely') : D.SKYWORD[w.sky], c: risk ? 'bad' : '', to: 'sec-expect' } : { svg: I.sky('partly'), k: 'Weather', v: '–', s: r.day - t > 15 ? 'Not this far out' : 'No forecast yet', to: 'sec-expect' }]);
  // YOUR PLAN, once planned: the steps (planned, booked, packed, done), who has it, moving it, getting ready, or not going after all
  const ask = paired && ahead && !askOf(r.id) ? '<button class="btn glass sm" data-act="ask" data-id="' + esc(r.id) + '">' + ic('chat') + 'Ask ' + esc(askName() || (WEB ? 'him' : 'her')) + '</button>' : '';
  if (!WEB && ahead && plan) h += plan.maybe
    ? dsec('sec-plan', 'adjust', 'Your plan', 'Penciled in: a maybe', '<p class="dsec-p">Not in your calendar yet. Make it a yes when you both say so.</p>' + ask + '<button class="linkbtn" data-act="unplan" data-p="' + esc(plan.id) + '">Take it off</button>', 'dplan planbox')
    : dsec('sec-plan', 'check', 'Your plan', esc('Planned: ' + pickDay(r.day) + (r.start >= 0 ? ' at ' + D.hm(r.start) : '')), '<p class="dsec-p">It’s on Now, in Our week' + (plan.cal ? ' and in your calendar.' : '.') + '</p>' + progLine(plan) + bookStep('ev', r.id, e, plan.id) + ask + ownBox(plan) + moveBox(plan, others) + locAsk() +
      (dd <= 7 ? '<button class="btn glass sm" data-act="outing" data-p="' + esc(plan.id) + '">' + ic('bag') + 'Get ready: packing and times</button>' : '') + '<button class="linkbtn" data-act="unplan" data-p="' + esc(plan.id) + '">Not going after all</button>', 'dplan planbox');
  h += dayOfBox(r) + notesBox(rateKey({ src: 'ev', ref: r.id, title: r.title }));   // 2.0: your own notes from last time, first
  if (askOf(r.id)) h += askBox(r);
  const K = evKnow(r, a, w, risk, c, out, others, kn), by = g => K.filter(x => x.g === g);
  // WHEN: does it fit (and why), the visit from leaving to the end, and its other days
  const anchors = [...evAnchors(r), ...(lv != null ? [{ at: lv, s: 'Leave home', anchor: true }] : [])];
  let wb = ahead ? fitRow(r, fit, plan ? '' : ask) : '';
  wb += kTime(by('when').filter(x => x.at != null), anchors) + kList(by('when').filter(x => x.at == null));
  if (others.length) wb += '<div class="odates"><span>' + esc(others.length >= 2 ? 'On ' + (others.length + 1) + ' days, through ' + D.sayDay(others[others.length - 1].day, { month: 'short', day: 'numeric' }) + (kn?.closed?.length ? ', closed Christmas Day' : '') : 'Also on') + '</span><div class="dates">' + others.slice(0, 12).map(o => { const fo = D.fitOf(o, S.cal), say = esc(D.sayDay(o.day, { weekday: 'short' }) + (o.start < 0 ? '' : ' ' + D.hm(o.start)));
    return '<button data-act="open" data-id="' + esc(o.id) + '"' + (fo.s === 'clash' || fo.s === 'out' ? ' class="clash" aria-label="' + esc(shortDay(o.day) + ', ' + (fo.s === 'out' ? outWords(fo).toLowerCase() : 'clashes with your plans')) + '"' : fo.s === 'iffy' ? ' class="iffy" aria-label="' + esc(shortDay(o.day) + ', iffy: ' + hers() + ' work day') + '"' : '') + '><b>' + esc(D.sayDay(o.day, { month: 'short', day: 'numeric' })) + '</b><span>' + say + '</span></button>'; }).join('') + '</div></div>';
  h += dsec('sec-when', 'calendar', 'When', esc(ahead ? f.head : dd < 0 ? 'This one has happened' : 'Today'), wb);
  // WHERE: the place (a tap: directions), getting there, and the place's own story, folded away
  const addr = kn ? kn.addr.replace(/,?\s*KY,?\s*\d{5}(-\d{4})?$/i, '').replace(/,\s*Lexington$/i, '') + (kn.where.includes(',') ? ', at the' + kn.where.slice(kn.where.indexOf(',') + 1).replace(/^\s*/, ' ') : '')
    : r.src === 'L' ? [a?.room, 'Lexington Public Library'].filter(Boolean).join(' · ') : a?.addr && a.addr !== r.place ? a.addr.replace(r.place + ', ', '').replace(/,?\s*KY,?\s*\d{5}(-\d{4})?$/i, '').replace(/,\s*Lexington$/i, '') : r.town ? 'Day trip from Lexington' : 'Lexington, KY';
  let pb = '<button class="dwrow" data-act="dir" data-id="' + esc(r.id) + '" aria-label="' + esc('Directions to ' + there + ', ' + addr) + '">' + ic('pin') + '<span><b>' + esc(addr) + '</b><i>Get directions</i></span>' + ic('right', 'chev') + '</button>';
  pb += kList(by('go'), 'kbar');
  if (pl?.text) pb += dfold('place:' + D.placeOf(r), 'About ' + (pl.title || there), '<div class="place">' + (pl.img ? '<img src="' + esc(pl.img) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' : '') + '<p class="about" style="font-size:14px">' + esc(pl.text.length > 320 ? pl.text.slice(0, 320).replace(/\s+\S*$/, '') + '…' : pl.text) + '</p></div><button class="linkbtn" data-act="url" data-url="' + esc(pl.url) + '">' + ic('web') + 'Read on Wikipedia</button>');
  h += dsec('sec-where', 'pin', 'Where', esc(there + (far ? ' · ' + far : '')), pb);
  // WHAT TO EXPECT: who it's for, the crowd, how active, the weather, what to bring, little ones
  const dry = risk ? others.find(o => !D.riskOf(o, S.wx, a) && D.wxDay(S.wx, o.day)) : null, aw = ['', 'low', 'medium', 'high'][ac.n];
  const io = r.drive || D.driveThru(r) ? ['car', 'Drive-thru'] : out ? ['tree', 'Outdoors'] : ['house', 'Indoors'];
  const agT = a?.agesLong && a.agesLong.length <= 26 ? a.agesLong : a?.ages;   // one ages tag, the fuller wording when it fits
  let xb = '<div class="xfor">' + (agT ? '<span class="tag">' + ic('smile') + esc(agT) + '</span>' : r.tots ? '<span class="tag">' + ic('smile') + 'Little ones</span>' : '') + '<span class="tag">' + ic(io[0]) + io[1] + '</span></div>' + (a?.agesLong && a.agesLong !== agT ? '<p class="dsec-p">Ages: ' + esc(a.agesLong) + '</p>' : '');
  xb += crowdRow(c, 'An estimate for when it’s on', '', 'crowd:' + r.id, 'No attendance numbers are published for these events, so this adds up what usually moves crowds: the day and hour, the school calendar, holidays, weather, price and how often it repeats.');
  xb += actRowX(ac.n, ac.why, hard, 'An estimate from the event’s title, kind and place.');
  xb += w ? wxRowX(I.sky(w.sky, '', r.start >= 0 && w.set > 0 && r.start > w.set), deg(w.t), '', esc(D.SKYWORD[w.sky] + ' · feels ' + deg(w.a) + (w.p >= 10 ? ' · ' + w.p + '% chance of ' + (w.sky === 'snow' ? 'snow' : 'rain') : '')), risk ? '<span class="no">' + esc(riskWords(risk)) + '</span>' + (dry ? ' <span class="ok">' + esc(shortDay(dry.day) + ' looks drier') + '</span>' : '') : out ? '<span class="ok">Fine for outside</span>' : '<span>Indoors: the weather won’t matter much</span>')
    : wxRowX(I.sky('partly'), '–', '', esc(r.day - t > 15 ? 'The forecast reaches 16 days ahead.' : 'No forecast yet.'), '');
  xb += kGroup('wear', 'bag', 'Bring', kTiles(by('wear'))) + kGroup('kids', 'smile', 'For little ones', kList(by('kids'))) + kGroup('rules', 'alert', 'Rules', kRules(by('rules')));
  h += dsec('sec-expect', 'sparkle', 'What to expect', esc(c.word + ' · ' + aw + ' activity' + (w ? ' · ' + deg(w.t) + (risk ? ', ' + (risk.k === 'k' ? 'frigid' : risk.k === 'h' ? 'very hot' : D.WET[risk.k].toLowerCase()) : '') : '')), xb);
  // ABOUT: its own words (the first sentence as the heading), what's there, and where it's listed
  const txt = a?.text ?? '', lead = (/^[^.!?\n]{12,140}[.!?](\s|$)/.exec(txt)?.[0] ?? '').trim(), rest = lead ? txt.slice(lead.length).trim() : txt;
  let ab = '';
  if (txt) { const long = rest.length > 360 && !S.more[r.id]; ab += rest ? '<div class="about' + (long ? ' cut' : '') + '">' + esc(rest) + '</div>' + (long ? '<button class="linkbtn" data-act="moretext" data-id="' + esc(r.id) + '">Read more' + ic('down') + '</button>' : '') : ''; }
  else if (r.src === 'K' && !WEB) ab += S.failed[r.id] ? '<p class="dsec-p">The details didn’t load.</p><button class="linkbtn" data-act="retry" data-id="' + esc(r.id) + '">' + ic('refresh') + 'Try again</button>' : '<div class="skel thin"></div><div class="skel thin" style="width:85%"></div><div class="skel thin" style="width:60%"></div>';
  const saysIt = /times (can|may) change|subject to change|check with the organi[sz]er|confirm (the )?(times|details)/i.test(txt);   // its own words already carry the caveat: no second one
  ab += kGroup('more', 'sparkle', 'What’s there', kList(by('more'))) + srcRow(r) + kFine(by('fine').filter(x => !(saysIt && /times can change|check the event/i.test(x.s))));
  h += dsec('sec-about', 'info', 'About', esc(lead || (txt ? '' : k.name + ', from ' + srcName(r))), ab) + '</div>';
  return h + evBar(r, plan, ahead, paired) + sendSheet();
};
// MOVE IT, NOT CANCEL (idea 3): other good nights of its run, one tap moves the plan (and its calendar entry); paired, her app has it at once
const moveBox = (plan, others) => {
  const L = others.filter(o => o.day !== plan.day && !o.deal && !plansOn(o.day).length && ['open', 'iffy'].includes(D.fitOf(o, S.cal).s)).slice(0, 4);
  return L.length ? '<div class="movebox"><span>' + ic('repeat') + 'Move it to</span><div class="mchips">' + L.map(o => '<button class="chip2" data-act="move" data-p="' + esc(plan.id) + '" data-id="' + esc(o.id) + '">' + esc(D.sayDay(o.day, { weekday: 'short', month: 'short', day: 'numeric' }) + (o.start >= 0 && o.start !== plan.start ? ', ' + D.hm(o.start) : '')) + '</button>').join('') + '</div></div>' : '';
};
// the bar at the bottom: Plan it (its arrow: Calendar only, Pencil it in, Ask her) and Invite. Planned, it's the calendar and Invite
const evBar = (r, plan, ahead, paired) => {
  const id = esc(r.id), inv = (m, main) => '<button class="act ' + (main ? 'main' : 'wide') + '" data-act="sendopen" data-k="ev" data-id="' + id + '" data-m="' + m + '">' + ic(m === 'invite' ? 'userplus' : 'share') + (m === 'invite' ? 'Invite' : 'Share') + '</button>';
  if (WEB) return '<div class="actions ev"><button class="act main" data-act="addcal" data-id="' + id + '">' + ic('calplus') + 'Add to calendar</button>' + inv(ahead ? 'invite' : 'share') + '</div>';
  if (!ahead) return '<div class="actions ev">' + inv('share') + (r.url ? '<button class="act wide" data-act="url" data-url="' + esc(r.url) + '">' + ic('web') + 'Their page</button>' : '') + '</div>';
  if (plan && !plan.maybe) return '<div class="actions ev">' + (plan.cal ? '<button class="act wide" data-act="calopen" data-c="' + esc(plan.cal) + '">' + ic('check') + 'On your calendar</button>' : '<span class="act wide off">' + ic('check') + 'Planned</span>') + inv('invite', true) + '</div>';
  if (plan) return '<div class="actions ev"><button class="act main" data-act="mkyes" data-p="' + esc(plan.id) + '">' + ic('check') + 'Make it a yes</button>' + inv('invite') + '</div>';
  const menu = S.evMore === r.id ? '<div class="evmenu" role="menu"><button role="menuitem" data-act="addcal" data-id="' + id + '">' + ic('calplus') + '<span><b>Calendar only</b><i>In your calendar, not in your plans</i></span></button>' +
    '<button role="menuitem" data-act="pencil" data-id="' + id + '" data-d="' + r.day + '">' + ic('adjust') + '<span><b>Pencil it in</b><i>A maybe, until you both say yes</i></span></button>' +
    (paired && !askOf(r.id) ? '<button role="menuitem" data-act="ask" data-id="' + id + '">' + ic('chat') + '<span><b>Ask ' + esc(askName() || 'her') + '</b><i>Yes, no or a message, in ' + esc(askName() ? askName() + '’s' : 'her') + ' app</i></span></button>' : '') + '</div>' : '';
  return menu + '<div class="actions ev"><div class="planit" role="group" aria-label="Plan it"><button class="act main" data-act="plan" data-id="' + id + '">' + ic('calplus') + 'Plan it</button><button class="act main sq" data-act="evmore" data-id="' + id + '" aria-label="More ways to plan it" aria-expanded="' + (S.evMore === r.id) + '">' + ic('down') + '</button></div>' + inv('invite') + '</div>';
};
// SHARING AND CALENDARS on the phone, or in her app's browser (the system share sheet; Google Calendar, filled in)
const shareOut = (title, text) => { if (A) { A.share(title, text); return; } if (navigator.share) navigator.share({ title, text }).catch(() => { }); else navigator.clipboard?.writeText(text).then(() => toast('Copied')).catch(() => { }); };
const calAdd = o => {
  if (A) { A.addEvent(JSON.stringify(o)); return; }
  const z = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''), d8 = ms => z(ms).slice(0, 8);
  window.open('https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(o.title) + '&dates=' + (o.allDay ? d8(o.begin) + '/' + d8(o.end) : z(o.begin) + '/' + z(o.end)) + '&location=' + encodeURIComponent(o.where || '') + '&details=' + encodeURIComponent(o.about || ''), '_blank');
};

