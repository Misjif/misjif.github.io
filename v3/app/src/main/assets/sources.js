'use strict';
// Lexington Family Events 3.0: where the events come from, and his own sources. Settings → Event sources says where the events come from and how each
// source is doing; his own have "Only kids and family events" and Remove. Add a source: he pastes a calendar link or a place's events
// page, the phone reads it and finds its events (feeds.js), the app shows what it found and how many are new, and he adds it. From
// then on it's read on every refresh (here and in the widget's own refresh), six weeks ahead, and an event that two sources list
// shows once (dedupe, core.js). The phone asks each site for its page and sends nothing else.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (core.js first, shell.js last).
const MAXSRC = 12, KINDWORD = { ics: 'Calendar feed', ld: 'Events page', tec: 'WordPress events', sqs: 'Squarespace events', localist: 'Localist calendar' };
const getSrc = url => (A?.readSource ? call(id => A.readSource(id, url), 40000) : Promise.reject(new Error('offline')));
const saveSrcs = () => store.set('srcs', S.srcs);
const srcById = id => S.srcs.find(x => x.id === id) ?? null;
// READING THEM: three at a time, each its own way. One whose calendar moved (its page changed) is looked for again from its page,
// once a day, with the app on the screen. 2.7: on a time budget, so a slow site can't hold up the refresh: each source gets 25 seconds
// in the background job (which Android gives 100 in all) and 60 with the app open, and none starts after 45 or 120. One that ran out
// of time keeps its events and isn't marked as a problem; it's read again next time
const SRCTIME = () => S.srcTime ?? (BG ? [25000, 45000] : [60000, 120000]);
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
  catch (e) { noteHealth('H:' + x.id, { status: 'rejected', reason: e }); store.set('health', S.health); if (S.info === 'srcs') paintSheet(); toast(x.name + ' didn’t answer. It’s read again with the next refresh'); }
};

// SETTINGS → EVENT SOURCES
const srcCount = pick => { const t = today(); return S.events.filter(r => r.day >= t && pick(r)).length; };
const srcBad = k => { const h = S.health[k]; return !h ? '' : U.N(h.why === 'form' ? 'Its page changed.' : 'No answer since ' + (D.dayOf(h.bad) === today() ? hmS(D.clockOf(h.bad)) + ' today' : D.dayOf(h.bad) === today() - 1 ? 'yesterday' : monDay(D.dayOf(h.bad))) + '.') + ' You’re seeing what it had then'; };
const srcSummary = () => { const bad = Object.keys(S.health).filter(srcLabel).length; return bad ? cap(nw(bad)) + (bad === 1 ? ' isn’t' : ' aren’t') + ' answering' : S.srcs.length ? 'Two built in, and ' + nw(S.srcs.length) + ' of yours' : 'Two built in. Add your own'; };
const kidsSw = (on, act, id, p, name) => U.row('Only kids and family events', p, { r: U.sw(on, act, { id }, 'Only kids and family events' + (name ? ', ' + name : '')) });
const srcMine = x => {
  const n = srcCount(r => r.src === 'H' && r.sid === x.id), open = S.srcs.length === 1 || S.srcOpen === x.id, drop = S.srcDrop === x.id, bad = srcBad('H:' + x.id);
  return U.row(esc(x.name), bad || esc(D.hostOf(x.page || x.feed) + ', ' + (KINDWORD[x.kind] ?? 'events').toLowerCase().replace('wordpress', 'WordPress').replace('squarespace', 'Squarespace').replace('localist', 'Localist')), { act: S.srcs.length > 1 ? 'srcopen' : null, d: { id: x.id }, v: String(n), r: S.srcs.length > 1 ? (open ? 'up' : 'down') : '', label: x.name + ', ' + n + ' events' }) +
    (open ? kidsSw(!!x.kids, 'srckids', x.id, '', x.name) + '<div class="acts" style="margin-top:0">' + U.sm('Its page', 'url', { url: x.page || x.feed }, { i: 'web' }) + U.sm(drop ? 'Tap again to remove' : 'Remove', 'srcdrop', { id: x.id }, { c: drop ? 'n' : '', label: (drop ? 'Tap again to remove ' : 'Remove ') + x.name }) + '</div>' : '');
};
const srcField = v => '<label class="fld">' + ic('web') + '<input id="sa-url" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="A calendar link, or an events page" aria-label="A calendar link, or a place’s events page" value="' + esc(v ?? '') + '"></label>';
const SRCWORKS = '<p class="para" style="margin-top:20px;font-size:15px;line-height:23px">' + '<b>These work:</b> an iCal, .ics or Subscribe link, a public Google or Outlook calendar, and most places’ own events pages. <b>These don’t:</b> Facebook and Instagram, which need a sign-in.</p>', srcSafe = () => '<div style="margin-top:18px">' + U.note('Your phone asks only for the page. Nothing about your family goes with it.', 'lock') + '</div>';
const srcsView = () => {
  const bad = Object.keys(S.health).filter(srcLabel).length, full = S.srcs.length >= MAXSRC, bk = srcBad('K'), bl = srcBad('L');
  const h = '<div class="in" style="margin-top:28px">' + U.rows([U.row('Lex Fun 4 Kids', bk || 'Lexington’s family calendar', { v: String(srcCount(r => r.src === 'K' && !r.deal)), r: '' }), U.row('The library’s calendar', bl || 'For children and families', { v: String(srcCount(r => r.src === 'L')), r: '' })]) + (bad ? '<div class="acts" style="margin-top:20px">' + U.sm('Try it again', 'refresh', null, { i: 'refresh' }) + '</div>' : '') + '</div>' +
    U.sec('Yours', S.srcs.length ? U.rows(S.srcs.map(srcMine)) : '<p class="para">None yet. Add a place’s calendar, and its events join the rest: in Find, on Home and on the widget.</p>', S.srcs.length ? String(S.srcs.length) : '') +
    U.sec('Add another', full ? '<p class="para">That’s ' + nw(MAXSRC) + ', the most it keeps. Remove one to add another.</p>' : srcField('') + SRCWORKS + srcSafe());
  return U.plain('Event sources', h, { say: bad ? U.N(cap(nw(bad)) + (bad === 1 ? ' isn’t' : ' aren’t') + ' answering.') + ' The others are fine.' : U.B('Read every few hours,') + ' six weeks ahead.', b: full ? '' : U.btn('Paste', 'sapaste', null, { i: 'copy' }) + U.gold('Find its events', 'saread', null, { i: 'search' }) });
};

// ADD A SOURCE: the link, what it found, then add it
const FAILS = {
  link: ['That isn’t a web link', 'Paste the whole link, starting with https:// (or webcal://).'],
  social: ['Facebook and Instagram can’t be read', 'They need a sign-in. Try the place’s own website, or its calendar link.'],
  builtin: ['That one is built in', 'Its events are already in the app.'],
  dup: ['You added this one already', 'It’s under Yours, on Event sources.'],
  private: ['That Google calendar isn’t public', 'Its owner can share it publicly in Google Calendar’s settings, under Access permissions.'],
  none: ['No events found there', 'Try the place’s calendar link: it often says iCal, Subscribe or Add to calendar.'],
  net: ['The page didn’t answer', 'Check the link, or try again in a moment.'],
  full: ['That’s ' + MAXSRC + ' sources', 'Remove one to add another.'],
};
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
  const bad = a.state === 'fail' ? FAILS[a.why] ?? FAILS.none : null;
  return U.plain('Add a source', box(srcField(a.url)) + '<div class="in">' + SRCWORKS + srcSafe() + '</div>', { say: bad ? U.N(bad[0] + '.') + ' ' + esc(bad[1]) : 'A place whose events you’d like to see here.', b: U.btn('Paste', 'sapaste', null, { i: 'copy' }) + U.gold('Find its events', 'saread', null, { i: 'search' }) });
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
  srcs: () => { S.srcDrop = null; openPage('srcs'); }, srcopen: b => { S.srcOpen = S.srcOpen === b.dataset.id ? null : b.dataset.id; S.srcDrop = null; paintSheet(); },
  srcadd: () => { if (S.srcs.length >= MAXSRC) { toast('That’s ' + MAXSRC + ' sources: remove one first'); return; } S.sa = { state: 'enter', url: '' }; openPage('srcadd'); setTimeout(() => $('#sa-url')?.focus(), 300); },
  sapaste: async () => { let u = ''; try { u = String(A?.paste?.() ?? '').trim(); } catch { } if (!u) try { u = (await navigator.clipboard.readText()).trim(); } catch { } const l = D.linkOf(u); if (!l) { toast('No link to paste'); return; } const e = $('#sa-url'); if (e) e.value = l; },
  saread: () => { const e = $('#sa-url'); e?.blur(); srcRead(e?.value ?? S.sa?.url ?? ''); },
  sakids: () => { if (!S.sa?.found) return; saName(); S.sa.kids = !S.sa.kids; paintSheet(); },
  saback: () => { S.sa = { state: 'enter', url: '' }; paintSheet(); setTimeout(() => $('#sa-url')?.focus(), 300); },
  sasave: () => srcSave(),
  srckids: b => { const x = srcById(b.dataset.id); if (!x) return; x.kids = !x.kids; saveSrcs(); paintSheet(); toast(x.kids ? 'Only its kids and family events, from now on' : 'All of its events, from now on'); readOne(x); },
  srcdrop: b => {
    const id = b.dataset.id, x = srcById(id); if (!x) return;
    if (S.srcDrop !== id) { S.srcDrop = id; paintSheet(); setTimeout(() => { if (S.srcDrop === id) { S.srcDrop = null; if (S.info === 'srcs') paintSheet(); } }, 5000); return; }
    S.srcDrop = null; S.srcs = S.srcs.filter(y => y.id !== id); saveSrcs();
    S.events = S.events.filter(r => !(r.src === 'H' && r.sid === id)); for (const r of S.events) if (r.also) r.also = r.also.filter(y => y.sid !== id);
    delete S.health['H:' + id]; store.set('health', S.health); S.err = healthWords();
    fresh(); save(); paint(); share(); toast(x.name + ' and its events are gone');
  },
  lksrc: () => { const u = S.lk?.url; if (!u) return; closeSheet(); openInfo(); SRC_ACTS.srcs(); S.sa = { state: 'enter', url: u }; openPage('srcadd'); srcRead(u); },   // from Add from a link: a page that lists many events
};
