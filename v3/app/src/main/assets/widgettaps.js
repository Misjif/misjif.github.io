'use strict';
// Lexington Family Events 3.0: THE WIDGET's own page (his phone): what it looks like right now, what each part of it opens, and his pick
// of the apps for the date, the time and the weather. The picks live on the phone (Taps.java); the widget uses them at once.
// Then Privacy (what the app knows, and clearing it), and the two-minute setup.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).
const WSPOT = [   // key, what, icon, the usual, the list's heading, the usual in a word, the page's title
  ['date', 'The date', 'calendar', 'Nori, or else Google Calendar', 'Calendars on your phone', 'Your calendar', 'The date opens'],
  ['clock', 'The time', 'alarm', 'The Clock app’s alarms', 'Clocks on your phone', 'Your clock', 'The time opens'],
  ['wx', 'The weather', 'sun', 'Pixel Weather, or a search', 'Weather apps on your phone', 'Your weather app', 'The weather opens'],
  ['gps', 'Directions', 'go', 'The usual', 'Maps apps on your phone', 'Google Maps', 'Directions open in'],
  ['mail', 'Email', 'mail', 'The usual', 'Email apps on your phone', 'Gmail', 'Email opens in'],
];
const wtapsNow = () => { try { return JSON.parse(A?.widgetTaps?.() ?? '{}'); } catch { return {}; } };
const wtapWord = (t, k) => { const x = t[k] ?? {}; return !x.p ? 'The usual' : x.p === 'app' ? 'This app' : x.p === 'timer' ? 'Timer' : x.n || 'An app'; };
// the widget as it is right now, from the same words the phone draws it with
const widgetSays = m => {
  const n = now(), l = m.lead.find(x => x.u > n), t = today(); if (!l) return { h: 'Nothing left today', p: 'Rest counts, too.', l: null };
  const w = l.d === t ? '' : (l.d === t + 1 ? 'Tomorrow' : wdLong(l.d)) + '. ';
  if (l.k !== 'plan') return { l, h: l.h, p: w + l.p };
  if (l.d !== t) return { l, h: l.t, p: w + (l.lv ? l.h + '.' : 'Any time.') };
  if (!l.lv) return { l, h: l.t, p: 'Any time today.' };
  return n < l.lv ? { l, h: l.lv - n <= 90 * 60000 ? leaveHead(l.lv) : l.h, p: l.p } : n < l.st ? { l, h: 'Time to leave', p: l.p } : { l, h: l.h2, p: l.t };
};
const widgetPic = () => {
  let m; try { m = { lead: widgetLeads(), pls: widgetPlans(), wks: widgetWeek(), opn: widgetOpen() }; } catch (e) { console.log('widget: ' + e.message); return ''; }
  const { l, h, p } = widgetSays(m), t = today(), d = l?.d ?? t, W = gW(), S0 = (W - 2 * gE()) / W, sky = skyNow(t), H = 172, g = l?.l ?? { S: [], M: [], dk: null }, w = S.wx?.now, hl = D.wxDay(S.wx, t), n = now(), nx = [...m.pls.filter(x => x.u > n && x.g !== l?.pg), ...m.wks.filter(x => x.u > n && x.d > (l?.d ?? t) && (x.o ?? x.i) !== (l?.o ?? l?.i))].slice(0, 1), op = m.opn.filter(x => x.f <= n && x.u > n && x.i !== l?.i).slice(0, 1), ml = mailNow();
  const rows = [...nx.map(x => [esc(x.w), esc(x.ts ?? x.t), (x.n ? U.N(esc(x.r)) : esc(x.r))]), ...op.map(x => ['<em class="y">Open</em>', esc(x.ts ?? x.t), esc(x.r)]), ...(ml.on ? [[ic('mail'), ml.count ? plur2(ml.count, 'email') : 'No new email yet', ml.count ? 'Tap to uncover' : '']] : [])];
  return '<div class="wgp" role="img" aria-label="' + esc('The widget now: ' + h + '. ' + p) + '"><div class="wgs" style="width:' + W + 'px;height:' + Math.round((H + 34) * S0) + 'px;transform:scale(' + S0.toFixed(4) + ')">' + ground({ H, sag: 24, inner: S.prefs.wsky === false ? '' : paintedSky({ phase: sky.phase, kind: sky.kind, day: t, H }), veil: 'pt', S: g.S, marks: g.M, at: d === t ? clock() : null, dark: g.dk }) + '</div><div class="wgt"><div><b>' + esc(D.hm(clock()).replace(/ [AP]M$/, '')) + '</b><span>' + esc(D.sayDay(t, { weekday: 'long', month: 'long', day: 'numeric' })) + '</span></div><div>' + (w ? '<b>' + I.sky(D.skyOf(w.code)) + esc(deg(w.t)) + '</b>' : '') + (hl ? '<span>High ' + esc(deg(hl.hi)) + ', low ' + esc(deg(hl.lo)) + '</span>' : '') + '</div></div><div class="wgb"><div class="big">' + esc(h) + '</div><p>' + esc(p) + '</p>' + (rows.length ? '<div class="wgr">' + rows.map(([a, b, c]) => '<b>' + a + '</b><span>' + b + '</span><i>' + c + '</i>').join('') + '</div>' : '') + '</div></div>';
};
const plur2 = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
// 3.2: WHICH DESIGN. The picture is the real widget, drawn by the phone with today in it; a tap on a part of it changes what that part opens
const WDES = [['hill', 'The hill', 'Your day on the farm’s hill, and the next things under it.'], ['line', 'The line', 'The clock is the dot that says now, and the day hangs under it.'], ['dial', 'The dial', 'The day goes around the clock, with five buttons that say what they open.']];
const widgetsOn = () => { try { return JSON.parse(A?.widgetList?.() ?? '[]'); } catch { return []; } };
const widgetIt = (L = widgetsOn()) => L.find(x => x.id === S.wid) ?? L[0] ?? { id: 0, d: S.wdes ?? 'hill', w: 0, h: 0 };   // the one being changed; with none placed, the one to put there
const wdName = () => { const L = widgetsOn(), n = [...new Set(L.map(x => x.d))]; return n.length > 1 ? 'Different ones' : WDES.find(x => x[0] === (n[0] ?? S.wdes ?? 'hill'))?.[1] ?? 'The hill'; };
// the phone is handed what changed first (toWidget(0)), so the picture it draws has it
const wPics = new Map(), wReal = (d, w, h) => { toWidget(0); const k = [d, w, h, Math.floor(now() / 60000), sent.length, S.prefs.wsky, S.prefs.walarm, S.prefs.wopen, S.prefs.woff, wshutOf(), JSON.stringify(mailNow()).length].join('|'); if (!wPics.has(k)) { let o = {}; try { o = JSON.parse(A?.widgetPic?.(d, w, h) ?? '{}'); } catch { } wPics.set(k, o); if (wPics.size > 8) wPics.delete(wPics.keys().next().value); } return wPics.get(k); };
const WPART = { clock: ['What the time opens', 'wtapfor', { k: 'clock' }], date: ['What the date opens', 'wtapfor', { k: 'date' }], wx: ['What the weather opens', 'wtapfor', { k: 'wx' }], mail: ['The emails', 'mailset', null] };
const widgetShow = it => {
  const w = it.w >= 230 ? Math.min(480, it.w) : 374, h = it.w >= 230 && it.h >= 170 ? Math.min(it.h, 460) : 419, o = wReal(it.d, w, h); if (!o.pic) return widgetPic();
  const pc = (v, t) => f1(v / t * 100) + '%'; return '<div class="wgr1" style="aspect-ratio:' + w + '/' + h + '"><img src="' + o.pic + '" alt="' + esc('The widget now, as ' + (WDES.find(x => x[0] === it.d)?.[1] ?? '').toLowerCase()) + '">' + Object.entries(o.at ?? {}).map(([k, [x, y, a, b]]) => WPART[k] ? '<button class="wgh"' + U.act(WPART[k][1], WPART[k][2]) + ' aria-label="' + esc(WPART[k][0]) + '" style="left:' + pc(x, w) + ';top:' + pc(y, h) + ';width:' + pc(a, w) + ';height:' + pc(b, h) + '"></button>' : '').join('') + '</div>';
};
const wtapsView = () => {
  const L = widgetsOn(), none = noWidget() && !L.length, it = widgetIt(L), add = U.sec(none ? 'Or put it there yourself' : 'Adding it, or making it bigger', '<p class="para">Touch and hold an empty spot on your Home screen, then Widgets. Once it’s there, touch and hold it and drag its edges: taller, it lists the rest of the day, too.</p><p class="para">There’s also a small one for what’s next, one that picks for you, and a search bar.</p>'), size = x => (x.h >= 540 ? 'Tall' : x.w < 230 ? 'Small' : x.h < 108 ? 'One row' : x.h < 236 ? 'Short' : 'Large');
  return U.plain('The widget', '<div class="in" style="margin-top:26px">' + widgetShow(it) + '</div><div class="in opt" data-opt="wdesign" style="margin-top:22px">' + (L.length > 1 ? U.seg(L.map((x, i) => [String(x.id), size(x) + (L.filter(q => size(q) === size(x)).length > 1 ? ' ' + (i + 1) : '')]), String(it.id), 'wdone', { key: 'id', label: 'Which widget' }) + '<div style="height:14px"></div>' : '') + U.seg(WDES.map(([k, n]) => [k, n]), it.d, 'wdset', { key: 'd', label: 'Which design' }) + '<p class="s" style="margin-top:12px">' + (WDES.find(x => x[0] === it.d)?.[2] ?? '') + '</p>' + (none ? '<div style="margin-top:22px">' + U.gold('Put it on your Home screen', 'wdpin', null, { i: 'add' }) + '</div>' : '') + '</div>' +
    U.sec('On it', U.rows([optRow('mailset'), optRow('wshut'), optRow('walarm'), optRow('wopen'), optRow('woff', { h: esc(cap(hers())) + ' days off' }), optRow('wsky')], 'tight')) +
    U.sec('What a tap opens', U.rows([optRow('date', { h: 'The date', p: '' }), optRow('clock', { h: 'The time', p: '' }), optRow('wx', { h: 'The weather', p: '' }), optRow('gps', { h: 'Directions', p: '' })], 'tight') + '<p class="s" style="margin-top:14px">What’s next opens its own page, and the day’s line opens Our week. Tap something that’s open now twice for another.</p>') + add,
    { say: none ? U.B('It isn’t on your Home screen yet.') + ' Pick how it should look.' : 'Tap the time, the date, the weather or the emails on it to change that part.' });
};
const wtapForView = () => {
  const k = S.wspot, sp = WSPOT.find(x => x[0] === k) ?? WSPOT[0], t = wtapsNow(), cur0 = t[k]?.p ?? '', cur = { gps: 'com.google.android.apps.maps', mail: 'com.google.android.gm' }[k] === cur0 ? '' : cur0;
  let list = []; try { list = JSON.parse(A?.apps?.(k) ?? '[]'); } catch { }
  const opt = (p, title, sub, pic) => U.row(esc(title), esc(sub), { act: 'wtapset', d: { p, n: title }, pic, r: cur === p ? 'tick' : '', label: title + (cur === p ? ', picked' : '') }), own = i => '<span class="appl">' + ic(i) + '</span>', appPic = p => '<img class="appi" src="appicon/' + encodeURIComponent(p) + '.png" alt="" loading="lazy">';
  const usual = { gps: 'com.google.android.apps.maps', mail: 'com.google.android.gm' }[k], L0 = list.filter(a => a.p !== usual), fit = L0.filter(a => a.fit), rest = L0.filter(a => !a.fit), m = k === 'mail' ? mailNow() : null;
  return U.plain(esc(sp[6]), (m ? '<div class="in" style="margin-top:26px">' + U.row('On the widget, too', m.on ? 'Your newest emails, behind the shutter' : 'Picking the app alone doesn’t show them', { r: U.sw(!!m.on, 'mailon', null, 'Newest emails on the widget') }) + '</div>' : '') +
    '<div class="in" style="margin-top:26px">' + U.rows([opt('', sp[5], 'The usual', own(sp[2])), k === 'clock' ? opt('timer', 'Timer', 'The Clock app’s timers', own('clock')) : '', k === 'gps' || k === 'mail' ? '' : opt('app', 'This app', 'Family Events', own('sunset')), ...fit.map(a => opt(a.p, a.n, '', appPic(a.p)))], 'apps') + '</div>' +
    (rest.length ? U.sec('Every other app', S.wall ? U.rows(rest.map(a => opt(a.p, a.n, '', appPic(a.p))), 'apps') : '<p class="para">Pick any app on your phone. ' + U.a('Show them all', 'wtapall') + '</p>', String(rest.length)) : ''), {});
};
// 3.3: THE SHUTTER'S LOOK, his pick: what covers the emails on the widget. Shutter.java draws them; these are their likenesses, unlit
const WSHUT = [['frost', 'Frost', 'Frosted glass, with the sky of the hour behind it. New email lights it like a lamp inside.'], ['plain', 'Plain', 'Just the widget’s own color, with a soft glow for new email.'], ['curtain', 'Curtain', 'Drawn curtains. New email is light at the gap and round the edges.'], ['night', 'Night', 'Stars over the farm’s hill. New email lights the window.'], ['slats', 'Slats', 'The first one: slats, with light between them.']];
const wshutName = () => WSHUT.find(x => x[0] === wshutOf())[1];
const wshutPic = k => { const box = 'position:absolute;inset:0;width:100%;height:100%;';
  if (k === 'frost') { const w = skyNow(today()); return '<img class="pt" src="sky/' + skyFile(w.phase, w.kind) + '.webp" alt="" style="--z:1.4;--y:62%;filter:blur(5px) brightness(.6) saturate(.5)"><span style="' + box + 'background:rgba(34,62,98,.45);box-shadow:inset 0 0 14px rgba(228,238,255,.32)"></span>'; }
  if (k === 'plain') return '<span style="' + box + 'background:#0A1C29;box-shadow:inset 0 0 0 1px rgba(255,255,255,.17);border-radius:inherit"></span>';
  if (k === 'curtain') return '<span style="' + box + 'background:linear-gradient(180deg,rgba(0,0,0,.32),transparent 36%,transparent 70%,rgba(0,0,0,.22)),linear-gradient(90deg,#1c2e44,#26405c 9%,#1b2c41 17%,#25405f 27%,#1a2b40 37%,#23395a 45%,#0e1a28 50%,#23395a 55%,#1a2b40 63%,#25405f 73%,#1b2c41 83%,#26405c 91%,#1c2e44)"></span>';
  if (k === 'night') return '<svg viewBox="0 0 80 64" preserveAspectRatio="xMidYMid slice" style="' + box + 'background:linear-gradient(#0e1730,#1f2e4c)" aria-hidden="true"><g fill="#F5F6FB">' + [[9, 11, .9], [22, 25, .6], [37, 8, .7], [55, 17, .9], [70, 9, .6], [64, 29, .5], [15, 36, .5]].map(([x, y, r]) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" opacity=".8"/>').join('') + '</g><path d="M0 52Q40 30 80 52V64H0Z" fill="#0A1220"/><path d="M44 42.6V35l5-4.4 5 4.4v7.6Z" fill="#0A1220"/><path d="M0 52Q40 30 80 52" fill="none" stroke="rgba(255,255,255,.32)"/><rect x="49.6" y="36.4" width="2.6" height="2.6" fill="#28354d"/></svg>';
  return '<span style="' + box + 'background:linear-gradient(180deg,rgba(0,0,0,.28),transparent 25%,transparent 75%,rgba(0,0,0,.22)),repeating-linear-gradient(180deg,#6a819b 0 1px,#4a627c 1px 4px,#33475f 8px,#25364b 10.5px,#101a2a 10.5px 12.5px)"></span>'; };
PANELS.wshut = () => U.hd('The shutter’s look') + '<p class="s" style="margin:-8px 0 14px">It covers your emails on the widget. When something new comes, a warm light comes on behind it.</p>' + U.rows(WSHUT.map(([k, h, p]) => U.row(esc(h), esc(p), { act: 'wshutset', d: { v: k }, pic: wshutPic(k), r: wshutOf() === k ? 'check' : '', label: h + (wshutOf() === k ? ', picked' : '') })));
const WTAP_ACTS = {
  wshutp: () => openPnl('wshut'),
  wshutset: b => { const v = b.dataset.v, was = wshutOf(); if (!WSHUT.some(x => x[0] === v)) return; if (v === 'frost') delete S.prefs.wshut; else S.prefs.wshut = v; closePnl(); optKept('wshut'); if (v !== was) toast('The shutter is ' + WSHUT.find(x => x[0] === v)[1].toLowerCase() + ' now'); },
  wdone: b => { S.wid = +b.dataset.id; paintSheet(); }, wdset: b => { const d = b.dataset.d, L = widgetsOn(), it = widgetIt(L); S.wdes = d; store.set('wdes', d); try { A?.widgetDesign?.(L.length ? it.id : 0, d); } catch { } paintSheet(); if (L.length) toast('It’s ' + WDES.find(x => x[0] === d)[1].toLowerCase() + ' now'); },
  wdpin: () => { let ok = false; try { ok = A?.widgetPin?.(widgetIt().d) === true; } catch { } if (!ok) toast('This Home screen can’t be asked. Touch and hold an empty spot on it, then Widgets'); },
  wtaps: () => openPage('wtaps'), wtapfor: b => { S.wspot = b.dataset.k; S.wall = false; openPage('wtapfor'); }, wtapall: () => { S.wall = true; paintSheet(); },
  wtapset: b => {
    const sp = WSPOT.find(x => x[0] === S.wspot); if (!sp) return;
    const ok = A?.widgetTap?.(S.wspot, b.dataset.p) === true, k = sp[0], n = b.dataset.p ? (b.dataset.p === 'app' ? 'this app' : b.dataset.n) : sp[5];
    toast(ok ? (k === 'gps' ? 'Directions now open in ' : k === 'mail' ? 'Email now opens in ' : sp[1] + ' now opens ') + (b.dataset.p ? n : n.replace(/^Your/, 'your')) : 'Couldn’t change it: that app may be gone');
    if (ok) back();
  },
};

// PRIVACY: everything the app keeps, where each thing is, and how to clear it
const knowsView = () => {
  const kid = S.prefs.kid, paired = !!(P?.ready && P.paired()), kn = kidName(), nP = Object.keys(S.plans ?? {}).length, nR = Object.keys(S.history ?? {}).length, ph = Object.values(S.photos ?? {}).flat().length, gp = Object.keys(GEO).filter(k => GEO[k][0]).length, them = theirPhone(), tx = tixSaved(), m = WEB ? {} : mailNow(), added = Object.keys(S.mine).length + Object.keys(S.someday).length, K = (i, h, p) => ({ i, h, p });
  const L = [WEB ? null : K('smile', esc((kn || 'Your little one') + '’s details'), kid ? 'Locked with this phone’s own key. Never backed up or sent, not even to ' + esc(them) + '.' : 'Nothing yet. They’d be locked with this phone’s own key.'),
    WEB ? null : K('calendar', 'Your calendar', S.cal ? 'Read right here. Only “fits” or “doesn’t fit” is kept.' : 'Not connected.'),
    K('star', 'Plans, ratings and notes', cap(plur(nP, 'plan')) + ' and ' + plur(nR, 'rating') + '.' + (WEB || S.prefs.calput === false ? '' : ' Plans go in your calendar, too.') + (paired ? ' ' + cap(esc(theirName() || 'she')) + ' sees your plans.' : '')),
    WEB ? null : K('ticket', 'Tickets and photos', (tx || ph ? cap([tx ? plur(tx, 'ticket') : '', ph ? plur(ph, 'photo') : ''].filter(Boolean).join(' and ')) + ', sealed here' : 'None yet. They’d be sealed here') + ' and never backed up.'),
    WEB ? null : K('mail', 'Emails on the widget', !m.on ? 'Off, so nothing is read.' : 'Who, what about, and when. Never the email itself, and it’s never sent anywhere.' + (m.gmail?.in ? ' That’s all Gmail lets the app see, too.' : '')),
    WEB || locState() === 'none' ? null : K('pin', 'Where you are', locState() === 'granted' ? 'Looked at only during a planned outing, to ask how it went once you’ve left. It never leaves this phone.' : 'It doesn’t know. Location is off for this app.'),
    S.prefs.home ? K('home', 'Where home is', 'The part of town you picked, ' + esc(homeName()) + '. Never an address.') : null,
    added ? K('web', 'What you added from links', cap(plur(added, 'thing')) + (paired ? ', on both phones.' : ', kept on this phone.')) : null,
    WEB || !gp ? null : K('map', 'The map', cap(plur(gp, 'place')) + ' looked up, so the pins come up fast.'),
    K('today', 'Events and places', S.events.length + ' events, six weeks ahead' + (WEB ? '.' : ', read from the event sites every few hours. Nothing about you goes with it.')),
    K('users', esc(cap(them)), paired ? 'The events, your plans and what fits go to it, through a place only your two phones can open.' : 'Not linked. Nothing is shared until you link it.')].filter(Boolean);
  return U.plain('Privacy', '<div class="opt" data-opt="knows">' + U.line(endLast(L), 'margin-top:32px').replace('<ol class="th"', '<ol class="th nt"') + '</div>' + (WEB ? '' : U.sec('Clear', U.rows([optRow('forgetkid'), optRow('forgetmap'), optRow('wipe', { h: U.N('Everything') })]))), { say: U.B('It all stays on this phone,') + ' unless a line below says otherwise. There’s no account.' });
};
const tixSaved = () => { try { return Object.entries(S.tix ?? {}).reduce((n, [id, e]) => n + (id === 'bin' ? 0 : (e.L ?? []).length), 0); } catch { return 0; } };
PANELS.wipe = () => U.hd('Clear everything?') + '<p class="para" style="margin-top:-6px">Your plans, stars, ratings, notes and settings on this phone. ' + (S.calState === 'granted' ? 'Google Calendar keeps what’s already in it.' : 'The app closes, empty, as if just installed.') + '</p><p class="para" style="margin-top:12px">' + U.B('There’s no way to undo this.') + '</p><div class="foot">' + U.gold('Keep it all', 'pnlx') + U.btn('Clear it', 'forgetall', null, { c: 'n' }) + '</div>';
Object.assign(WTAP_ACTS, {
  knows: () => openPage('knows'), forgetask: () => openPnl('wipe'),
  forgetkid: () => { if (!S.prefs.kid) return; const n = kidName(); try { A?.vaultForget?.(); } catch { } vaultSeen = ''; delete S.prefs.kid; store.set('prefs', S.prefs); fresh(); paintSheet(); toast((n ? n + '’s details' : 'Those details') + ' are gone from this phone'); },
  forgetmap: () => { for (const k of Object.keys(GEO)) delete GEO[k]; geoSave(); paintSheet(); toast('The map’s places are forgotten'); },
  forgetall: () => { closePnl(); try { localStorage.clear(); } catch { } if (A?.forgetAll) A.forgetAll(); else location.reload(); },
});

// ARE THESE HER SHIFTS? the entries it thinks are hers, or the ones he picks. Used by the setup and by Settings
const entriesOf = key => { const f = D.shiftTest(key), t = today(), out = []; for (let d = t; d <= t + D.AHEAD; d++) for (const [a, b, h] of S.cal?.busy?.[d] ?? []) if (f({ title: h })) out.push({ d, a, b, h }); return out; };
const repeats = () => { const n = new Map(); for (const d in S.cal?.busy ?? {}) for (const [, , h] of S.cal.busy[d]) { const k = D.shiftKey(h); if (!k || k === 'Busy') continue; const o = n.get(k.toLowerCase()) ?? { k, n: 0, d: +d }; o.n++; o.d = Math.min(o.d, +d); n.set(k.toLowerCase(), o); } return [...n.values()].filter(o => o.n >= 2).sort((a, b) => b.n - a.n).slice(0, 12); };
const shiftGuessNow = () => S.cal?.guess ?? (S.cal ? repeats().filter(o => /\b(work|works|shift|shifts|on call|clinic|hospital|nights?)\b/i.test(o.k)).map(o => ({ key: o.k, title: o.k, n: o.n }))[0] ?? null : null);
const guessWho = () => { const g = shiftGuessNow(), p = String(g?.key ?? '').trim(), n = p.replace(/\s+(work|works|shifts?)$/i, '').trim(); return n && n !== p && n.length <= 24 ? n + '’s' : hers(); };
const hr1 = m => D.hm(m).replace(':00', '');
const shiftBody = () => {
  const g = shiftGuessNow(), L = S.shpick || !g ? [] : entriesOf(g.key).slice(0, 3), R = repeats();
  if (S.shpick || !g) return R.length ? '<div class="in" style="margin-top:28px">' + U.rows(R.map(o => U.row(esc(o.k), esc(cap(nw(o.n)) + ' times, next ' + (o.d === today() ? 'today' : shortDay(o.d))), { act: 'shiftset', d: { k: o.k } }))) + '</div>' : '<div class="in" style="margin-top:28px">' + U.note('Put them in your calendar with the same name each time, and the app finds them.') + '</div>';
  return U.line(endLast(L.map(o => ({ t: esc(o.d === today() ? 'Today' : wdShort(o.d)), t2: esc(D.sayDay(o.d, { month: 'short', day: 'numeric' })), i: 'brief', h: esc(o.h), p: o.b - o.a >= 1380 ? 'All day' : esc(hr1(o.a) + ' to ' + hr1(Math.min(1439, o.b))), c: 'work' }))), 'margin-top:28px') + '<div class="in" style="margin-top:28px">' + (R.length > 1 ? U.row('Something else', 'Pick the entries yourself', { act: 'shiftpick' }) : '') + '<div style="margin-top:22px">' + U.note('Her days show in tan, and plans work around them.') + '</div></div>';
};
const shiftTitle = () => (S.shpick || !shiftGuessNow() ? (repeats().length ? 'Which ones are ' + esc(herName() ? hers() : 'hers') + '?' : 'No shifts yet') : 'Are these ' + esc(guessWho()) + ' shifts?'), shiftSay = () => (S.shpick || !shiftGuessNow() ? (repeats().length ? 'These repeat on your calendar.' : 'Nothing on your calendar looks like work.') : 'They’re on your calendar, and they repeat.');
const shiftsView = () => { const g = shiftGuessNow(), pick = S.shpick || !g; return U.plain(shiftTitle(), shiftBody(), { say: shiftSay(), b: pick ? U.btn('Close', 'close', null, { c: 'w1' }) : U.btn('No', 'shiftno') + U.gold('Yes, those are hers', 'shiftyes', null, { i: 'check' }) }); };
const shiftSet = async k => { S.prefs.shift = k; store.set('prefs', S.prefs); S.shpick = false; await readCalendar(); fresh(); if (S.info === 'setup') WTAP_ACTS.sunext({ dataset: {} }); else if (S.info === 'shifts') back(); paint(); toast(cap(hers()) + ' work days are marked'); };
Object.assign(WTAP_ACTS, {
  shiftfind: () => { S.shpick = false; openPage('shifts'); }, shiftpick: () => { S.shpick = true; paintSheet(true); PANEL.scrollTop = 0; }, shiftset: b => shiftSet(b.dataset.k), shiftyes: () => { const g = shiftGuessNow(); if (g) shiftSet(g.key); },
  shiftno: () => { S.prefs.shift = ''; store.set('prefs', S.prefs); if (S.cal) S.cal.guess = null; if (S.info === 'setup') WTAP_ACTS.sunext({ dataset: {} }); else if (S.info === 'shifts') back(); paint(); toast('Settings can find them later'); },
});

// THE TWO-MINUTE SETUP: four questions, each skippable: the calendar, her shifts, the little one, the nap
const SU_STEPS = 4;
const setupDue = () => !WEB && !S.prefs.setup;
const napNow = () => S.su?.nap ?? NAP();
const napHill = () => { const [a, b] = napNow(), sky = skyNow(today()), W = gW(), H = 190, C = hillOf(H, 28, W), e = gE() - 22, x = m => gX(m) - e; return ground({ H, sag: 28, inner: paintedSky({ phase: 'day', kind: sky.phase === 'night' ? 'partly' : sky.kind, day: today(), H }), S: [[a, b, 'nap']], marks: [[(a + b) / 2, 'Nap', 'c', 'z', 9], [G7, D.hm(G7).replace(':00', ''), 'l'], [G19, 'Bed ' + hmB(BED()), 'r', 'z']], veil: 'pt' }) + '<div class="slide naph" style="left:' + e + 'px;right:' + e + 'px;top:' + f1(H - 36 - 22) + 'px"><input type="range" class="ra" min="' + G7 + '" max="' + G19 + '" step="15" value="' + a + '" aria-label="Nap starts" aria-valuetext="' + D.hm(a) + '"><input type="range" class="rb" min="' + G7 + '" max="' + G19 + '" step="15" value="' + b + '" aria-label="Nap ends" aria-valuetext="' + D.hm(b) + '">' + [['ea', a], ['eb', b]].map(([k, m]) => '<em class="' + k + '" style="left:' + f1(x(m)) + 'px;top:' + f1(C.y(gX(m)) - (H - 36 - 22) - 11) + 'px"></em>').join('') + '</div>'; };
const setupView = () => {
  const st = S.su?.step ?? 0, head = U.steps(SU_STEPS, st), P0 = (t, body, say, b) => U.plain(t, body, { say, icons: [], l: '', top: head, b }), skip = U.btn('Skip', 'sunext', { skip: 1 }), next = U.gold('Next', 'sunext');
  if (st === 0) {
    const on = !!S.cal, t = today(), up = []; if (on) for (let d = t; d <= t + 13 && up.length < 2; d++) for (const [a, b, h] of S.cal.busy?.[d] ?? []) if (up.length < 2 && b - a < 1380 && (d > t || b > clock()) && !(shiftGuessNow() && D.shiftTest(shiftGuessNow().key)({ title: h }))) up.push({ d, a, b, h });
    let nm = '', acct = ''; try { const c = JSON.parse(A?.calList?.() ?? '[]').find(c => c.on); nm = c?.name ?? ''; acct = c?.acct ?? ''; } catch { }
    return P0('What fits your day?', on ? '<div class="in" style="margin-top:28px">' + U.row(esc(nm || 'Your calendar'), esc(acct && acct !== nm ? acct : cap(plur(S.cal.n, 'entry', 'entries')) + ' in six weeks'), { i: 'calendar', r: '', v: 'Connected', vc: 'y' }) + '</div>' + (up.length ? '<div style="margin-top:26px">' + U.line(endLast(up.map((o, i) => ({ t: esc(o.d === t ? 'Today' : wdShort(o.d)), t2: esc(hr1(o.a)), i: 'calendar', h: esc(o.h), p: i && o.b < 1020 ? 'So ' + (o.d === t ? 'today' : esc(wdLong(o.d))) + '’s open after ' + esc(hr1(o.b).replace(/^12 PM$/, 'noon')) + '.' : 'So nothing’s suggested then.' })))) + '</div>' : '') + '<div class="in" style="margin-top:28px">' + U.note('It reads it on this phone. Only “fits” or “doesn’t fit” is kept, and nothing is sent.', 'lock') + '</div>'
      : '<div class="in" style="margin-top:28px">' + U.note('It reads it on this phone. Only “fits” or “doesn’t fit” is kept, and nothing is sent.', 'lock') + '</div>', 'The app reads your phone’s calendar to work around your plans.', on ? skip + next : skip + U.gold(S.calState === 'blocked' ? 'Open app settings' : 'Connect it', 'askcal', null, { i: 'calendar' }));
  }
  if (st === 1) {
    if (S.prefs.shift) return P0(esc(cap(hers())) + ' work days are marked', '<div class="in" style="margin-top:28px">' + U.rows([U.row('See them', cap(plur(Object.keys(S.cal?.work ?? {}).length, 'day')) + ' in the next six weeks', { act: 'works' })]) + '</div>', 'Plans work around them.', skip + next);
    if (!S.cal) return P0('When does ' + esc(herName() || 'she') + ' work?', '<div class="in" style="margin-top:28px">' + U.note('Without your calendar, every day counts as open for all of you.') + '</div>', 'With your calendar, the app finds her shifts in it.', skip + U.gold('Connect it', 'askcal', null, { i: 'calendar' }));
    const pick = S.shpick || !shiftGuessNow(); return P0(shiftTitle(), shiftBody(), shiftSay(), pick ? U.btn(repeats().length ? 'None of these' : 'Next', 'shiftno', null, { c: 'full' }) : U.btn('No', 'shiftno') + U.gold('Yes, those are hers', 'shiftyes', null, { i: 'check' }));
  }
  if (st === 2) return P0('Who’s the little one?', '<div class="in" style="margin-top:24px">' + kidForm() + '<div style="margin-top:28px">' + kidLock() + '</div></div>', 'So the app knows what fits, and what’s too much.', skip + next);
  const [a, b] = napNow();
  return P0('When’s the nap?', '<div class="naps" style="position:relative;margin-top:26px">' + napHill() + '</div><div class="in" style="margin-top:14px"><div class="napt"><input id="su-nap0" type="time" step="900" value="' + hhmm(a) + '" aria-label="Nap starts"><span>to</span><input id="su-nap1" type="time" step="900" value="' + hhmm(b) + '" aria-label="Nap ends"></div><p class="s" style="margin-top:4px">Drag either end, or tap a time to type it.</p><div style="margin-top:22px">' + U.inp('Bedtime', '<input id="su-bed" type="time" step="900" value="' + hhmm(BED()) + '">') + '</div></div>', 'Picks, plans and leaving times all work around it.', U.btn('Back', 'suback') + U.gold('All set', 'sudone', null, { i: 'check' }));
};
if (!BG) document.addEventListener('input', e => {
  const el = e.target, box = el.closest?.('.naps') ?? (/^su-nap[01]$/.test(el.id ?? '') ? PANEL.querySelector('.naps') : null); if (!box) return;
  const A0 = box.querySelector('.ra'), B0 = box.querySelector('.rb'); let a = +A0.value, b = +B0.value;
  if (el.type === 'time') { a = timeIn('su-nap0') ?? a; b = timeIn('su-nap1') ?? b; if (b - a < 30 || a < G7 || b > G19) return; A0.value = a; B0.value = b; }
  else { if (b - a < 30) { if (el === A0) a = b - 30; else b = a + 30; A0.value = a; B0.value = b; } if (b - a > 240) { if (el === A0) b = a + 240; else a = b - 240; A0.value = a; B0.value = b; } const i = $('#su-nap0'), j = $('#su-nap1'); if (i) i.value = hhmm(a); if (j) j.value = hhmm(b); }
  S.su = { ...(S.su ?? { step: 3 }), nap: [a, b] };   // only the drawing changes under the finger, so the drag goes on
  const tmp = document.createElement('div'); tmp.innerHTML = napHill(); const o = box.querySelector('.gr'), n = tmp.querySelector('.gr'); o.querySelector('svg').replaceWith(n.querySelector('svg')); o.querySelectorAll('.gm').forEach(x => x.remove()); n.querySelectorAll('.gm').forEach(x => o.append(x));
  for (const k of ['ea', 'eb']) { const p = box.querySelector('.' + k), q = tmp.querySelector('.' + k); p.style.left = q.style.left; p.style.top = q.style.top; }
});
Object.assign(WTAP_ACTS, {
  setup: () => { S.su = { step: 0 }; S.kd = null; S.shpick = false; openPage('setup'); },
  setuplater: () => { S.prefs.setup = 'later'; store.set('prefs', S.prefs); paint(); toast('It’s in Settings when you want it'); },
  sunext: b => { const st = S.su?.step ?? 0; if (st === 2 && !b?.dataset?.skip) kidRead(); S.su = { step: Math.min(SU_STEPS - 1, st + 1) }; S.shpick = false; paintSheet(true); PANEL.scrollTop = 0; },
  suback: () => { S.su = { step: Math.max(0, (S.su?.step ?? 0) - 1) }; paintSheet(true); PANEL.scrollTop = 0; },
  sudone: () => { kidRead(); S.su = null; S.prefs.setup = 'done'; store.set('prefs', S.prefs); closeSheet(); paint(); toWidget(); toast('All set. It fits your days now'); },
});
