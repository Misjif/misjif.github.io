'use strict';
// Lexington Family Events 2.5: OUR YEAR (idea 8), his phone: each outing you rated, newest first by month, with its score, how it
// went for your little one, your note, and photos of your own. The photos stay on this phone, in the folder Android never backs
// up (Photos.java); the originals stay in your Photos app.
// One of the app's parts: classic scripts that share one scope, loaded in order by index.html (core.js first, shell.js last).
S.photos = store.get('photos', {});   // an outing's key (rateKey) → [photo ids]
const yearList = () => Object.entries(S.history ?? {}).filter(([, h]) => h?.at != null && h.title).map(([k, h]) => ({ k, ...h })).sort((a, b) => b.at - a.at);
const KIDWORD = Object.fromEntries(RKID);
const yearView = () => {
  const L = yearList(), rated = L.filter(x => x.score != null), avg = rated.length ? rated.reduce((s, x) => s + x.score, 0) / rated.length : null;
  let h = '<div class="info-top"><button class="round" data-act="close" aria-label="Back">' + ic('left') + '</button><h1>Our year</h1></div><div class="info-body set yr-body">';
  if (!L.length) return h + '<div class="empty">' + ic('star') + '<b>Your outings land here</b><span>After one, the app asks how it went once you’re home. Each lands here, with room for your note and a photo or two.</span></div></div>';
  h += '<div class="yr-sum"><div><b>' + L.length + '</b><span>outing' + (L.length === 1 ? '' : 's') + '</span></div>' + (avg != null ? '<div><b>' + avg.toFixed(1) + '</b><span>average, of 10</span></div>' : '') +
    '<div><b>' + L.filter(x => x.again).length + '</b><span>to do again</span></div></div>';
  let month = '';
  for (const x of L) {
    const m = D.sayDay(x.at, { month: 'long', year: 'numeric' }), ph = (S.photos[x.k] ?? []).slice(0, 6), note = S.notes?.[x.k] ?? '';
    if (m !== month) { month = m; h += slabel(m); }
    h += '<article class="yr"><div class="yr-top"><div><b>' + esc(x.title) + '</b><i>' + esc(D.sayDay(x.at, { weekday: 'short', month: 'short', day: 'numeric' })) +
      (x.kid ? ' · ' + esc(KIDWORD[x.kid] ?? '') : '') + (x.again ? ' · Go again' : '') + '</i></div>' + (x.score != null ? '<span class="yr-score" aria-label="Rated ' + x.score + ' of 10">' + x.score + '</span>' : x.liked != null ? '<span class="yr-score">' + ic(x.liked ? 'check' : 'x') + '</span>' : '') + '</div>' +
      (note ? '<p class="yr-note">“' + esc(note) + '”</p>' : '') +
      (ph.length ? '<div class="yr-ph">' + ph.map(id => '<button class="yr-pic" data-act="yrbig" data-id="' + esc(id) + '" data-k="' + esc(x.k) + '" aria-label="A photo of it, larger"><img src="photo/' + esc(id) + '.jpg" alt="" loading="lazy"></button>').join('') + '</div>' : '') +
      (A?.pickPhoto && ph.length < 6 ? '<button class="linkbtn" data-act="yrphoto" data-k="' + esc(x.k) + '">' + ic('camera') + (ph.length ? 'Add another photo' : 'Add a photo') + '</button>' : '') + '</article>';
  }
  if (S.yrBig) h += '<div class="yr-big" role="dialog" aria-label="Photo"><img src="photo/' + esc(S.yrBig.id) + '.jpg" alt=""><div class="row"><button class="btn glass" data-act="yrclose">' + ic('x') + 'Close</button><button class="btn glass" data-act="yrdrop">' + (S.yrBig.sure ? 'Tap again to remove it' : 'Remove from Our year') + '</button></div></div>';
  return h + '<p class="snote">Photos stay on this phone only, never backed up or sent. The originals stay in your Photos app.</p></div>';
};
const YEAR_ACTS = {
  year: () => { remember(); S.yrBig = null; S.info = 'year'; SHEET.hidden = false; document.documentElement.classList.add('locked'); paintSheet(); PANEL.scrollTop = 0; deep(); maybeTour(); },
  yrphoto: b => A?.pickPhoto?.(b.dataset.k),
  yrbig: b => { S.yrBig = { id: b.dataset.id, k: b.dataset.k, sure: false }; paintSheet(); },
  yrclose: () => { S.yrBig = null; paintSheet(); },
  yrdrop: () => {
    const g = S.yrBig; if (!g) return; if (!g.sure) { g.sure = true; paintSheet(); return; }
    try { A?.dropPhoto?.(g.id); } catch { }
    S.photos[g.k] = (S.photos[g.k] ?? []).filter(x => x !== g.id); if (!S.photos[g.k].length) delete S.photos[g.k]; store.set('photos', S.photos); S.yrBig = null; paintSheet(); toast('Removed from Our year');
  },
};
const yearPart = () => WEB || !yearList().length ? '' : '<button class="srow yr-link" data-act="year">' + ic('star') + '<span class="sx"><b>Our year</b><small>' + yearList().length + ' outings, with your notes and photos</small></span>' + ic('right') + '</button>';
