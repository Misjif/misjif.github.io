'use strict';
// Lexington Family Events 3.0: the pieces every page is built from, and which painting goes with what. The rules are in v3/DESIGN.md.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).
// These take ready-made HTML: whoever calls them escapes what came from outside (esc). Labels and data are escaped here.

// ---------- THE PAINTINGS (tools/paint/art.py): which one, its hue and how strong it is, and the part of it that must stay in view ----------
// [hue, strength, what to look at across and down it (%), how much of a small picture it may fill]
const ART = {
  storytime: [262, .040, 58, 62, 1.12], shows: [324, .055, 56, 60, 1.18], holiday: [205, .040, 32, 52, 1.12], make: [245, .036, 50, 74, 1.2], moving: [215, .042, 54, 58, 1.35], family: [340, .042, 60, 44, 1.15],
  sled: [237, .045, 53, 72, 1.4], drive: [285, .060, 50, 46, 1.05], museum: [200, .038, 56, 70, 1.25], train: [352, .034, 60, 72, 1.2], party: [292, .062, 38, 38, 1.15], horse: [225, .036, 44, 66, 1.3],
  nature: [178, .040, 56, 72, 1.2], trip: [278, .044, 56, 76, 1.3], shop: [276, .050, 50, 70, 1.2], play: [356, .044, 52, 62, 1.2], park: [238, .042, 48, 68, 1.2],
  day: [240, .042], dawn: [294, .045], dusk: [294, .045], night: [272, .050], snow: [243, .050], rain: [228, .050], cloud: [262, .034], page: [250, .040],
};
const PARTYWORDS = /\b(party|birthday|celebrat|noon year|new year|balloon|bash|anniversary|jubilee)/i, TRAINWORDS = /\b(model )?(train|railroad|railway|choo)/i, LIGHTWORDS = /\blights?\b|luminar|glow/i, SNOWWORDS = /\bsled|\bsnow(?!\s*(queen|white|flake|globe|man|ball))|\bski\b|\bice skat|winter (hike|walk|fest)/i, MUSEWORDS = /museum|planetarium|explorium|gallery|exhibit|\bhistory\b/i, WOODS = /\bhik(e|es|ing)\b|\btrails?\b|nature|raven run|arboretum|mcconnell springs|birding|forest|woods/i, HORSEWORDS = /\bhorses?\b|\bpony|ponies|keeneland|equine|\bderby\b/i;
const artOf = r => {
  const t = (r.title ?? '') + ' ' + (r.place ?? '');
  if (r.stops?.length) return LIGHTWORDS.test(r.title ?? '') ? 'drive' : 'trip';   // a route you added: a drive with stops
  if (r.deal) return 'shop'; if (r.drive || D.driveThru(r)) return 'drive'; if (HORSEWORDS.test((r.title ?? '').replace(/horse park/i, ''))) return 'horse'; if (TRAINWORDS.test(r.title ?? '')) return 'train';
  if (r.kind === 2) return LIGHTWORDS.test(r.title) ? 'drive' : PARTYWORDS.test(r.title) ? 'party' : 'holiday';
  if (r.kind === 4) return SNOWWORDS.test(r.title) || (/\bskat/i.test(t) && /\bice\b/i.test(t)) || (WOODS.test(t) && [12, 1, 2].includes(D.partsOf(r.day ?? today()).month)) ? 'sled' : WOODS.test(t) ? 'nature' : 'moving';
  if (PARTYWORDS.test(r.title ?? '')) return 'party'; if (r.kind === 5 && MUSEWORDS.test(t)) return 'museum';
  return ['storytime', 'shows', 'holiday', 'make', 'moving', 'family'][r.kind] ?? 'family';
};
const artOfP = p => ({ park: 'park', nature: 'nature', play: 'play', museum: 'museum', library: 'storytime', horse: 'horse', shop: 'shop', trip: 'trip' }[p.c] ?? 'family');
const artOfPlan = pl => { const o = srcOf(pl); return o.r ? artOf(o.r) : o.p ? artOfP(o.p) : pl.src === 'invite' && !pl.me ? 'party' : artOf({ title: pl.title, place: pl.place, kind: pl.kind ?? 5, day: pl.day }); };
// a photo of the thing itself, when its page or Wikipedia has one: it sits on top of the painting, and a photo that doesn't load leaves the painting
const photoOf = r => aboutOf(r)?.img || S.places.map?.[D.placeOf(r)]?.img || '', photoOfP = p => (p.wiki && S.places.map?.[p.wiki]?.img) || '';

// ---------- WORDS ----------
const NUMW = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const nw = n => NUMW[n] ?? String(n), plur = (n, one, many = one + 's') => nw(n) + ' ' + (n === 1 ? one : many);
const hm0 = m => { const s = D.hm(m).replace(/ ?(AM|PM)$/, ''); return s.includes(':') ? s : s + ':00'; }, hmB = m => (/M$/.test(D.hm(m)) ? hm0(m).replace(/:00$/, '') : hm0(m));   // on the line, where the order says which half of the day; and short, 7 for 7:00 (on a 24-hour clock 14:00, never a bare 14)
const hmS = m => D.hm(m).replace(/^12 PM$/, 'noon').replace(' ', '\u00a0'), hmN = m => (m === 720 && /M$/.test(D.hm(m)) ? 'noon' : hmB(m));   // in a sentence: 11 AM, 10:30 AM, noon (24-hour: 12:00)
const span0 = (a, b) => hmB(a) + ' to ' + hmB(b);
const hmT = m => D.hm(m).replace(':00', '').replace(/ [AP]M$/, '');   // a mark on a scale of hours: 10, 1 (24-hour: 10, 13)
// how long, as you would say it
const durSay = m => { m = Math.max(0, Math.round(m)); if (m < 2) return 'a minute'; if (m < 20) return m + ' minutes'; const r = Math.round(m / 5) * 5; if (r < 55) return r + ' minutes'; if (r <= 70) return 'an hour'; if (r <= 100) return 'an hour and a half'; if (r <= 135) return 'two hours'; if (r <= 165) return 'two and a half hours'; return nw(Math.round(m / 60)) + ' hours'; };
const durNum = m => { m = Math.max(0, Math.round(m)); const h = Math.floor(m / 60); return h ? h + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '') : m + ' min'; };
const kidOr = (x = 'the little one') => kidName() || x, herOr = (x = 'she') => herName() || askName?.() || x, youTwo = () => (kidName() ? 'You and ' + kidName() : 'You two');

// ---------- THE PIECES ----------
const U = (() => {
  const data = d => Object.entries(d ?? {}).map(([k, v]) => v == null || v === false ? '' : ' data-' + k + '="' + esc(v) + '"').join('');
  const act = (a, d) => ' data-act="' + a + '"' + data(d), lab = l => l ? ' aria-label="' + esc(l) + '"' : '';
  const tone = k => s => '<b class="' + k + (String(s).length > 30 ? ' lng' : '') + '">' + esc(s) + '</b>', Y = tone('y'), N = tone('n'), Z = tone('z'), W = tone('w'), B = s => '<b' + (String(s).length > 30 ? ' class="lng"' : '') + '>' + esc(s) + '</b>',   // lng: a long one (a name out of his calendar) runs on over two lines
    M = s => '<span class="m">' + esc(s) + '</span>';
  const c = (k, s) => k === 'y' ? Y(s) : k === 'n' ? N(s) : k === 'z' ? Z(s) : k === 'w' ? W(s) : B(s);
  // a button: words, icon (i), a quiet second word (em), more classes (c)
  const btn = (words, a, d, { i = '', em = '', c = '', label = '', x = '' } = {}) => '<button class="btn ' + c + '"' + act(a, d) + lab(label) + x + '>' + (i ? ic(i) : '') + '<span>' + words + '</span>' + (em ? '<em>' + em + '</em>' : '') + '</button>';
  const sm = (words, a, d, o = {}) => btn(words, a, d, { ...o, c: 'sm ' + (o.c ?? '') }), gold = (words, a, d, o = {}) => btn(words, a, d, { ...o, c: 'go w1 ' + (o.c ?? '') });
  const a = (words, ac, d, cl = '', label = '') => '<a role="button" tabindex="0" class="a ' + cl + (String(words).replace(/<[^>]*>|&[a-z]+;/g, '').length <= 18 ? ' ln' : '') + '"' + act(ac, d) + lab(label) + '>' + words + '</a>';
  const rb = (icon, ac, d, label, cl = '') => '<button class="rb ' + cl + '"' + act(ac, d) + lab(label) + '>' + ic(icon) + '</button>';
  // the round buttons at the top: l, the one on the left; bare, on a plain page rather than a picture; stay, it keeps up as you scroll
  const top = (R, { l = '', bare = false, stay = false, label = '', act: la = 'close' } = {}) => '<div class="top' + (bare ? ' bare' : '') + (stay ? ' stay' : '') + '">' + (l ? rb(l, la, null, label || (l === 'x' ? 'Close' : 'Back')) : '') + '<u></u>' + R.filter(Boolean).join('') + '</div>';
  const help = () => rb('q', 'tipq', null, 'Tips for this screen', 'qb');
  const bar = b => '<div class="bar">' + b + '</div>';
  const split = (words, a1, d1, a2, d2, { i = 'calplus', open = false } = {}) => '<div class="sp" role="group">' + btn(words, a1, d1, { i, c: 'go' }) + '<button class="btn go"' + act(a2, d2) + ' aria-label="More ways to plan it" aria-expanded="' + open + '">' + ic('down') + '</button></div>';
  // THE LINE. t the time, t2 under it; i its icon ('dot' now, 'ring' nothing there yet, or ready HTML); h a few words, big a sentence, p the rest; r on the right; open: what a tap opens
  const icon = i => !i ? '' : i === 'dot' ? '<span class="dot"></span>' : i === 'here' ? '<span class="dot i"></span>' : i === 'ring' ? '<span class="ring"></span>' : i.startsWith('<') ? i : ic(i);
  const stop = ({ t = '', t2 = '', i, h = '', big = '', p = '', p2 = '', c = '', x = '', r = '', open = null, label = '', hold = null }) => '<li class="st ' + c + '"' + (hold ? ' data-hold="' + hold[0] + '"' + data(hold[1]) : '') + '>' + (open ? '<button class="hit"' + act(...open) + ' aria-label="' + esc(label) + '"></button>' : '') + '<div class="t">' + t + (t2 ? '<small>' + t2 + '</small>' : '') + '</div><i>' + icon(i) + '</i><div>' + (h ? '<h3>' + h + '</h3>' : '') + (big ? '<h4>' + big + '</h4>' : '') + (p ? '<p>' + p + '</p>' : '') + (p2 ? '<p>' + p2 + '</p>' : '') + (r ? '' : x) + '</div>' + (r ? '<div class="r">' + r + '</div>' + (x ? '<div class="x">' + x + '</div>' : '') : '') + '</li>';
  const line = (L, st = '') => '<ol class="th"' + (st ? ' style="' + st + '"' : '') + '>' + L.filter(Boolean).map(stop).join('') + '</ol>';
  const nowStop = (h, p, c = 'far', x = '') => ({ t: '<span class="n">Now</span>', i: 'dot', h: '<span class="n">' + h + '</span>', p, c, x });
  const nap = (from, until, end = false, day = null) => ({ hold: day == null ? null : ['nap', { d: day }], t: hm0(from), i: 'moon', h: until ? 'Nap until ' + hm0(until) : 'Nap', c: 'nap' + (end ? ' end' : '') }), bedtime = m => ({ t: hm0(m), i: 'moon', h: 'Bedtime', c: 'nap end' });
  const row = (h, p, { act: a1, d, r = a1 ? 'right' : '', v = '', vc = '', i = '', pic = '', label = '', x = '' } = {}) => { const body = (pic ? '<div class="pc">' + pic + '</div>' : i ? ic(i) : '') + '<div><h3>' + h + '</h3>' + (p ? '<p>' + p + '</p>' : '') + x + '</div>' + (v ? '<div class="v ' + vc + '">' + v + '</div>' : '') + (!r ? '' : r.startsWith('<') ? r : ic(r)); return a1 ? '<button class="row"' + act(a1, d) + lab(label) + '>' + body + '</button>' : '<div class="row">' + body + '</div>'; };
  const sw = (on, a1, d, label) => '<button class="sw' + (on ? ' on' : '') + '" role="switch" aria-checked="' + !!on + '"' + act(a1, d) + lab(label) + '></button>';
  const rows = (L, cl = '') => '<div class="rows ' + cl + '">' + L.filter(Boolean).join('') + '</div>';
  const hd = (h, r = '') => '<div class="hd"><h2>' + h + '</h2>' + (r ? (r.startsWith('<') ? r : '<span>' + r + '</span>') : '') + '</div>';
  const sec = (h, body, r = '', id = '') => '<section class="in sec"' + (id ? ' id="' + id + '"' : '') + '>' + (h ? hd(h, r) : '') + body + '</section>', head = (h, r = '', p = '') => '<div class="in sec">' + hd(h, r) + (p ? '<p class="note1">' + p + '</p>' : '') + '</div>';
  const seg = (L, on, a1, { key = 'v', tall = false, label = '', d = {} } = {}) => '<div class="seg' + (tall ? ' tall' : '') + '" role="group"' + lab(label) + '>' + L.map(([k, w, s]) => '<button class="' + (k === on ? 'on' : '') + '" aria-pressed="' + (k === on) + '"' + act(a1, { ...d, [key]: k }) + '>' + w + (s ? '<small>' + s + '</small>' : '') + '</button>').join('') + '</div>';
  const ch = (w, a1, d, { on = false, n = '', i = '', label = '' } = {}) => '<button class="ch' + (on ? ' on' : '') + '" aria-pressed="' + !!on + '"' + act(a1, d) + lab(label) + '>' + (i ? ic(i) : '') + '<span>' + w + '</span>' + (n !== '' && n != null ? '<i>' + n + '</i>' : '') + '</button>', chs = (L, run = false) => '<div class="chs' + (run ? ' run' : '') + '">' + L.filter(Boolean).join('') + '</div>';
  // PICTURES. A painting cut to a box, its subject kept in view; with the thing's own photo over it when there is one
  const pic = (k, photo = '', { z = 0, seed = '' } = {}) => { const [, , x = 50, y = 60, z0 = 1.15] = ART[k] ?? ART.family, n = seed ? [...String(seed)].reduce((s, q) => (s * 31 + q.charCodeAt(0)) >>> 0, 7) % 5 : 0; return '<img class="pt" src="art/' + k + '.webp" alt="" loading="lazy" decoding="async" style="--x:' + (x + (n - 2) * (seed ? 4 : 0)) + '%;--y:' + y + '%;--z:' + (z || (seed ? z0 + n * .05 : z0)).toFixed(2) + '">' + (photo ? '<img class="ph" src="' + esc(photo) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">' : ''); };
  const tn = (k, photo, seed) => '<span class="tn">' + pic(k, photo, { seed }) + '</span>';
  const dots = (n, on) => '<span class="dds" role="img" aria-label="' + (on + 1) + ' of ' + n + '">' + Array.from({ length: n }, (_, i) => '<i class="' + (i === on ? 'on' : '') + '"></i>').join('') + '</span>';
  // 3.4: a page with a picture and a line comes in two: [the picture, the answer and its buttons; the rest]. Upright they're one page as before;
  // on its side each has a column (app.css), and the bar at its foot goes under the left one. With nothing on the right, the left one is in the middle
  const page = (body, { art = 'page', cls = '', bar = '' } = {}) => { const [h, c2] = ART[art] ?? ART.page, two = Array.isArray(body), sp = two && onSide(); return '<div class="pg ' + cls + (sp ? ' split' + (body[1] ? '' : ' solo') : '') + '" data-h="' + h + '" data-c="' + c2 + '" style="--h:' + h + ';--c:' + c2 + '">' + (!two ? body + bar : sp ? '<div class="pgl"><div class="pgc">' + body[0] + '</div>' + bar + '</div>' + (body[1] ? '<div class="pgr">' + body[1] + '</div>' : '') : body[0] + body[1] + bar) + '</div>'; };
  // a page with only words on top: its name, and the sentence under it
  const plain = (t, body, { say = '', k = '', icons = null, l = 'left', b = '', art = 'page', top: mid = '', act: la = 'close', label = '' } = {}) => page('<div style="height:calc(var(--safe-t) + 4px)"></div>' + '<div class="top bare stay" style="margin-top:0">' + (l ? rb(l, la, null, label || (l === 'x' ? 'Close' : 'Back')) : '') + (mid ? '<div style="flex:1;align-self:center">' + mid + '</div>' : '<u></u>') + (icons ?? [help()]).filter(Boolean).join('') + '</div><div class="in" style="padding-top:64px">' + (k ? '<div class="k">' + k + '</div>' : '') + '<h1 class="' + (t.length > 44 ? 'long' : '') + '"' + (k ? ' style="margin-top:4px"' : '') + '>' + t + '</h1>' + (say ? '<p class="say" style="margin-top:9px">' + say + '</p>' : '') + '</div>' + body + (b ? bar(b) : ''), { art, cls: b ? 'barred' : '' });
  const steps = (n, at) => '<div class="steps" role="img" aria-label="Step ' + (at + 1) + ' of ' + n + '">' + Array.from({ length: n }, (_, i) => (i ? '<u class="' + (i <= at ? 'd' : '') + '"></u>' : '') + '<i class="' + (i === at ? 'o' : i < at ? 'd' : '') + '"></i>').join('') + '</div>';
  const note = (w, i = 'info') => '<p class="note">' + ic(i) + '<span>' + w + '</span></p>';
  const inp = (l, field) => '<label class="inp"><span>' + l + '</span>' + field + '</label>';
  // a line lying down, 8 AM to 8 PM: S [from, to, color] in minutes
  const X8 = m => Math.max(0, Math.min(100, (m - 480) / 720 * 100));
  const hl = (S0, at = null, st = '') => '<div class="hl"' + (st ? ' style="' + st + '"' : '') + ' aria-hidden="true">' + S0.filter(([a0, b0]) => X8(b0) > X8(a0)).map(([a0, b0, k]) => '<i class="' + (k === 'maybe' ? 'bk' : 'sg-' + k) + '" style="left:' + X8(a0).toFixed(2) + '%;width:' + (X8(b0) - X8(a0)).toFixed(2) + '%"></i>').join('') + (at != null && at >= 480 && at <= 1200 ? '<em style="left:' + X8(at).toFixed(2) + '%"></em>' : '') + '</div>';
  const hrsl = () => '<div class="hrsl" aria-hidden="true"><span style="left:0">' + D.hm(480).replace(':00', '') + '</span><span style="left:33.33%">' + (clock24() ? '12' : 'Noon') + '</span><span style="left:66.67%">' + D.hm(960).replace(':00', '') + '</span><span style="left:100%">' + D.hm(1200).replace(':00', '') + '</span></div>';
  const hrs = (L, best, label) => '<div class="hrs" style="--n:' + L.length + '" role="img"' + lab(label) + '>' + L.map(([t, v, me], i) => '<div class="' + (i === best ? 'on' : '') + (me ? ' me' : '') + '"><i style="height:' + Math.max(4, Math.round(v * 36)) + 'px"></i>' + t + '</div>').join('') + '</div>';
  return { data, act, lab, Y, N, Z, W, B, M, c, btn, sm, gold, a, rb, top, help, bar, split, stop, line, nowStop, nap, bedtime, row, sw, rows, hd, sec, head, seg, ch, chs, pic, tn, dots, page, plain, steps, note, inp, hl, hrsl, hrs };
})();

// ---------- ON ITS SIDE (3.4): the phone turned, 998 x 448 on his. A page with a picture and a line is two columns, the left one still; the rest
// are one column in the middle; the tabs are a column at the right edge (app.css, the same query). A tablet keeps its own wide layout ----------
const SIDEQ = '(orientation: landscape) and (max-height: 540px) and (min-aspect-ratio: 4/3)', sideMQ = typeof matchMedia === 'function' ? matchMedia(SIDEQ) : null, onSide = () => !!sideMQ?.matches;
// the pages that come in two (U.page([left, right])): their pictures are drawn for the left column, the others' for the one in the middle
const SPLITS = new Set(['today', 'plan', 'plans', 'outing', 'rate', 'kid', 'her', 'you', 'invite', 'mysat', 'checkin']);
const splitNow = () => !!(S.open || S.idea) || (S.info ? SPLITS.has(S.info) : SPLITS.has(S.tab) && !(S.tab === 'today' && WEB && !P?.paired?.()));   // her app's welcome is one column
const sideL = () => Math.min(470, Math.round((document.documentElement.clientWidth || 998) * .48)), sideO = () => Math.min(560, (document.documentElement.clientWidth || 998) - 84);
// a picture in the left column is short enough for the answer and its buttons to fit under it (under: about how tall they are, its bar too,
// at the usual text size). It goes by the screen's height with the keyboard down
let vh0 = 0; const vhNow = () => (document.body?.classList.contains('typing') && vh0 ? vh0 : (vh0 = innerHeight || 448));
const sideH = (H, under = 250) => (onSide() && splitNow() ? Math.round(Math.max(vhNow() < 400 ? 96 : 120, Math.min(H, vhNow() - 34 - under * Math.min(1.5, Math.max(1, textZoom()))))) : H);   // big text: the words take more of it
// the same for a ground drawn elsewhere (detail.js, pageGround): the height it's given is this one while f draws
let gH = 0; const fitH = (H, f) => { const was = gH; gH = H; try { return f(); } finally { gH = was; } };
// an open block (a, its <div class="in"> not closed yet) and what ends it (b, two facts): on its side b starts the right column instead; upright it's as it was
const inCut = (a, b) => (b && onSide() ? [a + '</div>', '<div class="in">' + b + '</div>'] : [a + b + '</div>', '']);

// ---------- THE GROUND: the sky over the farm (or a painting), and the day under it as a gentle hill, 7 AM to 7 PM ----------
const G7 = 420, G19 = 1140, gW = () => (onSide() ? (splitNow() ? sideL() : sideO()) : Math.min(document.documentElement.clientWidth || 412, 1600)), gE = () => (gW() < 400 ? 20 : 24);
const gX = (m, W = gW(), a = G7, b = G19) => gE() + (Math.min(b, Math.max(a, m)) - a) / (b - a) * (W - 2 * gE());
const f1 = v => (+v).toFixed(1);
const hillOf = (H, sag, W) => { const y1 = H - 8, yc = H - 8 - 2 * sag; return { y: x => { const t = x / W; return y1 * (1 - t) ** 2 + 2 * t * (1 - t) * yc + t * t * y1; }, clip: 'M0 0H' + W + 'V' + y1 + 'Q' + W / 2 + ' ' + yc + ' 0 ' + y1 + 'Z' }; };
// how big the phone's own text setting makes things (Android's text zoom): the labels on the ground need to know
let tzoom = 0; const textZoom = () => { if (!tzoom) { const e = document.createElement('div'); e.style.cssText = 'position:absolute;visibility:hidden;font:100px/1 sans-serif;height:auto'; e.textContent = 'M'; document.body.append(e); tzoom = Math.max(.8, e.offsetHeight / 100) || 1; e.remove(); document.documentElement.classList.toggle('bigtext', tzoom > 1.1); } return tzoom; };
// S: what the day holds, [from, to, color]: ink an outing, gh a pick not yet planned, nap, work, need, dn done. marks: [minute, words, 'c' | 'l' | 'r', color, how much it matters].
// pts: dots on it, [minute, color]. at: now. dark: when it gets dark. inner: the painting or the moving sky. scale: another range than hours (days, minutes away)
const ground = ({ H = 284, sag = 32, inner, S: S0 = [], marks = [], pts = [], at = null, dark = null, act = '', label = '', scale = null, veil = '', head = '', line = '', hold = null, houses = [], unk = null }) => {   // houses: her days off, [when, a plan's color too]; unk: from there on, nothing's known (3.11). hold: the day it is, so its nap can be held to move it (3.1)
  if (gH) H = gH; if (onSide() && splitNow()) sag = Math.min(sag, Math.round(H * .14));   // 3.4: a short picture in the left column, a flatter hill, so the words over it clear it
  const W = gW(), C = hillOf(H, sag, W), x = scale ? m => gX(m, W, scale[0], scale[1]) : m => gX(m, W), z = textZoom(), pw = 6.9 * z;
  const path = (p, q) => { let s = ''; for (let i = 0; i <= 24; i++) { const X0 = p + (q - p) * i / 24; s += (i ? 'L' : 'M') + f1(X0) + ' ' + f1(C.y(X0)); } return s; };
  const seg = (p, q, col, w = 3, glow = 0) => q > p ? (glow ? '<path d="' + path(p, q) + '" style="stroke:' + col + '" stroke-width="' + (w + 9) + '" opacity="' + glow + '"/>' : '') + '<path d="' + path(p, q) + '" style="stroke:' + col + '" stroke-width="' + w + '"/>' : '';
  const nx = at == null ? null : x(at), ny = nx == null ? 0 : C.y(nx), dx = dark ? x(dark) : W, col = k => k === 'need' ? 'var(--nl)' : 'var(--' + k + ')';
  // words under the line: the ones that matter most first; one that would touch another is left out (it's said further down the page too)
  const hs = houses.map(([m, k]) => { const q = x(m), l = k ? q - 9 : q; return { l, y: C.y(l), k, r: q + 15 }; }), ux = unk == null ? W : Math.max(0, Math.min(W, x(unk)));   // a day off with a plan: the house, and the plan's dot beside it
  const placed = []; for (const m of marks.map((m, i) => [...m, i]).sort((a, b) => (b[4] ?? 1) - (a[4] ?? 1) || a[5] - b[5])) { const [mm, t, al = 'c', cl = ''] = m, w = t.length * pw, q = x(mm); const fitL = l => Math.max(gE() - 6, Math.min(W - gE() + 6 - w, l)), hits = l => placed.find(o => l < o.l + o.w + 8 && o.l < l + w + 8); let l = fitL(al === 'c' ? q - w / 2 : al === 'r' ? q - w : q); const o1 = hits(l); if (o1) { const L2 = [o1.l - w - 10, o1.l + o1.w + 10].filter(x => x === fitL(x) && !hits(x) && Math.abs(x + w / 2 - q) < 78 * z).sort((a, b) => Math.abs(a + w / 2 - q) - Math.abs(b + w / 2 - q)); if (!L2.length) continue; l = L2[0]; } placed.push({ l, w, t, cl, y: Math.max(C.y(Math.max(0, Math.min(W, l + w / 2))) + 13, nx != null && nx > l - 15 && nx < l + w + 15 ? ny + 17 : 0, ...hs.filter(o => o.l > l - 17 && o.l < l + w + 17).map(o => o.y + 18)) }); }   // clear of the dot that says now
  const isDark = marks.some(m => /^Dark/.test(m[1])), zone = (k, l, y, w, h) => '<button class="hz" tabindex="-1" aria-hidden="true" data-hold="' + k + '"' + (act || ' data-d="' + hold + '"') + ' style="left:' + f1(l) + 'px;top:' + f1(y) + 'px;width:' + f1(w) + 'px;height:' + h + 'px"></button>';
  const zones = hold == null ? '' : S0.filter(s => s[2] === 'nap').map(([a, b]) => { const p = x(a), q = x(b), w = Math.max(68, q - p + 16), m = (p + q) / 2; return zone('nap', m - w / 2, C.y(m) - 22, w, 58); }).join('') + placed.filter(o => /^Bed /.test(o.t)).map(o => zone('bed', o.l - 10, o.y - 12, o.w + 20, 42)).join('');
  return '<div class="gr" style="height:' + (H + 34) + 'px"><div class="grp" style="height:' + H + 'px;clip-path:path(\'' + C.clip + '\')">' + inner + (veil ? '<div class="grv ' + veil + '"></div>' : '') + '</div><svg width="' + W + '" height="' + (H + 34) + '" viewBox="0 0 ' + W + ' ' + (H + 34) + '" aria-hidden="true"><g fill="none" stroke-linecap="round">' +
    seg(0, ux, 'var(--gn)') + seg(Math.max(0, nx ?? 0), Math.min(dx, ux), line || 'var(--gl)') + (ux < W ? '<path d="' + path(ux + 5, W) + '" style="stroke:var(--gh)" stroke-width="3" stroke-dasharray=".1 8"/>' : '') + (nx > 0 ? seg(0, nx, 'var(--gp)') : '') + S0.map(([a, b, k]) => seg(x(a) + 3, x(b) - 3, col(k), 7, ['nap', 'ink', 'need', 'work'].includes(k) ? .16 : 0)).join('') +
    (dark && dx < W && isDark ? '<circle cx="' + f1(dx) + '" cy="' + f1(C.y(dx)) + '" r="4" style="fill:var(--ink)"/>' : '') + pts.map(([m, k]) => '<circle cx="' + f1(x(m)) + '" cy="' + f1(C.y(x(m))) + '" r="6" style="fill:var(--' + k + ');stroke:var(--gk);stroke-width:3"/>').join('') + '</g>' +
    (nx == null ? '' : '<circle cx="' + f1(nx) + '" cy="' + f1(ny) + '" r="15" style="fill:var(--ink);opacity:.2"/><circle cx="' + f1(nx) + '" cy="' + f1(ny) + '" r="8" style="fill:var(--ink)"/>') + '</svg>' +
    hs.map(o => '<i class="hs" style="left:' + f1(o.l - 13) + 'px;top:' + f1(o.y - 13) + 'px">' + ic('home') + '</i>' + (o.k ? '<i class="hsp" style="left:' + f1(o.r - 6) + 'px;top:' + f1(C.y(o.r) - 6) + 'px;background:var(--' + o.k + ')"></i>' : '')).join('') +
    placed.map(o => '<span class="gm ' + o.cl + '" style="left:' + f1(o.l) + 'px;top:' + f1(o.y) + 'px">' + esc(o.t) + '</span>').join('') + (act ? '<button class="hit"' + act + ' aria-label="' + esc(label) + '"></button>' : '') + zones + head + '</div>';
};
// a painting behind the ground's hill: whole, its subject standing on the line
const sceneOf = (k, H, photo = '', at = null) => { if (gH) H = gH; const W = gW(), [, , , y = 60] = ART[k] ?? ART.family, w = Math.max(W, H * 1.3176), h = w / 1.3176, top = -(h - H) * (at ?? Math.max(.3, Math.min(.9, (y - 20) / 60))); return '<img src="art/' + k + '.webp" alt="" style="left:' + f1(-(w - W) / 2) + 'px;top:' + f1(top) + 'px;width:' + f1(w) + 'px;height:' + f1(h) + 'px">' + (photo ? '<img class="ph" src="' + esc(photo) + '" alt="" referrerpolicy="no-referrer">' : ''); };

// ---------- THE DAY AS A DIAL: the ground line closed into a circle, 7 AM to 7 PM, open at the bottom ----------
const dial = ({ inner, at, S: S0 = [], big, small, dark }) => {
  const W = gW(), R = W < 400 ? 126 : 152, H = 2 * R + 96, cx = W / 2, cy = R + 42, A = m => (-150 + (Math.min(G19, Math.max(G7, m)) - G7) / 720 * 300) * Math.PI / 180, pt = (m, r) => [cx + r * Math.sin(A(m)), cy - r * Math.cos(A(m))];
  const arc = (a, b) => { const [x1, y1] = pt(a, R), [x2, y2] = pt(b, R); return 'M' + f1(x1) + ' ' + f1(y1) + 'A' + R + ' ' + R + ' 0 ' + ((b - a) / 720 * 300 > 180 ? 1 : 0) + ' 1 ' + f1(x2) + ' ' + f1(y2); }, L = (a, b, col, w = 5, g = 0) => b > a ? (g ? '<path d="' + arc(a, b) + '" style="stroke:' + col + '" stroke-width="' + (w + 12) + '" opacity="' + g + '"/>' : '') + '<path d="' + arc(a, b) + '" style="stroke:' + col + '" stroke-width="' + w + '"/>' : '';
  const Df = R * 2 - 40, n = Math.min(G19, Math.max(G7, at)), [nx, ny] = pt(n, R), [kx, ky] = pt(dark, R);
  return '<div class="dial" style="width:' + W + 'px;height:' + H + 'px"><div class="face" style="left:' + f1(cx - Df / 2) + 'px;top:' + f1(cy - Df / 2) + 'px;width:' + Df + 'px;height:' + Df + 'px">' + inner(Df) + '</div><svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"><g fill="none" stroke-linecap="round">' + L(G7, n, 'var(--gp)') + L(n, Math.max(n, dark), 'var(--gl)') + L(Math.max(n, dark), G19, 'var(--gn)') + S0.map(([a, b, k]) => L(a + 5, b - 5, k === 'need' ? 'var(--nl)' : 'var(--' + k + ')', 12, .14)).join('') + '</g><circle cx="' + f1(kx) + '" cy="' + f1(ky) + '" r="5" style="fill:var(--ink)"/><circle cx="' + f1(nx) + '" cy="' + f1(ny) + '" r="19" style="fill:var(--ink);opacity:.22"/><circle cx="' + f1(nx) + '" cy="' + f1(ny) + '" r="11" style="fill:var(--ink)"/></svg>' +
    [420, 600, 780, 960, 1140].map(m => { const [x, y] = pt(m, R + (m === 420 || m === 1140 ? 28 : W < 400 ? 22 : 26)); return '<span class="gm" style="left:' + f1(x) + 'px;top:' + f1(y - 9) + 'px;transform:translateX(-50%)">' + esc(m === 420 || m === 1140 ? D.hm(m).replace(':00', '') : hmT(m)) + '</span>'; }).join('') + '<div class="mid" style="top:' + f1(cy - 62) + 'px"><b>' + big + '</b><span>' + small + '</span></div></div>';
};

// ---------- A PANEL: one short choice, up from the bottom. S.pnl says which ({ k, … }); PANELS holds how each is drawn ----------
const PANELS = {};
S.pnl = null;
const pnlEl = () => { let e = $('#pnl'); if (!e) { e = document.createElement('div'); e.id = 'pnl'; e.hidden = true; document.body.append(e); } return e; };
const paintPnl = (fresh = false) => {
  if (BG) return; const e = pnlEl(), f = S.pnl && PANELS[S.pnl.k], body = f ? f(S.pnl) : '';
  if (!body) { if (!e.hidden) { e.hidden = true; e.innerHTML = ''; } S.pnl = null; return; }
  const old = e.querySelector('.sheet'), y = old?.scrollTop ?? 0; e.hidden = false;
  const root = SHEET.hidden ? document.documentElement : SHEET; e.style.setProperty('--h', root.style.getPropertyValue('--h') || 250); e.style.setProperty('--c', root.style.getPropertyValue('--c') || .04);
  if (old && !fresh) { old.innerHTML = body; old.scrollTop = y; } else e.innerHTML = '<div class="dim" data-act="pnlx"></div><div class="sheet" role="dialog" aria-modal="true">' + body + '</div>';
};
const openPnl = (k, o = {}) => { S.pnl = { k, ...o }; paintPnl(true); deep(); }, closePnl = () => { if (!S.pnl) return false; S.pnl = null; paintPnl(); deep(); return true; };
// a choice in a panel: words, what it means, its icon on the right
const choice = (h, p, a, d, i = 'right', cl = '') => '<button class="row"' + U.act(a, d) + '><div><h3 class="' + cl + '">' + h + '</h3>' + (p ? '<p>' + p + '</p>' : '') + '</div>' + (i ? ic(i) : '') + '</button>';
// drag a panel down by its top edge and it goes (3.4: on its side the panel is at the right, so it's dragged right, by its left edge)
if (!BG) { let y0 = null, sh = null, sx = false, v0 = 0; const at = t => (sx ? t.clientX : t.clientY); addEventListener('touchstart', e => { sh = e.target.closest?.('#pnl .sheet'); sx = onSide(); const r = sh?.getBoundingClientRect(), t = e.touches[0]; v0 = t.clientY; y0 = sh && (sx ? t.clientX - r.left < 64 : sh.scrollTop <= 0 && t.clientY - r.top < 64) ? at(t) : null; }, { passive: true }); addEventListener('touchmove', e => { if (y0 == null) return; const t = e.touches[0], d = at(t) - y0; if (sx && Math.abs(t.clientY - v0) > Math.max(12, d)) { y0 = null; sh.style.transform = ''; return; } sh.style.transform = (sx ? 'translateX(' : 'translateY(') + Math.max(0, d) + 'px)'; }, { passive: true }); addEventListener('touchend', e => { if (y0 == null) return; const d = at(e.changedTouches[0]) - y0; y0 = null; if (d > 90) closePnl(); else if (sh) sh.style.transform = ''; }, { passive: true }); }
// 3.16: A LINE WITH TWO ENDS: the end nearest the finger is the one that moves, by as much as the finger does. Each end was a slider of its own, lying
// over the other, so with an hour between them the phone gave the touch to the wrong one. A scroll that starts on the line stays a scroll
if (!BG) { let g = null; const mid = e => { const r = e.getBoundingClientRect(); return r.x + r.width / 2; }, off = end => { if (!g) return; const i = g.i; g.em.classList.remove('held'); const on = g.on; g = null; if (end && on) i.dispatchEvent(new Event('change', { bubbles: true })); };
  addEventListener('pointerdown', e => { off(false); const b = e.target.closest?.('.slide'), R = b && e.isPrimary && !e.button ? [...b.querySelectorAll('input[type=range]')] : []; if (R.length !== 2) return;
    const E = [...b.querySelectorAll('em')], X = E.map(mid), D = X.map(x => Math.abs(e.clientX - x)), n = D[0] < D[1] || (D[0] === D[1] && e.clientX < X[0]) ? 0 : 1, per = (X[1] - X[0]) / (R[1].value - R[0].value); if (D[n] > 36 || !(per > 0)) return;
    g = { i: R[n], em: E[n], x: e.clientX, v: +R[n].value, per, id: e.pointerId, on: false }; g.em.classList.add('held'); }, { passive: true });
  addEventListener('pointermove', e => { if (!g || e.pointerId !== g.id) return; if (!g.i.isConnected) { g = null; return; } const d = e.clientX - g.x; if (!g.on && Math.abs(d) < 3) return; g.on = true;
    const i = g.i, st = +i.step || 1, v = Math.min(+i.max, Math.max(+i.min, +i.min + Math.round((g.v + d / g.per - i.min) / st) * st)); if (v === +i.value && v === g.last) return; g.last = v; i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }, { passive: true });
  addEventListener('pointerup', e => { if (g && e.pointerId === g.id) off(true); }, { passive: true }); addEventListener('pointercancel', e => { if (g && e.pointerId === g.id) off(true); }, { passive: true }); }
// a word like "drive-in" stays in one piece at the end of a line: its hyphen becomes the kind that doesn't break
const keepWhole = root => { for (const e of root.querySelectorAll('h1, h2, h3, h4, .big, .say')) { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let t; while ((t = w.nextNode())) if (t.data.includes('-')) { const n = t.data.replace(/([A-Za-z]{2,12})-(?=[A-Za-z]{2,8}\b)/g, '$1\u2011'); if (n !== t.data) t.data = n; } }
  for (const e of root.querySelectorAll('.st p, .para')) if (/\bI-\d/.test(e.textContent)) { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let t; while ((t = w.nextNode())) if (/\bI-\d/.test(t.data)) t.data = t.data.replace(/\bI-(?=\d)/g, 'I\u2011'); } };   // a highway's name stays whole, too
// 3.2.1: a page with a bar at its foot keeps room for it as tall as it really is (two rows, big text, the phone's own gesture bar): --barh, in app.css
const barFit = b => { const h = b.offsetHeight; if (h) b.closest('.pg')?.style.setProperty('--barh', h + 'px'); }, barOn = new Map();
const barRO = typeof ResizeObserver === 'function' ? new ResizeObserver(L => { for (const x of L) barFit(x.target); }) : null;
// the page's hue, on the tabs, the clock's backing and the panels too; and the room its bar needs
const tint = root => { keepWhole(root === SHEET ? PANEL : VIEW); const p = (root === SHEET ? PANEL : VIEW).querySelector('.pg'); if (!p) return; root.style.setProperty('--h', p.dataset.h); root.style.setProperty('--c', p.dataset.c);
  const b = p.querySelector(':scope > .bar, :scope > .pgl > .bar'), was = barOn.get(root); if (was && was !== b) barRO?.unobserve(was); barOn.set(root, b);
  if (b) { if (!p.classList.contains('tshow')) p.classList.add('barred'); barFit(b); if (b !== was) barRO?.observe(b, { box: 'border-box' }); } };   // barred: also a page that made its bar by hand (the dial's)
