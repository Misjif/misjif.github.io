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
  if (D.driveThru(r)) t.push(['car', 'You stay in your car. The line is longest right after dark on weekends.']);
  if (c.level === 3) t.push(['clock', 'Very busy is likely: arrive 30 minutes early, or come late.']); else if (c.level === 2) t.push(['clock', 'Busy is likely: arriving 15 minutes early helps.']);
  const bk = D.bookOf(r, a, r.src === 'L' ? S.reg[r.lid] : null, today(), now());
  if (bk) t.push(['signup', bk.how + ': ' + bookWords(bk).toLowerCase() + '. ' + bk.why + '.']);
  if (risk) { const dry = others.find(o => !D.riskOf(o, S.wx, a) && D.wxDay(S.wx, o.day)); t.push(['alert', riskWords(risk) + (dry ? '. ' + shortDay(dry.day) + ' looks drier.' : '.')]); }
  else if (out && w && w.a <= 5) t.push(['shirt', 'Dress warm: it should feel like ' + deg(w.a) + '.']);
  else if (out && w && w.a >= 30) t.push(['drop', 'Bring water: it should feel like ' + deg(w.a) + '.']);
  if (out && x?.set > 0 && r.start >= 0 && (r.end > r.start ? r.end : r.start + 60) > x.set + 20 && !D.driveThru(r)) t.push(['sunset', 'It gets dark at ' + D.hm(x.set + 25) + ': a flashlight helps on the way out.']);
  if (/\blights?\b/i.test(r.title) && x?.set > 0) t.push(['sunset', 'Lights look best after ' + D.hm(x.set + 30) + '.']);
  if (r.tots || (String(a?.ages ?? '').split(/,\s*/).every(x => /bab|toddler|infant/i.test(x)) && /bab|toddler|infant/i.test(a?.ages ?? ''))) t.push(['smile', 'Made with babies and toddlers in mind.']);
  if (r.src === 'K') t.push(['info', 'Times can change: check the event’s page before you go.']);
  return t;
};
const sheetView = id => {
  const r = find(id); if (!r) return '';
  const t = today(), k = D.KINDS[r.kind], a = aboutOf(r), kn = D.knownOf(r), c = crowd(r), fit = D.fitOf(r, S.cal), w = D.weatherAt(r, S.wx), risk = D.riskOf(r, S.wx, a), out = D.isOutdoor(r, a), on = !!S.saved[r.id], pl = S.places.map?.[D.placeOf(r)] ?? null;
  const others = S.events.filter(x => D.seriesOf(x) === D.seriesOf(r) && x.id !== r.id && x.day >= t).sort(byTime), img = a?.img || pl?.img || '', dd = r.day - t;
  const rel = dd === 0 ? 'Today' : dd === 1 ? 'Tomorrow' : dd > 1 ? 'In ' + dd + ' days' : 'Already happened';
  let h = '<div class="banner" style="--kd:' + k.deep + ';--ke:' + k.end + ';--kl:' + k.light + '"><div class="orb" style="width:240px;height:240px;left:-60px;top:-40px"></div><div class="orb" style="width:140px;height:140px;left:44%;top:30%"></div><div class="art">' + ic(k.icon) + '</div>' + (img ? '<img src="' + esc(img) + '" alt="" referrerpolicy="no-referrer">' : '') +
    '<div class="bar2"><button class="round" data-act="close" aria-label="Back">' + ic('left') + '</button><button class="round' + (on ? ' on' : '') + '" data-act="save" data-id="' + esc(r.id) + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Saved' : 'Save') + '">' + ic('star') + '</button></div></div>';
  h += '<div class="sheet-body" style="--kd:' + k.deep + ';--ke:' + k.end + ';--kl:' + k.light + '"><span class="kindpill">' + ic(k.icon) + esc(k.name) + '</span>' + (isNew(r) ? ' <span class="tag new" style="height:30px;border-radius:15px">New this week</span>' : '') + '<h1>' + esc(r.title) + '</h1>';
  h += '<div class="facts"><div class="fact">' + ic('calendar') + '<div><b>' + esc(longDay(r.day)) + '</b><span>' + esc(when(r) + (r.end > r.start && r.start >= 0 ? ' · ' + length(r.end - r.start) : '') + ' · ' + rel) + '</span></div></div>' +
    '<div class="fact">' + ic('pin') + '<div>' + (kn ? '<b>' + esc(kn.where) + '</b><span>' + esc(kn.addr.replace(/, Lexington, KY \d{5}$/, '')) + '</span>' : '<b>' + esc(r.place || 'Lexington') + (r.town ? ', ' + esc(r.town) : '') + '</b><span>' + esc(r.src === 'L' ? [a?.room, 'Lexington Public Library'].filter(Boolean).join(' · ') : a?.addr && a.addr !== r.place ? a.addr.replace(r.place + ', ', '') : r.town ? 'Day trip from Lexington' : 'Lexington, KY') + '</span>') + '</div><button class="btn glass" data-act="dir" data-id="' + esc(r.id) + '">' + ic('go') + 'Directions</button></div></div>';
  h += askBox(r);
  if (!WEB) h += planBox(r);
  const chips = [];
  if (r.free) chips.push('<span class="tag free">' + ic('tag') + 'Free</span>'); else if (r.cost || a?.cost) chips.push('<span class="tag">' + ic('tag') + esc(r.cost || a.cost) + '</span>');
  if (a?.ages) chips.push('<span class="tag">' + ic('smile') + esc(a.ages) + '</span>'); else if (r.tots) chips.push('<span class="tag">' + ic('smile') + 'Little ones</span>');
  chips.push(D.driveThru(r) ? '<span class="tag">' + ic('car') + 'Drive-thru</span>' : out ? '<span class="tag">' + ic('tree') + 'Outdoors</span>' : '<span class="tag">' + ic('house') + 'Indoors</span>');
  if (a?.signup) chips.push('<span class="tag">' + ic('signup') + 'Sign-up needed</span>');
  if (others.length >= 2) chips.push('<span class="tag">' + ic('repeat') + 'On ' + (others.length + 1) + ' days</span>');
  h += '<div class="chiprow">' + chips.join('') + '</div>';
  // the calendar and the weather, side by side
  const calBox = fit.s === 'open' ? '<div class="big-line ok">' + ic('check') + '<b>You’re free</b></div><p>' + (fit.near ? 'Close to ' + esc(fit.near.title || 'something') + ' (' + D.span(fit.near.s, fit.near.e) + '), but it fits.' : 'Nothing on your calendar then.') + '</p>'
    : fit.s === 'iffy' ? '<div class="big-line iffy">' + ic('alert') + '<b>Iffy</b></div><p>' + esc(cap(hers()) + ' work day: family time is ' + D.span(fit.w[0], fit.w[1]) + ', if ' + (herName() || 'she') + '’s home in time.' + (fit.car ? ' A drive-through is short and fine in pajamas, so it can run a little later, before bed.' : '')) + '</p>'
    : fit.s === 'out' ? '<div class="big-line out">' + ic('alert') + '<b>Not for the family</b></div><p>' + esc((fit.why === 'shift' ? 'It’s during ' + hers() + ' shift.' : 'It’s too close to bedtime.') + ' Family time that day is ' + D.span(fit.w[0], fit.w[1]) + '.') + '</p>'
    : fit.s === 'clash' ? '<div class="big-line no">' + ic('calx') + '<b>Clashes</b></div><p>' + esc(fit.by ? (fit.by.title || 'Busy') + ', ' + (fit.by.s <= 0 && fit.by.e >= 1440 ? 'all day' : D.span(fit.by.s, fit.by.e)) : 'Busy then, on ' + theirs() + ' calendar') + '</p>'
    : A && S.calState !== 'granted' ? '<div class="big-line">' + ic('calendar') + '<b>Not checked</b></div><p><button class="linkbtn" data-act="' + (S.calState === 'blocked' ? 'settings' : 'askcal') + '" style="margin:0">Connect your calendar</button></p>' : '<div class="big-line">' + ic('calendar') + '<b>Not checked</b></div><p>Your calendar isn’t read this far ahead.</p>';
  const wxBox = w ? '<div class="big-line">' + I.sky(w.sky, '', r.start >= 0 && w.set > 0 && r.start > w.set) + '<b>' + deg(w.t) + '</b></div><p>' + esc(D.SKYWORD[w.sky]) + ' · feels ' + deg(w.a) + (w.p >= 10 ? ' · ' + w.p + '% chance of ' + (w.sky === 'snow' ? 'snow' : 'rain') : '') + (risk ? '' : out ? '<br><span class="ok">Fine for outside</span>' : '') + (risk ? '<br><span class="no">' + esc(riskWords(risk)) + '</span>' : '') + '</p>' : '<div class="big-line">' + I.sky('partly') + '<b>–</b></div><p>' + (r.day - t > 15 ? 'The forecast reaches 16 days ahead.' : 'No forecast yet.') + '</p>';
  h += '<div class="pair"><div class="box"><h3>' + (WEB ? 'The family’s calendar' : 'Your calendar') + '</h3>' + calBox + '</div><div class="box"><h3>Weather then</h3>' + wxBox + '</div></div>';
  // the crowd
  h += '<div class="box"><h3>How busy</h3><div class="gauge">' + gauge(c) + '<div class="lv"><b class="c' + c.level + '">' + esc(c.word) + '</b><span>Estimate</span></div></div><ul class="reasons">' +
    c.reasons.map(x => '<li>' + (x.n > 0 ? ic('up2', 'u') : x.n < 0 ? ic('down2', 'd') : ic('dot', 'z')) + '<span>' + esc(x.why) + '</span></li>').join('') + '</ul><div class="fine">No attendance numbers are published for these events, so this adds up what usually moves crowds: the day and hour, the school calendar, holidays, weather, price and how often it repeats.</div></div>';
  const ac = D.actOf(r, a); h += actBox(ac.n, ac.why, hardFor(r), 'An estimate from the event’s title, kind and place.');
  const tips = [...(kn?.tips ?? []), ...tipsFor(r, a, w, risk, c, out, others)];
  if (tips.length) h += '<div class="box"><h3>Good to know</h3><ul class="tiplist">' + tips.map(([i, s]) => '<li>' + ic(i) + '<span>' + esc(s) + '</span></li>').join('') + '</ul></div>';
  // the event's own words
  if (a?.text) { const long = a.text.length > 420 && !S.more[r.id]; h += '<div class="box"><h3>About</h3><div class="about' + (long ? ' cut' : '') + '">' + esc(a.text) + '</div>' + (long ? '<button class="linkbtn" data-act="moretext" data-id="' + esc(r.id) + '">Read more' + ic('down') + '</button>' : '') + (a.agesLong && a.agesLong !== a.ages ? '<p>Ages: ' + esc(a.agesLong) + '</p>' : '') + '</div>'; }
  else if (r.src === 'K' && !r.deal && !WEB) h += '<div class="box"><h3>About</h3>' + (S.failed[r.id] ? '<p>The details didn’t load.</p><button class="linkbtn" data-act="retry" data-id="' + esc(r.id) + '">' + ic('refresh') + 'Try again</button>' : '<div class="skel thin"></div><div class="skel thin" style="width:85%"></div><div class="skel thin" style="width:60%"></div>') + '</div>';
  if (others.length) h += '<div class="box"><h3>Other dates</h3><div class="dates">' + others.slice(0, 12).map(o => { const f = D.fitOf(o, S.cal), say = esc(D.sayDay(o.day, { weekday: 'short' }) + (o.start < 0 ? '' : ' ' + D.hm(o.start)));
    return '<button data-act="open" data-id="' + esc(o.id) + '"' + (f.s === 'clash' || f.s === 'out' ? ' class="clash" aria-label="' + esc(shortDay(o.day) + ', ' + (f.s === 'out' ? outWords(f).toLowerCase() : 'clashes with your plans')) + '"' : f.s === 'iffy' ? ' class="iffy" aria-label="' + esc(shortDay(o.day) + ', iffy: ' + hers() + ' work day') + '"' : '') + '><b>' + esc(D.sayDay(o.day, { month: 'short', day: 'numeric' })) + '</b><span>' + say + '</span></button>'; }).join('') + '</div></div>';
  if (pl?.text) h += '<div class="box"><h3>About the place</h3><div class="place">' + (pl.img ? '<img src="' + esc(pl.img) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' : '') + '<p class="about" style="font-size:14px">' + esc(pl.text.length > 320 ? pl.text.slice(0, 320).replace(/\s+\S*$/, '') + '…' : pl.text) + '</p></div><button class="linkbtn" data-act="url" data-url="' + esc(pl.url) + '">' + ic('web') + 'Read on Wikipedia</button></div>';
  h += '<div class="src">From ' + (r.src === 'L' ? 'the Lexington Public Library' : r.src === 'G' ? esc(r.from || D.GUIDE) : 'Lex Fun 4 Kids') + '</div></div>';
  const pcal = WEB ? null : S.plans[planIdOf('ev', r.id, r.day)]?.cal ?? null;   // 1.18
  h += '<div class="actions"><button class="act' + (on ? ' on' : '') + '" data-act="save" data-id="' + esc(r.id) + '" aria-pressed="' + on + '">' + ic('star') + (on ? 'Saved' : 'Save') + '</button>' + (pcal ? '<button class="act wide" data-act="calopen" data-c="' + esc(pcal) + '">' + ic('check') + 'On your calendar</button>' : '<button class="act' + (WEB ? ' main' : ' wide') + '" data-act="addcal" data-id="' + esc(r.id) + '">' + ic('calplus') + 'Add to calendar</button>') + '<button class="act" data-act="share" data-id="' + esc(r.id) + '">' + ic('share') + 'Share</button><button class="act" data-act="url" data-url="' + esc(r.url) + '">' + ic('web') + 'Page</button></div>';
  return h;
};
// SHARING AND CALENDARS on the phone, or in her app's browser (the system share sheet; Google Calendar, filled in)
const shareOut = (title, text) => { if (A) { A.share(title, text); return; } if (navigator.share) navigator.share({ title, text }).catch(() => { }); else navigator.clipboard?.writeText(text).then(() => toast('Copied')).catch(() => { }); };
const calAdd = o => {
  if (A) { A.addEvent(JSON.stringify(o)); return; }
  const z = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''), d8 = ms => z(ms).slice(0, 8);
  window.open('https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(o.title) + '&dates=' + (o.allDay ? d8(o.begin) + '/' + d8(o.end) : z(o.begin) + '/' + z(o.end)) + '&location=' + encodeURIComponent(o.where || '') + '&details=' + encodeURIComponent(o.about || ''), '_blank');
};

