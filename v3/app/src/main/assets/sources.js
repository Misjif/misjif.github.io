'use strict';
// Lexington Family Events 2.6: HIS OWN EVENT SOURCES (batch 7). Settings → Event sources says where the events come from and how each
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
const srcState = (k, n) => { const h = S.health[k]; return h ? { bad: true, t: (h.why === 'form' ? 'Page changed · ' : 'No answer · ') + ago(h.bad) } : { bad: false, t: n === 1 ? '1 event' : n + ' events' }; };
const srcSummary = () => { const bad = Object.keys(S.health).filter(srcLabel).length; return bad ? bad + ' not working' : S.srcs.length ? 2 + S.srcs.length + ' sources' : ''; };
const srcSwitch = (act, id, title, sub, on, name) => '<div class="srow sw"><span class="sx"><b>' + esc(title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span><button class="switch' + (on ? ' on' : '') + '" role="switch" aria-checked="' + on + '" aria-label="' + esc(title + (name ? ', ' + name : '')) + '" data-act="' + act + '"' + (id ? ' data-id="' + esc(id) + '"' : '') + '><i></i></button></div>';
const mineBox = x => {
  const st = srcState('H:' + x.id, srcCount(r => r.src === 'H' && r.sid === x.id)), drop = S.srcDrop === x.id;
  return '<div class="box srcbox"><div class="srchead">' + ic('web') + '<div><b>' + esc(x.name) + '</b><small>' + esc(D.hostOf(x.page || x.feed) + ' · ' + (KINDWORD[x.kind] ?? 'Events')) + '</small></div><span class="sv' + (st.bad ? ' bad' : '') + '">' + esc(st.t) + '</span></div>' +
    srcSwitch('srckids', x.id, 'Only kids and family events', '', !!x.kids, x.name) +
    '<div class="srcacts"><button class="btn glass sm" data-act="url" data-url="' + esc(x.page || x.feed) + '">' + ic('web') + 'Its page</button><button class="btn glass sm' + (drop ? ' danger' : '') + '" data-act="srcdrop" data-id="' + esc(x.id) + '" aria-label="' + esc((drop ? 'Tap again to remove ' : 'Remove ') + x.name) + '">' + ic('x') + (drop ? 'Tap again to remove' : 'Remove') + '</button></div></div>';
};
const srcsView = () => {
  const row = (icon, title, sub, st) => '<div class="srow">' + ic(icon) + '<span class="sx"><b>' + esc(title) + '</b><small>' + esc(sub) + '</small></span><span class="sv' + (st.bad ? ' bad' : '') + '">' + esc(st.t) + '</span></div>';
  let h = '<div class="info-top"><button class="round" data-act="close" aria-label="Back">' + ic('left') + '</button><h1>Event sources</h1></div><div class="info-body set srcs">';
  h += '<p class="snote">Each one is read every few hours, six weeks ahead. An event that two of them list shows once, with a link to the other.</p>';
  h += slabel('Built in') + '<div class="sgroup">' + row('calendar', 'Lex Fun 4 Kids', 'Lexington’s family events calendar', srcState('K', srcCount(r => r.src === 'K' && !r.deal))) + row('book', 'The library’s calendar', 'Lexington Public Library, for children and families', srcState('L', srcCount(r => r.src === 'L'))) + '</div>';
  h += slabel('Yours') + (S.srcs.length ? S.srcs.map(mineBox).join('') : '<p class="snote">None yet. Add a place’s calendar or events page, and its events join the rest: in Find, on Now and on the widget.</p>');
  h += S.srcs.length >= MAXSRC ? '<p class="snote">That’s ' + MAXSRC + ', the most it keeps. Remove one to add another.</p>' : '<button class="btn gold srcadd" data-act="srcadd">' + ic('calplus') + 'Add a source</button>';
  h += '<div class="box"><h3>What works</h3><p style="margin-top:0">A calendar link: one marked iCal, .ics, Subscribe or Add to calendar, or a public Google or Outlook calendar. Or a place’s events page: most list their events in a way the app can read.</p><p>Facebook and Instagram pages need a sign-in, so they can’t be read. Events for grown-ups only are left out.</p></div>';
  return h + '</div>';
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
  const a = S.sa ?? { state: 'enter', url: '' };
  let h = '<div class="info-top"><button class="round" data-act="close" aria-label="Back">' + ic('left') + '</button><h1>Add a source</h1></div><div class="info-body linkform srcform">';
  if (a.state === 'reading') return h + '<p class="lk-url">' + ic('web') + esc(D.hostOf(a.url)) + '</p><div class="lk-reading"><div class="skel thin"></div><div class="skel thin" style="width:70%"></div><p class="ci-p">Looking for its events…</p></div></div>';
  if (a.state === 'found') {
    const f = a.found, rows = a.kids ? a.rk : a.ra, n = rows.length, dup = a.kids ? a.dk : a.da, seen = new Set(), next = rows.filter(r => { const k = D.seriesOf(r); if (seen.has(k)) return false; seen.add(k); return true; });
    h += '<p class="lk-url">' + ic('web') + esc(D.hostOf(f.page) + ' · ' + (KINDWORD[f.kind] ?? 'Events')) + '</p>';
    h += '<label class="field"><span>Name</span><input id="sa-name" type="text" maxlength="60" value="' + esc(a.name ?? f.name) + '"></label>';
    h += '<div class="box sa-found"><div class="sa-n"><b class="num">' + n + '</b><span>' + (n === 1 ? 'event' : 'events') + ' in the next six weeks' + (n && dup ? (dup >= n ? ', all of them already in the app' : ': ' + (n - dup) + ' new, ' + dup + ' already in the app') : '') + '</span></div>' +
      (n ? next.slice(0, 6).map(r => '<div class="sa-ev"><b>' + esc(r.title) + '</b><i>' + esc(shortDay(r.day) + ' · ' + when(r) + (r.place ? ' · ' + r.place : '')) + '</i>' + (a.twins.has(r.id) ? '<span class="tag">' + ic('check') + 'Already in the app</span>' : '') + '</div>').join('') + (next.length > 6 ? '<p class="snote">and more</p>' : '')
        : a.kids && a.ra.length ? '<p>None of its ' + a.ra.length + ' events say they’re for kids or families. Turn off “Only kids and family events” to see them.</p>' : '<p>Nothing coming up yet. Add it, and its events show up as they’re posted.</p>') + '</div>';
    if (a.rk.length < a.ra.length) h += '<div class="sgroup">' + srcSwitch('sakids', '', 'Only kids and family events', a.rk.length + ' of its ' + a.ra.length + ' say they’re for kids or families', !!a.kids) + '</div>';
    return h + '<div class="obar sa-bar"><button class="btn gold grow" data-act="sasave">' + ic('calplus') + 'Add this source</button><button class="btn glass grow" data-act="saback">Try another link</button></div></div>';
  }
  if (a.state === 'fail') { const [b, w] = FAILS[a.why] ?? FAILS.none; h += '<div class="callout">' + ic('alert') + '<div><b>' + esc(b) + '</b><span>' + esc(w) + '</span></div></div>'; }
  h += '<label class="field"><span>A calendar link, or a place’s events page</span><input id="sa-url" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://…" value="' + esc(a.url ?? '') + '"></label>';
  h += '<div class="row two sa-row"><button class="btn glass" data-act="sapaste">' + ic('copy') + 'Paste</button><button class="btn gold" data-act="saread">' + ic('search') + 'Find its events</button></div>';
  return h + '<p class="snote">Your phone reads the page now, then every few hours. It asks only for the page: nothing about you or your family goes with it.</p></div>';
};
// how many of a source's events the app already has (from another source): the ones that would show once
const twinsOf = rows => { const g = D.twins([...S.events, ...rows], twinInfo, srcPri), mine = new Set(rows.map(r => r.id)), out = new Set(); for (const [id, x] of g) if (mine.has(id) !== mine.has(x.keep.id)) out.add(mine.has(id) ? id : x.keep.id); return out; };
const srcRead = async raw => {
  const url = D.linkOf(raw), t = today(), shown = url || String(raw ?? '').trim();
  const fail = why => { S.sa = { state: 'fail', why, url: shown }; if (S.info === 'srcadd') paintSheet(); };
  if (!url) return fail('link');
  if (S.srcs.length >= MAXSRC) return fail('full');
  if (S.srcs.some(x => x.page === url || x.feed === url)) return fail('dup');
  S.sa = { state: 'reading', url }; paintSheet();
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
  srcs: () => { remember(); S.info = 'srcs'; S.srcDrop = null; paintSheet(); PANEL.scrollTop = 0; maybeTour(); },
  srcadd: () => { if (S.srcs.length >= MAXSRC) { toast('That’s ' + MAXSRC + ' sources: remove one first'); return; } remember(); S.sa = { state: 'enter', url: '' }; S.info = 'srcadd'; paintSheet(); PANEL.scrollTop = 0; setTimeout(() => $('#sa-url')?.focus(), 300); },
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
  lksrc: () => { const u = S.lk?.url; if (!u) return; closeSheet(); openInfo(); SRC_ACTS.srcs(); remember(); S.sa = { state: 'enter', url: u }; S.info = 'srcadd'; paintSheet(); srcRead(u); },   // from Add from a link: a page that lists many events
};
