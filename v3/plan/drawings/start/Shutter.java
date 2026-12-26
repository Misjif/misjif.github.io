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

/** THE SHUTTER over the widget's emails (plan, part 2, W3): slats in a frame, and warm light between them when something new has come. It's a
 *  picture, because a widget can't draw; the words on it ("3 new", "Open") are real text in the layout over it. A round one is the same
 *  with a corner half its height. */
final class Shutter {
    private static final Map<String, Bitmap> KEPT = new LinkedHashMap<String, Bitmap>(6, .75f, true) { @Override protected boolean removeEldestEntry(Map.Entry<String, Bitmap> e) { return size() > 4; } };
    private static final float STEP = 12.6f, SLAT = 11f;   // a slat, and the gap that lets the light through

    private Shutter() { }

    /** @param hue the painted sky's own (240 by day, 272 at night: DESIGN.md) · @param lit something newer than he last opened it
     *  @param turn 0 shut, up to 1 wide open: the slats get thinner and more light comes through */
    static synchronized Bitmap draw(Context c, float wDp, float hDp, float corner, float hue, boolean lit, float turn) {
        float d = c.getResources().getDisplayMetrics().density, s = d * Math.min(1f, 1200f / Math.max(1f, wDp * d));
        String key = Math.round(wDp * s) + "x" + Math.round(hDp * s) + "|" + corner + "|" + Math.round(hue) + "|" + lit + "|" + turn;
        Bitmap had = KEPT.get(key); if (had != null && !had.isRecycled()) return had;
        Bitmap out = Bitmap.createBitmap(Math.max(8, Math.round(wDp * s)), Math.max(8, Math.round(hDp * s)), Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(out); cv.scale(s, s); Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.DITHER_FLAG); float w = wDp, h = hDp;
        Path edge = new Path(); edge.addRoundRect(new RectF(0, 0, w, h), corner, corner, Path.Direction.CW); cv.save(); cv.clipPath(edge);
        // what's behind it: a lamp when there's mail, a dark room when there isn't
        if (lit) {
            RadialGradient g = new RadialGradient(0, 0, 1, new int[]{0xFFFFF0CC, 0xFFFFCB6B, 0xFFD58A35, 0xFF5A3A1C}, new float[]{0, .32f, .62f, 1}, Shader.TileMode.CLAMP);
            Matrix m = new Matrix(); m.setScale(w * .64f, h * 1.6f); m.postTranslate(w * .46f, h * .56f); g.setLocalMatrix(m); p.setShader(g);
        } else p.setShader(new LinearGradient(0, 0, w, 0, 0xFF15233C, 0xFF0B1528, Shader.TileMode.CLAMP));
        cv.drawRect(0, 0, w, h, p);
        // the slats: each catches light along its top and falls into shade below
        float thick = SLAT * (1 - .62f * turn); int[] col = {ok(.43f, .045f, hue), ok(.35f, .043f, hue), ok(.27f, .04f, hue), ok(.23f, .036f, hue)};
        for (float y = 0; y < h; y += STEP) {
            p.setShader(new LinearGradient(0, y, 0, y + thick, col, new float[]{.09f, .55f, .86f, 1}, Shader.TileMode.CLAMP)); cv.drawRect(0, y, w, y + thick, p);
            p.setShader(null); p.setColor(ok(.56f, .04f, hue)); cv.drawRect(0, y, w, y + 1, p);
        }
        // shade at the top and the bottom, so it sits inside its frame
        p.setShader(new LinearGradient(0, 0, 0, 18, 0x47000000, 0x00000000, Shader.TileMode.CLAMP)); cv.drawRect(0, 0, w, 18, p);
        p.setShader(new LinearGradient(0, h - 14, 0, h, 0x00000000, 0x38000000, Shader.TileMode.CLAMP)); cv.drawRect(0, h - 14, w, h, p); p.setShader(null);
        cv.restore();
        p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(3); p.setColor(ok(.29f, .038f, hue)); cv.drawRoundRect(new RectF(1.5f, 1.5f, w - 1.5f, h - 1.5f), corner - 1.5f, corner - 1.5f, p);
        p.setStrokeWidth(1); p.setColor(0x1AFFFFFF); cv.drawRoundRect(new RectF(.5f, .5f, w - .5f, h - .5f), corner - .5f, corner - .5f, p);
        KEPT.put(key, out);
        return out;
    }

    /** A color said the way app.css says it, oklch(l c h), as Android wants it. */
    static int ok(float l, float c, float h) {
        double a = c * Math.cos(Math.toRadians(h)), b = c * Math.sin(Math.toRadians(h));
        double L = Math.pow(l + .3963377774 * a + .2158037573 * b, 3), M = Math.pow(l - .1055613458 * a - .0638541728 * b, 3), S = Math.pow(l - .0894841775 * a - 1.2914855480 * b, 3);
        return 0xFF000000 | to8(4.0767416621 * L - 3.3077115913 * M + .2309699292 * S) << 16 | to8(-1.2684380046 * L + 2.6097574011 * M - .3413193965 * S) << 8 | to8(-.0041960863 * L - .7034186147 * M + 1.7076147010 * S);
    }
    private static int to8(double v) { v = Math.max(0, Math.min(1, v)); return (int) Math.round(255 * (v <= .0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - .055)); }
}
