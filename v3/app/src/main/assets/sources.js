'use strict';
// Lexington Family Events 3.1: where the events come from (Settings), and his own sources. Each is a stop on the line, with when it last
// answered, and has a page: what's next from it, and for his own "Only kids and family events" and Remove. Add another: he pastes a calendar link or a place's events
// page, the phone reads it and finds its events (feeds.js), the app shows what it found and how many are new, and he adds it. From
// then on it's read on every refresh (here and in the widget's own refresh), six weeks ahead, and an event that two sources list
// shows once (dedupe, core.js). The phone asks each site for its page and sends nothing else.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).
const MAXSRC = 12, KINDWORD = { ics: 'Calendar feed', ld: 'Events page', tec: 'WordPress events', sqs: 'Squarespace events', localist: 'Localist calendar' };
const getSrc = url => (A?.readSource ? call(id => A.readSource(id, url), 40000) : Promise.reject(new Error('offline')));
const saveSrcs = () => store.set('srcs', S.srcs);
const srcById = id => S.srcs.find(x => x.id === id) ?? null;
// READING THEM: three at a time, each its own way. One whose calendar moved (its page changed) is looked for again from its page,
// once a day, with the app on the screen. 2.7: on a time budget, so a slow site can't hold up the refresh: each source gets 25 seconds
// in the background job (which Android gives 100 in all) and 60 with the app open, and none starts after 45 or 120. One that ran out
// of time keeps its events and isn't marked as a problem; it's read again next time
const SRCTIME = () => (BG ? [25000, 45000] : [60000, 120000]);
const readMine = async t => {
  if (WEB || !S.srcs.length) return { rows: [], res: {} };
  const L = S.srcs.filter(x => x.feed && D.READ[x.kind]), [each, all] = SRCTIME(), t0 = now(), late = () => Object.assign(new Error('later'), { later: true });
  const got = await D.pool(L, 3, async x => {
    if (now() - t0 > all) throw late();
    let timer; const out = Promise.race([readOneOf(x, t), new Promise((_, no) => { timer = setTimeout(() => no(late()), each); })]); out.finally(() => clearTimeout(timer)).catch(() => {}); return out;
  });
  const rows = [], res = {};
  L.forEach((x, i) => { const g = got[i]; if (g?.later) { res[x.id] = { status: 'later' }; console.log('source ' + x.name + ': out of time, read next time'); } else if (g instanceof Error) { res[x.id] = { status: 'rejected', reason: g }; console.log('source ' + x.name + ': ' + g.message); } else { res[x.id] = { status: 'fulfilled' }; rows.push(...g); x.n = g.length; x.at = now(); } });
  saveSrcs();
  return { rows, res };
};
const readOneOf = async (x, t) => {
  try { return D.sourceRows(x, (await D.readSource(getSrc, x, t)).items, t); }
  catch (e) {
    if (BG || whyBad(e) !== 'form' || !x.page || now() - (x.again ?? 0) < DAYMS) throw e;
    x.again = now(); let f; try { f = await D.findSource(getSrc, x.page, t); } catch { throw e; }   // not found again: it's still the first problem
    x.feed = f.feed; x.kind = f.kind; return D.sourceRows(x, f.items, t);
  }
};
// a source's rows into the events (its old ones go), its details kept, and the screens told
const takeRows = (x, rows, t) => {
  for (const r of rows) { S.about[D.seriesOf(r)] = { ...r.about, at: now() }; delete r.about; }
  S.events = D.merge(S.events, rows, t, r => r.src === 'H' && r.sid === x.id);
  delete S.health['H:' + x.id]; store.set('health', S.health); S.err = healthWords();
  markSeen(); fresh(); save(); store.set('about', S.about); paint(); share();
};
const readOne = async x => {
  const t = today();
  try { const rows = D.sourceRows(x, (await D.readSource(getSrc, x, t)).items, t); x.n = rows.length; x.at = now(); saveSrcs(); takeRows(x, rows, t); }
  catch (e) { noteHealth('H:' + x.id, { status: 'rejected', reason: e }); store.set('health', S.health); if (['srcs', 'srcone'].includes(S.info)) paintSheet(); toast(x.name + ' didn’t answer. It’s read again with the next refresh'); }
};

// WHERE EVENTS COME FROM
const srcCount = pick => { const t = today(); return S.events.filter(r => r.day >= t && pick(r)).length; };
const srcBad = k => { const h = S.health[k]; return !h ? '' : U.N(h.why === 'form' ? 'Its page changed.' : 'No answer since ' + (D.dayOf(h.bad) === today() ? hmS(D.clockOf(h.bad)) + ' today' : D.dayOf(h.bad) === today() - 1 ? 'yesterday' : monDay(D.dayOf(h.bad))) + '.') + ' You’re seeing what it had then'; };
const kidsSw = (on, act, id, p, name) => U.row('Only kids and family events', p, { r: U.sw(on, act, { id }, 'Only kids and family events' + (name ? ', ' + name : '')) });
const srcField = v => '<label class="fld">' + ic('web') + '<input id="sa-url" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="A calendar link, or an events page" aria-label="A calendar link, or a place’s events page" value="' + esc(v ?? '') + '"></label>';
const SRCWORKS = '<p class="para" style="margin-top:20px;font-size:15px;line-height:23px">' + '<b>These work:</b> an iCal, .ics or Subscribe link, a public Google or Outlook calendar, and most places’ own events pages. <b>These don’t:</b> Facebook and Instagram, which need a sign-in.</p>', srcSafe = () => '<div style="margin-top:18px">' + U.note('Your phone asks only for the page. Nothing about your family goes with it.', 'lock') + '</div>';
const srcKeys = () => ['K', 'L', ...S.srcs.map(x => 'H:' + x.id)], ownSrc = k => (k.startsWith('H:') ? srcById(k.slice(2)) : null), srcHas = k => (k === 'K' ? r => r.src === 'K' && !r.deal : k === 'L' ? r => r.src === 'L' : r => r.src === 'H' && r.sid === k.slice(2)), srcAtOf = k => ownSrc(k)?.at || S.srcAt[k] || S.at;
const agoT = ms => { const m = Math.round((now() - (ms || 0)) / 60000); return !ms ? ['Not', 'yet'] : m < 1 ? ['Now', ''] : m < 60 ? [m + ' min', 'ago'] : m < 1440 ? [Math.round(m / 60) + ' hr', 'ago'] : m < 6 * 1440 ? [esc(wdShort(D.dayOf(ms))), esc(D.hm(D.clockOf(ms)))] : [esc(monDay(D.dayOf(ms))), '']; };
const srcsView = () => {
  const full = S.srcs.length >= MAXSRC, keys = srcKeys(), bad = keys.filter(k => S.health[k]), n = srcCount(r => !r.deal), next = (S.at || now()) + 4 * HOUR, nm = Math.round(D.clockOf(next) / 60) * 60;
  const L = keys.map(k => { const x = ownSrc(k), b = S.health[k], c = srcCount(srcHas(k)), [t, t2] = agoT(b ? b.bad : srcAtOf(k)); return { t, t2, i: b ? 'alert' : 'check', h: esc(srcLabel(k)), p: b ? U.N(b.why === 'form' ? 'Its page changed.' : 'It isn’t answering.') + ' You’re seeing what it had then.' : esc(cap(plur(c, 'event'))) + (x ? '. You added this one.' : k === 'L' ? ', for kids and families.' : '.'), c: b ? 'needy' : '', open: ['srcone', { k }], r: ic('right'), label: srcLabel(k) + ', ' + c + ' events' }; });
  const own = srcCount(r => !r.deal && !['K', 'L', 'H', 'U'].includes(r.src)); if (own) L.push({ t: 'Always', i: 'check', h: 'Built into the app', p: esc(cap(plur(own, 'event'))) + ', like the holiday lights.' });   // not his own links' events (U, links.js)
  L.push({ t: 'Next', i: 'refresh', h: S.loading ? 'Right now' : next > now() + 10 * 60000 ? 'Around ' + hmS(nm % 1440).replace('12 AM', 'midnight') : 'When you open the app', p: 'Every few hours, and when you open the app.', c: 'end' });
  return U.plain('Where events come from', '<div class="opt" data-opt="srcs">' + U.line(L, 'margin-top:32px') + '</div>' + U.sec('What to leave out', optRows(['hidden', 'far'])) + (full ? '<div class="in" style="margin-top:32px"><p class="s">That’s ' + nw(MAXSRC) + ' of your own, the most it keeps. Remove one to add another.</p></div>' : ''),
    { say: U.B(n + ' events,') + ' six weeks ahead. ' + (bad.length ? U.N(cap(nw(bad.length)) + ' of ' + nw(keys.length) + (bad.length === 1 ? ' isn’t' : ' aren’t') + ' answering.') : 'All ' + nw(keys.length) + ' are working.'), icons: [U.help(), U.rb('refresh', 'refresh', null, 'Get the newest events', S.loading ? 'busy' : '')], b: full ? '' : U.gold('Add another', 'srcadd', null, { i: 'add' }) });
};
// one source: how it's doing, what's next from it, and for his own the switch and the way out
const srcOneView = () => {
  const k = S.srcK ?? 'K', x = ownSrc(k); if (!srcLabel(k)) return srcsView();
  const b = S.health[k], c = srcCount(srcHas(k)), seen = new Set(), t = today(), next = S.events.filter(r => r.day >= t && srcHas(k)(r)).sort(byTime).filter(r => { const s = D.seriesOf(r); if (seen.has(s)) return false; seen.add(s); return true; }).slice(0, 5), url = x ? x.page || x.feed : k === 'K' ? 'https://lexfun4kids.com/' : 'https://lexpublib.libnet.info/events', drop = S.srcDrop === x?.id && !!x;
  return U.plain(esc(srcLabel(k)), (next.length ? U.sec('Next from it', U.line(endLast(next.map(r => ({ ...evStop(r, { day: true }), t: esc(r.day === t ? 'Today' : wdShort(r.day)) }))), 'margin-left:0;margin-right:0')) : '<div class="in" style="margin-top:28px"><p class="para">Nothing coming up from it yet.</p></div>') +
    '<div class="in" style="margin-top:36px">' + U.rows([x ? kidsSw(!!x.kids, 'srckids', x.id, 'Turn it off to see everything it lists', x.name) : '', U.row('Its page', esc(x ? D.hostOf(url) + ', ' + (KINDWORD[x.kind] ?? 'events').replace(/^(Calendar|Events)/, w => w.toLowerCase()) : D.hostOf(url)), { act: 'url', d: { url }, r: 'web' }), x ? U.row(drop ? U.N('Tap again to remove it') : 'Remove it', 'Its events go with it', { act: 'srcdrop', d: { id: x.id }, r: 'x', label: (drop ? 'Tap again to remove ' : 'Remove ') + x.name }) : '']) + '</div>',
    { say: b ? srcBad(k) + '.' : U.B(cap(plur(c, 'event')) + ',') + ' six weeks ahead. It answered ' + esc(agoWords(srcAtOf(k))) + '.', b: b ? U.gold('Try it again', 'refresh', null, { i: 'refresh' }) : '' });
};

// ADD A SOURCE: the link, what it found, then add it
const FAILS = {
  link: ['That isn’t a web link', 'Paste the whole link, starting with https:// (or webcal://).'],
  social: ['Facebook and Instagram can’t be read', 'They need a sign-in. Try the place’s own website, or its calendar link.'],
  builtin: ['That one is built in', 'Its events are already in the app.'],
  dup: ['You added this one already', 'It’s with the others, under Where events come from.'],
  private: ['That Google calendar isn’t public', 'Its owner can share it publicly in Google Calendar’s settings, under Access permissions.'],
  none: ['No events found there', 'Try the place’s calendar link: it often says iCal, Subscribe or Add to calendar.'],
  net: ['The page didn’t answer', 'Check the link, or try again in a moment.'],
  full: ['That’s ' + MAXSRC + ' sources', 'Remove one to add another.'],
};
// CALENDARS NEAR YOU TO TRY, under the link: a tap on one does what pasting its link and reading it does (the same screens, the same
// Add). One he has added (a source of his on the same site, at its address or above or below it) isn't listed. They weren't read from
// here, only by the phone, so one may find nothing: it says so as a pasted link does, and offers its page in the browser.
// [name, link, what it's good for, the page to open when the link is a calendar file]
const SRCNEAR = [
  ['Yodel Lexington community', 'https://events.yodel.today/lexington-ky/community', 'Library, museum and community events'],
  ['LexArts calendar', 'https://www.lexarts.org/discover/eventscalendar', 'Kids’ theater and arts'],
  ['Infinite Industries', 'https://infinite.industries/', 'Arts and culture, some for kids'],
  ['Visit Berea', 'https://www.visitberea.com/events-calendar/', 'Berea’s events, some for families'],
  ['Visit Woodford', 'https://www.visitwoodford.com/events/', 'Versailles and Midway'],
  ['Visit Richmond', 'https://www.visitrichmondky.com/events/', 'Richmond and EKU family nights'],
  ['Paris and Bourbon County', 'https://pariskytourism.com/events/list/?ical=1', 'Paris’s calendar', 'https://pariskytourism.com/events/list/'],
];
const srcSame = (a, b) => { try { const x = new URL(a), y = new URL(b), p = u => u.pathname.replace(/\/+$/, '') + '/'; return x.hostname.replace(/^www\./, '') === y.hostname.replace(/^www\./, '') && (p(x).startsWith(p(y)) || p(y).startsWith(p(x))); } catch { return false; } };
const srcNear = () => SRCNEAR.filter(([, u]) => !S.srcs.some(x => [x.page, x.feed].some(v => v && srcSame(v, u))));
const srcAddView = () => {
  const a = S.sa ?? { state: 'enter', url: '' }, box = x => '<div class="in" style="margin-top:22px">' + x + '</div>';
  if (a.state === 'reading') return U.plain('Looking for its events', box('<label class="fld">' + ic('web') + '<input type="url" value="' + esc(a.url) + '" disabled aria-label="The link"></label>') + '<div class="in" style="margin-top:28px"><div class="sk"></div><div class="sk"></div><div class="sk" style="width:70%"></div></div>', { say: 'It can take half a minute.' });
  if (a.state === 'found') {
    const f = a.found, rows = a.kids ? a.rk : a.ra, n = rows.length, dup = a.kids ? a.dk : a.da, seen = new Set(), next = rows.filter(r => { const k = D.seriesOf(r); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 5), last = n ? Math.max(...rows.map(r => r.day)) : 0, own = f.kind === 'ics' || f.kind === 'localist';
    const L = endLast(next.map(r => ({ t: esc(r.day === today() ? 'Today' : r.day - today() < 7 ? wdShort(r.day) : monDay(r.day)), t2: esc(r.start >= 0 ? D.hm(r.start) : 'all day'), i: icOf(r), h: esc(r.title), p: a.twins.has(r.id) ? 'Already in the app.' : r.place ? esc(shortPlace(r.place)) + '.' : '' })));
    return U.plain(esc(a.name ?? f.name), (n ? U.line(L, 'margin-top:32px') + (n > next.length ? '<div class="in" style="margin-top:18px"><p class="s">And ' + nw(n - next.length) + ' more, through ' + esc(D.sayDay(last, { month: 'long', day: 'numeric' })) + '.</p></div>' : '') : '<div class="in" style="margin-top:28px"><p class="para">' + (a.kids && a.ra.length ? 'None of its ' + nw(a.ra.length) + ' events say they’re for kids or families. Turn off the switch below to see them.' : 'Nothing coming up yet. Add it, and its events show up as they’re posted.') + '</p></div>') +
      '<div class="in" style="margin-top:32px">' + (a.rk.length < a.ra.length ? kidsSw(!!a.kids, 'sakids', '', cap(nw(a.rk.length)) + ' of its ' + nw(a.ra.length) + ' say they’re for kids') + '<div style="height:14px"></div>' : '') + U.inp('Its name', '<input id="sa-name" type="text" maxlength="60" value="' + esc(a.name ?? f.name) + '" autocomplete="off">') + '<div style="margin-top:22px">' + U.note('Read with every refresh from now on. Your phone asks only for the page.', 'lock') + '</div></div>',
      { k: esc(cap(plur(n, 'event')) + ' in the next six weeks'), say: (own ? 'It has its own calendar, so it stays up to date.' : 'Its events page says when and where, so the app can read it.') + (dup ? ' ' + (dup >= n ? 'All of them are here already.' : cap(nw(dup)) + (dup === 1 ? ' is' : ' are') + ' here already.') : ''), art: n ? artOf(rows[0]) : 'page', b: U.btn('Another link', 'saback') + U.gold('Add this source', 'sasave', null, { i: 'check' }) });
  }
  const bad = a.state === 'fail' ? FAILS[a.why] ?? FAILS.none : null, near = srcNear(), tried = bad && ['none', 'net'].includes(a.why) ? SRCNEAR.find(s => D.linkOf(s[1]) === a.url) : null, see = tried ? tried[3] ?? tried[1] : '';
  return U.plain('Add a source', box(srcField(a.url)) + (see ? box(U.rows([U.row('Try its page in your browser', esc(D.hostOf(see)), { act: 'url', d: { url: see }, r: 'web' })])) : '') +
    (near.length ? U.sec('Calendars near you to try', U.rows(near.map(([n, u, w]) => U.row(esc(n), esc(w), { act: 'sanear', d: { url: u } }))) + '<p class="s" style="margin-top:18px">Some calendars don’t allow apps to read them, so they aren’t here.</p>') : '') +
    '<div class="in"' + (near.length ? ' style="margin-top:24px"' : '') + '>' + SRCWORKS + srcSafe() + '</div>', { say: bad ? U.N(bad[0] + '.') + ' ' + esc(bad[1]) : 'A place whose events you’d like to see here.', b: U.btn('Paste', 'sapaste', null, { i: 'copy' }) + U.gold('Find its events', 'saread', null, { i: 'search' }) });
};
// how many of a source's events the app already has (from another source): the ones that would show once
const twinsOf = rows => { const g = D.twins([...S.events, ...rows], twinInfo, srcPri), mine = new Set(rows.map(r => r.id)), out = new Set(); for (const [id, x] of g) if (mine.has(id) !== mine.has(x.keep.id)) out.add(mine.has(id) ? id : x.keep.id); return out; };
const srcRead = async raw => {
  const url = D.linkOf(raw), t = today(), shown = url || String(raw ?? '').trim();
  const fail = why => { S.sa = { state: 'fail', why, url: shown }; if (S.info === 'srcs') openPage('srcadd'); else if (S.info === 'srcadd') paintSheet(); };
  if (!url) return fail('link');
  if (S.srcs.length >= MAXSRC) return fail('full');
  if (S.srcs.some(x => x.page === url || x.feed === url)) return fail('dup');
  S.sa = { state: 'reading', url }; if (S.info === 'srcs') openPage('srcadd'); else paintSheet();
  let f;
  try { f = await D.findSource(getSrc, url, t); }
  catch (e) { if (S.sa?.url !== url) return; const m = String(e?.message ?? e); return fail(/^net/.test(m) ? 'net' : FAILS[m] ? m : 'none'); }
  if (S.sa?.url !== url || S.sa.state !== 'reading') return;   // he went on to something else
  if (S.srcs.some(x => x.feed === f.feed)) return fail('dup');
  const as = kids => ({ id: 'new', name: f.name, page: f.page, kids }), ra = D.sourceRows(as(false), f.items, t), rk = D.sourceRows(as(true), f.items, t), twins = twinsOf(ra);
  S.sa = { state: 'found', url, found: f, name: f.name, ra, rk, twins, da: twins.size, dk: rk.filter(r => twins.has(r.id)).length, kids: rk.length > 0 && rk.length / ra.length < .8 };   // mostly not for kids: only theirs, to start (2.7: never when that's none of them: a children's museum seldom says "kids")
  if (S.info === 'srcadd') paintSheet();
};
const saName = () => { const e = $('#sa-name'); if (e && S.sa) S.sa.name = e.value; };
const srcSave = () => {
  const a = S.sa; if (a?.state !== 'found') return; saName();
  const f = a.found, t = today(), x = { id: D.hash36(f.feed + '|' + now()).slice(0, 7), name: String(a.name ?? '').trim().slice(0, 60) || f.name || D.hostOf(f.page), page: f.page, feed: f.feed, kind: f.kind, kids: !!a.kids, added: now(), at: now(), n: 0 };
  const rows = D.sourceRows(x, f.items, t); x.n = rows.length;
  S.srcs.push(x); saveSrcs(); S.sa = null;
  if (H.length && H[H.length - 1].info === 'srcs') restore(H.pop()); else { S.info = 'srcs'; paintSheet(); }
  takeRows(x, rows, t);
  const n = srcCount(r => r.src === 'H' && r.sid === x.id); toast('Added ' + x.name + (n ? ': ' + n + ' new event' + (n === 1 ? '' : 's') : ''));
};
const SRC_ACTS = {
  srcs: () => openPage('srcs'), srcone: b => { S.srcK = b.dataset.k; S.srcDrop = null; openPage('srcone'); },
  srcadd: () => { if (S.srcs.length >= MAXSRC) { toast('That’s ' + MAXSRC + ' sources: remove one first'); return; } S.sa = { state: 'enter', url: '' }; openPage('srcadd'); setTimeout(() => $('#sa-url')?.focus(), 300); },
  sapaste: async () => { let u = ''; try { u = String(A?.paste?.() ?? '').trim(); } catch { } if (!u) try { u = (await navigator.clipboard.readText()).trim(); } catch { } const l = D.linkOf(u); if (!l) { toast('No link to paste'); return; } const e = $('#sa-url'); if (e) e.value = l; },
  saread: () => { const e = $('#sa-url'); e?.blur(); srcRead(e?.value ?? S.sa?.url ?? ''); },
  sanear: b => { const e = $('#sa-url'), u = b.dataset.url; if (e) { e.value = u; e.blur(); } srcRead(u); },   // a calendar near you: as if its link were pasted and read
  sakids: () => { if (!S.sa?.found) return; saName(); S.sa.kids = !S.sa.kids; paintSheet(); },
  saback: () => { S.sa = { state: 'enter', url: '' }; paintSheet(); setTimeout(() => $('#sa-url')?.focus(), 300); },
  sasave: () => srcSave(),
  srckids: b => { const x = srcById(b.dataset.id); if (!x) return; x.kids = !x.kids; saveSrcs(); paintSheet(); toast(x.kids ? 'Only its kids and family events, from now on' : 'All of its events, from now on'); readOne(x); },
  srcdrop: b => {
    const id = b.dataset.id, x = srcById(id); if (!x) return;
    if (S.srcDrop !== id) { S.srcDrop = id; paintSheet(); setTimeout(() => { if (S.srcDrop === id) { S.srcDrop = null; if (S.info === 'srcone') paintSheet(); } }, 5000); return; }
    S.srcDrop = null; S.srcs = S.srcs.filter(y => y.id !== id); saveSrcs();
    S.events = S.events.filter(r => !(r.src === 'H' && r.sid === id)); for (const r of S.events) if (r.also) r.also = r.also.filter(y => y.sid !== id);
    delete S.health['H:' + id]; store.set('health', S.health); S.err = healthWords();
    fresh(); save(); if (S.info === 'srcone') back(); else paint(); share(); toast(x.name + ' and its events are gone');
  },
  lksrc: () => { const u = S.lk?.url; if (!u) return; closeSheet(); openInfo(); SRC_ACTS.srcs(); S.sa = { state: 'enter', url: u }; openPage('srcadd'); srcRead(u); },   // from Add from a link: a page that lists many events
};
