package app.blackmoor.familyevents;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Rect;
import android.graphics.Shader;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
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
 * the hour and the weather from the app's last look (the widget's model): clouds drift, stars twinkle, the moon crosses the night,
 * rain and snow fall, as on Now. Light on the battery: about 12 frames a second (24 in rain or snow), nothing while it can't be seen,
 * and one frame a minute when Battery Saver is on or the phone asks for less motion. The lock screen's own clock sits over the sky.
 */
public class SkyWallpaper extends WallpaperService {
    private static final ZoneId LEX = ZoneId.of("America/New_York");
    @Override public Engine onCreateEngine() { return new Sky(); }

    private final class Sky extends Engine {
        private final Handler h = new Handler(Looper.getMainLooper());
        private final Runnable tick = this::frame;
        private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG), dot = new Paint(Paint.ANTI_ALIAS_FLAG), shade = new Paint();
        private boolean visible;
        private int w, ht;
        private long picked;
        private String key = "", kind = "partly", phase = "day";
        private Bitmap scene, drift, moon, rainNear, rainFar, snowNear, snowFar;
        private float k = 1, moonX = -1, moonY, driftAlpha = .5f;
        private final float[][] stars = new float[28][5];

        Sky() {
            for (int i = 0; i < stars.length; i++) for (int j = 0; j < 5; j++) stars[i][j] = r(i, j + 1);   // always the same places
            dot.setColor(0xFFFFFFFF);
        }
        private float r(int i, int n) { double v = Math.sin((i + 1) * 12.9898 * n) * 43758.5453; return (float) (v - Math.floor(v)); }

        @Override public void onCreate(SurfaceHolder s) { super.onCreate(s); setOffsetNotificationsEnabled(false); }
        @Override public void onSurfaceChanged(SurfaceHolder s, int f, int width, int height) { super.onSurfaceChanged(s, f, width, height); w = width; ht = height; key = ""; frame(); }
        @Override public void onVisibilityChanged(boolean v) { visible = v; h.removeCallbacks(tick); if (v) frame(); }
        @Override public void onSurfaceDestroyed(SurfaceHolder s) { visible = false; h.removeCallbacks(tick); super.onSurfaceDestroyed(s); }
        @Override public void onDestroy() { h.removeCallbacks(tick); free(); super.onDestroy(); }

        private boolean calm() {
            PowerManager pm = getSystemService(PowerManager.class);
            return (pm != null && pm.isPowerSaveMode()) || Settings.Global.getFloat(getContentResolver(), Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f;
        }

        private void frame() {
            h.removeCallbacks(tick);
            if (w <= 0 || ht <= 0) return;
            long now = System.currentTimeMillis();
            if (key.isEmpty() || now - picked > 60_000) pick();
            SurfaceHolder sh = getSurfaceHolder(); Canvas c = null;
            try { c = sh.lockCanvas(); if (c != null) draw(c, calm() ? 0 : now); }
            catch (RuntimeException ignored) { }
            finally { if (c != null) try { sh.unlockCanvasAndPost(c); } catch (RuntimeException ignored) { } }
            if (visible) h.postDelayed(tick, calm() ? 60_000 : rainNear != null || snowNear != null ? 42 : 84);
        }

        // WHICH SKY: the hour against sunrise and sunset, and the weather now (or the day's, if the app hasn't looked for 3 hours)
        private void pick() {
            picked = System.currentTimeMillis();
            LocalTime now = LocalTime.now(LEX);   // Lexington's hour, like its sunrise and sunset
            int min = now.getHour() * 60 + now.getMinute(), rise = 455, set = 1035;
            String g = "partly";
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
                }
            } catch (JSONException ignored) { }
            phase = min < rise - 40 || min > set + 40 ? "night" : min < rise + 50 ? "dawn" : min > set - 70 ? "dusk" : "day";
            kind = g;
            boolean night = "night".equals(phase), wet = "rain".equals(g) || "drizzle".equals(g) || "storm".equals(g);
            String file = "snow".equals(g) ? (night ? "snow-night" : "snow-day") : wet || "cloud".equals(g) || "fog".equals(g) ? (night ? "rain-night" : "rain-day") : phase + ("clear".equals(g) ? "-clear" : "-cloudy");
            String next = file + "|" + g + "|" + w + "x" + ht;
            // the moon's way across the night, from where the sun set to where it will rise
            moonX = -1;
            if (night && ("clear".equals(g) || "partly".equals(g))) {
                float len = 1440 - set + rise, p = min >= set ? (min - set) / len : (min + 1440 - set) / len;
                moonX = (.58f + p * .30f) * w; moonY = (.17f - (float) Math.sin(Math.PI * p) * .07f) * ht;
            }
            if (next.equals(key)) return;
            free(); key = next;
            k = w / 412f;   // Now's sizes are in its own pixels, 412 across
            scene = cover(load("wall/" + file + ".webp"));
            String dt = "clear".equals(g) || "snow".equals(g) || "fog".equals(g) ? null : night ? "night" : wet || "cloud".equals(g) ? "rain" : "day".equals(phase) ? "day" : "dusk";
            driftAlpha = "night".equals(dt) ? .42f : "rain".equals(dt) ? .62f : .5f;
            if (dt != null) drift = scale(load("sky/clouds-" + dt + ".webp"), Math.round(711 * k), Math.round(150 * k));
            if (moonX >= 0) moon = scale(load("sky/moon.webp"), Math.round(76 * k), Math.round(76 * k));
            if (wet) { if (!"drizzle".equals(g)) rainNear = tile("sky/rain.webp", 320); rainFar = tile("sky/rain.webp", 180); }
            if ("snow".equals(g)) { snowNear = tile("sky/snow.webp", 320); snowFar = tile("sky/snow.webp", 170); }
            shade.setShader(new LinearGradient(0, 0, 0, ht * .34f, 0x66080C20, 0x00080C20, Shader.TileMode.CLAMP));
        }

        private void draw(Canvas c, long t) {
            if (scene != null) c.drawBitmap(scene, 0, 0, paint); else c.drawColor(0xFF0D122A);
            if (drift != null) {   // the clouds' band, sliding left over four minutes (rain: two and a half)
                float period = rainNear != null || rainFar != null ? 150_000f : 240_000f, x = -(t % (long) period) / period * drift.getWidth(), y = ht * .10f;
                paint.setAlpha(Math.round(driftAlpha * 255));
                for (float xx = x; xx < w; xx += drift.getWidth()) c.drawBitmap(drift, xx, y, paint);
                paint.setAlpha(255);
            }
            if (moonX >= 0) {   // stars, then the moon
                for (float[] s : stars) {
                    float sx = (.04f + s[0] * .92f) * w, sy = (.03f + s[1] * .45f) * ht, size = (1.4f + s[2] * 1.8f) * k, d = 2200 + s[3] * 3500;
                    float a = t == 0 ? .7f : (float) (.2 + .8 * (.5 + .5 * Math.sin(2 * Math.PI * ((t + s[4] * 5000) % d) / d)));
                    dot.setAlpha(Math.round(a * 70)); c.drawCircle(sx, sy, size * 1.8f, dot);
                    dot.setAlpha(Math.round(a * 255)); c.drawCircle(sx, sy, size / 2, dot);
                }
                if (moon != null) c.drawBitmap(moon, moonX - moon.getWidth() / 2f, moonY - moon.getHeight() / 2f, paint);
            }
            fall(c, rainFar, t, 1300, -32, 180, .55f); fall(c, rainNear, t, 800, -58, 320, 1f);
            fall(c, snowFar, t, 16000, -20, 170, .6f); fall(c, snowNear, t, 11000, 40, 320, 1f);
            c.drawRect(0, 0, w, ht * .34f, shade);   // a little shade at the top, for the clock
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
            Bitmap out = Bitmap.createBitmap(w, ht, Bitmap.Config.ARGB_8888);
            new Canvas(out).drawBitmap(b, new Rect(x, y, x + sw, y + sh), new Rect(0, 0, w, ht), paint);
            b.recycle();
            return out;
        }
        private void free() {
            for (Bitmap b : new Bitmap[]{scene, drift, moon, rainNear, rainFar, snowNear, snowFar}) if (b != null && !b.isRecycled()) b.recycle();
            scene = drift = moon = rainNear = rainFar = snowNear = snowFar = null;
        }
    }
}
