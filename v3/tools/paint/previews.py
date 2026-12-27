# 3.5: the picture a text message shows for a Family Events link: one for each painting, so an invitation looks like one before it's
# opened. A painting cut to 1200 x 630 (what message apps show large), its own dark color rising softly from the foot, and the app's
# icon small in the corner (the icon as it is: its two layers, never drawn again here). Under 300 KB, so every app shows it large.
#   python3 v3/tools/paint/previews.py            (from the repository's root; or give the v3 folder: previews.py path/to/v3)
# web/e/pics/<kind>.jpg   from app/src/main/assets/art/<kind>.webp, for every painting there: a new painting gets its picture here
# Which part of the painting stays, and its color, come from ui.js's ART: [hue, strength, across %, down %, …]
import math, os, re, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter

V3 = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
A = os.path.join(V3, 'app', 'src', 'main', 'assets')
OUT = os.path.join(V3, 'web', 'e', 'pics')
W, H, LIMIT = 1200, 630, 300_000

def oklch(l, c, h):   # the page's own colors are OKLCH (e.css): to 8-bit sRGB
    a, b = c * math.cos(math.radians(h)), c * math.sin(math.radians(h))
    l_, m_, s_ = (l + .3963377774 * a + .2158037573 * b) ** 3, (l - .1055613458 * a - .0638541728 * b) ** 3, (l - .0894841775 * a - 1.291485548 * b) ** 3
    rgb = (4.0767416621 * l_ - 3.3077115913 * m_ + .2309699292 * s_, -1.2684380046 * l_ + 2.6097574011 * m_ - .3413193965 * s_, -.0041960863 * l_ - .7034186147 * m_ + 1.707614701 * s_)
    g = lambda v: 12.92 * v if v <= .0031308 else 1.055 * v ** (1 / 2.4) - .055
    return tuple(max(0, min(255, round(g(max(0, v)) * 255))) for v in rgb)

def art_table():   # the paintings' hue and where to look, from ui.js
    src = open(os.path.join(A, 'ui.js'), encoding='utf-8').read()
    body = src[src.index('const ART = {'):]; body = body[:body.index('};')]
    return {m[1]: (float(m[2]), float(m[3]), float(m[4])) for m in re.finditer(r'(\w+): \[(\d+), \.?\d+, (\d+), (\d+), [\d.]+\]', body)}

def icon(size):   # the launcher icon as Android draws it: the background and foreground layers, the middle 72 of their 108, rounded
    res = os.path.join(V3, 'app', 'src', 'main', 'res', 'mipmap-xxxhdpi')
    bg, fg = (Image.open(os.path.join(res, f)).convert('RGBA') for f in ('ic_bg.png', 'ic_fg.png'))
    im = Image.alpha_composite(bg, fg); n = im.width; cut = round(n * 18 / 108)
    im = im.crop((cut, cut, n - cut, n - cut)).resize((size * 4, size * 4), Image.LANCZOS)
    mask = Image.new('L', im.size, 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, im.width - 1, im.height - 1), radius=round(im.width * .24), fill=255)
    im.putalpha(ImageChops.multiply(im.getchannel('A'), mask))
    ring = Image.new('RGBA', im.size, (0, 0, 0, 0)); ImageDraw.Draw(ring).rounded_rectangle((2, 2, im.width - 3, im.height - 3), radius=round(im.width * .24) - 2, outline=(255, 255, 255, 54), width=4)
    return Image.alpha_composite(im, ring).resize((size, size), Image.LANCZOS)

def preview(kind, hue, fy, mark):
    src = Image.open(os.path.join(A, 'art', kind + '.webp')).convert('RGB')
    h = round(src.height * W / src.width); im = src.resize((W, h), Image.LANCZOS)
    top = max(0, min(h - H, round(fy / 100 * h - H / 2))); im = im.crop((0, top, W, top + H)).convert('RGBA')
    # the foot: the page's own dark (e.css, oklch(.172 .03 hue)), from nothing at 46% down to most of the way at the bottom, eased
    foot = Image.new('RGBA', (W, H), oklch(.172, .03, hue) + (0,)); a = Image.new('L', (1, H))
    for y in range(H):
        t = max(0.0, (y / (H - 1) - .46) / .54); a.putpixel((0, y), round(255 * .7 * t * t * (3 - 2 * t)))
    foot.putalpha(a.resize((W, H))); im = Image.alpha_composite(im, foot)
    # the icon, with a soft shadow under it, in the corner where the field is
    s, x, y = mark.width, 46, H - 46 - mark.height
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(sh).rounded_rectangle((x, y + 4, x + s, y + s + 4), radius=round(s * .24), fill=(0, 0, 0, 110))
    im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(7))); im.alpha_composite(mark, (x, y))
    out = os.path.join(OUT, kind + '.jpg'); rgb = im.convert('RGB')
    for q in (90, 86, 82, 78, 74):
        rgb.save(out, 'JPEG', quality=q, optimize=True, progressive=True, subsampling=2)
        if os.path.getsize(out) < LIMIT: break
    return os.path.getsize(out), q

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    T, mark = art_table(), icon(84)
    kinds = sorted(f[:-5] for f in os.listdir(os.path.join(A, 'art')) if f.endswith('.webp'))
    for k in kinds:
        if k not in T: sys.exit('ui.js has no ART entry for the painting ' + k)
        n, q = preview(k, T[k][0], T[k][2], mark)
        print('%-10s %6.1f KB  quality %d' % (k, n / 1000, q))
        if n >= LIMIT: sys.exit(k + ' is over 300 KB')
    for f in os.listdir(OUT):   # a painting that's gone takes its picture with it
        if f.endswith('.jpg') and f[:-4] not in kinds: os.remove(os.path.join(OUT, f))
    print(len(kinds), 'pictures in', os.path.relpath(OUT))
