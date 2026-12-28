'use strict';
// Lexington Family Events 3.0: events from links, routes, and what waits for a date (Someday).
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).

// EVENTS FROM LINKS. Family Events is in the phone's Share menu: a link shared to it opens "Add from a link". The phone reads the page
// itself (only that page, only when he shares it): what the page says about the event (schema.org's Event, which most event sites
// publish), else its title and the dates and times in its words. He fixes anything it missed. Two or more show times: he picks one,
// and the ones that work around the nap are marked. A page that hides its dates asks for them. No date at all: it waits in Someday
S.mine = store.get('mine', {});   // the events he added from links, by id ('U:…'), like any other event
S.someday = store.get('someday', {});   // links with no date yet
const addMine = () => { const t = today(); S.events = D.tidy([...S.events.filter(r => r.src !== 'U'), ...Object.values(S.mine).filter(r => r.day >= t)]); };
const saveMine = () => { store.set('mine', S.mine); store.set('someday', S.someday); };
const hashOf = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
// what the page says about itself
const ldEvents = html => {
  const out = [];
  for (const m of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    let j; try { j = JSON.parse(m[1].trim()); } catch { continue; }
    const walk = x => { if (!x || typeof x !== 'object') return; if (Array.isArray(x)) { x.forEach(walk); return; } if ([].concat(x['@type'] ?? []).some(y => /Event$/.test(String(y)))) out.push(x); if (x['@graph']) walk(x['@graph']); if (x.subEvent) walk(x.subEvent); };
    walk(j);
  }
  return out.slice(0, 40);
};
const metaOf = (html, k) => { const a = new RegExp('<meta[^>]+(?:property|name)=["\']' + k + '["\'][^>]*content=["\']([^"\']*)["\']', 'i').exec(html) ?? new RegExp('<meta[^>]+content=["\']([^"\']*)["\'][^>]*(?:property|name)=["\']' + k + '["\']', 'i').exec(html); return a ? D.plain(a[1]).trim() : ''; };
// a date and time as the page gave it ("2026-12-26T10:00:00-05:00", "2026-12-26"): the day, and the minute in Lexington's time (-1: all day).
// A time with no zone is Lexington's own clock, summer time too (3.2: it was read as winter time all year, so an hour late March to November)
const whenOfIso = s => {
  s = String(s ?? '').trim(); if (!s) return null;
  if (/^\d{4}-\d\d-\d\d$/.test(s)) { const [y, m, d] = s.split('-').map(Number); return { day: D.dayOf(Date.UTC(y, m - 1, d, 17)), min: -1 }; }
  const lx = /[zZ]|[+-]\d\d:?\d\d$/.test(s) ? null : /^(\d{4})-(\d\d)-(\d\d)[T ](\d\d):(\d\d)/.exec(s);
  const t = lx ? D.msOf(D.dayAt(+lx[1], +lx[2], +lx[3]), +lx[4] * 60 + +lx[5]) : Date.parse(s); if (!isFinite(t)) return null;
  return { day: D.dayOf(t), min: D.clockOf(t) };
};
const placeOfLd = l => { l = Array.isArray(l) ? l[0] : l; if (!l) return { place: '', addr: '' }; if (typeof l === 'string') return { place: D.plain(l), addr: '' }; const a = l.address; const addr = typeof a === 'string' ? a : a ? [a.streetAddress, a.addressLocality, [a.addressRegion, a.postalCode].filter(Boolean).join(' ')].filter(Boolean).join(', ') : ''; return { place: D.plain(l.name ?? '').trim(), addr: D.plain(addr).trim() }; };
const costOfLd = (e, text) => {
  if (e.isAccessibleForFree === true || /^true$/i.test(e.isAccessibleForFree)) return 'Free';
  const o = [].concat(e.offers ?? [])[0], num = x => (typeof x === 'number' || (typeof x === 'string' && x.trim()) ? Number(x) : NaN);   // 3.2: an empty price ("") is unknown, not free
  if (o) { const p = [o.price, o.lowPrice].map(num).find(Number.isFinite); if (p === 0) return 'Free'; if (p > 0) return '$' + (p % 1 ? p.toFixed(2) : p) + (num(o.highPrice) > p ? '–' + o.highPrice : ''); }
  return /\bfree\b/i.test(text ?? '') && !/\$\d/.test(text ?? '') ? 'Free' : '';
};
// the dates and times in a page's own words, when it publishes nothing else: "Saturday, December 26", "Dec 26, 2026", "10 am – 11:30 am"
const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const textTimes = (text, t) => {
  const out = [], y0 = D.partsOf(t).year;
  for (const m of text.matchAll(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?!\d)(?:st|nd|rd|th)?(?:,?\s+(20\d\d))?([^.\n]{0,60})/gi)) {
    const mo = MON.indexOf(m[1].slice(0, 3).toLowerCase()), dd = +m[2]; if (mo < 0 || dd < 1 || dd > 31) continue;
    let y = m[3] ? +m[3] : y0, day = D.dayOf(Date.UTC(y, mo, dd, 17)); if (!m[3] && day < t - 30) day = D.dayOf(Date.UTC(y + 1, mo, dd, 17));
    const tm = /(\d{1,2})(?::(\d\d))?\s*([ap])\.?m\.?(?:\s*(?:-|–|to)\s*(\d{1,2})(?::(\d\d))?\s*([ap])\.?m\.?)?/i.exec(m[4] ?? ''), h = (a, mi, p) => ((+a % 12) + (/p/i.test(p) ? 12 : 0)) * 60 + (+mi || 0);
    out.push({ day, start: tm ? h(tm[1], tm[2], tm[3]) : -1, end: tm && tm[4] ? h(tm[4], tm[5], tm[6]) : -1 });
  }
  const seen = new Set(); return out.filter(x => x.day >= t && !seen.has(x.day + '|' + x.start) && seen.add(x.day + '|' + x.start)).slice(0, 12);
};
const readPage = (html, url) => {
  const t = today(), L = ldEvents(html), ogT = metaOf(html, 'og:title'), ogD = metaOf(html, 'og:description') || metaOf(html, 'description'), title0 = D.plain((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html) ?? [])[1] ?? '').trim();
  const body = D.plain(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ')).replace(/\s+/g, ' ');
  if (L.length) {
    const e = L[0], pl = placeOfLd(e.location), text = D.plain(String(e.description ?? ogD ?? '')).trim();
    const times = L.filter(x => D.keyOf(x.name ?? '') === D.keyOf(e.name ?? '')).map(x => { const a = whenOfIso(x.startDate), b = whenOfIso(x.endDate); return a ? { day: a.day, start: a.min, end: b && b.day === a.day ? b.min : -1 } : null; }).filter(x => x && x.day >= t);   // 2.6: its own show times, not a list page's other events
    const seen = new Set();
    return { title: D.plain(String(e.name ?? ogT ?? title0)).trim().slice(0, 140), times: times.filter(x => !seen.has(x.day + '|' + x.start) && seen.add(x.day + '|' + x.start)).sort((a, b) => a.day - b.day || a.start - b.start).slice(0, 12), place: pl.place, addr: pl.addr, cost: costOfLd(e, text), ages: D.plain(String(e.typicalAgeRange ?? '')).trim(), text: text.slice(0, 1200), from: 'its event details' };
  }
  return { title: (ogT || title0).replace(/\s*[|–-]\s*[^|–-]{2,40}$/, '').slice(0, 140), times: textTimes(body, t), place: '', addr: '', cost: /\bfree\b/i.test(body) && !/\$\d/.test(body) ? 'Free' : (/\$\s?(\d+(?:\.\d\d)?)/.exec(body) ? '$' + /\$\s?(\d+(?:\.\d\d)?)/.exec(body)[1] : ''), ages: '', text: ogD.slice(0, 1200), from: 'its words' };
};
// 2.6: a page that lists many events (or links its calendar) is better as a source: its events keep coming
const manyOf = (html, url) => { const t = today(), L = D.ldItems(html, url).filter(x => x.starts.some(s => s.last >= t)), n = new Set(L.map(x => D.keyOf(x.title))).size; return n >= 3 ? n : D.feedLinks(html, url).some(c => c.score >= 5) ? 1 : 0; };
// THE SHEET
// 2.4: a title from the sharing app, for pages that show no title to a visitor who isn't logged in (Facebook's login page, say)
const hintOf = s => String(s ?? '').replace(/^(check (this|it) out|look( at this)?|see this|join (me|us)|event)\s*[:!–-]\s*/i, '').replace(/\s+/g, ' ').trim().slice(0, 140);
const blandTitle = t => !t || /^(facebook|instagram|log ?in|sign ?up|log in or sign up|log into facebook|eventbrite|page not found|access denied|just a moment)\b/i.test(t.trim());
// 2.13 (23 Dec 20:08: "I clicked it, and all it did was nothing at all. It didn't even let me try and paste the link I had
// copied. Just seemed to auto fail"): the link shows in a box he can paste into and change, Read it reads it, and a page that won't
// open says why in words: Facebook's sign-in page, the site's refusal, no connection. A Google Maps route becomes a tour (below)
const siteOf = u => { let h = ''; try { h = new URL(u).hostname.replace(/^(www|m|mobile)\./, ''); } catch { } return /(^|\.)facebook\.com$|(^|\.)fb\.(me|com)$/.test(h) ? 'Facebook' : /(^|\.)instagram\.com$/.test(h) ? 'Instagram' : /(^|\.)google\.[a-z.]+$/.test(h) ? 'Google' : h || 'The site'; };
// a page that is a sign-in wall: a password box, or a login form, with nothing about an event on it
const loginWall = (html, got) => !got.times.length && (blandTitle(got.title) || /<input[^>]+type=["']?password|id=["']login_form|action=["'][^"']*\/login/i.test(html)) && /<input[^>]+type=["']?password|id=["']login_form|action=["'][^"']*\/login|log in or sign up|log into facebook|you must log in/i.test(html);
const clipLink = () => { let u = ''; try { u = String(A?.paste?.() ?? ''); } catch { } const m = /https:\/\/[^\s<>"]+/.exec(u); return m ? m[0].replace(/[).,]+$/, '') : ''; };
const openLink = (url, hint = '') => {
  if (!/^https:\/\/\S+$/.test(url ?? '') || url.length > 2000) { toast('That isn’t a web link'); return; }
  S.lk = { url, hint: hintOf(hint), state: WEB ? 'web' : 'reading', got: null, pick: 0, v: {}, why: '', info: null }; openPage('link');
  if (!WEB) lkRead(url);
};
// 2.13: the Find tab's Add from a link: the sheet with the box, the copied link in it if there is one, read only when he says so
const openEnter = () => { const u = clipLink(); S.lk = { url: u, hint: '', state: WEB ? 'web' : 'enter', got: null, pick: 0, v: {}, why: '', info: null }; openPage('link'); };
const lkFail = (url, why) => { if (S.lk?.url !== url) return; S.lk.state = 'failed'; S.lk.why = why; S.lk.got = { title: S.lk.hint || '', times: [], place: '', addr: '', cost: '', ages: '', text: '' }; if (S.info === 'link') paintSheet(); };
const lkRead = url => {
  const k = S.lk; if (!k) return;
  k.url = url; k.state = 'reading'; k.why = ''; k.info = null; k.got = null; k.many = 0; k.pick = 0; k.v = {};
  if (S.info === 'link') paintSheet();
  const direct = routeOf(url); if (direct) { lkRoute(url, direct); return; }   // a Google Maps route's own address: its stops are in it
  call(id => A.readLink(id, url), 45000).then(raw => {
    if (S.lk?.url !== url) return;
    let x; try { x = JSON.parse(raw); } catch { x = null; } if (!x || typeof x !== 'object' || !('s' in x)) x = { s: 200, b: String(raw ?? '') };   // the page itself, from an older phone side
    S.lk.info = { s: +x.s || 0, u: String(x.u || url), n: +x.n || 0, e: String(x.e ?? '').slice(0, 160) };
    if (x.why === 'route') { const rt = routeOf(String(x.u)); if (rt) { lkRoute(url, rt); return; } }
    if (!(x.s >= 200 && x.s < 300) || x.b == null) { lkFail(url, x.why || (x.s ? 'http' : 'net')); return; }
    const html = String(x.b), got = readPage(html, x.u || url);
    if (blandTitle(got.title) && S.lk.hint) got.title = S.lk.hint;
    if (loginWall(html, got) && blandTitle(got.title)) { lkFail(url, 'login'); return; }
    S.lk.got = got; S.lk.many = manyOf(html, url); S.lk.state = 'read'; if (S.info === 'link') paintSheet();
  }).catch(() => lkFail(url, 'net'));
};
// 2.13: TOURS (23 Dec 20:12: the Christmas light tour "as an event ... Complete with the full gps route that I can open in Waze";
// 20:20: Waze takes one stop a link, so "keep the full route as a one click Google maps link"). A Google Maps route (shared, pasted,
// or its short link read) has its stops in its address, and their spots in its data: they become the event's stops, in order. The
// event shows the whole route as one tap in Google Maps (the route's own link), and stop by stop in his directions app (Waze)
const routeOf = url => {
  let u; try { u = new URL(url); } catch { return null; }
  if (!/^(www\.|maps\.)?google\.[a-z.]{2,8}$/i.test(u.hostname) || !u.pathname.startsWith('/maps/dir/')) return null;
  const dec = t => { try { return decodeURIComponent(t.replace(/\+/g, ' ')); } catch { return t.replace(/\+/g, ' '); } };
  let names = [], ll = [];
  if (u.searchParams.get('api') === '1') names = [u.searchParams.get('origin'), ...(u.searchParams.get('waypoints') ?? '').split('|'), u.searchParams.get('destination')].map(x => String(x ?? '').trim());
  else {
    for (const seg of u.pathname.slice(10).split('/')) { if (!seg) continue; if (seg.startsWith('@') || seg.startsWith('data=')) break; names.push(dec(seg).trim()); }
    const data = (u.pathname.match(/\/data=([^/]*)/) ?? [])[1] ?? '';
    ll = [...dec(data).matchAll(/!3d(-?\d{1,3}\.\d+)!4d(-?\d{1,3}\.\d+)/g)].map(m => [+(+m[1]).toFixed(6), +(+m[2]).toFixed(6)]);
  }
  names = names.filter(n => n && !/^(my|your) location$/i.test(n)).slice(0, 25);
  if (names.length < 2) return null;
  const pt = n => { const m = /^(-?\d{1,3}\.\d+),\s*(-?\d{1,3}\.\d+)$/.exec(n); return m ? [+m[1], +m[2]] : null; };
  let stops = names.map((n, i) => ({ n: pt(n) ? 'Stop ' + (i + 1) : n.slice(0, 80), a: pt(n) ? '' : n.slice(0, 160), ll: pt(n) ?? (ll.length === names.length ? ll[i] : null), note: '' }));
  const same = (a, b) => a.n === b.n || (!!a.ll && !!b.ll && Math.abs(a.ll[0] - b.ll[0]) < 5e-4 && Math.abs(a.ll[1] - b.ll[1]) < 5e-4);
  const loop = stops.length >= 3 && same(stops[0], stops[stops.length - 1]);
  if (loop) stops = stops.slice(0, -1);
  return { stops, loop };
};
const lkRoute = (url, rt) => {
  if (S.lk?.url !== url) return;
  const f = rt.stops[0];
  S.lk.got = { title: S.lk.hint || 'A drive with ' + rt.stops.length + ' stops', times: [], place: f.n, addr: f.a && f.a !== f.n ? f.a : '', cost: '', ages: '', text: 'A drive with ' + rt.stops.length + ' stops' + (rt.loop ? ', ending where it starts' : '') + ': ' + rt.stops.map(s => s.n).join(', ') + '.', from: 'the route', stops: rt.stops, loop: rt.loop, route: url };
  S.lk.state = 'read'; if (S.info === 'link') paintSheet();
};
const lkKeep = () => {
  if (!S.lk) return; for (const k of ['title', 'date', 'start', 'end', 'place', 'addr', 'ages', 'cost']) { const e = $('#lk-' + k); if (e) S.lk.v[k] = e.value; }
  const st = S.lk.got?.stops; if (st) st.forEach((s, i) => { const e = $('#lk-stop-' + i); if (e) s.n = e.value.trim().slice(0, 80) || s.n; });
  const u = $('#lk-url'); if (u) S.lk.typed = u.value;
};
const isoDay = d => D.isoOf(d), dayIso = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s ?? ''); return m ? D.dayOf(Date.UTC(+m[1], +m[2] - 1, +m[3], 17)) : null; };
const hhmm = m => m >= 0 ? String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0') : '', mins = s => { const m = /^(\d\d):(\d\d)$/.exec(s ?? ''); return m ? +m[1] * 60 + +m[2] : -1; };
// what happened, in words: a heading, a line, and the plain facts (where it ended, the answer) for when he tells Claude
const lkWhy = k => {
  const i = k.info ?? { s: 0, u: k.url, n: 0, e: '' }, site = siteOf(i.u || k.url), host = (() => { try { return new URL(i.u || k.url).hostname.replace(/^www\./, ''); } catch { return ''; } })();
  const T = { login: [site + ' asked to sign in', site + ' shows this only to people signed in, so the app can’t read it. Fill in what you know below; the link is kept with it.'],
    http: [site + ' wouldn’t share the page', i.s === 404 ? 'It says the page isn’t there. Check the link.' : 'It answered with an error (' + i.s + '). Try again in a moment, or fill in what you know.'],
    loop: [site + ' kept sending it elsewhere', 'It never reached the page. Try the link in your browser, or fill in what you know.'],
    big: ['The page is too big to read', 'Fill in what you know; the link is kept with it.'],
    net: ['No answer from ' + site, 'Check the connection, then Try again.'] };
  const t = T[k.why] ?? T.net, fact = k.why === 'login' ? host + ' sent it to a sign-in page' + (i.n ? ' after ' + i.n + ' redirect' + (i.n === 1 ? '' : 's') : '') : k.why === 'http' ? host + ' answered ' + i.s : k.why === 'loop' ? host + ': more than 7 redirects' : i.e ? 'No answer: ' + i.e : 'No answer';
  return { t, fact };
};
// the form: what the page said, on lines you can change. What's missing is asked for in coral when it's needed, quietly when it isn't
const lkForm = (o, stops) => {
  const f = (l, id, v, x = '') => U.inp(l, '<input id="lk-' + id + '" type="text" value="' + esc(v ?? '') + '" autocomplete="off"' + x + '>'), tm = (id, m, l) => '<input id="lk-' + id + '" type="time" value="' + hhmm(m) + '" aria-label="' + l + '">';
  return f('Name', 'title', o.title, ' maxlength="140" placeholder="Add a name"') + U.inp('Day', '<input id="lk-date" type="date" value="' + (o.day != null ? isoDay(o.day) : '') + '"' + (o.day == null ? ' class="need"' : '') + '>') +
    U.inp(stops ? 'Leave at' : 'Time', '<span class="pair">' + tm('start', o.start, 'Starts') + '<i>to</i>' + tm('end', o.end, 'Ends') + '</span>') + f(stops ? 'Starts at' : 'Where', 'place', o.place, ' class="opt" maxlength="100" placeholder="If you know it"') + f('Address', 'addr', o.addr, ' class="opt" maxlength="160" placeholder="If you know it"') + f('Price', 'cost', o.cost, ' class="opt" maxlength="40" placeholder="If you know it"') + f('Ages', 'ages', o.ages, ' class="opt" maxlength="60" placeholder="It didn’t say"');
};
const lkField = (v, off = false) => '<label class="fld">' + ic('web') + '<input id="lk-url" type="url" inputmode="url" autocomplete="off" spellcheck="false" placeholder="Paste a link" aria-label="The event’s link" value="' + esc(v) + '"' + (off ? ' disabled' : '') + '></label>';
const linkView = () => {
  const k = S.lk; if (!k) return U.plain('Add from a link', '', { l: 'x' });
  const box = x => '<div class="in" style="margin-top:22px">' + x + '</div>';
  if (k.state === 'web') { const who = partner() || 'the Android phone', host = (() => { try { return new URL(k.url).host.replace(/^www\./, ''); } catch { return ''; } })(); return U.plain('Add from a link', (host ? box(lkField(host, true)) : '') + '<div class="in" style="margin-top:24px"><p class="para">Links are read on ' + esc(who === partner() ? partner() + '’s phone' : who) + '. Once your phones are paired, a link you add here goes there, and the event comes back to both of you.</p>' + (P?.ready && P.paired() ? '' : '<div class="acts">' + U.sm('Pair phones in Settings', 'info', null, { i: 'users' }) + '</div>') + '</div>', { l: 'x' }); }
  const typed = k.typed ?? k.url ?? '';
  if (k.state === 'enter') return U.plain('Add from a link', box(lkField(typed)) + U.head('What works') + U.line([{ i: 'web', h: 'An event’s page', p: 'It reads the day, the time, the place and the price.' }, { i: 'go', h: 'A Google Maps route', p: 'Each stop goes on the line, with its own directions.' }, { i: 'lock', h: 'Facebook and Instagram', p: 'They ask for a sign-in, so you fill in the rest.', c: 'end' }]).replace('<ol class="th"', '<ol class="th nt"') + '<div class="in" style="margin-top:28px">' + U.note('Faster: share a page to Family Events from any app.', 'share') + '</div>', { say: k.url ? 'Your copied link is in. Change it if it’s not the one.' : 'Something you found somewhere else.', l: 'x', b: U.btn('Paste', 'lkclip', null, { i: 'copy' }) + U.gold('Read it', 'lkgo', null, { i: 'search' }) });
  if (k.state === 'reading') return U.plain('Reading the page', box(lkField(typed, true)) + '<div class="in" style="margin-top:28px"><div class="sk"></div><div class="sk" style="width:70%"></div></div>', { say: 'The day, the time, the place and the price.', l: 'x' });
  const g = k.got ?? {}, v = k.v, times = g.times ?? [], one = times[Math.min(k.pick, times.length - 1)], stops = g.stops ?? null, bad = k.state === 'failed' ? lkWhy(k) : null;
  const o = { title: v.title ?? g.title ?? '', day: dayIso(v.date) ?? one?.day ?? null, start: v.start != null ? mins(v.start) : one?.start ?? -1, end: v.end != null ? mins(v.end) : one?.end ?? -1, place: v.place ?? g.place, addr: v.addr ?? g.addr, ages: v.ages ?? g.ages, cost: v.cost ?? g.cost };
  const fake = x => ({ id: 'x', src: 'U', title: o.title || 'It', day: x.day, start: x.start, end: x.end, place: o.place || '', town: '', kind: D.kind(o.title + ' ' + (g.text ?? ''), o.place || ''), free: /^free$/i.test(o.cost ?? '') });
  let h, say, body = box(lkField(typed));
  if (bad) { h = 'Fill in what you know'; say = U.N(bad.t[0] + (/[.!?]$/.test(bad.t[0]) ? '' : '.')) + ' ' + esc(bad.t[1]); body += '<div class="in"><p class="links" style="margin-top:14px !important">' + U.a('Try again', 'lkgo') + '</p><p class="m" style="margin-top:8px">' + esc(bad.fact) + '.</p></div>'; }
  else if (stops) { h = 'A drive with ' + nw(stops.length) + ' stops'; say = 'From the Google Maps link' + (g.loop ? ', ending where it starts' : '') + '. Give it a name and a day.'; }
  else if (!times.length) { h = o.title ? esc(o.title) : 'When is it?'; say = U.N('This page hides its dates.') + ' Pick the day, or keep it in Someday until you know.'; }
  else { h = esc(o.title || 'Add from a link'); const r = o.day != null ? fake(o) : null; say = r ? U.B(whenSay(r)) + ' ' + answerHtml(answerOf(visitOf({ r }))) : 'Fix anything it missed.'; }
  if (k.many && !WEB) body += '<div class="in" style="margin-top:28px">' + U.row(k.many > 1 ? 'This page lists ' + nw(k.many) + ' events' : 'This page has a calendar', 'Add it as a source, and the app keeps reading it', { r: U.sm('Add it', 'lksrc') }) + '</div>';
  if (times.length > 1) body += U.head('Which one?') + U.line(endLast(times.map((x, i) => { const r = fake(x), q = answerOf(visitOf({ r })), on = i === k.pick && v.date == null; return { t: esc(x.day - today() < 14 ? wdShort(x.day) + ' ' + D.partsOf(x.day).n : monDay(x.day)), t2: x.start >= 0 ? esc(D.hm(x.start)) : '', i: on ? 'here' : 'ring', h: U.c(q.k === 'm' || q.k === 'y' ? '' : q.k, cap(q.sh || q.a)), p: x.end > x.start ? 'Until ' + esc(hmS(x.end)) + '.' : '', r: on ? 'This one' : '', open: ['lkpick', { i }], label: shortDay(x.day) + (x.start >= 0 ? ', ' + D.hm(x.start) : '') + (on ? ', picked' : '') }; })));
  if (stops) body += U.head('The stops', 'In order') + U.line([...stops.map((s, i) => ({ i: '<b class="pi">' + (i + 1) + '</b>', h: '<input class="nm" id="lk-stop-' + i + '" type="text" maxlength="80" value="' + esc(s.n) + '" aria-label="Stop ' + (i + 1) + ', its name">', r: stops.length > 2 ? '<button class="xb"' + U.act('lkstopx', { i }) + ' aria-label="Take off stop ' + (i + 1) + '">' + ic('x') + '</button>' : '', c: 'nst' })), ...(g.loop ? [{ i: 'refresh', h: '<span class="s">Back to ' + esc(stops[0].n) + '</span>', c: 'end' }] : [])].map((s, i, A0) => (i === A0.length - 1 ? { ...s, c: (s.c ?? '') + ' end' } : s))).replace('<ol class="th"', '<ol class="th nt"') + '<div class="in" style="margin-top:16px">' + U.note('Tap a stop to rename it.') + '</div>';
  body += '<div class="in" style="margin-top:' + (stops || times.length > 1 ? 36 : 28) + 'px">' + lkForm(o, stops) + (bad || stops || !times.length ? '' : '<div style="margin-top:22px">' + U.note('From ' + esc(g.from) + '. Tap anything it got wrong.') + '</div>') + '</div>';
  return U.plain(h, body, { say, k: bad || stops || !times.length ? '' : 'Read from its own page', l: 'x', art: stops ? 'holiday' : o.title ? artOf(fake({ day: o.day ?? today(), start: -1, end: -1 })) : 'page', b: U.btn('Someday', 'lksome', null, { i: 'star' }) + U.gold('Add it', 'lkadd', null, { i: 'calplus' }) });
};
const stopsOf = g => (g.stops ?? []).map(s => ({ n: String(s.n ?? '').slice(0, 80), a: String(s.a ?? '').slice(0, 160), ll: Array.isArray(s.ll) && s.ll.length === 2 && s.ll.every(Number.isFinite) ? [+s.ll[0], +s.ll[1]] : null, note: String(s.note ?? '').slice(0, 200) })).filter(s => s.n).slice(0, 25);
const tourOf = g => (g?.stops?.length ? { stops: stopsOf(g), loop: !!g.loop, route: /^https:\/\//.test(g.route ?? '') ? g.route : '' } : {});   // a tour's own parts, for the event or Someday (2.13.1: Decide keeps them too)
const lkSave = someday => {
  lkKeep(); const k = S.lk; if (!k) return null; const g = k.got ?? {}, v = k.v, times = g.times ?? [], one = times[Math.min(k.pick, times.length - 1)];
  const title = String(v.title ?? g.title ?? '').trim(); if (!title) { toast('Give it a name first'); return null; }
  const day = dayIso(v.date) ?? (v.date == null ? one?.day : null) ?? null, start = mins(v.start ?? hhmm(one?.start ?? -1)), end = mins(v.end ?? hhmm(one?.end ?? -1)), place = String(v.place ?? g.place ?? '').trim(), addr = String(v.addr ?? g.addr ?? '').trim(), cost = String(v.cost ?? g.cost ?? '').trim(), ages = String(v.ages ?? g.ages ?? '').trim();
  const tour = tourOf(g);   // 2.13
  if (someday || day == null) { const id = 'S:' + hashOf(k.url); S.someday[id] = { id, url: k.url, title, place, addr, cost, ages, text: g.text ?? '', at: now(), ...tour }; saveMine(); return { someday: true, id }; }
  if (day < today()) { toast('That date has passed'); return null; }
  const r = { id: 'U:' + hashOf(k.url + '|' + day + '|' + start), src: 'U', title, day, start, end: end > start ? end : -1, place, town: '', url: k.url, kind: D.kind(title + ' ' + (g.text ?? ''), place), free: /^free$/i.test(cost), cost: /^free$/i.test(cost) ? '' : cost, tots: /bab|toddler|infant|0\s*[-–]\s*3|under 3/i.test(ages + ' ' + title), ...tour };
  S.mine[r.id] = r; S.about[D.seriesOf(r)] = { text: g.text ?? '', ages, cost, addr, img: '', at: now() }; store.set('about', S.about);   // 3.2: no picture from the page (the app's rules wouldn't show it): its painting stands in
  for (const [sid, s] of Object.entries(S.someday)) if (s.url === k.url) delete S.someday[sid];
  saveMine(); addMine(); return r;
};
// 2.13: a route kept in Someday opens again as it was saved (the names he gave its stops), with no reading
const openSaved = s => { S.lk = { url: s.url, hint: '', state: 'read', got: { title: s.title, times: [], place: s.place, addr: s.addr, cost: s.cost, ages: s.ages, text: s.text, from: 'your saved route', stops: stopsOf(s), loop: !!s.loop, route: s.route || '' }, pick: 0, v: {}, why: '', info: null }; openPage('link'); };
// THE ROUTE ON THE EVENT PAGE: the whole route in Google Maps with one tap (the route's own link when it came from one, else one made
// from the stops: up to ten points, the way Google Maps' app takes them), and stop by stop in his directions app (Waze for him: one
// stop a link is all Waze takes). His place on the route is kept (the next stop), and any stop can be opened
const TOUR = store.get('tour', {});
const tourMaps = r => {
  if (/^https:\/\//.test(r.route ?? '')) return r.route;
  const L = r.stops.map(s => s.ll ? s.ll[0] + ',' + s.ll[1] : s.a || s.n), all = r.loop ? [...L, L[0]] : L;
  return 'https://www.google.com/maps/dir/' + all.slice(0, 10).map(x => encodeURIComponent(x).replace(/%20/g, '+').replace(/%2C/gi, ',')).join('/');
};
const LINK_ACTS = {
  lkopen: b => { const s = Object.values(S.someday).find(x => x.url === b.dataset.url); if (s?.stops?.length) openSaved(s); else openLink(b.dataset.url); },
  lkpaste: () => openEnter(),   // the Find tab's Add from a link (2.13: the box first, nothing read until he says so)
  lkclip: () => { const u = clipLink(), e = $('#lk-url'); if (!u) { toast('No link copied yet'); return; } if (e) e.value = u; if (S.lk) S.lk.typed = u; },
  lkgo: () => { const e = $('#lk-url'), m = /https:\/\/[^\s<>"]+/.exec(e?.value ?? ''); if (!m) { toast('That isn’t a web link (https://…)'); return; } if (!S.lk) return; S.lk.typed = undefined; S.lk.hint = ''; lkRead(m[0].replace(/[).,]+$/, '')); },
  lkstopx: b => { lkKeep(); const st = S.lk?.got?.stops; if (!st || st.length <= 2) return; st.splice(+b.dataset.i, 1); paintSheet(); },
  lkpick: b => { lkKeep(); if (!S.lk) return; S.lk.pick = +b.dataset.i; delete S.lk.v.date; delete S.lk.v.start; delete S.lk.v.end; paintSheet(); },
  lkadd: () => { const r = lkSave(false); if (!r) return; if (r.someday) { closeSheet(); toast('No date yet: it waits in Someday, in Our week'); return; } H.length = 0; closeSheet(); openSheet(r.id); toast('Added. Plan it, or keep it saved'); },
  lksome: () => { const r = lkSave(true); if (!r) return; closeSheet(); toast('In Someday, in Our week'); },
  lkdrop: b => { delete S.someday[b.dataset.id]; saveMine(); paint(); },
  // 2.13: the route on an event page
  tourmaps: b => { const r = find(b.dataset.id); if (!r?.stops?.length) return; const u = tourMaps(r); try { A ? A.open(u) : window.open(u); } catch { window.open(u); } },
  tourgo: b => { const r = find(b.dataset.id); if (!r?.stops?.length) return; const i = Math.max(0, +b.dataset.i || 0), s = i < r.stops.length ? r.stops[i] : r.stops[0]; navTo(s.a || s.n, s.ll, s.n); TOUR[r.id] = i + 1; store.set('tour', TOUR); toast('Off to ' + (i < r.stops.length ? s.n : 'the start')); paintSheet(); },
  tourreset: b => { delete TOUR[b.dataset.id]; store.set('tour', TOUR); paintSheet(); },
};
