package app.blackmoor.familyevents;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** 3.0: THE DAY ON A HILL, as on every page of the app (ui.js, ground): the farm sky for the hour and the weather, and in front of it the
 *  day as a line, 7 AM to 7 PM: what's planned, the nap, her shift, and now. The widget can't draw, so this makes the picture; the same
 *  one is kept while nothing on it has changed. */
final class Hill {
    static final int INK = 0xFFF5F6FB, SOFT = 0xFFB4BACE, NAP = 0xFFB9ADFA, WORK = 0xFFC19469, NEED = 0xFFFFA98C, YES = 0xFF8CE5BD, GOLD = 0xFFFFC34D;   // the app's Dark colors (app.css); 3.9: her shift a step darker than coral
    private static final int A = 420, B = 1140;   // 7 AM to 7 PM
    private static final Map<String, Bitmap> KEPT = new LinkedHashMap<String, Bitmap>(8, .75f, true) { @Override protected boolean removeEldestEntry(Map.Entry<String, Bitmap> e) { return size() > 5; } };

    private Hill() { }

    static int colorOf(String k) {
        switch (k) { case "nap": return NAP; case "work": return WORK; case "need": return 0xFFFF7E57; case "yes": return YES; case "gh": return 0x85FFFFFF; case "dn": return 0x6BFFFFFF; default: return INK; }
    }
    private static int wordColor(String k) { switch (k) { case "z": return NAP; case "w": return WORK; case "n": return NEED; case "y": return YES; default: return 0xFFC9CEDF; } }

    /** The hill's height at x: a gentle curve, highest in the middle (ui.js, hillOf). */
    private static float hill(float x, float w, float y1, float yc) { float t = x / w; return y1 * (1 - t) * (1 - t) + 2 * t * (1 - t) * yc + t * t * y1; }

    /** @param sky the painting's name in assets/sky, or null for none · @param line {S: [[from, to, color]], M: [[minute, words, align, color, weight]], dk: dark}
     *  @param wDp the widget's width · @param hDp the whole picture's height, the words under the hill included · @param words whether there's room for them
     *  @param at now, in minutes, or -1 when the line is another day's */
    static synchronized Bitmap draw(Context c, String sky, JSONObject line, float wDp, float hDp, float sag, boolean words, int at) {
        float d = c.getResources().getDisplayMetrics().density, fs = Math.min(1.3f, c.getResources().getConfiguration().fontScale);
        float k = Math.min(1f, 1200f / Math.max(1f, wDp * d)), s = d * k;   // never wider than 1200 pixels: a widget's pictures share one budget
        int W = Math.max(8, Math.round(wDp * s)), H = Math.max(8, Math.round(hDp * s)), at5 = at < 0 ? -1 : at / 5 * 5;
        String key = sky + "|" + W + "x" + H + "|" + sag + "|" + words + "|" + at5 + "|" + fs + "|" + line;
        Bitmap had = KEPT.get(key); if (had != null && !had.isRecycled()) return had;
        Bitmap out = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888);
        out.setDensity(Math.round(c.getResources().getDisplayMetrics().densityDpi * k));
        Canvas cv = new Canvas(out); cv.scale(s, s);
        float w = wDp, under = words ? 8 + 15 * fs : 8, gh = hDp - under, y1 = gh - 6, yc = gh - 6 - 2 * sag, e = 18;
        Path ground = new Path(); ground.moveTo(0, 0); ground.lineTo(w, 0); ground.lineTo(w, y1); ground.quadTo(w / 2, yc, 0, y1); ground.close();
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG | Paint.DITHER_FLAG);
        cv.save(); cv.clipPath(ground);
        Bitmap art = sky == null ? null : painting(c, "sky/" + sky, W);
        if (art != null) {   // the farm's ridge sits on the hill's line, whatever the height (sky.js, skyGeo)
            float h = Math.max(w / 1.12f, Math.max((gh - 23) / .7f, gh)), aw = h * 1.12f, y = gh - 23 - .7f * h; if (y > 0) y = 0;
            cv.drawBitmap(art, null, new RectF(-(aw - w) / 2, y, -(aw - w) / 2 + aw, y + h), p);
            art.recycle();
        } else { p.setShader(new LinearGradient(0, 0, 0, gh, 0xFF1B3A56, 0xFF12293C, Shader.TileMode.CLAMP)); cv.drawRect(0, 0, w, gh, p); p.setShader(null); }
        // a soft shade behind the words at the top (the time and date on the left, the weather on the right), and into the ground at the bottom:
        // where a sunset's bright band is right behind them, the words still read, and the middle keeps its light
        p.setShader(new LinearGradient(0, 0, 0, gh, new int[]{0x6E081446, 0x2E081446, 0x0A081446, 0x14080E28}, new float[]{0, .4f, .66f, 1}, Shader.TileMode.CLAMP)); cv.drawRect(0, 0, w, gh, p);
        shade(cv, p, w * .16f, 34, Math.min(w * .62f, 230), 52, w, gh); shade(cv, p, w - w * .16f, 26, Math.min(w * .5f, 190), 40, w, gh); p.setShader(null);   // 3.10: the weather is one line now, so the shade stops over the farmhouse
        cv.restore();
        // THE LINE: before now, what's left of the day, and after dark
        p.setStyle(Paint.Style.STROKE); p.setStrokeCap(Paint.Cap.ROUND); p.setStrokeJoin(Paint.Join.ROUND);
        int dark = line == null ? 0 : line.optInt("dk"); float nx = at < 0 ? -1 : x(at5, w, e), dx = dark > 0 ? x(dark, w, e) : w;
        stroke(cv, p, 0, w, w, y1, yc, 0x80A0AFEB, 3);
        if (dx > Math.max(0, nx)) stroke(cv, p, Math.max(0, nx), Math.min(dx, w), w, y1, yc, 0xE0FFFFFF, 3);
        if (nx > 0) stroke(cv, p, 0, nx, w, y1, yc, 0x4DFFFFFF, 3);
        JSONArray S = line == null ? null : line.optJSONArray("S");
        for (int i = 0; S != null && i < S.length(); i++) {
            JSONArray o = S.optJSONArray(i); if (o == null) continue;
            String kind = o.optString(2); float a = x(o.optInt(0), w, e) + 3, b = x(o.optInt(1), w, e) - 3; int col = colorOf(kind);
            if (b <= a) continue;
            if ("nap".equals(kind) || "ink".equals(kind) || "need".equals(kind) || "work".equals(kind)) stroke(cv, p, a, b, w, y1, yc, (col & 0xFFFFFF) | 0x2A000000, 15);
            stroke(cv, p, a, b, w, y1, yc, col, 7);
        }
        p.setStyle(Paint.Style.FILL);
        // THE WORDS under it: the ones that matter most first, and none over another
        boolean saysDark = false;
        if (words && line != null && line.optJSONArray("M") != null) {
            JSONArray M = line.optJSONArray("M"); List<JSONArray> L = new ArrayList<>();
            for (int i = 0; i < M.length(); i++) if (M.optJSONArray(i) != null) L.add(M.optJSONArray(i));
            L.sort((m, n) -> n.optInt(4, 1) - m.optInt(4, 1));
            p.setTypeface(EventsWidget.face(c, true)); p.setTextSize(12.5f * fs);
            List<float[]> placed = new ArrayList<>(); float asc = -p.ascent();
            for (JSONArray o : L) {
                String t = o.optString(1), al = o.optString(2, "c"); if (t.startsWith("Dark") && dark > 0 && at5 > dark + 5) continue;   // it's dark: nobody needs to know when
                float tw = p.measureText(t), q = x(o.optInt(0), w, e), l = "c".equals(al) ? q - tw / 2 : "r".equals(al) ? q - tw : q;
                l = Math.max(e - 4, Math.min(w - e + 4 - tw, l)); boolean hit = false;
                for (float[] r : placed) if (l < r[1] + 8 && r[0] < l + tw + 8) { hit = true; break; }
                if (hit) continue;
                placed.add(new float[]{l, l + tw}); if (t.startsWith("Dark")) saysDark = true;
                float ty = hill(Math.max(0, Math.min(w, l + tw / 2)), w, y1, yc) + 11; if (nx >= 0 && nx > l - 14 && nx < l + tw + 14) ty = Math.max(ty, hill(nx, w, y1, yc) + 16);   // clear of the dot that says now
                p.setColor(wordColor(o.optString(3))); cv.drawText(t, l, Math.min(hDp - 3, ty + asc), p);
            }
        }
        if (saysDark && dx < w) { p.setColor(INK); cv.drawCircle(dx, hill(dx, w, y1, yc), 4, p); }
        if (nx >= 0) { float ny = hill(nx, w, y1, yc); p.setColor(0x33F5F6FB); cv.drawCircle(nx, ny, 14, p); p.setColor(INK); cv.drawCircle(nx, ny, 7.5f, p); }
        KEPT.put(key, out);
        return out;
    }

    /** An oval of shade, softest at its edge. */
    private static void shade(Canvas cv, Paint p, float cx, float cy, float rx, float ry, float w, float gh) {
        RadialGradient g = new RadialGradient(0, 0, 1, new int[]{0x9E081440, 0x85081440, 0x00081440}, new float[]{0, .5f, 1}, Shader.TileMode.CLAMP);
        Matrix m = new Matrix(); m.setScale(rx, ry); m.postTranslate(cx, cy); g.setLocalMatrix(m); p.setShader(g); cv.drawRect(0, 0, w, gh, p);
    }

    private static float x(float m, float w, float e) { return e + (Math.max(A, Math.min(B, m)) - A) / (B - A) * (w - 2 * e); }

    private static void stroke(Canvas cv, Paint p, float a, float b, float w, float y1, float yc, int col, float wide) {
        Path q = new Path(); for (int i = 0; i <= 24; i++) { float X = a + (b - a) * i / 24, Y = hill(X, w, y1, yc); if (i == 0) q.moveTo(X, Y); else q.lineTo(X, Y); }
        p.setColor(col); p.setStrokeWidth(wide); cv.drawPath(q, p);
    }

    /** A painting from the app ("sky/dusk-clear", "art/train"), only as large as it's shown. */
    static Bitmap painting(Context c, String name, int need) {
        BitmapFactory.Options o = new BitmapFactory.Options(); o.inSampleSize = need <= 520 ? 2 : 1;   // the paintings are 1344 wide
        try (InputStream in = c.getAssets().open(name + ".webp")) { return BitmapFactory.decodeStream(in, null, o); } catch (IOException | RuntimeException | OutOfMemoryError e) { return null; }
    }

    // 3.2: THE LINE'S PICTURE: the plan's own painting (or the sky) behind the top of the widget, darker where the words are and gone into the
    // widget's own color before the stops begin. One is kept
    private static final Map<String, Bitmap> TOPS = new LinkedHashMap<String, Bitmap>(4, .75f, true) { @Override protected boolean removeEldestEntry(Map.Entry<String, Bitmap> e) { return size() > 2; } };
    /** @param art the painting, "art/train" or "sky/day-clear" · @param fx where its best part is, across · @param fy and down (ui.js, ART), in hundredths · @param solid where it has
     *  become the widget's own color, from its top · @param see where its best part should be, from the top · @param night tomorrow's plan, seen at night: darker */
    static synchronized Bitmap head(Context c, String art, int fx, int fy, float wDp, float solid, float see, boolean night) {
        float d = c.getResources().getDisplayMetrics().density, k = Math.min(1f, 1200f / Math.max(1f, wDp * d)), s = d * k; int W = Math.max(8, Math.round(wDp * s)), H = Math.max(8, Math.round(solid * s)); String key = art + "|" + W + "x" + H + "|" + Math.round(see) + "|" + night;
        Bitmap had = TOPS.get(key); if (had != null && !had.isRecycled()) return had;
        Bitmap pic = painting(c, art, W); if (pic == null) return null;
        Bitmap out = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888); out.setDensity(Math.round(c.getResources().getDisplayMetrics().densityDpi * k));
        Canvas cv = new Canvas(out); cv.scale(s, s); Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG | Paint.DITHER_FLAG); float w = wDp, h = solid;
        float aw = w * 1.14f, ah = aw * pic.getHeight() / pic.getWidth(); if (ah < h) { aw *= h / ah; ah = h; }
        float x = Math.max(w - aw, Math.min(0, w * .56f - aw * fx / 100f)), y = Math.max(h - ah, Math.min(0, see - ah * fy / 100f)); cv.drawBitmap(pic, null, new RectF(x, y, x + aw, y + ah), p); pic.recycle();
        if (night) { p.setColor(0x7A060A20); cv.drawRect(0, 0, w, h, p); p.setColor(0xFF000000); }   // opaque again: Android dims a shader by the paint's own alpha
        int PANEL = 0x000A1C29;   // colors.xml, w_panel
        p.setShader(new LinearGradient(0, 0, 0, h, new int[]{0x8C080C2C, 0x33080C2C, 0x5C080C2C, PANEL | 0xD6000000, PANEL | 0xFF000000}, new float[]{0, .33f, .56f, .8f, 1}, Shader.TileMode.CLAMP)); cv.drawRect(0, 0, w, h + 1, p);
        shade(cv, p, w * .2f, 30, Math.min(w * .62f, 230), 44, w, h); shade(cv, p, w * .9f, 34, Math.min(w * .42f, 160), 48, w, h); p.setShader(null);
        TOPS.put(key, out);
        return out;
    }
}
