package app.blackmoor.familyevents;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.LinkedHashMap;
import java.util.Map;

/** 3.2: THE DAY AS A DIAL: 7 AM to 7 PM around a circle that's open at the bottom, with the painted sky as its face. What's planned is
 *  white, the nap violet, her shift tan, as on the hill (Hill.java); the light that's left is a thin line, and the dot is now. The time over it
 *  is a real TextClock in the layout (w_dial.xml), so it's never late; the dot is as fresh as the widget's last redraw. */
final class Dial {
    private static final int A = 420, B = 1140;            // 7 AM to 7 PM
    private static final float FROM = -146, SWEEP = 292;   // degrees from the top, clockwise
    static final float AROUND = 18;                        // room around the ring, for the dot's halo
    private static final Map<String, Bitmap> KEPT = new LinkedHashMap<String, Bitmap>(8, .75f, true) { @Override protected boolean removeEldestEntry(Map.Entry<String, Bitmap> e) { return size() > 3; } };

    private Dial() { }

    /** @param sky the painting's name in assets/sky, or null for none · @param line {S: [[from, to, color]], dk: dark}, as Hill takes it
     *  @param rDp from the middle to the ring · @param ring how wide it is · @param at now, in minutes, or -1 when the ring is another day's */
    static synchronized Bitmap draw(Context c, String sky, JSONObject line, float rDp, float ring, int at) {
        float s = c.getResources().getDisplayMetrics().density, w = 2 * (rDp + AROUND), m = w / 2, r = rDp; int px = Math.max(8, Math.round(w * s)), at5 = at < 0 ? -1 : at / 5 * 5;
        String key = sky + "|" + px + "|" + ring + "|" + at5 + "|" + line; Bitmap had = KEPT.get(key); if (had != null && !had.isRecycled()) return had;
        Bitmap out = Bitmap.createBitmap(px, px, Bitmap.Config.ARGB_8888); out.setDensity(c.getResources().getDisplayMetrics().densityDpi);
        Canvas cv = new Canvas(out); cv.scale(s, s); Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG | Paint.DITHER_FLAG);
        float f = r - ring / 2 - 6;   // the face, a little inside the ring
        Path round = new Path(); round.addCircle(m, m, f, Path.Direction.CW); cv.save(); cv.clipPath(round);
        Bitmap face = sky == null ? null : Hill.painting(c, "sky/" + sky, Math.round(2 * f * s));
        if (face != null) { float k = 2 * f / face.getHeight(), fw = face.getWidth() * k; cv.drawBitmap(face, null, new RectF(m - fw / 2, m - f, m + fw / 2, m + f), p); face.recycle(); } else { p.setColor(0xFF12293C); cv.drawRect(0, 0, w, w, p); }
        // darker behind the numbers, clear at the edge
        RadialGradient g = new RadialGradient(0, 0, 1, new int[]{0xA6081234, 0x85081234, 0x24081234}, new float[]{0, .55f, 1}, Shader.TileMode.CLAMP);
        Matrix t = new Matrix(); t.setScale(f * 1.16f, f * 1.16f); t.postTranslate(m, m + f * .04f); g.setLocalMatrix(t); p.setShader(g); cv.drawRect(0, 0, w, w, p); p.setShader(null); cv.restore();
        p.setStyle(Paint.Style.STROKE); p.setStrokeCap(Paint.Cap.ROUND);
        int dark = line == null ? 0 : line.optInt("dk"), now = at5 < 0 ? A : Math.max(A, Math.min(B, at5));
        arc(cv, p, m, r, A, B, 0x33FFFFFF, 4);                                        // the whole day
        if (dark > now) arc(cv, p, m, r, now, Math.min(dark, B), 0xCCFFFFFF, 4);      // the light that's left
        JSONArray S = line == null ? null : line.optJSONArray("S"); float pad = ring / 2 / r * 57.3f / SWEEP * (B - A);   // the round ends stay inside their hours
        for (int i = 0; S != null && i < S.length(); i++) { JSONArray o = S.optJSONArray(i); if (o == null) continue; int a = Math.max(A, o.optInt(0)), b = Math.min(B, o.optInt(1)); if (b - a > 2 * pad + 2) arc(cv, p, m, r, a + pad, b - pad, Hill.colorOf(o.optString(2)), ring); }
        p.setStyle(Paint.Style.FILL);
        if (at5 >= A && at5 <= B) { double q = Math.toRadians(deg(at5)); float x = m + (float) (r * Math.sin(q)), y = m - (float) (r * Math.cos(q)); p.setColor(0x40FFFFFF); cv.drawCircle(x, y, ring * 1.35f, p); p.setColor(0xFFFFFFFF); cv.drawCircle(x, y, ring * .78f, p); }
        KEPT.put(key, out);
        return out;
    }

    private static float deg(float minute) { return FROM + (Math.max(A, Math.min(B, minute)) - A) / (B - A) * SWEEP; }
    private static void arc(Canvas cv, Paint p, float m, float r, float a, float b, int col, float wide) { p.setColor(col); p.setStrokeWidth(wide); cv.drawArc(new RectF(m - r, m - r, m + r, m + r), deg(a) - 90, deg(b) - deg(a), false, p); }   // Android counts from three o'clock
}
