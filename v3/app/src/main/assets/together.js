'use strict';
// Lexington Family Events 2.0: Pairing, and asking each other about an event.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (core.js first, shell.js last).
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
const askBox = r => {
  if (!P?.ready || !P.paired()) return '';
  const a = askOf(r.id), me = P.me().id, n = esc(askName() || 'them'), id = esc(r.id), cal = '<button class="btn gold sm" data-act="addcal" data-id="' + id + '">' + ic('calplus') + 'Add to calendar</button>';
  const said = (who, x) => x.state === 'yes' ? '<div class="big-line ok">' + ic('check') + '<b>' + who + ' said yes</b></div>' : x.state === 'no' ? '<div class="big-line no">' + ic('x') + '<b>' + who + ' said no</b></div>'
    : '<div class="big-line">' + ic('chat') + '<b>' + who + ' wrote</b></div><p class="askquote">“' + esc(x.reply) + '”</p>';
  let h = '<div class="box askbox" id="askbox">';
  if (!a) h += '<h3>Want to go?</h3><p>Ask ' + n + '. It shows up in ' + (n === 'them' ? 'their' : n + '’s') + ' app, to answer Yes, No or with a message.</p><div class="row"><button class="btn gold" data-act="ask" data-id="' + id + '">' + ic('chat') + 'Ask ' + n + '</button></div>';
  else if (a.by === me) {
    const who = esc(a.rname || askName() || 'They');
    h += '<h3>You asked ' + n + '</h3>' + (a.state === 'asked' ? '<div class="big-line">' + ic('clock') + '<b>Waiting for an answer</b></div><p>Asked ' + agoWords(a.at) + '.</p><div class="row"><button class="linkbtn" data-act="adrop" data-id="' + id + '">Take it back</button></div>'
      : said(who, a) + '<div class="row">' + (a.state === 'yes' ? cal : '') + '<button class="linkbtn" data-act="ask" data-id="' + id + '">Ask again</button></div>');
  } else {
    const who = esc(a.name || askName() || 'They'), open = a.state === 'asked' || S.askEdit === r.id;
    h += '<h3>' + who + ' asks</h3>' + (open ? '<div class="big-line">' + ic('chat') + '<b>Want to go?</b></div><p>Asked ' + agoWords(a.at) + '.</p>' +
      (S.askMsg === r.id ? '<div class="askmsg"><input id="askmsg" data-id="' + id + '" type="text" maxlength="300" placeholder="Write a message" enterkeyhint="send"><button class="btn gold sm" data-act="asend" data-id="' + id + '">' + ic('send') + 'Send</button></div>'
        : '<div class="row askbtns"><button class="btn gold" data-act="ayes" data-id="' + id + '">' + ic('check') + 'Yes</button><button class="btn glass" data-act="ano" data-id="' + id + '">' + ic('x') + 'No</button><button class="btn glass" data-act="amsg" data-id="' + id + '">' + ic('chat') + 'Message</button></div>')
      : said('You', a).replace('You wrote', 'You wrote back') + '<div class="row">' + (a.state === 'yes' ? cal : '') + '<button class="linkbtn" data-act="achange" data-id="' + id + '">Change your answer</button></div>');
  }
  return h + '</div>';
};
// what needs this phone: an ask from the other one, not answered yet, or an answer to this phone's ask, not seen yet
const asksAll = () => { if (!P?.ready || !P.paired()) return []; const t = today(); return Object.values(S.asks ?? {}).filter(a => a?.ev && a.ev.day >= t).sort((x, y) => Math.max(y.rat || 0, y.at || 0) - Math.max(x.rat || 0, x.at || 0)); };
const askNew = a => { const me = P.me().id; return a.by !== me ? a.state === 'asked' : a.state !== 'asked' && (a.seen?.[me] ?? 0) < (a.rat ?? 0); };
const askRow = a => {
  const me = P.me().id, q = a.by !== me, n = q ? a.name || askName() || 'They' : a.rname || askName() || 'They';
  const what = q ? (a.state === 'asked' ? n + ' asks: want to go?' : 'You said ' + (a.state === 'said' ? '“' + a.reply + '”' : a.state)) : a.state === 'asked' ? 'You asked ' + (askName() || 'them') + ': waiting' : a.state === 'said' ? n + ': “' + a.reply + '”' : n + ' said ' + a.state;
  return '<button class="askrow ' + (q && a.state === 'asked' ? 'q' : a.state) + (askNew(a) ? ' new' : '') + '" data-act="open" data-id="' + esc(a.ev.id) + '">' + ic(a.state === 'yes' ? 'check' : a.state === 'no' ? 'x' : a.state === 'asked' && !q ? 'clock' : 'chat') +
    '<span><b>' + esc(a.ev.title) + '</b><i>' + esc(what) + ' · ' + esc(shortDay(a.ev.day)) + '</i></span>' + ic('right') + '</button>';
};
const asksCard = () => { const L = asksAll().filter(askNew); return L.length ? '<div class="asks"><div class="asks-h">' + ic('chat') + '<b>Asks</b><span class="n">' + L.length + '</span></div>' + L.slice(0, 5).map(askRow).join('') + '</div>' : ''; };
const askSeen = id => { const a = askOf(id); if (a && askNew(a) && a.by === P.me().id) P.seen(id).catch(() => { }); };
const tidyAsks = () => { const t = today(), me = P.me().id; for (const a of Object.values(S.asks ?? {})) if (a?.by === me && a.ev && a.ev.day < t) P.drop(a.ev.id).catch(() => { }); };
const askRedraw = () => {   // the open event's box (not while a message is being written), or Today and Saved
  if (S.open) { const b = $('#askbox'), r = find(S.open); if (b && r && !(S.askMsg === S.open && document.activeElement?.id === 'askmsg')) b.outerHTML = askBox(r);
    else if (!b && r && (!!askOf(S.open) === !!$('.ev-row [data-act=ask]'))) paintSheet();   // 2.4: since 2.1 the box shows only once asked: an ask made or taken back redraws the page
    if (S.open) askSeen(S.open); }
  else if (!S.info && !S.idea && (S.tab === 'today' || S.tab === 'plan')) paint();
};
const planYeses = () => { if (WEB) return; const t = today(); for (const a of Object.values(S.asks ?? {})) if (a?.state === 'yes' && a.ev?.id && a.ev.day >= t && !S.plans[planIdOf('ev', a.ev.id, a.ev.day)]) addPlan(planOfEvent(a.ev)); };   // a yes is a plan
const answer = async (id, state, text = '') => { S.askEdit = null; S.askMsg = null; try { await P.answer(id, state, text); toast(state === 'yes' ? 'You said yes' : state === 'no' ? 'You said no' : 'Sent'); } catch (e) { toast('Couldn’t send (' + e.message + ')'); } };
const watchAsks = async () => {
  if (asksOff || !P?.ready || !P.paired()) return;
  try { asksOff = await P.asks(m => { S.asks = m; tidyAsks(); planYeses(); askRedraw(); }); } catch (e) { console.log('asks: ' + e.message); }
};
const pairBox = () => {
  if (!P) return '';
  if (!P.ready) return '<div class="box"><h3>Pair phones</h3><p style="margin-top:0">Link this phone with your partner’s, to ask each other about events. It turns on with the next setup step.</p></div>';
  const them = others().map(m => (m.name || 'Someone') + '’s ' + (m.kind === 'web' ? 'iPhone' : 'phone'));
  return '<div class="box pairbox"><h3>Pair phones</h3><p style="margin-top:0">' + (P.paired() && them.length ? ic('check') + ' Paired with ' + esc(them.join(' and ')) + '.' : 'Link this phone with your partner’s' + (WEB ? '' : ', so their app shows these events and what fits the family') + '. Then you can ask each other about events.') + '</p>' +
    '<label class="field"><span>Your first name</span><input id="pairname" type="text" autocomplete="given-name" maxlength="30" value="' + esc(P.name()) + '" placeholder="So the other phone knows who’s asking"></label>' +
    '<div class="row"><button class="btn gold" data-act="pairshow">' + ic('qr') + 'Show my code</button><button class="btn glass" data-act="pairscan">' + ic('camera') + 'Scan a code</button></div>' +
    (P.paired() ? '<div class="row"><button class="linkbtn" data-act="unpair">Unpair this phone</button></div>' : '') + '</div>';
};
const pairView = mode => '<div class="info-top"><button class="round" data-act="close" aria-label="Back">' + ic('left') + '</button><h1>' + (mode === 'show' ? 'Your pairing code' : 'Scan their code') + '</h1></div><div class="info-body pairing">' +
  (mode === 'show'
    ? '<div class="qrbox" role="img" aria-label="Pairing code">' + P.svg(P.code()) + '</div><p class="center">On the other phone: <b>About → Pair phones → Scan a code</b>, then point it at this code.</p>'
    : '<div class="scanbox"><video id="pairvideo" playsinline muted></video><i class="scanframe"></i></div><p class="center">Point the camera at the code on the other phone: <b>About → Pair phones → Show my code</b>.</p>') +
  '<p class="center quietline" id="pairwait" role="status">' + (mode === 'show' ? 'Waiting for the other phone…' : 'Starting the camera…') + '</p></div>';
const pairSay = t => { const w = $('#pairwait'); if (w) w.textContent = t; };
const paired = () => { watchMembers(); watchAsks(); watchPlans(); if (WEB) startFeed(); else { sharedJ = ''; share(); } };
const openPair = async mode => {
  if (!P?.ready) return;
  const n = ($('#pairname')?.value ?? P.name()).trim();
  if (!n) { toast('Add your first name first'); $('#pairname')?.focus(); return; }
  P.name(n);
  remember(); S.info = 'pair'; S.open = null; S.idea = null; SHEET.hidden = false; document.documentElement.classList.add('locked');
  PANEL.innerHTML = pairView(mode); PANEL.scrollTop = 0;
  const kind = WEB ? 'web' : 'android';
  const done = who => { pairSay('Paired' + (who ? ' with ' + who : '') + '.'); toast('Paired'); paired(); setTimeout(() => { if (S.info === 'pair') back(); }, 1500); };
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
        pairSay('Pairing…');
        try { await P.hello(kind); memberOff?.(); memberOff = null; done(''); } catch (e) { pairSay('Couldn’t reach the shared place (' + e.message + ').'); }
      });
      pairSay('Looking for the code…');
    } catch (e) { pairSay(e && e.name === 'NotAllowedError' ? 'The camera is blocked for this app. Allow it in the phone’s settings, then try again.' : 'The camera didn’t start (' + (e?.message || e) + ').'); }
  }
};

