// 3.16: made-up tickets for the phone test, drawn here: node test/pictures.mjs FOLDER. one.png: a screenshot with a QR code; two.png: a dark one
// with two, the second light on dark; none.png: no code at all; two-pages.pdf: two pages, a code each. No library: a PNG and a PDF written by hand
import fs from 'node:fs'; import zlib from 'node:zlib'; import vm from 'node:vm';
const dir = process.argv[2]; fs.mkdirSync(dir, { recursive: true });
const g = { Uint8ClampedArray, Math, Object }; g.self = g.window = g; vm.createContext(g); vm.runInContext(fs.readFileSync(new URL('../app/src/main/assets/qr.js', import.meta.url), 'utf8') + ';this.QR = typeof QR === "undefined" ? this.QR : QR;', g);
const qr = t => { const q = g.QR.qrcode(0, 'M'); q.addData(t); q.make(); return q; }, crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }), crc = b => { let c = 0xFFFFFFFF; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t, 'latin1'), d]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length, 0); b.copy(o, 4); o.writeUInt32BE(crc(b), b.length + 4); return o; };
const png = (name, W, H, bg, codes, bars) => {
  const px = Buffer.alloc(W * H, bg), box = (x, y, w, h, v) => { for (let Y = y; Y < y + h; Y++) px.fill(v, Y * W + x, Y * W + x + w); };
  for (const [x, y, w, h, v] of bars) box(x, y, w, h, v);
  for (const [t, x, y, s, inv] of codes) { const q = qr(t), n = q.getModuleCount(), m = Math.floor(s / (n + 8)); box(x, y, (n + 8) * m, (n + 8) * m, inv ? 0 : 255); for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) box(x + (k + 4) * m, y + (r + 4) * m, m, m, inv ? 255 : 0); }
  const raw = Buffer.alloc(H * (W + 1)); for (let y = 0; y < H; y++) px.copy(raw, y * (W + 1) + 1, y * W, (y + 1) * W); const h = Buffer.alloc(13); h.writeUInt32BE(W, 0); h.writeUInt32BE(H, 4); h[8] = 8;
  fs.writeFileSync(dir + '/' + name, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
};
const words = v => [[80, 180, 520, 44, v], [80, 260, 340, 30, v], [80, 2060, 420, 40, v], [80, 2130, 260, 30, v]];
png('one.png', 1080, 2340, 242, [['TEST-TICKET-1', 330, 800, 420]], words(30)); png('two.png', 1080, 2340, 18, [['TEST-TICKET-2', 120, 700, 380], ['TEST-TICKET-3', 560, 1400, 380, 1]], words(235)); png('none.png', 1080, 2340, 242, [], [...words(30), ...Array.from({ length: 60 }, (_, i) => [140 + i * 13, 1000, 3 + (i * 7) % 8, 260, 0])]);
png('big.png', 8000, 6000, 236, [['TEST-TICKET-BIG', 3000, 1800, 1500]], [[600, 700, 2600, 200, 30]]);   // as big as a new phone's camera takes them
const page = t => { const q = qr(t), n = q.getModuleCount(), m = 130 / n; let s = '0 g\n'; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) s += (400 + k * m).toFixed(2) + ' ' + (640 - r * m).toFixed(2) + ' ' + (m + .05).toFixed(2) + ' ' + (m + .05).toFixed(2) + ' re\n'; return s + 'f\n72 700 200 14 re 72 670 120 10 re f\n'; };
const S = [page('TEST-PDF-1'), page('TEST-PDF-2')], O = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>', ...[5, 6].map(c => '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ' + c + ' 0 R /Resources << >> >>'), ...S.map(s => '<< /Length ' + s.length + ' >>\nstream\n' + s + 'endstream')];
let pdf = '%PDF-1.4\n'; const at = O.map((o, i) => { const p = pdf.length; pdf += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; return p; }), x = pdf.length; pdf += 'xref\n0 ' + (O.length + 1) + '\n0000000000 65535 f \n' + at.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + (O.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + x + '\n%%EOF\n';
fs.writeFileSync(dir + '/two-pages.pdf', pdf); console.log('made: ' + fs.readdirSync(dir).join(', '));
