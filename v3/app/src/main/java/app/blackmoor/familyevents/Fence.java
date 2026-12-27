package app.blackmoor.familyevents;

import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.Shader;

import org.json.JSONArray;

/** 3.3: YOUR DAY ON THE FARM'S FENCE (plan, part 4), for SkyWallpaper: 7 AM at the left end, 7 PM at the right. Lit where he's out, violet for
 *  the nap, a lantern where now is. Shapes only, never a word. Every size here is in the paintings' own pixels (1080 x 2340); SkyWallpaper says
 *  how it cut them to fit the screen (coverS, coverX0, coverY0), so the light stays on the rail on any phone. */
final class Fence {
    static final int A = 420, B = 1140;   // 7 AM and 7 PM, the fence's two ends
    static final int TOP = 1744, BOTTOM = 2046;   // the rows the light and the lantern's glow can reach: SkyWallpaper keeps a copy of just these
    private static final int TRUNK0 = 990, TRUNK1 = 1010;   // the oak stands in front of the rail there: no light on it, round ends included

    private Fence() { }

    /** The top rail, from left to right: 1939, 1907 in the middle, 1929. The same in all twelve paintings. */
    static float rail(float x) { float u = (x - 540) / 540; return 1907 + (u < 0 ? 32 : 22) * u * u; }
    static float at(float minute) { return 32 + (Math.max(A, Math.min(B, minute)) - A) / (B - A) * 1016; }

    /** @param S [[from, to, "out" | "nap"]] for today · @param dark when it gets dark, or 0 · @param now in minutes · @param bed when the day ends
     *  @param strong 1 at dusk and in snow; by day the light is weaker, .5 */
    static void draw(Canvas c, JSONArray S, int dark, int now, int bed, float strong, float coverS, float coverX0, float coverY0) {
        if (now >= bed) return;   // after bed the fence is only a fence
        c.save(); c.scale(coverS, coverS); c.translate(-coverX0, -coverY0);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.DITHER_FLAG); p.setStyle(Paint.Style.STROKE); p.setStrokeCap(Paint.Cap.ROUND); p.setStrokeJoin(Paint.Join.ROUND);
        if (dark > Math.max(now, A)) line(c, p, at(Math.max(now, A)), at(dark), 0x80FFFFFF, 6);   // the daylight that's left
        for (int i = 0; S != null && i < S.length(); i++) {
            JSONArray o = S.optJSONArray(i); if (o == null || o.optInt(1) - o.optInt(0) < 12) continue;
            int col = "nap".equals(o.optString(2)) ? 0xB9ADFA : 0xFFFFFF; float a = at(o.optInt(0) + 5), b = at(o.optInt(1) - 5);   // 5 minutes inside its time, so two that touch stay two
            line(c, p, a, b, 0x38000000 | col, 36); line(c, p, a, b, 0x73101C3C, 20); line(c, p, a, b, 0xFF000000 | col, 13);   // the dark edge: without it, white is lost on snow
        }
        if (now >= A && now <= B) {   // the lantern, hung on the rail
            float x = at(now), y = rail(x) - 27, r = 130; p.setStyle(Paint.Style.FILL);
            p.setShader(new RadialGradient(x, y, r, new int[]{part(0xF2FFF0C8, strong), part(0x8CFFDD94, strong), part(0x2BFFD27A, strong), 0x00FFC34D}, new float[]{0, .22f, .55f, 1}, Shader.TileMode.CLAMP)); c.drawCircle(x, y, r, p); p.setShader(null);
            Path l = new Path(); l.moveTo(x - 14.5f, y + 17); l.lineTo(x + 14.5f, y + 17); l.lineTo(x + 11, y - 14); l.lineTo(x - 11, y - 14); l.close();
            p.setColor(0xFFFFF3D0); c.drawPath(l, p); p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(4.4f); p.setColor(0xFF3A2A12); c.drawPath(l, p);
            Path h = new Path(); h.moveTo(x - 11, y - 14); h.quadTo(x, y - 36, x + 11, y - 14); c.drawPath(h, p);
        }
        c.restore();
    }

    private static void line(Canvas c, Paint p, float a, float b, int col, float wide) {
        float t0 = TRUNK0 - wide / 2, t1 = TRUNK1 + wide / 2;   // a round end reaches half its width past where the line stops
        if (a < t0 && b > t1) { line(c, p, a, t0, col, wide); line(c, p, t1, b, col, wide); return; }
        if (a >= t0 && a < t1) a = t1;
        if (b > t0 && b <= t1) b = t0;
        if (b <= a) return;
        Path q = new Path(); for (int i = 0; i <= 24; i++) { float x = a + (b - a) * i / 24; if (i == 0) q.moveTo(x, rail(x)); else q.lineTo(x, rail(x)); }
        p.setColor(col); p.setStrokeWidth(wide); c.drawPath(q, p);
    }
    private static int part(int argb, float k) { return Math.round((argb >>> 24) * k) << 24 | argb & 0xFFFFFF; }
}
