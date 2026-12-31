'use strict';
// Lexington Family Events 3.0: what an event's page and a place's page share: how you get in and how to get there, who it's for, the stops
// on their line (leaving, the weather, your calendar, the nap, home), booking tied to planning, and the panels one tap away.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).

// ENTRY: how you get in, always left of Directions. Tickets or a sign-up open the page where you book, at once (the organizer's own
// page when the listing gives it); nothing to book says so, in the same place, and isn't a button
const BOOKY = /reserv(ation)?s? (are |is )?(recommended|required|needed)|book (ahead|online|in advance)|sells? out|timed (entry|tickets?)|advance tickets?/i;
const shortCost = s => { const t = String(s ?? '').replace(/\.$/, '').split(/;\s|\.\s/)[0].trim(); return t.length <= 40 ? t : t.slice(0, 40).replace(/[,\s]+\S*$/, ''); };
const bookNote = s => /sells? out/i.test(s) ? 'Busy days sell out' : /reserv\w* (are |is )?required/i.test(s) ? 'Reservations required' : /reserv/i.test(s) ? 'Reservations recommended' : /timed/i.test(s) ? 'Timed tickets' : 'Book ahead';
const bookedOfEv = (r, plan) => S.book[D.seriesOf(r)]?.s === 'booked' || !!plan?.st?.booked;
const entryOfEv = (r, plan) => {
  if (r.deal) return { st: 'page', i: 'tag', h: 'Today’s deals', s: 'Their list, day by day', url: r.url || '' };
  const a = aboutOf(r), b = D.bookOf(r, a, r.src === 'L' ? S.reg[r.lid] : null, today(), now()), own = r.tix || a?.tix || '', url = own || r.url || '';
  const cost = r.free ? 'Free' : (r.cost || a?.cost || ''), tix = b?.how === 'Tickets';
  if (b && bookedOfEv(r, plan)) return { st: 'booked', i: 'check', h: 'Booked', s: tix ? 'Open your tickets’ page' : 'You’re signed up', url };
  if (b?.state === 'full') return { st: 'shut', i: 'alert', h: 'Full', s: 'The page may have a waitlist', url };
  if (b?.state === 'closed') return { st: 'shut', i: 'alert', h: 'Sign-up closed', s: 'See the page', url };
  if (b?.state === 'soon') return { st: 'soon', i: 'clock', h: 'Sign-up opens', s: dayShort(D.dayOf(b.opens)) + ' ' + D.hm(D.clockOf(b.opens)), url, why: b.why, b };
  if (b) return { st: 'book', i: tix ? 'ticket' : 'signup', h: tix ? 'Get tickets' : 'Sign up', s: bookWords(b), url, why: b.why + (cost && cost !== 'Free' ? ' · ' + cost : ''), b };
  if (r.src === 'K' && !a && !WEB && !S.failed[r.id]) return { st: 'wait', i: 'ticket', h: 'Entry', s: 'Checking the listing…' };
  const no = D.noSignOf(r, a);
  if (cost && cost !== 'Free') return { st: 'pay', i: 'tag', h: no ? 'No sign-up needed' : r.drive || D.driveThru(r) ? 'Pay at the gate' : 'Pay at the door', s: cost, url: own };
  return { st: 'none', i: 'check', h: no ? 'No sign-up needed' : 'Just show up', s: no ? (r.free ? 'Free' : 'The listing says so') : r.free ? 'Free · nothing to book' : 'Nothing to book', url: own, free: !!r.free };
};
const entryOfPlace = (p, plan) => {
  const note = [p.costNote ?? '', ...(p.tips ?? [])].find(s => BOOKY.test(s)) ?? '';
  if (note) return plan?.st?.booked ? { st: 'booked', i: 'check', h: 'Booked', s: p.url ? 'Their page' : 'You’re all set', url: p.url || '' } : { st: 'book', i: 'ticket', h: 'Book ahead', s: bookNote(note), url: p.url || '', why: note };   // no website known: it still says so, without a link
  if (p.cost === 0) return { st: 'none', i: 'check', h: 'Free entry', s: p.costNote ? shortCost(p.costNote) : 'Just show up', url: '', free: true };
  return { st: 'pay', i: 'tag', h: 'Admission', s: shortCost(p.costNote) || (p.cost === 1 ? 'Low cost' : 'Paid entry'), url: p.url || '', why: p.costNote && shortCost(p.costNote) !== p.costNote.replace(/\.$/, '') ? p.costNote : '' };
};
// THE TWO FACTS under the answer. Something to press is a button; something that only says so isn't
const quietFact = (w, i = 'check') => '<div class="btn no" role="note">' + ic(i) + '<span>' + w + '</span></div>';
const tightPrice = p => (p.length > 10 ? /\$\s?\d+(\.\d\d)?/.exec(p)?.[0] ?? '' : p), minsShort = m => (m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + m % 60 : ''));
const monDay = d => D.sayDay(d, { month: 'short', day: 'numeric' }), dayTag = d => (d - today() < 14 ? D.sayDay(d, { weekday: 'short' }) + ' ' + D.partsOf(d).n : monDay(d));
const entryBtn = (e, k, id, { price = '', plan = null } = {}) => {
  const n = plan && !WEB && TIXON ? tixOf(plan.id).length : 0, pr = esc(tightPrice(price)), b = (w, i, em = '') => (e.url ? U.btn(w, 'entry', { u: e.url, st: e.st, k, id }, { i, em, label: w + (em ? ', ' + em : '') + ', opens the page' }) : quietFact(w + (em ? ', ' + em : ''), i));
  if (n) return U.btn(n > 1 ? 'Show tickets' : 'Show ticket', 'tixin', { p: plan.id }, { i: 'ticket', em: n > 1 ? n : '' });
  if (e.st === 'booked') return b(e.url ? 'Your booking' : 'Booked', 'check');
  if (e.st === 'page') return b('Open the list', 'web');
  if (e.st === 'shut') return e.url ? b(e.h === 'Full' && /wait-?list/i.test(aboutOf(find(id) ?? { title: '' })?.text ?? '') ? 'Waitlist' : 'Their page', 'web') : quietFact(e.h === 'Full' ? 'It’s full' : 'Sign-up closed', 'alert');
  if (e.st === 'soon') return k === 'ev' && !WEB ? U.btn('Remind me', 'remind', { id }, { i: 'bell', em: esc(monDay(D.dayOf(e.b.opens))) }) : b('Sign up', 'signup', esc(monDay(D.dayOf(e.b.opens))));
  if (e.st === 'book') return b(k === 'idea' ? 'Book ahead' : e.i === 'ticket' ? 'Tickets' : 'Sign up', e.i, k === 'idea' ? '' : pr);
  if (e.st === 'pay') return e.url ? b(k === 'idea' ? 'Prices' : 'Tickets', 'tag', pr) : quietFact(pr ? pr + ', pay there' : 'Pay there');
  if (e.st === 'wait') return quietFact('Checking the price', 'refresh');
  return quietFact(e.free ? 'Free, just show up' : 'Just show up');
};
const twoFacts = (a, b) => '<div class="two" style="margin-top:20px">' + a + b + '</div>';

// each fact once: words that were already said. mostlySaid: most of a line's words are in what's shown already
const wordsOf = t => String(t ?? '').toLowerCase().match(/[a-z0-9]{3,}/g) ?? [];
const mostlySaid = (line, shown) => { const w = wordsOf(line), have = new Set(wordsOf(shown)); return w.length > 0 && w.filter(x => have.has(x)).length / w.length >= 0.7; };
const dotted = s => { const t = String(s ?? '').trim(); return !t || /[.!?…]$/.test(t) ? t : t + '.'; };

// WHO IT'S FOR: the ages it lists against the little one's own (kept on the phone), and how active it is
const AGEMAP = [[/bab|infant/i, 0, 1], [/toddler/i, 1, 3], [/preschool/i, 3, 5], [/elementary|school[- ]age|\bchildren\b/i, 5, 11], [/tween|middle school/i, 10, 13], [/teen/i, 13, 99]];
// 3.1: each group it lists, by the years it spells out, else by its name: "Preschool (3-5 years), Children (6-11 years)" is 3 to 11. (It read as 3 to 5)
const agesIn = s => {
  let m = /(\d+)\s*(?:[-–]|to)\s*(\d+)\s*(mo|y)/i.exec(s); if (m) return /^mo/i.test(m[3]) ? [Math.floor(m[1] / 12), Math.floor(m[2] / 12)] : [+m[1], +m[2]];
  m = /\bgrades?\s*(k|\d+)\s*(?:[-–]|to)\s*(\d+)/i.exec(s); if (m) return [/k/i.test(m[1]) ? 5 : +m[1] + 5, +m[2] + 6];
  const L = AGEMAP.filter(([re]) => re.test(s)); if (L.length) return [Math.min(...L.map(x => x[1])), Math.max(...L.map(x => x[2]))];
  m = /(?:up to|birth to|birth [-–]) ?(\d+)/i.exec(s) ?? /(\d+)\s*and under/i.exec(s) ?? /under (\d+)/i.exec(s); if (m) return [0, +m[1]];
  m = /(\d+)\s*(mo\w*|yr?s?|years?)?\s*(?:[-–]|to)\s*(\d+)/i.exec(s); if (m) return [/^mo/i.test(m[2] ?? '') ? Math.floor(m[1] / 12) : +m[1], +m[3]];
  m = /(\d+)\s*(?:\+|and (?:up|older|over))/i.exec(s); return m ? [+m[1], 99] : null;
};
const agesOf = t => { const s = String(t ?? '').trim(); if (!s) return null; if (/all ages|babies to teens|everyone|any age/i.test(s)) return [0, 99]; const L = s.split(/[,;]\s*/).map(agesIn).filter(Boolean); return L.length ? [Math.min(...L.map(x => x[0])), Math.max(...L.map(x => x[1]))] : null; };
const agesSay = a => (!a ? '' : a[0] <= 0 && a[1] >= 18 ? 'all ages' : a[1] >= 18 ? 'ages ' + a[0] + ' and up' : a[0] <= 0 ? 'ages up to ' + a[1] : a[0] === a[1] ? 'age ' + a[0] : 'ages ' + a[0] + ' to ' + a[1]);
const kidYears = () => { const m = monthsOld(today()); return m == null ? null : m / 12; };
const forWho = ({ ages = '', tots = false, hard = '', act: [n, why] = [0, ''], made = false }) => {
  const kn = kidName(), kid = little(), y = kidYears(), sp = agesOf(ages), who = kn || 'little ones', aw = ACTSAY[n] + (why ? ', ' + why.charAt(0).toLowerCase() + why.slice(1) : ''), act = aw.replace('you stay in your car', 'in the car').replace(', a ', ': a ');
  let lead = '';
  if (/^for younger/.test(hard)) lead = U.N((kn || 'Your little one') + ' may be past it.');
  else if (hard) lead = /^for (ages|older)/.test(hard) ? U.N('Not yet for ' + (kn || 'your little one') + '.') : U.N('Too much for ' + (kn || 'your little one') + '.');
  else if (kid && (tots || made || (sp && sp[1] <= 4))) lead = U.B((sp ? sp[1] <= 5 : made) ? 'Made for ' + who + '.' : 'Good for ' + who + '.');
  else if (kid && sp && y != null && y < sp[0] - 2.8) lead = U.N('Not yet for ' + (kn || 'your little one') + '.');
  else if (kid && sp && y != null && y < sp[0] - .3) lead = U.B((kn || 'Your little one') + (kn ? '’s a little young.' : ' is a little young.'));
  else if (kid && sp && (y != null ? y <= sp[1] + 1 : sp[0] <= 2)) lead = U.B('Good for ' + who + '.');
  const hw = hard ? (/^for (ages|older|younger)/.test(hard) ? '' : 'It’s ' + hard) : '', ag = /^for ages/.test(hard) ? hard.replace(/^for /, '') : agesSay(sp);
  return [lead, hw ? esc(dotted(hw)) : '', esc(dotted(cap([ag || (hard ? '' : 'no ages listed'), act].filter(Boolean).join(', '))))].filter(Boolean).join(' ');
};

// THE WEATHER, where it matters: "42° and partly sunny", a tap from the hours around it
const wxWord = w => { const dark = w.set > 0 && w.h * 60 > w.set; return dark && w.sky === 'partly' ? 'partly cloudy' : D.SKYWORD[w.sky].toLowerCase(); };
const wxLink = (w, day, m, io) => U.a(esc(deg(w.t) + (Math.abs(w.a - w.t) >= 3.5 ? ', feels like ' + deg(w.a) : (['rain', 'snow', 'drizzle', 'storm'].includes(w.sky) ? ' with ' : ' and ') + wxWord(w))), 'wxp', { d: day, m, x: io }, 'why');   // 3.9: a tap that says why has a dotted line (app.css, .a.why)
const wxLine = (v, m, { out = false, car = false } = {}) => {
  const w = D.weatherAt({ day: v.day, start: m }, S.wx), io = car ? 'car' : out ? 'out' : 'in';
  if (!w) return v.day - today() > 15 ? 'It’s too early for a forecast.' : S.loading ? 'Getting the forecast.' : 'No forecast yet.';
  const extra = car ? (m >= 960 && little() ? '. Pajamas are fine' : '') : w.a <= 7 ? ', so take coats' : out && w.a >= 29 ? ', so take water' : w.sky === 'rain' || w.sky === 'drizzle' || w.sky === 'storm' ? ', so take a raincoat' : out ? '' : '. You’ll be inside';
  return wxLink(w, v.day, m, io) + extra + '.';
};

// THE STOPS every page's line can have, each with its minute (at), so they fall in order
const kidWord = () => kidName() || 'the little one';
const leaveStopOf = (v, { out, car, note = '', planned = false } = {}) => {
  const isT = v.day === today(), c = clock(), m = v.lv - c, wake = v.nap === 'cuts' && v.lv > v.n0 && v.lv < v.n1, base = { at: v.lv, t: hm0(v.lv), t2: isT ? '' : esc(dayTag(v.day)), i: 'car' };
  if (isT && v.on) return null;
  if (isT && m < 2 && !v.flex) { const there = Math.ceil((c + v.dr + 5) / 5) * 5, late = there - v.s; return { ...base, at: c - .5, t: U.N('Now'), i: 'dot', c: 'far', h: U.N('Leave now'), p: esc('You’d be there at ' + hmB(there) + (late > 4 ? ', ' + durSay(late) + ' in.' : '.')) }; }
  const mv = planned && v.pl && !v.pl.gone ? { t: '<u class="lvu">' + base.t + '</u>', open: ['oleave', { p: v.pl.id }], label: 'Leave at ' + D.hm(v.lv) + '. Change it' } : {};
  return { ...base, ...mv, hold: WEB ? null : ['home'], h: wake ? U.N('Wake ' + kidWord() + ' and leave') : 'Leave home', p: (isT && m > 1 && m <= 100 && !planned ? 'In ' + durSay(m) + '. ' : '') + wxLine(v, v.lv, { out, car }) + (note ? ' ' + note : '') };
};
const homeStopOf = v => {
  const kid = little(), t = hm0(v.hm), base = { at: v.hm, t }, left = v.bed - v.hm;
  if (v.hm >= 1440) return { ...base, i: 'home', h: 'Home, late', c: 'end' };
  if (kid && v.nap === 'late') return { ...base, i: 'moon', h: 'Home for the nap', p: esc(cap(durSay(v.gap)) + ' late.'), c: 'nap end' };
  if (kid && left < 22 && v.s >= 900) return { ...base, i: 'moon', h: left < -15 ? U.N('Home, past bedtime') : left < 8 ? 'Home, right at bedtime' : 'Home before bed', p: left < -15 ? esc(cap(durSay(-left)) + ' late' + (v.car ? ', but pajamas in the car work.' : '.')) : '', c: 'nap end' };
  const p = kid && v.nap === 'before' ? (v.gap >= 15 ? cap(durSay(v.gap)) + ' before the nap.' : 'Just in time for the nap.') : kid && left > 0 && left <= 250 && v.s >= 840 ? cap(durSay(left)) + ' before bed.' : v.hm >= 1000 && v.hm <= 1110 ? 'In time for dinner.' : v.hm >= 660 && v.hm <= 740 ? 'In time for lunch.' : '';
  return { ...base, i: 'home', h: 'Home', p: esc(p), c: kid && v.nap === 'before' && v.n0 - v.hm <= 200 ? '' : 'end' };
};
const napStopsOf = v => {
  if (!little() || v.allday) return []; const { n0, n1, nap } = v, one = (at, o) => [{ at, t: hm0(at), i: 'moon', h: 'Nap', c: 'nap', hold: WEB ? null : ['nap', { d: v.day }], ...o }];
  if (nap === 'before') return n0 - v.hm <= 200 ? one(n0, { c: 'nap end' }) : [];
  if (nap === 'cuts') return v.lv > n0 && v.lv < n1 ? one(n0, { p: esc('Only ' + durSay(v.lv - n0) + ' of it.') }) : one(n0, { at: n0 + .2, p: v.dr >= 25 && carNap() ? 'In the car, if it works out.' : 'It would have to wait.' });
  if (nap === 'car') return Math.abs(v.e - n0) <= 30 ? one(v.e, { at: v.e + .1, h: 'Nap in the car', p: 'All ' + v.dr + ' minutes of the drive home.' }) : one(v.lv, { at: v.lv + .1, h: 'Nap in the car', p: 'All ' + v.dr + ' minutes of the drive there.' });
  return (nap === 'after' || nap === 'wake') && v.lv - n1 <= 100 ? one(n0, { h: 'Nap until ' + hm0(n1), p: v.lv - n1 < 15 ? 'Then straight out the door.' : '' }) : [];
};
// what else is on the calendar around it, and when she's home from work
const calStopsOf = (v, skip = '') => {
  const L = [], by = v.fit.s === 'clash' ? v.fit.by : null, t0 = v.allday ? 480 : v.lv - 100, t1 = v.allday ? 1200 : v.hm + 110;
  for (const [s, e, ti] of S.cal?.busy?.[v.day] ?? []) { const all = s <= 0 && e >= 1440, hit = by && by.s === s && by.e === e; if ((!hit && (all || e < t0 || s > t1)) || ti === skip || (skip && ti.startsWith(skip.slice(0, 18)))) continue; L.push({ at: all ? 1 : s + .3, t: all ? 'All day' : hm0(s), i: 'calendar', h: hit ? U.N(ti) : esc(ti), p: esc(all ? 'On your calendar.' : 'On your calendar until ' + hmN(e) + '.') }); }
  if (v.work && !WEB && !v.allday && v.win[0] >= v.lv - 60 && v.win[0] <= v.hm + 130) L.push({ at: v.win[0] + .2, t: hm0(v.win[0]), i: 'users', h: esc(herOr('She') + '’s home'), p: esc('Family time until ' + hmN(v.win[1]) + '.') });
  return L;
};
// your notes from last time come first: they're before now, so they're above it on the line
const lastStop = k => {
  const h = k && S.history?.[k], t = k && S.taps[k], n = k && S.notes[k]; if (!h && !t && !n) return null; if (h?.score == null && !t && !n) return null;
  const said = [h?.busy === 'more' ? 'busier than you expected' : h?.busy === 'less' ? 'quieter than you expected' : '', h?.kid === 'loved' ? kidOr() + ' loved it' : h?.kid === 'not' ? 'not yet for ' + kidOr() : '', h?.again === true ? 'you’d go again' : h?.again === false ? 'you wouldn’t go again' : ''].filter(Boolean), taps = TAPQ.filter(([q]) => t?.[q]).map(([q, , , yes, no]) => (t[q] > 0 ? yes : no));
  return { at: -9, t: 'Last', t2: esc(h?.at != null ? D.sayDay(h.at, { month: 'short', year: h.at < today() - 300 ? '2-digit' : undefined }) : 'time'), i: 'note', h: esc(h?.score != null ? 'You gave it ' + h.score + ' of 10' : 'What you noted'), p: esc(said.length ? dotted(cap(said.join(', '))) : ''), p2: (n ? '“' + esc(n) + '” ' : '') + esc(taps.length ? dotted(cap(taps.map((x, i) => (i ? x.toLowerCase() : x)).join(', '))) : ''), c: 'past' };
};

// A PLACE'S TIPS are plain sentences: sorted by what they're about (its history and features first, so "opened on an old parking lot" isn't parking)
const PTIP = [
  ['more', /\b(opened|built|rebuilt|founded|restored) (in|on)\b|\bsince \d{4}\b/i, 'sparkle'],
  ['when', /\bclose[sd]?\b/i, 'clock'],   // closings first: "on game days the parking lot closes" is about when
  ['go', /\bparking\b|\bgarage\b|\bentrance\b|\btrailhead\b|\bexit \d|\brestrooms?\b|\bsign in\b|\bgo in at\b|\bfrom i-\d/i, 'pin'],
  ['entry', /\bfree to (walk|visit|enter)|paid separately|\badmission\b|\btickets?\b|\bcashless\b|\bprices?\b|\breserv|\bbuy ahead\b/i, 'tag'],
  ['rules', /\bno (pets|bikes|dogs|food|drinks|outside)\b|\bleash|\brequired\b|\bmust\b|needs? a grown-?up|not allowed|aren’t allowed|\b(are|is) welcome\b/i, 'alert'],
  ['wear', /\bbring\b|\bwear\b|\bsocks\b|\bsunscreen\b|\bjacket\b|\bshade\b|\bsnacks?\b/i, 'bag'],
  ['when', /\b(opens (at|in|on|daily|every|from)|hours (are|vary|change)|dawn|dusk|sessions?|daily|every day|weekdays?|weekends?|mornings?|afternoons?|evenings?|(mon|tues|wednes|thurs|fri|satur|sun)days?|mon|tue|wed|thu|fri|sat|sun|january|february|march|april|may|june|july|august|september|october|november|december|\d{1,2} ?(am|pm)|warm months|cold months|year-round|in (the )?(summer|winter|spring|fall)|come (early|before|late)|stay \d|plan (about|on) \d)\b/i, 'clock'],
  ['kids', /\btoddlers?\b|\bbab(y|ies)\b|\bunder [2-5]\b|\bstrollers?\b|\blittle ones\b|\bkids? (under|\d+ and under)\b|\byoungest\b/i, 'smile'],
];
const placeKnow = p => (p.tips ?? []).map(s => { const m = PTIP.find(([, re]) => re.test(s)); return m ? { g: m[0], i: m[2], s } : { g: 'more', i: 'sparkle', s }; });

// THE GROUND ON TOP: the painting, standing on that day's line
const pageGround = (day, art, btns, { pick = null, marks = [], done = false, own = '' } = {}) => { const g = groundOf(day, { pick, marks, done, own }); return ground({ H: 232, sag: 28, inner: sceneOf(art, 232), S: g.S, marks: g.marks, at: g.at, dark: g.dark, hold: WEB ? null : day, veil: 'ev', head: U.top(btns, { l: 'left' }) }); };
const pickSpan = (v, k = 'ink') => (v.allday || v.over ? {} : { pick: [v.lv, v.hm, k], marks: [[(v.lv + v.hm) / 2, v.day === today() && clock() >= v.lv - 25 && clock() < v.hm ? 'Out until ' + hmB(v.hm) : 'Out ' + hmB(v.lv) + ' to ' + (v.hm === 720 ? 'noon' : hmB(v.hm)), 'c', k === 'need' ? 'n' : '', 4]] });

// one "now" at a time: whatever else needs doing comes after it, and says so quietly
const oneNow = L => { let seen = false; for (const s of L) { if (s.i !== 'dot') continue; if (!seen) { seen = true; continue; } s.t = 'Then'; s.i = /ticket/i.test(s.h) ? 'ticket' : /pack/i.test(s.h) ? 'bag' : /sign up/i.test(s.h) ? 'signup' : 'ring'; s.h = s.h.replace(/^<[a-z]+ class="n">(.*)<\/[a-z]+>$/, '$1'); } return L; };

// ---------- PANELS: the crowd, the weather, the place ----------
const lowFirst = s => (/^(I|UK|Christmas|Thanksgiving|New Year|Halloween|Black|Free events|Returns|[A-Z][a-z]+ Day|FCPS|Winter Break|Spring Break|Fall Break)\b/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));
const whySay = L => L.map(x => esc(dotted(x.why.charAt(0).toUpperCase() + x.why.slice(1)))).join(' ');
const closeRow = () => '<div class="foot">' + U.btn('Close', 'pnlx', null, { c: 'full' }) + '</div>';
PANELS.crowd = ({ t: k, id, d, m }) => {
  const r = k === 'ev' ? find(id) : null, p = r ? null : ideaById(id); if (!r && !p) return '';
  const c = r ? crowd(r) : IDS.crowdOf(p, d, m > 0 ? m : 660, S.wx), up = c.reasons.filter(x => x.n > 0), dn = c.reasons.filter(x => x.n < 0), base = c.reasons.filter(x => x.n === 0);
  let h = U.hd(cap(CROWDSAY[c.level])) + '<p class="s" style="margin-top:-10px">' + (c.learned ? 'A guess, moved by what you said last time.' : 'A guess. Nobody publishes how many come.') + '</p>';
  if (p) h += placeHours(p, d, true) + quietWeek(p);
  if (base.length) h += '<p class="para" style="margin-top:16px">' + whySay(base) + '</p>';
  if (up.length) h += '<p class="lab">What makes it busier</p><p class="para">' + whySay(up) + '</p>';
  if (dn.length) h += '<p class="lab">What helps</p><p class="para">' + whySay(dn) + '</p>';
  if (r && r.start >= 0 && c.level >= 2 && r.day >= today()) h += '<p class="say" style="margin-top:20px">' + U.B('Come by ' + hmS(r.start - (c.level === 3 ? 30 : 15)) + ',') + ' ' + (c.level === 3 ? 'half an hour early, or come late.' : 'fifteen minutes early.') + '</p>';
  return h + closeRow();
};
PANELS.wx = ({ d, m, x }) => {
  const w = D.weatherAt({ day: d, start: m }, S.wx); if (!w) return ''; const D0 = D.wxDay(S.wx, d), h0 = Math.max(0, Math.min(17, w.h - 2)), H = Array.from({ length: 7 }, (_, i) => [h0 + i, D.wxHour(S.wx, d, h0 + i)]).filter(o => o[1]), lo = Math.min(...H.map(o => o[1].t)), hi = Math.max(...H.map(o => o[1].t));
  const wet = w.p >= 10 ? 'with a ' + w.p + '% chance of ' + (w.t <= 1 || w.sky === 'snow' ? 'snow' : 'rain') : D0?.p >= 30 ? 'and a ' + D0.p + '% chance of ' + (D0.hi <= 1 ? 'snow' : 'rain') + ' that day' : 'and it looks dry', wear = x === 'car' ? '' : w.a <= -6 ? 'Bitterly cold: keep it short outside.' : w.a <= 7 ? 'Coats and hats.' : w.a >= 29 ? 'Water, and some shade.' : '';
  return U.hd(esc(deg(w.t) + (['rain', 'snow', 'drizzle', 'storm'].includes(w.sky) ? ' with ' : ' and ') + wxWord(w))) + '<p class="s" style="margin-top:-10px">' + esc(dayAtSay(d) + (d === today() ? '' : ',') + ' around ' + hmS(w.h * 60) + '.' + (x === 'in' ? ' You’ll be inside.' : x === 'car' ? ' You’ll be in the car.' : '')) + '</p>' +
    '<div class="hrs wide" style="--n:' + H.length + '" role="img" aria-label="' + esc(H.map(([q, o]) => D.hm(q * 60) + ' ' + deg(o.t)).join(', ')) + '">' + H.map(([q, o]) => '<div class="' + (q === w.h ? 'on' : '') + '"><b>' + esc(deg(o.t)) + '</b><i style="height:' + Math.round(14 + (hi > lo ? (o.t - lo) / (hi - lo) : .5) * 26) + 'px"></i><span>' + esc(hmT(q * 60)) + '</span>' + (D.wetAt(o) || o.p >= 20 ? '<small>' + o.p + '%</small>' : '') + '</div>').join('') + '</div>' +
    '<p class="para" style="margin-top:18px">' + U.B('Feels like ' + deg(w.a) + ',') + ' ' + esc(wet) + '. ' + esc(wear) + (D0?.set > 0 && d - today() < 16 ? ' Sunset is at ' + esc(hmB(D0.set)) + '.' : '') + '</p>' + closeRow();
};
// where an event is: the place's own story, the way in, and what else is on there
const ideaOfEv = r => { const s = (r.place || '') + ' ' + (r.town || ''); return IDS.LIST.find(p => p.match && new RegExp(p.match, 'i').test(s)) ?? null; };
const wikiPart = pl0 => (pl0?.text ? '<p class="para" style="margin-top:16px">' + esc(pl0.text.length > 300 ? pl0.text.slice(0, 300).replace(/\s+\S*$/, '') + '…' : pl0.text) + ' ' + U.a('Wikipedia', 'url', { url: pl0.url }) + '</p>' : '');
PANELS.where = ({ id }) => {
  const r = find(id); if (!r) return ''; const kn = D.knownOf(r), pl0 = S.places.map?.[D.placeOf(r)] ?? null, p = ideaOfEv(r), t = today(), name = kn ? kn.where.split(',')[0] : r.place || 'Lexington';
  const tips = (kn?.tips ?? []).filter(x => x[0] !== 'calx' || shutAhead(r, kn)).map(x => x[1]), more = [...new Map(live().filter(x => !x.deal && x.day >= t && x.place && x.place === r.place && D.seriesOf(x) !== D.seriesOf(r)).sort(byTime).map(x => [D.seriesOf(x), x])).values()];
  return U.hd(esc(name)) + '<p class="s" style="margin-top:-10px">' + esc(dotted(streetSay(r))) + '</p>' + (pl0?.img ? '<div class="hero" style="height:150px;margin-top:16px">' + U.pic(artOf(r), pl0.img) + '</div>' : '') + wikiPart(pl0) + (tips.length ? '<p class="para" style="margin-top:16px">' + tips.map(x => esc(dotted(x))).join(' ') + '</p>' : '') +
    '<div style="margin-top:18px">' + U.rows([p ? U.row('Go any day', esc('Its hours, and when it’s quiet'), { act: 'wplace', d: { id: p.id, d: Math.max(t, r.day) } }) : '', ...more.slice(0, 3).map(x => U.row(esc(x.title), esc(shortDay(x.day) + (x.start >= 0 ? ', ' + hmS(x.start) : '')), { act: 'open', d: { id: x.id } }))]) + '</div>' + '<div class="foot">' + U.btn('Close', 'pnlx') + U.btn('Directions', 'dir', { id }, { i: 'go', c: 'w1' }) + '</div>';
};

// BOOKING AND PLANNING, tied both ways. Opening the page to book, then coming back, asks "Did you get tickets?": a yes marks it booked
// and plans it too. Planning one that needs booking adds the next step, book it, to its line; it stays until it's booked
const bookAsked = (k, id, e) => { const t = S.bookTry; return !WEB && !!t && t.k === k && t.id === id && now() - t.at <= 6 * 3600000 && e.st === 'book'; };   // not before sign-up opens
const bookWhy = (b, r) => (r && /sells? out|sold out (early|fast|last year)|fills? (up )?(fast|quickly)/i.test(aboutOf(r)?.text ?? '') ? 'Its page says it sells out.' : r?.src === 'L' ? 'It’s free, and the library asks for a sign-up.' : b.how === 'Tickets' ? (b.risk >= 3 ? 'Ones like this often sell out.' : 'Paid ones can sell out.') : 'Spots may be limited.');
const bookStopOf = (k, id, e, plan) => {
  if (bookAsked(k, id, e)) return { at: -5, ...U.nowStop(e.h === 'Get tickets' ? 'Did you get tickets?' : e.h === 'Sign up' ? 'Did you sign up?' : 'Did you book it?', plan ? '' : 'A yes puts it in your plans, too.', 'far', '<div class="acts" id="bookask">' + (TIXON && e.h !== 'Sign up' ? U.sm('Yes, save them', 'bkyes', { k, id, sv: 1 }, { i: 'ticket' }) + U.sm('Yes', 'bkyes', { k, id }) : U.sm(plan ? 'Yes, booked' : 'Yes, plan it', 'bkyes', { k, id }, { i: 'check' })) + U.sm('Not yet', 'bkno') + '</div>') };
  if (e.st === 'soon') return { at: -4, t: esc(hm0(D.clockOf(e.b.opens))), t2: esc(monDay(D.dayOf(e.b.opens))), i: 'signup', h: 'Sign-up opens', p: 'Spots can go fast.', c: 'far' };
  if (e.st !== 'book') return null;
  const b = e.b, urgent = !b || b.by <= today(), what = e.h === 'Get tickets' ? 'Get the tickets' : e.h === 'Sign up' ? 'Sign up' : 'Book it', r = k === 'ev' ? find(id) : null, why = esc(b ? bookWhy(b, r) : dotted(e.why || '')), has = e.h === 'Get tickets' ? 'I have them' : e.h === 'Sign up' ? 'I signed up' : 'I booked it', sv = TIXON && e.h !== 'Sign up' ? { sv: 1 } : {};
  // 3.16: booking it and saving what came of it are one stop, in one place, one step after the other: their page, then I have them, then the ticket (tixStopOf)
  const acts = x => '<div class="acts">' + (e.url ? U.sm(e.h === 'Sign up' ? 'Sign up' : 'Their page', 'entry', { u: e.url, st: e.st, k, id }, { i: 'web' }) : '') + x + '</div>';
  if (plan) return { at: -4, ...U.nowStop(what, why, 'far', acts(U.sm(has, 'ibooked', { p: plan.id, ...sv }, { i: 'check' }))) };
  return urgent ? { at: -4, ...U.nowStop(b ? (b.how === 'Tickets' ? 'Book today' : 'Sign up today') : 'Book ahead', why, '', acts(U.sm(has, 'bkyes', { k, id, ...sv }, { i: 'check' }))) } : { at: -4, t: 'By', t2: esc(monDay(b.by)), i: 'signup', h: b.how === 'Tickets' ? 'Get tickets' : 'Sign up', p: why, c: 'far', x: acts(U.sm(has, 'bkyes', { k, id, ...sv }, { i: 'check' })) };
};
// 3.16: and then: what's saved, one tap from the door, or the ask to save it. In the same place on the line, whatever page of the plan he's on
const tixStopOf = plan => {
  if (!TIXON) return null; const L = tixOf(plan.id), n = L.length;
  if (n) return { at: -4, t: 'Ready', i: 'ticket', h: cap(tixCount(L).replace(/\d+/g, q => nw(+q))) + ' saved', p: 'One tap at the door, with no signal needed.', x: '<div class="acts">' + U.sm(n > 1 ? 'Show them' : 'Show it', 'tixin', { p: plan.id }, { i: 'ticket' }) + U.sm('Add or change', 'tix', { p: plan.id }) + '</div>' };
  return plan.tixNo || plan.maybe || !bookedOf(plan) || !offPaid(plan) || plan.src === 'invite' ? null : { at: -4, ...U.nowStop('Save your tickets', 'A screenshot, a picture, a PDF or the number, so it’s ready at the door.', 'far', '<div class="acts">' + U.sm('Save them', 'tix', { p: plan.id }, { i: 'ticket' }) + U.sm('None to save', 'tixno', { p: plan.id }) + '</div>') };
};
// told it's booked, wherever he says so: the next step comes with it
const bookedSaid = (pl, msg) => { if (TIXON && pl && offPaid(pl) && !tixOf(pl.id).length) toast(msg, 'Save tickets', () => openTixPage(pl.id)); else toast(msg); };
const markBooked = (k, id) => {
  if (k === 'ev') { const r = find(id); if (!r) return null; S.book[D.seriesOf(r)] = { s: 'booked', id: r.id, r, at: now() }; store.set('book', S.book); let pl = S.plans[planIdOf('ev', r.id, r.day)]; if (!pl) { addPlan(planOfEvent(r)); pl = S.plans[planIdOf('ev', r.id, r.day)]; } pl.st = { ...pl.st, booked: true }; if (pl.maybe) delete pl.maybe; savePlans(); return pl; }
  const p = ideaById(id), d = ideaDay(); if (!p) return null; let pl = S.plans[planIdOf('idea', p.id, d)];
  if (!pl) { const slot = slotFor(p, d, d === today() ? clock() + 30 : -1) ?? SLOTS(d).find(([a]) => d > today() || a > clock() + 30); if (!slot) return null; addPlan(planOfPlace(p, d, slot[0], slot[1])); pl = S.plans[planIdOf('idea', p.id, d)]; }
  pl.st = { ...pl.st, booked: true }; if (pl.maybe) delete pl.maybe; savePlans(); return pl;
};

// ONCE IT'S PLANNED: what's done, what's next, and packing, all on the line
const calSay = p => {
  const st = calStateOf(p), open = w => U.a(w, 'calopen', { c: p.cal });
  const who = () => { const lv = WEB || p.start < 0 ? null : leaveAt(p); return lv != null && (p.day > today() || (p.day === today() && lv > clock())) ? (calRemind() && !p.calr ? '' : ', with a reminder to leave') : ''; };   // 3.5: one of them, never both
  if (p.cal && st === 'gone') return U.N('It was taken out of your calendar.') + ' ' + U.a('Put it back', 'calback', { p: p.id });
  if (p.cal && st === 'waiting') { let off = false; try { off = A?.calSyncOff?.() === true; } catch { } return 'It’s on ' + open('your calendar') + (off ? '. Auto-sync is off, so Google gets it once that’s on.' : ', and on its way to Google.'); }
  if (p.cal) return 'On ' + open('your calendar') + who() + '.';
  if (!WEB && S.prefs.calput === false) return 'It isn’t on your calendar. ' + U.a('Plans don’t go in it', 'optgo', { id: 'calput' }) + ' right now.';   // 3.1
  if (!WEB && A?.calAdd && p.day >= today()) return A.calWrite?.() !== 'granted' ? 'It isn’t on your calendar: the app needs your OK. ' + U.a('Allow it', 'calask') : 'It isn’t on your calendar yet. ' + U.a('Add it now', 'calback', { p: p.id });
  return 'It’s on Now, and in Our week.';
};
// 3.7: where its status shows, its three words: Going, Maybe, Not going. Once he's left, only what's done
const rsvpStopOf = plan => { const ok = offOk(plan), x = ok ? rsvpSeg(plan) : ''; return plan.maybe ? { at: -8, i: 'clock', h: 'A maybe', p: 'It isn’t on your calendar until you say Going.', x } : { at: -8, t: 'Done', i: 'check', h: bookedOf(plan) ? 'Planned and booked' : 'Planned', p: calSay(plan), c: ok ? '' : 'past', x }; };
const planStopsOf = (plan, k, id, e) => {
  const L = [], booked = bookedOf(plan), days = plan.day - today(), n = packLeft(plan), all = packOf(plan);
  L.push(rsvpStopOf(plan));
  const ts = tixStopOf(plan); if (ts) L.push(ts); else if (!booked || e.st === 'soon') { const b = bookStopOf(k, id, e, plan); if (b) L.push(b); }
  // packing: the evening before, for an all-day one too (3.2: with no leave time, start -1, it said that day's own evening)
  if (days <= 7 && !plan.gone) { const eve = days <= 0 ? null : plan.day - 1, need = all.filter(i => !(plan.pack ?? []).includes(i.k)); L.push({ at: -3, t: days <= 0 ? (n ? U.N('Now') : 'Done') : eve === today() ? 'Tonight' : esc(D.sayDay(eve ?? plan.day, { weekday: 'short' })), t2: days <= 0 || eve === today() ? '' : 'evening', i: days <= 0 && n ? 'dot' : 'bag', h: n ? (days <= 0 ? U.N('Pack ' + plur(n, 'thing')) : 'Pack') : 'Packed', p: n ? esc(dotted(cap(need.slice(0, 3).map((i, j) => (j ? i.t.charAt(0).toLowerCase() + i.t.slice(1) : i.t)).join(', ') + (need.length > 3 ? ', and ' + nw(need.length - 3) + ' more' : '')))) : 'Everything’s in the bag.', c: n ? 'far' : 'past', open: ['outing', { p: plan.id }], label: 'Pack for it' }); }
  return L;
};
// and under the line: whose it is, and its tickets (3.7: Not going is on the line, in its three words)
const planRowsOf = plan => {
  const own = plan.own, mineIt = own && mine(plan), nm = askName() || herName(), tx = TIXON ? tixOf(plan.id).length : 0, need = TIXON && tixNeed(plan);
  return '<div class="in" style="margin-top:44px">' + U.rows([
    offOk(plan) ? U.row('Change the time', esc(whenSaid(plan)), { act: 'retime', d: { p: plan.id }, r: 'clock' }) : '',   // 3.15
    U.row(own ? esc(ownWord(plan)) : 'Who’s got this one?', own ? (mineIt ? 'So ' + esc(nm || 'the other of you') + ' can let it go' : 'You can let this one go') : 'So the other can let it go', { r: own && !mineIt ? '' : U.sm(own ? 'Hand it back' : 'I’ve got it', 'claim', { p: plan.id }) }),
    TIXON && !tixStopOf(plan) ? U.row(tx ? esc(cap(tixCount(tixOf(plan.id)).replace(/^\d+/, q => nw(+q)))) + ' saved' : 'Tickets or a booking', tx ? 'Ready to show at the door' : need ? 'None saved yet. A photo of them works' : 'Nothing needed. You can save one anyway', { act: 'tix', d: { p: plan.id } }) : '',
    locAsk()]) + '</div>';
};

const DETAIL_ACTS = {
  entry: b => { const u = b.dataset.u; if (!u) return; if (b.dataset.st === 'book' && !WEB) { S.bookTry = { k: b.dataset.k, id: b.dataset.id, at: now() }; store.set('bookTry', S.bookTry); } A ? A.open(u) : window.open(u); setTimeout(paintSheet, 400); },
  bkyes: b => { const had = !!(b.dataset.k === 'ev' ? S.plans[planIdOf('ev', b.dataset.id, find(b.dataset.id)?.day)] : S.plans[planIdOf('idea', b.dataset.id, ideaDay())]); const pl = markBooked(b.dataset.k, b.dataset.id); S.bookTry = null; store.set('bookTry', null); const msg = had ? 'Booked' : 'Booked, and planned for ' + pickDay(pl?.day); if (pl && b.dataset.sv) { paint(); openTixPage(pl.id); toast(msg); return; } if (pl) bookedSaid(pl, msg); paint(); },
  bkno: () => { S.bookTry = null; store.set('bookTry', null); paintSheet(); },
  ibooked: b => { const pl = S.plans[b.dataset.p]; if (!pl) return; pl.st = { ...pl.st, booked: true }; if (pl.src === 'ev') { const r = find(pl.ref); if (r) { S.book[D.seriesOf(r)] = { s: 'booked', id: r.id, r, at: now() }; store.set('book', S.book); } } savePlans(); if (b.dataset.sv) { paint(); openTixPage(pl.id); toast('Booked'); return; } bookedSaid(pl, 'Booked'); paint(); },
  crowdp: b => openPnl('crowd', { t: b.dataset.k, id: b.dataset.id, d: +b.dataset.d, m: +b.dataset.m }),
  wxp: b => openPnl('wx', { d: +b.dataset.d, m: +b.dataset.m, x: b.dataset.x }),
  wherep: b => openPnl('where', { id: b.dataset.id }),
};
