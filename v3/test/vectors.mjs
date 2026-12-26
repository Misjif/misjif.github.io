// Makes the Home screen widget's pictures from the app's own (icons.js): each line icon and sky glyph as an Android vector drawable.
// node test/vectors.mjs app/src/main/res/drawable
import fs from 'node:fs'; import vm from 'node:vm';
const OUT = process.argv[2], ctx = { Math, console, String, Number, Array, Object }; ctx.globalThis = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(new URL('../app/src/main/assets/icons.js', import.meta.url), 'utf8'), ctx);
const I = ctx.ICONS, attr = (s, k) => (new RegExp('\\s' + k + '="([^"]*)"').exec(s) ?? [])[1];
const n = x => +(+x).toFixed(2);
const circle = (cx, cy, r) => `M${n(cx - r)},${n(cy)}a${n(r)},${n(r)} 0 1,0 ${n(2 * r)},0a${n(r)},${n(r)} 0 1,0 ${n(-2 * r)},0z`;
const rect = (x, y, w, h, rx = 0) => !rx ? `M${x},${y}h${w}v${h}h${-w}z` : `M${n(x + rx)},${y}h${n(w - 2 * rx)}a${rx},${rx} 0 0 1 ${rx},${rx}v${n(h - 2 * rx)}a${rx},${rx} 0 0 1 ${-rx},${rx}h${n(-(w - 2 * rx))}a${rx},${rx} 0 0 1 ${-rx},${-rx}v${n(-(h - 2 * rx))}a${rx},${rx} 0 0 1 ${rx},${-rx}z`;
const color = c => (!c ? null : c === '#fff' ? '#FFFFFFFF' : /^#[0-9A-Fa-f]{6}$/.test(c) ? '#FF' + c.slice(1).toUpperCase() : null);
// one SVG body (paths, circles, rects, groups) as vector paths; line icons are drawn in white with round ends (the widget tints them)
const convert = (body, line) => {
  let out = '', depth = 0;
  for (const m of body.matchAll(/<(\/?)(g|path|circle|rect)\b([^>]*?)(\/?)>/g)) {
    const [, close, tag, a, self] = m;
    if (tag === 'g') { if (close) { out += '</group>'; depth--; continue; } const t = attr(a, 'transform') ?? ''; const tr = /translate\(([-\d.]+)[ ,]+([-\d.]+)\)/.exec(t), sc = /scale\(([-\d.]+)\)/.exec(t), fill = color(attr(a, 'fill'));
      out += `<group${tr ? ` android:translateX="${tr[1]}" android:translateY="${tr[2]}"` : ''}${sc ? ` android:scaleX="${sc[1]}" android:scaleY="${sc[1]}"` : ''}>`; depth++; if (fill) out = out.replace(/<group([^>]*)>$/, `<group$1>`) + `<!--fill ${fill}-->`; continue; }
    const d = tag === 'path' ? attr(a, 'd') : tag === 'circle' ? circle(+attr(a, 'cx'), +attr(a, 'cy'), +attr(a, 'r')) : rect(+attr(a, 'x'), +attr(a, 'y'), +attr(a, 'width'), +attr(a, 'height'), +(attr(a, 'rx') ?? 0));
    const filled = / class="f"/.test(a), fill = color(attr(a, 'fill')), stroke = color(attr(a, 'stroke')), sw = attr(a, 'stroke-width'), op = attr(a, 'stroke-opacity');
    if (line) out += filled ? `<path android:fillColor="#FFFFFFFF" android:pathData="${d}"/>` : `<path android:strokeColor="#FFFFFFFF" android:strokeWidth="1.8" android:strokeLineCap="round" android:strokeLineJoin="round" android:fillColor="#00000000" android:pathData="${d}"/>`;
    else if (stroke) out += `<path android:strokeColor="${stroke}" android:strokeWidth="${sw ?? 1.7}"${op ? ` android:strokeAlpha="${op}"` : ''} android:strokeLineCap="round" android:fillColor="#00000000" android:pathData="${d}"/>`;
    else out += `<path android:fillColor="${fill ?? '@@'}" android:pathData="${d}"/>`;
  }
  // a group's own fill (the snow's dots) goes to its paths that have none
  out = out.replace(/<!--fill (#\w+)-->((?:(?!<\/group>).)*)/g, (_, f, rest) => rest.replaceAll('@@', f));
  return out.replaceAll('@@', '#FFFFFFFF');
};
const vector = (paths, w = 24) => `<?xml version="1.0" encoding="utf-8"?>\n<!-- made by test/vectors.mjs from the app's icons.js -->\n<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="${w}dp" android:height="${w}dp" android:viewportWidth="24" android:viewportHeight="24">${paths}</vector>\n`;
fs.mkdirSync(OUT, { recursive: true });
let n2 = 0;
for (const name of ['mail', 'eye', 'eyeoff', 'parking', 'book', 'ticket', 'gift', 'palette', 'bolt', 'users', 'calendar', 'calx', 'check', 'alert', 'down', 'up', 'right', 'left', 'refresh', 'sunset', 'tag', 'sun', 'sparkle', 'car', 'school', 'people', 'star', 'drop', 'temp', 'info', 'clock', 'pin', 'walk', 'filter', 'shuffle', 'alarm', 'go', 'home', 'moon', 'brief', 'horse', 'tree', 'slide', 'leaf', 'balloon', 'museum', 'bag', 'image']) {
  const svg = I.ic(name), body = svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>'));
  fs.writeFileSync(`${OUT}/wi_${name}.xml`, vector(convert(body, true))); n2++;
}
for (const kind of ['clear', 'partly', 'cloud', 'fog', 'drizzle', 'rain', 'snow', 'storm']) for (const night of [false, true]) {
  if (night && kind !== 'clear' && kind !== 'partly') continue;
  const svg = I.sky(kind, '', night), body = svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>'));
  fs.writeFileSync(`${OUT}/ws_${kind}${night ? '_n' : ''}.xml`, vector(convert(body, false))); n2++;
}
console.log('made', n2, 'pictures in', OUT);
