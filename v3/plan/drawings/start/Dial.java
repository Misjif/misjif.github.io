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

/** THE DAY AS A DIAL (plan, part 2, W6): 7 AM to 7 PM around a circle that's open at the bottom, with the painted sky as its face. The time over
 *  it is a real TextClock in the layout, so it's never late; the dot is only as fresh as the widget's last redraw. */
final class Dial {
    private static final int A = 420, B = 1140;            // 7 AM to 7 PM
    private static final float FROM = -146, SWEEP = 292;   // degrees from the top, clockwise

    private Dial() { }

    /** @param face the painting for the hour and the weather, or null · @param line {S: [[from, to, color]], dk: dark}, as Hill takes it
     *  @param rDp from the middle to the ring: 98 beside what's next, 82 in the two by two · @param at now, in minutes, or -1 for another day */
    static Bitmap draw(Context c, Bitmap face, JSONObject line, float rDp, float ring, int at) {
        float s = c.getResources().getDisplayMetrics().density, w = 2 * rDp + 40, m = w / 2, r = rDp;   // 20 around the ring, for the dot's halo
        int px = Math.max(8, Math.round(w * s)); Bitmap out = Bitmap.createBitmap(px, px, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(out); cv.scale(s, s); Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG | Paint.DITHER_FLAG);
        float f = r - ring / 2 - 6;   // the face, a little inside the ring
        Path round = new Path(); round.addCircle(m, m, f, Path.Direction.CW); cv.save(); cv.clipPath(round);
        if (face != null) { float k = 2 * f / face.getHeight(), fw = face.getWidth() * k; cv.drawBitmap(face, null, new RectF(m - fw / 2, m - f, m + fw / 2, m + f), p); } else { p.setColor(0xFF12293C); cv.drawRect(0, 0, w, w, p); }
        // darker behind the numbers, clear at the edge
        RadialGradient g = new RadialGradient(0, 0, 1, new int[]{0x8F08123C, 0x4D08123C, 0x1A08123C}, new float[]{0, .6f, 1}, Shader.TileMode.CLAMP);
        Matrix t = new Matrix(); t.setScale(f * 1.16f, f * 1.16f); t.postTranslate(m, m - f * .16f); g.setLocalMatrix(t); p.setShader(g); cv.drawRect(0, 0, w, w, p); p.setShader(null); cv.restore();
        p.setStyle(Paint.Style.STROKE); p.setStrokeCap(Paint.Cap.ROUND);
        int dark = line == null ? 0 : line.optInt("dk"), now = at < 0 ? A : Math.max(A, Math.min(B, at));
        arc(cv, p, m, r, A, B, 0x33FFFFFF, 4);                                        // the whole day
        if (dark > now) arc(cv, p, m, r, now, Math.min(dark, B), 0xCCFFFFFF, 4);      // the light that's left
        JSONArray S = line == null ? null : line.optJSONArray("S");
        for (int i = 0; S != null && i < S.length(); i++) { JSONArray o = S.optJSONArray(i); if (o != null && o.optInt(1) - o.optInt(0) > 14) arc(cv, p, m, r, o.optInt(0) + 6, o.optInt(1) - 6, colorOf(o.optString(2)), ring); }
        p.setStyle(Paint.Style.FILL);
        if (at >= A && at <= B) { double q = Math.toRadians(deg(at)); float x = m + (float) (r * Math.sin(q)), y = m - (float) (r * Math.cos(q)); p.setColor(0x40FFFFFF); cv.drawCircle(x, y, ring * 1.35f, p); p.setColor(0xFFFFFFFF); cv.drawCircle(x, y, ring * .78f, p); }
        return out;
    }

    private static float deg(float minute) { return FROM + (Math.max(A, Math.min(B, minute)) - A) / (B - A) * SWEEP; }
    private static void arc(Canvas cv, Paint p, float m, float r, float a, float b, int col, float wide) { p.setColor(col); p.setStrokeWidth(wide); cv.drawArc(new RectF(m - r, m - r, m + r, m + r), deg(a) - 90, deg(b) - deg(a), false, p); }   // Android counts from three o'clock
    private static int colorOf(String k) { switch (k) { case "nap": return Hill.NAP; case "work": return Hill.WORK; case "need": return 0xFFFF7E57; case "gh": return 0x85FFFFFF; default: return Hill.INK; } }
}
