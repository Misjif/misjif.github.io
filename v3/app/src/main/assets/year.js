'use strict';
// Lexington Family Events 3.0: OUR YEAR, his phone: each outing you rated, newest first by month, with its score, how it
// went for your little one, your note, and photos of your own. The photos stay on this phone, in the folder Android never backs
// up (Photos.java); the originals stay in your Photos app.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (shell.js last).
S.photos = store.get('photos', {});   // an outing's key (rateKey) → [photo ids]
const yearList = () => Object.entries(S.history ?? {}).filter(([, h]) => h?.at != null && h.title).map(([k, h]) => ({ k, ...h })).sort((a, b) => b.at - a.at);
const KIDWORD = Object.fromEntries(RKID);
// what they said about it, in a few words: the note first, else how it went
const yearSay = x => { const n = S.notes?.[x.k]; return n ? '“' + esc(n.length > 120 ? n.slice(0, 120).replace(/\s+\S*$/, '') + '…' : n) + '”' : esc([x.kid ? KIDWORD[x.kid] ?? '' : x.liked === true && x.score == null ? 'Liked it' : x.liked === false && x.score == null ? 'Not really' : '', x.again === true ? 'would go again' : x.again === false ? 'not again' : '', x.busy === 'more' ? 'busier than it said' : x.busy === 'less' ? 'quieter than it said' : ''].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase()) || 'Kept') + '.'; };
const yearArt = x => { const p = x.k.startsWith('i|') ? ideaById(x.k.slice(2)) : null, r = p ? null : S.events.find(r => D.seriesOf(r) === x.k); return p ? artOfP(p) : r ? artOf(r) : artOf({ title: x.title, kind: D.kind(x.title, ''), day: x.at }); };
const yearIcon = x => { const p = x.k.startsWith('i|') ? ideaById(x.k.slice(2)) : null; return p ? p.cat.icon : icOf({ title: x.title, kind: D.kind(x.title, '') }); };
const yearView = () => {
  const L = yearList(), t = today(), P0 = D.partsOf(t), Y = P0.year, top = '<div class="pic" style="height:330px">' + sceneSky(330, .5, 'dusk', 'partly') + '<div class="fadeb"></div></div>' + U.top([U.help(), L.length && !WEB ? U.rb('share', 'yrshare', null, 'Share the year') : ''], { l: 'left' });
  if (!L.length) return U.plain('Our year', U.line([{ i: 'car', h: 'Go somewhere', p: 'Any plan counts, and so does a park.' }, { i: 'smile', h: 'Say how it was', p: 'Four quick answers when you’re home.' }, { i: 'camera', h: 'Add a photo', p: 'It stays on this phone.', c: 'end' }], 'margin-top:32px').replace('<ol class="th"', '<ol class="th nt"'), { say: 'Your outings, what you said about them, and your photos will be here.', art: 'dusk', b: U.gold('Find something', 'pfind', null, { i: 'search' }) });
  const ty = L.filter(x => D.partsOf(x.at).year === Y), n = ty.length || L.length, rated = L.filter(x => x.score != null), avg = rated.length ? rated.reduce((s, x) => s + x.score, 0) / rated.length : null, more = L.filter(x => (x.n ?? 1) >= 2).sort((a, b) => b.n - a.n)[0], loved = L.filter(x => x.kid === 'loved' || x.score >= 9), kn = kidName();
  const say = U.B(cap(plur(n, 'outing')) + (ty.length ? ' in ' + Y : '') + ',') + ' ' + (more ? 'and you’ve been back to ' + esc(more.title) + ' ' + (more.n === 2 ? 'twice' : nw(more.n) + ' times') + '.' : avg != null ? 'and ' + avg.toFixed(1).replace(/\.0$/, '') + ' of 10 on average.' : 'and each one counts.');
  const by = Array.from({ length: 12 }, (_, i) => ty.filter(x => D.partsOf(x.at).month === i + 1).length), hi = Math.max(1, ...by), bars = ty.length >= 3 ? '<div class="hrs yrb" style="--n:12" role="img" aria-label="' + esc(by.map((v, i) => D.sayDay(D.dayOf(Date.UTC(Y, i, 15, 17)), { month: 'long' }) + ' ' + v).filter(x => !/ 0$/.test(x)).join(', ')) + '">' + by.map((v, i) => '<div class="' + (i + 1 === P0.month ? 'me' : '') + '"><i style="height:' + Math.max(3, Math.round(v / hi * 56)) + 'px"></i>' + 'JFMAMJJASOND'[i] + '</div>').join('') + '</div>' : '';
  let h = top + '<div class="in" style="padding-top:240px"><h1>Our year</h1><p class="say" style="margin-top:9px">' + say + '</p>' + bars + '</div>', G = new Map(); for (const x of L) { const m = D.sayDay(x.at, D.partsOf(x.at).year === Y ? { month: 'long' } : { month: 'long', year: 'numeric' }); if (!G.has(m)) G.set(m, []); G.get(m).push(x); }
  for (const [m, g] of G) {   // every photo of the month, outing by outing (six an outing), so each one can be seen and removed
    const ph = g.flatMap(x => (S.photos[x.k] ?? []).map(id => ({ id, k: x.k, t: x.title }))), pics = ph.length ? ph.map(o => '<button' + U.act('yrbig', { id: o.id, k: o.k }) + ' aria-label="' + esc('A photo of ' + o.t + ', larger') + '"><img src="photo/' + esc(o.id) + '.jpg" alt="" loading="lazy"></button>') : [...new Set(g.map(yearArt))].slice(0, 3).map(k => '<span>' + U.pic(k) + '</span>');
    h += U.sec(esc(m), '<div class="phs">' + pics.join('') + '</div>', String(g.length)) + U.line(endLast(g.map(x => ({ t: '<span class="sc">' + (x.score ?? '') + '</span>' + (x.score == null ? ic(x.liked === false ? 'x' : 'check') : ''), t2: esc(D.sayDay(x.at, { month: 'short', day: 'numeric' })), i: yearIcon(x), h: esc(x.title), p: yearSay(x) + (A?.pickPhoto && (S.photos[x.k] ?? []).length < 6 ? ' ' + U.a((S.photos[x.k] ?? []).length ? 'Add another photo' : 'Add a photo', 'yrphoto', { k: x.k }) : ''), open: null }))), 'margin-top:24px');
  }
  if (loved.length >= 2) h += '<div class="in sec"><p class="para">' + U.B((kn ? esc(kn) + '’s' : 'Your') + ' favorites:') + ' ' + esc(andList([...new Set(loved.map(x => x.title))].slice(0, 3))) + '.</p></div>';
  h += '<div class="in" style="margin-top:32px">' + U.note('Photos stay on this phone only, never backed up or sent. The originals stay in your Photos app.', 'lock') + '</div>';
  if (S.yrBig) h += '<div class="yr-big" role="dialog" aria-modal="true" aria-label="Photo"><img src="photo/' + esc(S.yrBig.id) + '.jpg" alt=""><div class="bar">' + U.btn(S.yrBig.sure ? 'Tap again to remove it' : 'Remove it', 'yrdrop', null, { c: S.yrBig.sure ? 'n' : '' }) + U.btn('Close', 'yrclose', null, { c: 'w1' }) + '</div></div>';
  return U.page(h, { art: 'dusk' });
};
const YEAR_ACTS = {
  year: () => { S.yrBig = null; openPage('year'); },
  yrshare: () => { const L = yearList(), Y = D.partsOf(today()).year, ty = L.filter(x => D.partsOf(x.at).year === Y); shareOut('Our year', 'Our year, ' + Y + '\n' + (ty.length ? ty : L).map(x => (x.score != null ? x.score + ' of 10: ' : '') + x.title + ', ' + D.sayDay(x.at, { month: 'short', day: 'numeric' })).join('\n')); },
  yrphoto: b => A?.pickPhoto?.(b.dataset.k),
  yrbig: b => { S.yrBig = { id: b.dataset.id, k: b.dataset.k, sure: false }; paintSheet(); },
  yrclose: () => { S.yrBig = null; paintSheet(); },
  yrdrop: () => {
    const g = S.yrBig; if (!g) return; if (!g.sure) { g.sure = true; paintSheet(); return; }
    try { A?.dropPhoto?.(g.id); } catch { }
    S.photos[g.k] = (S.photos[g.k] ?? []).filter(x => x !== g.id); if (!S.photos[g.k].length) delete S.photos[g.k]; store.set('photos', S.photos); S.yrBig = null; paintSheet(); toast('Removed from Our year');
  },
};
