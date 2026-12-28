'use strict';
// Lexington Family Events 3.0: linking the two phones, and asking each other about an event.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).
// PAIRING, the same in both apps: show this phone's code, or scan the other's, with the camera inside the app
let memberOff = null, memberHook = null;
const watchMembers = async hook => {
  memberHook = hook ?? null;
  if (memberOff || !P?.ready || !P.paired()) return;
  try { memberOff = await P.members(m => { S.members = m; memberHook?.(m); askRedraw(); }); } catch (e) { console.log('members: ' + e.message); }
};
const others = () => Object.entries(S.members ?? {}).filter(([id]) => id !== P.me().id).map(([, m]) => m);

// ASKING EACH OTHER about an event, both apps, once paired: Yes, No or a message back. One ask per event, either way; live both ways
let asksOff = null;
const askName = () => (P ? others()[0]?.name : '') || partner() || '';
const askOf = id => (P && S.asks ? S.asks[P.safe(id)] ?? null : null);
const agoWords = ms => { const m = Math.round((now() - (ms || 0)) / 60000); return m < 1 ? 'just now' : m < 60 ? plur(m, 'minute') + ' ago' : m < 90 ? 'an hour ago' : m < 1440 ? plur(Math.round(m / 60), 'hour') + ' ago' : m < 2880 ? 'yesterday' : plur(Math.round(m / 1440), 'day') + ' ago'; };
// what needs this phone: an ask from the other one, not answered yet, or an answer to this phone's ask, not seen yet
const asksAll = () => { if (!P?.ready || !P.paired()) return []; const t = today(); return Object.values(S.asks ?? {}).filter(a => a?.ev && a.ev.day >= t).sort((x, y) => Math.max(y.rat || 0, y.at || 0) - Math.max(x.rat || 0, x.at || 0)); };
const askNew = a => { const me = P.me().id; return a.by !== me ? a.state === 'asked' : a.state !== 'asked' && (a.seen?.[me] ?? 0) < (a.rat ?? 0); };
// one ask on the week's line: whose turn it is, and what was said
const askLineOf = a => {
  const mineQ = a.by === P.me().id, nm = mineQ ? a.rname || askName() || 'They' : a.name || askName() || 'They', id = a.ev.id, r = a.ev, x = !mineQ && a.state === 'asked', ago = agoWords(a.state === 'asked' ? a.at : a.rat || a.at);
  const p = x ? esc(nm + ' asks: want to go?') : !mineQ ? (a.state === 'yes' ? U.Y('You said yes.') : a.state === 'no' ? 'You said no.' : 'You wrote “' + esc(a.reply) + '”.') + ' ' + U.a('Change your answer', 'achange', { id }) : a.state === 'asked' ? 'Waiting for ' + esc(nm) + '. You asked ' + esc(ago) + '. ' + U.a('Take it back', 'adrop', { id }) : (a.state === 'yes' ? U.Y(nm + ' said yes.') : a.state === 'no' ? esc(nm) + ' said no.' : '“' + esc(a.reply) + '”') + ' ' + (a.state === 'yes' ? '' : U.a('Ask again', 'ask', { id }));
  return { t: esc(dayTag(r.day)), t2: r.start >= 0 ? esc(D.hm(r.start)) : '', i: x || (mineQ && a.state !== 'asked') ? '<b class="who">' + esc(nm.charAt(0).toUpperCase()) + '</b>' : a.state === 'asked' ? 'clock' : a.state === 'yes' ? 'check' : 'chat', h: esc(r.title), p, open: ['open', { id }], label: r.title + ', ' + shortDay(r.day), x: x ? '<div class="acts">' + U.sm('Yes', 'ayes', { id }, { i: 'check' }) + U.sm('No', 'ano', { id }) + U.sm('Write back', 'writeback', { id }) + '</div>' : '' };
};
const askSeen = id => { const a = askOf(id); if (a && askNew(a) && a.by === P.me().id) P.seen(id).catch(() => { }); };
const tidyAsks = () => { const t = today(), me = P.me().id; for (const a of Object.values(S.asks ?? {})) if (a?.by === me && a.ev && a.ev.day < t) P.drop(a.ev.id).catch(() => { }); };
const askRedraw = () => { if (S.open) askSeen(S.open); if (S.pnl?.k === 'write') return; if (S.open || S.info) paintSheet(); if (S.tab === 'today' || S.tab === 'plan') paint(); };   // not while a message is being written
// a yes is a plan, once: each yes is kept by its plan when it makes one (or finds one made), so a plan he takes off (Not going, or
// swapped for Plan B) isn't put back by the same yes the next time the asks come in. A yes given again makes it again (3.7: but never
// over his Not going: that one comes back only by his own Going)
S.yeses = store.get('yeses', {});   // plan id → [its day, when the yes was given], gone once the day has passed
const planYeses = () => {
  if (WEB) return; const t = today(); let ch = false;
  for (const a of Object.values(S.asks ?? {})) {
    if (a?.state !== 'yes' || !a.ev?.id || a.ev.day < t) continue;
    const id = planIdOf('ev', a.ev.id, a.ev.day), at = a.rat ?? 0; if (S.yeses[id]?.[1] === at) continue;
    if (!S.plans[id] && !offOf(id)) addPlan(planOfEvent(a.ev));
    S.yeses[id] = [a.ev.day, at]; ch = true;
  }
  if (ch) { for (const [id, y] of Object.entries(S.yeses)) if (!(y?.[0] >= t)) delete S.yeses[id]; store.set('yeses', S.yeses); }
};
const answer = async (id, state, text = '') => { S.askEdit = null; S.askMsg = null; try { await P.answer(id, state, text); toast(state === 'yes' ? 'You said yes' : state === 'no' ? 'You said no' : 'Sent'); } catch (e) { toast('Couldn’t send (' + e.message + ')'); } };
const watchAsks = async () => {
  if (asksOff || !P?.ready || !P.paired()) return;
  try { asksOff = await P.asks(m => { S.asks = m; tidyAsks(); planYeses(); askRedraw(); }); } catch (e) { console.log('asks: ' + e.message); }
};
// LINKING THE PHONES: what it's for, what's shared, and how; and once linked, what goes where and the way out
const theirName = () => askName() || herName() || '', theirPhone = () => (theirName() ? theirName() + '’s phone' : WEB ? 'his phone' : 'her phone');
const pairsView = () => {
  if (!P?.ready) return U.plain('Link the phones', '<div class="in" style="margin-top:24px"><p class="para">Once they’re linked, you can ask each other about an event, see who’s got what, and your plans show up on both.</p><p class="para">It needs a one-time setup outside the app first. Nothing else waits for it.</p></div>', {});
  const them = others(), nm = theirName(), she = WEB ? 'He' : 'She', kid = !WEB && kidName();
  if (P.paired() && them.length) {
    const m = them[0], never = WEB ? 'From his calendar, only your work hours and whether each event fits, never what it says.' : U.B('Never ' + (kid ? esc(kid) + '’s' : 'your little one’s') + ' details,') + ' and never what your calendars say.', drop = S.unpair;
    return U.plain('You’re linked', U.line([{ i: 'check', h: U.Y(esc((m.name || 'Someone') + '’s ' + (m.kind === 'web' ? 'iPhone' : 'phone') + ' answered')), p: m.at > 0 ? 'It joined ' + esc(agoWords(m.at)) + '.' : '' }, { i: 'chat', h: 'Ask ' + (WEB ? 'him' : 'her') + ' about an event', p: WEB ? 'From its page.' : 'From its page, with the arrow by Plan it.' }, { i: 'smile', h: 'Say who’s got it', p: 'So the other one can let it go.' }, { i: 'web', h: 'Add from a link', p: 'It shows up on both phones.', c: 'end' }], 'margin-top:32px').replace('<ol class="th"', '<ol class="th nt"') +
      U.sec('What ' + (WEB ? 'comes from his phone' : 'her phone gets'), '<p class="para">' + (WEB ? 'The events, his plans, and what fits the family. ' : 'The events, your plans and answers, who’s got it, links you add, whether each event fits, and her work hours. ') + never + '</p>') +
      '<div class="in" style="margin-top:32px">' + U.inp('Your first name', '<input id="pairname" type="text" autocomplete="given-name" maxlength="30" value="' + esc(P.name()) + '">') + '<div style="height:18px"></div>' + U.rows([U.row('Link another phone', 'A new one, or this one again', { act: 'pairshow', r: 'qr' }), U.row(U.N(drop ? 'Tap again to stop sharing' : 'Stop sharing'), 'This phone stops sharing. Ask ' + esc(nm || (WEB ? 'him' : 'her')) + ' to tap Stop sharing on ' + (WEB ? 'his' : 'hers') + ', too', { act: 'unpair' })]) + '</div>', { say: 'Plans and answers show up on both phones.', b: U.gold('Done', 'pairdone', null, { i: 'check' }) });
  }
  return U.plain('Link ' + esc(nm ? nm + '’s phone' : 'your two phones'), '<div class="in" style="margin-top:26px">' + U.inp('Your first name', '<input id="pairname" type="text" autocomplete="given-name" maxlength="30" value="' + esc(P.name()) + '" placeholder="So they know who’s asking">') + '</div>' +
    U.sec('What’s shared', '<p class="para">' + (WEB ? 'The events, what fits the family, plans, answers, and links you add. From his calendar, only your work hours and what fits, never what it says.' : 'Picks, plans, answers, who’s got it, links you add, and her work hours. ' + U.B('Never ' + (kid ? esc(kid) + '’s' : 'your little one’s') + ' details,') + ' and never what your calendars say.') + '</p>') +
    U.head('How it works') + U.line([{ t: '1', i: 'qr', h: 'One phone shows its code', p: 'Point the other one’s camera at it, from this same page.' }, { t: '2', i: 'phone', h: 'That’s it', p: she + ' sees the events here, and you can both see who’s got what.' }, { t: '3', i: 'chat', h: 'Ask away', p: 'Yes, no or a message, on both phones.', c: 'end' }]),
    { say: 'Ask each other in the app, instead of a text that gets lost.', b: U.btn('Scan ' + (WEB ? 'his' : 'hers'), 'pairscan', null, { i: 'camera' }) + U.gold('Show my code', 'pairshow', null, { i: 'qr' }) });
};
const pairView = mode => (mode === 'show'
  ? U.plain('Show this to ' + esc(theirName() || (WEB ? 'him' : 'her')), '<div class="in" style="margin-top:26px"><div class="qrc" role="img" aria-label="Pairing code">' + P.svg(P.code()) + '</div><p class="s" id="pairwait" role="status" style="text-align:center;margin-top:18px">Waiting for the other phone…</p></div><div class="in" style="margin-top:28px">' + U.note('On the other phone: Settings, then Add, then Scan. It’s a key only your two phones know, so don’t send a picture of it.', 'lock') + '</div>', { icons: [], b: U.btn('Close', 'close', null, { c: 'w1' }) })
  : '<div class="pg scanp" data-h="250" data-c=".02"><video id="pairvideo" playsinline muted></video><i class="scanframe"></i>' + U.top([], { l: 'x' }) + '<div class="in" style="padding-top:116px"><h1>Point it at ' + (WEB ? 'his' : 'her') + ' code</h1><p class="say" style="margin-top:8px">It’s on ' + esc(theirPhone()) + ': Settings, then Add, then Show my code.</p></div><p id="pairwait" role="status">Starting the camera…</p></div>');
const pairSay = t => { const w = $('#pairwait'); if (w) w.textContent = t; };
const paired = () => { watchMembers(); watchAsks(); watchPlans(); if (WEB) startFeed(); else { sharedJ = ''; share(); } };
// everything that listens to the shared place, or was sent there, forgotten: for a new key from a scan (and Stop sharing does the same)
const pairReset = () => { memberOff?.(); memberOff = null; S.members = {}; asksOff?.(); asksOff = null; S.asks = {}; plansOff?.(); plansOff = null; sentPlans = {}; S.rplans = null; if (WEB) { feedOff?.(); feedOff = null; } else sharedJ = ''; };
const openPair = async mode => {
  if (!P?.ready) return;
  const n = ($('#pairname')?.value ?? P.name()).trim();
  if (!n) { toast('Add your first name first'); $('#pairname')?.focus(); return; }
  P.name(n);
  P.stop?.(); if (S.info !== 'pair') remember(); S.info = 'pair'; S.open = null; S.idea = null; SHEET.hidden = false; document.documentElement.classList.add('locked');
  PANEL.innerHTML = pairView(mode); PANEL.scrollTop = 0; tint(SHEET); deep();
  const kind = WEB ? 'web' : 'android';
  const done = who => { pairSay('Linked' + (who ? ' with ' + who : '') + '.'); toast('Linked'); paired(); setTimeout(() => { if (S.info === 'pair') { back(); if (S.info === 'pairs') paintSheet(); } }, 1500); };
  if (mode === 'show') {
    try {
      await P.hello(kind);
      let seen = null;   // who was there when the code went up; a new hello (by id, so the same phone pairing again counts) is the other phone
      const look = m => {
        const list = Object.entries(m).filter(([id]) => id !== P.me().id);
        if (!seen) { seen = new Map(list.map(([id, x]) => [id, x.at])); return; }
        const hit = list.find(([id, x]) => !seen.has(id) || seen.get(id) !== x.at);
        if (hit && S.info === 'pair') { memberHook = null; done(hit[1].name); }
      };
      if (memberOff) { look(S.members ?? {}); memberHook = look; } else await watchMembers(look);
    } catch (e) { pairSay('Couldn’t reach the shared place (' + e.message + ').'); }
  } else {
    try {
      await P.scan($('#pairvideo'), async code => {
        if (!P.join(code)) { pairSay('That isn’t a pairing code from this app.'); return; }
        pairReset();   // a new key: nothing stays listening to, or counted as sent to, the old one
        pairSay('Pairing…');
        try { await P.hello(kind); done(''); } catch (e) { pairSay('Couldn’t reach the shared place (' + e.message + ').'); }
      });
      pairSay('Looking for the code…');
    } catch (e) { pairSay(e && e.name === 'NotAllowedError' ? 'The camera is blocked for this app. Allow it in the phone’s settings, then try again.' : 'The camera didn’t start (' + (e?.message || e) + ').'); }
  }
};

