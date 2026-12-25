'use strict';
// Lexington Family Events 2.0: Our week: Saved, her work days with their windows, Book ahead.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (core.js first, shell.js last).
// SAVED (2.0: a part of Our week): what he starred, on the app or the widget, and the asks between them
const savedParts = () => {
  const t = today(), all = Object.values(S.saved).sort(byTime), next = all.filter(r => r.day >= t), past = all.filter(r => r.day < t), spots = IDS.LIST.filter(p => S.ideas[p.id]), AL = asksAll();
  return {
    asks: AL.length ? sec('Asks', AL.length, 'chat') + '<div class="asks flat">' + AL.map(askRow).join('') + '</div>' : '',
    next: sec('Saved', next.length, 'star', 'saved') + (next.length ? next.map(r => card(r, { leaf: true, risk: D.riskOf(r, S.wx, aboutOf(r)), fit: D.fitOf(r, S.cal) })).join('') : '<p class="quietline">' + (all.length || spots.length ? 'Nothing starred is coming up.' : 'Tap the star on any event or place to keep it here, with its weather and your calendar.') + '</p>'),
    rest: (spots.length ? sec('Saved places', spots.length, 'pin') + spots.map(p => ideaCard(p, t)).join('') : '') + (past.length ? sec('Already happened', past.length, 'clock') + past.map(r => card(r, { leaf: true })).join('') : ''),
  };
};

// PLAN: her work days, each with its family window, which he moves with two handles; the day's events sit on the track and
// turn yellow (inside, iffy) or red (outside) as he drags. Stored on the phone by day
const LO = 600, HI = 1200;   // the track: 10 AM to 8 PM
const at01 = m => (Math.min(HI, Math.max(LO, m)) - LO) / (HI - LO);
const dayEvents = d => S.events.filter(r => r.day === d && !r.deal).sort(byTime);
const marks = d => dayEvents(d).map(r => { const a = r.start < 0 ? 540 : r.start, e = r.start < 0 ? 1200 : r.end > r.start ? r.end : r.start + 60; if (e <= LO || a >= HI) return ''; const f = D.fitOf(r, S.cal); return '<i class="mk ' + f.s + '" style="left:' + (at01(a) * 100).toFixed(2) + '%;width:' + Math.max(1.6, (at01(e) - at01(a)) * 100).toFixed(2) + '%"></i>'; }).join('');
const winSum = d => { const ev = dayEvents(d).map(r => ({ r, f: D.fitOf(r, S.cal) })), iffy = ev.filter(x => x.f.s === 'iffy'), out = ev.filter(x => x.f.s === 'out').length;
  return (iffy.length ? '<b class="y">' + iffy.length + ' iffy</b> ' + esc(iffy.slice(0, 3).map(x => x.r.title + (x.r.start >= 0 ? ' ' + D.hm(x.r.start) : '')).join(', ')) + (iffy.length > 3 ? '…' : '') : '<b class="y">Nothing iffy</b>') + (out ? ' · <b class="r">' + out + ' out</b>' : ''); };
const winTop = d => { const w = winOf(d), kind = String(S.cal?.work?.[d]?.t ?? '').split(/\s+[–—-]\s+/)[1] ?? '';
  return '<b>' + esc(dayWord(d) === D.sayDay(d, { weekday: 'long' }) ? shortDay(d) : dayWord(d) + ', ' + D.sayDay(d, { month: 'short', day: 'numeric' })) + '</b>' + (kind ? '<span class="kind">' + esc(kind) + '</span>' : '') + '<span class="wv">' + esc(D.span(w[0], w[1])) + '</span>' + (S.wins[d] ? '<button class="linkbtn" data-act="wreset" data-d="' + d + '" aria-label="Back to ' + esc(D.span(D.WIN[0], D.WIN[1])) + '">' + ic('refresh') + 'Reset</button>' : ''); };
const winRow = (d, inline) => { const w = winOf(d);
  return '<section class="wrow' + (inline ? ' inline' : '') + '" data-d="' + d + '"><div class="wtop">' + winTop(d) + '</div>' +
    '<div class="range" style="--a:' + at01(w[0]) + ';--b:' + at01(w[1]) + '"><div class="track"><div class="fill"></div>' + marks(d) + '</div><span class="tip a" aria-hidden="true">' + D.hm(w[0]) + '</span><span class="tip b" aria-hidden="true">' + D.hm(w[1]) + '</span>' +
    '<input type="range" class="ra" min="' + LO + '" max="' + HI + '" step="15" value="' + w[0] + '" data-d="' + d + '" aria-label="Family time starts, ' + esc(shortDay(d)) + '" aria-valuetext="' + D.hm(w[0]) + '">' +
    '<input type="range" class="rb" min="' + LO + '" max="' + HI + '" step="15" value="' + w[1] + '" data-d="' + d + '" aria-label="Family time ends, ' + esc(shortDay(d)) + '" aria-valuetext="' + D.hm(w[1]) + '"></div>' +
    '<div class="ticks" aria-hidden="true"><span>10 AM</span><span>12</span><span>2 PM</span><span>4 PM</span><span>6 PM</span><span>8 PM</span></div><p class="wsum">' + winSum(d) + '</p></section>'; };
const setWin = (d, a, b) => { if (a === D.WIN[0] && b === D.WIN[1]) delete S.wins[d]; else S.wins[d] = [a, b]; for (const k in S.wins) if (+k < today()) delete S.wins[k]; store.set('wins', S.wins); if (S.cal) S.cal.win = S.wins; fresh(); };
const winLive = row => { const d = +row.dataset.d, w = winOf(d), r = row.querySelector('.range'); r.style.setProperty('--a', at01(w[0])); r.style.setProperty('--b', at01(w[1]));
  r.querySelector('.tip.a').textContent = D.hm(w[0]); r.querySelector('.tip.b').textContent = D.hm(w[1]); r.querySelector('.ra').setAttribute('aria-valuetext', D.hm(w[0])); r.querySelector('.rb').setAttribute('aria-valuetext', D.hm(w[1]));
  r.querySelector('.ra').style.zIndex = w[0] > (LO + HI) / 2 ? 3 : 2;   // a handle pushed far right stays on top, so it can come back
  r.querySelector('.track').innerHTML = '<div class="fill"></div>' + marks(d); row.querySelector('.wtop').innerHTML = winTop(d); row.querySelector('.wsum').innerHTML = winSum(d); };
// BOOK AHEAD: each event series that needs a sign-up or tickets, at its first date the family can go, soonest deadline first
const dayShort = d => { const t = today(); return d <= t ? 'today' : d === t + 1 ? 'tomorrow' : d < t + 7 ? D.sayDay(d, { weekday: 'short' }) : D.sayDay(d, { month: 'short', day: 'numeric' }); };
// BOOK AHEAD BY URGENCY (checkpoint 10): red, yellow, green, blue by when spots run out (D.urgencyOf); deeper is more urgent in a band
const UBAND = {
  red: { name: 'Book now', say: 'Or you may miss it: spots run out within 2 days', deep: '#FF5A5F', light: '#FFB8B8', ink: '#B3261E', icon: 'alert' },
  yellow: { name: 'Book this week', say: 'In the next 3 to 6 days', deep: '#FFD23F', light: '#FFEDB3', ink: '#7A5200', icon: 'clock' },
  green: { name: 'Book in 1–2 weeks', say: '7 to 20 days to go', deep: '#3EDC7E', light: '#B0F2CA', ink: '#17694A', icon: 'calendar' },
  blue: { name: 'No rush', say: '3 weeks or more, or it rarely sells out', deep: '#4DAEFF', light: '#B5DCFF', ink: '#1C5F8C', icon: 'smile' },
  shut: { name: 'Full or closed', say: 'Check for a waitlist or another date', deep: '#A9B4CC', light: '#A9B4CC', ink: '#575466', icon: 'alert' },
};
const UORDER = ['red', 'yellow', 'green', 'blue'];
const mixHex = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * t + parseInt(b.slice(i, i + 2), 16) * (1 - t)).toString(16).padStart(2, '0')).join('');
const uColor = u => { const B = UBAND[u?.band] ?? UBAND.blue; return mixHex(B.deep, B.light, u?.band === 'shut' ? 1 : .2 + .8 * (u?.score ?? .5)); };
const uInk = u => (UBAND[u?.band] ?? UBAND.blue).ink;   // 2.13.2: the same color, dark, for words on a light card (Light and Phone colors): the bright ones were 1.3 to 2.9 to 1 there
const urgWords = (o, short = false) => {
  const { b, u } = o, say = short ? x => cap(x) : x => b.how + ': ' + x;
  if (!u || u.band === 'shut' || b.state === 'soon') return short ? bookWords(b) : b.how + ': ' + bookWords(b);
  if (u.left === Infinity) return say('no rush, it rarely sells out');
  return say(u.left <= 0 ? 'book today' : u.left === 1 ? 'book by tomorrow' : 'book by ' + dayShort(u.by)) + (u.left >= 3 && !short ? ' · ' + u.left + ' days' : '');
};
const BSORTS = [['urgent', 'Most urgent'], ['date', 'By date'], ['calm', 'Least urgent']];
const bookSort = () => { const m = S.prefs.bsort ?? 'urgent'; return '<div class="seg bsort" role="group" aria-label="Sort Book ahead">' + BSORTS.map(([v, w]) => '<button data-act="bsort" data-v="' + v + '" aria-pressed="' + (m === v) + '"' + (m === v ? ' class="on"' : '') + '>' + esc(w) + '</button>').join('') + '</div>'; };
const bookGroups = list => {
  const m = S.prefs.bsort ?? 'urgent';
  if (m === 'date') return list.slice().sort((x, y) => x.r.day - y.r.day || x.r.start - y.r.start).map(bookCard).join('');   // each card keeps its color
  let h = '';
  for (const band of [...(m === 'calm' ? [...UORDER].reverse() : UORDER), 'shut']) {
    const L = list.filter(o => (o.u?.band ?? 'shut') === band).sort((x, y) => (m === 'calm' ? x.u.score - y.u.score : y.u.score - x.u.score) || x.r.day - y.r.day);
    if (!L.length) continue;
    const B = UBAND[band];
    h += '<div class="uhead" style="--u:' + B.deep + ';--ui:' + B.ink + '">' + ic(B.icon) + '<h3>' + esc(B.name) + '</h3><span class="n">' + L.length + '</span><span class="say">' + esc(B.say) + '</span></div>' + L.map(bookCard).join('');
  }
  return h;
};
// what the app learns at each refresh (his phone): when series sold out, how far ahead. Her app gets it in the feed
const learnBook = () => { if (WEB) return; const h = D.learnBook(S.hist, S.events, aboutOf, r => (r.src === 'L' ? S.reg[r.lid] ?? null : null), today(), now()); if (h !== S.hist) { S.hist = h; store.set('hist', h); } };
const bookWords = b => (b.state === 'full' ? 'Full' : b.state === 'closed' ? 'Sign-up closed' : b.state === 'soon' ? 'Opens ' + dayShort(D.dayOf(b.opens)) + ' ' + D.hm(D.clockOf(b.opens)) : b.by <= today() ? (b.how === 'Tickets' ? 'Book now' : 'Sign up now') : 'Book by ' + dayShort(b.by));
const bookList = () => {
  const t = today(), n = now(), wk = Object.keys(S.cal?.work ?? {}).map(Number), last = S.prefs.shift && wk.length ? Math.max(...wk) : null, seen = new Set(), shut = new Map(), out = [];
  for (const r of live().filter(r => !r.deal).sort(byTime)) {
    const k = D.seriesOf(r); if (seen.has(k) || S.book[k]) continue;   // booked and skipped ones are kept apart
    if (hardFor(r)) continue;   // a hike or an older kids' program isn't one to book for the family
    const b = D.bookOf(r, aboutOf(r), r.src === 'L' ? S.reg[r.lid] : null, t, n); if (!b) continue;
    const f = D.fitOf(r, S.cal); if (f.s === 'out' || f.s === 'clash') continue;   // not for the family that day: its next date may be
    const o = { r, k, b, f, later: last != null && r.day > last, u: D.urgencyOf(r, aboutOf(r), r.src === 'L' ? S.reg[r.lid] : null, t, n, S.hist, crowd(r).level) };
    if (b.state === 'full' || b.state === 'closed') { if (!shut.has(k)) shut.set(k, o); continue; }   // full: its next date may not be
    seen.add(k); out.push(o);
  }
  for (const [k, o] of shut) if (!seen.has(k)) out.push(o);
  return out.sort((x, y) => (x.b.state === 'full' || x.b.state === 'closed') - (y.b.state === 'full' || y.b.state === 'closed') || x.b.by - y.b.by || y.b.risk - x.b.risk || x.r.day - y.r.day);
};
const bookedList = () => Object.entries(S.book).filter(([, m]) => m.s === 'booked').map(([k, m]) => { const r = find(m.id) ?? m.r; return r && r.day >= today() ? { r, k, f: D.fitOf(r, S.cal) } : null; }).filter(Boolean).sort((a, b) => a.r.day - b.r.day);
const askOff = () => bookList().filter(o => o.later && o.b.risk >= 2 && o.b.state !== 'full' && o.b.state !== 'closed');
const leafOf = r => '<div class="leaf"><span>' + esc(D.sayDay(r.day, { month: 'short' })) + '</span><b>' + D.partsOf(r.day).n + '</b></div>';
const bookCard = o => {
  const { r, b, f } = o, k = D.KINDS[r.kind], st = b.state, shut = st === 'full' || st === 'closed', meta = D.sayDay(r.day, { weekday: 'short' }) + ' · ' + when(r) + (placeLine(r) ? ' · ' + placeLine(r) : '');
  return '<article class="ev bk u-' + (o.u?.band ?? 'blue') + '" style="--kd:' + k.deep + ';--ke:' + k.end + ';--kl:' + k.light + ';--u:' + uColor(o.u) + ';--ui:' + uInk(o.u) + '"><button class="ev-hit" data-act="open" data-id="' + esc(r.id) + '" aria-label="' + esc(r.title + ', ' + shortDay(r.day) + ', ' + (UBAND[o.u?.band]?.name ?? '') + ', ' + urgWords(o)) + '"></button>' + leafOf(r) +
    '<div class="body"><div class="t">' + esc(r.title) + '</div><div class="m">' + esc(meta) + '</div><div class="bst">' + ic(st === 'soon' ? 'clock' : shut ? 'alert' : 'signup') + esc(urgWords(o)) + '</div><div class="why">' + esc((o.u?.why ?? [b.why]).slice(0, 2).join('. ')) + '</div>' +
    (o.later ? '<div class="st">' + ic('calendar') + 'Her schedule isn’t out yet for that day</div>' : fitLine(f)) +
    '<div class="bk-acts">' + (shut ? '<button class="btn glass sm" data-act="url" data-url="' + esc(r.url) + '">' + ic('web') + 'See page</button>' : '<button class="btn gold sm" data-act="url" data-url="' + esc(r.url) + '">' + ic('web') + (b.how === 'Tickets' ? 'Tickets' : 'Sign up') + '</button>') +
    (st === 'soon' ? '<button class="btn glass sm" data-act="remind" data-id="' + esc(r.id) + '">' + ic('calplus') + 'Remind me</button>' : shut ? '' : '<button class="btn glass sm" data-act="booked" data-id="' + esc(r.id) + '">' + ic('check') + 'Booked</button>') +
    '<button class="linkbtn" data-act="bskip" data-k="' + esc(o.k) + '">Skip</button></div></div></article>';
};
const bookedCard = o => { const { r, f } = o, k = D.KINDS[r.kind];
  return '<article class="ev bk done" style="--kd:' + k.deep + ';--ke:' + k.end + ';--kl:' + k.light + '"><button class="ev-hit" data-act="open" data-id="' + esc(r.id) + '" aria-label="' + esc(r.title + ', ' + shortDay(r.day) + ', booked') + '"></button>' + leafOf(r) + '<div class="body"><div class="t">' + esc(r.title) + '</div><div class="m">' + esc(D.sayDay(r.day, { weekday: 'short' }) + ' · ' + when(r)) + '</div><div class="bst ok">' + ic('check') + 'Booked</div>' + (f.s === 'out' || f.s === 'clash' ? fitLine(f) : '') + '<div class="bk-acts"><button class="linkbtn" data-act="bunmark" data-k="' + esc(o.k) + '">Not booked after all</button></div></div></article>'; };
const schedCard = () => { const n = S.prefs.newSched; if (!n) return ''; const L = bookList().filter(o => !o.later && o.f.s === 'open' && o.r.day >= n.from && o.r.day <= n.to).length, bad = bookedList().filter(o => o.f.s === 'out' || o.f.s === 'clash').length;
  return '<div class="callout work">' + ic('calendar') + '<div><b>' + esc(cap(hers()) + ' new schedule is in, through ' + shortDay(n.to)) + '</b><span>' + esc((L ? L + ' to book on her days off' : 'Nothing new to book on her days off') + (bad ? ' · ' + bad + ' booked event' + (bad === 1 ? '' : 's') + ' now on a work day' : '')) + '</span><div class="row">' + (S.tab === 'plan' ? '' : '<button class="btn gold" data-act="tab" data-tab="plan">See Plan</button>') + '<button class="btn glass" data-act="schedok">OK</button></div></div></div>'; };
// 2.0: OUR WEEK (batch 1): Plan the week (the check-in), the asks, Saved, Book ahead and her work days, on one page. Batch 3 turns it
// into the week's timeline. Its tab key stays 'plan'
const weekRange = () => { const t = today(), mon = t - ((D.partsOf(t).weekday + 6) % 7), sun = mon + 6, a = D.partsOf(mon), b = D.partsOf(sun); return D.sayDay(mon, { month: 'short', day: 'numeric' }) + ' – ' + (a.month === b.month ? b.n : D.sayDay(sun, { month: 'short', day: 'numeric' })); };
const ourWeekView = () => {
  const sv = savedParts();
  return '<div class="page-top"><h1>Our week</h1><p>' + esc(weekRange() + (P?.paired?.() ? ' · shared with ' + (WEB ? partner() || 'him' : 'her') : '')) + '</p></div>' + (WEB ? '' : ciLink()) + weekDays() + schedCard() +   // 2.2: the week's days, as drawn
    sv.asks + sv.next + somedayPart() + bookPart() + workPart() + yearPart() + sv.rest;   // 2.3: Someday, after Saved; 2.5: Our year
};
const bookPart = () => {
  const list = bookList(), booked = bookedList(), off = askOff(), skipped = Object.values(S.book).filter(m => m.s === 'skip').length;
  let h = sec('Book ahead', list.length, 'signup', 'book');
  h += list.length ? bookSort() + bookGroups(list) : '<p class="quietline">' + (S.events.length ? 'Nothing needs a sign-up or tickets right now. They show up here as the app finds them.' : 'Events come first, then what needs booking.') + '</p>';
  if (off.length) h += '<div class="box askoff"><h3>Days to ask off</h3><p>These need booking soon, but her schedule for them isn’t out yet.</p><ul>' + off.map(o => '<li><b>' + esc(shortDay(o.r.day)) + '</b> ' + esc(o.r.title) + '</li>').join('') + '</ul><button class="btn glass sm" data-act="askoff">' + ic('share') + 'Send the list</button></div>';
  if (booked.length) h += sec('Booked', booked.length, 'check') + booked.map(bookedCard).join('');
  if (skipped) h += '<button class="more" data-act="bunskip">Bring back ' + skipped + ' skipped</button>';
  return h;
};
const workPart = () => {
  const t = today();
  if (WEB) { const wd = Object.keys(S.cal?.work ?? {}).map(Number).filter(d => d >= t).sort((a, b) => a - b); return sec('Your work days', wd.length, 'alert', 'iffy') + (wd.length ? '<p class="quietline">From ' + esc(theirs()) + ' phone, where the family time is set.</p>' + wd.map(d => '<div class="callout work">' + ic('calendar') + '<div><b>' + esc(shortDay(d)) + '</b><span>Family time ' + esc(D.span(winOf(d)[0], winOf(d)[1])) + ' is iffy</span></div></div>').join('') : '<p class="quietline">None shared yet.</p>'); }
  if (S.calState !== 'granted') return sec('Her work days', 0, 'alert', 'iffy') + empty('calendar', 'Connect your calendar', 'Her work days come from her shifts in your calendar.', '<button class="btn gold" data-act="' + (S.calState === 'blocked' ? 'settings' : 'askcal') + '">Allow calendar</button>');
  if (!S.prefs.shift) return sec('Her work days', 0, 'alert', 'iffy') + empty('calendar', 'No work days marked', 'The app can mark her work days from her shift entries in your calendar.', '<button class="btn gold" data-act="shiftfind">Look for her shifts</button>');
  const days = Object.keys(S.cal?.work ?? {}).map(Number).filter(d => d >= t).sort((a, b) => a - b);
  let h = sec(cap(hers()) + ' work days', days.length, 'alert', 'iffy');
  if (!days.length) return h + '<p class="quietline">None in the next six weeks of your calendar.</p>';
  return h + '<p class="quietline">Drag the two handles to when the family could go out that day. Events inside the yellow stretch are iffy; the rest turn red.</p>' + days.map(d => winRow(d)).join('');
};

