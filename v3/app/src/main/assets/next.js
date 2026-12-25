'use strict';
// Lexington Family Events 2.0: Next up, Today at a glance, and the low-energy day, at the top of Now.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (core.js first, shell.js last).

// NEXT UP (2.0, batch 2): the one next thing, big, with when to leave (rule 2: show time, don't state it). On a plan's day it is that plan.
// Otherwise it's the best of what fits the rest of today (else tomorrow), picked as Plan my day picks, with two more a tap away: "1 of 3"
// and Another idea. Plan it is the screen's one yellow button; its arrow has the other ways (calendar only, pencil it in, ask her). Rule 8:
// it says why, in chips
S.low = store.get('low', 0);
const lowOn = () => S.low === today();   // the low-energy day: one switch, off again by itself tomorrow
const nextList = () => {
  const pl = WEB ? null : outingNow(); if (pl) return [{ pl }];
  const t = today(), out = [];
  for (const d of [t, t + 1]) {
    for (let i = 0; i < 3; i++) { const o = planMyDay(d, lowOn() ? 'low' : 'ok', out.map(x => x.key)); if (!o) break; out.push(o); }
    if (out.length) break;
  }
  return out;
};
const whenWord = (day, start) => { const t = today(); if (day > t) return 'tomorrow'; return start >= 1020 ? 'tonight' : start >= 720 ? 'this afternoon' : 'this morning'; };
// what makes it a good pick, in a few words each (rule 8)
const nextWhy = o => {
  const L = [], r = o.r, f = r ? D.fitOf(r, S.cal) : null;
  if (f?.s === 'iffy') L.push(['check', 'After ' + (WEB ? 'your' : 'her') + ' shift', 'g']);
  if (r?.drive || (r && D.driveThru(r))) L.push(['moon', 'Pajamas fine', 'b']);
  else if (o.hz?.n === 1) L.push(['check', 'Easy', 'g']);
  if (r?.free || o.p?.free) L.push(['tag', 'Free', 'g']);
  if (!napClash(o.start, o.end) && o.start < 1020) L.push(['moon', 'Around the nap', 'b']);
  if (o.backup) L.push(['umbrella', 'Rain backup ready', 'b']);
  const dc = r && dayOfOf(r); if (dc && dc.ok !== null) L.push(['refresh', dc.ok ? 'Checked this morning' : 'Changed: see the page', dc.ok ? 'z' : 'r']);
  return L.slice(0, 4);
};
// the curve beside the countdown: a way from here to there, with where you are on it
const nextCurve = p => '<svg class="nx-curve" viewBox="0 0 200 44" aria-hidden="true"><path d="M2 30 C40 32 52 12 92 18 S150 34 184 14" fill="none" stroke="url(#nxg)" stroke-width="4" stroke-linecap="round"/><defs><linearGradient id="nxg" x1="0" x2="1"><stop offset="0" stop-color="#FF9A5C" stop-opacity="0"/><stop offset=".4" stop-color="#FF9A5C" stop-opacity=".6"/><stop offset="1" stop-color="#FFB46A"/></linearGradient></defs><circle cx="' + (6 + Math.max(0, Math.min(1, p)) * 178).toFixed(0) + '" cy="' + (30 - Math.sin(Math.max(0, Math.min(1, p)) * Math.PI) * 10).toFixed(0) + '" r="6" fill="#FFB46A"/></svg>';
const leaveWords = ms => { const m = Math.max(0, Math.round((ms - now()) / 60000)); return m >= 60 ? '<b>' + Math.floor(m / 60) + '</b><i>h</i>' + (m % 60 ? ' <b>' + (m % 60) + '</b><i>m</i>' : '') : '<b>' + m + '</b><i>min</i>'; };
const nextCard = () => {
  if (WEB && !P?.paired()) return '';
  const L = nextList(); if (!L.length) return '';
  const i = Math.min(S.nextI ?? 0, L.length - 1), o = L[i], t = today(), c = clock();
  if (o.pl) {   // a plan's day: the plan, with when to leave
    const pl = o.pl, lv = leaveAt(pl), lvMs = lv == null ? 0 : D.msOf(t, lv), left = lv != null && lv > c && !pl.gone, timed = pl.start >= 0, by = timed ? thereBy(pl) : -1;   // 2.13.1: with no set time, "Any time" (it said 11:59 – 6 PM, and On now)
    return '<section class="nx" aria-label="Next up"><div class="nx-top"><span class="chip2 coral">' + ic('sparkle') + 'Next up · today</span></div><h2 class="nx-t">' + esc(pl.title) + '</h2><div class="nx-s">' + esc([pl.place, timed ? D.span(pl.start, endOf(pl)) : 'No set time'].filter(Boolean).join(' · ')) + '</div>' +
      (left ? '<div class="nx-leave"><div><span class="k">Leave in</span><span class="big num" data-leave="' + lvMs + '">' + leaveWords(lvMs) + '</span></div><div class="nx-way">' + nextCurve(1 - (lv - c) / Math.max(60, lv - 480)) + '<span><i>Leave ' + esc(D.hm(lv)) + '</i> · <i>there by ' + esc(D.hm(by)) + '</i></span></div></div>'
        : !timed ? '<div class="nx-leave"><div><span class="k">Today</span><span class="big">Any time</span></div></div>'
        : '<div class="nx-leave"><div><span class="k">' + (by >= 0 && c < by ? (pl.gone ? 'On the way · there by' : 'Time to leave') : 'On now') + '</span><span class="big">' + esc(by >= 0 && c < by ? (pl.gone ? D.hm(by) : 'Now') : 'till ' + D.hm(endOf(pl))) + '</span></div></div>') +
      (() => { const r = srcOf(pl).r, dc = r && dayOfOf(r), c2 = [pl.late ? '<span class="chip2 a">' + ic('clock') + 'Moved ' + pl.late + ' min</span>' : '', dc && dc.ok === false ? '<button class="chip2 r" data-act="open" data-id="' + esc(r.id) + '">' + ic('alert') + 'Changed: see the page</button>' : dc?.ok ? '<span class="chip2 z">' + ic('refresh') + 'Checked this morning</span>' : ''].join(''); return c2 ? '<div class="nx-why">' + c2 + '</div>' : ''; })() + planBBox(pl) +
      '<div class="row nx-b"><button class="btn gold grow" data-act="outing" data-p="' + esc(pl.id) + '">' + ic('bag') + (pl.gone ? 'The outing' : 'Get ready') + '</button><button class="btn glass" data-act="nxdir" data-p="' + esc(pl.id) + '">' + ic('go') + 'Directions</button></div></section>';
  }
  const key = o.r ? o.r.id : o.p.id, title = o.r ? o.r.title : o.p.n, pseudo = { src: o.r ? 'ev' : 'idea', ref: key, start: o.start }, lv = leaveOf(pseudo), lvMs = lv == null ? 0 : D.msOf(o.day, lv);
  const sub = o.r ? [o.r.place, D.driveThru(o.r) || o.r.drive ? 'drive-thru' : '', o.r.free ? 'free' : (o.r.cost || aboutOf(o.r)?.cost || '')].filter(Boolean).join(' · ') : [o.p.area, o.p.free ? 'free' : ''].filter(Boolean).join(' · ');
  const why = nextWhy(o), pp = Object.values(S.plans).find(p => p.ref === key && p.day === o.day), planned = !!pp && !pp.maybe;
  let h = '<section class="nx" aria-label="Next up"><div class="nx-top"><span class="chip2 coral">' + ic('sparkle') + 'Next up · ' + esc(whenWord(o.day, o.start)) + '</span>' + (L.length > 1 ? '<span class="nx-n">' + (i + 1) + ' of ' + L.length + ' <i class="dots">' + L.map((_, k) => '<b' + (k === i ? ' class="on"' : '') + '></b>').join('') + '</i></span>' : '') + '</div>' +
    '<button class="nx-open" data-act="' + (o.r ? 'open' : 'wplace') + '" data-id="' + esc(key) + '" data-d="' + o.day + '"><h2 class="nx-t">' + esc(title) + '</h2><div class="nx-s">' + esc(sub) + '</div></button>';
  h += lv != null && lvMs > now() ? '<div class="nx-leave"><div><span class="k">Leave in</span><span class="big num" data-leave="' + lvMs + '">' + leaveWords(lvMs) + '</span></div><div class="nx-way">' + nextCurve(.15) + '<span><i>Leave ' + esc(D.hm(lv)) + '</i> · <i>there by ' + esc(D.hm(o.start)) + '</i></span></div></div>'
    : '<div class="nx-leave"><div><span class="k">' + esc(cap(D.sayDay(o.day, { weekday: 'long' }))) + '</span><span class="big num">' + esc(D.span(o.start, o.end)) + '</span></div></div>';
  if (why.length) h += '<div class="nx-why">' + why.map(([icon, w, k]) => '<span class="chip2 ' + k + '">' + ic(icon) + esc(w) + '</span>').join('') + '</div>';
  h += '<div class="row nx-b">' + (planned ? '<button class="btn glass grow" data-act="' + (o.r ? 'open' : 'wplace') + '" data-id="' + esc(key) + '" data-d="' + o.day + '">' + ic('check') + 'Planned</button>'
    : pp?.maybe ? '<button class="btn gold grow" data-act="mkyes" data-p="' + esc(pp.id) + '">' + ic('check') + 'Penciled in: make it a yes</button>'
    : '<button class="btn gold grow" data-act="' + (o.r ? 'plan' : 'planidea') + '" data-id="' + esc(key) + '" data-d="' + o.day + '">' + ic('calplus') + 'Plan it</button><button class="btn gold sq" data-act="nxmore" aria-label="More ways to plan it" aria-expanded="' + !!S.nxMore + '">' + ic('down') + '</button>') + '</div>';
  if (S.nxMore && !pp) h += '<div class="nx-menu" role="menu">' + (o.r ? '<button role="menuitem" data-act="addcal" data-id="' + esc(key) + '">' + ic('calplus') + '<span><b>Calendar only</b><i>In your calendar, not in your plans</i></span></button>' : '') +
    '<button role="menuitem" data-act="pencil" data-id="' + esc(key) + '" data-d="' + o.day + '" data-s="' + o.start + '" data-e="' + o.end + '">' + ic('adjust') + '<span><b>Pencil it in</b><i>A maybe, until you both say yes</i></span></button></div>';
  h += '<div class="row two nx-c">' + (o.r && !WEB && P?.ready && P.paired() ? '<button class="btn glass" data-act="nxask" data-id="' + esc(key) + '">' + ic('chat') + 'Ask ' + esc(herName() || 'her') + '</button>' : '') + (L.length > 1 ? '<button class="btn glass" data-act="nxanother">' + ic('refresh') + 'Another idea</button>' : '') + '</div></section>';
  return h;
};
// the countdown keeps counting between paintings
setInterval(() => { if (BG || document.visibilityState !== 'visible') return; for (const e of document.querySelectorAll('.nx [data-leave]')) e.innerHTML = leaveWords(+e.dataset.leave); }, 20000);

// TODAY AT A GLANCE: her shift, the nap, plans and bedtime on one line of the day, with now marked. The low-energy switch sits on it
const G0 = 480, G1 = 1230;   // 8 AM to 8:30 PM
const gx = m => ((Math.max(G0, Math.min(G1, m)) - G0) / (G1 - G0) * 100).toFixed(2) + '%';
const gbar = (a, b, cls, label) => '<i class="gb ' + cls + '" style="left:' + gx(a) + ';width:calc(' + gx(b) + ' - ' + gx(a) + ')"><span>' + esc(label) + '</span></i>';
const glance = () => {
  if (WEB) return '';
  const t = today(), c = clock(), work = S.cal?.work?.[t], w = winOf(t), [n0, n1] = NAP(), bed = 1110, pl = plansOn(t);
  let her = work ? gbar(420, w[0], 'shift', 'Shift till ' + D.hm(w[0])) : '<i class="gnone">' + esc(cap(hers())) + ' day off</i>';
  let fam = gbar(n0, n1, 'nap', 'Nap') + pl.map(p => gbar(p.start, endOf(p), 'plan' + (p.maybe ? ' maybe' : ''), (p.maybe ? 'Maybe: ' : '') + p.title)).join('');
  const bedAt = gx(bed);
  return '<section class="glance" aria-label="Today at a glance"><div class="g-top"><div><h2>Today</h2><span>It’s ' + esc(D.hm(c)) + '</span></div><div class="g-low"><span>Low-energy day</span><button class="switch' + (lowOn() ? ' on' : '') + '" role="switch" aria-checked="' + lowOn() + '" aria-label="Low-energy day" data-act="lowday"><i></i></button></div></div>' +
    '<div class="g-rows"><div class="g-row"><b>' + (WEB ? 'You' : 'Her') + '</b><div class="g-track">' + her + '</div></div><div class="g-row"><b>Family</b><div class="g-track">' + fam + '<i class="gbed" style="left:' + bedAt + '">' + ic('moon') + '</i></div></div>' +
    (c >= G0 && c <= G1 ? '<i class="gnow" style="left:calc(64px + (100% - 64px) * ' + ((c - G0) / (G1 - G0)).toFixed(3) + ')"></i>' : '') + '</div>' +
    '<div class="g-ax">' + [480, 720, 960, 1200].map(m => '<span>' + esc(D.hm(m)) + '</span>').join('') + '</div></section>';
};
// THE LOW-ENERGY DAY (idea 4): only short, close, from-the-car or at-home ideas, and the rest folded away. Off again by itself tonight
const HOME = [['At home: cocoa and a holiday movie', 'No driving at all', 'house'], ['A drive to see the lights', 'From the car, in pajamas, 20 minutes', 'car'], ['Bath, books and an early night', 'Rest counts as a plan', 'moon']];
const lowCard = () => {
  const t = today(), L = []; for (let i = 0; i < 2; i++) { const o = planMyDay(t, 'low', L.map(x => x.key)); if (!o) break; L.push(o); }
  return '<section class="lowcard"><div class="low-h">' + ic('bolt') + '<div><b>Low-energy day is on</b><span>Short, close, from the car or at home. It turns off by itself tonight.</span></div></div>' +
    L.map(o => '<button class="low-i" data-act="' + (o.r ? 'open' : 'wplace') + '" data-id="' + esc(o.r ? o.r.id : o.p.id) + '" data-d="' + o.day + '">' + ic(o.r && (o.r.drive || D.driveThru(o.r)) ? 'car' : 'pin') + '<span><b>' + esc(o.r ? o.r.title : o.p.n) + '</b><i>' + esc([D.span(o.start, o.end), HWORD[o.hz?.n ?? 1]].filter(Boolean).join(' · ')) + '</i></span>' + ic('right') + '</button>').join('') +
    HOME.map(([a, b, icon]) => '<div class="low-i">' + ic(icon) + '<span><b>' + esc(a) + '</b><i>' + esc(b) + '</i></span></div>').join('') +
    '<p class="low-n">Hidden today: day trips, busy places, and anything over an hour. <button class="linkbtn" data-act="lowday">Show everything</button></p></section>';
};
const NEXT_ACTS = {
  nxmore: () => { S.nxMore = !S.nxMore; paint(); },
  nxanother: () => { S.nxI = undefined; S.nextI = (S.nextI ?? 0) + 1; if (S.nextI >= nextList().length) S.nextI = 0; S.nxMore = false; paint(); },
  nxask: b => { openSheet(b.dataset.id); setTimeout(() => $('#askbox')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 350); },
  nxdir: b => { const pl = S.plans[b.dataset.p]; if (!pl) return; const o = srcOf(pl), where = o.r ? whereTo(o.r) : o.p ? (IDS.whereOf(o.p, pl.day)?.a || o.p.addr || '') : (pl.place || ''); if (pl.lot?.at && pl.gone && !pl.parked) navTo('', pl.lot.at, pl.lot.n); else if (where) navTo(where); },   // 2.12: in his maps app
  lowday: () => { S.low = lowOn() ? 0 : today(); store.set('low', S.low); S.nextI = 0; paint(); toast(lowOn() ? 'Low-energy day: only easy ideas today' : 'Everything’s back'); },
  mkyes: b => { const p = S.plans[b.dataset.p]; if (!p) return; delete p.maybe; savePlans(); toCal(p); toast('It’s a yes: planned'); paint(); },
  pencil: b => { const r = find(b.dataset.id), d = +b.dataset.d; const p = r ? planOfEvent(r) : (() => { const x = ideaById(b.dataset.id); return x ? planOfPlace(x, d, +b.dataset.s, +b.dataset.e) : null; })(); if (!p) return; addPlan({ ...p, maybe: true }); S.nxMore = false; toast('Penciled in: a maybe, not in your calendar'); paint(); },
};
