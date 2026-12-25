# One painted farm scene for each kind of event, by the app's own painter (paint.py), with a few new things standing in the field.
import math, sys, inspect, numpy as np, cv2, cairolite as cairo, paint
from paint import *
SRC = inspect.getsource(paint.scene)
def cut(a, b, new):   # swap a stretch of the painter's scene for a hook
    global SRC; i = SRC.index(a); j = SRC.index(b, i); SRC = SRC[:i] + new + SRC[j:]
SRC = SRC.replace('def scene(', 'def land(').replace("noprecip=False):", "noprecip=False, cabin=True, back=None, mid_=None, fence=True, over_=None, oak=True, PALX=None):", 1).replace("P = PAL[phase];", "P = {**PAL[phase], **(PALX or {})};", 1)
cut("    evergreen(L, W * .615", "    # trees on the near rise", """    if cabin:
        evergreen(L, W * .615, float(mid[int(W * .615)]) + 3, 52 * s, P['tree'])
        L.color(P['house']); c.rectangle(hx - 30 * s, hy - 26 * s, 60 * s, 26 * s); c.fill()
        L.color(P['roof']); c.move_to(hx - 36 * s, hy - 25 * s); c.line_to(hx, hy - 50 * s); c.line_to(hx + 36 * s, hy - 25 * s); c.close_path(); c.fill()
        c.rectangle(hx + 14 * s, hy - 52 * s, 7 * s, 16 * s); c.fill()
    bx, by = W * 2, 0
""")
SRC = SRC.replace("    img = L.onto(img, .35)\n    img = fill_below(img, mid,", "    img = L.onto(img, .35)\n    if back: img = back(img, glow, W, H, s, mid, P, rng)\n    img = fill_below(img, mid,", 1)
SRC = SRC.replace("if P['window'] != '#6A6156':", "if cabin and P['window'] != '#6A6156':", 1).replace("    if P['lights']:", "    if cabin and P['lights']:", 1).replace("    if P.get('warmfield'):", "    if cabin and P.get('warmfield'):", 1)
SRC = SRC.replace("    tree(L, W * .935, Y + H * .15, H * .27", "    if oak: tree(L, W * .935, Y + H * .15, H * .27", 1)
SRC = SRC.replace("    # a far fence by the cabin\n", "    if mid_: img = mid_(img, glow, W, H, s, mid, P, rng)\n    # a far fence by the cabin\n", 1)
SRC = SRC.replace("    for x in posts:\n", "    if not fence: L.ctx.new_path()\n    for x in (posts if fence else []):\n", 1).replace("    for off, th in ((44, 7), (24, 7)):", "    for off, th in (((44, 7), (24, 7)) if fence else ()):", 1)
SRC = SRC.replace("    for x in np.arange(W * .44, W * .84, 16 * s):", "    if not farfence: L.color(P['fence'], 0)\n    for x in np.arange(W * .44, W * .84, 16 * s):", 1).replace("oak=True, PALX", "oak=True, farfence=True, PALX", 1)
SRC = SRC.replace("    if P.get('bokeh'):", "    if over_: img = over_(img, glow, W, H, s, base, P, rng)\n    if P.get('bokeh'):", 1)
SRC = SRC.replace('    for bx, by, bw, bh, nb in banks:', '    banks = BANKS if BANKS is not None else banks\n    for bx, by, bw, bh, nb in banks:', 1); BANKS = None
exec(compile(SRC, 'land', 'exec'), globals())
BULB = ['#FFE3A6', '#FFD08A', '#FF9C7E', '#A6E4FF', '#FFE3A6', '#B9F2C8']
def bulbs(glow, pts, r, cols=BULB):
    for i, (x, y) in enumerate(pts): glow.color(cols[i % len(cols)], 1); glow.ctx.arc(x, y, r, 0, 2 * math.pi); glow.ctx.fill()
def swag(L, glow, x0, y0, x1, y1, sag, n, s, col, r=2.2):
    c = L.ctx; L.color(col, .9); c.set_line_width(1.3 * s); c.move_to(x0, y0); mx, my = (x0 + x1) / 2, (y0 + y1) / 2 + sag * 2; c.curve_to(x0 + (mx - x0) * .67, y0 + (my - y0) * .67, x1 + (mx - x1) * .67, y1 + (my - y1) * .67, x1, y1); c.stroke()
    bulbs(glow, [((1 - t) ** 2 * x0 + 2 * (1 - t) * t * mx + t * t * x1, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * my + t * t * y1 + 2 * s) for t in np.linspace(.04, .96, n)], r * s)
def shade(L, g): L.ctx.set_source(g)
def C(h, a=1.0): c = rgb(h); return (float(c[0]), float(c[1]), float(c[2]), a)

# ---- Storytime: the farm standing on the pages of an open book
def book(img, glow, W, H, s, base, P, rng):
    L = Layer(W, H); c = L.ctx; mx = W * .5; far, near = H * .69, H * .955; hw = W * .425
    # the ground's shadow, the cover, then the block of pages, then the two top pages
    def page(side, dy=0, dx=0):
        e = mx + side * (hw + dx); f = mx + side * (hw * .84 + dx)
        c.move_to(mx, far + 16 * s + dy); c.curve_to(mx + side * hw * .16, far - 20 * s + dy, mx + side * hw * .52, far - 16 * s + dy, f, far + 4 * s + dy)
        c.line_to(e, near - 34 * s + dy); c.curve_to(mx + side * hw * .62, near - 66 * s + dy, mx + side * hw * .2, near - 62 * s + dy, mx, near - 14 * s + dy); c.close_path()
    L.color('#060A1C', .55); c.save(); c.translate(mx, near - 6 * s); c.scale(1, .1); c.arc(0, 0, hw * 1.12, 0, 2 * math.pi); c.restore(); c.fill(); img = L.onto(img, 9 * s)
    L = Layer(W, H); c = L.ctx
    for side in (-1, 1): L.color('#7C2F38'); page(side, 15 * s, 9 * s); c.fill()
    for k in range(9, 0, -1):
        for side in (-1, 1): L.color('#D9C8A6' if k % 2 else '#B9A683'); page(side, k * 1.35 * s, k * .35 * s); c.fill()
    for side in (-1, 1):
        g = cairo.linear(mx, 0, mx + side * hw, 0); g.stop(0, *C('#A98F6C')); g.stop(.07, *C('#E6D3AE')); g.stop(.3, *C('#FFF3D8')); g.stop(1, *C('#E9D7B4')); shade(L, g); page(side); c.fill()
    # lines of a story, kept clear of the middle
    for side in (-1, 1):
        for r in range(4):
            y = near - (62 - r * 11) * s; k = (y - far) / (near - far); w0, w1 = .17, .80 + .07 * k - (.22 if r == 3 else 0)
            L.color('#8D7A5C', .5); c.set_line_width(2.1 * s); c.move_to(mx + side * hw * (w0 if side > 0 else w1), y - 8 * s); c.curve_to(mx + side * hw * .4, y - 16 * s, mx + side * hw * .55, y - 15 * s, mx + side * hw * (w1 if side > 0 else w0), y - 3 * s); c.stroke()
    img = L.onto(img, .3)
    # what stands on the pages: a tree, the cabin, an evergreen, a short fence
    L = Layer(W, H); c = L.ctx; gy = lambda x: far + 12 * s
    ty = far + 10 * s; tree(L, mx - hw * .5, ty + 6 * s, H * .4, '#241F3A', rng, depth=9, spread=.6)
    hx, hy = mx + hw * .42, far + 14 * s; k = 1.75 * s
    evergreen(L, hx - 74 * s, hy + 1 * s, 88 * s, '#241F3A'); evergreen(L, hx + 82 * s, hy - 2 * s, 62 * s, '#241F3A')
    L.color('#2E2A48'); c.rectangle(hx - 30 * k, hy - 26 * k, 60 * k, 26 * k); c.fill(); L.color('#241F3A'); c.move_to(hx - 37 * k, hy - 25 * k); c.line_to(hx, hy - 52 * k); c.line_to(hx + 37 * k, hy - 25 * k); c.close_path(); c.fill(); c.rectangle(hx + 14 * k, hy - 54 * k, 7 * k, 18 * k); c.fill()
    c.set_line_width(3 * s); L.color('#241F3A')
    for i in range(6): x = mx - hw * .29 + i * 19 * s; c.move_to(x, hy + 1 * s); c.line_to(x, hy - 21 * s); c.stroke()
    c.set_line_width(2.2 * s)
    for o in (16, 8): c.move_to(mx - hw * .31, hy - o * s); c.line_to(mx - hw * .31 + 104 * s, hy - o * s); c.stroke()
    img = L.onto(img, .3)
    # the lamp-lit house, and its light on the paper
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); d = np.hypot((xx - hx) / (W * .2), (yy - (hy + 16 * s)) / (H * .1)); img = img + rgb('#FFB45E') * (np.exp(-d * d) * .16)[..., None]
    for wx in (-18, -2): glow.color('#FFC67A', .95); glow.ctx.rectangle(hx + wx * k, hy - 19 * k, 9 * k, 9 * k); glow.ctx.fill()
    glow.color('#FFC67A', .85); glow.ctx.rectangle(hx + 12 * k, hy - 19 * k, 8 * k, 19 * k); glow.ctx.fill()
    return img

# ---- Shows: a striped tent, lit from inside
def tent(img, glow, W, H, s, mid, P, rng):
    cx, gy = W * .56, H * .80; hw, ew = W * .255, W * .285; top, eave = H * .27, H * .555
    L = Layer(W, H); c = L.ctx; n = 12
    post = [(cx - W * .40, gy + 4 * s, H * .50), (cx + W * .385, gy + 2 * s, H * .51)]
    for px, py, pt in post: L.color(P['fence']); c.set_line_width(5 * s); c.move_to(px, py); c.line_to(px, pt); c.stroke()
    for px, py, pt in post: swag(L, glow, cx, top + 8 * s, px, pt, 34 * s, 13, s, '#2A2F55', 2.6)
    for i in range(n):     # walls
        a, b = -1 + 2 * i / n, -1 + 2 * (i + 1) / n; L.color('#B8404E' if i % 2 else '#F7DDBB'); c.move_to(cx + a * hw, eave - 4 * s); c.line_to(cx + b * hw, eave - 4 * s); c.line_to(cx + b * hw * 1.02, gy); c.line_to(cx + a * hw * 1.02, gy); c.close_path(); c.fill()
    g = cairo.linear(cx - hw, 0, cx + hw, 0); g.stop(0, *C('#0B0F28', .62)); g.stop(.32, *C('#0B0F28', .08)); g.stop(.5, *C('#0B0F28', 0)); g.stop(.68, *C('#0B0F28', .08)); g.stop(1, *C('#0B0F28', .62)); shade(L, g); c.rectangle(cx - hw * 1.03, eave - 6 * s, hw * 2.06, gy - eave + 8 * s); c.fill()
    # the way in
    L.color('#2A1420'); c.move_to(cx - 40 * s, gy); c.curve_to(cx - 38 * s, gy - 70 * s, cx - 16 * s, eave + 22 * s, cx, eave + 10 * s); c.curve_to(cx + 16 * s, eave + 22 * s, cx + 38 * s, gy - 70 * s, cx + 40 * s, gy); c.close_path(); c.fill()
    for i in range(n):     # roof, falling in a curve to the eave
        a, b = -1 + 2 * i / n, -1 + 2 * (i + 1) / n; L.color('#C74B58' if i % 2 else '#FFE9CB')
        c.move_to(cx, top); c.curve_to(cx + a * ew * .16, top + (eave - top) * .5, cx + a * ew * .62, eave - 26 * s, cx + a * ew, eave); c.line_to(cx + b * ew, eave); c.curve_to(cx + b * ew * .62, eave - 26 * s, cx + b * ew * .16, top + (eave - top) * .5, cx, top); c.close_path(); c.fill()
        m = (a + b) / 2; c.move_to(cx + a * ew, eave - 1 * s); c.curve_to(cx + a * ew, eave + 24 * s, cx + b * ew, eave + 24 * s, cx + b * ew, eave - 1 * s); c.close_path(); c.fill()
    g = cairo.linear(cx - ew, 0, cx + ew, 0); g.stop(0, *C('#0B0F28', .58)); g.stop(.36, *C('#0B0F28', .06)); g.stop(.55, *C('#0B0F28', 0)); g.stop(1, *C('#0B0F28', .55)); shade(L, g); c.move_to(cx, top); c.curve_to(cx - ew * .16, top + (eave - top) * .5, cx - ew * .62, eave - 26 * s, cx - ew, eave); c.line_to(cx - ew, eave + 18 * s); c.line_to(cx + ew, eave + 18 * s); c.line_to(cx + ew, eave); c.curve_to(cx + ew * .62, eave - 26 * s, cx + ew * .16, top + (eave - top) * .5, cx, top); c.close_path(); c.fill()
    L.color('#3A2436'); c.set_line_width(3.4 * s); c.move_to(cx, top + 2 * s); c.line_to(cx, top - 34 * s); c.stroke(); L.color('#FFC75A'); c.move_to(cx, top - 34 * s); c.curve_to(cx + 14 * s, top - 40 * s, cx + 24 * s, top - 22 * s, cx + 40 * s, top - 28 * s); c.line_to(cx + 34 * s, top - 14 * s); c.curve_to(cx + 22 * s, top - 10 * s, cx + 12 * s, top - 24 * s, cx, top - 16 * s); c.close_path(); c.fill()
    img = L.onto(img, .35); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = np.hypot((xx - cx) / (hw * 1.05), (yy - (eave + (gy - eave) * .5)) / (H * .17)); img = img * (1 + rgb('#FFB765') * (np.exp(-d * d * 1.3) * .75)[..., None])
    glow.color('#FFB55C', .75); gc = glow.ctx; gc.move_to(cx - 28 * s, gy); gc.curve_to(cx - 26 * s, gy - 52 * s, cx - 10 * s, eave + 40 * s, cx, eave + 30 * s); gc.curve_to(cx + 10 * s, eave + 40 * s, cx + 26 * s, gy - 52 * s, cx + 28 * s, gy); gc.close_path(); gc.fill()
    d = np.hypot((xx - cx) / (W * .24), (yy - (gy + 10 * s)) / (H * .05)); img = img + rgb('#FFB45E') * (np.exp(-d * d) * .3 * ss(gy - 6 * s, gy + 34 * s, yy))[..., None]
    return img

# ---- Family fun: a wheel over the trees
def wheel(img, glow, W, H, s, mid, P, rng):
    cx, cy, r = W * .60, H * .375, H * .25; gy = float(mid[int(cx)]) + 6 * s; L = Layer(W, H); c = L.ctx; dk = '#1B1F42'
    L.color(dk); c.set_line_width(8 * s)
    for k in (-1, 1): c.move_to(cx, cy); c.line_to(cx + k * r * .46, gy); c.stroke()
    c.set_line_width(4 * s); c.move_to(cx - r * .27, cy + (gy - cy) * .6); c.line_to(cx + r * .27, cy + (gy - cy) * .6); c.stroke()
    L.color('#3A4274'); c.set_line_width(1.6 * s); N = 14
    for i in range(N * 2): a = i * math.pi / N; c.move_to(cx, cy); c.line_to(cx + math.cos(a) * r, cy + math.sin(a) * r); c.stroke()
    L.color('#59639C')
    for rr, w in ((1, 4.4), (.9, 2.2), (.44, 2)): c.set_line_width(w * s); c.arc(cx, cy, r * rr, 0, 2 * math.pi); c.stroke()
    L.color(dk); c.arc(cx, cy, 13 * s, 0, 2 * math.pi); c.fill()
    cab = ['#E96A6A', '#F2B84B', '#58B99A', '#6EA6E8', '#A98BE6', '#F08FB0']
    for i in range(N):
        a = i * 2 * math.pi / N + .1; x, y = cx + math.cos(a) * r, cy + math.sin(a) * r; L.color(dk); c.set_line_width(2 * s); c.move_to(x, y); c.line_to(x, y + 8 * s); c.stroke()
        L.color(cab[i % 6]); c.move_to(x - 13 * s, y + 10 * s); c.line_to(x + 13 * s, y + 10 * s); c.curve_to(x + 12 * s, y + 27 * s, x - 12 * s, y + 27 * s, x - 13 * s, y + 10 * s); c.close_path(); c.fill(); c.move_to(x - 15 * s, y + 8 * s); c.curve_to(x - 10 * s, y - 5 * s, x + 10 * s, y - 5 * s, x + 15 * s, y + 8 * s); c.close_path(); c.fill()
    # a booth and a string of lights to it
    bx, by = W * .265, float(mid[int(W * .265)]) + 9 * s
    for i in range(6): L.color('#C74B58' if i % 2 else '#FFE9CB'); c.move_to(bx + (i - 3) * 13 * s, by - 34 * s); c.line_to(bx + (i - 2) * 13 * s, by - 34 * s); c.line_to(bx + (i - 2) * 9 * s, by - 56 * s); c.line_to(bx + (i - 3) * 9 * s, by - 56 * s); c.close_path(); c.fill()
    L.color('#2C2F55'); c.rectangle(bx - 34 * s, by - 34 * s, 68 * s, 34 * s); c.fill(); glow.color('#FFC67A', .8); glow.ctx.rectangle(bx - 26 * s, by - 29 * s, 52 * s, 13 * s); glow.ctx.fill()
    swag(L, glow, bx + 36 * s, by - 46 * s, cx - r * .46, gy - 60 * s, 20 * s, 12, s, '#2A2F55', 2)
    img = L.onto(img, .35)
    bulbs(glow, [(cx + math.cos(a) * r * .95, cy + math.sin(a) * r * .95) for a in np.linspace(0, 2 * math.pi, 45)[:-1]], 2.6 * s, ['#FFE3A6', '#FFD08A']); bulbs(glow, [(cx + math.cos(a) * r * .44, cy + math.sin(a) * r * .44) for a in np.linspace(0, 2 * math.pi, 17)[:-1]], 2 * s, ['#FF9C7E', '#A6E4FF'])
    return img

# ---- Make and learn: a fence of colored pencils, and one brush
def pencils(img, glow, W, H, s, base, P, rng):
    L = Layer(W, H); c = L.ctx; cols = ['#E4575C', '#F0A13C', '#F6CF4F', '#5DB58B', '#3F9FC4', '#5A78D6', '#8E6BD0', '#E07AA8', '#E4575C', '#F0A13C', '#5DB58B', '#3F9FC4', '#8E6BD0']; w = 46 * s; gap = 18 * s; n = 13; x0 = (W - n * w - (n - 1) * gap) / 2
    dark = lambda h, k: '#%02X%02X%02X' % tuple(int(v * 255 * k) for v in rgb(h)); lite = lambda h, k: '#%02X%02X%02X' % tuple(int(255 * (v + (1 - v) * k)) for v in rgb(h))
    img = L.onto(img); hs = [.60, .555, .585, .53, .575, .545, .60, .56, .59, .54, .58, .55, .60]
    for i in range(n):
        x = x0 + i * (w + gap); t = H * hs[i]; b = H + 6; col = cols[i]; cone = 46 * s
        if i == 9:   # the brush: a wooden handle, a silver band, and bristles dipped in blue
            L.color('#B98754'); c.move_to(x + w * .22, b); c.line_to(x + w * .28, t + 80 * s); c.line_to(x + w * .72, t + 80 * s); c.line_to(x + w * .78, b); c.close_path(); c.fill(); L.color('#8C6239'); c.move_to(x + w * .56, b); c.line_to(x + w * .56, t + 80 * s); c.line_to(x + w * .72, t + 80 * s); c.line_to(x + w * .78, b); c.close_path(); c.fill()
            L.color('#C9D0DE'); c.rectangle(x + w * .2, t + 52 * s, w * .6, 32 * s); c.fill(); L.color('#8F98AC'); c.rectangle(x + w * .58, t + 52 * s, w * .22, 32 * s); c.fill(); L.color('#8F98AC'); c.rectangle(x + w * .2, t + 60 * s, w * .6, 3 * s); c.fill(); c.rectangle(x + w * .2, t + 72 * s, w * .6, 3 * s); c.fill()
            L.color('#5B3B26'); c.move_to(x + w * .2, t + 53 * s); c.curve_to(x + w * .0, t + 20 * s, x + w * .3, t + 4 * s, x + w * .52, t - 30 * s); c.curve_to(x + w * .7, t + 4 * s, x + w * 1.0, t + 20 * s, x + w * .8, t + 53 * s); c.close_path(); c.fill(); L.color('#3F7FD6'); c.move_to(x + w * .16, t + 20 * s); c.curve_to(x + w * .26, t + 4 * s, x + w * .4, t - 8 * s, x + w * .52, t - 30 * s); c.curve_to(x + w * .64, t - 8 * s, x + w * .78, t + 4 * s, x + w * .86, t + 20 * s); c.curve_to(x + w * .66, t + 13 * s, x + w * .4, t + 28 * s, x + w * .16, t + 20 * s); c.close_path(); c.fill(); continue
        for a, e, k in ((0, .28, lite(col, .26)), (.28, .7, col), (.7, 1, dark(col, .72))): L.color(k); c.rectangle(x + a * w - .5, t + cone, (e - a) * w + 1, b - t - cone); c.fill()
        L.color('#EBCB9B'); c.move_to(x, t + cone); c.line_to(x + w * .5, t - 8 * s); c.line_to(x + w, t + cone); c.close_path(); c.fill(); L.color('#C9A06C'); c.move_to(x + w * .66, t + cone); c.line_to(x + w * .5, t - 8 * s); c.line_to(x + w, t + cone); c.close_path(); c.fill()
        for a, e, k in ((0, .28, lite(col, .26)), (.28, .7, col), (.7, 1, dark(col, .72))): L.color(k); m = (a + e) / 2 * w; c.move_to(x + a * w - .5, t + cone + 1); c.curve_to(x + a * w, t + cone + 1, x + m, t + cone - 13 * s, x + e * w + .5, t + cone + 1); c.close_path(); c.fill()
        L.color(col); c.move_to(x + w * .335, t + 10 * s); c.line_to(x + w * .5, t - 8 * s); c.line_to(x + w * .665, t + 10 * s); c.curve_to(x + w * .56, t + 14 * s, x + w * .44, t + 14 * s, x + w * .335, t + 10 * s); c.close_path(); c.fill()
    # one rail behind the points keeps it a fence
    R = Layer(W, H); R.color(P['fence']); R.ctx.set_line_width(13 * s); R.ctx.move_to(-10, H * .80); R.ctx.line_to(W + 10, H * .79); R.ctx.stroke(); R.color(P['fence_lit'], .5); R.ctx.set_line_width(2 * s); R.ctx.move_to(-10, H * .80 - 6 * s); R.ctx.line_to(W + 10, H * .79 - 6 * s); R.ctx.stroke()
    img = R.onto(img, .3); img = L.onto(img, .3)
    yy = np.arange(H, dtype=np.float32)[:, None, None]; return img * (1 - .34 * ss(H * .72, H, yy))

# ---- Get moving: a kite over a path up the hill
def kite(img, glow, W, H, s, base, P, rng):
    yy = float(H * .665); L = Layer(W, H); c = L.ctx; L.color('#D8CFAE', .95)   # the path, winding up to the ridge
    c.move_to(W * .30, H + 4); c.curve_to(W * .33, H * .90, W * .62, H * .88, W * .53, H * .775); c.curve_to(W * .485, H * .725, W * .36, H * .735, W * .405, H * .672); c.line_to(W * .418, H * .672); c.curve_to(W * .40, H * .728, W * .56, H * .715, W * .60, H * .775); c.curve_to(W * .68, H * .89, W * .50, H * .91, W * .50, H + 4); c.close_path(); c.fill(); img = L.onto(img, .8)
    L = Layer(W, H); c = L.ctx; kx, ky = W * .60, H * .485; a = .42; ca, sa = math.cos(a), math.sin(a); q = lambda x, y: (kx + (x * ca - y * sa) * s * .64, ky + (x * sa + y * ca) * s * .64)
    top, rt, bot, lf, mid_ = q(0, -78), q(54, -14), q(0, 92), q(-54, -14), q(0, -14); fx, fy = W * .435, H * .70
    L.color('#F4F1E8', .8); c.set_line_width(1.5 * s); c.move_to(*mid_); c.curve_to(W * .585, H * .53, W * .50, H * .61, fx + 11 * s, fy - 27 * s); c.stroke()
    for pts, col in (((top, rt, mid_), '#F2B84B'), ((top, lf, mid_), '#E4575C'), ((bot, rt, mid_), '#3F9FC4'), ((bot, lf, mid_), '#5DB58B')): L.color(col); c.move_to(*pts[0]); c.line_to(*pts[1]); c.line_to(*pts[2]); c.close_path(); c.fill()
    L.color('#3A3330', .8); c.set_line_width(2 * s); c.move_to(*top); c.line_to(*bot); c.stroke(); c.move_to(*lf); c.line_to(*rt); c.stroke()
    L.color('#E4575C'); c.set_line_width(2.4 * s); x, y = bot; P0 = [(x, y), (x + 26 * s, y + 10 * s), (x + 40 * s, y + 40 * s), (x + 84 * s, y + 26 * s)]; c.move_to(*P0[0]); c.curve_to(*P0[1], *P0[2], *P0[3]); c.stroke()
    for t, col in ((.3, '#F2B84B'), (.55, '#3F9FC4'), (.8, '#5DB58B')):
        bx = (1 - t) ** 3 * P0[0][0] + 3 * (1 - t) ** 2 * t * P0[1][0] + 3 * (1 - t) * t * t * P0[2][0] + t ** 3 * P0[3][0]; by = (1 - t) ** 3 * P0[0][1] + 3 * (1 - t) ** 2 * t * P0[1][1] + 3 * (1 - t) * t * t * P0[2][1] + t ** 3 * P0[3][1]; L.color(col)
        for k in (-1, 1): c.move_to(bx, by); c.line_to(bx + k * 14 * s, by - 7 * s); c.line_to(bx + k * 14 * s, by + 7 * s); c.close_path(); c.fill()
    # the two of them
    def person(x, y, h, body, head='#C99B77', arm=None):
        c.set_line_width(h * .13); L.color('#3B3F52'); c.move_to(x - h * .07, y); c.line_to(x - h * .04, y - h * .4); c.stroke(); c.move_to(x + h * .09, y); c.line_to(x + h * .04, y - h * .4); c.stroke(); L.color(body); c.set_line_width(h * .24); c.move_to(x, y - h * .42); c.line_to(x, y - h * .68); c.stroke()
        if arm: c.set_line_width(h * .1); c.move_to(x + h * .06, y - h * .68); c.line_to(*arm); c.stroke()
        L.color(head); c.arc(x, y - h * .88, h * .115, 0, 2 * math.pi); c.fill()
    person(fx, fy + 6 * s, 50 * s, '#3F6FA8', arm=(fx + 11 * s, fy - 27 * s)); person(fx - 27 * s, fy + 8 * s, 28 * s, '#E4575C'); return L.onto(img, .3)

# ---- Holiday: the lit tree in the snow
def lit(img, glow, W, H, s, base, P, rng):
    L = Layer(W, H); c = L.ctx; x, y, h = W * .30, H * .845, H * .63; L.color('#10182E'); c.rectangle(x - 9 * s, y - 4 * s, 18 * s, 26 * s); c.fill()
    for k in range(7):
        t = k / 7; w = h * (.37 - t * .29); yb = y - h * t * .84; L.color(['#15263C', '#193049'][k % 2]); c.move_to(x - w, yb); c.curve_to(x - w * .4, yb - h * .05, x - w * .1, yb - h * .16, x, yb - h * .245); c.curve_to(x + w * .1, yb - h * .16, x + w * .4, yb - h * .05, x + w, yb); c.curve_to(x + w * .5, yb + h * .045, x - w * .5, yb + h * .045, x - w, yb); c.close_path(); c.fill()
        L.color('#DDE6FA', .78); c.move_to(x - w, yb); c.curve_to(x - w * .55, yb - h * .042, x - w * .3, yb - h * .085, x - w * .16, yb - h * .125); c.curve_to(x - w * .3, yb - h * .06, x - w * .55, yb - h * .012, x - w, yb); c.close_path(); c.fill()
    img = L.onto(img, .35)
    for k in range(6):
        t = k / 7; w = h * (.37 - t * .29) * .86; yb = y - h * t * .84 - h * .035; n = 9 - k; bulbs(glow, [(x + (u - .5) * 2 * w, yb + math.sin(u * math.pi) * h * .036 + (u - .5) * h * .03) for u in np.linspace(.04, .96, n)], 3.8 * s, BULB[k % 6:] + BULB[:k % 6])
    glow.color('#FFE9B0', 1); gc = glow.ctx; sx, sy = x, y - h * 1.0 + h * .245 * 0 - h * .0; sy = y - h * (6 / 7) * .84 - h * .27
    for i in range(10): a = -math.pi / 2 + i * math.pi / 5; r = (15 if i % 2 == 0 else 6.4) * s; (gc.move_to if i == 0 else gc.line_to)(sx + math.cos(a) * r, sy + math.sin(a) * r)
    gc.close_path(); gc.fill(); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); d = np.hypot((xx - x) / (W * .25), (yy - (y + 14 * s)) / (H * .07)); return img + rgb('#FFC98A') * (np.exp(-d * d) * .20)[..., None]

# ---- Get moving, in the snow: the same path, a sled instead of the kite
def sled(img, glow, W, H, s, base, P, rng):
    L = Layer(W, H); c = L.ctx; L.color('#8E9ABC', .55)
    c.move_to(W * .30, H + 4); c.curve_to(W * .33, H * .90, W * .62, H * .88, W * .53, H * .775); c.curve_to(W * .485, H * .725, W * .36, H * .735, W * .405, H * .672); c.line_to(W * .418, H * .672); c.curve_to(W * .40, H * .728, W * .56, H * .715, W * .60, H * .775); c.curve_to(W * .68, H * .89, W * .50, H * .91, W * .50, H + 4); c.close_path(); c.fill(); img = L.onto(img, 5 * s)
    L = Layer(W, H); c = L.ctx; g = '#2F4038'
    for x, y, h in ((.12, .80, .42), (.20, .765, .27), (.87, .79, .46), (.955, .85, .52), (.78, .745, .24)):
        X, Y, hh = W * x, H * y, H * h; L.color('#2B2A35'); c.rectangle(X - 5 * s, Y - 3 * s, 10 * s, 14 * s); c.fill()
        for k in range(6):
            t = k / 6; w = hh * (.30 - t * .23); yb = Y - hh * t * .82; L.color(g if k % 2 else '#364A41'); c.move_to(X - w, yb); c.line_to(X, yb - hh * .27); c.line_to(X + w, yb); c.curve_to(X + w * .4, yb + hh * .03, X - w * .4, yb + hh * .03, X - w, yb); c.close_path(); c.fill()
            L.color('#F4F7FD', .92); c.move_to(X - w, yb); c.line_to(X - w * .12, yb - hh * .235); c.line_to(X, yb - hh * .27); c.curve_to(X - w * .1, yb - hh * .16, X - w * .45, yb - hh * .05, X - w, yb); c.close_path(); c.fill()
    fx, fy = W * .50, H * .765
    def person(x, y, h, body, hat):
        c.set_line_width(h * .14); L.color('#2F3346'); c.move_to(x - h * .1, y); c.line_to(x - h * .04, y - h * .4); c.stroke(); c.move_to(x + h * .11, y); c.line_to(x + h * .04, y - h * .4); c.stroke(); L.color(body); c.set_line_width(h * .28); c.move_to(x, y - h * .42); c.line_to(x, y - h * .66); c.stroke(); L.color('#D8AE8C'); c.arc(x, y - h * .87, h * .12, 0, 2 * math.pi); c.fill(); L.color(hat); c.arc(x, y - h * .9, h * .135, math.pi, 2 * math.pi); c.fill(); c.arc(x, y - h * 1.05, h * .05, 0, 2 * math.pi); c.fill()
    L.color('#7A3B32'); c.set_line_width(2.4 * s); c.move_to(fx + 12 * s, fy - 34 * s); c.line_to(fx + 60 * s, fy + 14 * s); c.stroke(); c.set_line_width(5 * s); L.color('#C8433F'); c.move_to(fx + 58 * s, fy + 14 * s); c.curve_to(fx + 54 * s, fy + 24 * s, fx + 62 * s, fy + 27 * s, fx + 72 * s, fy + 27 * s); c.line_to(fx + 128 * s, fy + 27 * s); c.stroke(); L.color('#A9684A'); c.set_line_width(6 * s); c.move_to(fx + 64 * s, fy + 14 * s); c.line_to(fx + 126 * s, fy + 14 * s); c.stroke()
    person(fx, fy + 14 * s, 74 * s, '#3F6FA8', '#C8433F'); L.color('#F2B84B'); c.set_line_width(20 * s); c.move_to(fx + 98 * s, fy + 2 * s); c.line_to(fx + 97 * s, fy - 10 * s); c.stroke(); L.color('#D8AE8C'); c.arc(fx + 97 * s, fy - 27 * s, 8.6 * s, 0, 2 * math.pi); c.fill(); L.color('#3F9FC4'); c.arc(fx + 97 * s, fy - 29 * s, 9.6 * s, math.pi, 2 * math.pi); c.fill(); c.arc(fx + 97 * s, fy - 40 * s, 3.6 * s, 0, 2 * math.pi); c.fill()
    return L.onto(img, .3)

# ---- Lights you drive through
def drive(W, H, seed=5):
    P = PAL['night']; rng = np.random.default_rng(seed); Y = H * .56; img = vgrad(H, W, [(0, '#050A20'), (.5, '#101A42'), (.72, '#24306A'), (1, '#1B2754')]); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); s = W / 780; L = Layer(W, H)
    for _ in range(150): x, y = rng.random() * W, rng.random() ** 1.5 * Y * .95; L.color('#FFFFFF', float(rng.uniform(.2, .9) * (1 - y / Y))); L.ctx.arc(x, y, rng.choice([.8, 1.2, 1.8]), 0, 2 * math.pi); L.ctx.fill()
    img = L.onto(img); far = ridge(W, Y + 6, H * .02, 200, rng); img = fill_below(img, far, '#1B2550', '#141C40', H, H * .1); L = Layer(W, H); glow = Layer(W, H); vx, vy = W * .5, Y + 20 * s
    for fx, h in ((.03, .34), (.14, .24), (.235, .16), (.31, .11), (.70, .11), (.775, .16), (.87, .25), (.975, .36)):
        tx, ty = fx * W, float(far[int(min(W - 1, fx * W))]) + h * H * .32; tree(L, tx, ty, H * h, '#0E1330', rng, depth=8, spread=.66)
        for _ in range(int(150 * h)): a = rng.uniform(math.pi, 2 * math.pi); q = rng.uniform(.2, 1) ** .6; bulbs(glow, [(tx + math.cos(a) * H * h * .36 * q, ty - H * h * .5 + math.sin(a) * H * h * .36 * q)], (1.5 + 2.4 * h) * s, [['#FFD58A'], ['#A6E4FF'], ['#FFD58A'], ['#FF9FB4'], ['#B9F2C8']][int(fx * 40) % 5])
    img = L.onto(img, .5); near = ridge(W, Y + 26 * s, H * .012, 160, rng); img = fill_below(img, near, '#1D2650', '#0A0F28', H, H * .42); L = Layer(W, H); c = L.ctx; L.color('#141A38'); c.move_to(W * .12, H); c.line_to(vx - 7 * s, vy); c.line_to(vx + 7 * s, vy); c.line_to(W * .88, H); c.close_path(); c.fill(); L.color('#FFC874', .65)
    for i in range(9): t0, t1 = (i / 9) ** 1.8, ((i + .45) / 9) ** 1.8; c.set_line_width((1 + 3 * t1) * s); c.move_to(vx, vy + (H - vy) * t0); c.line_to(vx, vy + (H - vy) * t1); c.stroke()
    img = L.onto(img, .4); wire = Layer(W, H); cols = ['#FF8A7A', '#FFC75A', '#6FE3B4', '#8ED8FF', '#C6B6FF', '#FF9FD1']
    for k in range(10):
        t = (k / 9) ** .62; half = W * .47 * (1 - t) + 14 * s; foot = H * .97 - (H * .97 - vy) * t; topy = foot - H * 1.12 * (1 - t) - 18 * s; wire.color('#46548F', .8); wire.ctx.set_line_width((2.6 * (1 - t) + .6) * s); wire.ctx.move_to(vx - half, foot); wire.ctx.curve_to(vx - half * .98, topy, vx + half * .98, topy, vx + half, foot); wire.ctx.stroke(); n = int(46 - 26 * t); pts = []
        for i in range(n + 1): u = i / n; p = [(vx - half, foot), (vx - half * .98, topy), (vx + half * .98, topy), (vx + half, foot)]; pts.append(tuple((1 - u) ** 3 * p[0][j] + 3 * (1 - u) ** 2 * u * p[1][j] + 3 * (1 - u) * u * u * p[2][j] + u ** 3 * p[3][j] for j in (0, 1)))
        bulbs(glow, pts, (4.3 * (1 - t) + 1.2) * s, [cols[k % 6]] if k % 2 else cols)
    img = wire.onto(img, .4); d = np.hypot((xx - vx) / (W * .34), (yy - H * .80) / (H * .16)); img = img + rgb('#8E7BD8') * (np.exp(-d * d) * .10)[..., None]
    L = Layer(W, H); c = L.ctx; bx, by, w = vx, H * .895, 62 * s; L.color('#05070F', .6); c.save(); c.translate(bx, by + 3 * s); c.scale(1, .13); c.arc(0, 0, w * 1.12, 0, 2 * math.pi); c.restore(); c.fill()   # the car, from behind
    L.color('#0B0F22'); c.rectangle(bx - w * .84, by - 12 * s, w * .32, 16 * s); c.fill(); c.rectangle(bx + w * .52, by - 12 * s, w * .32, 16 * s); c.fill(); L.color('#26325F'); c.move_to(bx - w, by - 6 * s); c.curve_to(bx - w * 1.03, by - 40 * s, bx - w * .94, by - 46 * s, bx - w * .8, by - 50 * s); c.curve_to(bx - w * .68, by - 86 * s, bx - w * .56, by - 92 * s, bx, by - 93 * s); c.curve_to(bx + w * .56, by - 92 * s, bx + w * .68, by - 86 * s, bx + w * .8, by - 50 * s); c.curve_to(bx + w * .94, by - 46 * s, bx + w * 1.03, by - 40 * s, bx + w, by - 6 * s); c.close_path(); c.fill()
    L.color('#0F1534'); c.move_to(bx - w * .64, by - 53 * s); c.curve_to(bx - w * .56, by - 80 * s, bx - w * .5, by - 83 * s, bx, by - 84 * s); c.curve_to(bx + w * .5, by - 83 * s, bx + w * .56, by - 80 * s, bx + w * .64, by - 53 * s); c.close_path(); c.fill(); L.color('#3A4880'); c.rectangle(bx - w * .24, by - 26 * s, w * .48, 11 * s); c.fill(); img = L.onto(img, .4)
    gc = glow.ctx; glow.color('#FF5A4E', 1)
    for k in (-1, 1): gc.rectangle(bx + k * w * .8 - 9 * s, by - 39 * s, 18 * s, 8 * s); gc.fill()
    p, a = glow.arr(); img = img + p + cv2.GaussianBlur(p, (0, 0), 5) * 1.8 + cv2.GaussianBlur(p, (0, 0), 18) * 1.6; v = 1 - .25 * (((xx - W / 2) / (W * .7)) ** 2 + ((yy - H * .5) / H) ** 2); return np.clip(img * v[..., None], 0, 1)

# ---- Museums: columns on the rise, lit from inside
def museum(img, glow, W, H, s, mid, P, rng):
    cx, gy = W * .56, H * .795; w, col = W * .30, H * .20; L = Layer(W, H); c = L.ctx; st = '#D9CDBA'; sh = '#A89A90'
    for i in range(4): L.color(['#8E8490', '#A1959A', '#B4A7A4', '#C6B8AE'][i]); c.rectangle(cx - w * (1.17 - i * .04), gy - i * 7 * s, w * 2 * (1.17 - i * .04), 9 * s); c.fill()
    fl = gy - 28 * s; tp = fl - col; L.color('#5A4A56'); c.rectangle(cx - w * .98, tp, w * 1.96, col); c.fill()
    g = cairo.linear(0, tp, 0, fl); g.stop(0, *C('#FFC67A', .35)); g.stop(1, *C('#FFD9A0', .8)); shade(L, g); c.rectangle(cx - w * .98, tp, w * 1.96, col); c.fill()
    for x in np.linspace(-.72, .72, 5):
        k = abs(x) < .05; L.color('#4B2F2C' if k else '#5B4650'); bw = (30 if k else 24) * s; c.rectangle(cx + x * w - bw, fl - col * (.72 if k else .62), bw * 2, col * (.72 if k else .5)); c.fill(); glow.color('#FFC67A', .8 if k else .62); gc = glow.ctx
        if k: gc.rectangle(cx + x * w - bw * .78, fl - col * .66, bw * .72, col * .66); gc.rectangle(cx + x * w + bw * .06, fl - col * .66, bw * .72, col * .66)
        else: [gc.rectangle(cx + x * w - bw * .82 + j * bw * .86, fl - col * .57 + m * col * .21, bw * .74, col * .18) for j in (0, 1) for m in (0, 1)]
        gc.fill()
    img = L.onto(img, .3); L = Layer(W, H); c = L.ctx
    for x in np.linspace(-.92, .92, 6):
        X = cx + x * w; r = 13 * s; g = cairo.linear(X - r, 0, X + r, 0); g.stop(0, *C('#8F8490')); g.stop(.35, *C('#F3E7D2')); g.stop(1, *C('#978A90')); shade(L, g); c.rectangle(X - r, tp + 9 * s, 2 * r, col - 17 * s); c.fill(); L.color(st); c.rectangle(X - r * 1.4, tp, r * 2.8, 10 * s); c.fill(); c.rectangle(X - r * 1.35, fl - 9 * s, r * 2.7, 9 * s); c.fill()
    L.color(st); c.rectangle(cx - w * 1.07, tp - 25 * s, w * 2.14, 25 * s); c.fill(); L.color(sh); c.rectangle(cx - w * 1.07, tp - 4 * s, w * 2.14, 4 * s); c.fill(); L.color('#E4D8C4'); c.move_to(cx - w * 1.11, tp - 25 * s); c.line_to(cx, tp - 88 * s); c.line_to(cx + w * 1.11, tp - 25 * s); c.close_path(); c.fill(); L.color('#B3A498'); c.move_to(cx - w * .86, tp - 32 * s); c.line_to(cx, tp - 77 * s); c.line_to(cx + w * .86, tp - 32 * s); c.close_path(); c.fill(); L.color('#E4D8C4'); c.arc(cx, tp - 48 * s, 11 * s, 0, 2 * math.pi); c.fill()
    for x, k in ((-.555, '#C74B58'), (-.185, '#3F9FC4'), (.185, '#F0A13C'), (.555, '#5DB58B')): L.color(k); c.rectangle(cx + x * w - 13 * s, tp + 8 * s, 26 * s, 56 * s); c.fill(); c.move_to(cx + x * w - 13 * s, tp + 64 * s); c.line_to(cx + x * w, tp + 76 * s); c.line_to(cx + x * w + 13 * s, tp + 64 * s); c.close_path(); c.fill()
    g = cairo.linear(cx - w * 1.1, 0, cx + w * 1.1, 0); g.stop(0, *C('#1A1D40', .45)); g.stop(.4, *C('#1A1D40', .05)); g.stop(1, *C('#1A1D40', .4)); shade(L, g); c.move_to(cx - w * 1.11, tp - 25 * s); c.line_to(cx, tp - 88 * s); c.line_to(cx + w * 1.11, tp - 25 * s); c.line_to(cx + w * 1.07, tp); c.line_to(cx - w * 1.07, tp); c.close_path(); c.fill()
    img = L.onto(img, .3); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); d = np.hypot((xx - cx) / (w * 1.2), (yy - (gy + 12 * s)) / (H * .06)); return img + rgb('#FFB45E') * (np.exp(-d * d) * .24 * ss(gy - 6 * s, gy + 34 * s, yy))[..., None]

# ---- a train crossing the field at dusk
def train(img, glow, W, H, s, mid, P, rng):
    gy = H * .752; k = 1.18 * s; L = Layer(W, H); c = L.ctx; L.color('#1B1E3C'); c.rectangle(-5, gy, W + 10, 5 * s); c.fill()
    for x in np.arange(0, W, 17 * s): c.rectangle(x, gy + 5 * s, 9 * s, 5 * s); c.fill()
    def wheels(xs, r): [(L.color('#0F1230'), c.arc(x, gy - r, r, 0, 2 * math.pi), c.fill(), L.color('#7C5A62'), c.arc(x, gy - r, r * .52, 0, 2 * math.pi), c.fill(), L.color('#0F1230'), c.arc(x, gy - r, r * .2, 0, 2 * math.pi), c.fill()) for x in xs]
    cols = ['#B5414C', '#2F6E8E', '#C98A35']
    for i in range(3):
        x = W * .055 + i * 124 * k; L.color('#23264A'); c.rectangle(x - 4 * k, gy - 20 * k, 124 * k, 6 * k); c.fill(); L.color(cols[i]); c.rectangle(x, gy - 62 * k, 112 * k, 44 * k); c.fill(); L.color('#23264A'); c.move_to(x - 4 * k, gy - 60 * k); c.curve_to(x + 4 * k, gy - 74 * k, x + 108 * k, gy - 74 * k, x + 116 * k, gy - 60 * k); c.close_path(); c.fill(); L.color('#F0D9AE', .5); c.rectangle(x, gy - 27 * k, 112 * k, 2.4 * k); c.fill()
        for j in range(4): glow.color('#FFC67A', .9); glow.ctx.rectangle(x + (9 + j * 25.5) * k, gy - 54 * k, 17 * k, 18 * k); glow.ctx.fill()
        wheels([x + 20 * k, x + 38 * k, x + 76 * k, x + 94 * k], 9 * k)
    x = W * .055 + 3 * 124 * k + 4 * k; L.color('#23264A'); c.rectangle(x - 6 * k, gy - 24 * k, 176 * k, 8 * k); c.fill(); L.color('#9C2F3C'); c.rectangle(x, gy - 78 * k, 50 * k, 58 * k); c.fill(); L.color('#23264A'); c.rectangle(x - 7 * k, gy - 86 * k, 64 * k, 9 * k); c.fill(); glow.color('#FFC67A', .95); glow.ctx.rectangle(x + 10 * k, gy - 69 * k, 30 * k, 20 * k); glow.ctx.fill()
    L.color('#2C3266'); c.rectangle(x + 50 * k, gy - 58 * k, 98 * k, 36 * k); c.fill(); L.color('#4A5290'); c.rectangle(x + 50 * k, gy - 55 * k, 98 * k, 6 * k); c.fill(); L.color('#D9A441'); [(c.rectangle(x + q * k, gy - 58 * k, 4 * k, 36 * k), c.fill()) for q in (74, 104, 132)]; L.color('#1B1E3C'); c.arc(x + 148 * k, gy - 40 * k, 18.5 * k, 0, 2 * math.pi); c.fill()
    c.move_to(x + 120 * k, gy - 58 * k); c.line_to(x + 114 * k, gy - 94 * k); c.line_to(x + 140 * k, gy - 94 * k); c.line_to(x + 134 * k, gy - 58 * k); c.close_path(); c.fill(); L.color('#9C2F3C'); c.rectangle(x + 111 * k, gy - 99 * k, 32 * k, 7 * k); c.fill(); L.color('#D9A441'); c.arc(x + 88 * k, gy - 58 * k, 11 * k, math.pi, 2 * math.pi); c.fill(); L.color('#9C2F3C'); c.move_to(x + 160 * k, gy - 24 * k); c.line_to(x + 184 * k, gy - 1 * k); c.line_to(x + 156 * k, gy - 1 * k); c.close_path(); c.fill(); wheels([x + 26 * k, x + 64 * k, x + 100 * k], 16 * k); wheels([x + 138 * k], 10 * k); L.color('#8D93B8'); c.set_line_width(4 * k); c.move_to(x + 26 * k, gy - 13 * k); c.line_to(x + 100 * k, gy - 13 * k); c.stroke()
    img = L.onto(img, .3); glow.color('#FFE7B0', 1); glow.ctx.arc(x + 160 * k, gy - 44 * k, 6 * k, 0, 2 * math.pi); glow.ctx.fill()
    for i, (dx, dy, bw, n) in enumerate(((-6, 118, 60, 8), (-70, 148, 120, 12), (-170, 178, 190, 16))): img = cumulus(img, rng, P, W, H, x + (127 + dx) * k, gy - dy * k, bw * k * 1.5, (34 + i * 12) * k, n, (W * .7, H * .7), .9)
    return img

W, H = 1344, 1020
def make(name):
    if name == 'storytime': return land('dusk', W, H, hz=.60, seed=21, cabin=False, oak=False, fence=False, over_=book, amount='partly', PALX=dict(bokeh=False, stars=.8))
    if name == 'shows': return land('night', W, H, hz=.66, seed=4, cabin=False, oak=False, mid_=tent, amount='clear', nomoon=True, fence_off=.17, farfence=False)
    if name == 'family': return land('dusk', W, H, hz=.66, seed=12, cabin=False, oak=True, back=wheel, amount='clear', fence_off=.14, farfence=False)
    if name == 'make': return land('day', W, H, hz=.60, seed=9, cabin=True, oak=False, fence=False, over_=pencils)
    if name == 'moving': return land('day', W, H, hz=.62, seed=17, cabin=False, oak=False, fence=False, over_=kite, amount='clear', PALX=dict(hill='#8A9A62', field_top='#A6AF72', field_bot='#6C7C4A', frost='#E6E7C4'))
    if name == 'sled': return land('snow', W, H, hz=.62, seed=17, cabin=False, oak=False, fence=False, farfence=False, over_=sled)
    if name == 'museum': return land('dusk', W, H, hz=.64, seed=30, cabin=False, oak=True, mid_=museum, fence=False, farfence=False, amount='partly', PALX=dict(bokeh=False))
    if name == 'train': return land('dusk', W, H, hz=.62, seed=14, cabin=False, oak=False, mid_=train, amount='clear', fence_off=.21, farfence=False)
    if name == 'drive': return drive(W, H)
    if name == 'holiday': return land('snownight', W, H, hz=.62, seed=7, cabin=True, oak=False, over_=lit, noprecip=False, fence_off=.13)
# ---- the home screen's skies: deep at the top, so one light text color reads on every one; clouds stay low or to the side
HOME = dict(day=dict(sky=[(0, '#234A86'), (.35, '#355F9E'), (.62, '#6C92C4'), (.86, '#B9CDE4'), (1, '#E4EAF0')]), dawn=dict(sky=[(0, '#232C58'), (.34, '#3A4680'), (.6, '#6E6AA2'), (.78, '#B68BAE'), (.9, '#EBA79E'), (1, '#FAD3B9')]), dusk=dict(sky=[(0, '#1F2A52'), (.34, '#33406F'), (.58, '#54608F'), (.76, '#8A80A6'), (.88, '#D29E93'), (1, '#F2C49B')]), night={},
    rain=dict(cl_shadow='#262C3C', cl_mid='#30384A', cl_top='#3A4457', cl_lit='#434D61', cl_rim='#4C566A'), snow=dict(sky=[(0, '#38435F'), (.45, '#4E5A78'), (.8, '#8E97AE'), (1, '#BCC2D0')], cl_shadow='#465069', cl_mid='#505A74', cl_top='#5C6680', cl_lit='#69738C', cl_rim='#78819A'))
def home(ph):
    global BANKS; low = [(.84, .155, .34, .09, 20), (.93, .50, .30, .07, 14), (.20, .535, .36, .075, 16), (.60, .565, .20, .04, 10)]; BANKS = None if ph in ('rain', 'snow') else low
    im = land(ph, 1344, 1200, hz=.70, seed=7, amount='partly', nomoon=(ph != 'night'), moon=(.80, .30) if ph == 'night' else None, PALX=HOME[ph]); BANKS = None; return im
if __name__ == '__main__':
    import time
    for n in sys.argv[1:] or ['storytime', 'shows', 'holiday', 'make', 'moving', 'family', 'sled', 'drive']:
        t = time.time(); save(home(n[5:]) if n.startswith('home-') else make(n), n + '.png'); print(n, round(time.time() - t, 1), 's', flush=True)
