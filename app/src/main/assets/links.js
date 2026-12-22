'use strict';
// Lexington Family Events 2.0: events from links, and the Someday list (2.0 batch 4).
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (core.js first, shell.js last).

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
// a date and time as the page gave it ("2026-12-26T10:00:00-05:00", "2026-12-26"): the day, and the minute in Lexington's time (-1: all day)
const whenOfIso = s => {
  s = String(s ?? '').trim(); if (!s) return null;
  if (/^\d{4}-\d\d-\d\d$/.test(s)) { const [y, m, d] = s.split('-').map(Number); return { day: D.dayOf(Date.UTC(y, m - 1, d, 17)), min: -1 }; }
  const t = Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : s + '-05:00'); if (!isFinite(t)) return null;
  return { day: D.dayOf(t), min: D.clockOf(t) };
};
const placeOfLd = l => { l = Array.isArray(l) ? l[0] : l; if (!l) return { place: '', addr: '' }; if (typeof l === 'string') return { place: D.plain(l), addr: '' }; const a = l.address; const addr = typeof a === 'string' ? a : a ? [a.streetAddress, a.addressLocality, [a.addressRegion, a.postalCode].filter(Boolean).join(' ')].filter(Boolean).join(', ') : ''; return { place: D.plain(l.name ?? '').trim(), addr: D.plain(addr).trim() }; };
const costOfLd = (e, text) => {
  if (e.isAccessibleForFree === true || /^true$/i.test(e.isAccessibleForFree)) return 'Free';
  const o = [].concat(e.offers ?? [])[0];
  if (o) { const p = Number(o.price ?? o.lowPrice); if (o.price === 0 || p === 0) return 'Free'; if (isFinite(p) && p > 0) return '$' + (p % 1 ? p.toFixed(2) : p) + (o.highPrice && Number(o.highPrice) > p ? '–' + o.highPrice : ''); }
  return /\bfree\b/i.test(text ?? '') && !/\$\d/.test(text ?? '') ? 'Free' : '';
};
// the dates and times in a page's own words, when it publishes nothing else: "Saturday, December 26", "Dec 26, 2026", "10 am – 11:30 am"
const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const textTimes = (text, t) => {
  const out = [], y0 = D.partsOf(t).year;
  for (const m of text.matchAll(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(20\d\d))?([^.\n]{0,60})/gi)) {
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
    return { title: D.plain(String(e.name ?? ogT ?? title0)).trim().slice(0, 140), times: times.filter(x => !seen.has(x.day + '|' + x.start) && seen.add(x.day + '|' + x.start)).sort((a, b) => a.day - b.day || a.start - b.start).slice(0, 12), place: pl.place, addr: pl.addr, cost: costOfLd(e, text), ages: D.plain(String(e.typicalAgeRange ?? '')).trim(), text: text.slice(0, 1200), img: [].concat(e.image ?? metaOf(html, 'og:image') ?? [])[0]?.url ?? [].concat(e.image ?? [])[0] ?? '', from: 'its event details' };
  }
  return { title: (ogT || title0).replace(/\s*[|–-]\s*[^|–-]{2,40}$/, '').slice(0, 140), times: textTimes(body, t), place: '', addr: '', cost: /\bfree\b/i.test(body) && !/\$\d/.test(body) ? 'Free' : (/\$\s?(\d+(?:\.\d\d)?)/.exec(body) ? '$' + /\$\s?(\d+(?:\.\d\d)?)/.exec(body)[1] : ''), ages: '', text: ogD.slice(0, 1200), img: metaOf(html, 'og:image'), from: 'its words' };
};
// 2.6: a page that lists many events (or links its calendar) is better as a source: its events keep coming
const manyOf = (html, url) => { const t = today(), L = D.ldItems(html, url).filter(x => x.starts.some(s => s.last >= t)), n = new Set(L.map(x => D.keyOf(x.title))).size; return n >= 3 ? n : D.feedLinks(html, url).some(c => c.score >= 5) ? 1 : 0; };
// THE SHEET
// 2.4: a title from the sharing app, for pages that show no title to a visitor who isn't logged in (Facebook's login page, say)
const hintOf = s => String(s ?? '').replace(/^(check (this|it) out|look( at this)?|see this|join (me|us)|event)\s*[:!–-]\s*/i, '').replace(/\s+/g, ' ').trim().slice(0, 140);
const blandTitle = t => !t || /^(facebook|instagram|log ?in|sign ?up|log in or sign up|log into facebook|eventbrite|page not found|access denied|just a moment)\b/i.test(t.trim());
const openLink = (url, hint = '') => {
  if (!/^https:\/\/\S+$/.test(url ?? '') || url.length > 2000) { toast('That isn’t a web link'); return; }
  remember(); S.lk = { url, hint: hintOf(hint), state: WEB ? 'web' : 'reading', got: null, pick: 0, v: {} }; S.info = 'link'; S.open = null; S.idea = null; SHEET.hidden = false; document.documentElement.classList.add('locked'); PANEL.innerHTML = linkView(); PANEL.scrollTop = 0; deep();
  if (WEB) return;
  call(id => A.readLink(id, url), 35000).then(html => { if (S.lk?.url !== url) return; const got = readPage(html, url); if (blandTitle(got.title) && S.lk.hint) got.title = S.lk.hint; S.lk.got = got; S.lk.many = manyOf(html, url); S.lk.state = 'read'; if (S.info === 'link') paintSheet(); })
    .catch(() => { if (S.lk?.url !== url) return; S.lk.state = 'failed'; S.lk.got = { title: S.lk.hint || '', times: [], place: '', addr: '', cost: '', ages: '', text: '' }; if (S.info === 'link') paintSheet(); });
};
const lkKeep = () => { if (!S.lk) return; for (const k of ['title', 'date', 'start', 'end', 'place', 'addr', 'ages', 'cost']) { const e = $('#lk-' + k); if (e) S.lk.v[k] = e.value; } };
const isoDay = d => D.isoOf(d), dayIso = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s ?? ''); return m ? D.dayOf(Date.UTC(+m[1], +m[2] - 1, +m[3], 17)) : null; };
const hhmm = m => m >= 0 ? String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0') : '', mins = s => { const m = /^(\d\d):(\d\d)$/.exec(s ?? ''); return m ? +m[1] * 60 + +m[2] : -1; };
const linkView = () => {
  const k = S.lk; let h = '<div class="info-top"><button class="round" data-act="close" aria-label="Close">' + ic('x') + '</button><h1>Add from a link</h1></div><div class="info-body linkform">';
  if (!k) return h + '</div>';
  const host = (() => { try { return new URL(k.url).host.replace(/^www\./, ''); } catch { return ''; } })();
  h += '<p class="lk-url">' + ic('web') + esc(host) + '</p>';
  if (k.state === 'web') return h + '<p class="ci-p">His phone reads links. Once your phones are paired, a link you add here goes to his app, and the event comes back to both of you.</p>' + (P?.ready && P.paired() ? '' : '<button class="btn glass" data-act="info">' + ic('users') + 'Pair phones in Settings</button>') + '</div>';
  if (k.state === 'reading') return h + '<div class="lk-reading"><div class="skel thin"></div><div class="skel thin" style="width:70%"></div><p class="ci-p">Reading the page…</p></div></div>';
  const g = k.got ?? {}, v = k.v, times = g.times ?? [], one = times[Math.min(k.pick, times.length - 1)];
  const day = dayIso(v.date) ?? one?.day ?? null, start = v.start != null ? mins(v.start) : one?.start ?? -1, end = v.end != null ? mins(v.end) : one?.end ?? -1;
  h += k.state === 'failed' ? '<div class="callout">' + ic('alert') + '<div><b>The page didn’t answer</b><span>Fill in what you know; the link is kept with it.</span></div></div>'
    : !times.length ? '<div class="callout">' + ic('calendar') + '<div><b>This page hides its dates</b><span>Pick the date and time, or keep it in Someday until you know.</span></div></div>'
    : '<p class="ci-p">From ' + esc(g.from) + '. Fix anything it missed.</p>';
  if (k.many && !WEB) h += '<div class="callout lk-many">' + ic('list') + '<div><b>' + (k.many > 1 ? 'This page lists ' + k.many + ' events' : 'This page has a calendar') + '</b><span>Add it as a source, and the app keeps reading it with the rest.</span><button class="btn glass sm" data-act="lksrc">' + ic('calplus') + 'Add as a source</button></div></div>';
  h += '<label class="field"><span>What</span><input id="lk-title" type="text" maxlength="140" value="' + esc(v.title ?? g.title ?? '') + '"></label>';
  if (times.length > 1) h += '<div class="lk-times" role="radiogroup" aria-label="Which time">' + times.map((x, i) => { const ok = x.start >= 0 && !napClash(x.start, x.end > x.start ? x.end : x.start + 60), f = D.fitOf({ id: 'x', title: g.title, day: x.day, start: x.start, end: x.end, kind: 5 }, S.cal); return '<button role="radio" aria-checked="' + (i === k.pick && v.date == null) + '" data-act="lkpick" data-i="' + i + '"' + (i === k.pick && v.date == null ? ' class="on"' : '') + '><b>' + esc(shortDay(x.day) + (x.start >= 0 ? ' · ' + (x.end > x.start ? D.span(x.start, x.end) : D.hm(x.start)) : '')) + '</b>' + (ok ? '<i class="g">' + ic('moon') + 'Around the nap</i>' : '') + (f.s === 'iffy' ? '<i class="a">Iffy: ' + esc(hers()) + ' work day</i>' : f.s === 'out' || f.s === 'clash' ? '<i class="r">' + esc(f.s === 'clash' ? 'Clashes' : outWords(f)) + '</i>' : '') + '</button>'; }).join('') + '</div>';
  h += '<label class="field"><span>Date</span><input id="lk-date" type="date" value="' + (day != null ? isoDay(day) : '') + '"></label><div class="lk-row two"><label class="field"><span>Starts</span><input id="lk-start" type="time" value="' + hhmm(start) + '"></label><label class="field"><span>Ends</span><input id="lk-end" type="time" value="' + hhmm(end) + '"></label></div>';
  h += '<label class="field"><span>Where</span><input id="lk-place" type="text" maxlength="100" value="' + esc(v.place ?? g.place ?? '') + '"></label><label class="field"><span>Address</span><input id="lk-addr" type="text" maxlength="160" value="' + esc(v.addr ?? g.addr ?? '') + '"></label>';
  h += '<div class="lk-row two"><label class="field"><span>Ages</span><input id="lk-ages" type="text" maxlength="60" value="' + esc(v.ages ?? g.ages ?? '') + '"></label><label class="field"><span>Price</span><input id="lk-cost" type="text" maxlength="40" value="' + esc(v.cost ?? g.cost ?? '') + '"></label></div>';
  h += '<div class="obar lk-bar"><button class="btn gold grow" data-act="lkadd">' + ic('calplus') + 'Add it</button><button class="btn glass grow" data-act="lksome">' + ic('star') + 'Keep it in Someday</button></div>';
  return h + '</div>';
};
const lkSave = someday => {
  lkKeep(); const k = S.lk; if (!k) return null; const g = k.got ?? {}, v = k.v, times = g.times ?? [], one = times[Math.min(k.pick, times.length - 1)];
  const title = String(v.title ?? g.title ?? '').trim(); if (!title) { toast('Give it a name first'); return null; }
  const day = dayIso(v.date) ?? (v.date == null ? one?.day : null) ?? null, start = mins(v.start ?? hhmm(one?.start ?? -1)), end = mins(v.end ?? hhmm(one?.end ?? -1)), place = String(v.place ?? g.place ?? '').trim(), addr = String(v.addr ?? g.addr ?? '').trim(), cost = String(v.cost ?? g.cost ?? '').trim(), ages = String(v.ages ?? g.ages ?? '').trim();
  if (someday || day == null) { const id = 'S:' + hashOf(k.url); S.someday[id] = { id, url: k.url, title, place, addr, cost, ages, text: g.text ?? '', at: now() }; saveMine(); return { someday: true, id }; }
  if (day < today()) { toast('That date has passed'); return null; }
  const r = { id: 'U:' + hashOf(k.url + '|' + day + '|' + start), src: 'U', title, day, start, end: end > start ? end : -1, place, town: '', url: k.url, kind: D.kind(title + ' ' + (g.text ?? ''), place), free: /^free$/i.test(cost), cost: /^free$/i.test(cost) ? '' : cost, tots: /bab|toddler|infant|0\s*[-–]\s*3|under 3/i.test(ages + ' ' + title) };
  S.mine[r.id] = r; S.about[D.seriesOf(r)] = { text: g.text ?? '', ages, cost, addr, img: typeof g.img === 'string' ? g.img : '', at: now() }; store.set('about', S.about);
  for (const [sid, s] of Object.entries(S.someday)) if (s.url === k.url) delete S.someday[sid];
  saveMine(); addMine(); return r;
};
// THE SOMEDAY LIST (idea 9), in Our week: links with no date wait here; "Pick a day" opens the link again
const somedayPart = () => { const L = Object.values(S.someday).sort((a, b) => b.at - a.at); if (!L.length) return ''; return sec('Someday', L.length, 'star', 'someday') + L.map(s => '<div class="srow2"><button class="st2" data-act="url" data-url="' + esc(s.url) + '"><b>' + esc(s.title) + '</b><i>' + esc([s.place, s.cost].filter(Boolean).join(' · ') || 'No date yet') + '</i></button><button class="btn glass sm" data-act="lkopen" data-url="' + esc(s.url) + '">' + ic('calendar') + 'Pick a day</button><button class="round sm" data-act="lkdrop" data-id="' + esc(s.id) + '" aria-label="Take it off Someday">' + ic('x') + '</button></div>').join(''); };
const LINK_ACTS = {
  lkopen: b => openLink(b.dataset.url),
  lkpaste: async () => { let u = ''; try { u = String(A?.paste?.() ?? '').trim(); } catch { } if (!u) try { u = (await navigator.clipboard.readText()).trim(); } catch { } const m = /https:\/\/\S+/.exec(u ?? ''); if (m) openLink(m[0].replace(/[).,]+$/, '')); else { const q = prompt('Paste the event’s link'); const m2 = /https:\/\/\S+/.exec(q ?? ''); if (m2) openLink(m2[0]); } },
  lkpick: b => { lkKeep(); if (!S.lk) return; S.lk.pick = +b.dataset.i; delete S.lk.v.date; delete S.lk.v.start; delete S.lk.v.end; paintSheet(); },
  lkadd: () => { const r = lkSave(false); if (!r) return; if (r.someday) { closeSheet(); toast('No date yet: it waits in Someday, in Our week'); return; } H.length = 0; closeSheet(); openSheet(r.id); toast('Added. Plan it, or keep it saved'); },
  lksome: () => { const r = lkSave(true); if (!r) return; closeSheet(); toast('In Someday, in Our week'); },
  lkdrop: b => { delete S.someday[b.dataset.id]; saveMine(); paint(); },
};
