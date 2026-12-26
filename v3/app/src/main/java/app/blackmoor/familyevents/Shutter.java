package app.blackmoor.familyevents;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;

import java.util.LinkedHashMap;
import java.util.Map;

/** 3.2: THE SHUTTER over the widget's emails: slats in a frame, and warm light between them when something new has come, so he knows without
 *  anyone reading a word. It's a picture, because a widget can't draw; the words on it ("3 new", "Open") are real text in the layout over
 *  it (w_shut.xml). A round one (w_rnd.xml, the dial's Email button) is the same with corners half its height; `fold` is the slats
 *  gathered at the top while it's open. */
final class Shutter {
    private static final Map<String, Bitmap> KEPT = new LinkedHashMap<String, Bitmap>(16, .75f, true) { @Override protected boolean removeEldestEntry(Map.Entry<String, Bitmap> e) { return size() > 10; } };
    private static final float STEP = 12.6f, SLAT = 11f, HUE = 240;   // a slat, and the gap that lets the light through; the widget's own blue (w_panel)

    private Shutter() { }

    /** @param lit something has come since he last opened it */
    static synchronized Bitmap draw(Context c, float wDp, float hDp, float corner, boolean lit) {
        float d = c.getResources().getDisplayMetrics().density, s = d * Math.min(1f, 1200f / Math.max(1f, wDp * d));
        int W = Math.max(8, Math.round(wDp * s)), H = Math.max(8, Math.round(hDp * s)); String key = W + "x" + H + "|" + corner + "|" + lit;
        Bitmap had = KEPT.get(key); if (had != null && !had.isRecycled()) return had;
        Bitmap out = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888); out.setDensity(Math.round(c.getResources().getDisplayMetrics().densityDpi * s / d));
        Canvas cv = new Canvas(out); cv.scale(s, s); Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.DITHER_FLAG); float w = wDp, h = hDp;
        Path edge = new Path(); edge.addRoundRect(new RectF(0, 0, w, h), corner, corner, Path.Direction.CW); cv.save(); cv.clipPath(edge);
        // what's behind it: a lamp when there's mail, a dark room when there isn't
        if (lit) {
            RadialGradient g = new RadialGradient(0, 0, 1, new int[]{0xFFFFF0CC, 0xFFFFCB6B, 0xFFD58A35, 0xFF5A3A1C}, new float[]{0, .32f, .62f, 1}, Shader.TileMode.CLAMP);
            Matrix m = new Matrix(); m.setScale(w * .64f, h * 1.6f); m.postTranslate(w * .46f, h * .56f); g.setLocalMatrix(m); p.setShader(g);
        } else p.setShader(new LinearGradient(0, 0, w, 0, 0xFF15233C, 0xFF0B1528, Shader.TileMode.CLAMP));
        cv.drawRect(0, 0, w, h, p);
        // the slats: each catches light along its top and falls into shade below. A whole number of them, so the frame never cuts one short
        int n = Math.max(3, Math.round(h / STEP)); float step = h / n, thick = step * SLAT / STEP; int[] col = {ok(.43f, .045f), ok(.35f, .043f), ok(.27f, .04f), ok(.23f, .036f)};
        for (int i = 0; i < n; i++) {
            float y = i * step;
            p.setShader(new LinearGradient(0, y, 0, y + thick, col, new float[]{.09f, .55f, .86f, 1}, Shader.TileMode.CLAMP)); cv.drawRect(0, y, w, y + thick, p);
            p.setShader(null); p.setColor(ok(.56f, .04f)); cv.drawRect(0, y, w, y + 1, p);
        }
        // shade at the top and the bottom, so it sits inside its frame
        float sh = Math.min(18, h * .3f);
        p.setShader(new LinearGradient(0, 0, 0, sh, 0x47000000, 0x00000000, Shader.TileMode.CLAMP)); cv.drawRect(0, 0, w, sh, p);
        p.setShader(new LinearGradient(0, h - sh, 0, h, 0x00000000, 0x38000000, Shader.TileMode.CLAMP)); cv.drawRect(0, h - sh, w, h, p); p.setShader(null);
        cv.restore();
        p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(3); p.setColor(ok(.29f, .038f)); cv.drawRoundRect(new RectF(1.5f, 1.5f, w - 1.5f, h - 1.5f), corner - 1.5f, corner - 1.5f, p);
        p.setStrokeWidth(1); p.setColor(0x1AFFFFFF); cv.drawRoundRect(new RectF(.5f, .5f, w - .5f, h - .5f), corner - .5f, corner - .5f, p);
        KEPT.put(key, out);
        return out;
    }

    /** Open: the slats gathered at the top, and the shade under them. */
    static synchronized Bitmap fold(Context c, float wDp, float hDp) {
        float s = c.getResources().getDisplayMetrics().density; int W = 24, H = Math.max(8, Math.round(hDp * s)); String key = "fold" + H;   // the same all the way across: a few points of it, stretched
        Bitmap had = KEPT.get(key); if (had != null && !had.isRecycled()) return had;
        Bitmap out = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888); Canvas cv = new Canvas(out); cv.scale(s, s); Paint p = new Paint(); float w = W / s + 1;
        for (float y = 0; y < hDp - .5f; y += 3.25f) { p.setColor(ok(.46f, .045f)); cv.drawRect(0, y, w, y + 1, p); p.setColor(ok(.32f, .042f)); cv.drawRect(0, y + 1, w, y + 2.5f, p); p.setColor(ok(.2f, .036f)); cv.drawRect(0, y + 2.5f, w, y + 3.25f, p); }
        KEPT.put(key, out);
        return out;
    }

    /** A color said the way app.css says it, oklch(l c 240), as Android wants it. */
    private static int ok(float l, float c) {
        double a = c * Math.cos(Math.toRadians(HUE)), b = c * Math.sin(Math.toRadians(HUE));
        double L = Math.pow(l + .3963377774 * a + .2158037573 * b, 3), M = Math.pow(l - .1055613458 * a - .0638541728 * b, 3), S = Math.pow(l - .0894841775 * a - 1.2914855480 * b, 3);
        return 0xFF000000 | to8(4.0767416621 * L - 3.3077115913 * M + .2309699292 * S) << 16 | to8(-1.2684380046 * L + 2.6097574011 * M - .3413193965 * S) << 8 | to8(-.0041960863 * L - .7034186147 * M + 1.7076147010 * S);
    }
    private static int to8(double v) { v = Math.max(0, Math.min(1, v)); return (int) Math.round(255 * (v <= .0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - .055)); }
}
