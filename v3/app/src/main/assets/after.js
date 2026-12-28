'use strict';
// Lexington Family Events 3.0: plans into his calendar, her days off, and How was it?
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).
// 1.16: COMMITTED PLANS GO INTO HIS CALENDAR (his Google account's main one), and come off again with Not going (3.7: and back with Going).
// Plans made before 1.16, or while the calendar couldn't be written to, go in once it can
let askedWrite = false;
const calWrite = () => !WEB && !BG && !!A?.calAdd && A.calWrite?.() === 'granted';
const askCalWrite = () => { if (askedWrite || WEB || BG || !A?.askCalWrite || A.calWrite?.() === 'blocked') return; askedWrite = true; A.askCalWrite(); };
// 2.12 (23 Dec 08:52: adding and taking off "should be immediate"): the app always wrote to the phone's calendar the moment he
// tapped; what lagged was the phone sending it on to Google (and so to Google Calendar and Nori). Every change now asks the phone to
// send it at once (CalWrite.sendSoon), removals too; a moved plan changes its own entry instead of a removal and a new one; and Your
// plan says where the entry is: in Google, or on the phone on its way
// 3.5: the entry also says when to leave and, when there are tickets, that they're in the app (never the tickets themselves: a calendar
// can be shared), and it reminds him at the time to leave, but only when the app's own Time to leave won't: off, or notifications off in
// Android. One reminder, never two. CalWrite writes the words itself from lw (the time) and tix (yes or no)
let remAt = 0, remWas = false;
const calRemind = () => { if (now() - remAt < 3000) return remWas; remAt = now(); let off = false; try { const n = A?.notifyState?.(); off = (n != null && n !== 'granted') || chanOff('leave'); } catch { } return (remWas = !nOn('leave') || off); };
const calTix = id => { try { return TIXON && tixOf(id).some(t => t.w !== 'park'); } catch { return false; } };   // a ticket or a booking; a parking pass alone isn't "the tickets"
const calJson = (p, rem = calRemind()) => { const o = srcOf(p), where = o.r ? whereTo(o.r) : o.p ? (IDS.whereOf(o.p, p.day)?.a || o.p.addr || '') : (p.place || ''), lv = p.start >= 0 ? leaveAt(p) : null; return JSON.stringify({ title: p.title, where, url: o.r?.url || o.p?.url || '', day: p.day, start: p.start >= 0 ? D.msOf(p.day, p.start) : 0, end: p.start >= 0 ? D.msOf(p.day, endOf(p)) : 0, plan: p.id, leave: lv == null ? 0 : D.msOf(p.day, lv), lw: lv == null ? '' : hmN(lv), tix: calTix(p.id) ? 1 : 0, rem: rem && lv != null ? 1 : 0 }); };
// what was written, kept on the plan: a short sign of it (calw), and whether the calendar reminds (calr, for its page's line)
const calKept = (p, j) => { p.calw = hashOf(j); if (JSON.parse(j).rem) p.calr = 1; else delete p.calr; };
const toCal = p => {
  if (!p || p.cal || p.maybe || WEB || BG || !A?.calAdd || S.prefs.calput === false || p.day < today()) return;   // 2.0: a penciled-in maybe stays out until it's a yes
  if (!calWrite()) { askCalWrite(); return; }
  try { const j = calJson(p), id = A.calAdd(j); if (id) { p.cal = id; calKept(p, j); store.set('plans', S.plans); calWatch(p); } } catch (e) { console.log('cal: ' + e.message); }
};
const fromCal = p => { if (!p?.cal || WEB || !A?.calDrop) return; try { A.calDrop(String(p.cal)); } catch (e) { console.log('cal: ' + e.message); } CALST.delete(String(p.cal)); p.cal = null; };
// 2.12: a plan that moved keeps its entry, changed in place (one change to send; Nori never shows both). Gone from the calendar: a new one
const reCal = p => {
  if (!p || WEB || BG || p.maybe) return;
  if (!p.cal) { toCal(p); return; }
  const j = calJson(p); if (p.calw != null && p.calw === hashOf(j)) return;   // 3.5: it already says just this (a second ticket saved, say)
  let ok = false; try { ok = A?.calSet?.(String(p.cal), j) === true; } catch (e) { console.log('cal: ' + e.message); }
  if (ok) { calKept(p, j); CALST.delete(String(p.cal)); calWatch(p); store.set('plans', S.plans); return; }
  p.cal = null; toCal(p);
};
// 3.5: an entry is written again whenever what it says changes, whatever changed it: Running late, tickets saved or gone, the app's own
// Time to leave turned off or on. Entries from before 3.5 have no sign yet: theirs is what they were written with (no reminder), so they
// change the next time something does, not all at once; the one exception is the reminder, when nothing else would remind him
const calFresh = () => {
  if (!calWrite()) return; const t = today(); let kept = false;
  for (const p of Object.values(S.plans)) {
    if (!p.cal || p.maybe || p.day < t) continue;
    const j = calJson(p); if (p.calw == null) { p.calw = hashOf(calJson(p, false)); kept = true; }
    if (p.calw !== hashOf(j)) reCal(p);
  }
  if (kept) store.set('plans', S.plans);
};
// 3.5: "Open in Family Events" in his calendar app (MainActivity hands over the plan its entry was made for): the plan's own page. One
// that's gone says so, on Our week, at its day when that's this week
const calIn = id => {
  if (BG || WEB || typeof id !== 'string') return;
  if (S.plans[id]) { window.FEnative.go({ plan: id }); return; }
  H.length = 0; if (S.pnl) closePnl(); if (S.open || S.info || S.idea) closeSheet();
  const t = today(), d = +id.split('|').pop(); if (S.tab !== 'plan') go('plan'); else paint();
  toast('That plan isn’t here any more');
  if (Number.isInteger(d) && d >= t && d < t + 7) setTimeout(() => document.querySelectorAll('#view .wd')[d - t]?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 250);
};
// where each entry is: 'sent' (Google has it), 'waiting' (on the phone, on its way), 'gone' (taken out of the calendar), checked again
// a few times after a change, so Your plan turns from "on its way" to "in your Google Calendar" by itself
const CALST = new Map();
const calStateOf = p => {
  if (!p?.cal || WEB || !A?.calState) return '';
  const k = String(p.cal), c = CALST.get(k);
  if (c && now() - c.at < 4000) return c.s;
  let s = ''; try { s = A.calState(k) || ''; } catch { }
  CALST.set(k, { s, at: now() }); return s;
};
const calWatch = p => {
  const k = String(p.cal);
  for (const ms of [2500, 7000, 15000, 35000, 75000]) setTimeout(() => {
    const was = CALST.get(k)?.s; CALST.delete(k);
    const pl = Object.values(S.plans).find(q => String(q.cal) === k); if (!pl) return;
    const s = calStateOf(pl);
    if (s !== was && (S.open || S.idea)) paintSheet();
  }, ms);
};
// a plan swapped for another (Plan B, the rain backup, another day of it): its entry and its tickets go with it
const swapPlan = (pl, np, extra = {}) => {
  const had = S.plans[np.id], keep = { own: pl.own, pack: pl.pack, ...extra };
  if (had?.cal || np.maybe) fromCal(pl); else keep.cal = pl.cal;   // the new one already has an entry: the old one comes out
  delete S.plans[pl.id];
  addPlan({ ...np, ...keep });
  const n = S.plans[np.id]; if (n?.cal && !had?.cal) reCal(n);
  if (S.out?.id === pl.id) S.out.id = np.id;
  tixMove(pl.id, np.id);
  return n;
};
const calTried = new Set();   // 1.18: a plan the calendar didn't take is tried once a session, and again when writing is allowed; not at every paint
const calSync = () => { if (WEB || BG || !A?.calAdd || S.prefs.calput === false || !S.events.length) return; calFresh(); const L = Object.values(S.plans).filter(p => p.day >= today() && !p.cal && !p.maybe && !calTried.has(p.id)); if (!L.length) return; if (!calWrite()) { if (S.calState === 'granted') askCalWrite(); return; } for (const p of L) { calTried.add(p.id); toCal(p); } };   // 2.0: a penciled-in maybe stays out. Asks on its own only where reading is allowed (Android then grants writing without a question)
const pickPlan = o => ({ ...(o.r ? planOfEvent(o.r) : planOfPlace(o.p, o.day, o.start, o.end)), ...(o.r && o.r.start < 0 ? { start: o.start, end: o.end } : {}), rain: o.backup ? { src: o.backup.r ? 'ev' : 'idea', ref: o.backup.r ? o.backup.r.id : o.backup.p.id, title: o.backup.r ? o.backup.r.title : o.backup.p.n } : null });

// 1.16: HER DAYS OFF, the next 10 days. When none of them has a plan or is kept free on purpose, a nudge (a bar on Today, and beside
// the widget's picks) stays until he plans one or keeps time free. Her work days come from his calendar; without them, weekends and holidays
const OFFWIN = 10;
const knownWork = () => !!S.prefs.shift && !!S.cal;
// the holidays most workplaces close (not the likes of Halloween or Christmas Eve), and the Friday or Monday kept for one on a weekend
const WORKOFF = { x: ['01-01', 'memorial', '07-04', 'labor', 'thx', 'thx+1', '12-25'] }, WORKOFF1 = { x: ['01-01', '07-04', '12-25'] };
const workOff = d => { const wd = D.partsOf(d).weekday; return IDS.closedOn(WORKOFF, d) || (wd === 5 && IDS.closedOn(WORKOFF1, d + 1)) || (wd === 1 && IDS.closedOn(WORKOFF1, d - 1)); };
const offDays = () => { const t = today(), L = []; for (let d = t; d < t + OFFWIN; d++) { const wd = D.partsOf(d).weekday, off = knownWork() ? !isWork(d) : wd === 0 || wd === 6 || workOff(d); if (off && !(d === t && clock() >= 1080)) L.push(d); } return L; };
const keptFree = d => !!S.off[d] || !!S.rest[d] || (D.partsOf(d).weekday === 0 && !!S.rest[d - 1]);
const offNudge = () => { if (WEB || S.prefs.offNudge === false) return null;   // 2.0: Settings' "Nothing planned nudge" switch (on by default)
  const L = offDays(); return L.length && !L.some(d => plansOn(d).length || keptFree(d)) ? L : null; };
const saveOff = () => store.set('off', S.off);
const openOffdays = () => { S.oplan = null; openPage('offdays'); };
// one proposal for a day off, under that day
const offPick = q => { const v = visitOfPick(q), free = q.r ? q.r.free : q.p.cost === 0; return '<div style="margin-top:18px">' + U.row(esc(titleOf(q)), esc(cap(span0(v.s, v.e)) + '. ' + cap(awaySay(v.dr)) + (free ? ', free.' : '.')), { act: q.r ? 'open' : 'wplace', d: { id: q.key, d: q.day }, pic: U.pic(pickArt(q)[0]) }) + '<div class="acts">' + U.sm('Another', 'oomore', null, { i: 'shuffle' }) + U.sm('Not now', 'oplanx') + '</div></div>'; };
const offView = () => {
  const t = today(), L = offDays(), open = L.filter(d => !plansOn(d).length && !keptFree(d)), nm = cap(hers()), d0 = S.oplan?.day ?? open.find(d => d !== t || picksFor(d, 1).length) ?? open[0], known = knownWork(), named = d => (d === t ? 'today' : d === t + 1 ? 'tomorrow' : wdLong(d));
  const rows = L.map(d => { const o = dayInfo(d, { ideas: false }), q = S.oplan?.day === d ? S.oplan : null, is = open.includes(d), A1 = [['Plan something', 'oplan', { d }, 'sparkle'], ['Keep it free', 'ofree', { d }, '']];
    const x = q ? (q.none ? '<p class="s" style="margin-top:14px">Nothing fits that day. ' + U.a('Look in Find', 'allday', { d }) + ', or ' + U.a('keep it free', 'ofree', { d }) + '.</p>' : offPick(q)) : !is ? (keptFree(d) ? '<p class="links">' + U.a('Plan something after all', S.rest[d] ? 'unrest' : S.rest[d - 1] && !S.off[d] ? 'unrest' : 'ounfree', { d: S.rest[d - 1] && !S.off[d] ? d - 1 : d }) + '</p>' : '') : d === d0 ? '<div class="acts" style="margin-top:18px">' + A1.map(([w, a, x1, i]) => U.sm(w, a, x1, { i })).join('') + '</div>' : '<p class="links">' + A1.map(([w, a, x1]) => U.a(w, a, x1, '', w + ', ' + shortDay(d))).join('') + '</p>';
    return dayRow(o, x); }).join('');
  const say = !L.length ? 'None in the next ten days.' : !open.length ? U.Y('Every one is planned,') + ' or free on purpose.' : U.B(cap(plur(open.length, 'is', 'are')) + ' open.') + ' Plan one, or keep it free.';
  return U.plain(esc(known ? nm + ' days off' : 'Days off'), (L.length ? '<div style="height:28px"></div>' + U.hrsl() + '<div style="height:14px"></div>' + rows : '<div style="height:28px"></div>') + '<div class="in">' + U.rows([open.length > 1 ? U.row('Keep them all free', 'Rest counts, too', { act: 'oallfree', r: 'moon' }) : '', known ? '' : U.row('Mark her work days', 'Until then, these are weekends and holidays', { act: 'shiftfind', r: 'brief' })]) + '</div>', { say, b: U.btn('Plan the week', 'checkin') + (d0 != null && !S.oplan ? U.gold('Plan ' + named(d0), 'oplan', { d: d0 }, { i: 'sparkle' }) : S.oplan && !S.oplan.none ? U.gold('Plan it', 'oook', null, { i: 'calplus' }) : '') });
};
// the widget's date opens Nori (his family calendar); see EventsWidget.nori

// 1.17: HOW WAS IT? ONLY AFTER HE LEAVES. Today's and tomorrow's outings, with their places, go to Android, which looks where the
// phone is from each one's start until 3 hours after its end. Seen there after the start, then away: it asks (a notification, and a
// card on Today). Without location "all the time", nothing is asked. The answers stay on his phone and rank the picks
const outingsOut = () => {
  const t = today(), pz = pauseEnd(); if (!nOn('rate') || pz === Infinity) return [];   // 3.1: How was it? is off, or everything is paused: where the phone is isn't looked at
  return Object.values(S.plans).filter(p => !(p.start >= 0 && D.msOf(p.day, endOf(p)) < pz) && (p.day === t || p.day === t + 1) && p.start >= 0 && p.src !== 'invite' && !p.st?.done && p.score == null && !p.left).map(p => {
    const o = srcOf(p), a = o.r ? whereTo(o.r) : o.p ? (IDS.whereOf(o.p, p.day)?.a || o.p.addr || '') : '';
    const wide = (o.p && ['park', 'nature', 'horse', 'trip'].includes(o.p.c)) || (o.r && D.isOutdoor(o.r, aboutOf(o.r)));
    return { id: p.id, t: p.title, a, r: wide ? 400 : 200, s: D.msOf(p.day, p.start), e: D.msOf(p.day, endOf(p)) };
  }).filter(x => x.a);
};
let leaveSent = '';
const toLeave = () => { if (WEB || BG || !A?.leave) return; try { const j = JSON.stringify(outingsOut()); if (j !== leaveSent) { leaveSent = j; A.leave(j); } } catch (e) { console.log('leave: ' + e.message); } };
const takeLeft = () => { try { const q = JSON.parse(A?.takeLeft?.() ?? 'null'); if (!Array.isArray(q) || !q.length) return; for (const x of q) { const pl = S.plans[x?.p]; if (pl && !pl.left) pl.left = x.at || now(); } store.set('plans', S.plans); } catch (e) { console.log('left: ' + e.message); } };
const locState = () => { try { return A?.locState?.() ?? 'none'; } catch { return 'none'; } };   // granted (all the time), fg (only while open), ask, blocked
const locAsk = () => { const s = locState(); if (s === 'granted' || s === 'none' || S.prefs.locNo) return ''; return U.row('Ask how it went once you’ve left?', (s === 'fg' ? 'One more step: choose “Allow all the time”. ' : '') + 'It looks where you are only during an outing, and only for that. It never leaves the phone.', { r: '', x: '<div class="acts">' + U.sm(s === 'blocked' ? 'Open settings' : s === 'fg' ? 'Allow all the time' : 'Allow location', 'locon') + U.sm('Not now', 'locno') + '</div>' }); };

// HOW WAS IT? One drag, 1 to 10, then three quick questions, all on one page
const RKID = [['loved', 'Loved it'], ['fine', 'Fine'], ['not', 'Not yet']], RBUSY = [['less', 'Quieter'], ['same', 'As it said'], ['more', 'Busier']], RAGAIN = [['no', 'No'], ['maybe', 'Maybe'], ['yes', 'Yes']];
S.taps = store.get('taps', {});   // 2.0: quick taps from How was it, by event series or place: { st, ch, pk } each 1 (yes) or -1 (no). 3.6: Easy parking keeps the lot first there, Hard to park moves it down (parkTaps, tix.js)
const TAPQ = [['st', 'stroller', 'Stroller', 'Easy with a stroller', 'Hard with a stroller'], ['ch', 'baby', 'Changing table', 'Changing table', 'No changing table'], ['pk', 'parking', 'Parking', 'Easy parking', 'Hard to park']];
const openRate = id => { const pl = S.plans[id]; if (!pl) return; const k = rateKey(pl); S.rate = { id, score: S.hrate?.id === id ? S.hrate.n : 8, kid: null, busy: null, again: null, taps: { ...(k ? S.taps[k] ?? {} : {}) }, note: k ? S.notes[k] ?? '' : '' }; openPage('rate'); };
const rateView = () => {
  const pl = S.rate && S.plans[S.rate.id]; if (!pl) return U.plain('How was it?', '', { say: 'This outing isn’t planned any more.', l: 'x' });
  const o = srcOf(pl), art = artOfPlan(pl), g = groundOf(pl.day), sc = S.rate.score, where = planWhere(pl), out = pl.start >= 0 ? [[leaveAt(pl), homeOf(pl), 'dn']] : [], q = (t, L, k) => '<h3 style="margin:28px 0 12px">' + esc(t) + '</h3>' + U.seg(L, S.rate[k], 'rpick', { label: t, d: { k } });
  const H = sideH(232, 290); return U.page([ground({ H, sag: 28, inner: sceneOf(art, H), S: [...g.S.filter(x => x[2] === 'nap'), ...out], marks: [...(out.length ? [[(out[0][0] + out[0][1]) / 2, 'Out for ' + durSay(out[0][1] - out[0][0]), 'c', '', 6]] : []), ...g.marks.filter(m => /Nap/.test(m[1]))], at: g.at, veil: 'ev', head: U.top([U.help()], { l: 'x' }) }) +
    '<div class="in"><div class="k">' + ic(o.r ? icOf(o.r) : o.p ? o.p.cat.icon : 'star') + esc(pl.title + (where ? ' at ' + where : '')) + '</div><h1 style="margin-top:5px">How was it?</h1><p class="say" style="margin-top:9px">Four quick answers, so the app knows what to suggest.</p>' +
    slideOne('rr', sc, 1, 10, pl.id) + '<div class="hrow s" style="justify-content:space-between"><span>Not good</span><b id="rrw">' + sc + ', ' + SCORESAY[sc].toLowerCase() + '</b><span>Loved it</span></div>' + (onSide() ? '</div>' : ''), (onSide() ? '<div class="in">' : '') +
    q('How busy was it?', RBUSY, 'busy') + (little() ? q('How did ' + kidOr() + ' do?', [...RKID].reverse(), 'kid') : '') + q('Go again?', RAGAIN, 'again') +
    '<h3 style="margin:30px 0 12px">For next time</h3><div class="chs">' + TAPQ.map(([k, i, w, y, n]) => { const x = S.rate.taps?.[k] ?? 0; return '<button class="ch' + (x > 0 ? ' y' : x < 0 ? ' n' : '') + '"' + U.act('rtap', { k }) + ' aria-label="' + esc(w + ': ' + (x > 0 ? 'yes' : x < 0 ? 'no' : 'not said')) + '">' + ic(x > 0 ? 'check' : x < 0 ? 'x' : i) + '<span>' + esc(x > 0 ? y : x < 0 ? n : w + '?') + '</span></button>'; }).join('') + '</div>' +
    '<textarea id="rnote" rows="2" maxlength="500" placeholder="The best spot, what to bring…" aria-label="A note for next time" style="margin-top:14px">' + esc(S.rate.note ?? '') + '</textarea></div>'], { art, cls: 'barred', bar: U.bar(U.btn('Not now', 'ratex', { p: pl.id }) + U.gold('Keep it', 'rsave', null, { i: 'check' })) });
};
const rateSave = () => {
  const r = S.rate, pl = r && S.plans[r.id]; if (!pl || r.score == null) return;
  const k = rateKey(pl);
  if (k) { const h = S.history[k] ?? {}; S.history[k] = { ...h, score: r.score, liked: r.score >= 7, kid: r.kid ?? h.kid ?? null, busy: r.busy ?? h.busy ?? null, again: r.again === 'yes' ? true : r.again === 'no' ? false : h.again ?? null, at: pl.day, title: pl.title, n: (h.n ?? 0) + 1 }; store.set('history', S.history); crowds.clear(); }
  if (k) { const tp = Object.fromEntries(Object.entries(r.taps ?? {}).filter(([, v]) => v)); if (Object.keys(tp).length) S.taps[k] = tp; else delete S.taps[k]; store.set('taps', S.taps); parkTaps(pl, tp.pk ?? 0); const n = String($('#rnote')?.value ?? r.note ?? '').trim().slice(0, 500); if (n) S.notes[k] = n; else delete S.notes[k]; store.set('notes', S.notes); }
  pl.score = r.score; pl.rated = r.score >= 7 ? 1 : 0; pl.again = r.again === 'yes' ? true : r.again === 'no' ? false : pl.again; pl.st = { ...pl.st, done: true }; savePlans();
};
// what he's told the app ranks the picks: his 1 to 10 (7 and up is liked), "no" to going again, and "not yet for them" (half a year)
const taste = k => { const h = S.history?.[k]; if (!h) return 0; if (h.kid === 'not' && little() && today() - (h.at ?? 0) < 180) return -100; return h.score != null ? (h.score - 5) * 3 - (h.again === false ? 10 : 0) : h.liked ? 12 : h.liked === false ? -10 : 0; };

