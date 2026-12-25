# 3.0: seven more paintings, for the kinds of place and event that had none of their own: a party, a horse farm, a trail in the
# woods, the open road, a street of shops, a bounce castle and a playground. The same painter, the same farm country.
import math, numpy as np, cv2, cairolite as cairo
import kinds
from kinds import *
dark = lambda h, k: '#%02X%02X%02X' % tuple(int(v * 255 * k) for v in rgb(h)); lite = lambda h, k: '#%02X%02X%02X' % tuple(int(255 * (v + (1 - v) * k)) for v in rgb(h))
grid = lambda W, H: tuple(a.astype(np.float32) for a in np.mgrid[0:H, 0:W])
def poly(L, col, *p, a=1.0):
    L.color(col, a); L.ctx.move_to(*p[0]); [L.ctx.line_to(*q) for q in p[1:]]; L.ctx.close_path(); L.ctx.fill()
def rect(L, col, x, y, w, h, a=1.0): L.color(col, a); L.ctx.rectangle(x, y, w, h); L.ctx.fill()
def rrect(L, x, y, w, h, r):
    c = L.ctx; c.new_sub_path(); c.arc(x + w - r, y + r, r, -math.pi / 2, 0); c.arc(x + w - r, y + h - r, r, 0, math.pi / 2); c.arc(x + r, y + h - r, r, math.pi / 2, math.pi); c.arc(x + r, y + r, r, math.pi, 1.5 * math.pi); c.close_path()
JOY = ['#EE6A5E', '#F2B84B', '#4FB594', '#5E9BE6', '#A483E8', '#F088B2']

# ---- a party: a bunch of balloons tied to a present, bunting on the fence
def balloon(L, x, y, r, col, s):
    c = L.ctx; g = cairo.radial(x - r * .34, y - r * .42, r * .08, x, y, r * 1.12); g.stop(0, *C(lite(col, .62))); g.stop(.34, *C(lite(col, .14))); g.stop(.8, *C(col)); g.stop(1, *C(dark(col, .68)))
    shade(L, g); c.move_to(x, y - r * 1.04); c.curve_to(x + r * .62, y - r * 1.04, x + r * .98, y - r * .56, x + r * .96, y - r * .02); c.curve_to(x + r * .94, y + r * .6, x + r * .36, y + r * 1.06, x, y + r * 1.18); c.curve_to(x - r * .36, y + r * 1.06, x - r * .94, y + r * .6, x - r * .96, y - r * .02); c.curve_to(x - r * .98, y - r * .56, x - r * .62, y - r * 1.04, x, y - r * 1.04); c.close_path(); c.fill()
    poly(L, dark(col, .74), (x, y + r * 1.14), (x - r * .12, y + r * 1.3), (x + r * .12, y + r * 1.3))
    L.color('#FFFFFF', .5); c.save(); c.translate(x - r * .4, y - r * .5); c.rotate(-.7); c.scale(1, .52); c.arc(0, 0, r * .2, 0, 2 * math.pi); c.restore(); c.fill()
def party(img, glow, W, H, s, base, P, rng):
    L = Layer(W, H); c = L.ctx; tx, ty = W * .37, H * .815; u = 58 * s; cx, cy = W * .37, H * .355
    B = [(-.05, 1.0, .98), (-1.0, .62, 1.0), (.92, .7, 1.0), (-1.72, -.1, .94), (-.55, -.12, 1.08), (.5, .02, 1.02), (1.62, -.02, .96), (-1.12, -.98, 1.0), (.0, -1.0, 1.06), (1.14, -.9, 1.0), (-.42, -1.86, .92), (.62, -1.82, .96)]
    L.color('#F6F2FF', .62); c.set_line_width(1.5 * s)
    for i, (dx, dy, k) in enumerate(B): x, y, r = cx + dx * u, cy + dy * u, 40 * s * k; c.move_to(x, y + r * 1.28); c.curve_to(x + math.sin(i * 1.7) * 10 * s, y + (ty - y) * .5, tx + dx * 12 * s, ty - 90 * s, tx, ty - 30 * s); c.stroke()
    order = sorted(range(len(B)), key=lambda i: B[i][1])
    for i in order: dx, dy, k = B[i]; balloon(L, cx + dx * u, cy + dy * u, 40 * s * k, JOY[(i * 5 + 1) % 6], s)
    for i, (x, y, k) in enumerate(((.70, .17, .62), (.80, .385, .46), (.915, .20, .54), (.625, .07, .34), (.075, .12, .44), (.97, .42, .34), (.555, .30, .30))):
        X, Y, r = W * x, H * y, 40 * s * k; L.color('#F6F2FF', .5); c.set_line_width(1.2 * s); c.move_to(X, Y + r * 1.28); c.curve_to(X - 7 * s, Y + r * 2, X + 8 * s, Y + r * 2.8, X - 2 * s, Y + r * 3.8); c.stroke(); balloon(L, X, Y, r, JOY[(i * 2 + 3) % 6], s)
    for _ in range(120):   # confetti
        x, y, a, w, h = rng.random() * W, rng.random() ** 1.15 * H * .66, rng.random() * math.pi, rng.uniform(3, 7) * s, rng.uniform(1.6, 3.2) * s; L.color(JOY[rng.integers(0, 6)] if rng.random() < .8 else '#FFF3D6', float(rng.uniform(.55, .95))); c.save(); c.translate(x, y); c.rotate(a); c.rectangle(-w / 2, -h / 2, w, h); c.restore(); c.fill()
    posts = np.arange(-10, W + 40, 76 * s)
    for j, x0 in enumerate(posts[:-1]):   # bunting from post to post
        x1 = x0 + 76 * s; y0, y1 = base(x0) - 47 * s, base(x1) - 47 * s; q = lambda t: (x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + math.sin(t * math.pi) * 9 * s); L.color('#F4EBDD', .8); c.set_line_width(1.2 * s); c.move_to(x0, y0); [c.line_to(*q(t)) for t in np.linspace(.1, 1, 10)]; c.stroke()
        for i in range(4): a, b = q((i + .14) / 4), q((i + .86) / 4); poly(L, JOY[(j * 4 + i) % 6], a, b, ((a[0] + b[0]) / 2, max(a[1], b[1]) + 15 * s))
    gx, gy, gw, gh = tx - 34 * s, ty - 24 * s, 68 * s, 52 * s   # the present
    L.color('#0B0A1E', .38); c.save(); c.translate(tx, gy + gh); c.scale(1, .16); c.arc(0, 0, gw * .78, 0, 2 * math.pi); c.restore(); c.fill()
    g = cairo.linear(gx, 0, gx + gw, 0); g.stop(0, *C('#F2775F')); g.stop(1, *C('#B23B4E')); shade(L, g); c.rectangle(gx, gy, gw, gh); c.fill(); rect(L, '#FF9A7E', gx - 4 * s, gy - 9 * s, gw + 8 * s, 14 * s); rect(L, '#8E2C41', gx - 4 * s, gy + 4 * s, gw + 8 * s, 2 * s, .5)
    rect(L, '#FFD98A', tx - 5.5 * s, gy - 9 * s, 11 * s, gh + 9 * s); L.color('#FFD98A'); c.set_line_width(5 * s)
    for k in (-1, 1): c.move_to(tx, gy - 9 * s); c.curve_to(tx + k * 8 * s, gy - 34 * s, tx + k * 32 * s, gy - 30 * s, tx, gy - 9 * s); c.stroke()
    return L.onto(img, .3)

# ---- horses: a barn with a cupola, white planks, and horses out to graze
def steed(L, x, y, h, col, mane, flip=1, graze=True):
    c = L.ctx; q = lambda a, b: (x + flip * a * h, y - b * h)
    def leg(top, knee, foot, w, shade_=1.0):
        L.color(dark(col, shade_)); a, k, f = top, knee, foot; c.move_to(*q(a[0] - w, a[1])); c.curve_to(*q(a[0] - w * .7, (a[1] + k[1]) / 2), *q(k[0] - w * .55, k[1] + .05), *q(k[0] - w * .5, k[1])); c.line_to(*q(f[0] - w * .38, .06)); c.line_to(*q(f[0] - w * .62, 0)); c.line_to(*q(f[0] + w * .62, 0)); c.line_to(*q(f[0] + w * .4, .06)); c.line_to(*q(k[0] + w * .5, k[1])); c.curve_to(*q(k[0] + w * .6, k[1] + .06), *q(a[0] + w, (a[1] + k[1]) / 2), *q(a[0] + w, a[1])); c.close_path(); c.fill()
        L.color('#2A211E'); c.move_to(*q(f[0] - w * .55, .05)); c.line_to(*q(f[0] - w * .66, 0)); c.line_to(*q(f[0] + w * .66, 0)); c.line_to(*q(f[0] + w * .5, .05)); c.close_path(); c.fill()
    leg((.12, .56), (.15, .28), (.17, 0), .062, .7); leg((.60, .60), (.60, .32), (.56, 0), .075, .7)
    c.move_to(*q(.71, .93)); L.color(mane); c.curve_to(*q(.86, .92), *q(.84, .6), *q(.86, .3)); c.curve_to(*q(.80, .36), *q(.76, .56), *q(.73, .74)); c.close_path(); c.fill()
    L.color(col); c.move_to(*q(-.02, .99)); c.curve_to(*q(.1, .97), *q(.2, .9), *q(.34, .92)); c.curve_to(*q(.46, .95), *q(.56, 1.01), *q(.66, .97)); c.curve_to(*q(.77, .92), *q(.78, .78), *q(.74, .66)); c.curve_to(*q(.70, .56), *q(.62, .52), *q(.54, .52)); c.curve_to(*q(.4, .47), *q(.2, .46), *q(.10, .50)); c.curve_to(*q(-.02, .52), *q(-.12, .58), *q(-.13, .70)); c.curve_to(*q(-.13, .86), *q(-.10, .98), *q(-.02, .99)); c.close_path(); c.fill()
    if graze:
        L.color(col); c.move_to(*q(.06, .985)); c.curve_to(*q(-.12, .95), *q(-.26, .72), *q(-.36, .50)); c.curve_to(*q(-.43, .45), *q(-.50, .29), *q(-.565, .13)); c.curve_to(*q(-.585, .06), *q(-.535, .02), *q(-.475, .055)); c.curve_to(*q(-.42, .13), *q(-.345, .19), *q(-.27, .31)); c.curve_to(*q(-.22, .42), *q(-.12, .5), *q(-.06, .56)); c.close_path(); c.fill()
        poly(L, col, q(-.35, .50), q(-.36, .60), q(-.30, .54)); L.color(mane); c.move_to(*q(.05, 1.0)); c.curve_to(*q(-.14, .97), *q(-.28, .74), *q(-.375, .52)); c.curve_to(*q(-.33, .5), *q(-.29, .52), *q(-.27, .54)); c.curve_to(*q(-.2, .7), *q(-.1, .84), *q(.05, .93)); c.close_path(); c.fill()
    else:
        L.color(col); c.move_to(*q(.06, .98)); c.curve_to(*q(-.04, 1.08), *q(-.14, 1.22), *q(-.2, 1.36)); c.line_to(*q(-.215, 1.45)); c.line_to(*q(-.26, 1.37)); c.curve_to(*q(-.34, 1.32), *q(-.44, 1.2), *q(-.52, 1.12)); c.curve_to(*q(-.55, 1.07), *q(-.51, 1.03), *q(-.46, 1.04)); c.curve_to(*q(-.38, 1.06), *q(-.32, 1.09), *q(-.27, 1.1)); c.curve_to(*q(-.22, .98), *q(-.16, .84), *q(-.13, .68)); c.close_path(); c.fill()
        L.color(mane); c.move_to(*q(.05, 1.0)); c.curve_to(*q(-.05, 1.1), *q(-.14, 1.24), *q(-.2, 1.4)); c.curve_to(*q(-.24, 1.38), *q(-.25, 1.34), *q(-.23, 1.3)); c.curve_to(*q(-.17, 1.16), *q(-.08, 1.03), *q(.02, .95)); c.close_path(); c.fill()
    leg((.00, .58), (-.02, .29), (.0, 0), .066); leg((.66, .66), (.70, .34), (.67, 0), .082)
    g = cairo.linear(*q(0, 1), *q(0, .46)); g.stop(0, 1, 1, 1, .16); g.stop(.45, 1, 1, 1, 0); g.stop(1, 0, 0, 0, .3); shade(L, g); c.move_to(*q(-.1, .97)); c.curve_to(*q(.2, .88), *q(.5, 1.0), *q(.72, .9)); c.line_to(*q(.70, .56)); c.curve_to(*q(.4, .46), *q(.2, .46), *q(-.08, .56)); c.close_path(); c.fill()
def farm(img, glow, W, H, s, mid, P, rng):
    L = Layer(W, H); c = L.ctx; bx, by = W * .70, float(mid[int(W * .70)]) + 26 * s; w, h, r = 118 * s, 62 * s, 58 * s
    L.color('#1B2A16', .3); c.save(); c.translate(bx, by + 3 * s); c.scale(1, .07); c.arc(0, 0, w * 1.16, 0, 2 * math.pi); c.restore(); c.fill()
    rect(L, '#F1E9DA', bx - w, by - h, 2 * w, h); g = cairo.linear(0, by - h, 0, by); g.stop(0, *C('#6C6A7A', .5)); g.stop(.4, *C('#6C6A7A', 0)); shade(L, g); c.rectangle(bx - w, by - h, 2 * w, h); c.fill()
    for i in range(1, 16): rect(L, '#CDC2B0', bx - w + i * w / 8, by - h, 1.2 * s, h, .55)
    c.move_to(bx - w * 1.09, by - h + 3 * s); c.line_to(bx - w * .66, by - h - r); c.line_to(bx + w * .66, by - h - r); c.line_to(bx + w * 1.09, by - h + 3 * s); c.close_path(); g = cairo.linear(0, by - h - r, 0, by - h); g.stop(0, *C('#3E7A5C')); g.stop(1, *C('#26523E')); shade(L, g); c.fill()
    for k in range(1, 5): rect(L, '#1F4533', bx - w * (.66 + k * .085), by - h - r + k * r / 5, 2 * w * (.66 + k * .085), 1.4 * s, .5)
    for k in (-.44, .44, 0):   # cupolas, the middle one with a vane
        x, z = bx + k * w, 1.25 if k == 0 else .9; y = by - h - r; rect(L, '#F4ECDD', x - 11 * s * z, y - 20 * s * z, 22 * s * z, 22 * s * z); rect(L, '#6A6156', x - 5 * s * z, y - 15 * s * z, 10 * s * z, 12 * s * z); poly(L, '#26523E', (x - 16 * s * z, y - 19 * s * z), (x, y - 40 * s * z), (x + 16 * s * z, y - 19 * s * z))
    L.color('#3A3330'); c.set_line_width(2 * s); y = by - h - r - 50 * s; c.move_to(bx, y); c.line_to(bx, y - 24 * s); c.stroke(); c.move_to(bx - 13 * s, y - 13 * s); c.line_to(bx + 13 * s, y - 13 * s); c.stroke(); poly(L, '#3A3330', (bx + 20 * s, y - 13 * s), (bx + 11 * s, y - 19 * s), (bx + 11 * s, y - 7 * s))
    rect(L, '#26523E', bx - 23 * s, by - 47 * s, 46 * s, 47 * s); rect(L, '#4A3A30', bx - 19 * s, by - 43 * s, 38 * s, 43 * s); L.color('#26523E'); c.set_line_width(3 * s)
    for a, b in ((-1, 1), (1, -1)): c.move_to(bx + a * 19 * s, by - 43 * s); c.line_to(bx + b * 19 * s, by); c.stroke()
    for k in (-.78, -.52, .52, .78): rect(L, '#26523E', bx + k * w - 9 * s, by - 40 * s, 18 * s, 21 * s); rect(L, '#5B4636', bx + k * w - 6.5 * s, by - 37.500 * s, 13 * s, 16 * s)
    img = L.onto(img, .3); L = Layer(W, H); c = L.ctx
    for x, y, h, col, mane, f, gz in ((.395, .800, 88, '#6B432E', '#2A1A16', -1, False), (.225, .832, 118, '#9A5631', '#3A2018', 1, True), (.105, .812, 60, '#B0713F', '#5A3420', -1, False)):
        X, Y = W * x, H * y; L.color('#16240F', .34); c.save(); c.translate(X + f * .3 * h * s * .72, Y); c.scale(1, .1); c.arc(0, 0, h * s * .5, 0, 2 * math.pi); c.restore(); c.fill(); steed(L, X, Y, h * s * .72, col, mane, f, gz); [L.color('#1A1210'), c.arc(X - f * .425 * h * s * .72, Y - .33 * h * s * .72, 1.7 * s, 0, 2 * math.pi), c.fill()] if gz else None
    return L.onto(img, .3)

# ---- nature: a trail between the evergreens, in the morning mist
def woods_back(img, glow, W, H, s, mid, P, rng):
    yy, xx = grid(W, H)
    for r, (y, h, col, n, mist) in enumerate(((.66, .15, '#7FA79A', 30, .5), (.69, .23, '#5B8C7E', 22, .42), (.725, .33, '#3D7064', 15, .34))):
        L = Layer(W, H)
        for i in range(n):
            x = (i + rng.uniform(.1, .9)) / n; near = abs(x - .5); k = h * (.62 + near * .95) * rng.uniform(.8, 1.16); fir(L, W * x, H * (y + rng.uniform(0, .02)), H * k, col, rng)
        img = L.onto(img, .5); img = over(img, rgb('#DDEBD6'), np.exp(-((yy - H * (y - .01)) / (H * .07)) ** 2) * mist)
    return img
def fir(L, x, y, h, col, rng, a=1.0):
    c = L.ctx; rect(L, dark(col, .55), x - h * .018, y - h * .1, h * .036, h * .12); n = 8
    for k in range(n):
        t = k / n; w = h * (.235 - t * .195); yb = y - h * .07 - h * t * .86; L.color(dark(col, .86 + .2 * (k % 2)), a); d = h * .035; c.move_to(x, yb - h * .2); c.curve_to(x + w * .25, yb - h * .09, x + w * .6, yb - h * .03, x + w, yb + d * .4); c.curve_to(x + w * .6, yb + d, x + w * .3, yb + d * .5, x, yb + d); c.curve_to(x - w * .3, yb + d * .5, x - w * .6, yb + d, x - w, yb + d * .4); c.curve_to(x - w * .6, yb - h * .03, x - w * .25, yb - h * .09, x, yb - h * .2); c.close_path(); c.fill()
def trail(img, glow, W, H, s, base, P, rng):
    yy, xx = grid(W, H); L = Layer(W, H); c = L.ctx   # the path, worn and pale, winding away
    g = cairo.linear(0, H * .70, 0, H); g.stop(0, *C('#D9CFA8')); g.stop(1, *C('#A88F62')); shade(L, g); c.move_to(W * .22, H + 6); c.curve_to(W * .34, H * .92, W * .66, H * .90, W * .57, H * .805); c.curve_to(W * .52, H * .755, W * .44, H * .755, W * .485, H * .70); c.line_to(W * .51, H * .70); c.curve_to(W * .49, H * .748, W * .60, H * .75, W * .655, H * .805); c.curve_to(W * .75, H * .9, W * .60, H * .93, W * .60, H + 6); c.close_path(); c.fill(); img = L.onto(img, 1.2)
    L = Layer(W, H); c = L.ctx   # a footbridge where the trail crosses the creek
    L.color('#7FB3B8', .9); c.move_to(-6, H * .868); c.curve_to(W * .2, H * .845, W * .42, H * .872, W * .60, H * .853); c.curve_to(W * .8, H * .834, W * .9, H * .86, W + 6, H * .842); c.line_to(W + 6, H * .884); c.curve_to(W * .9, H * .905, W * .8, H * .872, W * .6, H * .893); c.curve_to(W * .4, H * .914, W * .2, H * .884, -6, H * .908); c.close_path(); c.fill(); L.color('#E9F6F2', .5); c.set_line_width(1.6 * s)
    for x, y, w in ((.06, .884, .1), (.2, .872, .07), (.78, .858, .08), (.9, .872, .07), (.3, .893, .06)): c.move_to(W * x, H * y); c.curve_to(W * (x + w * .3), H * (y - .004), W * (x + w * .7), H * (y + .004), W * (x + w), H * y); c.stroke()
    img = L.onto(img, .8); L = Layer(W, H); c = L.ctx; x0, x1, yb = W * .385, W * .735, H * .862
    arch = lambda x, d=0: yb - math.sin((x - x0) / (x1 - x0) * math.pi) * 24 * s + d
    for i in range(24): xa, xb = x0 + (x1 - x0) * i / 24, x0 + (x1 - x0) * (i + .86) / 24; poly(L, ['#8A6644', '#7B5839', '#96724E'][i % 3], (xa, arch(xa)), (xb, arch(xb)), (xb - 6 * s, arch(xb) + 26 * s), (xa - 6 * s, arch(xa) + 26 * s))
    for d, lw, col in ((-46, 6, '#6B4A30'), (-24, 4, '#6B4A30')):
        for off, dim in ((0, .82), (26, 1)): L.color(dark(col, dim)); c.set_line_width(lw * s); c.move_to(x0 - off * .23 * s, arch(x0) + (d + off) * s); [c.line_to(x - off * .23 * s, arch(x) + (d + off) * s) for x in np.linspace(x0, x1, 30)]; c.stroke()
    for i in range(7): x = x0 + (x1 - x0) * i / 6; [rect(L, dark('#6B4A30', dim), x - 4 * s - off * .23 * s, arch(x) + (off - 52) * s, 8 * s, 56 * s) for off, dim in ((0, .78), (26, .96))]
    img = L.onto(img, .3); L = Layer(W, H); c = L.ctx   # the near trees frame it
    for x, y, h in ((.045, .99, .86), (.155, .955, .60), (.955, 1.0, .92), (.845, .955, .56)): fir(L, W * x, H * y, H * h, '#1F4A41', rng)
    px, py = W * .285, H * .93; rect(L, '#6B4A30', px - 5 * s, py - 92 * s, 10 * s, 96 * s); L.color('#8A6644'); rrect(L, px - 12 * s, py - 90 * s, 82 * s, 26 * s, 4 * s); c.fill(); poly(L, '#8A6644', (px + 66 * s, py - 90 * s), (px + 86 * s, py - 77 * s), (px + 66 * s, py - 64 * s)); L.color('#F6E9C8'); c.set_line_width(4 * s); c.move_to(px + 4 * s, py - 77 * s); c.line_to(px + 48 * s, py - 77 * s); c.stroke(); c.move_to(px + 38 * s, py - 84 * s); c.line_to(px + 50 * s, py - 77 * s); c.line_to(px + 38 * s, py - 70 * s); c.stroke(); img = L.onto(img, .35)
    beam = Layer(W, H)   # morning light between the trunks
    for x, w, a in ((.46, .045, .13), (.55, .06, .16), (.655, .04, .11)): poly(beam, '#FFE9B8', (W * (x + .16), -4), (W * (x + .16 + w), -4), (W * (x + w * .9 - .06), H * .86), (W * (x - .08), H * .86), a=a)
    p, a = beam.arr(); m = ss(H * .9, H * .3, yy)[..., None]; img = img + cv2.GaussianBlur(p, (0, 0), 34) * m * .7; return img * (1 - .26 * ss(H * .8, H, yy))[..., None]

# ---- a day trip: the road over the hills, first thing in the morning
def far_hills(img, glow, W, H, s, mid, P, rng):
    yy, xx = grid(W, H)
    for b, amp, cell, top, bot in ((.545, .07, 520, '#8C84B8', '#B79BBE'), (.60, .055, 420, '#6F6FA8', '#9A88B6'), (.655, .04, 340, '#54609A', '#7C7CAE')):
        img = fill_below(img, ridge(W, H * b, H * amp, cell, rng), top, bot, H, H * .12); img = over(img, rgb('#F3BBA5'), np.exp(-((yy - H * (b + .06)) / (H * .035)) ** 2) * .24)
    return img
def road(img, glow, W, H, s, base, P, rng):
    # its middle and half width, from the ridge (t = 0) to our feet (t = 1)
    q = lambda t: (W * (.60 + .165 * math.sin(t * 5.2 + 2.3) * (1 - t) ** .7 - .10 * t), H * (.665 + .345 * t ** 1.55), W * (.0035 + .215 * t ** 1.9)); T = np.linspace(0, 1, 90); L = Layer(W, H); c = L.ctx
    side = lambda k: [(q(t)[0] + k * q(t)[2], q(t)[1]) for t in T]
    L.color('#D8C9A8', .5); [c.line_to(x - 9 * s * t, y) if i else c.move_to(x, y) for i, ((x, y), t) in enumerate(zip(side(-1), T))]; [c.line_to(x + 9 * s * t, y) for (x, y), t in zip(reversed(side(1)), reversed(T))]; c.close_path(); c.fill()
    g = cairo.linear(0, H * .66, 0, H); g.stop(0, *C('#8E89AE')); g.stop(.4, *C('#5A5E86')); g.stop(1, *C('#353C62')); shade(L, g); [c.line_to(*p) if i else c.move_to(*p) for i, p in enumerate(side(-1))]; [c.line_to(*p) for p in reversed(side(1))]; c.close_path(); c.fill()
    L.color('#FFD98A', .92)
    for i in range(15):
        a, b = (i / 15) ** .8, ((i + .5) / 15) ** .8; pts = [q(t) for t in np.linspace(a, b, 5)]; [c.line_to(x - hw * .022 - .4, y) if j else c.move_to(x - hw * .022 - .4, y) for j, (x, y, hw) in enumerate(pts)]; [c.line_to(x + hw * .022 + .4, y) for x, y, hw in reversed(pts)]; c.close_path(); c.fill()
    img = L.onto(img, .4); L = Layer(W, H); c = L.ctx   # a car headed out, bags on the roof
    x, y, hw = q(.70); w = hw * .40; by = y + 10 * s; bx = x + hw * .46; L.color('#0A0F28', .45); c.save(); c.translate(bx, by + 2 * s); c.scale(1, .13); c.arc(0, 0, w * 1.15, 0, 2 * math.pi); c.restore(); c.fill()
    for k in (-1, 1): rect(L, '#12162F', bx + k * w * .7 - w * .16, by - w * .24, w * .32, w * .28)
    body = '#D9584A'; g = cairo.linear(0, by - w * 1.5, 0, by); g.stop(0, *C(lite(body, .18))); g.stop(1, *C(dark(body, .72))); shade(L, g); c.move_to(bx - w, by - w * .1); c.curve_to(bx - w * 1.03, by - w * .62, bx - w * .96, by - w * .74, bx - w * .82, by - w * .8); c.curve_to(bx - w * .7, by - w * 1.36, bx - w * .58, by - w * 1.46, bx, by - w * 1.48); c.curve_to(bx + w * .58, by - w * 1.46, bx + w * .7, by - w * 1.36, bx + w * .82, by - w * .8); c.curve_to(bx + w * .96, by - w * .74, bx + w * 1.03, by - w * .62, bx + w, by - w * .1); c.close_path(); c.fill()
    L.color('#2B335E'); c.move_to(bx - w * .64, by - w * .86); c.curve_to(bx - w * .56, by - w * 1.28, bx - w * .48, by - w * 1.33, bx, by - w * 1.34); c.curve_to(bx + w * .48, by - w * 1.33, bx + w * .56, by - w * 1.28, bx + w * .64, by - w * .86); c.close_path(); c.fill(); rect(L, '#F3E9D2', bx - w * .25, by - w * .46, w * .5, w * .2)
    rect(L, '#3A3330', bx - w * .6, by - w * 1.56, w * 1.2, w * .06); [(L.color(col), rrect(L, bx + a * w, by - w * (1.56 + hh), ww * w, hh * w, w * .07), c.fill()) for a, ww, hh, col in ((-.55, .52, .34, '#C98A35'), (.02, .5, .26, '#3F9FC4'))]
    for k in (-1, 1): glow.color('#FF5A4E', 1); glow.ctx.rectangle(bx + k * w * .8 - w * .13, by - w * .66, w * .26, w * .13); glow.ctx.fill()
    X, Y = W * .235, H * .905; rect(L, '#4A4668', X - 5 * s, Y - 120 * s, 9 * s, 122 * s); L.color('#2F7A5E'); rrect(L, X - 66 * s, Y - 176 * s, 132 * s, 66 * s, 8 * s); c.fill(); L.color('#F4F1E6'); c.set_line_width(2.4 * s); rrect(L, X - 61 * s, Y - 171 * s, 122 * s, 56 * s, 6 * s); c.stroke()
    for y_, w_ in ((-153, 62), (-134, 40)): c.set_line_width(7 * s); c.move_to(X - 46 * s, Y + y_ * s); c.line_to(X - 46 * s + w_ * s, Y + y_ * s); c.stroke()
    c.set_line_width(5 * s); c.move_to(X + 42 * s, Y - 130 * s); c.line_to(X + 42 * s, Y - 156 * s); c.stroke(); c.move_to(X + 32 * s, Y - 147 * s); c.line_to(X + 42 * s, Y - 158 * s); c.line_to(X + 52 * s, Y - 147 * s); c.stroke(); return L.onto(img, .35)

# ---- shops: a little street at dusk, windows lit
def street(img, glow, W, H, s, base, P, rng):
    yy, xx = grid(W, H); g0 = H * .83; L = Layer(W, H); c = L.ctx; gc = glow.ctx
    X = [(.045, .185, .30, '#B7655C', '#EE6A5E', 'gable'), (.232, .165, .365, '#5C7E93', '#F2B84B', 'flat'), (.400, .205, .315, '#D7C3A1', '#4FB594', 'gable'), (.608, .160, .385, '#8E6A8F', '#5E9BE6', 'flat'), (.771, .190, .30, '#7E9A7B', '#EE6A5E', 'gable')]
    for i, (x, w, h, wall, aw, top) in enumerate(X):
        x, w, h = W * x, W * w, H * h; y = g0 - h; g = cairo.linear(0, y, 0, g0); g.stop(0, *C(dark(wall, .74))); g.stop(1, *C(lite(wall, .06))); shade(L, g); c.rectangle(x, y, w, h); c.fill()
        if top == 'gable': L.color(dark(wall, .5)); c.move_to(x - 9 * s, y + 2 * s); c.line_to(x + w / 2, y - 44 * s); c.line_to(x + w + 9 * s, y + 2 * s); c.close_path(); c.fill(); L.color(dark(wall, .8)); c.move_to(x + 14 * s, y + 2 * s); c.line_to(x + w / 2, y - 31 * s); c.line_to(x + w - 14 * s, y + 2 * s); c.close_path(); c.fill()
        else: rect(L, dark(wall, .5), x - 6 * s, y - 9 * s, w + 12 * s, 13 * s); [rect(L, dark(wall, .62), x + 6 * s + k * (w - 12 * s) / 9, y + 5 * s, (w - 12 * s) / 9 * .55, 7 * s) for k in range(9)]
        n = 2 if w < W * .175 else 3; ww = 23 * s
        for k in range(n):   # upstairs
            cx = x + w * (k + .5) / n; yw = y + 28 * s; rect(L, '#2A2A48', cx - ww / 2 - 2.5 * s, yw - 2.5 * s, ww + 5 * s, 39 * s); lit_ = (i * 3 + k) % 4 != 1
            if lit_: g = cairo.linear(0, yw, 0, yw + 33 * s); g.stop(0, *C('#FFD794')); g.stop(1, *C('#EE9F52')); shade(L, g); c.rectangle(cx - ww / 2, yw, ww, 33 * s); c.fill(); glow.color('#FFB45E', .1); gc.rectangle(cx - ww / 2, yw, ww, 33 * s); gc.fill()
            rect(L, '#2A2A48', cx - .9 * s, yw, 1.8 * s, 33 * s); rect(L, lite(wall, .3), cx - ww / 2 - 5 * s, yw + 36 * s, ww + 10 * s, 4 * s)
        ys, hs = g0 - 86 * s, 74 * s; dw = 27 * s; left = i % 2 == 0; dx = x + (w - dw - 13 * s if left else 13 * s); wx = x + (12 * s if left else dw + 26 * s); wl = w - dw - 38 * s
        rect(L, '#2A2338', x + 7 * s, ys - 4 * s, w - 14 * s, hs + 16 * s); g = cairo.linear(0, ys, 0, ys + hs); g.stop(0, *C('#FFE2A8')); g.stop(1, *C('#EFA152')); shade(L, g); c.rectangle(wx, ys + 12 * s, wl, hs - 20 * s); c.fill(); shade(L, g); c.rectangle(dx, ys + 14 * s, dw, hs - 14 * s); c.fill(); glow.color('#FFB45E', .085); gc.rectangle(wx, ys + 12 * s, wl, hs - 20 * s); gc.rectangle(dx, ys + 14 * s, dw, hs - 14 * s); gc.fill()
        for k in range(5):   # what's in the window: books, bears, balls, hats
            xk, col, yb_ = wx + wl * (k + .5) / 5, JOY[(i * 2 + k) % 6], ys + hs - 8 * s; hh = (13 + 6 * ((k * 3 + i) % 3)) * s; L.color(dark(col, .86))
            if (k + i) % 3 == 0: c.arc(xk, yb_ - 7 * s, 7 * s, 0, 2 * math.pi); c.fill()
            elif (k + i) % 3 == 1: c.rectangle(xk - 5 * s, yb_ - hh, 10 * s, hh); c.fill(); rect(L, lite(col, .4), xk - 5 * s, yb_ - hh * .7, 10 * s, 2.4 * s)
            else: c.move_to(xk - 8 * s, yb_); c.line_to(xk, yb_ - hh * 1.1); c.line_to(xk + 8 * s, yb_); c.close_path(); c.fill()
        rect(L, '#8A5A34', wx, ys + hs - 9 * s, wl, 2.4 * s); rect(L, '#5B3A2A', dx + dw * .5 - 1 * s, ys + 14 * s, 2 * s, hs - 14 * s); rect(L, '#5B3A2A', dx + dw * .62, ys + hs * .62, 2.4 * s, 9 * s)
        for k in range(1, 3): rect(L, '#2A2338', wx + wl * k / 3 - 1 * s, ys + 12 * s, 2 * s, hs - 20 * s)
        ay, ah, m = ys - 13 * s, 27 * s, 9   # the awning, striped and scalloped
        for k in range(m):
            a, b = x + 3 * s + (w - 6 * s) * k / m, x + 3 * s + (w - 6 * s) * (k + 1) / m; col = aw if k % 2 else '#FFF0DA'; g = cairo.linear(0, ay, 0, ay + ah); g.stop(0, *C(dark(col, .74))); g.stop(1, *C(col)); shade(L, g); c.move_to(a + 1.5 * s, ay); c.line_to(b + .5, ay); c.line_to(b + .5, ay + ah); c.curve_to(b, ay + ah + 10 * s, a, ay + ah + 10 * s, a, ay + ah); c.close_path(); c.fill()
    img = L.onto(img, .3); L = Layer(W, H); c = L.ctx   # what stands in the windows, dark against the light
    g = cairo.linear(0, g0, 0, H); g.stop(0, *C('#7B7490')); g.stop(.16, *C('#5D5A7C')); g.stop(.17, *C('#3A3D62')); g.stop(1, *C('#1B2042')); shade(L, g); c.rectangle(0, g0, W, H - g0 + 2); c.fill(); rect(L, '#A79CB4', 0, g0 + (H - g0) * .155, W, 3 * s, .7); img = L.onto(img, .3)
    for i, (x, w, *_r) in enumerate(X): d = np.hypot((xx - W * (x + w * .5)) / (W * w * .5), (yy - (g0 + 26 * s)) / (H * .075)); img = img + rgb('#FFB45E') * (np.exp(-d * d) * .32 * ss(g0 - 2, g0 + 16 * s, yy))[..., None]
    L = Layer(W, H); c = L.ctx; P_ = [(.022, .47), (.352, .41), (.655, .40), (.978, .46)]
    for (a, ya), (b, yb) in zip(P_, P_[1:]): swag(L, glow, W * a, H * ya, W * b, H * yb, 30 * s, 13, s, '#23264A', 2.4)
    for x, y in P_: rect(L, '#1C1F3E', W * x - 3 * s, H * y, 6 * s, g0 - H * y + 14 * s); rect(L, '#1C1F3E', W * x - 9 * s, g0 + 6 * s, 18 * s, 10 * s)
    def two(x, y, h, body, hair):   # someone and a little one, looking in
        c.set_line_width(h * .14); L.color('#23264A'); [(c.move_to(x + k * h * .08, y), c.line_to(x + k * h * .04, y - h * .42), c.stroke()) for k in (-1, 1)]; L.color(body); c.set_line_width(h * .28); c.move_to(x, y - h * .44); c.line_to(x, y - h * .68); c.stroke(); L.color('#D8AE8C'); c.arc(x, y - h * .88, h * .12, 0, 2 * math.pi); c.fill(); L.color(hair); c.arc(x, y - h * .91, h * .13, math.pi, 2 * math.pi); c.fill()
    two(W * .505, H * .905, 74 * s, '#3F6FA8', '#3A2A2A'); two(W * .545, H * .908, 42 * s, '#E4575C', '#6B4A30'); return L.onto(img, .3) * (1 - .22 * ss(H * .9, H, yy))[..., None]

# ---- indoor play: a bounce castle
def castle(img, glow, W, H, s, base, P, rng):
    yy, xx = grid(W, H); L = Layer(W, H); c = L.ctx; cx, gy = W * .52, H * .865
    L.color('#2A0F2A', .4); c.save(); c.translate(cx, gy + 3 * s); c.scale(1, .075); c.arc(0, 0, W * .345, 0, 2 * math.pi); c.restore(); c.fill()
    def puff(x, y, w, h, col, r=None):   # one air-filled piece
        r = min(w, h) * .48 if r is None else r; g = cairo.linear(x, 0, x + w, 0) if h > w else cairo.linear(0, y, 0, y + h); g.stop(0, *C(dark(col, .8))); g.stop(.28, *C(lite(col, .30))); g.stop(.55, *C(col)); g.stop(1, *C(dark(col, .62))); shade(L, g); rrect(L, x, y, w, h, r); c.fill()
    R, Y, G, B, V = '#E9574F', '#F6BC45', '#4FB594', '#4E90E2', '#9A74E0'; w = 128 * s
    puff(cx - 120 * s, gy - 226 * s, 240 * s, 150 * s, V, 30 * s)   # the back wall, with windows
    for k in (-62, 0, 62): L.color('#3B2466'); rrect(L, cx + k * s - 16 * s, gy - 196 * s, 32 * s, 50 * s, 15 * s); c.fill()
    for i in range(5): puff(cx - 122 * s + i * 50 * s, gy - 252 * s, 44 * s, 42 * s, [Y, R][i % 2], 12 * s)
    for sx in (-1, 1):
        x = cx + sx * 172 * s - 39 * s
        for j in range(6): puff(x, gy - (j + 1) * 46 * s, 78 * s, 50 * s, [B, Y, R, G, B, Y][j] if sx < 0 else [G, R, Y, B, G, R][j], 20 * s)
        tx, ty = x + 39 * s, gy - 274 * s; col = R if sx < 0 else B; g = cairo.linear(tx - 54 * s, 0, tx + 54 * s, 0); g.stop(0, *C(dark(col, .74))); g.stop(.34, *C(lite(col, .32))); g.stop(1, *C(dark(col, .6))); shade(L, g); c.move_to(tx, ty - 92 * s); c.curve_to(tx + 14 * s, ty - 52 * s, tx + 34 * s, ty - 20 * s, tx + 53 * s, ty - 4 * s); c.curve_to(tx + 40 * s, ty + 12 * s, tx - 40 * s, ty + 12 * s, tx - 53 * s, ty - 4 * s); c.curve_to(tx - 34 * s, ty - 20 * s, tx - 14 * s, ty - 52 * s, tx, ty - 92 * s); c.close_path(); c.fill()
        L.color('#4A2D3A'); c.set_line_width(3 * s); c.move_to(tx, ty - 90 * s); c.line_to(tx, ty - 124 * s); c.stroke(); poly(L, Y if sx < 0 else '#F088B2', (tx, ty - 124 * s), (tx + 34 * s, ty - 113 * s), (tx, ty - 101 * s))
    puff(cx - 140 * s, gy - 88 * s, 280 * s, 60 * s, G, 24 * s); puff(cx - 214 * s, gy - 40 * s, 428 * s, 46 * s, Y, 22 * s); puff(cx - 78 * s, gy - 22 * s, 156 * s, 40 * s, R, 19 * s)
    def jump(x, y, h, body, hair, a):   # two of them, in the air
        L.color('#3B3F52'); c.set_line_width(h * .13); [(c.move_to(x + k * h * .22, y - h * .1), c.curve_to(x + k * h * .2, y - h * .3, x + k * h * .06, y - h * .34, x + k * h * .05, y - h * .42), c.stroke()) for k in (-1, 1)]; L.color(body); c.set_line_width(h * .27); c.move_to(x, y - h * .44); c.line_to(x, y - h * .66); c.stroke(); c.set_line_width(h * .1); [(c.move_to(x + k * h * .08, y - h * .66), c.line_to(x + k * h * .32, y - h * (.92 + a * k)), c.stroke()) for k in (-1, 1)]; L.color('#D8AE8C'); c.arc(x, y - h * .9, h * .135, 0, 2 * math.pi); c.fill(); L.color(hair); c.arc(x, y - h * .93, h * .145, math.pi * .95, 2.05 * math.pi); c.fill()
    jump(cx - 48 * s, gy - 98 * s, 74 * s, '#3F9FC4', '#5A3420', .06); jump(cx + 46 * s, gy - 116 * s, 66 * s, '#F2B84B', '#2A1A16', -.05)
    img = L.onto(img, .3); posts = [(cx - 172 * s, gy - 366 * s), (cx + 172 * s, gy - 366 * s)]; L = Layer(W, H); swag(L, glow, W * .02, H * .40, posts[0][0] - 4 * s, posts[0][1] - 26 * s, 30 * s, 11, s, '#4A2D4A', 2.8); swag(L, glow, posts[0][0], posts[0][1] - 30 * s, posts[1][0], posts[1][1] - 30 * s, 26 * s, 14, s, '#4A2D4A', 2.8); swag(L, glow, posts[1][0], posts[1][1] - 26 * s, W * .985, H * .38, 30 * s, 10, s, '#4A2D4A', 2.8); return L.onto(img, .3)

# ---- a park: swings and a slide
def swings(img, glow, W, H, s, base, P, rng):
    yy, xx = grid(W, H); L = Layer(W, H); c = L.ctx; gy = H * .845
    g = cairo.linear(0, H * .78, 0, H * .95); g.stop(0, *C('#D9B47E')); g.stop(1, *C('#B98A55')); shade(L, g); c.save(); c.translate(W * .52, H * .862); c.scale(1, .17); c.arc(0, 0, W * .40, 0, 2 * math.pi); c.restore(); c.fill(); img = L.onto(img, 3 * s)
    L = Layer(W, H); c = L.ctx; x0, x1, top = W * .165, W * .455, H * .505   # the swings
    for x in (x0, x1): L.color('#2E6E8E'); c.set_line_width(8 * s); [(c.move_to(x, top), c.line_to(x + k * 46 * s, gy + (6 if k > 0 else -4) * s), c.stroke()) for k in (-1, 1)]; c.set_line_width(4 * s); c.move_to(x - 22 * s, top + (gy - top) * .48); c.line_to(x + 22 * s, top + (gy - top) * .48); c.stroke()
    L.color('#3F9FC4'); c.set_line_width(10 * s); c.move_to(x0 - 12 * s, top); c.line_to(x1 + 12 * s, top); c.stroke(); L.color('#9AD4EA', .8); c.set_line_width(2 * s); c.move_to(x0 - 10 * s, top - 3 * s); c.line_to(x1 + 10 * s, top - 3 * s); c.stroke()
    def swing(x, a, rider=None):
        l = 128 * s; ex, ey = x + math.sin(a) * l, top + math.cos(a) * l; L.color('#5B6270'); c.set_line_width(1.8 * s); [(c.move_to(x + k * 9 * s, top), c.line_to(ex + k * 9 * s, ey), c.stroke()) for k in (-1, 1)]; L.color('#2B2F40'); c.set_line_width(5 * s); c.move_to(ex - 13 * s, ey); c.line_to(ex + 13 * s, ey); c.stroke()
        if rider:
            b, hr = rider; sx = 1 if a > 0 else -1; L.color('#3B3F52'); c.set_line_width(8 * s); c.move_to(ex, ey - 4 * s); c.line_to(ex + sx * 20 * s, ey - 2 * s); c.line_to(ex + sx * 32 * s, ey + 12 * s); c.stroke(); L.color(b); c.set_line_width(16 * s); c.move_to(ex, ey - 10 * s); c.line_to(ex - sx * 5 * s, ey - 28 * s); c.stroke(); L.color('#D8AE8C'); c.arc(ex - sx * 6 * s, ey - 46 * s, 9.6 * s, 0, 2 * math.pi); c.fill(); L.color(hr); c.arc(ex - sx * 7 * s, ey - 48 * s, 10.4 * s, math.pi, 2 * math.pi); c.fill()
    swing(W * .245, .52, ('#E4575C', '#5A3420')); swing(W * .372, -.12)
    tx, fl = W * .635, H * .655; r = 44 * s   # the tower, its roof, the slide
    for k in (-1, 1): rect(L, '#C98A35' if k < 0 else '#A86F26', tx + k * r - 5 * s, H * .49, 10 * s, gy + 6 * s - H * .49)
    rect(L, '#E4575C', tx - r - 9 * s, fl, 2 * r + 18 * s, 12 * s); rect(L, '#B23B4E', tx - r - 9 * s, fl + 9 * s, 2 * r + 18 * s, 5 * s)
    for k in range(4): rect(L, '#F2B84B', tx - r + (k + .5) * r / 2 - 2.5 * s, fl - 36 * s, 5 * s, 36 * s)
    rect(L, '#F2B84B', tx - r, fl - 40 * s, 2 * r, 6 * s); poly(L, '#3E8F6E', (tx - r - 20 * s, H * .495), (tx, H * .495 - 66 * s), (tx + r + 20 * s, H * .495)); poly(L, '#2C6B52', (tx, H * .495 - 66 * s), (tx + r + 20 * s, H * .495), (tx + 6 * s, H * .495)); L.color('#A86F26'); c.set_line_width(5 * s)
    for k in range(5): y = fl + 22 * s + k * (gy - fl - 14 * s) / 5; c.move_to(tx - r - 40 * s + 8 * s * k * 0, y + 4 * s); c.line_to(tx - r - 12 * s, y + 4 * s); c.stroke()
    for xx_ in (tx - r - 40 * s, tx - r - 12 * s): c.set_line_width(5 * s); c.move_to(xx_, fl - 20 * s); c.line_to(xx_, gy + 6 * s); c.stroke()
    a, b = (tx + r + 2 * s, fl + 2 * s), (W * .865, gy + 2 * s); g = cairo.linear(a[0], a[1], b[0], b[1]); g.stop(0, *C('#7CC4EA')); g.stop(1, *C('#3B86C6')); shade(L, g); c.move_to(*a); c.curve_to(a[0] + 40 * s, a[1] + 4 * s, b[0] - 84 * s, b[1] - 22 * s, b[0], b[1] - 12 * s); c.line_to(b[0] + 16 * s, b[1] - 12 * s); c.line_to(b[0] + 14 * s, b[1] + 6 * s); c.curve_to(b[0] - 92 * s, b[1] + 4 * s, a[0] + 20 * s, a[1] + 44 * s, a[0] - 4 * s, a[1] + 26 * s); c.close_path(); c.fill(); L.color('#D3EEFB', .9); c.set_line_width(3.4 * s); c.move_to(a[0], a[1]); c.curve_to(a[0] + 40 * s, a[1] + 4 * s, b[0] - 84 * s, b[1] - 22 * s, b[0] + 14 * s, b[1] - 12 * s); c.stroke()
    L.color('#4A6F9A'); c.set_line_width(5 * s); c.move_to(W * .785, gy - 30 * s); c.line_to(W * .785, gy + 4 * s); c.stroke()
    L.color('#5DB58B'); c.set_line_width(16 * s); px, py = tx + 4 * s, fl - 14 * s; c.move_to(px, py); c.line_to(px, py - 18 * s); c.stroke(); L.color('#D8AE8C'); c.arc(px, py - 37 * s, 9.6 * s, 0, 2 * math.pi); c.fill(); L.color('#2A1A16'); c.arc(px, py - 39 * s, 10.4 * s, math.pi, 2 * math.pi); c.fill(); rect(L, '#F2B84B', tx - r, fl - 40 * s, 2 * r, 6 * s); [rect(L, '#F2B84B', tx - r + (k + .5) * r / 2 - 2.5 * s, fl - 36 * s, 5 * s, 36 * s) for k in range(4)]
    return L.onto(img, .3)

GREEN = dict(hill='#8A9A62', field_top='#9DB06C', field_bot='#5F7A44', frost='#E6E7C4', tree='#4C5440', far_tree='#7F9088')
DAY = [(0, '#2A5FA6'), (.35, '#4680C2'), (.68, '#8DB8E0'), (1, '#DCEAF2')]
def make(name, W=1344, H=1020):
    if name == 'party': return land('dusk', W, H, hz=.66, seed=8, cabin=True, oak=False, farfence=False, over_=party, amount='clear', fence_off=.12, PALX=dict(sky=[(0, '#231C5C'), (.32, '#43318A'), (.6, '#7C52B0'), (.82, '#C97DB4'), (1, '#F6BE9E')], field_top='#6B5A9E', field_bot='#221C50', hill='#4C4288', far='#6A5AA0', far2='#9078B8', far_tree='#5F5298', haze='#C78FC0', cl_top='#A98AC8', cl_mid='#8A6CB4', cl_shadow='#58478E', frost='#D9C8F2', tree='#241C4A', fence='#2A2150', house='#2E2558', roof='#231B48', bokeh=True))
    if name == 'horse': return land('day', W, H, hz=.60, seed=26, cabin=False, oak=False, farfence=False, mid_=farm, amount='partly', fence_off=.33, PALX=dict(GREEN, sky=[(0, '#3E6FA8'), (.4, '#7FA9D0'), (.74, '#F0D6B4'), (1, '#F8E6C4')], field_top='#B9BC6E', field_bot='#6D8440', hill='#96A05E', haze='#F2DDBE', far='#A3AF9A', far2='#BCC3B6', fence='#EFE9DC', fence_lit='#FFFFFF'))
    if name == 'nature': return land('day', W, H, hz=.68, seed=33, cabin=False, oak=False, fence=False, farfence=False, back=woods_back, over_=trail, amount='clear', PALX=dict(sky=[(0, '#2F6478'), (.32, '#558F98'), (.66, '#B4CFB6'), (1, '#F4EDC8')], hill='#6E9A72', field_top='#8DAE72', field_bot='#47703F', frost='#EAF0CB', haze='#E2EED4', far='#8FB3A0', far2='#A9C6B0', far_tree='#7FA79A', tree='#3A5A44', cl_lit='#F2F5E2', cl_top='#DDE8D2'))
    if name == 'trip': return land('dawn', W, H, hz=.68, seed=41, cabin=False, oak=False, fence=False, farfence=False, back=far_hills, over_=road, amount='clear', PALX=dict(sky=[(0, '#2B4C8C'), (.34, '#5A76B8'), (.62, '#A99ACB'), (.82, '#F2B49E'), (1, '#FFDDB0')], hill='#6A8A72', field_top='#87A06E', field_bot='#36584C', frost='#EDE3C4', haze='#F3C6B0', far='#54609A', far2='#8C84B8', far_tree='#54609A', bokeh=False, tree='#34503F'))
    if name == 'shop': return land('dusk', W, H, hz=.66, seed=19, cabin=False, oak=False, fence=False, farfence=False, over_=street, amount='partly', PALX=dict(sky=[(0, '#243063'), (.34, '#47508F'), (.6, '#8E7FAE'), (.8, '#E3A492'), (1, '#FBD0A0')], bokeh=False, stars=.7))
    if name == 'play': return land('dusk', W, H, hz=.66, seed=52, cabin=False, oak=False, fence=False, farfence=False, over_=castle, amount='clear', PALX=dict(sky=[(0, '#5A2F6E'), (.34, '#A84E80'), (.64, '#EE8A72'), (.86, '#FBC08A'), (1, '#FFE0B0')], field_top='#C08A7A', field_bot='#5C3254', hill='#A0687C', far='#B0708A', far2='#D08E90', far_tree='#9A5E80', haze='#F6B090', cl_top='#E8A0A0', cl_mid='#C97F98', cl_shadow='#8E5488', frost='#FBDCC4', tree='#4A2448', bokeh=True, stars=.2))
    if name == 'park': return land('day', W, H, hz=.62, seed=61, cabin=False, oak=True, fence=False, farfence=True, over_=swings, amount='partly', PALX=dict(GREEN, sky=DAY))
    return kinds.make(name)
if __name__ == '__main__':
    import sys, time
    for n in sys.argv[2:] or ['party', 'horse', 'nature', 'trip', 'shop', 'play', 'park']:
        t = time.time(); save(make(n), sys.argv[1] + '/' + n + '.png'); print(n, round(time.time() - t, 1), 's', flush=True)
