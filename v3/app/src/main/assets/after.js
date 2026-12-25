'use strict';
// Lexington Family Events 2.0: Plans into his calendar, her days off, and How was it?.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (core.js first, shell.js last).
// 1.16: COMMITTED PLANS GO INTO HIS CALENDAR (his Google account's main one), and come off again with "Not going after all".
// Plans made before 1.16, or while the calendar couldn't be written to, go in once it can
let askedWrite = false;
const calWrite = () => !WEB && !BG && !!A?.calAdd && A.calWrite?.() === 'granted';
const askCalWrite = () => { if (askedWrite || WEB || BG || !A?.askCalWrite || A.calWrite?.() === 'blocked') return; askedWrite = true; A.askCalWrite(); };
// 2.12 (Brian, 23 Dec 08:52: adding and taking off "should be immediate"): the app always wrote to the phone's calendar the moment he
// tapped; what lagged was the phone sending it on to Google (and so to Google Calendar and Nori). Every change now asks the phone to
// send it at once (CalWrite.sendSoon), removals too; a moved plan changes its own entry instead of a removal and a new one; and Your
// plan says where the entry is: in Google, or on the phone on its way
const calJson = p => { const o = srcOf(p), where = o.r ? whereTo(o.r) : o.p ? (IDS.whereOf(o.p, p.day)?.a || o.p.addr || '') : (p.place || ''); return JSON.stringify({ title: p.title, where, url: o.r?.url || o.p?.url || '', day: p.day, start: p.start >= 0 ? D.msOf(p.day, p.start) : 0, end: p.start >= 0 ? D.msOf(p.day, endOf(p)) : 0, plan: p.id }); };
const toCal = p => {
  if (!p || p.cal || p.maybe || WEB || BG || !A?.calAdd || p.day < today()) return;   // 2.0: a penciled-in maybe stays out until it's a yes
  if (!calWrite()) { askCalWrite(); return; }
  try { const id = A.calAdd(calJson(p)); if (id) { p.cal = id; store.set('plans', S.plans); calWatch(p); } } catch (e) { console.log('cal: ' + e.message); }
};
const fromCal = p => { if (!p?.cal || WEB || !A?.calDrop) return; try { A.calDrop(String(p.cal)); } catch (e) { console.log('cal: ' + e.message); } CALST.delete(String(p.cal)); p.cal = null; };
// 2.12: a plan that moved keeps its entry, changed in place (one change to send; Nori never shows both). Gone from the calendar: a new one
const reCal = p => {
  if (!p || WEB || BG || p.maybe) return;
  if (!p.cal) { toCal(p); return; }
  let ok = false; try { ok = A?.calSet?.(String(p.cal), calJson(p)) === true; } catch (e) { console.log('cal: ' + e.message); }
  if (ok) { CALST.delete(String(p.cal)); calWatch(p); store.set('plans', S.plans); return; }
  p.cal = null; toCal(p);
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
    if (s !== was && (S.open || S.idea) && $('#sec-plan')) paintSheet();
  }, ms);
};
// Your plan's first line: where it shows, and where its calendar entry is
const planLine = p => {
  let s = 'It’s on Now, in Our week', more = '';
  const st = calStateOf(p);
  if (p.cal && st === 'sent') s += ' and in your Google Calendar.';
  else if (p.cal && st === 'local') s += ' and in your calendar.';
  else if (p.cal && st === 'waiting') { let off = false; try { off = A?.calSyncOff?.() === true; } catch { } s += ' and in your calendar on this phone. ' + (off ? 'Auto-sync is off for it, so Google (and Nori) get it once that’s on.' : 'It’s on its way to Google now.'); }
  else if (p.cal && st === 'gone') { s += '. It was taken out of your calendar.'; more = '<button class="btn glass sm" data-act="calback" data-p="' + esc(p.id) + '">' + ic('calendar') + 'Put it back in</button>'; }
  else if (p.cal) s += ' and in your calendar.';
  else if (!WEB && A?.calAdd && p.day >= today()) { s += '. It isn’t in your calendar'; if (A.calWrite?.() !== 'granted') { s += ': the app needs your OK to add to it.'; more = '<button class="btn glass sm" data-act="calask">' + ic('calendar') + 'Allow it</button>'; } else { s += ' yet.'; more = '<button class="btn glass sm" data-act="calback" data-p="' + esc(p.id) + '">' + ic('calendar') + 'Add it now</button>'; } }
  else s += '.';
  return '<p class="dsec-p calline">' + esc(s) + '</p>' + more;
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
const calSync = () => { if (WEB || BG || !A?.calAdd || !S.events.length) return; const L = Object.values(S.plans).filter(p => p.day >= today() && !p.cal && !p.maybe && !calTried.has(p.id)); if (!L.length) return; if (!calWrite()) { if (S.calState === 'granted') askCalWrite(); return; } for (const p of L) { calTried.add(p.id); toCal(p); } };   // 2.0: a penciled-in maybe stays out. Asks on its own only where reading is allowed (Android then grants writing without a question)
const pickPlan = o => ({ ...(o.r ? planOfEvent(o.r) : planOfPlace(o.p, o.day, o.start, o.end)), ...(o.r && o.r.start < 0 ? { start: o.start, end: o.end } : {}), rain: o.backup ? { src: o.backup.r ? 'ev' : 'idea', ref: o.backup.r ? o.backup.r.id : o.backup.p.id, title: o.backup.r ? o.backup.r.title : o.backup.p.n } : null });

// 1.16: HER DAYS OFF, the next 10 days. When none of them has a plan or is kept free on purpose, a nudge (a bar on Today, and beside
// the widget's picks) stays until he plans one or keeps time free. Her work days come from his calendar; without them, weekends and holidays
const OFFWIN = 10;
const knownWork = () => !!S.prefs.shift && !!S.cal;
const offDays = () => { const t = today(), L = []; for (let d = t; d < t + OFFWIN; d++) { const wd = D.partsOf(d).weekday, off = knownWork() ? !isWork(d) : wd === 0 || wd === 6 || !!D.holidayOn(d); if (off && !(d === t && clock() >= 1080)) L.push(d); } return L; };
const keptFree = d => !!S.off[d] || !!S.rest[d] || (D.partsOf(d).weekday === 0 && !!S.rest[d - 1]);
const offNudge = () => { if (WEB || S.prefs.offNudge === false) return null;   // 2.0: Settings' "Nothing planned nudge" switch (on by default)
  const L = offDays(); return L.length && !L.some(d => plansOn(d).length || keptFree(d)) ? L : null; };
const saveOff = () => store.set('off', S.off);
const offWords = L => L.length > 4 ? L.length + ' days' : L.map(d => D.sayDay(d, { weekday: 'short' })).join(', ');
const offCard = () => { const L = offNudge(); return L ? '<button class="offbar" data-act="offdays">' + ic('calendar') + '<span><b>' + esc('Nothing planned on ' + hers() + ' days off') + '</b><i>' + esc('Next 10 days: ' + offWords(L)) + '</i></span>' + ic('right') + '</button>' : ''; };
const openOffdays = () => { remember(); S.oplan = null; S.info = 'offdays'; S.open = null; S.idea = null; SHEET.hidden = false; document.documentElement.classList.add('locked'); PANEL.innerHTML = offView(); PANEL.scrollTop = 0; deep(); };
const offView = () => {
  const L = offDays(), nudge = offNudge(), sd = d => D.sayDay(d, { weekday: 'short', month: 'short', day: 'numeric' });
  let h = '<div class="info-top"><button class="round" data-act="close" aria-label="Back">' + ic('left') + '</button><h1>' + esc(cap(hers()) + ' days off') + '</h1></div><div class="info-body ci">';
  h += '<p class="ci-p">' + (!L.length ? 'No days off in the next 10 days.' : nudge ? 'Nothing planned yet in the next 10 days. Plan something, or keep a day free on purpose.' : 'The next 10 days.') + (knownWork() ? '' : ' Without her shifts marked, these are the weekends and holidays.') + '</p><ul class="offl">';
  for (const d of L) {
    const pl = plansOn(d);
    h += '<li><b>' + esc(sd(d)) + '</b>';
    if (pl.length) h += '<span class="ok">' + ic('check') + esc(pl.map(p => p.title).join(', ')) + '</span>';
    else if (keptFree(d)) h += '<span class="ok">' + ic('smile') + 'Kept free, on purpose</span>' + (S.off[d] ? '<button class="linkbtn" data-act="ounfree" data-d="' + d + '">Undo</button>' : '');
    else h += '<div class="row"><button class="btn gold sm" data-act="oplan" data-d="' + d + '">' + ic('sparkle') + 'Plan something</button><button class="btn glass sm" data-act="ofree" data-d="' + d + '">' + ic('smile') + 'Keep it free</button></div>' +
      (S.oplan?.day === d ? (S.oplan.none ? '<p class="ci-p">Nothing fits that day. Keep it free, or look in Find.</p>' : propCard(S.oplan, 'oook', 'oomore')) : '');
    h += '</li>';
  }
  const open = L.filter(d => !plansOn(d).length && !keptFree(d));
  return h + '</ul>' + (open.length > 1 ? '<button class="btn glass" data-act="oallfree">' + ic('smile') + 'Keep them all free</button>' : '') + '</div>';
};
// the widget's date opens Nori (his family calendar); see EventsWidget.nori

// 1.17: HOW WAS IT? ONLY AFTER HE LEAVES. Today's and tomorrow's outings, with their places, go to Android, which looks where the
// phone is from each one's start until 3 hours after its end. Seen there after the start, then away: it asks (a notification, and a
// card on Today). Without location "all the time", nothing is asked. The answers stay on his phone and rank the picks
const outingsOut = () => {
  const t = today();
  return Object.values(S.plans).filter(p => (p.day === t || p.day === t + 1) && p.start >= 0 && p.src !== 'invite' && !p.st?.done && p.score == null && !p.left).map(p => {
    const o = srcOf(p), a = o.r ? whereTo(o.r) : o.p ? (IDS.whereOf(o.p, p.day)?.a || o.p.addr || '') : '';
    const wide = (o.p && ['park', 'nature', 'horse', 'trip'].includes(o.p.c)) || (o.r && D.isOutdoor(o.r, aboutOf(o.r)));
    return { id: p.id, t: p.title, a, r: wide ? 400 : 200, s: D.msOf(p.day, p.start), e: D.msOf(p.day, endOf(p)) };
  }).filter(x => x.a);
};
let leaveSent = '';
const toLeave = () => { if (WEB || BG || !A?.leave) return; try { const j = JSON.stringify(outingsOut()); if (j !== leaveSent) { leaveSent = j; A.leave(j); } } catch (e) { console.log('leave: ' + e.message); } };
const takeLeft = () => { try { const q = JSON.parse(A?.takeLeft?.() ?? 'null'); if (!Array.isArray(q) || !q.length) return; for (const x of q) { const pl = S.plans[x?.p]; if (pl && !pl.left) pl.left = x.at || now(); } store.set('plans', S.plans); } catch (e) { console.log('left: ' + e.message); } };
const locState = () => { try { return A?.locState?.() ?? 'none'; } catch { return 'none'; } };   // granted (all the time), fg (only while open), ask, blocked
const locAsk = () => { const s = locState(); if (s === 'granted' || s === 'none' || S.prefs.locNo) return ''; return '<div class="callout locask">' + ic('pin') + '<div><b>Ask how it went only after you leave</b><span>' + (s === 'fg' ? 'One more step: in the screen that opens, choose “Allow all the time”. ' : '') + 'The app looks where you are only during a planned outing, and only to ask how it was once you’ve left. Your location never leaves the phone.</span><button class="btn glass sm" data-act="locon" style="margin-top:8px">' + (s === 'blocked' ? 'Open settings' : s === 'fg' ? 'Allow all the time' : 'Allow location') + '</button><button class="linkbtn" data-act="locno" style="margin-left:14px">Not now</button></div></div>'; };
const locBox = () => WEB ? '' : '<div class="box"><h3>Location</h3><p style="margin-top:0">' + (locState() === 'granted' ? 'On. Used only during a planned outing, to ask how it went once you’ve left. It never leaves the phone.' : 'Off. With location “all the time”, the app asks how an outing went once you’ve left it, and only then.') + '</p>' + (locState() === 'granted' || locState() === 'none' ? '' : '<button class="btn glass sm" data-act="locon">' + ic('pin') + (locState() === 'blocked' ? 'Open settings' : locState() === 'fg' ? 'Allow all the time' : 'Allow location') + '</button>') + '</div>';

// THE ANSWER: 1 to 10, then three quick questions
const RKID = [['loved', 'Loved it'], ['fine', 'Fine'], ['not', 'Not yet for them']], RBUSY = [['less', 'Quieter'], ['same', 'As expected'], ['more', 'Busier']], RAGAIN = [['yes', 'Yes'], ['maybe', 'Maybe'], ['no', 'No']];
S.taps = store.get('taps', {});   // 2.0: quick taps from How was it, by event series or place: { st, ch, pk } each 1 (yes) or -1 (no)
const TAPQ = [['st', 'stroller', 'Stroller', 'Easy with a stroller', 'Hard with a stroller'], ['ch', 'baby', 'Changing table', 'Changing table', 'No changing table'], ['pk', 'parking', 'Parking', 'Easy parking', 'Hard to park']];
const tapChips = (t, act) => TAPQ.map(([k, i, q, y, n]) => { const v = t?.[k] ?? 0; return act ? '<button class="chip2 ' + (v > 0 ? 'g' : v < 0 ? 'r' : '') + '" data-act="' + act + '" data-k="' + k + '" aria-label="' + esc(q + ': ' + (v > 0 ? 'yes' : v < 0 ? 'no' : 'not said')) + '">' + ic(v > 0 ? 'check' : v < 0 ? 'x' : i) + esc(v > 0 ? y : v < 0 ? n : q + '?') + '</button>' : v ? '<span class="chip2 ' + (v > 0 ? 'g' : 'r') + '">' + ic(v > 0 ? 'check' : 'x') + esc(v > 0 ? y : n) + '</span>' : ''; }).join('');
// your notes from last time, first on its page next time: the 1 to 10, how busy, go again, the quick taps and the note
const notesBox = k => {
  if (!k) return ''; const h = S.history?.[k], t = S.taps[k], n = S.notes[k];
  if (h?.score == null && !t && !n) return '';
  const line = [h?.at != null ? D.sayDay(h.at, { month: 'short', year: 'numeric' }) : '', h?.busy === 'more' ? 'busier than expected' : h?.busy === 'less' ? 'quieter than expected' : '', h?.again === true ? 'would go again' : h?.again === false ? 'not again' : '', h?.kid === 'loved' ? 'loved it' : h?.kid === 'not' ? 'not yet for them' : ''].filter(Boolean).join(' · ');
  return '<div class="box mynotes"><h3>Your notes from last time</h3>' + (h?.score != null ? '<div class="mn-top"><b class="mn-score num">' + h.score + '<i>/10</i></b><span>' + esc(line) + '</span></div>' : '') + (t ? '<div class="mn-taps">' + tapChips(t) + '</div>' : '') + (n ? '<p class="mn-note">“' + esc(n) + '”</p>' : '') + '</div>';
};
const openRate = id => { const pl = S.plans[id]; if (!pl) return; remember(); const k = rateKey(pl); S.rate = { id, score: null, kid: null, busy: null, again: null, taps: { ...(k ? S.taps[k] ?? {} : {}) }, note: k ? S.notes[k] ?? '' : '' }; S.info = 'rate'; S.open = null; S.idea = null; SHEET.hidden = false; document.documentElement.classList.add('locked'); PANEL.innerHTML = rateView(); PANEL.scrollTop = 0; deep(); };
const segQ = (q, L, k) => '<h3 class="rq">' + esc(q) + '</h3><div class="seg rseg" role="group" aria-label="' + esc(q) + '">' + L.map(([v, w]) => '<button data-act="rpick" data-k="' + k + '" data-v="' + v + '" aria-pressed="' + (S.rate[k] === v) + '"' + (S.rate[k] === v ? ' class="on"' : '') + '>' + w + '</button>').join('') + '</div>';
const rateView = () => {
  const pl = S.rate && S.plans[S.rate.id];
  let h = '<div class="info-top"><button class="round" data-act="close" aria-label="Close">' + ic('x') + '</button><h1>How was it?</h1></div><div class="info-body ci rate">';
  if (!pl) return h + '<p class="ci-p">This outing isn’t planned anymore.</p></div>';
  h += '<p class="out-when">' + esc(pl.title + ' · ' + pickDay(pl.day)) + '</p><h3 class="rq">From 1 to 10</h3><div class="ten" role="group" aria-label="From 1 to 10">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => '<button data-act="rscore" data-v="' + n + '" aria-pressed="' + (S.rate.score === n) + '"' + (S.rate.score === n ? ' class="on"' : '') + '>' + n + '</button>').join('') + '</div><div class="ten-ends"><span>Not good</span><span>Loved it</span></div>';
  if (S.rate.score != null) h += (little() ? segQ('How was it for your little one?', RKID, 'kid') : '') + segQ('How busy was it?', RBUSY, 'busy') + segQ('Go again?', RAGAIN, 'again') +
    '<h3 class="rq">For next time</h3><div class="mn-taps rtaps">' + tapChips(S.rate.taps, 'rtap') + '</div><label class="field rnote"><span>A note: the best spot, what to bring</span><textarea id="rnote" rows="3" maxlength="500">' + esc(S.rate.note ?? '') + '</textarea></label>' +
    '<button class="btn gold rsave" data-act="rsave">' + ic('check') + 'Save</button>';
  return h + '</div>';
};
const rateSave = () => {
  const r = S.rate, pl = r && S.plans[r.id]; if (!pl || r.score == null) return;
  const k = rateKey(pl);
  if (k) { const h = S.history[k] ?? {}; S.history[k] = { ...h, score: r.score, liked: r.score >= 7, kid: r.kid ?? h.kid ?? null, busy: r.busy ?? h.busy ?? null, again: r.again === 'yes' ? true : r.again === 'no' ? false : h.again ?? null, at: pl.day, title: pl.title, n: (h.n ?? 0) + 1 }; store.set('history', S.history); crowds.clear(); }
  if (k) { const tp = Object.fromEntries(Object.entries(r.taps ?? {}).filter(([, v]) => v)); if (Object.keys(tp).length) S.taps[k] = tp; else delete S.taps[k]; store.set('taps', S.taps); const n = String($('#rnote')?.value ?? r.note ?? '').trim().slice(0, 500); if (n) S.notes[k] = n; else delete S.notes[k]; store.set('notes', S.notes); }
  pl.score = r.score; pl.rated = r.score >= 7 ? 1 : 0; pl.again = r.again === 'yes' ? true : r.again === 'no' ? false : pl.again; pl.st = { ...pl.st, done: true }; savePlans();
};
// what he's told the app ranks the picks: his 1 to 10 (7 and up is liked), "no" to going again, and "not yet for them" (half a year)
const taste = k => { const h = S.history?.[k]; if (!h) return 0; if (h.kid === 'not' && little() && today() - (h.at ?? 0) < 180) return -100; return h.score != null ? (h.score - 5) * 3 - (h.again === false ? 10 : 0) : h.liked ? 12 : h.liked === false ? -10 : 0; };

