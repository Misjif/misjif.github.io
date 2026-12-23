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
const actRow = (e, data, dir) => '<div class="actrow">' + entryTile(e, data) + dir + '</div>' +
  (e.why ? '<p class="entry-why">' + ic(e.st === 'soon' ? 'clock' : 'info') + '<span>' + esc(e.why) + '</span>' + (e.st === 'soon' && data.includes('data-k="ev"') && !WEB ? '<button class="linkbtn" data-act="remind" ' + data.replace(/data-k="ev" /, '') + '>Remind me</button>' : '') + '</p>' : '');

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

// GOOD TO KNOW, sorted into kinds, each drawn its own way so it reads at a glance: Timing (a timeline where there are times), Bring,
// Getting there, For little ones, Rules, What's there, and the fine print. Everything that was there still is
const KG = [['when', 'clock', 'Timing'], ['wear', 'bag', 'Bring'], ['go', 'pin', 'Getting there'], ['kids', 'smile', 'For little ones'], ['rules', 'alert', 'Rules'], ['more', 'sparkle', 'What’s there']];
const knowBox = (L, anchors = []) => {
  if (!L.length) return '';
  const by = g => L.filter(x => x.g === g), fine = by('fine');
  if (fine.length === L.length) return fine.map(x => '<p class="kfine solo">' + ic('info') + '<span>' + esc(x.s) + '</span></p>').join('');   // only the fine print: a line, not a box
  let h = '<div class="box know"><h3>Good to know</h3>';
  for (const [g, i, name] of KG) {
    const G = by(g); if (!G.length) continue;
    h += '<div class="kg k-' + g + '"><div class="kg-h">' + ic(i) + '<span>' + esc(name) + '</span></div>';
    if (g === 'when') {
      const T = G.filter(x => x.at != null), U = G.filter(x => x.at == null);
      if (T.length) { const all = [...T, ...anchors.filter(a => !T.some(x => Math.abs(x.at - a.at) < 3))].sort((x, y) => x.at - y.at);
        h += '<ol class="ktime">' + all.map(x => '<li' + (x.anchor ? ' class="anc"' : '') + '><b>' + esc(D.hm(((x.at % 1440) + 1440) % 1440)) + '</b><span>' + esc(x.s) + '</span></li>').join('') + '</ol>'; }
      if (U.length) h += '<ul class="klist">' + U.map(x => '<li>' + ic(x.i) + '<span>' + esc(x.s) + '</span></li>').join('') + '</ul>';
    } else if (g === 'wear') h += '<div class="ktiles">' + G.map(x => '<div class="ktile">' + ic(x.i) + '<span>' + esc(x.s) + '</span></div>').join('') + '</div>';
    else if (g === 'rules') h += '<ul class="krules">' + G.map(x => { const k = /\bno\b|not allowed|aren’t allowed|close/i.test(x.s) ? 'no' : /welcome|free/i.test(x.s) ? 'ok' : 'must'; return '<li class="' + k + '">' + ic(k === 'no' ? 'x' : k === 'ok' ? 'check' : 'alert') + '<span>' + esc(x.s) + '</span></li>'; }).join('') + '</ul>';
    else h += '<ul class="klist' + (g === 'go' ? ' kbar' : '') + '">' + G.map(x => '<li>' + ic(x.i) + '<span>' + esc(x.s) + '</span></li>').join('') + '</ul>';
    h += '</div>';
  }
  return h + fine.map(x => '<p class="kfine">' + ic('info') + '<span>' + esc(x.s) + '</span></p>').join('') + '</div>';
};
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
