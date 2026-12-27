package app.blackmoor.familyevents;

import android.app.KeyguardManager;
import android.app.WallpaperManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Rect;
import android.graphics.Shader;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import android.provider.Settings;
import android.service.wallpaper.WallpaperService;
import android.view.SurfaceHolder;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.io.InputStream;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;

/**
 * 2.2: the moving lock screen wallpaper. The farm from Now, painted tall (assets/wall/, made by tools/paint/wall.py), with the sky of
 * the hour and the weather from the app's last look (the widget's model): two layers of cloud drift, stars twinkle, and the sun and the
 * moon cross the sky where they really are, in the moon's real phase (2.8, the formulas Now's sky uses), setting behind the far ridge;
 * rain and snow fall, as on Now. Light on the battery: about 12 frames a second (24 in rain or snow), nothing while it can't be seen,
 * and one frame a minute when Battery Saver is on or the phone asks for less motion. The lock screen's own clock sits over the sky.
 * 3.3: your day on the farm's fence (Fence.java): a lantern for now, light for when you're out, violet for the nap, and no words. On the lock
 * screen only, unless he says Home too (Android 14 and later can tell them apart; before that it's both or neither).
 */
public class SkyWallpaper extends WallpaperService {
    private static final ZoneId LEX = ZoneId.of("America/New_York");
    // THE SUN AND THE MOON (2.8): where they really are over Lexington, from the usual low-precision formulas (as in SunCalc; sky.js has
    // the same): {sun azimuth, sun altitude, moon azimuth, moon altitude, the moon's lit share 0 to 1, the tilt of its lit side}.
    // Azimuth from the south, west positive, in radians
    private static final double RAD = Math.PI / 180, LAT = 38.04, LNG = -84.5, OBL = RAD * 23.4397;
    private static double raOf(double l, double b) { return Math.atan2(Math.sin(l) * Math.cos(OBL) - Math.tan(b) * Math.sin(OBL), Math.cos(l)); }
    private static double decOf(double l, double b) { return Math.asin(Math.sin(b) * Math.cos(OBL) + Math.cos(b) * Math.sin(OBL) * Math.sin(l)); }
    static double[] skyAt(long ms) {
        double d = ms / 864e5 + 2440587.5 - 2451545, phi = RAD * LAT;
        double M = RAD * (357.5291 + .98560028 * d), L = M + RAD * (1.9148 * Math.sin(M) + .02 * Math.sin(2 * M) + .0003 * Math.sin(3 * M)) + RAD * 102.9372 + Math.PI;
        double sRa = raOf(L, 0), sDec = decOf(L, 0);
        double ml = RAD * (218.316 + 13.176396 * d), mm = RAD * (134.963 + 13.064993 * d), mf = RAD * (93.272 + 13.22935 * d), lon = ml + RAD * 6.289 * Math.sin(mm), lat = RAD * 5.128 * Math.sin(mf);
        double mRa = raOf(lon, lat), mDec = decOf(lon, lat), dist = 385001 - 20905 * Math.cos(mm);
        double st = RAD * (280.16 + 360.9856235 * d) + RAD * LNG, sH = st - sRa, mH = st - mRa;
        double sAz = Math.atan2(Math.sin(sH), Math.cos(sH) * Math.sin(phi) - Math.tan(sDec) * Math.cos(phi)), sAlt = Math.asin(Math.sin(phi) * Math.sin(sDec) + Math.cos(phi) * Math.cos(sDec) * Math.cos(sH));
        double mAz = Math.atan2(Math.sin(mH), Math.cos(mH) * Math.sin(phi) - Math.tan(mDec) * Math.cos(phi)), mAlt = Math.asin(Math.sin(phi) * Math.sin(mDec) + Math.cos(phi) * Math.cos(mDec) * Math.cos(mH));
        double el = Math.acos(Math.sin(sDec) * Math.sin(mDec) + Math.cos(sDec) * Math.cos(mDec) * Math.cos(sRa - mRa)), AU = 149598000, inc = Math.atan2(AU * Math.sin(el), dist - AU * Math.cos(el));
        double limb = Math.atan2(Math.cos(sDec) * Math.sin(sRa - mRa), Math.sin(sDec) * Math.cos(mDec) - Math.cos(sDec) * Math.sin(mDec) * Math.cos(sRa - mRa));
        double pa = Math.atan2(Math.sin(mH), Math.tan(phi) * Math.cos(mDec) - Math.sin(mDec) * Math.cos(mH));
        return new double[]{sAz, sAlt, mAz, mAlt, (1 + Math.cos(inc)) / 2, limb - pa};
    }
    @Override public Engine onCreateEngine() { return new Sky(); }

    private final class Sky extends Engine {
        private final Handler h = new Handler(Looper.getMainLooper());
        private final Runnable tick = this::frame;
        private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG), dot = new Paint(Paint.ANTI_ALIAS_FLAG), shade = new Paint();
        private boolean visible;
        private int w, ht;
        private long picked;
        private String key = "", kind = "partly", phase = "day";
        private Bitmap scene, drift, driftFar, moon, rainNear, rainFar, snowNear, snowFar;
        private float k = 1, driftAlpha = .5f, farAlpha = .36f, hy, litK = -1, coverS = 1, coverX0, coverY0;
        private boolean showSun, veiled, showMoon, pale, overcast;
        // 3.3: THE FENCE, from the widget's model like the sky (the wallpaper can't read the page's own storage). It's drawn into a copy of the
        // strip of the scene it lights (band, at bandY), in the once-a-minute look and only when that minute moved it; each frame lays the
        // strip over the scene, so the 12 frames a second cost what they did
        private Bitmap band;
        private int bandY, fenceDark, fenceBed = Fence.B;
        private JSONArray fenceS;   // today's stretches; null: the fence is off, or nothing's known about today, and it's only a fence
        private boolean fenceHome, here = true;   // here: the screen this is drawn on may show it
        private String fenceKey = "";
        private final BroadcastReceiver unlocked = new BroadcastReceiver() {   // Android 14 and later: unlocked onto Home, where it may not show
            @Override public void onReceive(Context c, Intent i) { if (fenceS == null) return; boolean was = here; here = where(); if (here != was && visible) frame(); }
        };
        private RadialGradient sunGlow;
        private final Paint sunPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Path lit = new Path();
        private final float[] pt = new float[2];
        private final float[][] stars = new float[28][5];

        Sky() {
            for (int i = 0; i < stars.length; i++) for (int j = 0; j < 5; j++) stars[i][j] = r(i, j + 1);   // always the same places
            dot.setColor(0xFFFFFFFF);
        }
        private float r(int i, int n) { double v = Math.sin((i + 1) * 12.9898 * n) * 43758.5453; return (float) (v - Math.floor(v)); }

        @Override public void onCreate(SurfaceHolder s) {
            super.onCreate(s); setOffsetNotificationsEnabled(false);
            if (Build.VERSION.SDK_INT >= 34) try { registerReceiver(unlocked, new IntentFilter(Intent.ACTION_USER_PRESENT), Context.RECEIVER_EXPORTED); } catch (RuntimeException ignored) { }   // the system's, sent from its lock screen
        }
        @Override public void onSurfaceChanged(SurfaceHolder s, int f, int width, int height) { super.onSurfaceChanged(s, f, width, height); w = width; ht = height; key = ""; frame(); }
        @Override public void onVisibilityChanged(boolean v) { visible = v; h.removeCallbacks(tick); if (v) { calmAt = 0; here = fenceS == null || where(); frame(); } }   // each showing looks at Battery Saver (and which screen it's on) afresh
        @Override public void onSurfaceDestroyed(SurfaceHolder s) { visible = false; h.removeCallbacks(tick); super.onSurfaceDestroyed(s); }
        @Override public void onDestroy() {
            h.removeCallbacks(tick); free();
            if (Build.VERSION.SDK_INT >= 34) try { unregisterReceiver(unlocked); } catch (RuntimeException ignored) { }
            super.onDestroy();
        }

        /** 3.3: whether the fence may show on the screen this is drawn for: the lock screen, or Home too if he said so. Android 14 and later
         *  say which screens this one is for; when it's both, it's the lock screen while that's up. Before 14 it's both or neither */
        private boolean where() {
            if (Build.VERSION.SDK_INT < 34 || fenceHome || isPreview()) return true;
            int f = getWallpaperFlags() & (WallpaperManager.FLAG_SYSTEM | WallpaperManager.FLAG_LOCK);
            if (f == WallpaperManager.FLAG_SYSTEM) return false;   // Home only
            if (f == WallpaperManager.FLAG_LOCK) return true;   // the lock screen only
            KeyguardManager km = getSystemService(KeyguardManager.class);
            return km == null || km.isKeyguardLocked();
        }

        // Battery Saver, or the phone asking for less motion: looked up once a minute (and at each showing), not at every frame
        private boolean calmNow, soft;   // soft: this phone's wallpaper surface won't take the GPU's canvas, so frames are drawn in software
        private long calmAt;
        private boolean calm() {
            long t = SystemClock.elapsedRealtime();
            if (calmAt == 0 || t - calmAt > 60_000) {
                calmAt = t;
                PowerManager pm = getSystemService(PowerManager.class);
                calmNow = (pm != null && pm.isPowerSaveMode()) || Settings.Global.getFloat(getContentResolver(), Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f;
            }
            return calmNow;
        }

        /** The frame's canvas: the GPU's (far lighter than drawing the whole screen in software 12 to 24 times a second), or, where the
         *  surface won't give one, the software canvas as before. Never both on one surface: once soft, always soft */
        private Canvas lock(SurfaceHolder sh) {
            if (!soft) {
                try { return sh.lockHardwareCanvas(); } catch (RuntimeException e) { soft = true; }
            }
            return sh.lockCanvas();
        }

        private void frame() {
            h.removeCallbacks(tick);
            if (w <= 0 || ht <= 0) return;
            long now = System.currentTimeMillis();
            if (key.isEmpty() || now - picked > 60_000) pick();
            boolean still = calm();
            SurfaceHolder sh = getSurfaceHolder(); Canvas c = null;
            try { c = lock(sh); if (c != null) draw(c, still ? 0 : now); }
            catch (RuntimeException ignored) { }
            finally { if (c != null) try { sh.unlockCanvasAndPost(c); } catch (RuntimeException ignored) { } }
            if (visible) h.postDelayed(tick, still ? 60_000 : rainNear != null || snowNear != null ? 42 : 84);
        }

        // WHICH SKY: the hour against sunrise and sunset, and the weather now (or the day's, if the app hasn't looked for 3 hours)
        private void pick() {
            picked = System.currentTimeMillis();
            LocalTime now = LocalTime.now(LEX);   // Lexington's hour, like its sunrise and sunset
            int min = now.getHour() * 60 + now.getMinute(), rise = 455, set = 1035;
            String g = "partly";
            fenceS = null; fenceHome = false;
            try {
                String j = EventsWidget.prefs(SkyWallpaper.this).getString("model", null);
                if (j != null) {
                    JSONObject m = new JSONObject(j), n = m.optJSONObject("now");
                    JSONArray days = m.optJSONArray("days");
                    long d0 = LocalDate.now(LEX).toEpochDay();
                    for (int i = 0; days != null && i < days.length(); i++) {
                        JSONObject d = days.optJSONObject(i), x = d == null ? null : d.optJSONObject("x");
                        if (d != null && d.optLong("d") == d0 && x != null) { rise = x.optInt("rise", rise) > 0 ? x.optInt("rise", rise) : rise; set = x.optInt("set", set) > 0 ? x.optInt("set", set) : set; g = x.optString("g", g); }
                    }
                    if (n != null && Math.abs(picked - n.optLong("at")) < 3 * 3_600_000L && !n.optString("g").isEmpty()) g = n.optString("g");
                    // 3.3: the day for the fence, today's (the model has tomorrow's too, for a night the app isn't opened); none: only a fence
                    JSONArray fd = m.optBoolean("fence") ? m.optJSONArray("day") : null; fenceHome = m.optBoolean("fenceHome");
                    for (int i = 0; fd != null && i < fd.length(); i++) {
                        JSONObject d = fd.optJSONObject(i);
                        if (d != null && d.optLong("d") == d0) { fenceS = d.optJSONArray("S"); fenceDark = d.optInt("dark"); fenceBed = d.optInt("bed", Fence.B); }
                    }
                }
            } catch (JSONException ignored) { }
            here = fenceS == null || where();
            phase = min < rise - 40 || min > set + 40 ? "night" : min < rise + 50 ? "dawn" : min > set - 70 ? "dusk" : "day";
            kind = g;
            boolean night = "night".equals(phase), wet = "rain".equals(g) || "drizzle".equals(g) || "storm".equals(g);
            String file = "snow".equals(g) ? (night ? "snow-night" : "snow-day") : wet || "cloud".equals(g) || "fog".equals(g) ? (night ? "rain-night" : "rain-day") : phase + ("clear".equals(g) ? "-clear" : "-cloudy");
            String next = file + "|" + g + "|" + phase + "|" + w + "x" + ht;
            // 2.8: the sun by day (a glow through cloud), the moon in an open sky (pale by day); where they are is worked out each frame
            boolean open = "clear".equals(g) || "partly".equals(g);
            showSun = !night; veiled = !open; showMoon = open; pale = !night; overcast = wet || "cloud".equals(g);
            if (next.equals(key)) { fenceUp(min); return; }
            free(); key = next;
            k = w / 412f;   // Now's sizes are in its own pixels, 412 across
            scene = cover(load("wall/" + file + ".webp"));
            hy = (1760 - coverY0) * coverS;   // the far ridge (the paintings' ridge sits at 76% of 2340): the sun and the moon set behind it
            String dt = "clear".equals(g) || "snow".equals(g) || "fog".equals(g) ? null : night ? "night" : wet || "cloud".equals(g) ? "rain" : "day".equals(phase) ? "day" : "dusk";
            driftAlpha = "night".equals(dt) ? .46f : "rain".equals(dt) ? .64f : .56f; farAlpha = "night".equals(dt) ? .30f : "rain".equals(dt) ? .46f : .36f;
            if (dt != null) { drift = scale(load("sky/clouds-" + dt + ".webp"), Math.round(711 * k), Math.round(150 * k)); driftFar = scale(load("sky/clouds-" + dt + ".webp"), Math.round(494 * k), Math.round(104 * k)); }
            if (showMoon) moon = scale(load("sky/moon.webp"), Math.round(76 * k), Math.round(76 * k));
            litK = -1;
            boolean warm = "dawn".equals(phase) || "dusk".equals(phase);   // as Now's: a small bright disc in a soft glow, warmer low in the sky
            sunGlow = veiled ? new RadialGradient(0, 0, 92 * k, new int[]{0x52FFF4D6, 0x48FFF4D6, 0x2EFFE2A0, 0x12FFD68C, 0x00FFD68C}, new float[]{0, .14f, .32f, .6f, 1}, Shader.TileMode.CLAMP)
                : warm ? new RadialGradient(0, 0, 79 * k, new int[]{0xFFFFF1D6, 0xFFFFF1D6, 0xF2FFC684, 0x75FFA266, 0x2EFF8E5C, 0x00FF8E5C}, new float[]{0, .129f, .161f, .29f, .548f, 1}, Shader.TileMode.CLAMP)
                : new RadialGradient(0, 0, 76 * k, new int[]{0xFFFFFDF2, 0xFFFFFDF2, 0xF2FFF4D6, 0x6BFFE2A0, 0x29FFD68C, 0x00FFD68C}, new float[]{0, .134f, .166f, .283f, .533f, 1}, Shader.TileMode.CLAMP);
            if (wet) { if (!"drizzle".equals(g)) rainNear = tile("sky/rain.webp", 320); rainFar = tile("sky/rain.webp", 180); }
            if ("snow".equals(g)) { snowNear = tile("sky/snow.webp", 320); snowFar = tile("sky/snow.webp", 170); }
            shade.setShader(new LinearGradient(0, 0, 0, ht * .34f, 0x66080C20, 0x00080C20, Shader.TileMode.CLAMP));
            fenceUp(min);
        }

        /** 3.3: the fence's strip, drawn again only when what it shows has moved: a minute moves the lantern a pixel or so, and this is only
         *  called from pick, once a minute. The strip is a copy of the scene's rows with the day drawn on them (Fence.TOP to BOTTOM, as cut) */
        private void fenceUp(int min) {
            int y0 = Math.max(0, (int) Math.floor((Fence.TOP - coverY0) * coverS)), y1 = Math.min(ht, (int) Math.ceil((Fence.BOTTOM - coverY0) * coverS));
            float strong = "day".equals(phase) && !"snow".equals(kind) ? .5f : 1f;   // by day the glow is halved; in snow, at dawn and dusk, and at night, full
            String next = scene == null || fenceS == null || min >= fenceBed || y1 <= y0 ? ""
                : key + "|" + Math.round(Fence.at(min) * coverS) + "|" + (min >= Fence.A && min <= Fence.B) + "|" + (fenceDark > Math.max(min, Fence.A)) + "|" + fenceDark + "|" + strong + "|" + fenceS;
            if (next.equals(fenceKey)) return;
            fenceKey = next;
            if (next.isEmpty()) { if (band != null) band.recycle(); band = null; return; }
            if (band == null || band.getWidth() != w || band.getHeight() != y1 - y0) { if (band != null) band.recycle(); band = Bitmap.createBitmap(w, y1 - y0, Bitmap.Config.ARGB_8888); }
            bandY = y0;
            Canvas bc = new Canvas(band); bc.translate(0, -y0); bc.drawBitmap(scene, 0, 0, null);
            Fence.draw(bc, fenceS, fenceDark, min, fenceBed, strong, coverS, coverX0, coverY0);
        }

        private void draw(Canvas c, long t) {
            if (scene != null) { c.drawBitmap(scene, 0, 0, paint); if (band != null && here) c.drawBitmap(band, 0, bandY, paint); } else c.drawColor(0xFF0D122A);   // 3.3: the fence, before the weather falls in front of it
            if (showMoon && !pale) {   // stars, on an open night
                for (float[] s : stars) {
                    float sx = (.04f + s[0] * .92f) * w, sy = (.03f + s[1] * .45f) * ht, size = (1.4f + s[2] * 1.8f) * k, d = 2200 + s[3] * 3500;
                    float a = t == 0 ? .7f : (float) (.2 + .8 * (.5 + .5 * Math.sin(2 * Math.PI * ((t + s[4] * 5000) % d) / d)));
                    dot.setAlpha(Math.round(a * 70)); c.drawCircle(sx, sy, size * 1.8f, dot);
                    dot.setAlpha(Math.round(a * 255)); c.drawCircle(sx, sy, size / 2, dot);
                }
            }
            // 2.8: the sun and the moon where they really are (even when the rest holds still), behind the far ridge, under the clouds
            double[] o = skyAt(System.currentTimeMillis());
            c.save(); c.clipRect(0, 0, w, hy);
            if (showSun && sunGlow != null && o[1] > -3 * RAD) { place(o[0], o[1]); c.save(); c.translate(pt[0], pt[1]); sunPaint.setShader(sunGlow); c.drawCircle(0, 0, (veiled ? 92 : 80) * k, sunPaint); c.restore(); }
            if (showMoon && moon != null && o[3] > -3 * RAD) { place(o[2], o[3]); drawMoon(c, pt[0], pt[1], (float) o[4], (float) o[5]); }
            c.restore();
            // two layers of cloud on the westerly wind: a high thin one over seven minutes, a nearer one over two and a half (faster under a deck)
            driftOver(c, driftFar, t, overcast ? 260_000f : 420_000f, ht * .05f, farAlpha, 180 * k);
            driftOver(c, drift, t, overcast ? 95_000f : 150_000f, ht * .11f, driftAlpha, 0);
            fall(c, rainFar, t, 1300, -32, 180, .55f); fall(c, rainNear, t, 800, -58, 320, 1f);
            fall(c, snowFar, t, 16000, -20, 170, .6f); fall(c, snowNear, t, 11000, 40, 320, 1f);
            c.drawRect(0, 0, w, ht * .34f, shade);   // a little shade at the top, for the clock
        }

        // the view faces south (east on the left, 130 degrees each way across); 60 degrees up reaches near the top
        private void place(double az, double alt) {
            double fx = Math.max(-1, Math.min(1, az / (130 * RAD))), fy = Math.max(-.05, Math.min(1, alt / (60 * RAD)));
            pt[0] = (float) (w * (.5 + fx * .46)); pt[1] = (float) (hy - fy * (hy - ht * .06));
        }
        // the moon in its phase: the lit part of the disc (radius 39.4 of the painting's 192) turned toward the sun, the rest faint (by day, gone)
        private void drawMoon(Canvas c, float x, float y, float kLit, float tilt) {
            float s = moon.getWidth(), r = s * 39.4f / 192f, rot = (float) (-tilt / RAD - 90);
            if (!pale) { paint.setAlpha(51); c.drawBitmap(moon, x - s / 2, y - s / 2, paint); }
            if (Math.abs(kLit - litK) > .002f) {
                litK = kLit; float rx = Math.max(.01f, r * Math.abs(1 - 2 * kLit));
                lit.reset(); lit.moveTo(0, -r); lit.arcTo(new RectF(-r, -r, r, r), -90, 180, false); lit.arcTo(new RectF(-rx, -r, rx, r), 90, kLit < .5f ? -180 : 180, false); lit.close();
            }
            c.save(); c.translate(x, y); c.rotate(rot); c.clipPath(lit); c.rotate(-rot);
            paint.setAlpha(pale ? 153 : 255); c.drawBitmap(moon, -s / 2, -s / 2, paint);
            c.restore(); paint.setAlpha(255);
        }
        private void driftOver(Canvas c, Bitmap b, long t, float period, float y, float alpha, float off) {
            if (b == null) return;
            float bw = b.getWidth(), x = -((t % (long) period) / period * bw + off) % bw;
            paint.setAlpha(Math.round(alpha * 255));
            for (float xx = x - (x > 0 ? bw : 0); xx < w; xx += bw) c.drawBitmap(b, xx, y, paint);
            paint.setAlpha(255);
        }
        // rain and snow: a tile repeated over the sky, sliding down (and a little sideways) once per period, as on Now
        private void fall(Canvas c, Bitmap b, long t, float period, float dx, float size, float alpha) {
            if (b == null) return;
            float f = (t % (long) period) / period, ts = b.getWidth(), ox = (f * dx * k) % ts, oy = (f * size * k) % ts;
            paint.setAlpha(Math.round(alpha * 255));
            for (float y = oy - ts; y < ht; y += ts) for (float x = ox - ts; x < w; x += ts) c.drawBitmap(b, x, y, paint);
            paint.setAlpha(255);
        }

        private Bitmap load(String path) {
            try (InputStream in = getAssets().open(path)) { return BitmapFactory.decodeStream(in); } catch (IOException e) { return null; }
        }
        private Bitmap scale(Bitmap b, int bw, int bh) {
            if (b == null || bw <= 0 || bh <= 0) return b;
            Bitmap s = Bitmap.createScaledBitmap(b, bw, bh, true); if (s != b) b.recycle(); return s;
        }
        private Bitmap tile(String path, float css) { int s = Math.max(16, Math.round(css * k)); return scale(load(path), s, s); }
        // fill the screen, cut in the middle: the painting is as wide as a phone and a little taller
        private Bitmap cover(Bitmap b) {
            if (b == null) return null;
            float s = Math.max(w / (float) b.getWidth(), ht / (float) b.getHeight());
            int sw = Math.round(w / s), sh = Math.round(ht / s), x = (b.getWidth() - sw) / 2, y = (b.getHeight() - sh) / 2;
            coverS = s; coverX0 = x; coverY0 = y;
            Bitmap out = Bitmap.createBitmap(w, ht, Bitmap.Config.ARGB_8888);
            new Canvas(out).drawBitmap(b, new Rect(x, y, x + sw, y + sh), new Rect(0, 0, w, ht), paint);
            b.recycle();
            return out;
        }
        private void free() {
            for (Bitmap b : new Bitmap[]{scene, band, drift, driftFar, moon, rainNear, rainFar, snowNear, snowFar}) if (b != null && !b.isRecycled()) b.recycle();
            scene = band = drift = driftFar = moon = rainNear = rainFar = snowNear = snowFar = null; fenceKey = "";
        }
    }
}
