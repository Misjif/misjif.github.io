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
const tipsFor = (r, a, w, risk, c, out, others) => {
  const t = [], x = D.wxDay(S.wx, r.day);
  if (r.drive || D.driveThru(r)) t.push(['car', 'You stay in your car. The line is longest right after dark on weekends.']);
  if (c.level === 3) t.push(['clock', 'Very busy is likely: arrive 30 minutes early, or come late.']); else if (c.level === 2) t.push(['clock', 'Busy is likely: arriving 15 minutes early helps.']);
  const bk = D.bookOf(r, a, r.src === 'L' ? S.reg[r.lid] : null, today(), now());
  if (bk) t.push(['signup', bk.how + ': ' + bookWords(bk).toLowerCase() + '. ' + bk.why + '.']);
  if (risk) { const dry = others.find(o => !D.riskOf(o, S.wx, a) && D.wxDay(S.wx, o.day)); t.push(['alert', riskWords(risk) + (dry ? '. ' + shortDay(dry.day) + ' looks drier.' : '.')]); }
  else if (out && w && w.a <= 5) t.push(['shirt', 'Dress warm: it should feel like ' + deg(w.a) + '.']);
  else if (out && w && w.a >= 30) t.push(['drop', 'Bring water: it should feel like ' + deg(w.a) + '.']);
  if (out && x?.set > 0 && r.start >= 0 && (r.end > r.start ? r.end : r.start + 60) > x.set + 20 && !r.drive && !D.driveThru(r)) t.push(['sunset', 'It gets dark at ' + D.hm(x.set + 25) + ': a flashlight helps on the way out.']);
  if (/\blights?\b/i.test(r.title) && x?.set > 0) t.push(['sunset', 'Lights look best after ' + D.hm(x.set + 30) + '.']);
  if (r.tots || (String(a?.ages ?? '').split(/,\s*/).every(x => /bab|toddler|infant/i.test(x)) && /bab|toddler|infant/i.test(a?.ages ?? ''))) t.push(['smile', 'Made with babies and toddlers in mind.']);
  if (r.src === 'K' || r.src === 'H') t.push(['info', 'Times can change: check the event’s page before you go.']);
  return t;
};
// where it's listed: its source, and (2.6) the other sources that list it too
const srcRow = r => '<div class="srcrow"><span>From <b>' + esc(srcName(r)) + '</b>' + (r.also?.length ? '<small>Also on ' + r.also.map(x => x.u ? '<button class="linkbtn" data-act="url" data-url="' + esc(x.u) + '">' + esc(x.n) + '</button>' : esc(x.n)).join(', ') + '</small>' : '') + '</span>' + (r.url ? '<button class="btn glass sm" data-act="url" data-url="' + esc(r.url) + '">' + ic('web') + 'Page</button>' : '') + '</div>';
// 2.0: the event page as drawn. The answer first (does it fit, when to leave, is it planned), then the facts, then the details.
// Save and Share sit over the picture; Plan it is the one yellow button, at the bottom, and its arrow has Calendar only, Pencil it in and Ask her
const FITCHIP = { open: ['check', 'Fits', 'g'], iffy: ['clock', 'Iffy', 'a'], out: ['alert', 'Not for the family', 'r'], clash: ['calx', 'Clashes', 'r'], none: ['calendar', 'Not checked', 'z'] };
const fitAnswer = (r, fit) => {
  const s = FITCHIP[fit.s] ? fit.s : 'none', span = w => D.span(w[0], w[1]); let head, p = '';
  if (s === 'open') { head = fit.near ? 'It fits' : 'You’re free then'; p = fit.near ? 'Close to ' + (fit.near.title || 'something') + ' (' + D.span(fit.near.s, fit.near.e) + '), but it fits.' : 'Nothing on ' + (WEB ? 'the family’s' : 'your') + ' calendar then.'; }
  else if (s === 'iffy') { head = fit.car ? 'Fine from the car, before bed' : WEB ? 'If you’re home in time' : 'If ' + (herName() || 'she') + '’s home in time'; p = cap(hers()) + ' work day: family time is ' + span(fit.w) + '.' + (fit.car ? ' A drive-through is short and fine in pajamas, so it can run a little later.' : ''); }
  else if (s === 'out') { head = outWords(fit); p = 'Family time that day is ' + span(fit.w) + '.'; }
  else if (s === 'clash') { head = fit.by?.title ? 'Clashes with ' + fit.by.title : 'Busy then'; p = fit.by ? (fit.by.s <= 0 && fit.by.e >= 1440 ? 'All day' : D.span(fit.by.s, fit.by.e)) + ', on ' + (WEB ? 'the family’s' : 'your') + ' calendar.' : 'Busy then, on ' + theirs() + ' calendar.'; }
  else head = A && S.calState !== 'granted' ? 'Your calendar isn’t connected' : WEB && !S.cal ? 'Not checked yet' : 'Too far ahead to check';   // 2.7: her app, before his phone shares what fits
  const [i, w, k] = FITCHIP[s];
  return '<div class="ans-h"><span class="chip2 ' + k + '">' + ic(i) + w + '</span><b>' + esc(head) + '</b></div>' + (p ? '<p>' + esc(p) + '</p>' : '') +
    (s === 'none' && A && S.calState !== 'granted' ? '<p><button class="linkbtn" data-act="' + (S.calState === 'blocked' ? 'settings' : 'askcal') + '" style="margin:0">Connect your calendar</button></p>' : s === 'none' ? '<p>' + (WEB && !S.cal ? 'Once your phones are paired, his phone checks what fits the family.' : WEB ? 'The calendars are read six weeks ahead.' : 'Your calendar isn’t read this far ahead.') + '</p>' : '');
};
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
  if (r.deal) return h + '<div class="box"><h3>Kids eat free or cheap</h3><p style="margin-top:0">Lex Fun 4 Kids keeps a list of the restaurants with kids’ meal deals, day by day. Their page has today’s.</p></div>' + srcRow(r) + '</div>' + evBar(r, plan, ahead, paired) + sendSheet();   // 2.7
  // the answer: does it fit, when to leave, and whether it's planned
  h += '<section class="ans" aria-label="Does it fit">' + fitAnswer(r, fit);
  if (ahead && r.start >= 0 && !(dd === 0 && r.start <= clock())) { const lv = leaveOf(plan ?? { src: 'ev', ref: r.id, day: r.day, start: r.start }) + (plan?.late ?? 0); h += '<div class="ans-leave"><span class="k">Leave</span><b class="num">' + esc(D.hm(lv)) + '</b><span>there by ' + esc(D.hm(r.start + (plan?.late ?? 0))) + '</span></div>'; }
  if (!WEB && ahead) h += plan && !plan.maybe ? '<div class="planbox ans-plan"><div class="big-line ok">' + ic('check') + '<b>Planned</b></div><p>' + esc(pickDay(r.day) + (r.start >= 0 ? ' at ' + D.hm(r.start) : '')) + '. It’s on Now, in Our week' + (plan.cal ? ' and in your calendar.' : '.') + '</p>' + ownBox(plan) + moveBox(plan, others) + locAsk() + (dd <= 7 ? '<button class="btn glass sm" data-act="outing" data-p="' + esc(plan.id) + '">' + ic('bag') + 'Get ready: packing and times</button>' : '') + '<button class="linkbtn" data-act="unplan" data-p="' + esc(plan.id) + '">Not going after all</button></div>'
    : plan ? '<div class="planbox ans-plan"><div class="big-line">' + ic('adjust') + '<b>Penciled in</b></div><p>A maybe, not in your calendar yet. Make it a yes when you both say so.</p><button class="linkbtn" data-act="unplan" data-p="' + esc(plan.id) + '">Take it off</button></div>'
    : '<p class="ans-help">Plan it, and it shows on Now, in Our week' + (calWill() ? ' and in your calendar' : '') + '.</p>';
  h += '</section>' + dayOfBox(r) + notesBox(rateKey({ src: 'ev', ref: r.id, title: r.title }));   // 2.0: your own notes from last time, first
  h += '<div class="row two ev-row">' + (paired && ahead && !askOf(r.id) ? '<button class="btn glass" data-act="ask" data-id="' + esc(r.id) + '">' + ic('chat') + 'Ask ' + esc(askName() || (WEB ? 'him' : 'her')) + '</button>' : '') + '<button class="btn glass" data-act="dir" data-id="' + esc(r.id) + '">' + ic('go') + 'Directions</button></div>';
  if (askOf(r.id)) h += askBox(r);
  // the facts
  const chips = [], cost = r.free ? '' : (r.cost || a?.cost || '');
  if (r.free) chips.push('<span class="tag free">' + ic('tag') + 'Free</span>'); else if (cost) chips.push('<span class="tag">' + ic('tag') + esc(cost) + '</span>');
  if (a?.ages) chips.push('<span class="tag">' + ic('smile') + esc(a.ages) + '</span>'); else if (r.tots) chips.push('<span class="tag">' + ic('smile') + 'Little ones</span>');
  chips.push(r.drive || D.driveThru(r) ? '<span class="tag">' + ic('car') + 'Drive-thru</span>' : out ? '<span class="tag">' + ic('tree') + 'Outdoors</span>' : '<span class="tag">' + ic('house') + 'Indoors</span>');
  if (a?.signup) chips.push('<span class="tag">' + ic('signup') + 'Sign-up needed</span>');
  if (others.length >= 2) chips.push('<span class="tag">' + ic('repeat') + esc('On ' + (others.length + 1) + ' days, through ' + D.sayDay(others[others.length - 1].day, { month: 'short', day: 'numeric' }) + (kn?.closed?.length ? ', closed Christmas Day' : '')) + '</span>');
  h += '<div class="chiprow">' + chips.join('') + '</div>';
  // the weather then, and where
  const wxBox = w ? '<div class="big-line">' + I.sky(w.sky, '', r.start >= 0 && w.set > 0 && r.start > w.set) + '<b>' + deg(w.t) + '</b></div><p>' + esc(D.SKYWORD[w.sky]) + ' · feels ' + deg(w.a) + (w.p >= 10 ? ' · ' + w.p + '% chance of ' + (w.sky === 'snow' ? 'snow' : 'rain') : '') + (risk ? '' : out ? '<br><span class="ok">Fine for outside</span>' : '') + (risk ? '<br><span class="no">' + esc(riskWords(risk)) + '</span>' : '') + '</p>' : '<div class="big-line">' + I.sky('partly') + '<b>–</b></div><p>' + (r.day - t > 15 ? 'The forecast reaches 16 days ahead.' : 'No forecast yet.') + '</p>';
  const whereB = kn ? '<b>' + esc(kn.where.split(',')[0]) + '</b><p>' + esc(kn.addr.replace(/, Lexington, KY \d{5}$/, '') + (kn.where.includes(',') ? ', at the' + kn.where.slice(kn.where.indexOf(',') + 1).replace(/^\s*/, ' ') : '')) + '</p>'
    : '<b>' + esc((r.place || 'Lexington') + (r.town ? ', ' + r.town : '')) + '</b><p>' + esc(r.src === 'L' ? [a?.room, 'Lexington Public Library'].filter(Boolean).join(' · ') : a?.addr && a.addr !== r.place ? a.addr.replace(r.place + ', ', '') : r.town ? 'Day trip from Lexington' : 'Lexington, KY') + '</p>';
  h += '<div class="pair"><div class="box"><h3>Weather then</h3>' + wxBox + '</div><button class="box where" data-act="dir" data-id="' + esc(r.id) + '" aria-label="Directions"><h3>Where</h3>' + whereB + '</button></div>';
  // how busy
  h += '<div class="box"><h3>How busy</h3><div class="gauge">' + gauge(c) + '<div class="lv"><b class="c' + c.level + '">' + esc(c.word) + '</b><span>Estimate</span></div></div><ul class="reasons">' +
    c.reasons.map(x => '<li>' + (x.n > 0 ? ic('up2', 'u') : x.n < 0 ? ic('down2', 'd') : ic('dot', 'z')) + '<span>' + esc(x.why) + '</span></li>').join('') + '</ul><div class="fine">No attendance numbers are published for these events, so this adds up what usually moves crowds: the day and hour, the school calendar, holidays, weather, price and how often it repeats.</div></div>';
  const ac = D.actOf(r, a); h += actBox(ac.n, ac.why, hardFor(r), 'An estimate from the event’s title, kind and place.');
  const tips = [...(kn?.tips ?? []), ...tipsFor(r, a, w, risk, c, out, others)];
  if (tips.length) h += '<div class="box"><h3>Good to know</h3><ul class="tiplist">' + tips.map(([i, s]) => '<li>' + ic(i) + '<span>' + esc(s) + '</span></li>').join('') + '</ul></div>';
  // the details: the event's own words, its other dates, the place
  if (a?.text) { const long = a.text.length > 420 && !S.more[r.id]; h += '<div class="box"><h3>About</h3><div class="about' + (long ? ' cut' : '') + '">' + esc(a.text) + '</div>' + (long ? '<button class="linkbtn" data-act="moretext" data-id="' + esc(r.id) + '">Read more' + ic('down') + '</button>' : '') + (a.agesLong && a.agesLong !== a.ages ? '<p>Ages: ' + esc(a.agesLong) + '</p>' : '') + '</div>'; }
  else if (r.src === 'K' && !r.deal && !WEB) h += '<div class="box"><h3>About</h3>' + (S.failed[r.id] ? '<p>The details didn’t load.</p><button class="linkbtn" data-act="retry" data-id="' + esc(r.id) + '">' + ic('refresh') + 'Try again</button>' : '<div class="skel thin"></div><div class="skel thin" style="width:85%"></div><div class="skel thin" style="width:60%"></div>') + '</div>';
  if (others.length) h += '<div class="box"><h3>Other dates</h3><div class="dates">' + others.slice(0, 12).map(o => { const f = D.fitOf(o, S.cal), say = esc(D.sayDay(o.day, { weekday: 'short' }) + (o.start < 0 ? '' : ' ' + D.hm(o.start)));
    return '<button data-act="open" data-id="' + esc(o.id) + '"' + (f.s === 'clash' || f.s === 'out' ? ' class="clash" aria-label="' + esc(shortDay(o.day) + ', ' + (f.s === 'out' ? outWords(f).toLowerCase() : 'clashes with your plans')) + '"' : f.s === 'iffy' ? ' class="iffy" aria-label="' + esc(shortDay(o.day) + ', iffy: ' + hers() + ' work day') + '"' : '') + '><b>' + esc(D.sayDay(o.day, { month: 'short', day: 'numeric' })) + '</b><span>' + say + '</span></button>'; }).join('') + '</div></div>';
  if (pl?.text) h += '<div class="box"><h3>About the place</h3><div class="place">' + (pl.img ? '<img src="' + esc(pl.img) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' : '') + '<p class="about" style="font-size:14px">' + esc(pl.text.length > 320 ? pl.text.slice(0, 320).replace(/\s+\S*$/, '') + '…' : pl.text) + '</p></div><button class="linkbtn" data-act="url" data-url="' + esc(pl.url) + '">' + ic('web') + 'Read on Wikipedia</button></div>';
  h += srcRow(r) + '</div>';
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

