'use strict';
// Lexington Family Events 3.0: THE MAP, on his phone (her app keeps the list). A quiet one on top of Find's Near, its pins numbered from home
// out; a tap makes it the whole screen. The map's pictures are OpenStreetMap's, under its rules (operations.osmfoundation.org/policies/tiles):
// the phone fetches them as this app (its own name, no Referer), keeps each one a week or longer and asks only for what is on the screen (no
// prefetch, nothing kept for offline use). The credit stays on the map. Leaflet draws it (vendor/, BSD license), loaded the first time.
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

// ---------- FINDING THE POINTS: one address at a time through the phone's Geocoder ----------
let geoBusy = false, geoRetry = 0;
// true: found, false: no such address (kept two weeks), null: no answer (offline: not kept)
const geoAsk = async q => {
  let at = null; try { const v = JSON.parse(await call(id => A.geocode(id, q), 15000)); if (Array.isArray(v) && Number.isFinite(+v[0]) && Number.isFinite(+v[1]) && Math.abs(v[0]) <= 90 && Math.abs(v[1]) <= 180 && +v[0] !== 0) at = [+(+v[0]).toFixed(5), +(+v[1]).toFixed(5)]; }
  catch (e) { if (!/HTTP 404/.test(e.message)) return null; }
  GEO[geoKey(q)] = at ? [at[0], at[1], now()] : [0, 0, now()]; geoSave(); return !!at;
};
// quietly, while the app is open: the places, and what's on in the next nine days, so "20 minutes away" is about the real place
const geoWant = () => [...new Set([...live().filter(r => !r.deal && r.day <= today() + 9 && !evGeo(r)).map(whereOf), ...IDS.LIST.map(p => IDS.whereOf(p, today())?.a || p.addr)])].filter(q => q && geoDue(q));
const geoIdle = async (max = 60) => {
  if (geoBusy || WEB || BG || !A?.geocode || now() < geoRetry) return; const L = geoWant().slice(0, max); if (!L.length) return;
  geoBusy = true; let n = 0, bad = 0;
  try { for (const q of L) { if (document.visibilityState !== 'visible') break; const x = await geoAsk(q); if (x == null) { if (++bad >= 2) { geoRetry = now() + 60000; break; } } else n++; } } finally { geoBusy = false; }
  if (n && !(S.tab === 'explore' && document.activeElement?.id === 'q')) paint();
};

// ---------- NEAR: what's on by its place, nearest first. The nearest have a number, here and on the map ----------
const nearGroups = (G, Q) => {
  const M = new Map(), at4 = a => a[0].toFixed(3) + ',' + a[1].toFixed(3), put = (at, key, name, m) => { const k = at ? at4(at) : 'x:' + key; return M.get(k) ?? M.set(k, { k, at, name, m, gs: [], pls: [] }).get(k); };
  for (const g of G) put(evGeo(g.r) ?? geoOf(whereOf(g.r)), g.r.place || g.r.title, g.r.place ? shortPlace(g.r.place) : g.r.title, g.v.dr).gs.push(g);
  for (const p of placeHits(Q)) put(geoOf(IDS.whereOf(p, today())?.a || p.addr), p.n, p.n, minsToPl(p)).pls.push(p);
  const L = [...M.values()].sort((a, b) => a.m - b.m || !a.at - !b.at); let n = 0; for (const g of L) if (g.at && near(g.at) && n < 12) g.pin = ++n; S.fnear = L; return L;
};
// 3.2: "These on a map", from Ideas: the places its list shows (its kind, its filters, its day), numbered from home out the same way
const ideaGroups = () => {
  const M = new Map(); for (const o of ideaList(ideaDay())) { if (o.sw.k === 'shut' || o.hard) continue; const p = o.p, at = geoOf(IDS.whereOf(p, today())?.a || p.addr), k = at ? at[0].toFixed(3) + ',' + at[1].toFixed(3) : 'x:' + p.id; (M.get(k) ?? M.set(k, { k, at, name: p.n, m: minsToPl(p), gs: [], pls: [] }).get(k)).pls.push(p); }
  const L = [...M.values()].sort((a, b) => a.m - b.m || !a.at - !b.at); let n = 0; for (const g of L) if (g.at && near(g.at) && n < 12) g.pin = ++n; return L;
};

// ---------- LEAFLET ----------
let FM = null, FMN = null, FML = null;
const leaflet = () => FML ??= new Promise((ok, no) => {
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'vendor/leaflet.css'; document.head.appendChild(css);
  const s = document.createElement('script'); s.src = 'vendor/leaflet.js';
  s.onload = () => (window.L?.map ? ok(window.L) : no(new Error('no map'))); s.onerror = () => { FML = null; no(new Error('no map')); };
  document.head.appendChild(s);
});
const newMap = (LF, el, live1) => {
  const calm = still(), map = LF.map(el, { center: homeAt(), zoom: MAPZ, minZoom: 7, maxZoom: 17, zoomControl: false, attributionControl: false, bounceAtZoomLimits: false, tapTolerance: 20, zoomSnap: .5, zoomAnimation: !calm, fadeAnimation: !calm, markerZoomAnimation: !calm, inertia: !calm, ...(live1 ? {} : { dragging: false, touchZoom: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false, tap: false }) });
  LF.tileLayer('tiles/{z}/{x}/{y}.png', { minZoom: 7, maxZoom: 17, keepBuffer: 1, updateWhenIdle: true }).addTo(map);   // no retina tiles: 4 times the asking
  LF.control.attribution({ position: 'bottomright', prefix: false }).addAttribution('© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors').addTo(map);
  return { el, map, LF, layer: LF.layerGroup().addTo(map) };
};
// the pins: home in gold, the numbers, and (on the big map) the places to go any day as small dots
const pinsOn = (M, groups, { pick = null, dots = [], tap = null } = {}) => {
  const { LF, layer } = M; layer.clearLayers(); const add = (at, html, cls, size, name, k, z) => { const m = LF.marker(at, { icon: LF.divIcon({ className: 'lpin', html: '<span class="pn ' + cls + '">' + html + '</span>', iconSize: [size, size], iconAnchor: [size / 2, size / 2] }), title: name, alt: name, keyboard: !!tap, interactive: !!tap, zIndexOffset: z }); if (tap && k) m.on('click', () => tap(k)); layer.addLayer(m); m.getElement()?.setAttribute('aria-label', name); };
  for (const g of dots) add(g.at, '', 'dotp' + (g.k === pick ? ' lit' : ''), 34, g.pls.map(p => p.n).join(', '), g.k, 0);
  add(homeAt(), ic('home'), 'me', 34, homeName() ? 'Home' : 'Downtown', null, 50);
  for (const g of groups) if (g.at && !g.pin && tap && near(g.at)) add(g.at, '', 'dotp ev' + (g.k === pick ? ' lit' : ''), 34, g.name, g.k, 40);
  for (const g of groups) if (g.at && g.pin) add(g.at, String(g.pin), g.k === pick ? 'lit' : '', 34, g.pin + ', ' + g.name, g.k, g.k === pick ? 1000 : 200 - g.pin);
};
const fitTo = (M, pts, o) => { if (pts.length > 1) M.map.fitBounds(pts, { maxZoom: 14, animate: false, ...o }); else M.map.setView(pts[0] ?? homeAt(), 13, { animate: false }); };
// the quiet one, over Near's line: it doesn't move, a tap opens the big one
const nearMap = () => {
  const host = $('#fnear'); if (!host) return; if (FMN) host.append(FMN.el);
  leaflet().then(LF => {
    if (!host.isConnected) return; if (!FMN) { const el = document.createElement('div'); el.className = 'mapc'; host.append(el); FMN = newMap(LF, el, false); } FMN.map.invalidateSize({ pan: false });
    const L = (S.fnear ?? []).filter(g => g.pin); pinsOn(FMN, L); fitTo(FMN, [homeAt(), ...L.filter(g => g.m < 40).map(g => g.at)], { padding: [34, 34], maxZoom: 13 });
  }).catch(() => { if (host.isConnected) host.remove(); }); geoIdle();
};
// THE BIG ONE: the whole screen, a card for the pin you tapped. What's listed is what the sentence says (from Ideas, S.imap: its places)
const bigMap = () => {
  const Q = readQ(), IG = S.imap ? ideaGroups() : null, groups = IG ? IG.filter(g => g.pin) : nearGroups(onceEach(exploreList(Q)), Q), M0 = new Map(groups.filter(g => g.at).map(g => [g.k, g]));
  const plain = !IG && !Q.words.length && !seasonPack(), dots = IG ? IG.filter(g => !g.pin && g.at && near(g.at)) : []; if (plain) for (const p of placesOn()) { if (hardP(p) || (p.c !== 'trip' && farP(p))) continue; const at = geoOf(IDS.whereOf(p, today())?.a || p.addr); if (!at || !near(at)) continue; const k = at[0].toFixed(3) + ',' + at[1].toFixed(3), g = M0.get(k); if (g) { if (!g.pls.includes(p)) g.pls.push(p); } else { const g2 = { k, at, name: p.n, m: minsToPl(p), gs: [], pls: [p] }; M0.set(k, g2); dots.push(g2); } }
  if (!$('#fmap')) { VIEW.innerHTML = '<div class="pg bmap" data-h="255" data-c=".045" style="--h:255;--c:.045"><div id="fmap" role="region" aria-label="Map of what’s on"></div>' + U.top([IG ? U.rb('adjust', 'iwhere', null, 'Which places') : U.rb('adjust', 'fwho', null, 'Who’s going, and what to leave out')], { l: 'x', act: 'fmap', label: IG ? 'Back to Ideas' : 'Back to the list' }) + '<div id="fmsay"></div><div id="fmcard"></div></div>'; document.documentElement.classList.add('mapon'); FM = null; }
  const el = $('#fmap'), iw = IG ? isayOf(ideaDay()) : null; $('#fmsay').innerHTML = '<p>' + (iw ? U.a(esc(iw[0]), 'iwhere') + iw[1] + ' open ' + U.a(esc(iw[2]), 'iwhen') : findSay(Q)) + '</p>';
  leaflet().then(LF => {
    if (!el.isConnected) return;
    if (FM?.el !== el) { FM = { ...newMap(LF, el, true), pick: null, sig: '' }; FM.map.on('click', () => mapPick(null)); }
    FM.groups = [...groups, ...dots]; FM.dots = dots; FM.gs = groups; const sig = groups.map(g => g.k).join('|'); FM.map.invalidateSize({ pan: false });
    if (FM.pick && !FM.groups.some(g => g.k === FM.pick)) FM.pick = null;
    if (sig !== FM.sig) { FM.sig = sig; if (!FM.pick) FM.pick = groups.find(g => g.pin)?.k ?? null; const pts = groups.filter(g => g.pin && (IG || S.flags.has('trips') || g.m < 40)).map(g => g.at); fitTo(FM, [homeAt(), ...pts], { paddingTopLeft: [40, 120], paddingBottomRight: [40, 260] }); }
    mapRefresh();
  }).catch(() => { if (el.isConnected) el.innerHTML = '<div class="in" style="padding-top:40vh;text-align:center"><h2>The map didn’t open</h2><p class="s" style="margin-top:6px">The list still has everything.</p></div>'; }); geoIdle();
};
const mapRefresh = () => { if (!FM) return; pinsOn(FM, FM.gs, { pick: FM.pick, dots: FM.dots, tap: mapPick }); mapCard(); };
const mapPick = k => { if (!FM) return; FM.pick = k; mapRefresh(); const g = k && FM.groups.find(x => x.k === k), c = $('#fmcard'); if (g && c) FM.map.panInside(g.at, { paddingTopLeft: [40, 130], paddingBottomRight: [40, c.offsetHeight + 60], animate: !still() }); };
const mapCard = () => {
  const c = $('#fmcard'), g = FM?.groups.find(x => x.k === FM.pick); if (!c) return; if (!g) { const n = FM?.gs.filter(x => x.pin).length ?? 0, w = geoWant().length; c.innerHTML = '<div class="mcard"><p class="s">' + (geoBusy && w ? 'Finding ' + nw(w) + ' more on the map.' : n ? (S.imap ? 'Tap a number, or a dot.' : 'Tap a number, or a dot for a place to go any day.') : S.imap ? 'Nothing fits all of that.' : 'Nothing listed for these days.') + '</p></div>'; return; }
  const q = g.gs[0], p = g.pls[0], sw = p ? statusWords(p, ideaDay()) : null, more = g.gs.length + g.pls.length - 1, h = q ? q.r.title : p.n, sub = q ? (q.r.place && !q.r.title.includes(shortPlace(q.r.place)) ? esc(shortPlace(q.r.place)) + '. ' : '') + (q.ok ? '<span class="kw">' + esc(whenG(q)) + '</span> ' : U.c(q.q.k, q.q.sh + '.') + ' ') + esc(priceR(q.r)) : esc(sw.t + '. ' + priceOfP(p));
  const nx = FM.gs.filter(x => x.pin), at = nx.findIndex(x => x.k === g.k), next = nx[at + 1] ?? nx[0];
  c.innerHTML = '<div class="mcard"><button class="row"' + (q ? U.act('open', { id: q.r.id }) : U.act('wplace', { id: p.id, d: ideaDay() })) + '><div class="pc">' + U.pic(q ? artOf(q.r) : artOfP(p)) + '</div><div><h3>' + esc(h) + '</h3><p>' + sub + '</p></div>' + ic('right') + '</button>' + (more > 0 ? '<p class="s" style="margin-top:12px">' + U.a('And ' + plur(more, 'more thing') + ' here', 'fhere', { k: g.k }) + '</p>' : '') + '<div class="hrow" style="margin-top:18px">' + U.btn('Directions', q ? 'dir' : 'idir', { id: q ? q.r.id : p.id }, { i: 'go', em: minsShort(g.m), c: 'w1' }) + (next && next.k !== g.k ? U.btn('Next nearest', 'fmnext', { k: next.k }) : '') + '</div></div>';
};
const mapClose = () => { S.fmap = false; S.imap = false; try { FM?.map.remove(); } catch { } FM = null; };   // also when Ideas is drawn again: its map is left behind
const MAP_ACTS = {
  fmap: () => { const back = S.fmap && S.imap; if (S.fmap) mapClose(); else { S.fmap = true; S.imap = false; } VIEW.innerHTML = ''; if (back) { if (H.at(-1)?.tab === 'ideas') restore(H.pop()); else go('ideas'); return; } paint(); scrollTo(0, 0); },
  fmnext: b => mapPick(b.dataset.k), ideamap: () => { S.imap = true; S.fmap = true; VIEW.innerHTML = ''; go2('explore'); },   // 3.2: the Ideas list's places, and Find's sentence is left as it was
};
