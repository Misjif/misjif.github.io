// THE DETAIL PAGE'S SHARED PARTS (2.9). Every page about one thing (an event, a place, a deal) is built the same way, in the same order:
// the title, then [Entry | Directions], then Going?, the weather and where, the small facts, Good to know, how busy and how active,
// the details, and where it's from; at the bottom, Plan it and Invite. The same thing is always in the same place.

// ENTRY: how you get in, always left of Directions. Tickets or a sign-up open the page where you book, at once (the organizer's own
// page when the listing gives it); nothing to book says so, in the same place. A tile opens a page only when there is one to open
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
  return { st: 'none', i: 'check', h: no ? 'No sign-up needed' : 'Just show up', s: no ? (r.free ? 'Free' : 'The listing says so') : r.free ? 'Free · nothing to book' : 'Nothing to book', url: own };
};
const entryOfPlace = (p, plan) => {
  const note = [p.costNote ?? '', ...(p.tips ?? [])].find(s => BOOKY.test(s)) ?? '';
  if (note) return plan?.st?.booked ? { st: 'booked', i: 'check', h: 'Booked', s: p.url ? 'Their page' : 'You’re all set', url: p.url || '' } : { st: 'book', i: 'ticket', h: 'Book ahead', s: bookNote(note), url: p.url || '', why: note };   // no website known: it still says so, without a link
  if (p.cost === 0) return { st: 'none', i: 'check', h: 'Free entry', s: p.costNote ? shortCost(p.costNote) : 'Just show up', url: '' };
  return { st: 'pay', i: 'tag', h: 'Admission', s: shortCost(p.costNote) || (p.cost === 1 ? 'Low cost' : 'Paid entry'), url: p.url || '', why: p.costNote && shortCost(p.costNote) !== p.costNote.replace(/\.$/, '') ? p.costNote : '' };
};
const tileIn = (i, h, s) => '<span class="eic">' + ic(i) + '</span><span class="et"><b>' + esc(h) + '</b><i>' + esc(s) + '</i></span>';
const entryTile = (e, data) => e.url
  ? '<button class="etile entry e-' + e.st + '" data-act="entry" data-u="' + esc(e.url) + '" data-st="' + e.st + '" ' + data + ' aria-label="' + esc(e.h + ', ' + e.s + ', opens the page') + '">' + tileIn(e.i, e.h, e.s) + ic('right', 'chev') + '</button>'
  : '<div class="etile entry e-' + e.st + '" role="note" aria-label="' + esc('Entry: ' + e.h + ', ' + e.s) + '">' + tileIn(e.i, e.h, e.s) + '</div>';
const dirTile = (data, sub) => data
  ? '<button class="etile dirt" ' + data + ' aria-label="' + esc('Directions to ' + sub) + '">' + tileIn('go', 'Directions', sub) + ic('right', 'chev') + '</button>'
  : '<div class="etile dirt off" role="note">' + tileIn('go', 'Directions', sub) + '</div>';
// the row itself, and under it, a line on why to book (or a place's own words on getting in) when there is one
// each fact once: words that were already said. mostlySaid: most of a line's words are in what's shown already.
// dropSaid: a clause of a line that was already said goes ("…, and busy days sell out" after "busy days sell out")
const wordsOf = t => String(t ?? '').toLowerCase().match(/[a-z0-9]{3,}/g) ?? [];
const mostlySaid = (line, shown) => { const w = wordsOf(line), have = new Set(wordsOf(shown)); return w.length > 0 && w.filter(x => have.has(x)).length / w.length >= 0.7; };
const dropSaid = (line, said) => { const norm = t => wordsOf(t).join(' '), had = norm(said), parts = String(line).split(/(,\s+and\s+|;\s+|,\s+)/);
  let out = ''; for (let i = 0; i < parts.length; i += 2) { const c = parts[i], n = norm(c); if (n.split(' ').length >= 3 && had.includes(n)) continue; out += (out && i ? parts[i - 1] : '') + c; }
  out = out.trim().replace(/[,;:\s]+$/, ''); return out && !/[.!?]$/.test(out) ? out + '.' : out; };
// the line under the tiles says only what the tile doesn't: a why that opens with the tile's own words drops them
const whyLess = (why, s) => { const t = String(s ?? '').replace(/[.…]+$/, ''); if (!why || t.length < 8 || !why.toLowerCase().startsWith(t.toLowerCase())) return why; const rest = why.slice(t.length).replace(/^[\s.;:,–-]+/, ''); return rest ? rest[0].toUpperCase() + rest.slice(1) : ''; };
const actRow = (e, data, dir) => { const why = whyLess(e.why, e.s); return '<div class="actrow">' + entryTile(e, data) + dir + '</div>' +
  (why ? '<p class="entry-why">' + ic(e.st === 'soon' ? 'clock' : 'info') + '<span>' + esc(why) + '</span>' + (e.st === 'soon' && data.includes('data-k="ev"') && !WEB ? '<button class="linkbtn" data-act="remind" ' + data.replace(/data-k="ev" /, '') + '>Remind me</button>' : '') + '</p>' : ''); };

// BOOKING AND PLANNING, tied both ways. Opening the page to book, then coming back, asks "Did you get tickets?": a yes marks it booked
// and plans it too. Planning one that needs booking adds the next step, book it, to its plan; it stays until it's booked
const bookAsk = (k, id, e, planned) => {
  const t = S.bookTry; if (WEB || !t || t.k !== k || t.id !== id || now() - t.at > 6 * 3600000 || e.st !== 'book') return '';   // not before sign-up opens
  const q = e.h === 'Get tickets' ? 'Did you get tickets?' : e.h === 'Sign up' ? 'Did you sign up?' : 'Did you book it?';
  return '<div class="bookask" role="group" aria-label="' + esc(q) + '"><b>' + esc(q) + '</b><div class="row"><button class="btn gold sm" data-act="bkyes" data-k="' + k + '" data-id="' + esc(id) + '">' + ic('check') + (planned ? 'Yes, booked' : 'Yes: plan it too') + '</button><button class="btn glass sm" data-act="bkno">Not yet</button></div></div>';
};
const bookStep = (k, id, e, pid) => (e.st === 'book' || e.st === 'soon') && pid ? '<div class="pstep"><span class="pst-n">' + ic(e.i) + '</span><span class="pst-t"><b>Next: ' + esc(e.st === 'soon' ? 'sign up when it opens' : e.h === 'Get tickets' ? 'get the tickets' : e.h === 'Sign up' ? 'sign up' : 'book it') + '</b><i>' + esc(e.s) + '</i></span>' +
  (e.url ? '<button class="btn gold sm" data-act="entry" data-u="' + esc(e.url) + '" data-st="' + e.st + '" data-k="' + k + '" data-id="' + esc(id) + '">' + esc(e.st === 'soon' ? 'Page' : e.h === 'Get tickets' ? 'Tickets' : e.h === 'Sign up' ? 'Sign up' : 'Book') + '</button>' : '') + '<button class="linkbtn" data-act="ibooked" data-p="' + esc(pid) + '">I booked it</button></div>' : '';
const markBooked = (k, id) => {
  if (k === 'ev') { const r = find(id); if (!r) return null; S.book[D.seriesOf(r)] = { s: 'booked', id: r.id, r, at: now() }; store.set('book', S.book); let pl = S.plans[planIdOf('ev', r.id, r.day)]; if (!pl) { addPlan(planOfEvent(r)); pl = S.plans[planIdOf('ev', r.id, r.day)]; } pl.st = { ...pl.st, booked: true }; if (pl.maybe) delete pl.maybe; savePlans(); return pl; }
  const p = ideaById(id), d = ideaDay(); if (!p) return null; let pl = S.plans[planIdOf('idea', p.id, d)];
  if (!pl) { const slot = SLOTS().find(([a]) => d > today() || a > clock() + 30); if (!slot) return null; addPlan(planOfPlace(p, d, slot[0], slot[1])); pl = S.plans[planIdOf('idea', p.id, d)]; }
  pl.st = { ...pl.st, booked: true }; if (pl.maybe) delete pl.maybe; savePlans(); return pl;
};
const DETAIL_ACTS = {
  entry: b => { const u = b.dataset.u; if (!u) return; if (b.dataset.st === 'book' && !WEB) { S.bookTry = { k: b.dataset.k, id: b.dataset.id, at: now() }; store.set('bookTry', S.bookTry); } A ? A.open(u) : window.open(u); setTimeout(paintSheet, 400); },
  bkyes: b => { const had = !!(b.dataset.k === 'ev' ? S.plans[planIdOf('ev', b.dataset.id, find(b.dataset.id)?.day)] : S.plans[planIdOf('idea', b.dataset.id, ideaDay())]); const pl = markBooked(b.dataset.k, b.dataset.id); S.bookTry = null; store.set('bookTry', null); if (pl) toast(had ? 'Booked' : 'Booked, and planned for ' + pickDay(pl.day)); paint(); },
  bkno: () => { S.bookTry = null; store.set('bookTry', null); paintSheet(); },
  ibooked: b => { const pl = S.plans[b.dataset.p]; if (!pl) return; pl.st = { ...pl.st, booked: true }; if (pl.src === 'ev') { const r = find(pl.ref); if (r) { S.book[D.seriesOf(r)] = { s: 'booked', id: r.id, r, at: now() }; store.set('book', S.book); } } savePlans(); toast('Booked'); paint(); },
};

// 2.10: THE PAGE IN QUESTIONS (Brian, 22 Dec 22:59). At a glance first: the answers to what's asked first, each a tap from its details. Then
// one section per question, in the same order on every page: Your plan (once planned), When, Where, What to expect, About. Each section's
// heading is its answer, under a small word for the question; each kind of information has its own look (tiles, a timeline, rows, meters,
// text); the why and the background fold away, and stay open or shut as he left them. (NN/g: the inverted pyramid, layer-cake scanning,
// progressive disclosure, common region; Baymard: collapsed sections on mobile, never the key facts)
const atGlance = L => '<div class="atg">' + L.filter(Boolean).map(g => '<button class="atg-t' + (g.c ? ' ' + g.c : '') + '" data-act="jump" data-to="' + g.to + '" aria-label="' + esc(g.k + ': ' + g.v + (g.s ? ', ' + g.s : '')) + '"><span class="atg-k">' + (g.svg ?? ic(g.i)) + esc(g.k) + '</span><b>' + esc(g.v) + '</b>' + (g.s ? '<i>' + esc(g.s) + '</i>' : '') + '</button>').join('') + '</div>';
const dsec = (id, i, q, head, body, cls = '') => '<section class="dsec' + (cls ? ' ' + cls : '') + '" id="' + id + '"><div class="dsec-q">' + ic(i) + esc(q) + '</div>' + (head ? '<h2 class="dsec-h">' + head + '</h2>' : '') + body + '</section>';   // head is HTML, escaped by the caller
const dfold = (key, label, body) => body ? '<details class="dfold" data-k="' + esc(key) + '"' + (S.det?.[key] ? ' open' : '') + '><summary><span>' + esc(label) + '</span>' + ic('down', 'chev') + '</summary><div class="dfold-b">' + body + '</div></details>' : '';
if (!BG) document.addEventListener('toggle', e => { const d = e.target; if (d?.matches?.('details.dfold')) { S.det = S.det ?? {}; S.det[d.dataset.k] = d.open; } }, true);
// a tile's tap scrolls the page itself to its part (scrollIntoView could also shift the sheet around it near the page's end)
DETAIL_ACTS.jump = b => { const e = document.getElementById(b.dataset.to), pane = document.getElementById('panel'); if (!e || !pane) return;
  pane.scrollTo({ top: Math.max(0, pane.scrollTop + e.getBoundingClientRect().top - pane.getBoundingClientRect().top - 12), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
// ages, short enough for a tile: "1–11", "All ages"
const AGEMAP = [[/bab|infant/i, 0, 1], [/toddler/i, 1, 3], [/preschool/i, 3, 5], [/elementary|school[- ]age/i, 5, 11], [/tween|middle school/i, 10, 13], [/teen/i, 13, 18]];
const ageShort = t => { const s = String(t ?? '').trim(); if (!s) return ''; if (/all ages|babies to teens|everyone|any age/i.test(s)) return 'All ages'; const m = AGEMAP.filter(([re]) => re.test(s)); if (!m.length) return s.length <= 12 ? s : s.split(/[,;(]/)[0].trim().slice(0, 12); const lo = Math.min(...m.map(x => x[1])), hi = Math.max(...m.map(x => x[2])); return lo === 0 && hi >= 18 ? 'All ages' : lo + '–' + hi + (hi >= 18 ? '+' : ''); };
// the tips' kinds, each drawn its own way (2.9), now placed in the section they answer: times in When, getting there in Where, bring,
// little ones and rules in What to expect, what's there and the fine print in About
const kTime = (T, anchors = []) => { if (!T.length) return ''; const all = [...T, ...anchors.filter(a => !T.some(x => Math.abs(x.at - a.at) < 3))].sort((x, y) => x.at - y.at);
  return '<ol class="ktime">' + all.map(x => '<li' + (x.anchor ? ' class="anc"' : '') + '><b>' + esc(D.hm(((x.at % 1440) + 1440) % 1440)) + '</b><span>' + esc(x.s) + '</span></li>').join('') + '</ol>'; };
const kList = (G, cls = '') => G.length ? '<ul class="klist' + (cls ? ' ' + cls : '') + '">' + G.map(x => '<li>' + ic(x.i) + '<span>' + esc(x.s) + '</span></li>').join('') + '</ul>' : '';
const kTiles = G => G.length ? '<div class="ktiles">' + G.map(x => '<div class="ktile">' + ic(x.i) + '<span>' + esc(x.s) + '</span></div>').join('') + '</div>' : '';
const kRules = G => G.length ? '<ul class="krules">' + G.map(x => { const k = /\bno\b|not allowed|aren’t allowed/i.test(x.s) ? 'no' : /welcome|free/i.test(x.s) ? 'ok' : 'must'; return '<li class="' + k + '">' + ic(k === 'no' ? 'x' : k === 'ok' ? 'check' : 'alert') + '<span>' + esc(x.s) + '</span></li>'; }).join('') + '</ul>' : '';
const kFine = G => G.map(x => '<p class="kfine">' + ic('info') + '<span>' + esc(x.s) + '</span></p>').join('');
const kGroup = (g, i, name, body) => body ? '<div class="kg k-' + g + '"><div class="kg-h">' + ic(i) + '<span>' + esc(name) + '</span></div>' + body + '</div>' : '';
// What to expect's rows: the crowd (a small gauge, its word, why folded away), how active, the weather
const crowdRow = (c, note, extra, key, fine) => '<div class="xrow"><div class="xg">' + gauge(c) + '</div><div class="xt"><span class="xk">Crowd</span><b class="c' + c.level + '">' + esc(c.word) + '</b><i>' + esc(note) + '</i></div></div>' + extra +
  dfold(key, 'Why ' + c.word.toLowerCase() + ', and how it’s estimated', '<ul class="reasons">' + c.reasons.map(x => '<li>' + (x.n > 0 ? ic('up2', 'u') : x.n < 0 ? ic('down2', 'd') : ic('dot', 'z')) + '<span>' + esc(x.why) + '</span></li>').join('') + '</ul><div class="fine">' + esc(fine) + '</div>');
const actRowX = (n, why, hard, how) => '<div class="xrow xact"><div class="xt"><span class="xk">Activity</span><div class="lvls" aria-hidden="true">' + ['Low', 'Medium', 'High'].map((x, i) => '<span class="lvl act' + (i + 1) + (i + 1 === n ? ' on' : '') + '">' + x + '</span>').join('') + '</div><p class="actwhy">' + ic('walk') + '<span><b class="act' + n + '">' + ACTWORD[n] + '</b> · ' + esc(why) + '</span></p>' + (hard ? hardLine(hard) : '') + '<p class="xfine">' + esc(how) + '</p></div></div>';
const wxRowX = (svg, big, lo, line, note) => '<div class="xrow xwx"><div class="xi">' + svg + '</div><div class="xt"><span class="xk">Weather</span><b>' + big + (lo ? ' <span class="lo">' + lo + '</span>' : '') + '</b><i>' + line + '</i>' + (note ? '<i>' + note + '</i>' : '') + '</div></div>';   // already escaped
// a place's tips are plain sentences: sorted by what they're about (its history and features first, so "opened on an old parking lot" isn't parking)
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

// 2.11: A PLANNED PAGE'S BAR (an event's or a place's): the calendar (or Planned), its arrow, and Invite. The arrow's menu takes it off
// (Brian, 23 Dec 07:13: "a somewhat easy way to cancel the event and remove it from my Google calendar"): two taps, as Plan it's other ways
const plannedBar = (mid, plan, inv) => {
  const open = S.evMore === mid, pid = esc(plan.id), cal = plan.cal && !plan.maybe;
  const menu = open ? '<div class="evmenu" role="menu"><button role="menuitem" class="no" data-act="unplan" data-p="' + pid + '">' + ic('calx') + '<span><b>' + (plan.maybe ? 'Take it off' : 'Not going') + '</b><i>' + (cal ? 'Off your plans, and off your calendar' : 'Off your plans') + '</i></span></button></div>' : '';
  const main = plan.maybe ? '<button class="act main" data-act="mkyes" data-p="' + pid + '">' + ic('check') + 'Make it a yes</button>'
    : cal ? '<button class="act wide" data-act="calopen" data-c="' + esc(plan.cal) + '">' + ic('check') + 'On your calendar</button>'
    : '<button class="act wide" data-act="evmore" data-id="' + esc(mid) + '" aria-expanded="' + open + '">' + ic('check') + 'Planned</button>';
  return menu + '<div class="actions ev"><div class="planit" role="group" aria-label="Your plan">' + main + '<button class="act ' + (plan.maybe ? 'main' : 'wide') + ' sq" data-act="evmore" data-id="' + esc(mid) + '" aria-label="' + (plan.maybe ? 'Take it off' : 'Not going') + '" aria-expanded="' + open + '">' + ic('down') + '</button></div>' + inv + '</div>';
};
