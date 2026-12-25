'use strict';
// Lexington Family Events 2.3: THE MAP in Find, on his phone (her app keeps the list). One pin a place, with what's on there.
// The map's pictures are OpenStreetMap's, under its rules (operations.osmfoundation.org/policies/tiles): the phone fetches them
// as this app (its own name, no Referer), keeps each one a week or longer and asks only for what is on the screen (no prefetch,
// nothing kept for offline use). The credit stays on the map. Leaflet draws it (vendor/, BSD license), loaded the first time the map opens.
// An address becomes a point once, through the phone's own Geocoder, and the point is kept here. His location isn't used.
const MAPC = [38.0406, -84.5037], MAPZ = 11, NEAR = 0.6;   // downtown Lexington; the whole city; about 40 miles, in degrees
const GEO = store.get('geo', {});   // address → [lat, lon, when]; [0, 0, when] when it wasn't found (asked again after 2 weeks)
const geoKey = q => String(q).trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 200);
const geoOf = q => { const g = q ? GEO[geoKey(q)] : null; return g && g[0] ? [g[0], g[1]] : null; };
const evGeo = r => { if (r.src !== 'H' || D.knownOf(r)) return null; const g = aboutOf(r)?.geo; return Array.isArray(g) && g[0] > 33 && g[0] < 43 && g[1] > -92 && g[1] < -78 ? [g[0], g[1]] : null; };   // 2.6: the point his own source gives: no lookup
const geoDue = q => { const g = GEO[geoKey(q)]; return !g || (!g[0] && now() - g[2] > 14 * DAYMS); };
const geoSave = () => { const k = Object.keys(GEO); if (k.length > 500) for (const x of k.sort((a, b) => GEO[a][2] - GEO[b][2]).slice(0, k.length - 500)) delete GEO[x]; store.set('geo', GEO); };
// where an event is, as words the Geocoder knows: a known entrance, the event's own address, or its place and town
const whereOf = r => {
  const k = D.knownOf(r)?.addr; if (k) return k;
  const town = ', ' + (r.town || 'Lexington') + ', KY';
  if (r.src === 'L') { const b = (r.place || aboutOf(r)?.addr || '').split(' · ')[0].replace(/^Lexington Public Library\s*/i, '').trim(); return b ? 'Lexington Public Library ' + b + town : null; }   // the branch, not the room in it
  const a = aboutOf(r)?.addr || r.addr; if (a) return /\bKY\b|Kentucky|\b\d{5}\b|, [A-Z]{2}\b/.test(a) ? a : a + town;
  return r.place ? r.place + town : null;
};
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;   // the phone's Remove animations: no gliding
const near = at => Math.abs(at[0] - MAPC[0]) < NEAR && Math.abs(at[1] - MAPC[1]) < NEAR * 1.3;
// the places on the map: those the search or the season's pick found, or (with neither) all of them, quieter than events
const mapPlaces = () => { const hits = placeHits(); return hits.length || S.q.trim() || seasonPack() ? hits : IDS.LIST.filter(p => !(little() && p.hard)); };
let FM = null, FML = null, geoBusy = false;
const leaflet = () => FML ??= new Promise((ok, no) => {
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'vendor/leaflet.css'; document.head.appendChild(css);
  const s = document.createElement('script'); s.src = 'vendor/leaflet.js';
  s.onload = () => (window.L?.map ? ok(window.L) : no(new Error('no map')));
  s.onerror = () => { FML = null; no(new Error('no map')); };
  document.head.appendChild(s);
});
// group what has a point by its place: [{ k, at, evs: [r], pls: [p] }], and what still needs one
const mapGroups = list => {
  const G = new Map(), want = [], add = (at, key, x) => { const k = at[0].toFixed(4) + ',' + at[1].toFixed(4); let g = G.get(k); if (!g) G.set(k, g = { k, at, evs: [], pls: [] }); g[key].push(x); };
  let none = 0;
  for (const r of list) { const q = whereOf(r); if (!q) { none++; continue; } const at = evGeo(r) ?? geoOf(q); if (at) add(at, 'evs', r); else if (geoDue(q)) want.push(q); }
  for (const p of mapPlaces()) { if (!p.addr) continue; const at = geoOf(p.addr); if (at) add(at, 'pls', p); else if (geoDue(p.addr)) want.push(p.addr); }
  for (const g of G.values()) g.evs.sort(byTime);
  return { groups: [...G.values()], want: [...new Set(want)], none };
};
const mapShell = () => '<div class="fmap" id="fmap" role="region" aria-label="Map of what’s on"><div class="fm-canvas" id="fmcanvas"></div><div class="fm-note" id="fmnote" hidden></div>' +
  '<button class="fm-tog" id="fmlist" data-act="fmap" aria-label="Show the list">' + ic('list') + 'List</button><div class="fm-card" id="fmcard" hidden></div></div>';
const mapSize = () => {
  const el = $('#fmap'); if (!el) return;
  const top = el.getBoundingClientRect().top, tabs = $('#tabs')?.getBoundingClientRect().top ?? innerHeight;
  el.style.height = Math.max(300, Math.round(tabs - 12 - top)) + 'px';
  if (FM?.el === $('#fmcanvas')) FM.map.invalidateSize({ pan: false });
};
addEventListener('resize', () => { if (S.fmap && S.tab === 'explore') mapSize(); });
// the map itself, kept while Find shows it (filters and the search only change the pins)
const mapPaint = list => {
  if (!$('#fmap')) { $('#results').innerHTML = mapShell(); scrollTo(0, 0); }
  VIEW.classList.add('fmapon'); mapSize();
  const el = $('#fmcanvas'), shown = list.slice(0, 160);
  leaflet().then(LF => {
    if (!el.isConnected) return;
    if (FM?.el !== el) {
      try { FM?.map.remove(); } catch { }
      const calm = still(), map = LF.map(el, { center: MAPC, zoom: MAPZ, minZoom: 7, maxZoom: 17, zoomControl: false, attributionControl: false, bounceAtZoomLimits: false, tapTolerance: 20, zoomAnimation: !calm, fadeAnimation: !calm, markerZoomAnimation: !calm, inertia: !calm });
      LF.tileLayer('tiles/{z}/{x}/{y}.png', { minZoom: 7, maxZoom: 17, keepBuffer: 1, updateWhenIdle: true }).addTo(map);   // no retina tiles: 4 times the asking
      LF.control.attribution({ position: 'bottomright', prefix: false }).addAttribution('© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors').addTo(map);
      LF.control.zoom({ position: 'topright', zoomInTitle: 'Zoom in', zoomOutTitle: 'Zoom out' }).addTo(map);
      map.on('click', () => mapPick(null));
      FM = { el, map, LF, layer: LF.layerGroup().addTo(map), pick: null, sig: '', moved: false, auto: false, groups: [], want: [], list: [] };
      map.on('dragstart zoomstart', () => { if (FM && !FM.auto) FM.moved = true; });   // once he moves it, new pins don't move it back
    }
    FM.list = shown; mapRefresh('list'); geoRun();
  }).catch(() => { if (el.isConnected) el.innerHTML = '<div class="fm-fail">' + ic('map') + '<b>The map didn’t open</b><span>The list still has everything.</span></div>'; });
};
// how: 'list' (what's listed may have changed: fit to it), 'done' (the Geocoder finished: fit, unless he moved the map), else just the pins
const mapRefresh = how => {
  if (!FM) return;
  const { groups, want, none } = mapGroups(FM.list), { LF, map, layer } = FM;
  FM.groups = groups; FM.want = want; FM.none = none;
  if (FM.pick && !groups.some(g => g.k === FM.pick)) FM.pick = null;
  layer.clearLayers();
  for (const g of groups) {
    const ev = g.evs.length > 0, k = ev ? D.KINDS[g.evs[0].kind] : null, on = g.k === FM.pick;
    const html = ev ? '<span class="fmp e' + (on ? ' on' : '') + '" style="--kl:' + k.light + ';--kd:' + k.deep + '">' + (g.evs.length > 1 ? '<b>' + g.evs.length + '</b>' : ic(k.icon)) + '</span>'
      : '<span class="fmp p' + (on ? ' on' : '') + '" style="' + kStyle(g.pls[0].cat) + '">' + ic(g.pls[0].cat.icon) + '</span>';
    const name = ev ? (g.evs[0].place || g.evs[0].title) + ', ' + g.evs.length + ' event' + (g.evs.length === 1 ? '' : 's') : g.pls.map(p => p.n).join(', ');
    const m = LF.marker(g.at, { icon: LF.divIcon({ className: 'fmpin', html, iconSize: ev ? [38, 46] : [30, 30], iconAnchor: ev ? [19, 44] : [15, 15] }), title: name, alt: name, keyboard: true, zIndexOffset: on ? 1000 : ev ? 100 : 0 });
    m.on('click', () => mapPick(g.k));
    layer.addLayer(m); m.getElement()?.setAttribute('aria-label', name);
  }
  // fit to the events (near Lexington, unless trips are on) when what's listed changes, and once more when their pins are in, unless he moved it
  const sig = FM.list.map(r => r.id).join('|');
  if (how === 'list' && sig !== FM.sig) { FM.sig = sig; FM.moved = false; }
  if ((how === 'list' || how === 'done') && !FM.moved) {
    const pts = groups.filter(g => g.evs.length && (S.flags.has('trips') || near(g.at))).map(g => g.at);
    FM.auto = true;
    if (pts.length > 1) map.fitBounds(pts, { padding: [40, 40], maxZoom: 14, animate: false }); else if (pts.length === 1) map.setView(pts[0], 13, { animate: false }); else map.setView(MAPC, MAPZ, { animate: false });
    FM.auto = false;
  }
  mapCard(); mapNote();
};
const mapPick = k => {
  if (!FM) return; FM.pick = k; if (k) FM.moved = true; mapRefresh();
  const g = k && FM.groups.find(x => x.k === k), c = $('#fmcard');   // keep the picked pin above its card
  if (g && c) { FM.auto = true; FM.map.panInside(g.at, { paddingTopLeft: [24, 70], paddingBottomRight: [24, c.offsetHeight + 56], animate: !still() }); FM.auto = false; }
};
const mapWhen = r => dayWord(r.day) + (r.start >= 0 ? ' · ' + D.hm(r.start) : '');
const mapCard = () => {
  const c = $('#fmcard'), t = $('#fmlist'), g = FM?.groups.find(x => x.k === FM.pick); if (!c) return;
  c.hidden = !g; if (t) t.hidden = !!g;
  if (!g) { c.innerHTML = ''; return; }
  const first = g.evs[0], name = first ? first.place || first.title : g.pls[0].n, area = first ? first.town || '' : g.pls[0].area ?? '';
  let h = '<div class="fmc-top"><span><b>' + esc(name) + '</b>' + (area ? '<i>' + esc(area) + '</i>' : '') + '</span><button class="round sm" data-act="fmpick" aria-label="Close">' + ic('x') + '</button></div><div class="fmc-rows">';
  for (const r of g.evs.slice(0, 12)) h += '<button class="fmrow" data-act="open" data-id="' + esc(r.id) + '"><span class="fmk" style="--kl:' + D.KINDS[r.kind].light + '"></span><span class="fmt"><b>' + esc(r.title) + '</b><i>' + esc(mapWhen(r)) + (r.free ? ' · Free' : '') + '</i></span>' + ic('right') + '</button>';
  if (g.evs.length > 12) h += '<p class="fmmore">' + (g.evs.length - 12) + ' more here: narrow the dates to see them</p>';
  const day = ideaDay();
  for (const p of g.pls) { const sw = statusWords(p, day); h += '<button class="fmrow" data-act="wplace" data-id="' + p.id + '" data-d="' + day + '"><span class="fmk" style="--kl:' + p.cat.light + '"></span><span class="fmt"><b>' + esc(p.n) + '</b><i>' + esc([p.cat.name, sw.t].filter(Boolean).join(' · ')) + '</i></span>' + ic('right') + '</button>'; }
  c.innerHTML = h + '</div>';
};
const mapNote = (t = null) => {
  const n = $('#fmnote'); if (!n || !FM) return;
  const left = FM.want.length, ev = FM.groups.reduce((s, g) => s + g.evs.length, 0);
  const say = t ?? (geoBusy && left ? 'Finding ' + left + ' more on the map' : FM.stuck ? 'Couldn’t place every pin right now' : !FM.list.length ? 'Nothing listed for these days' : FM.none > 0 && ev > 0 ? ev + ' on the map · ' + FM.none + ' with no address' : '');
  n.hidden = !say; n.textContent = say;
};
// one address at a time through the phone's Geocoder; a "not found" is kept two weeks, no answer (offline) isn't kept
const geoRun = async () => {
  if (geoBusy || WEB || !A?.geocode || !FM?.want.length || now() < (FM.retryAt ?? 0)) return;
  geoBusy = true; mapNote();
  try {
    for (let n = 0; n < 80; n++) {
      if (!S.fmap || S.tab !== 'explore' || !FM) break;
      const q = FM.want.find(x => x && geoDue(x)); if (!q) break;
      let at = null, asked = true;
      try { const v = JSON.parse(await call(id => A.geocode(id, q), 15000)); if (Array.isArray(v) && Number.isFinite(+v[0]) && Number.isFinite(+v[1]) && Math.abs(v[0]) <= 90 && Math.abs(v[1]) <= 180 && +v[0] !== 0) at = [+(+v[0]).toFixed(5), +(+v[1]).toFixed(5)]; }
      catch (e) { asked = /HTTP 404/.test(e.message); }
      if (!asked) break;   // offline: try again the next time the map opens
      GEO[geoKey(q)] = at ? [at[0], at[1], now()] : [0, 0, now()]; geoSave();
      FM.want = FM.want.filter(x => x !== q);
      if (at) mapRefresh(); else mapNote();
    }
  } finally { geoBusy = false; if (FM) { FM.stuck = FM.want.some(x => x && geoDue(x)); if (FM.stuck) FM.retryAt = now() + 60000; mapRefresh('done'); } }   // no answer: a minute before asking again
};
const MAP_ACTS = {
  fmap: () => { S.fmap = !S.fmap; if (!S.fmap) { FM?.map.remove(); FM = null; VIEW.classList.remove('fmapon'); } $('#results').innerHTML = ''; paint(); scrollTo(0, 0); },
  fmpick: () => mapPick(null),
};
