# The painter for Family Events 2.0's sky (numpy, OpenCV, cairocffi): the farm from the owner's Gemini picture, painted for any time and weather.
# A painter for the 2.0 sky: the same Kentucky farm scene (hills, a cabin with lights, bare trees, a plank fence, a frosty
# field) under a sky that follows the time of day and the weather. Value-noise clouds lit from the light source, haze
# for depth, and a glow pass for the lights. Pictures are rendered at 2x for 390-wide mockups.
import math, numpy as np, cv2, cairolite as cairo   # 3.0: straight to the system's libcairo (cairolite.py), so nothing needs installing

def rgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255

def vgrad(H, W, stops):
    ys = np.linspace(0, 1, H); pos = [p for p, _ in stops]; cols = np.array([rgb(c) for _, c in stops])
    out = np.empty((H, W, 3), np.float32)
    for ch in range(3): out[:, :, ch] = np.interp(ys, pos, cols[:, ch])[:, None]
    return out

def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def vnoise(h, w, cell, rng):
    cell = max(2, int(cell)); gh, gw = h // cell + 4, w // cell + 4
    g = rng.random((gh, gw)).astype(np.float32)
    big = cv2.resize(g, (gw * cell, gh * cell), interpolation=cv2.INTER_CUBIC)
    oy, ox = rng.integers(0, cell, 2)
    return np.clip(big[oy:oy + h, ox:ox + w], 0, 1)

def fbm(h, w, cell, octaves, rng, gain=.52, billow=False, stretch=1.0):
    ww = max(8, int(w / stretch)); tot = np.zeros((h, ww), np.float32); amp, norm, c = 1.0, 0.0, cell
    for _ in range(octaves):
        n = vnoise(h, ww, c, rng)
        if billow: n = 1 - np.abs(2 * n - 1) ** .8
        tot += amp * n; norm += amp; amp *= gain; c /= 2.0
    tot /= norm
    return cv2.resize(tot, (w, h), interpolation=cv2.INTER_LINEAR) if ww != w else tot

def warp(field, amt, cell, rng):
    h, w = field.shape
    dx = (fbm(h, w, cell, 3, rng) - .5) * 2 * amt; dy = (fbm(h, w, cell, 3, rng) - .5) * 2 * amt
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    return cv2.remap(field, xx + dx, yy + dy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)

def over(img, col, a):
    a = a[..., None]; return img * (1 - a) + col * a

def mix(c1, c2, t):
    t = t[..., None]; return c1 * (1 - t) + c2 * t

class Layer:
    """a cairo surface the size of the picture, for crisp vector shapes"""
    def __init__(s, W, H):
        s.W, s.H = W, H; s.surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H); s.ctx = cairo.Context(s.surf)
        s.ctx.set_line_cap(cairo.LINE_CAP_ROUND); s.ctx.set_line_join(cairo.LINE_JOIN_ROUND)
    def color(s, hexc, a=1.0):
        c = rgb(hexc); s.ctx.set_source_rgba(float(c[0]), float(c[1]), float(c[2]), a)
    def arr(s):
        s.surf.flush(); buf = np.frombuffer(s.surf.get_data(), np.uint8).reshape(s.H, s.surf.get_stride() // 4, 4)[:, :s.W]
        bgra = buf.astype(np.float32) / 255
        return bgra[..., [2, 1, 0]], bgra[..., 3]      # premultiplied rgb, alpha
    def onto(s, img, blur=0.0):
        p, a = s.arr()
        if blur: p = cv2.GaussianBlur(p, (0, 0), blur); a = cv2.GaussianBlur(a, (0, 0), blur)
        return img * (1 - a[..., None]) + p

def branch(L, x, y, ang, length, width, depth, rng, spread=.5):
    if depth <= 0 or length < 1.2: return
    bend = rng.normal(0, .18)
    x2, y2 = x + math.cos(ang) * length, y + math.sin(ang) * length
    cx, cy = x + math.cos(ang + bend) * length * .55, y + math.sin(ang + bend) * length * .55
    L.ctx.set_line_width(max(.45, width)); L.ctx.move_to(x, y); L.ctx.curve_to(cx, cy, cx, cy, x2, y2); L.ctx.stroke()
    n = 3 if (depth > 3 and rng.random() < .35) else 2
    for i in range(n):
        a2 = ang + (i - (n - 1) / 2) * spread * 1.1 + rng.uniform(-.32, .32)
        a2 = a2 * .86 + (-math.pi / 2) * .14            # branches lean up
        branch(L, x2, y2, a2, length * rng.uniform(.64, .8), width * .66, depth - 1, rng, spread)

def tree(L, x, y, h, hexc, rng, depth=9, spread=.55, a=1.0, lean=0.0):
    L.color(hexc, a); trunk = h * .28
    L.ctx.set_line_width(h * .045); L.ctx.move_to(x, y); L.ctx.line_to(x + lean * trunk, y - trunk); L.ctx.stroke()
    for i in range(3):
        branch(L, x + lean * trunk, y - trunk, -math.pi / 2 + (i - 1) * .55 + rng.uniform(-.15, .15), h * .26, h * .03, depth, rng, spread)

def evergreen(L, x, y, h, hexc, a=1.0):
    L.color(hexc, a); c = L.ctx
    for k in range(5):
        t = k / 5; w = h * (.42 - t * .3); yy = y - h * t * .82
        c.move_to(x - w, yy); c.line_to(x, yy - h * .34); c.line_to(x + w, yy); c.close_path(); c.fill()
    c.rectangle(x - h * .04, y, h * .08, h * .08); c.fill()

PAL = {
    'dusk': dict(sky=[(0, '#263150'), (.3, '#35416A'), (.55, '#4F5B88'), (.74, '#807CA3'), (.86, '#C99B93'), (.94, '#E7AF8E'), (1, '#F2C49B')],
                 sun=(.68, '#FFBE8C', .8, .62), stars=.5, cl_shadow='#3F4268', cl_mid='#6B6890', cl_top='#8F8AAE', cl_lit='#E3A08D', cl_rim='#F8C6A4', light='sun',
                 far2='#7C7FA4', far='#5E6590', far_tree='#5C628C', hill='#4A507A', field_top='#6E7397', field_bot='#272D4E', tree='#1C2040', fence='#22263F', fence_lit='#74729A',
                 house='#2C2D47', roof='#23243B', window='#FFC67A', lights=True, frost='#CFD3EE', haze='#A592B2', bokeh=True, warmfield='#E7A98A'),
    'night': dict(sky=[(0, '#050A20'), (.35, '#0B1333'), (.6, '#121D45'), (.82, '#1B2856'), (1, '#273667')],
                  moon=(.24, .16), stars=1.0, cl_shadow='#151C3E', cl_mid='#28325C', cl_top='#5C69A0', cl_lit='#8D9AC8', cl_rim='#BAC5EA', light='moon',
                  far2='#26315E', far='#1A2450', far_tree='#1A2350', hill='#161F45', field_top='#2A335E', field_bot='#0E132C', tree='#090D22', fence='#0C1027', fence_lit='#43507F',
                  house='#141932', roof='#0F1329', window='#FFC67A', lights=True, frost='#8F9BCB', haze='#2A386E', bokeh=True, warmfield='#C99A6E'),
    'day': dict(sky=[(0, '#7290B8'), (.4, '#95ACCB'), (.75, '#BCCADC'), (1, '#D8E0EA')], stars=0, cl_shadow='#8E9AB2', cl_mid='#B9C1D2', cl_top='#E9ECF3',
                cl_lit='#F7F8FB', cl_rim='#FFFFFF', light='above', far2='#A9B3C2', far='#8C98AB', far_tree='#7F8A9B', hill='#7C8471', field_top='#A49E7F', field_bot='#6C6850',
                tree='#4A4542', fence='#2D2926', fence_lit='#8E8A84', house='#E6E0D3', roof='#7E3A31', window='#6A6156', lights=False, frost='#ECE9DC', haze='#CDD6E1', bokeh=False, warmfield=None),
    'dawn': dict(sky=[(0, '#252F58'), (.32, '#3A477C'), (.58, '#5F659A'), (.76, '#9C86AE'), (.88, '#DD9F9F'), (.95, '#F3BBA5'), (1, '#FAD3B9')],
                 sun=(.22, '#FFC6A2', .75, .55), stars=.3, cl_shadow='#474A78', cl_mid='#7A6E9A', cl_top='#9A90B8', cl_lit='#EFA7A2', cl_rim='#FFD3BE', light='sun',
                 far2='#8486AE', far='#5E6593', far_tree='#5E6592', hill='#4B5180', field_top='#76789F', field_bot='#2C3256', tree='#1F2342', fence='#262A44', fence_lit='#7A789E',
                 house='#2E2F4A', roof='#25263D', window='#FFC67A', lights=True, frost='#D8D8F1', haze='#B196B6', bokeh=False, warmfield='#EFA9A0'),
    'rain': dict(sky=[(0, '#242B3D'), (.45, '#343C50'), (.8, '#475063'), (1, '#576072')], stars=0, cl_shadow='#262C3C', cl_mid='#353D4F', cl_top='#465064', cl_lit='#505A6E',
                 cl_rim='#5B6579', overcast=True, light='above', cover=.82, far2='#5A6274', far='#4A5264', far_tree='#454C5E', hill='#3C4354', field_top='#4E5666', field_bot='#1F2431',
                 tree='#171B26', fence='#1A1E2A', fence_lit='#5C6375', house='#252938', roof='#1D212F', window='#FFC67A', lights=True, frost='#7E8798', haze='#59637A', bokeh=False, rain=True, warmfield='#B78E62'),
    'snow': dict(sky=[(0, '#56607A'), (.45, '#78819B'), (.8, '#A0A7BA'), (1, '#BCC2D0')], stars=0, cl_shadow='#6A7289', cl_mid='#858DA3', cl_top='#A3AABC', cl_lit='#B4BAC9',
                 cl_rim='#C3C8D4', overcast=True, light='above', cover=.8, far2='#B4BACA', far='#9AA2B6', far_tree='#868EA2', hill='#CDD3E0', field_top='#E6EAF2', field_bot='#B6BED0', tree='#383B4A',
                 fence='#2C2F3E', fence_lit='#F1F3F8', house='#383A4C', roof='#E9EDF5', window='#FFC67A', lights=True, frost='#FFFFFF', haze='#C6CBD8', bokeh=False, snow=True, warmfield='#E9C79A'),
    'rainnight': dict(sky=[(0, '#0B0F1E'), (.45, '#141A2C'), (.8, '#1E2638'), (1, '#283044')], stars=0, cl_shadow='#0F1424', cl_mid='#1A2133', cl_top='#262E42', cl_lit='#323B52',
                 cl_rim='#3C4660', overcast=True, light='above', cover=.85, far2='#20283A', far='#192032', far_tree='#171D2E', hill='#141A29', field_top='#1E2536', field_bot='#0A0D18',
                 tree='#06080F', fence='#080B14', fence_lit='#2E3750', house='#121624', roof='#0E111C', window='#FFC67A', lights=True, frost='#3E475E', haze='#262F45', bokeh=True, rain=True, warmfield='#B78E62'),
    'snownight': dict(sky=[(0, '#101830'), (.45, '#1B2645'), (.8, '#2A3658'), (1, '#3A4769')], stars=0, cl_shadow='#1C2543', cl_mid='#2B3658', cl_top='#3E4A70', cl_lit='#56628A',
                 cl_rim='#6A77A0', overcast=True, light='above', cover=.8, far2='#3C4870', far='#34406A', far_tree='#2C3760', hill='#56628E', field_top='#7884AE', field_bot='#3F4A72',
                 tree='#10142A', fence='#0F1329', fence_lit='#9AA6CF', house='#1A1F38', roof='#8A97C2', window='#FFC67A', lights=True, frost='#C8D2F2', haze='#3A4670', bokeh=True, snow=True, warmfield='#E9C79A'),
}

def clouds(img, rng, P, W, H, boxes, light_xy, Y):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    shadow, midc, topc, litc, rim = (rgb(P[k]) for k in ('cl_shadow', 'cl_mid', 'cl_top', 'cl_lit', 'cl_rim'))
    for (x0, x1, y0, y1, cell, cover, stretch) in boxes:
        x0, x1, y0, y1 = x0 * W, x1 * W, y0 * H, y1 * H
        mx = ss(x0, x0 + (x1 - x0) * .28, xx) * (1 - ss(x1 - (x1 - x0) * .28, x1, xx))
        my = ss(y0, y0 + (y1 - y0) * .5, yy) * (1 - ss(y1 - (y1 - y0) * .32, y1, yy))
        n = warp(fbm(H, W, cell, 6, rng, billow=True, stretch=stretch), cell * .3, cell * 1.4, rng)
        dens = cv2.GaussianBlur(n * (mx * my) ** .6 - (1 - cover), (0, 0), 1.6)
        a = ss(0.0, .3, dens)
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        if light_xy is not None: dx, dy = light_xy[0] - cx, light_xy[1] - cy
        else: dx, dy = 0.0, -1.0
        ln = math.hypot(dx, dy) or 1; dx, dy = dx / ln, dy / ln
        sh = max(3, int(cell * .22))
        ahead = np.roll(np.roll(dens, -int(round(dy * sh)), axis=0), -int(round(dx * sh)), axis=1)
        lit = np.clip((dens - ahead) * 7, 0, 1)                      # edges that face the light
        up = np.roll(dens, sh, axis=0); topl = np.clip((dens - up) * 6, 0, 1)   # tops catch the sky
        thick = ss(.02, .45, dens)
        var = (fbm(H, W, cell * 2, 3, rng) - .5) * .25
        col = mix(midc, shadow, np.clip(thick * .85 + var, 0, 1))
        col = mix(col, topc, topl * .55)
        col = mix(col, litc, ss(.15, .85, lit))
        col = mix(col, rim, ss(.75, 1.0, lit) * .55)
        if light_xy is not None and P['light'] == 'sun':
            d = np.hypot((xx - light_xy[0]) / W, (yy - light_xy[1]) / H)
            col = mix(col, litc, (1 - ss(0, .5, d)) * .35 * (1 - thick * .5))
        img = over(img, col, a * .96)
    return img

def cumulus(img, rng, P, W, H, cx, cy, width, height, nblobs, light_xy, alpha=.97):
    """a puffy cloud bank built from soft blobs, flat at the base, its edges roughened by noise, lit from light_xy"""
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    dens = np.zeros((H, W), np.float32)
    base_y = cy + height * .32
    for _ in range(nblobs):
        bx = cx + (rng.random() - .5) * width; t = max(0.0, 1 - abs(bx - cx) / (width / 2))
        r = height * (.18 + .5 * t ** .8 * rng.uniform(.55, 1.1)); by = base_y - r * rng.uniform(.35, .95)
        x0, x1 = int(max(0, bx - 2.2 * r)), int(min(W, bx + 2.2 * r)); y0, y1 = int(max(0, by - 2.2 * r)), int(min(H, by + 2.2 * r))
        if x1 <= x0 or y1 <= y0: continue
        sub = np.exp(-(((xx[y0:y1, x0:x1] - bx) / r) ** 2 + ((yy[y0:y1, x0:x1] - by) / (r * .82)) ** 2) * 2.0)
        dens[y0:y1, x0:x1] = np.maximum(dens[y0:y1, x0:x1], sub)
    dens *= 1 - ss(base_y - height * .16, base_y + height * .22, yy)
    n = fbm(H, W, max(10, height * .3), 5, rng)
    dens = dens + (n - .5) * .55 * ss(.05, .5, dens)
    a = ss(.26, .6, cv2.GaussianBlur(dens, (0, 0), 1.4))
    soft = cv2.GaussianBlur(dens, (0, 0), max(4, height * .16))
    gx = cv2.Sobel(soft, cv2.CV_32F, 1, 0, ksize=5); gy = cv2.Sobel(soft, cv2.CV_32F, 0, 1, ksize=5)
    mag = np.sqrt(gx * gx + gy * gy) + 1e-6
    if light_xy is not None: lx, ly = light_xy[0] - cx, light_xy[1] - cy
    else: lx, ly = -.2, -1.0
    ln = math.hypot(lx, ly) or 1; lx, ly = lx / ln, ly / ln
    facing = (-gx * lx - gy * ly) / mag                    # +1 where the surface faces the light
    edge = ss(0, .6, mag / (mag.max() + 1e-6) * 2.5)
    lit = np.clip(.5 + .5 * facing * edge, 0, 1)
    low = ss(base_y - height * .9, base_y, yy)             # lower parts nearer a low sun
    thick = ss(.45, .95, soft)
    shadow, midc, topc, litc, rim = (rgb(P[k]) for k in ('cl_shadow', 'cl_mid', 'cl_top', 'cl_lit', 'cl_rim'))
    var = (fbm(H, W, max(10, height * .3), 3, rng) - .5) * .3
    col = mix(topc, midc, np.clip(thick * .7 + var + .15, 0, 1))
    col = mix(col, shadow, np.clip(thick * .55 - lit * .3 + var, 0, 1))
    if P['light'] in ('sun',):
        warm = np.clip(ss(.4, .92, lit) * (.2 + .8 * low) * .9, 0, 1)
    else:
        warm = np.clip(ss(.55, .95, lit) * (.3 + .7 * (1 - low)), 0, 1)
    col = mix(col, litc, warm)
    col = mix(col, rim, ss(.82, 1, lit) * edge * .45)
    col = cv2.GaussianBlur(col, (0, 0), 1.6)
    return over(img, col, a * alpha)

def ridge(W, base, amp, cell, rng):
    n = fbm(1, W, cell, 4, rng)[0]
    return base + (n - .5) * 2 * amp

def fill_below(img, ys, top, bot, H, depth=None, soft=1.2):
    yy = np.arange(H, dtype=np.float32)[:, None]
    a = np.clip((yy - ys[None, :]) / soft + .5, 0, 1)
    t = np.clip((yy - ys[None, :]) / (depth or H * .25), 0, 1)
    col = mix(np.broadcast_to(rgb(top), (H, len(ys), 3)), np.broadcast_to(rgb(bot), (H, len(ys), 3)), np.broadcast_to(t, (H, len(ys))))
    return over(img, col, a)

def scene(phase='dusk', W=780, H=840, hz=.65, seed=7, cloud_boxes=None, extra_sky=0, fence_off=.095, moon=None, amount='partly', nomoon=False, noprecip=False):
    # 2.0 app set: amount is clear | partly | cloudy; nomoon and noprecip leave the moon, rain and snow to the app, which moves them
    """the farm under the sky. hz: where the far ridge sits (fraction of H)"""
    P = PAL[phase]; rng = np.random.default_rng(seed)
    Y = hz * H
    sky = [(p * hz, c) for p, c in P['sky']] + [(1.0, P['sky'][-1][1])]
    img = vgrad(H, W, sky)
    tex = cv2.GaussianBlur(fbm(H, W, 90, 4, rng), (0, 0), 6)
    img = img * (1 + (tex[..., None] - .5) * .1)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    sun_xy = None
    if 'sun' in P:
        sx, sc, strength, rad = P['sun']; sun_xy = (sx * W, Y + 6)
        d = np.hypot((xx - sun_xy[0]) / (rad * W), (yy - sun_xy[1]) / (rad * W * .5))
        img = img + rgb(sc) * (np.exp(-d * d * 1.8) * strength)[..., None] * .5
    if P.get('stars'):
        L = Layer(W, H)
        for _ in range(int(140 * P['stars'] * W / 780)):
            x, y = rng.random() * W, rng.random() ** 1.6 * Y * .82
            r = rng.choice([.5, .7, .9, 1.2, 1.6], p=[.35, .3, .2, .1, .05]); fade = (1 - y / (Y * .85)) * P['stars']
            L.color('#FFFFFF', float(min(1, .25 + rng.random() * .75) * fade)); L.ctx.arc(x, y, r, 0, 2 * math.pi); L.ctx.fill()
        img = L.onto(img)
    if 'moon' in P and not nomoon:
        mx, my = (moon or P['moon'])[0] * W, (moon or P['moon'])[1] * H; sun_xy = (mx, my)
        d = np.hypot(xx - mx, yy - my)
        img = img + rgb('#9DB0E8')[None, None, :] * (np.exp(-(d / (W * .2)) ** 2) * .28)[..., None]
        img = over(img, rgb('#FFF3D6'), ss(W * .045, W * .041, d))
        crat = fbm(H, W, 6, 3, rng)
        img = over(img, rgb('#E2D7C0'), ss(W * .045, W * .041, d) * ss(.55, .75, crat) * .5)
    boxes = cloud_boxes or [(-.1, 1.1, .0, .22, 110, .36, 3.0), (-.05, .7, .14, .3, 70, .3, 2.6),     # thin veils for texture
                            (.08, 1.04, .45, .58, 46, .52, 4.2), (.18, .56, .5, .57, 30, .45, 3.2)]  # low streaks by the horizon
    if P.get('overcast'):   # a low, even cloud deck instead of veils
        boxes = [(-.15, 1.15, -.08, .5, 120, .8, 2.2), (-.1, 1.1, .3, .58, 60, .6, 3.5)]
    if amount == 'clear' and not P.get('overcast'): boxes = [(a, b, c, d, e, f * .45, g) for a, b, c, d, e, f, g in boxes]
    boxes = [(a, b, c * hz / .6, d * hz / .6, e, f, g) for a, b, c, d, e, f, g in boxes]
    img = clouds(img, rng, P, W, H, boxes, sun_xy, Y)
    k = Y / (.6 * H)
    banks = [(.8, .165, .46, .12, 34), (.27, .335, .56, .13, 38), (.84, .405, .4, .1, 26), (.6, .3, .22, .06, 14)]
    if amount == 'clear': banks = [(.84, .42, .34, .07, 16), (.22, .44, .26, .05, 10)]
    if P.get('cover') or amount == 'cloudy': banks += [(.45, .22, .5, .11, 30), (.2, .48, .45, .07, 20), (.62, .12, .5, .1, 28)]
    for bx, by, bw, bh, nb in banks:
        img = cumulus(img, rng, P, W, H, bx * W, by * H * k, bw * W, bh * H * k, nb, sun_xy)
    # horizon haze
    img = over(img, rgb(P['haze']), np.exp(-((yy - (Y - 6)) / (H * .045)) ** 2) * .35)
    glow = Layer(W, H)   # everything that shines, blurred and added at the end
    # far ridge with small trees
    far2 = ridge(W, Y - 22, H * .012, 200, rng)
    img = fill_below(img, far2, P['far2'], P['far'], H, H * .05)
    img = over(img, rgb(P['haze']), np.exp(-((yy - (Y - 14)) / (H * .03)) ** 2) * .3)
    far = ridge(W, Y - 8, H * .014, 140, rng)
    L = Layer(W, H)
    for fx in (.03, .09, .16, .23, .31, .38, .47, .53, .58, .79, .86):
        x = fx * W; tree(L, x, float(far[int(min(W - 1, x))]) + 2, H * rng.uniform(.045, .07), P['far_tree'], rng, depth=6, spread=.75)
    img = L.onto(img, .7)
    img = fill_below(img, far, P['far'], P['hill'], H, H * .08)
    # the cabin's rise, right of center
    mid = ridge(W, Y + 14, H * .01, 120, rng) - H * .03 * np.exp(-((np.arange(W) - W * .68) / (W * .16)) ** 2)
    img = over(img, rgb(P['haze']), np.exp(-((yy - (Y + 4)) / (H * .02)) ** 2) * .18)
    L = Layer(W, H); c = L.ctx
    hx, hy = W * .69, float(mid[int(W * .69)]) + 2; s = W / 780
    evergreen(L, W * .615, float(mid[int(W * .615)]) + 3, 52 * s, P['tree'])
    # the cabin
    L.color(P['house']); c.rectangle(hx - 30 * s, hy - 26 * s, 60 * s, 26 * s); c.fill()
    L.color(P['roof']); c.move_to(hx - 36 * s, hy - 25 * s); c.line_to(hx, hy - 50 * s); c.line_to(hx + 36 * s, hy - 25 * s); c.close_path(); c.fill()
    c.rectangle(hx + 14 * s, hy - 52 * s, 7 * s, 16 * s); c.fill()
    # a second building on the right, behind the big tree
    bx, by = W * .965, float(mid[min(W - 1, int(W * .965))]) + 4
    L.color(P['house']); c.rectangle(bx - 34 * s, by - 24 * s, 70 * s, 24 * s); c.fill()
    L.color(P['roof']); c.move_to(bx - 40 * s, by - 23 * s); c.line_to(bx - 6 * s, by - 44 * s); c.line_to(bx + 40 * s, by - 23 * s); c.close_path(); c.fill()
    # trees on the near rise
    tree(L, W * .05, float(mid[int(W * .05)]) + 18, H * .15, P['tree'], rng, depth=8, spread=.62)
    tree(L, W * .165, float(mid[int(W * .165)]) + 8, H * .1, P['tree'], rng, depth=7, spread=.7)
    tree(L, W * .51, float(mid[int(W * .51)]) + 6, H * .085, P['tree'], rng, depth=7, spread=.72)
    img = L.onto(img, .35)
    img = fill_below(img, mid, P['field_top'], P['field_bot'], H, H * .32)
    if P.get('warmfield'):   # the cabin's warm light on the field
        d = np.hypot((xx - hx) / (W * .28), (yy - (hy + H * .04)) / (H * .06))
        img = img + rgb(P['warmfield']) * (np.exp(-d * d) * .16 * (yy > mid[None, :]))[..., None]
    # windows and string lights
    if P['window'] != '#6A6156':
        gl = glow.ctx
        for wx in (-18, -2):
            glow.color(P['window'], .95); gl.rectangle(hx + wx * s, hy - 19 * s, 9 * s, 10 * s); gl.fill()
        glow.color(P['window'], .9); gl.rectangle(hx + 12 * s, hy - 20 * s, 8 * s, 20 * s); gl.fill()
        glow.color(P['window'], .8); gl.rectangle(bx - 22 * s, by - 16 * s, 10 * s, 8 * s); gl.fill()
    if P['lights']:
        cols = ['#FFE3A6', '#FFD08A', '#FF9C7E', '#A6E4FF', '#FFE3A6', '#B9F2C8']
        for i in range(15):   # along the cabin's roof
            t = i / 14; x = hx - 36 * s + t * 72 * s; y = hy - 25 * s - (1 - abs(t - .5) * 2) * 25 * s
            glow.color(cols[i % len(cols)], 1); glow.ctx.arc(x, y + 1, 1.6 * s, 0, 2 * math.pi); glow.ctx.fill()
        for i in range(12):   # along the second building
            t = i / 11; x = bx - 40 * s + t * 80 * s; y = by - 23 * s - (1 - abs(t - .43) / .57) * 21 * s if t < .43 else by - 44 * s + (t - .43) / .57 * 21 * s
            glow.color(cols[(i + 2) % len(cols)], 1); glow.ctx.arc(x, y + 1, 1.5 * s, 0, 2 * math.pi); glow.ctx.fill()
        ex, ey = W * .615, float(mid[int(W * .615)]) + 3   # the little tree: lights and a star
        for i in range(16):
            t = rng.random(); w = 52 * s * (.4 - t * .28)
            glow.color(cols[i % len(cols)], 1); glow.ctx.arc(ex + rng.uniform(-w, w), ey - t * 52 * s * .9, 1.3 * s, 0, 2 * math.pi); glow.ctx.fill()
        glow.color('#FFE9B0', 1); glow.ctx.arc(ex, ey - 54 * s, 2.4 * s, 0, 2 * math.pi); glow.ctx.fill()
    # the big oak on the right, in front of everything on the rise
    L = Layer(W, H)
    tree(L, W * .935, Y + H * .15, H * .27, P['tree'], rng, depth=10, spread=.6, lean=-.06)
    img = L.onto(img, .3)
    # a far fence by the cabin
    L = Layer(W, H); c = L.ctx; L.color(P['fence'], .85)
    fy = lambda x: float(mid[int(min(W - 1, max(0, x)))]) + 22 * s
    for x in np.arange(W * .44, W * .84, 16 * s):
        c.set_line_width(1.6 * s); c.move_to(x, fy(x)); c.line_to(x, fy(x) - 12 * s); c.stroke()
    c.set_line_width(1.2 * s)
    for off in (9, 4):
        c.move_to(W * .44, fy(W * .44) - off * s)
        for x in np.arange(W * .44, W * .84, 8 * s): c.line_to(x, fy(x) - off * s)
        c.stroke()
    img = L.onto(img, .4)
    # frost, grass and the main fence
    fr = rng.random((H, W)).astype(np.float32)
    field = (yy > (mid[None, :] + 4)).astype(np.float32) * ((yy - Y) / (H - Y)).clip(0, 1)
    img = over(img, rgb(P['frost']), (fr > .985) * field * rng.random((H, W)).astype(np.float32) * .45)
    img = over(img, rgb(P['frost']), cv2.GaussianBlur(fbm(H, W, 26, 4, rng, stretch=3.0), (0, 0), 1.5) ** 3 * field * .35)
    L = Layer(W, H); c = L.ctx
    base = lambda x: Y + H * fence_off - H * .01 * math.sin(x / W * math.pi * 1.1) + (x / W) * H * -.008
    posts = np.arange(-10, W + 40, 76 * s)
    for x in posts:
        y = base(x); L.color(P['fence']); c.rectangle(x - 4 * s, y - 52 * s, 8 * s, 58 * s); c.fill()
        L.color(P['fence_lit'], .55); c.rectangle(x - 4 * s, y - 52 * s, 8 * s, 1.6 * s); c.fill()
    for off, th in ((44, 7), (24, 7)):
        L.color(P['fence']); c.set_line_width(th * s); c.move_to(-10, base(-10) - off * s)
        for x in np.arange(-10, W + 40, 10): c.line_to(x, base(x) - off * s)
        c.stroke()
        L.color(P['fence_lit'], .5); c.set_line_width(1.2 * s); c.move_to(-10, base(-10) - (off + th / 2) * s)
        for x in np.arange(-10, W + 40, 10): c.line_to(x, base(x) - (off + th / 2) * s)
        c.stroke()
    for _ in range(int(26 * W / 780)):   # grass tufts in front, mostly at the sides
        x = rng.choice([rng.random() * W * .3, W - rng.random() * W * .3, rng.random() * W]); y = base(x) + 14 + (H - base(x)) * rng.uniform(.25, .9)
        if y > H - 4: continue
        L.color(P['tree'], .55)
        for _ in range(rng.integers(3, 7)):
            ang = -math.pi / 2 + rng.normal(0, .3); ln = rng.uniform(10, 34) * s
            c.set_line_width(rng.uniform(.6, 1.4) * s); c.move_to(x, y); c.curve_to(x, y - ln * .5, x + math.cos(ang) * ln * .7, y + math.sin(ang) * ln * .7, x + math.cos(ang) * ln, y + math.sin(ang) * ln); c.stroke()
    img = L.onto(img, .25)
    if P.get('bokeh'):
        for _ in range(9):
            x, y = rng.random() * W, Y + H * rng.uniform(.06, .32)
            glow.color('#FFC874', 1); glow.ctx.arc(x, y, rng.uniform(1.2, 2.2) * s, 0, 2 * math.pi); glow.ctx.fill()
    if P.get('rain') and not noprecip:
        L = Layer(W, H); L.color('#C9D6EA', .35)
        for _ in range(int(420 * W / 780)):
            x, y = rng.random() * W, rng.random() * H; ln = rng.uniform(10, 24) * s
            L.ctx.set_line_width(.9 * s); L.ctx.move_to(x, y); L.ctx.line_to(x - ln * .18, y + ln); L.ctx.stroke()
        img = L.onto(img)
    if P.get('snow') and not noprecip:
        L = Layer(W, H)
        for _ in range(int(380 * W / 780)):
            L.color('#FFFFFF', float(rng.uniform(.4, .95))); L.ctx.arc(rng.random() * W, rng.random() * H, rng.uniform(.8, 2.4) * s, 0, 2 * math.pi); L.ctx.fill()
        img = L.onto(img, .3)
    p, a = glow.arr()
    img = img + p * .9 + cv2.GaussianBlur(p, (0, 0), 5) * 1.6 + cv2.GaussianBlur(p, (0, 0), 16) * 1.4
    # a little bloom on the brightest sky, and a soft vignette
    lum = img.mean(axis=2, keepdims=True)
    img = img + cv2.GaussianBlur(np.clip(img - .72, 0, 1), (0, 0), 18) * .5
    v = 1 - .22 * (((xx - W / 2) / (W * .75)) ** 2 + ((yy - H * .45) / (H * .9)) ** 2)
    img = img * v[..., None]
    return np.clip(img, 0, 1)

def lights_hero(W=780, H=460, seed=11):
    P = PAL['night']; rng = np.random.default_rng(seed)
    Y = H * .5
    img = vgrad(H, W, [(0, '#060B22'), (.5, '#101A40'), (.75, '#1B2754'), (1, '#1B2754')])
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    L = Layer(W, H)
    for _ in range(90):
        x, y = rng.random() * W, rng.random() ** 1.5 * Y * .9
        L.color('#FFFFFF', float(rng.uniform(.2, .9) * (1 - y / Y))); L.ctx.arc(x, y, rng.choice([.5, .8, 1.1]), 0, 2 * math.pi); L.ctx.fill()
    img = L.onto(img)
    img = cumulus(img, rng, P, W, H, W * .2, H * .2, W * .4, H * .14, 20, (W * .1, -H * .5), .8)
    far = ridge(W, Y + 6, H * .02, 150, rng); img = fill_below(img, far, '#1B2550', '#141C40', H, H * .1)
    L = Layer(W, H)
    for fx in (.06, .14, .3, .7, .82, .93):
        tree(L, fx * W, float(far[int(fx * W)]) + 3, H * rng.uniform(.1, .15), '#0E1330', rng, depth=7, spread=.7)
    img = L.onto(img, .5)
    near = ridge(W, Y + 30, H * .015, 120, rng); img = fill_below(img, near, '#1A2246', '#0B1028', H, H * .4)
    # the road, narrowing to the hills
    L = Layer(W, H); c = L.ctx; L.color('#141A36'); vx, vy = W * .5, Y + 26
    c.move_to(W * .2, H); c.line_to(vx - 6, vy); c.line_to(vx + 6, vy); c.line_to(W * .8, H); c.close_path(); c.fill()
    L.color('#FFC874', .7)
    for i in range(9):
        t0, t1 = (i / 9) ** 1.8, ((i + .45) / 9) ** 1.8
        c.set_line_width(1 + 3 * t1); c.move_to(vx, vy + (H - vy) * t0); c.line_to(vx, vy + (H - vy) * t1); c.stroke()
    img = L.onto(img, .4)
    glow = Layer(W, H); wire = Layer(W, H)
    cols = ['#FF8A7A', '#FFC75A', '#6FE3B4', '#8ED8FF', '#C6B6FF', '#FF9FD1']
    for k in range(9):   # arches, near to far
        t = (k / 8) ** 1.5; half = (W * .62) * (1 - t) + 8; base = H + 30 - (H + 30 - vy - 2) * t; top = base - (H * 1.25) * (1 - t) - 10
        wire.color('#3C4A80', .8); wire.ctx.set_line_width(2.4 * (1 - t) + .6)
        wire.ctx.move_to(vx - half, base); wire.ctx.curve_to(vx - half, top, vx + half, top, vx + half, base); wire.ctx.stroke()
        n = int(30 - 20 * t)
        for i in range(n + 1):
            u = i / n; p0, p1, p2, p3 = (vx - half, base), (vx - half, top), (vx + half, top), (vx + half, base)
            bx = (1 - u) ** 3 * p0[0] + 3 * (1 - u) ** 2 * u * p1[0] + 3 * (1 - u) * u * u * p2[0] + u ** 3 * p3[0]
            by = (1 - u) ** 3 * p0[1] + 3 * (1 - u) ** 2 * u * p1[1] + 3 * (1 - u) * u * u * p2[1] + u ** 3 * p3[1]
            glow.color(cols[(i + k) % len(cols)], 1); glow.ctx.arc(bx, by, 4.2 * (1 - t) + 1.1, 0, 2 * math.pi); glow.ctx.fill()
    img = wire.onto(img, .4)
    c = glow.ctx   # a car's tail lights
    glow.color('#FF5A4E', 1); c.arc(vx - 34, H * .86, 6, 0, 2 * math.pi); c.fill(); c.arc(vx + 34, H * .86, 6, 0, 2 * math.pi); c.fill()
    L = Layer(W, H); L.color('#0B0F24'); L.ctx.rectangle(vx - 52, H * .8, 104, 40); L.ctx.fill(); L.ctx.move_to(vx - 40, H * .8); L.ctx.line_to(vx - 28, H * .73); L.ctx.line_to(vx + 28, H * .73); L.ctx.line_to(vx + 40, H * .8); L.ctx.close_path(); L.ctx.fill()
    img = L.onto(img, .6)
    p, a = glow.arr()
    img = img + p + cv2.GaussianBlur(p, (0, 0), 5) * 1.8 + cv2.GaussianBlur(p, (0, 0), 18) * 1.6
    v = 1 - .25 * (((xx - W / 2) / (W * .7)) ** 2 + ((yy - H * .5) / H) ** 2)
    return np.clip(img * v[..., None], 0, 1)

def fade_bottom(img, frac, col, start=None):
    H = img.shape[0]; yy = np.arange(H, dtype=np.float32)[:, None]
    s0 = (start if start is not None else 1 - frac) * H
    t = ss(s0, H, yy)
    return mix(img, np.broadcast_to(rgb(col), img.shape), np.broadcast_to(t, img.shape[:2]))

def save(img, path, q=90):
    out = (np.clip(img, 0, 1) * 255 + .5).astype(np.uint8)[..., ::-1]
    if path.endswith('.jpg'): cv2.imwrite(path, out, [cv2.IMWRITE_JPEG_QUALITY, q])
    else: cv2.imwrite(path, out)

if __name__ == '__main__':
    import sys, time
    out = 'out/'   # the mockups' pictures; the app's come from appsky.py
    t = time.time()
    for ph in (sys.argv[1:] or ['dusk']):
        if ph == 'hero': save(lights_hero(), out + 'hero.jpg'); continue
        if ph == 'lock': save(scene('night', 780, 1688, hz=.82, seed=7, fence_off=.06, moon=(.8, .085)), out + 'lock.jpg'); continue
        img = scene(ph)
        save(fade_bottom(img, .14, '#151A35' if ph != 'day' else '#F7F0E6'), out + ph + '.jpg')
        save(img, out + ph + '-raw.jpg')
    print('painted', sys.argv[1:], round(time.time() - t, 1), 's')
