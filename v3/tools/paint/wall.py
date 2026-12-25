# 2.2: the moving lock screen wallpaper's paintings. The same farm and skies as Now (paint.py, the app set), painted tall for a phone
# held upright (1080 x 2340, the ridge low, so the lock screen's clock sits in the sky). The wallpaper (SkyWallpaper.java) moves the
# clouds, stars, moon, rain and snow over them itself, as Now does.   python3 tools/paint/wall.py [out folder] [names…]
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import paint
from appsky import SET, webp
W, H = 1080, 2340
if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'app/src/main/assets/wall/'
    os.makedirs(out, exist_ok=True)
    only = sys.argv[2:]; t0 = time.time()
    for name, ph, amt in SET:
        if only and name not in only: continue
        webp(paint.scene(ph, W, H, hz=.76, seed=7, amount=amt, nomoon=True, noprecip=True), out + name + '.webp', 74)
        print(name, round(time.time() - t0, 1), 's', flush=True)
