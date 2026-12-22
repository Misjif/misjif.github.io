# The painted sky for the app (2.0): one farm, painted for each time of day and weather, plus what moves on top of it.
# python3 appsky.py <out folder>   (writes sky/*.webp: twelve scenes, the moon, and four cloud strips that drift)
import sys, os, math, time
import numpy as np, cv2
import paint
from paint import rgb, fbm, ss

W, H = 1080, 1164   # the phone's width; the app shows the top 420 or so CSS pixels of it, cut to fit
SET = [('dawn-clear', 'dawn', 'clear'), ('dawn-cloudy', 'dawn', 'cloudy'), ('day-clear', 'day', 'clear'), ('day-cloudy', 'day', 'cloudy'),
       ('dusk-clear', 'dusk', 'clear'), ('dusk-cloudy', 'dusk', 'cloudy'), ('night-clear', 'night', 'clear'), ('night-cloudy', 'night', 'cloudy'),
       ('rain-day', 'rain', 'partly'), ('rain-night', 'rainnight', 'partly'), ('snow-day', 'snow', 'partly'), ('snow-night', 'snownight', 'partly')]

def webp(img, path, q=80, alpha=None):
    out = (np.clip(img, 0, 1) * 255 + .5).astype(np.uint8)[..., ::-1]
    if alpha is not None: out = np.dstack([out, (np.clip(alpha, 0, 1) * 255 + .5).astype(np.uint8)])
    cv2.imwrite(path, out, [cv2.IMWRITE_WEBP_QUALITY, q])

def moon(S=192, seed=3):
    """the moon, on its own: a warm disc with soft craters, and a cool glow around it (alpha), so the app can move it across the night"""
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32); c = S / 2; d = np.hypot(xx - c, yy - c)
    R = S * .2
    disc = ss(R + 1.2, R - 1.2, d)
    crat = cv2.GaussianBlur(fbm(S, S, 7, 3, rng), (0, 0), 1.2)
    col = np.ones((S, S, 3), np.float32) * rgb('#FFF3D6')
    col = col * (1 - (ss(.5, .78, crat) * .16)[..., None])   # the maria
    col = col * (1 - (np.clip((xx - c) / R, 0, 1) * .06)[..., None])   # a little shade on one side
    glow = np.exp(-(d / (S * .3)) ** 2) * .55 + np.exp(-(d / (S * .12)) ** 2) * .25
    a = np.maximum(disc, glow * (1 - disc))
    rgbimg = col * disc[..., None] + rgb('#B9C8F2') * (1 - disc)[..., None]
    return rgbimg, a

def strip(tone, w=1800, h=380, seed=5):
    """soft clouds on nothing, wider than a phone and seamless end to end, to drift slowly across the sky"""
    rng = np.random.default_rng(seed)
    O = 360
    n = fbm(h, w + O, 150, 5, rng, stretch=2.2)
    n2 = cv2.GaussianBlur(fbm(h, w + O, 60, 3, rng), (0, 0), 2)
    n = n * .78 + n2 * .22
    t = np.linspace(0, 1, O, dtype=np.float32)[None, :]
    n = np.concatenate([n[:, :O] * t + n[:, w:w + O] * (1 - t), n[:, O:w]], axis=1)   # the end runs into the start
    yy = np.linspace(0, 1, h, dtype=np.float32)[:, None]
    band = np.exp(-((yy - .5) / .26) ** 2)
    dens = ss(.42, .74, n * (.55 + .6 * band))
    up = np.roll(dens, 6, axis=0)
    lit = np.clip((dens - up) * 4 + .5, 0, 1)   # brighter where the cloud thins upward: light from above
    P = {'day': ('#B6BFD0', '#F4F6FA'), 'dusk': ('#6E6A92', '#F0B79C'), 'night': ('#26305A', '#8F9CCB'), 'rain': ('#333B4E', '#56607A')}[tone]
    col = paint.mix(np.broadcast_to(rgb(P[0]), (h, w, 3)), np.broadcast_to(rgb(P[1]), (h, w, 3)), np.broadcast_to(lit, (h, w)))
    return col, cv2.GaussianBlur(dens, (0, 0), 1.5) * .9

def precip(kind, S=320, seed=9):
    """a tile of rain streaks or snowflakes on nothing, seamless both ways, for the app to slide down the sky (two sizes give depth)"""
    import cairocffi as cairo
    rng = np.random.default_rng(seed)
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, S, S); c = cairo.Context(surf)
    if kind == 'rain':
        c.set_line_cap(cairo.LINE_CAP_ROUND)
        for _ in range(70):
            x, y, L = rng.random() * S, rng.random() * S, 14 + rng.random() * 22
            a = .18 + rng.random() * .32
            for dx in (-S, 0, S):
                for dy in (-S, 0, S):   # drawn at each wrap, so the tile has no seams
                    g = cairo.LinearGradient(x + dx, y + dy, x + dx - L * .18, y + dy + L)
                    g.add_color_stop_rgba(0, .86, .9, 1, 0); g.add_color_stop_rgba(1, .86, .9, 1, a)
                    c.set_source(g); c.set_line_width(1.1 + rng.random() * .5 if dx == dy == 0 else 1.3)
                    c.move_to(x + dx, y + dy); c.line_to(x + dx - L * .18, y + dy + L); c.stroke()
    else:
        for _ in range(55):
            x, y, r = rng.random() * S, rng.random() * S, .9 + rng.random() ** 2 * 2.6
            a = .45 + rng.random() * .5
            for dx in (-S, 0, S):
                for dy in (-S, 0, S):
                    g = cairo.RadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r * 1.6)
                    g.add_color_stop_rgba(0, 1, 1, 1, a); g.add_color_stop_rgba(.55, 1, 1, 1, a * .8); g.add_color_stop_rgba(1, 1, 1, 1, 0)
                    c.set_source(g); c.arc(x + dx, y + dy, r * 1.6, 0, 2 * math.pi); c.fill()
    buf = np.ndarray((S, S, 4), np.uint8, surf.get_data()).copy()   # premultiplied BGRA
    a = buf[..., 3:4].astype(np.float32) / 255
    col = np.where(a > 0, buf[..., :3].astype(np.float32) / 255 / np.maximum(a, 1e-6), 0)[..., ::-1]
    return np.clip(col, 0, 1), a[..., 0]

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'app/src/main/assets/sky/'
    os.makedirs(out, exist_ok=True)
    t0 = time.time()
    only = sys.argv[2:]
    for name, ph, amt in SET:
        if only and name not in only: continue
        webp(paint.scene(ph, W, H, hz=.65, seed=7, amount=amt, nomoon=True, noprecip=True), out + name + '.webp')
    if not only or 'moon' in only:
        c, a = moon(); webp(c, out + 'moon.webp', 90, a)
    if not only or 'clouds' in only:
        for tone in ('day', 'dusk', 'night', 'rain'):
            c, a = strip(tone); webp(c, out + 'clouds-' + tone + '.webp', 78, a)
    if not only or 'precip' in only:
        for k in ('rain', 'snow'):
            c, a = precip(k); webp(c, out + k + '.webp', 85, a)
    print('painted', round(time.time() - t0, 1), 's')
