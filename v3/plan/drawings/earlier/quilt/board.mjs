// the pictures to send: node board.mjs [names] [dpr] → out/*.jpg
import { chromium } from 'playwright'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = '..', T = { '.html': 'text/html', '.jpg': 'image/jpeg', '.png': 'image/png', '.ttf': 'font/ttf' };
export const CSS = `@font-face{font-family:Park;src:url(/mock3/fonts/NationalPark-Bold.ttf);font-weight:700}*{box-sizing:border-box;margin:0}body{margin:0}
.b{background:#E7EAF4;color:#141B44;padding:52px 52px 60px;display:inline-block;font:400 23px/31px Roboto}h1{font:700 58px/64px Park;letter-spacing:-.02em}h2{font:700 34px/38px Park;letter-spacing:-.012em}.sub{font-size:27px;line-height:37px;color:#465079;margin-top:10px;max-width:1420px}
.row{display:flex;gap:44px;align-items:flex-start;margin-top:38px}figure{position:relative}figcaption{margin:0 4px 18px;min-height:106px;width:440px}figcaption span{display:block;color:#465079;margin-top:4px}
.sc{display:block;border-radius:44px;box-shadow:0 0 0 7px #0B1030,0 24px 54px rgba(24,32,84,.3);overflow:hidden;width:448px}.sc img{display:block;width:448px}.cut{-webkit-mask:linear-gradient(#000 94%,transparent);box-shadow:none}
.n{position:absolute;z-index:3;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:20px;background:#fff;color:#141B44;display:grid;place-items:center;font:700 21px/24px Park;box-shadow:0 0 0 3px #141B44,0 6px 12px rgba(20,24,70,.36)}
.lg{display:grid;gap:13px;align-content:start}.lg div{display:flex;gap:14px;align-items:center;font:700 23px/28px Park}.lg i{flex:none;width:40px;height:40px;border-radius:20px;background:#141B44;color:#fff;display:grid;place-items:center;font:700 21px/24px Park}
table{border-collapse:collapse;margin-top:34px}td,th{text-align:left;vertical-align:top;padding:17px 26px 17px 0;border-top:2px solid #C9CFE4;font:400 25px/33px Roboto;width:360px}th{font:700 27px/33px Park;border:0;padding-top:0}td:first-child{font:700 25px/33px Park;width:300px}td.m,th.m{background:#fff;padding-left:26px}`;
const P = (d, n) => { const f = `/${d}/png/${n}-full.png`; return fs.existsSync(ROOT + f) ? f : `/${d}/png/${n}.png`; };
const scr = (src, H = 0, off = 0) => `<div class="sc${H ? ' cut' : ''}" style="${H ? `height:${H}px` : ''}"><img src="${src}" style="${off ? `margin-top:-${off}px` : ''}"></div>`;
const fig = (n, h, s, H = 0, off = 0) => `<figure><figcaption><h2>${h}</h2><span>${s}</span></figcaption>${scr(n.startsWith('/') ? n : P('mock3', n), H, off)}</figure>`;
const dots = L => L.map(([n, x, y]) => `<div class="n" style="left:${x}px;top:${y}px">${n}</div>`).join('');
const pair = (t, s, a, b, A, Bd, legend, H1 = 0, H2 = 0) => `<div class="b"><h1>${t}</h1><p class="sub">${s}</p><div class="row" style="gap:76px"><figure><figcaption style="min-height:0"><h2>Today</h2></figcaption><div style="position:relative">${scr(a, H1)}${dots(A)}</div></figure><figure><figcaption style="min-height:0"><h2>Quilt</h2></figcaption><div style="position:relative">${scr(P('mock3', b), H2)}${dots(Bd)}</div></figure><div class="lg" style="width:340px;margin-top:56px">${legend.map((t, i) => `<div><i>${i + 1}</i><span>${t}</span></div>`).join('')}</div></div></div>`;
const set = (t, s, L) => `<div class="b"><h1>${t}</h1><p class="sub">${s}</p><div class="row">${L.map(x => fig(...x)).join('')}</div></div>`;
const trio = (t, s, a, b, c, H, cap = TRI) => `<div class="b"><h1>${t}</h1><p class="sub">${s}</p><div class="row">${fig(P('mock', a), 'First look', cap[0], H)}${fig(P('mock3', b), 'Quilt, the middle', cap[1], H)}${fig(P('mock2', c), 'Patchwork', cap[2], H)}</div></div>`;
const TRI = ['Same place every time, but every fact looks alike.', 'Same place every time, and every fact has its own shape.', 'Every fact has its own shape, and its own place.'];
export const B = {}; const DK = '/shots/dark/tall/';
B['01 Event page in all three looks'] = trio('One event page, three ways', 'The first look’s straight rows and order, with Patchwork’s shapes and pictures.', 'ev-party', 'ev-party', 'ev-party', 1260);
B['02 Home in all three looks'] = trio('The home screen, three ways', '', 'now-idea', 'now-a', 'now-a', 1500);
export { trio, set, pair, fig, scr, dots, DK, P };
