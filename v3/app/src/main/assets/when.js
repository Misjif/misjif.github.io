'use strict';
// Lexington Family Events 3.15: WHEN YOU'RE GOING. One sheet for any plan, any day, any time.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).
// Asked for 31 Dec: "where I can add any plan I want to any day at any time I want", and "I want to be able to adjust times on the fly!"
// The same sheet opens from every plan's time, from "Another time" under Plan it, and from + on any day. It shows what that day already
// holds, the times the app would pick, and what the time you pick means (when to leave, when you're home, what's in the way). It tells you,
// and never stops you. Nothing changes until Save, and Save can be undone.
// S.pnl holds what's picked: src ev, idea or own; ref; d the day; a to e, minutes of the day (e past 1440: after midnight); any: no set time;
// own ones also t (the words), w (where), home, inv (an invitation) and r (answer by). p: the plan it changes, if it's already planned
const WHO = () => [360, 1320];   // the line it's dragged on: 6 AM to 10 PM, stretched when the time is outside it
const whenSrc = o => (o.src === 'ev' ? { r: find(o.ref) } : o.src === 'idea' ? { p: ideaById(o.ref) } : {});
const ownPl = pl => pl?.src === 'invite' && !!pl.me;   // one he wrote himself; an invitation is the same without me
const icOfPlan = pl => { const s = srcOf(pl); return s.r ? icOf(s.r) : s.p ? s.p.cat.icon : ownPl(pl) ? D.KINDS[D.kind(pl.title, pl.place || '')]?.icon ?? 'calendar' : 'gift'; };
// the plan those answers make
const whenPlan = o => {
  const s = whenSrc(o), a = o.any ? -1 : o.a, e = o.any ? -1 : o.e;
  if (o.src === 'ev') { if (!s.r) return null; const u = planOfEvent(s.r), n = { ...planOfEvent0(s.r), start: a, end: e }; if (u.start !== a || u.end !== e) n.tm = 1; return n; }
  if (o.src === 'idea') return s.p ? { ...planOfPlace(s.p, o.d, a, e), tm: 1 } : null;
  const t = (o.t ?? '').trim().slice(0, 60), was = o.p ? S.plans[o.p] : null, slug = (t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'plan').slice(0, 40); let id = planIdOf('invite', slug, o.d);
  if (was && was.src === 'invite' && was.day === o.d) id = was.id; else for (let i = 2; S.plans[id] && id !== o.p; i++) id = planIdOf('invite', slug + '-' + i, o.d);   // two walks in a day are two plans
  return { id, src: 'invite', ref: null, day: o.d, start: a, end: e, title: t || 'Your plan', place: o.home ? '' : (o.w ?? '').trim().slice(0, 120), home: o.home ? 1 : 0, me: o.inv ? 0 : 1, rsvp: o.inv && o.r != null ? o.r : null };
};
// what else that day holds: [from, to, words, color], his own plan left out
const whenHolds = o => {
  const d = o.d, L = [], self = o.p ? S.plans[o.p]?.title : null, mineOn = plansOn(d).filter(p => p.id !== o.p), had = ti => [self, ...mineOn.map(p => p.title)].some(x => x && (ti === x || String(ti).startsWith(x.slice(0, 18))));
  if (little()) { const [a, b] = NAP(d); L.push([a, b, 'the nap', 'nap']); }
  if (!WEB && isWork(d)) { const [a, b] = shiftOf(d); L.push([a, b, theirNm() + ' works', 'work']); }
  for (const p of mineOn) if (p.start >= 0) L.push([leaveAt(p) ?? p.start, homeOf(p), p.title, 'soft']);
  for (const [a, b, ti] of S.cal?.busy?.[d] ?? []) if (!had(ti) && !(a <= 0 && b >= 1440)) L.push([a, b, ti, 'soft']);
  return L.sort((x, y) => x[0] - y[0]);
};
// what the time means, in a few sentences: [color, words]. Never a reason it can't be saved
const whenTell = o => {
  const n = whenPlan(o), s = whenSrc(o), L = [], t = today(), dw = o.d === t ? 'today' : 'that day'; if (!n) return L;
  if (o.src === 'idea' && s.p) {
    const st = IDS.statusOf(s.p, o.d, o.any ? 660 : o.a, S.wx), sw = statusWords(s.p, o.d);
    if (['shut', 'season'].includes(st.k)) L.push(['n', 'It’s closed ' + dw + '.']); else if (st.k === 'unknown') L.push(['', 'It has ' + sw.t.charAt(0).toLowerCase() + sw.t.slice(1) + ', so check first.']);
    else if (!o.any && st.k !== 'daily' && st.a != null && o.a < st.a) L.push(['n', st.dusk ? 'It opens at first light.' : 'It opens at ' + hmS(st.a) + '.']); else if (!o.any && st.k !== 'daily' && st.b != null && o.e > st.b) L.push(['n', st.dusk ? 'It closes at dark, around ' + hmS(st.b) + '.' : 'It closes at ' + hmS(st.b) + '.']);
  }
  if (o.any) { L.push(['', 'No set time, so no reminder to leave.']); return L; }
  if (o.d === t && o.e <= clock()) { L.push(['n', 'That’s already past.']); return L; }
  if (s.r && s.r.start >= 0) {
    const r = s.r, end = r.end > r.start ? r.end : null;
    if (end && o.a >= end) L.push(['n', 'It’s over by ' + hmS(end) + '.']); else if (r.end - r.start < LONGDAY && o.a > r.start) L.push(['n', 'You’d miss the first ' + durNum(o.a - r.start) + '.']);
    else if (o.a < r.start) L.push([o.e <= r.start ? 'n' : '', 'It starts at ' + hmS(r.start) + (o.e > r.start ? ', so you’re ' + durNum(r.start - o.a) + ' early.' : '.')]);
  }
  const q = { ...n, maybe: true, lot: S.plans[o.p]?.lot ?? null }, was = o.p ? S.plans[o.p] : null; if (was && was.start === n.start && was.leave != null) { q.leave = was.leave; q.late = was.late; }
  const v = visitOf({ pl: q }), hm = homeOf(q);
  L.unshift(...(n.home ? [] : [['b', 'Leave at ' + hmS(v.lv) + ', home by ' + hmS(hm) + '.']]));
  if (little()) { const [n0, n1] = NAP(o.d), lo = n.home ? o.a : v.lv; if (lo < n1 && hm > n0) L.push(v.nap === 'car' && !n.home ? ['z', 'The drive could be the nap.'] : ['n', 'It runs into the nap, ' + span0(n0, n1) + '.']); else if (!n.home && hm <= n0 && n0 - hm < 180) L.push(['y', 'That’s before the nap.']); else if (lo >= n1 && lo - n1 < 180) L.push(['y', 'That’s after the nap.']); }
  if (!n.home && hm > (little() ? BED() : 1320) + 15) L.push(['', 'That’s past bedtime.']);
  const lo = n.home ? o.a : v.lv; for (const [a, b, w, k] of whenHolds(o)) if (k !== 'nap' && a < hm && b > lo) L.push(k === 'work' ? ['w', w + ' until ' + hmS(b) + '.'] : ['n', 'You have ' + w + ' from ' + hmS(a) + ' to ' + hmS(b) + '.']);
  return L.slice(0, 5);
};
// the times the app would pick: around the nap, or the event's own. Each is a tap
const whenIdeas = o => {
  const s = whenSrc(o), d = o.d, L = [], c = d === today() ? clock() + 20 : -1, [n0, n1] = NAP(d), put = (a, e, w) => { if (a >= 0 && a >= c && !L.some(x => Math.abs(x.a - a) < 15)) L.push({ a, e, w }); }, part = a => (little() ? (a < n0 ? 'Before the nap' : 'After the nap') : a < 720 ? 'Morning' : a < 1020 ? 'Afternoon' : 'Evening');
  if (s.r) {
    const r = s.r, end = r.end > r.start ? r.end : r.start + 60;
    if (r.start >= 0 && end - r.start >= LONGDAY) { const v = visitOf({ r }); if (v.flex && !v.over) put(v.s, v.e, part(v.s)); put(r.start, r.start + 90, 'When it opens'); put(end - 90, end, 'Near the end'); }
    else if (r.start >= 0) { put(r.start, end, 'When it starts'); put(r.start - 15, end, '15 minutes early'); }
    else for (const [a, e] of SLOTS(d)) put(a, Math.min(e, a + 120), part(a));
    return L;
  }
  if (s.p) { for (const [a, e] of SLOTS(d)) { const x = slotOpen(s.p, d, Math.max(a, c), Math.max(a, c), e); if (x && x[1] - x[0] >= 30) put(Math.ceil(x[0] / 15) * 15, x[1], part(x[0])); } const H = placeHoursOf(s.p, d); if (H.length > 2) { const q = H.reduce((a, b) => (b.s < a.s ? b : a)); put(q.m, q.m + 90, 'Quietest'); } return L; }
  const busy = whenHolds(o).filter(x => x[3] === 'soft'), free = (a, e) => !busy.some(x => x[0] < e && x[1] > a);
  for (const [a, e] of [...SLOTS(d), [1050, 1140]]) { const a1 = Math.max(a, c > a ? Math.ceil(c / 15) * 15 : a); if (a1 < e - 30) for (let m = a1; m <= e - 45; m += 30) if (free(m, Math.min(e, m + 90))) { put(m, Math.min(e, m + 90), a >= 1050 ? 'Evening' : part(a)); break; } }
  return L;
};
const whenOpen = o => {
  const s = whenSrc(o), pl = o.p ? S.plans[o.p] : null; S.tixWait = null;   // 3.16: set again by Make a plan for it (tickets.js)
  if (o.d == null) o.d = pl?.day ?? s.r?.day ?? today();
  if (o.a == null) { if (pl) { o.any = pl.start < 0; o.a = pl.start < 0 ? null : pl.start; o.e = pl.start < 0 ? null : endOf(pl); } if (o.a == null) { const i = whenIdeas(o)[0], c = Math.min(1380, Math.ceil((clock() + 30) / 15) * 15); o.a = i?.a ?? (o.d === today() ? c : 600); o.e = i?.e ?? o.a + 90; } }
  if (!(o.e > o.a)) o.e = o.a + 60;
  openPnl('when', o);
};
const whenWas = o => { const pl = o.p ? S.plans[o.p] : null; if (!pl) return false; const n = whenPlan(o); return !!n && n.id === pl.id && n.start === pl.start && (n.start < 0 || n.end === endOf(pl)) && n.title === pl.title && (o.src !== 'own' || ((n.place || '') === (pl.place || '') && !!n.home === !!pl.home && (n.rsvp ?? null) === (pl.rsvp ?? null) && !!n.me === !!pl.me)); };

// ---------- THE SHEET ----------
const spanS = (a, b) => (D.hm(a).slice(-2) === D.hm(b).slice(-2) && a !== 720 ? hmB(a) : hmS(a)) + ' to ' + hmS(b);   // 5:40 to 7:10 PM, 10:30 AM to noon
const whenBig = o => (o.any ? 'Any time' : cap(spanS(o.a, o.e))) + (!o.any && o.e > 1440 ? ', after midnight' : '');
const whenEdge = o => { let [lo, hi] = WHO(); if (!o.any) { lo = Math.min(lo, Math.floor(o.a / 60) * 60); hi = Math.max(hi, Math.min(1560, Math.ceil(o.e / 60) * 60)); } return [lo, hi]; };
const whenBar = (o, [lo, hi]) => {
  const x = m => (Math.min(hi, Math.max(lo, m)) - lo) / (hi - lo) * 100, band = (a, b, c) => (b > lo && a < hi ? '<i class="' + c + '" style="left:' + x(a).toFixed(2) + '%;width:' + (x(b) - x(a)).toFixed(2) + '%"></i>' : ''), r = whenSrc(o).r, tick2 = r && r.start >= 0 ? [r.start, r.end > r.start ? r.end : r.start] : [];
  return whenHolds(o).map(([a, b, , k]) => band(a, b, k === 'nap' ? 'sg-nap' : k === 'work' ? 'sg-work' : 'sg-soft')).join('') + (o.any ? '' : band(o.a, o.e, 'sg-ink wnw')) + tick2.map(m => '<b class="lvt" style="left:' + x(m).toFixed(2) + '%"></b>').join('');
};
const whenSlide = o => { const E = whenEdge(o), [lo, hi] = E, at = m => 'calc(7px + (100% - 14px) * ' + ((Math.min(hi, Math.max(lo, m)) - lo) / (hi - lo)).toFixed(4) + ')', one = (c, m, l, em) => '<input type="range" class="' + c + '" min="' + lo + '" max="' + hi + '" step="5" value="' + m + '" aria-label="' + l + '" aria-valuetext="' + D.hm(m) + '"' + (c === 'wa' && m > (lo + hi) / 2 ? ' style="z-index:3"' : '') + '><em class="' + em + '" style="left:' + at(m) + '"></em>';
  return '<div class="slide">' + '<div class="hl">' + whenBar(o, E) + '</div>' + (o.any ? '' : one('wa', o.a, 'You get there', 'ea') + one('wb', o.e, 'You leave there', 'eb')) + '</div><div class="winh" aria-hidden="true"><span>' + esc(hmS(lo)) + '</span><span>' + esc(hmS((lo + hi) / 2)) + '</span><span>' + esc(hmS(hi)) + '</span></div>'; };
// how far one of his own is: 20 minutes, until he asks. It can be someone's home, so the map is never asked by itself (3.6)
const whenFar = o => { if (o.src !== 'own' || o.home || o.any || !(o.w ?? '').trim()) return ''; const q = ownAt(o.w), at = q ? geoOf(q) : null; return at ? ' It’s ' + esc(awaySay(minsFrom(at))) + '.' : ' That allows 20 minutes to get there.' + (q && geoDue(q) && A?.geocode ? ' ' + U.a('Work out the drive', 'wndrive') : ''); };
const whenSayH = o => whenTell(o).map(([c, w]) => (c === 'b' ? U.B(w) : c === 'n' ? U.N(w) : c === 'y' ? U.Y(w) : c === 'w' ? U.W(w) : c === 'z' ? U.Z(w) : esc(w))).join(' ') + whenFar(o);
const whenIdeaH = o => { const L = whenIdeas(o); return (o.any ? '' : U.ch('15 min earlier', 'wnmv', { m: -15 }) + U.ch('15 min later', 'wnmv', { m: 15 })) + L.slice(0, 4).map(x => U.ch(esc(x.w) + ', ' + esc(hmB(x.a)), 'wnset', { a: x.a, e: x.e }, { on: !o.any && x.a === o.a && x.e === o.e })).join('') + (o.src === 'ev' && whenSrc(o).r?.start >= 0 ? '' : U.ch('Any time', 'wnany', null, { on: !!o.any })); };
// the days: today and the next two weeks, or any day at all; an event has only the days it's on
const whenDays = o => {
  const s = whenSrc(o), t = today();
  if (o.src === 'ev') { const L = s.r ? [s.r, ...othersOf(s.r).filter(x => !x.deal && x.day >= t)].sort(byTime).slice(0, 14) : []; return L.length < 2 ? '' : '<div class="dts">' + L.map(x => '<button class="dt' + (x.id === o.ref ? ' on' : '') + '"' + U.act('wnev', { id: x.id }) + ' aria-pressed="' + (x.id === o.ref) + '">' + esc(x.day === t ? 'Today' : dayTag(x.day)) + '<small>' + esc(x.start < 0 ? 'any time' : D.hm(x.start)) + '</small></button>').join('') + '</div>'; }
  const L = Array.from({ length: 14 }, (_, i) => t + i); if (o.d >= t && !L.includes(o.d)) L.push(o.d);
  const small = d => { const n = plansOn(d).filter(p => p.id !== o.p).length; if (s.p && statusWords(s.p, d).k === 'shut') return 'closed'; return n ? plur(n, 'plan') : isWork(d) ? theirNm() + ' works' : dayOff(d) ? theirNm() + '’s off' : (x => (x ? deg(x.hi) : 'open'))(D.wxDay(S.wx, d)); };
  return '<div class="dts">' + L.map(d => '<button class="dt' + (d === o.d ? ' on' : '') + '"' + U.act('wnday', { d }) + ' aria-pressed="' + (d === o.d) + '" aria-label="' + esc(longDay(d) + ', ' + small(d)) + '">' + esc(d === t ? 'Today' : dayTag(d)) + '<small>' + esc(small(d)) + '</small></button>').join('') + '</div>';
};
// what's typed, looked for in the app: its places, and what's coming up. Picking one brings its drive, its hours and its page
const whenFind = t => {
  const W = t.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(w => w.length > 2 && !/^(the|and|with|for|our|day|trip|visit)$/.test(w)); if (!W.length) return [];
  const hit = x => { const s = ' ' + String(x).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' '); return W.every(w => s.includes(' ' + w)); }, had = new Set();
  return [...IDS.LIST.filter(p => hit(p.n)).slice(0, 3).map(p => ({ k: 'idea', id: p.id, h: p.n, s: cap(awaySay(minsToPl(p))), i: p.cat.icon })), ...live().filter(r => !r.deal && hit(r.title)).sort(byTime).filter(r => { const k = D.seriesOf(r); return !had.has(k) && had.add(k); }).slice(0, 2).map(r => ({ k: 'ev', id: r.id, h: r.title, s: cap(dayAtSay(r.day)) + (r.start >= 0 ? ' at ' + hmS(r.start) : ''), i: icOf(r) }))].slice(0, 4);
};
const whenHits = o => { const L = o.src === 'own' && !o.p && !o.nohit ? whenFind(o.t ?? '') : []; return L.length ? U.rows(L.map(x => U.row(esc(x.h), esc(x.s), { act: 'wnpick', d: { k: x.k, id: x.id }, i: x.i, label: 'Use ' + x.h })), 'tight') : ''; };
PANELS.when = o => {
  const s = whenSrc(o), pl = o.p ? S.plans[o.p] : null, own = o.src === 'own'; if ((o.p && !pl) || (o.src !== 'own' && !s.r && !s.p)) return '';
  const nm = s.r ? s.r.title : s.p ? s.p.n : '', H = whenHolds(o), t = today(), r = s.r, sw = s.p ? statusWords(s.p, o.d) : null, wasTm = pl?.tm && r;
  const sub = r ? nm + '. ' + (r.start < 0 ? 'It’s on all day.' : 'It’s ' + hmB(r.start) + (r.end > r.start ? ' to ' + hmN(r.end) : '') + (r.day === t ? ' today' : ' on ' + D.sayDay(r.day, { weekday: 'long' })) + '.') : s.p ? nm + '. ' + sw.t + '.' : '';
  const names = H.map(([a, b, w]) => cap(w) + ' ' + span0(a, b)).join('. ');
  return U.hd(own ? (pl ? 'Change it' : o.inv ? 'What are you invited to?' : 'Add a plan') : 'When are you going?', wasTm ? '<button' + U.act('wnreset') + '>Its own time</button>' : '') + (sub ? '<p class="s" style="margin-top:-10px">' + esc(sub) + '</p>' : '') +
    (own ? '<div style="margin-top:-8px">' + U.inp('What', '<input id="invw" type="text" maxlength="60" class="opt" placeholder="' + (o.inv ? 'A birthday party' : 'Anything at all') + '" autocomplete="off" enterkeyhint="done" value="' + esc(o.t ?? '') + '">') + '<div id="wnhit">' + whenHits(o) + '</div></div>' : '') +
    whenDays(o) + (o.src === 'ev' ? '' : '<p class="s lvo" style="margin-top:10px"><span class="tm"><u>' + (o.d < t + 14 ? 'Any other day' : esc(longDay(o.d))) + '</u><input id="invd" type="date" min="' + isoDay(t) + '" value="' + isoDay(o.d) + '" aria-label="Any other day"></span></p>') +
    '<div class="wn"><div class="big" id="wnbig" aria-live="polite" style="margin-top:18px">' + esc(whenBig(o)) + '</div><p class="s" id="wnsay" style="margin-top:4px;min-height:42px">' + whenSayH(o) + '</p><div id="wnbar">' + whenSlide(o) + '</div></div><div id="wnids" class="chs run" style="margin-top:10px">' + whenIdeaH(o) + '</div>' +
    (names ? '<p class="s" id="wnday" style="margin-top:14px">' + esc((o.d === t ? 'Today' : D.sayDay(o.d, { weekday: 'long' })) + ': ' + names.replace(/^The /, 'the ') + '.') + '</p>' : '') +
    '<div style="margin-top:8px">' + (o.any ? '' : U.inp('Time', '<span class="pair"><input id="invt" type="time" value="' + hhmm(o.a) + '" aria-label="You get there"><i>to</i><input id="invt2" type="time" value="' + hhmm(o.e % 1440) + '" aria-label="You leave there"></span>')) +
    (own ? (o.home ? '' : U.inp('Where', '<input id="invp" type="text" maxlength="120" class="opt" placeholder="If you know it" autocomplete="off" value="' + esc(o.w ?? '') + '">')) + (o.inv ? U.inp('Answer by', '<input id="invr" type="date" class="opt" value="' + (o.r != null ? isoDay(o.r) : '') + '">') : '') : '') + '</div>' +
    (own ? '<div class="chs" style="margin-top:16px">' + U.ch('At home', 'wnhome', null, { on: !!o.home, i: 'home' }) + U.ch('An invitation', 'wninv', null, { on: !!o.inv, i: 'mail' }) + (pl ? '' : U.ch('From a link', 'lkpaste', null, { i: 'web' }) + U.ch('Find something', 'pfind', null, { i: 'search' }) + U.ch('Let the app pick', 'mysat', null, { i: 'sparkle' })) + '</div>' : '') +
    '<div class="foot wnf">' + U.btn('Not now', 'pnlx') + U.gold(pl ? 'Save' : 'Plan it', pl ? 'invsave' : own ? 'ciinvadd' : 'wnsave', null, { i: 'check' }) + '</div>';
};
// the parts that follow the time, drawn again in place: a drag or a keyboard stays where it is
const whenPart = (o = S.pnl, bar = true) => {
  if (o?.k !== 'when') return; const g = i => document.getElementById(i); if (!g('wnbig')) return;
  g('wnbig').textContent = whenBig(o); g('wnsay').innerHTML = whenSayH(o); if (bar) g('wnbar').innerHTML = whenSlide(o); g('wnids').innerHTML = whenIdeaH(o);
  for (const [i, m] of [['invt', o.a], ['invt2', o.e % 1440]]) { const e = g(i); if (e && e !== document.activeElement) e.value = hhmm(m); }
};
if (!BG) {
  document.addEventListener('input', e => {
    const o = S.pnl, x = e.target; if (o?.k !== 'when' || !x.closest('#pnl')) return;
    if (x.id === 'invw') { o.t = x.value; o.nohit = false; document.getElementById('wnhit').innerHTML = whenHits(o); return; } if (x.id === 'invp') { o.w = x.value; return; }
    if (!x.matches('.wa, .wb')) return; const box = x.closest('.slide'), A0 = box.querySelector('.wa'), B0 = box.querySelector('.wb'), first = x === A0; let a = +A0.value, b = +B0.value;
    if (b - a < 15) { if (first) a = b - 15; else b = a + 15; A0.value = a; B0.value = b; } o.a = a; o.e = b;
    const lo = +A0.min, hi = +A0.max, at = m => 'calc(7px + (100% - 14px) * ' + ((m - lo) / (hi - lo)).toFixed(4) + ')'; box.querySelector('.hl').innerHTML = whenBar(o, [lo, hi]); box.querySelector('.ea').style.left = at(a); box.querySelector('.eb').style.left = at(b); A0.setAttribute('aria-valuetext', D.hm(a)); B0.setAttribute('aria-valuetext', D.hm(b)); A0.style.zIndex = a > (lo + hi) / 2 ? 3 : 2; whenPart(o, false);
  });
  document.addEventListener('change', e => {
    const o = S.pnl, x = e.target; if (o?.k !== 'when' || !x.closest('#pnl')) return;
    if (x.id === 'invt') { const m = mins(x.value); if (m < 0) { o.any = true; whenTap(); return; } const len = Math.max(15, o.e - o.a); o.a = m; o.e = m + len; whenPart(o); }   // a new start keeps how long it lasts, as calendars do
    else if (x.id === 'invt2') { let m = mins(x.value); if (m < 0) return; if (m <= o.a) m += 1440; o.e = m - o.a > 720 ? o.a + 60 : m; whenPart(o); }
    else if (x.id === 'invd') { const d = dayOfInput(x.value); if (d != null) WHEN_ACTS.wnday({ dataset: { d: String(d) } }); }
    else if (x.id === 'invr') o.r = dayOfInput(x.value);
    else if (x.id === 'invp') { o.w = x.value; whenPart(o); }
  });
}
// where one of his own is, as words the phone's map knows
const ownAt = w => { w = String(w ?? '').trim(); return w.length < 4 ? '' : /\bKY\b|Kentucky|\b\d{5}\b|, [A-Z]{2}\b/.test(w) ? w : w + ', Lexington, KY'; };

// ---------- SAVED ----------
// what goes with a plan when its day changes, beside its calendar entry, its tickets, its packing and who's got it (swapPlan)
const PLKEEP = ['st', 'said', 'packX', 'lot', 'parkAsk', 'need', 'tixNo', 'conf', 'maybe', 'steps'], pickKeys = (o, K) => Object.fromEntries(K.filter(k => o[k] !== undefined).map(k => [k, o[k]]));
// a plan, changed: the same one at another time, or moved to another day. Returns what undoes it
const planPut = (old, np) => {
  const was = JSON.parse(JSON.stringify(old)), clean = p => { for (const k of ['tm', 'home', 'me', 'rsvp']) if (!np[k]) delete p[k]; };
  if (np.id === old.id) {
    if (np.start !== old.start) for (const k of ['late', 'leave', 'lotMv']) delete old[k];
    Object.assign(old, np); clean(old); savePlans(); reCal(old);
    return () => { const p = S.plans[was.id]; if (!p) return; const now1 = { cal: p.cal, calw: p.calw, calr: p.calr, cals: p.cals }; for (const k of Object.keys(p)) delete p[k]; Object.assign(p, was, now1); savePlans(); reCal(p); paint(); };
  }
  if (S.plans[np.id]) return null;
  const n = swapPlan(old, np, pickKeys(was, PLKEEP)); if (n) { clean(n); savePlans(); }
  return () => { const p = S.plans[np.id]; if (!p) return; const { cal, calw, calr, cals, calno, ...o } = was; swapPlan(p, o, pickKeys(was, [...PLKEEP, 'own', 'pack', 'rain', 'late', 'leave', 'lotMv', 'tm', 'home', 'me', 'rsvp'])); whenFollow(p, S.plans[was.id]); paint(); };
};
// the page that's open goes along with its plan
const whenFollow = (a, b) => { if (!b) return; if (S.idea && b.src === 'idea' && S.idea === b.ref) S.iday = b.day; if (!a) return; if (S.open && a.src === 'ev' && S.open === a.ref && b.src === 'ev') S.open = b.ref; if (S.inv === a.id) S.inv = b.id; if (S.out?.id === a.id) S.out.id = b.id; };
const whenSaid = p => (p.day - today() > 6 ? shortDay(p.day) : cap(inDay(p.day))) + (p.start >= 0 ? ', ' + spanS(p.start, endOf(p)) : ', any time');
const whenSave = () => {
  const o = S.pnl; if (o?.k !== 'when') return; const x = i => document.getElementById(i);
  // what the boxes say now, even one that's still being typed in
  if (x('invw')) o.t = x('invw').value; if (x('invp')) o.w = x('invp').value; if (x('invr')) o.r = dayOfInput(x('invr').value);
  if (x('invd') && o.src !== 'ev') { const d = dayOfInput(x('invd').value); if (d != null) o.d = d; } if (x('invt') && !o.any) { const a = mins(x('invt').value); if (a < 0) o.any = true; let e = mins(x('invt2').value); if (a >= 0 && a !== o.a) { e = e > a ? e : a + 60; o.a = a; o.e = e; } else if (e >= 0 && e !== o.e % 1440) o.e = e > o.a ? e : e + 1440 - o.a > 720 ? o.a + 60 : e + 1440; }
  if (o.d < today()) { toast('Pick a day from today on'); return; }
  if (o.src === 'own' && !(o.t ?? '').trim()) { toast('Say what it is first'); x('invw')?.focus(); return; }
  const n = whenPlan(o), old = o.p ? S.plans[o.p] : null; if (!n) return;
  if (old) { if (whenWas(o)) { closePnl(); return; } const a = { ...old }, back = planPut(old, n); if (!back) { toast('That’s already in your plans for that day'); return; } whenFollow(a, S.plans[n.id]); closePnl(); toast(whenSaid(S.plans[n.id]), 'Undo', back); paint(); return; }
  if (n.src !== 'invite' && S.plans[n.id]) { const back = planPut(S.plans[n.id], n); closePnl(); toast(whenSaid(n), 'Undo', back); paint(); return; }
  for (const k of ['home', 'rsvp', 'me']) if (!n[k]) delete n[k]; addPlan(n); closePnl(); whenFollow(null, S.plans[n.id]); if (o.src === 'own' && (S.info === 'mysat' || S.info === 'invite')) closeSheet();
  toast('Planned: ' + whenSaid(n), 'Undo', () => planBack(n.id)); if (S.tixWait?.length) tixPlanned(n.id); paint();
};
const whenTap = () => { const e = document.activeElement; if (e && e.closest?.('#pnl') && e.matches('input')) e.blur(); paintPnl(); };
const WHEN_ACTS = {
  retime: b => { const pl = S.plans[b.dataset.p]; if (!pl || pl.gone || pl.left) return; const s = srcOf(pl); whenOpen({ p: pl.id, src: s.r ? 'ev' : s.p ? 'idea' : 'own', ref: pl.ref, d: pl.day, ...(pl.src === 'invite' || (!s.r && !s.p) ? { t: pl.title, w: pl.place, home: !!pl.home, inv: pl.src === 'invite' && !pl.me, r: pl.rsvp ?? null } : {}) }); },
  whennew: b => { const ev = b.dataset.k === 'ev', r = ev ? find(b.dataset.id) : null; closePnl(); whenOpen({ src: ev ? 'ev' : 'idea', ref: b.dataset.id, d: r ? r.day : +b.dataset.d, ...(+b.dataset.a >= 0 && !r ? { a: +b.dataset.a, e: +b.dataset.e } : r && r.start >= 0 ? (p => ({ a: p.start, e: endOf(p) }))(planOfEvent(r)) : {}) }); },
  planown: b => { const d = +b.dataset.d; closePnl(); whenOpen({ src: 'own', d: d >= today() ? d : today(), t: '', inv: b.dataset.inv === '1' }); },
  wnday: b => { const o = S.pnl; if (o?.k !== 'when') return; const d = +b.dataset.d; if (!(d >= today())) { toast('Pick a day from today on'); return; } const was = whenIdeas(o).find(x => x.a === o.a && x.e === o.e)?.w; o.d = d; if (was) { const x = whenIdeas(o).find(y => y.w === was); if (x) { o.a = x.a; o.e = x.e; } } whenTap(); },   // on one of the app's own times, the new day's own; a time he picked stays
  wnev: b => { const o = S.pnl, r = find(b.dataset.id); if (o?.k !== 'when' || !r) return; const p = planOfEvent(r); o.ref = r.id; o.d = r.day; o.any = p.start < 0; if (p.start >= 0) { o.a = p.start; o.e = endOf(p); } whenTap(); },
  wnmv: b => { const o = S.pnl; if (o?.k !== 'when' || o.any) return; const m = +b.dataset.m; if (o.a + m < 0 || o.a + m > 1425) return; o.a += m; o.e += m; whenPart(o); },
  wnset: b => { const o = S.pnl; if (o?.k !== 'when') return; const any = o.any; o.any = false; o.a = +b.dataset.a; o.e = +b.dataset.e; if (any) whenTap(); else whenPart(o); },
  wnany: () => { const o = S.pnl; if (o?.k !== 'when') return; o.any = !o.any; whenTap(); },
  wnpick: b => { const o = S.pnl; if (o?.k !== 'when') return; const ev = b.dataset.k === 'ev', r = ev ? find(b.dataset.id) : null; o.src = ev ? 'ev' : 'idea'; o.ref = b.dataset.id; if (r) { const p = planOfEvent(r); o.d = r.day; o.any = p.start < 0; if (p.start >= 0) { o.a = p.start; o.e = endOf(p); } } else { const i = whenIdeas(o)[0]; if (i) { o.a = i.a; o.e = i.e; } } whenTap(); },
  wnhome: () => { const o = S.pnl; if (o?.k !== 'when') return; o.home = !o.home; whenTap(); }, wninv: () => { const o = S.pnl; if (o?.k !== 'when') return; o.inv = !o.inv; whenTap(); },
  wnreset: () => { const o = S.pnl, r = whenSrc(o).r; if (!r) return; const p = planOfEvent(r); o.any = p.start < 0; if (p.start >= 0) { o.a = p.start; o.e = endOf(p); } whenTap(); },
  wndrive: () => { const o = S.pnl, q = o?.k === 'when' ? ownAt(o.w) : ''; if (!q) return; toast('Asking the map how far it is'); geoAsk(q).then(ok => { if (!ok) toast('The map didn’t find it. It still allows 20 minutes'); whenPart(o); }); },
  wnsave: whenSave, ciinvadd: whenSave, invsave: whenSave,
};
