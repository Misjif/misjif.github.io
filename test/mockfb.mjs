// A stand-in for the Firebase Realtime Database (REST + live stream), on the test machine. The phone reaches it through adb reverse.
import http from 'node:http';
const PORT = 9333; let db = {}; const log = [], streams = new Set();
const parts = p => p.split('/').filter(Boolean);
const getAt = p => { let o = db; for (const k of parts(p)) { if (o == null || typeof o !== 'object') return null; o = o[k]; } return o === undefined ? null : o; };
const setAt = (p, v) => { const ks = parts(p); let o = db; for (const k of ks.slice(0, -1)) { if (typeof o[k] !== 'object' || o[k] === null) o[k] = {}; o = o[k]; } if (v === null) delete o[ks.at(-1)]; else o[ks.at(-1)] = v; };
const tell = p => { for (const s of streams) if (p.startsWith(s.p) || s.p.startsWith(p)) s.r.write(`event: put\ndata: ${JSON.stringify({ path: '/', data: getAt(s.p) })}\n\n`); };
http.createServer((q, r) => {
  const h = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,PUT,PATCH,DELETE,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
  if (q.method === 'OPTIONS') { r.writeHead(204, h); return r.end(); }
  const u = new URL(q.url, 'http://x'), p = decodeURIComponent(u.pathname).replace(/\.json$/, ''), room = parts(p)[0] || '';
  let body = ''; q.on('data', c => body += c); q.on('end', () => {
    if (p === '/_log') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify(log)); }
    if (p === '/_db') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify(db)); }
    if (p === '/_seed') { setAt(u.searchParams.get('at'), JSON.parse(body)); tell(u.searchParams.get('at')); r.writeHead(200); return r.end('ok'); }
    log.push({ m: q.method, p, t: Date.now(), n: body.length, sse: /event-stream/.test(q.headers.accept || '') });
    if (room.length < 12) { r.writeHead(401, { ...h, 'content-type': 'application/json' }); return r.end('{"error":"Permission denied"}'); }
    if (q.method === 'GET' && /event-stream/.test(q.headers.accept || '')) { r.writeHead(200, { ...h, 'content-type': 'text/event-stream', 'cache-control': 'no-cache' }); const s = { p, r }; streams.add(s); r.write(`event: put\ndata: ${JSON.stringify({ path: '/', data: getAt(p) })}\n\n`); r.on('close', () => streams.delete(s)); return; }
    if (q.method === 'GET') { r.writeHead(200, { ...h, 'content-type': 'application/json' }); return r.end(JSON.stringify(getAt(p))); }
    if (q.method === 'PUT' || q.method === 'DELETE') { const v = q.method === 'PUT' ? JSON.parse(body) : null; setAt(p, v); tell(p); r.writeHead(200, { ...h, 'content-type': 'application/json' }); return r.end(JSON.stringify(v)); }
    r.writeHead(405, h); r.end();
  });
}).listen(PORT, '127.0.0.1', () => console.log('stand-in database on', PORT));
