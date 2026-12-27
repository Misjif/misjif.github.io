// 3.6, plan 10-parking.md step P2: real OpenStreetMap answers for the parking tests, asked ONCE, politely, from the build machine
// (the phone asks the same server by itself; these are only for the tests and the list of right answers). Run by the workflow on a
// commit that says [parking answers]:   node tools/park/ask.mjs tools/park/venues.json out/build/park
// Polite: one request at a time, the test's own name in User-Agent, a pause between venues, and a long wait after a 429 or a 504.
// The data is © OpenStreetMap contributors, under the ODbL (openstreetmap.org/copyright).
import fs from 'node:fs';
import path from 'node:path';

const [vf, out] = process.argv.slice(2), V = JSON.parse(fs.readFileSync(vf, 'utf8'));
const UA = 'LexFamilyEvents-tests/3.6 (github.com/misjif/misjif.github.io; one-time parking test data)';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const r5 = x => +(+x).toFixed(5);
// the tags the app reads, and nothing else
const KEEP = /^(name|amenity|parking|access|fee|fee:conditional|charge|maxstay|operator|opening_hours|capacity|capacity:disabled|surface|highway|railway|ref|layer|entrance|bridge|tunnel|lit|supervised|covered|lanes|service)$/;
// the same question the app asks (plan 10-parking.md, "Asking the map")
const QUERY = (la, lo, r) => `[out:json][timeout:25];nwr["amenity"="parking"](around:${r},${la},${lo});out tags center qt 400;node["amenity"="parking_entrance"](around:${r},${la},${lo});out body qt 200;way["highway"~"^(motorway|trunk)$"](around:${r},${la},${lo});out geom qt 100;way["railway"="rail"](around:${r},${la},${lo});out geom qt 50;way["highway"~"^(primary|secondary)$"](around:${r},${la},${lo});out geom qt 300;`;

const geocode = async q => {
  const r = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=us&q=' + encodeURIComponent(q), { headers: { 'User-Agent': UA, 'Accept-Language': 'en' } });
  if (!r.ok) throw new Error('nominatim ' + r.status);
  const j = await r.json(); return j[0] ? { at: [r5(j[0].lat), r5(j[0].lon)], name: j[0].display_name } : null;
};
const overpass = async q => {
  for (let i = 0; i < 3; i++) {
    let r, t = '';
    try { r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q) }); t = await r.text(); }
    catch (e) { await sleep(30000); continue; }
    if (r.status === 429 || r.status === 504) { await sleep(30000 * (i + 1)); continue; }
    return { status: r.status, text: t };
  }
  return { status: 0, text: '' };
};
const trim = e => ({
  type: e.type, id: e.id,
  ...(e.lat != null ? { lat: r5(e.lat), lon: r5(e.lon) } : {}),
  ...(e.center ? { center: { lat: r5(e.center.lat), lon: r5(e.center.lon) } } : {}),
  ...(e.geometry ? { geometry: e.geometry.map(p => ({ lat: r5(p.lat), lon: r5(p.lon) })) } : {}),
  tags: Object.fromEntries(Object.entries(e.tags ?? {}).filter(([k]) => KEEP.test(k))),
});

fs.mkdirSync(out, { recursive: true });
const sum = [];
for (const v of V) {
  let geo = null;
  for (const q of [].concat(v.q)) { try { geo = await geocode(q); } catch (e) { sum.push(v.id + ': geocode failed, ' + e.message); } await sleep(1200); if (geo) break; }
  if (!geo) { sum.push(v.id + ': no point found'); continue; }
  const a = await overpass(QUERY(geo.at[0], geo.at[1], 900));
  let j = null; try { j = JSON.parse(a.text); } catch { }
  const els = Array.isArray(j?.elements) ? j.elements : null, n = k => (els ?? []).filter(k).length;
  const rec = { note: '© OpenStreetMap contributors, ODbL (openstreetmap.org/copyright)', venue: v, geo, asked: new Date().toISOString(), status: a.status, remark: j?.remark ?? (els ? '' : 'not JSON or no elements: ' + a.text.slice(0, 160)), elements: (els ?? []).map(trim) };
  fs.writeFileSync(path.join(out, v.id + '.json'), JSON.stringify(rec));
  sum.push(`${v.id}: ${geo.at.join(',')} (${geo.name.split(',').slice(0, 3).join(',')}) HTTP ${a.status}; lots ${n(e => e.tags?.amenity === 'parking')}, entrances ${n(e => e.tags?.amenity === 'parking_entrance')}, big roads ${n(e => /^(motorway|trunk)$/.test(e.tags?.highway))}, busy streets ${n(e => /^(primary|secondary)$/.test(e.tags?.highway))}, rail ${n(e => e.tags?.railway)}${rec.remark ? '; REMARK ' + rec.remark : ''}`);
  await sleep(8000);
}
fs.writeFileSync(path.join(out, 'summary.txt'), sum.join('\n') + '\n');
console.log(sum.join('\n'));
