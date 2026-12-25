# 3.0: every painting the app carries, made here and saved at three times a phone's width, so nothing on screen is ever enlarged.
#   python3 v3/tools/paint/art.py v3/app/src/main/assets [names…]
# art/*.webp   one painting for each kind of event and place (1344 x 1020)
# sky/*.webp   the farm at every hour and in every weather, for the top of Home (1344 x 1200); what moves (the sun, the moon, clouds,
#              rain, snow, stars) isn't in them: the app draws it on top (sky.js)
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cv2, numpy as np
import kinds, places
from paint import rgb
Q = 92   # WebP quality: gradients stay smooth, and a painting is 100 to 250 KB
u8 = lambda im: (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)[..., ::-1]   # to 8 bits, blue first, as OpenCV wants it

# EACH KIND HAS ITS OWN LIGHT. The painter's night blues are turned to that kind's color, and what stands in the field is left as it is.
# dh turns the hue, ds and dv the strength and the brightness of what is blue; glow lights the horizon in one color; top tints the sky
def grade(im, dh, ds=1, dv=1, top=None, glow=None, gv=1):
    h = cv2.cvtColor(im, cv2.COLOR_BGR2HSV_FULL).astype(np.float32); H = h[..., 0] * 360 / 255
    m = np.clip(1 - np.abs(((H - 242 + 180) % 360) - 180) / 62, 0, 1); m = np.clip(m * 2.2, 0, 1); m = cv2.GaussianBlur(m, (0, 0), 3)[..., None]
    g = h.copy(); g[..., 0] = ((H + dh) % 360) * 255 / 360; g[..., 1] = np.clip(h[..., 1] * ds, 0, 255); g[..., 2] = np.clip(h[..., 2] * dv, 0, 255)
    o = cv2.cvtColor(np.clip(g, 0, 255).astype(np.uint8), cv2.COLOR_HSV2BGR_FULL).astype(np.float32) * m + im.astype(np.float32) * (1 - m) * gv
    if glow:
        c, y, r, a = glow; Y = np.mgrid[0:im.shape[0], 0:im.shape[1]][0]; k = np.exp(-(((Y / im.shape[0] - y) / r) ** 2))[..., None] * a; c = np.array(c[::-1], np.float32); L = cv2.GaussianBlur(o.max(2), (0, 0), 1.2)[..., None] / 255; o = 255 - (255 - o) * (1 - k * np.clip(L * 1.9 - .42, 0, 1) * c / 255)
    if top: c, a, y = top; k = np.clip(1 - np.arange(im.shape[0]) / im.shape[0] / y, 0, 1)[:, None, None] * a; o = o * (1 - k) + np.array(c[::-1], np.float32) * k
    return np.clip(o, 0, 255).astype(np.uint8)
def day(im):   # a clear day: a bluer sky, a greener field
    h = cv2.cvtColor(im, cv2.COLOR_BGR2HSV_FULL).astype(np.float32); H = h[..., 0] * 360 / 255; sat = h[..., 1] / 255
    b = np.clip(1 - np.abs(((H - 215 + 180) % 360) - 180) / 50, 0, 1); b = cv2.GaussianBlur(np.clip(b * 2, 0, 1), (0, 0), 3); gr = np.clip(1 - np.abs(((H - 56 + 180) % 360) - 180) / 34, 0, 1) * np.clip((sat - .12) * 8, 0, 1); yy = np.mgrid[0:im.shape[0], 0:im.shape[1]][0] / im.shape[0]; gr = cv2.GaussianBlur(np.clip(gr * 2, 0, 1), (0, 0), 2) * np.clip((yy - .5) * 8, 0, 1)
    g = h.copy(); g[..., 0] = ((H - 6 * b + 40 * gr) % 360) * 255 / 360; g[..., 1] = np.clip(h[..., 1] * (1 + .70 * b + .5 * gr), 0, 255); g[..., 2] = np.clip(h[..., 2] * (1 + .02 * b + .10 * gr), 0, 255)
    return cv2.cvtColor(np.clip(g, 0, 255).astype(np.uint8), cv2.COLOR_HSV2BGR_FULL)
GRADE = dict(storytime=dict(dh=-22, ds=1.1, dv=1.28, glow=((255, 170, 90), .62, .24, .62)), shows=dict(dh=48, ds=1.12, dv=1.5, glow=((220, 60, 160), .74, .3, .34)),
             holiday=dict(dh=-58, ds=1.1, dv=1.36, glow=((40, 190, 150), .3, .32, .30)), family=dict(dh=66, ds=1.05, dv=1.5, glow=((255, 120, 110), .6, .26, .5)),
             museum=dict(dh=-46, ds=1.15, dv=1.35, glow=((255, 190, 110), .55, .2, .42)), sled=dict(dh=-24, ds=2.1, dv=1.22, top=((60, 140, 225), .55, .6)),
             train=dict(dh=96, ds=1.0, dv=1.5, glow=((255, 170, 80), .62, .26, .6)), drive=dict(dh=14, ds=1.0, dv=1.5, gv=1.08))
RAIN = dict(dh=-30, ds=2.4, dv=1.25, top=((40, 80, 150), .35, .7)); SNOW = dict(dh=-22, ds=2.0, dv=1.2, top=((70, 120, 205), .42, .6))
KINDS = ['storytime', 'shows', 'holiday', 'make', 'moving', 'family', 'sled', 'drive', 'museum', 'train', 'party', 'horse', 'nature', 'trip', 'shop', 'play', 'park']

# THE SKIES: deep at the top, so the same light words read on every one, with the clouds low or to the right, clear of them
NIGHT = {'rainnight': dict(sky=[(0, '#081426'), (.45, '#10233A'), (.8, '#1A3550'), (1, '#27465F')], cl_shadow='#0C1B2E', cl_mid='#15293F', cl_top='#1E3852', cl_lit='#284661', cl_rim='#325270', field_top='#1C3348', field_bot='#081220', far2='#1E3A54', far='#173048', hill='#122A3E'),
         'snownight': dict(sky=[(0, '#0E1730'), (.45, '#1A2748'), (.8, '#2C3A60'), (1, '#42517A')], cl_shadow='#18213E', cl_mid='#253052', cl_top='#33406A', cl_lit='#445180', cl_rim='#55628F')}
# an overcast day that isn't raining: a soft, even gray-blue, the field still green, the house by day
CLOUD = dict(sky=[(0, '#34496E'), (.42, '#54698E'), (.78, '#8597B4'), (1, '#AEBBCE')], overcast=True, cover=.8, cl_shadow='#445577', cl_mid='#50638A', cl_top='#61759A', cl_lit='#7588AB', cl_rim='#8A9BBA', far2='#93A2B8', far='#7C8BA2', far_tree='#6D7B90', hill='#79866A', field_top='#94A07A', field_bot='#5B6A4C', haze='#A9B6C8', window='#FFC67A')
LOW = [(.84, .155, .34, .09, 20), (.93, .50, .30, .07, 14), (.20, .535, .36, .075, 16), (.60, .565, .20, .04, 10)]
CLEAR = [(.90, .545, .26, .045, 11), (.17, .565, .24, .035, 9)]
CLOUDY = LOW + [(.70, .275, .42, .10, 24), (1.0, .345, .46, .10, 22), (.46, .455, .38, .065, 16), (.06, .47, .26, .05, 12)]
SKIES = {'dawn-clear': ('dawn', CLEAR), 'dawn-cloudy': ('dawn', LOW), 'day-clear': ('day', CLEAR), 'day-cloudy': ('day', CLOUDY), 'dusk-clear': ('dusk', CLEAR), 'dusk-cloudy': ('dusk', LOW),
         'night-clear': ('night', CLEAR), 'night-cloudy': ('night', CLOUDY), 'cloud-day': ('cloud', None), 'rain-day': ('rain', None), 'rain-night': ('rainnight', None), 'snow-day': ('snow', None), 'snow-night': ('snownight', None)}
def sky(name):
    ph, banks = SKIES[name]; kinds.BANKS = banks
    im = u8(kinds.land('day' if ph == 'cloud' else ph, 1344, 1200, hz=.70, seed=7, amount='partly', nomoon=True, noprecip=True, PALX=CLOUD if ph == 'cloud' else kinds.HOME.get(ph) or NIGHT.get(ph))); kinds.BANKS = None
    return day(im) if ph == 'day' else grade(im, **RAIN) if ph == 'rain' else grade(im, **SNOW) if ph == 'snow' else im
def picture(name):
    im = u8(places.make(name))
    return grade(im, **GRADE[name]) if name in GRADE else day(im) if name in ('moving', 'make') else im
if __name__ == '__main__':
    out, only = sys.argv[1], sys.argv[2:]; t0 = time.time(); [os.makedirs(out + d, exist_ok=True) for d in ('/art', '/sky')]
    for d, names, f in (('/art/', KINDS, picture), ('/sky/', SKIES, sky)):
        for n in names:
            if only and n not in only: continue
            p = out + d + n + '.webp'; cv2.imwrite(p, f(n), [cv2.IMWRITE_WEBP_QUALITY, Q]); print(d + n, os.path.getsize(p) // 1024, 'KB', round(time.time() - t0), 's', flush=True)
