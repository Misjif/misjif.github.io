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
import android.graphics.Rect;
import android.graphics.RectF;
import android.graphics.Shader;

import java.io.IOException;
import java.io.InputStream;
import java.util.LinkedHashMap;
import java.util.Map;

/** 3.2: THE SHUTTER over the widget's emails, so nobody reads them over his shoulder, and a warm light behind it when something new has come,
 *  so he knows without anyone reading a word. It's a picture, because a widget can't draw; the words on it ("3 new", "Open") are real text in
 *  the layout over it (w_shut.xml), each on its own dark patch, so they read whatever is behind them. A round one (w_rnd.xml, the dial's Email
 *  button) is the same with corners half its height; `fold` is what's gathered at the top while it's open.
 *  3.3: HOW IT LOOKS is his pick (Settings, The widget, The shutter's look), and every look is quieter than the words on it:
 *    FROST, the first: a frosted window pane, the hour's sky through it, blurred, darkened and cooled; new mail is lamplight behind the glass.
 *    PLAIN: the widget's own color and a hairline edge; new mail warms it from where the count is.
 *    CURTAIN: soft folds in the widget's blue, drawn closed; new mail is light at the gap and around the edges.
 *    NIGHT: the farm's night sky, a few stars over the hill and its house; new mail lights the window.
 *    SLATS: 3.2's, slats in a frame, with light between them. */
final class Shutter {
    static final String FROST = "frost", PLAIN = "plain", CURTAIN = "curtain", NIGHT = "night", SLATS = "slats";
    private static final Map<String, Bitmap> KEPT = new LinkedHashMap<String, Bitmap>(16, .75f, true) { @Override protected boolean removeEldestEntry(Map.Entry<String, Bitmap> e) { return size() > 10; } };
    private static final float STEP = 12.6f, SLAT = 11f, HUE = 240;   // a slat, and the gap that lets the light through; the widget's own blue (w_panel)
    private static final int PANEL = 0xFF0A1C29, GOLD = 0xFFC34D, SOFT = 0xFFD98A, WARM = 0xFFA94D, AMBER = 0xE0913A;   // w_colors.xml; gold is the light in the windows (no alpha here: each use says how much)

    private Shutter() { }

    /** His pick, or the first look for anything else (an old model has none). */
    static String lookOf(String s) { return PLAIN.equals(s) || CURTAIN.equals(s) || NIGHT.equals(s) || SLATS.equals(s) ? s : FROST; }

    /** @param lit something has come since he last opened it · @param look his pick · @param sky the hour's painting (frost shows it), or null */
    static Bitmap draw(Context c, float wDp, float hDp, float corner, boolean lit, String look, String sky) { return draw(c, wDp, hDp, corner, lit, look, sky, -1, 0); }
    /** @param wx 3.10: the middle of the words on a wide one, in dp from its left, and ww how wide they are: a soft shade behind them, so they read on any look with no
     *  box of their own (28 Dec: "remove the border line box"). A wide one has no line around it either; a round one, a button, keeps its edge. -1: no words */
    static synchronized Bitmap draw(Context c, float wDp, float hDp, float corner, boolean lit, String look, String sky, float wx, float ww) {
        look = lookOf(look); if (!FROST.equals(look)) sky = null;
        float d = c.getResources().getDisplayMetrics().density, s = d * Math.min(1f, 1200f / Math.max(1f, wDp * d));
        int W = Math.max(8, Math.round(wDp * s)), H = Math.max(8, Math.round(hDp * s)); String key = W + "x" + H + "|" + corner + "|" + lit + "|" + look + "|" + sky + "|" + Math.round(wx) + "|" + Math.round(ww);
        Bitmap had = KEPT.get(key); if (had != null && !had.isRecycled()) return had;
        Bitmap out = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888); out.setDensity(Math.round(c.getResources().getDisplayMetrics().densityDpi * s / d));
        Canvas cv = new Canvas(out); cv.scale(s, s); Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.DITHER_FLAG | Paint.FILTER_BITMAP_FLAG); float w = wDp, h = hDp; boolean round = 2 * corner >= Math.min(w, h) - .5f;
        Path edge = new Path(); edge.addRoundRect(new RectF(0, 0, w, h), corner, corner, Path.Direction.CW); cv.save(); cv.clipPath(edge);
        if (PLAIN.equals(look)) plain(cv, p, w, h, lit, round, wx);
        else if (CURTAIN.equals(look)) curtain(cv, p, w, h, lit, 1);
        else if (NIGHT.equals(look)) night(cv, p, w, h, lit, round, true);
        else if (SLATS.equals(look)) slats(cv, p, w, h, lit);
        else frost(c, cv, p, w, h, lit, round, sky, true);
        if (wx >= 0 && !PLAIN.equals(look)) { int q = lit && FROST.equals(look) ? 0x2A1808 : 0x051825; glow(cv, p, wx, h / 2, ww / 2 + Math.min(56, ww * .6f), h * 1.1f, new int[]{0xB8000000 | q, 0x94000000 | q, 0x3D000000 | q, q}, new float[]{0, .45f, .75f, 1}, w, h); }   // warm on a lit pane, so it looks like the same glass
        cv.restore(); if (FROST.equals(look)) grain(out, 5);
        if (wx >= 0) { KEPT.put(key, out); return out; }
        // the edge: slats keep their frame; the rest a hairline, gold on a plain one with something new, and on frost lit from above like glass
        p.setStyle(Paint.Style.STROKE);
        if (SLATS.equals(look)) { p.setStrokeWidth(3); p.setColor(ok(.29f, .038f)); cv.drawRoundRect(new RectF(1.5f, 1.5f, w - 1.5f, h - 1.5f), corner - 1.5f, corner - 1.5f, p); p.setColor(0x1AFFFFFF); }
        else if (FROST.equals(look)) { p.setColor(0xFF000000); p.setShader(new LinearGradient(0, 0, 0, h, lit ? 0x66FFF1D6 : 0x57E6F0FF, 0x14FFFFFF, Shader.TileMode.CLAMP)); }
        else p.setColor(PLAIN.equals(look) ? (lit ? 0xA6000000 | GOLD : 0x2BFFFFFF) : 0x1FFFFFFF);
        p.setStrokeWidth(1); cv.drawRoundRect(new RectF(.5f, .5f, w - .5f, h - .5f), corner - .5f, corner - .5f, p); p.setShader(null);
        KEPT.put(key, out);
        return out;
    }

    /** Open: what's gathered at the top (slats folded, the pane lifted, a valance, a strip of night sky; nothing on a plain one). */
    static synchronized Bitmap fold(Context c, float wDp, float hDp, String look, String sky) {
        look = lookOf(look); if (!FROST.equals(look)) sky = null;
        float d = c.getResources().getDisplayMetrics().density;
        if (SLATS.equals(look) || PLAIN.equals(look)) {   // the same all the way across: a few points of it, stretched
            float s = d; int W = 24, H = Math.max(8, Math.round(hDp * s)); String key = "fold|" + look + H;
            Bitmap had = KEPT.get(key); if (had != null && !had.isRecycled()) return had;
            Bitmap out = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888); Canvas cv = new Canvas(out); cv.scale(s, s); Paint p = new Paint(); float w = W / s + 1;
            if (SLATS.equals(look)) for (float y = 0; y < hDp - .5f; y += 3.25f) { p.setColor(ok(.46f, .045f)); cv.drawRect(0, y, w, y + 1, p); p.setColor(ok(.32f, .042f)); cv.drawRect(0, y + 1, w, y + 2.5f, p); p.setColor(ok(.2f, .036f)); cv.drawRect(0, y + 2.5f, w, y + 3.25f, p); }
            KEPT.put(key, out);
            return out;
        }
        float s = d * Math.min(1f, 1200f / Math.max(1f, wDp * d)); int W = Math.max(8, Math.round(wDp * s)), H = Math.max(8, Math.round(hDp * s)); String key = "fold|" + look + "|" + W + "x" + H + "|" + sky;
        Bitmap had = KEPT.get(key); if (had != null && !had.isRecycled()) return had;
        Bitmap out = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888); out.setDensity(Math.round(c.getResources().getDisplayMetrics().densityDpi * s / d));
        Canvas cv = new Canvas(out); cv.scale(s, s); Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.DITHER_FLAG | Paint.FILTER_BITMAP_FLAG); float w = wDp, h = hDp;
        if (CURTAIN.equals(look)) curtain(cv, p, w, h, false, .45f);
        else if (NIGHT.equals(look)) night(cv, p, w, h, false, false, false);
        else frost(c, cv, p, w, h, false, false, sky, false);
        fill(cv, p, new LinearGradient(0, h * .45f, 0, h, 0x00000000, 0x4D000000, Shader.TileMode.CLAMP), 0, 0, w, h);   // its lower edge, over the emails
        if (FROST.equals(look)) grain(out, 5);
        KEPT.put(key, out);
        return out;
    }

    // ---------- THE LOOKS, each in dp, inside the shape ----------

    /** Frost: the hour's painting through frosted glass, only light and color left, darkened and in the widget's blue so the words always lead.
     *  With mail, it's a lit window: a lamp behind it warms the whole pane, brightest where it is. Frost gathers at the edges and in the
     *  corners, as on a real pane. */
    private static void frost(Context c, Canvas cv, Paint p, float w, float h, boolean lit, boolean round, String sky, boolean rim) {
        Bitmap art = sky == null ? null : small(c, "sky/" + sky);
        if (art != null) {
            // the part just over the farm's ridge (70% down the painting), as wide as fits: shrunk to a few points, blurred, cooled, then grown back
            float pw = art.getWidth(), ph = art.getHeight(), a = w / h, cw = Math.min(pw * (round ? .6f : 1), ph * .9f * a), ch = cw / a, cy = Math.max(ch / 2, Math.min(ph - ch / 2, ph * (round ? .52f : .6f)));
            int SW = 36, SH = Math.max(4, Math.min(36, Math.round(SW / a))); Bitmap sm = Bitmap.createBitmap(SW, SH, Bitmap.Config.ARGB_8888);
            new Canvas(sm).drawBitmap(art, new Rect(Math.round((pw - cw) / 2), Math.round(cy - ch / 2), Math.round((pw + cw) / 2), Math.round(cy + ch / 2)), new RectF(0, 0, SW, SH), p); art.recycle();
            int[] px = new int[SW * SH]; sm.getPixels(px, 0, SW, 0, 0, SW, SH); blur(px, SW, SH, 2); blur(px, SW, SH, 2); tone(px, lit); sm.setPixels(px, 0, SW, 0, 0, SW, SH);
            cv.drawBitmap(sm, null, new RectF(0, 0, w, h), p); sm.recycle();
        } else fill(cv, p, new LinearGradient(0, 0, w, h, lit ? ok(.38f, .095f, 66) : ok(.3f, .05f, 245), lit ? ok(.31f, .09f, 58) : ok(.22f, .045f, 245), Shader.TileMode.CLAMP), 0, 0, w, h);   // the painted sky off: the glass alone
        if (lit) glow(cv, p, round ? w / 2 : w * .46f, h * (round ? .54f : .56f), round ? w * .56f : Math.max(w * .3f, h * 1.2f), round ? h * .56f : h * .95f, new int[]{0xC7FFEBC2, 0x7A000000 | SOFT, 0x24000000 | GOLD, GOLD}, new float[]{0, .32f, .7f, 1}, w, h);   // where the lamp is
        p.setColor(lit ? 0x12FFF4DE : 0x0FE8F1FF); cv.drawRect(0, 0, w, h, p);   // the glass's milk
        if (rim) { int f = lit ? 0xFFF4DE : 0xE4EEFF; glow(cv, p, w / 2, h / 2, w * (round ? .5f : .6f), h * (round ? .5f : .66f), new int[]{f, f, 0x17000000 | f, 0x33000000 | f}, new float[]{0, round ? .7f : .6f, round ? .9f : .86f, 1}, w, h); }
    }

    /** Plain: the widget's own color; with mail, a soft warm light from where the count is (all around a round one). */
    private static void plain(Canvas cv, Paint p, float w, float h, boolean lit, boolean round, float wx) {
        p.setColor(PANEL); cv.drawRect(0, 0, w, h, p);
        if (!lit) return;
        if (round) glow(cv, p, w / 2, h / 2, w / 2, h / 2, new int[]{0x2E000000 | WARM, 0x4D000000 | WARM, 0x1A000000 | WARM}, new float[]{0, .72f, 1}, w, h);
        else glow(cv, p, wx >= 0 ? wx : Math.min(w * .2f, 64), h / 2, Math.max(h * 2.2f, w * .4f), h * 1.1f, new int[]{0x47000000 | WARM, 0x1F000000 | WARM, WARM}, new float[]{0, .45f, 1}, w, h);
    }

    /** Curtain: two panels of soft folds in the widget's blue, meeting in the middle; with mail, light at the gap and spilling round the edges.
     *  `k` is how wide the folds are (a valance's are tighter). */
    private static void curtain(Canvas cv, Paint p, float w, float h, boolean lit, float k) {
        int n = Math.max(12, Math.round(w / 1.5f)); int[] col = new int[n + 1]; float[] at = new float[n + 1];
        for (int i = 0; i <= n; i++) {   // the same from the middle out on both sides; two widths of fold, so they never look ruled
            float x = w * i / n, m = Math.abs(x - w / 2), f = (float) (1.5 * Math.pow((1 + Math.cos(2 * Math.PI * m / (30 * k))) / 2, .55) - .75 + .25 * Math.cos(2 * Math.PI * m / (11.5 * k) + 1.3));   // broad in the light, narrow in the shade
            float l = .26f + .028f * f - (m < 1.8f ? .065f * (1 - m / 1.8f) : 0) + (m >= 1.8f && m < 3.6f ? .018f : 0);   // where they meet: a shadow, and each panel's edge in the light
            col[i] = ok(l, .042f); at[i] = (float) i / n;
        }
        fill(cv, p, new LinearGradient(0, 0, w, 0, col, at, Shader.TileMode.CLAMP), 0, 0, w, h);
        fill(cv, p, new LinearGradient(0, 0, 0, h, new int[]{0x57000000, 0x00000000, 0x00000000, 0x38000000}, new float[]{0, .34f, .7f, 1}, Shader.TileMode.CLAMP), 0, 0, w, h);   // shade under the rod, and at the hem
        if (!lit) return;
        float g = Math.max(8, Math.min(22, w * .12f)), e = Math.min(w, h) * .2f; int in = 0x47000000 | WARM;
        fill(cv, p, new LinearGradient(w / 2 - g, 0, w / 2 + g, 0, new int[]{WARM, 0x29000000 | WARM, 0xE6000000 | SOFT, 0x29000000 | WARM, WARM}, new float[]{0, .38f, .5f, .62f, 1}, Shader.TileMode.CLAMP), w / 2 - g, 0, w / 2 + g, h);   // the gap
        fill(cv, p, new LinearGradient(0, 0, 0, e, in, WARM, Shader.TileMode.CLAMP), 0, 0, w, e);   // and round the edges
        fill(cv, p, new LinearGradient(0, h, 0, h - e, in, WARM, Shader.TileMode.CLAMP), 0, h - e, w, h);
        fill(cv, p, new LinearGradient(0, 0, e, 0, in, WARM, Shader.TileMode.CLAMP), 0, 0, e, h);
        fill(cv, p, new LinearGradient(w, 0, w - e, 0, in, WARM, Shader.TileMode.CLAMP), w - e, 0, w, h);
    }

    /** Night: the farm's night sky, a few stars (the same ones every time) over the hill, highest in the middle as on every page, and its house.
     *  With mail, the house's window is lit. `hill`: false for a strip of sky alone. */
    private static void night(Canvas cv, Paint p, float w, float h, boolean lit, boolean round, boolean hill) {
        fill(cv, p, new LinearGradient(0, 0, 0, h, ok(.19f, .045f, 262), ok(.28f, .05f, 252), Shader.TileMode.CLAMP), 0, 0, w, h);
        float y1 = h * (round ? .8f : .9f), yc = h * (round ? .44f : .46f), hx = round ? w / 2 : w * .6f, hy = crest(hx, w, y1, yc), bw = round ? w * .2f : Math.max(9, Math.min(15, h * .27f)), wh = bw * .6f, wy = hy - wh * .62f, ws = bw * .24f;
        long q = 0x2545F491L * (Math.round(w) * 131 + Math.round(h));   // the stars come from its size
        int want = !hill ? Math.max(2, Math.round(w / 90)) : round ? 6 : Math.max(5, Math.min(14, Math.round(w / 26))), got = 0;
        for (int i = 0; i < want * 4 && got < want; i++) {
            q = q * 6364136223846793005L + 1442695040888963407L; float x = w * .04f + w * .92f * ((q >>> 33) % 1000) / 1000f;
            q = q * 6364136223846793005L + 1442695040888963407L; float y = h * (.1f + .62f * ((q >>> 33) % 1000) / 1000f), r = .45f + .5f * ((q >>> 20) % 100) / 100f;
            if (hill ? y > crest(x, w, y1, yc) - 4 || Math.abs(x - hx) < bw && y > hy - wh - bw * .6f - 4 : y > h * .7f) continue;   // only in the sky
            if (got++ == 0) glow(cv, p, x, y, r * 4, r * 4, new int[]{0x2EF5F6FB, 0x00F5F6FB}, null, w, h);   // one a little brighter
            p.setColor((95 + (int) ((q >>> 40) % 130)) << 24 | 0xF5F6FB); cv.drawCircle(x, y, r, p);
        }
        if (!hill) return;
        if (lit && round) glow(cv, p, w / 2, crest(w / 2, w, y1, yc), w * .72f, h * .5f, new int[]{0xA6000000 | SOFT, 0x66000000 | GOLD, 0x1F000000 | AMBER, AMBER}, new float[]{0, .4f, .75f, 1}, w, h);   // a round one's middle is its button: the light rises from behind the hill
        else if (lit) glow(cv, p, hx + bw * .12f, wy, h * .95f, h * .82f, new int[]{0x8C000000 | SOFT, 0x47000000 | GOLD, 0x14000000 | AMBER, AMBER}, new float[]{0, .3f, .66f, 1}, w, h);   // the window's light on the sky
        Path g = new Path(); g.moveTo(0, h + 1); g.lineTo(0, y1); g.quadTo(w / 2, yc, w, y1); g.lineTo(w, h + 1); g.close();
        Path house = new Path(); house.moveTo(hx - bw / 2, hy + 2); house.lineTo(hx - bw / 2, hy - wh); house.lineTo(hx, hy - wh - bw * .5f); house.lineTo(hx + bw / 2, hy - wh); house.lineTo(hx + bw / 2, hy + 2); house.close();
        p.setColor(ok(.15f, .03f, 250)); cv.drawPath(g, p); if (!round) cv.drawPath(house, p);
        p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(1); Path top = new Path(); top.moveTo(0, y1); top.quadTo(w / 2, yc, w, y1);   // the thin white line, warm near the light
        float sp = round ? w * .5f : h * 1.6f; p.setColor(0xFF000000); if (lit) p.setShader(new LinearGradient(hx - sp, 0, hx + sp, 0, new int[]{0x38FFFFFF, 0xD9000000 | SOFT, 0x38FFFFFF}, null, Shader.TileMode.CLAMP)); else p.setColor(0x38FFFFFF);
        cv.drawPath(top, p); p.setShader(null); p.setStyle(Paint.Style.FILL);
        if (round) return;
        p.setColor(lit ? 0xFF000000 | SOFT : ok(.22f, .03f, 250)); cv.drawRect(hx + bw * .12f - ws / 2, wy - ws / 2, hx + bw * .12f + ws / 2, wy + ws / 2, p);   // the window
        if (lit) glow(cv, p, hx + bw * .12f, wy, ws * 2.6f, ws * 2.6f, new int[]{0x99000000 | SOFT, SOFT}, null, w, h);
    }
    private static float crest(float x, float w, float y1, float yc) { float t = x / w; return y1 * (1 - t) * (1 - t) + 2 * t * (1 - t) * yc + t * t * y1; }   // the hill's height at x (Hill.hill)

    /** Slats (3.2): each catches light along its top and falls into shade below; with mail, a lamp shows between them. A whole number of them,
     *  so the frame never cuts one short. */
    private static void slats(Canvas cv, Paint p, float w, float h, boolean lit) {
        p.setColor(0xFF000000);
        if (lit) {
            RadialGradient g = new RadialGradient(0, 0, 1, new int[]{0xFFFFF0CC, 0xFFFFCB6B, 0xFFD58A35, 0xFF5A3A1C}, new float[]{0, .32f, .62f, 1}, Shader.TileMode.CLAMP);
            Matrix m = new Matrix(); m.setScale(w * .64f, h * 1.6f); m.postTranslate(w * .46f, h * .56f); g.setLocalMatrix(m); p.setShader(g);
        } else p.setShader(new LinearGradient(0, 0, w, 0, 0xFF15233C, 0xFF0B1528, Shader.TileMode.CLAMP));
        cv.drawRect(0, 0, w, h, p);
        int n = Math.max(3, Math.round(h / STEP)); float step = h / n, thick = step * SLAT / STEP; int[] col = {ok(.43f, .045f), ok(.35f, .043f), ok(.27f, .04f), ok(.23f, .036f)};
        for (int i = 0; i < n; i++) {
            float y = i * step;
            p.setShader(new LinearGradient(0, y, 0, y + thick, col, new float[]{.09f, .55f, .86f, 1}, Shader.TileMode.CLAMP)); cv.drawRect(0, y, w, y + thick, p);
            p.setShader(null); p.setColor(ok(.56f, .04f)); cv.drawRect(0, y, w, y + 1, p);
        }
        float sh = Math.min(18, h * .3f);   // shade at the top and the bottom, so it sits inside its frame
        p.setShader(new LinearGradient(0, 0, 0, sh, 0x47000000, 0x00000000, Shader.TileMode.CLAMP)); cv.drawRect(0, 0, w, sh, p);
        p.setShader(new LinearGradient(0, h - sh, 0, h, 0x00000000, 0x38000000, Shader.TileMode.CLAMP)); cv.drawRect(0, h - sh, w, h, p); p.setShader(null);
    }

    // ---------- HOW THEY'RE MADE ----------

    /** An oval of light (or frost), from its middle out: `col` at `pos` (null: evenly). */
    private static void glow(Canvas cv, Paint p, float cx, float cy, float rx, float ry, int[] col, float[] pos, float w, float h) {
        RadialGradient g = new RadialGradient(0, 0, 1, col, pos, Shader.TileMode.CLAMP); Matrix m = new Matrix(); m.setScale(Math.max(.5f, rx), Math.max(.5f, ry)); m.postTranslate(cx, cy); g.setLocalMatrix(m);
        fill(cv, p, g, 0, 0, w, h);
    }
    /** A shader over a box. The paint is made opaque first: Android dims a shader by the paint's own alpha, left from whatever came before. */
    private static void fill(Canvas cv, Paint p, Shader g, float l, float t, float r, float b) { p.setColor(0xFF000000); p.setShader(g); cv.drawRect(l, t, r, b, p); p.setShader(null); }
    /** A painting from the app, an eighth of its size (frost needs only its light). */
    private static Bitmap small(Context c, String name) {
        BitmapFactory.Options o = new BitmapFactory.Options(); o.inSampleSize = 8;
        try (InputStream in = c.getAssets().open(name + ".webp")) { return BitmapFactory.decodeStream(in, null, o); } catch (IOException | RuntimeException | OutOfMemoryError e) { return null; }
    }
    /** A box blur, across and then down, `r` points each way; twice is nearly a Gaussian. */
    private static void blur(int[] px, int w, int h, int r) {
        int[] t = new int[px.length];
        for (int pass = 0; pass < 2; pass++) {
            boolean across = pass == 0; int[] from = across ? px : t, to = across ? t : px; int n = across ? w : h, lines = across ? h : w;
            for (int L = 0; L < lines; L++) for (int i = 0; i < n; i++) {
                int R = 0, G = 0, B = 0, k = 0;
                for (int j = i - r; j <= i + r; j++) { int v = from[across ? L * w + Math.max(0, Math.min(n - 1, j)) : Math.max(0, Math.min(n - 1, j)) * w + L]; R += v >> 16 & 255; G += v >> 8 & 255; B += v & 255; k++; }
                to[across ? L * w + i : i * w + L] = 0xFF000000 | R / k << 16 | G / k << 8 | B / k;
            }
        }
    }
    /** Darkened and cooled: each point's light, said in the widget's blue, with a little of its own color left (a sunset stays a sunset, quietly).
     *  Lit, the same light said in the lamp's amber instead. */
    private static void tone(int[] px, boolean lit) {
        for (int i = 0; i < px.length; i++) {
            int v = px[i], r = v >> 16 & 255, g = v >> 8 & 255, b = v & 255; float y = (.2126f * r + .7152f * g + .0722f * b) / 255f;
            int k = lit ? ok(.31f + .1f * y, .095f, 62) : ok(.205f + .17f * y, .046f, 246);
            px[i] = 0xFF000000 | to(k >> 16 & 255, r * .52f) << 16 | to(k >> 8 & 255, g * .52f) << 8 | to(k & 255, b * .52f);
        }
    }
    private static int to(int a, float b) { return Math.round(a * .8f + b * .2f); }
    /** A fine grain, the same every time, so frost reads as glass and not as a blurry photo (and dark gradients never band). Only where there's picture. */
    private static void grain(Bitmap b, int amp) {
        int W = b.getWidth(), H = b.getHeight(); int[] px = new int[W * H]; b.getPixels(px, 0, W, 0, 0, W, H);
        for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
            int i = y * W + x, v = px[i], a = v >>> 24; if (a == 0) continue;
            int q = x * 73856093 ^ y * 19349663; q = (q ^ q >>> 13) * 1274126177; int n = ((q >>> 24) - 128) * amp / 128;
            px[i] = a << 24 | c8((v >> 16 & 255) + n) << 16 | c8((v >> 8 & 255) + n) << 8 | c8((v & 255) + n);
        }
        b.setPixels(px, 0, W, 0, 0, W, H);
    }
    private static int c8(int v) { return Math.max(0, Math.min(255, v)); }

    /** A color said the way app.css says it, oklch(l c 240), as Android wants it. */
    private static int ok(float l, float c) { return ok(l, c, HUE); }
    private static int ok(float l, float c, float hue) {
        double a = c * Math.cos(Math.toRadians(hue)), b = c * Math.sin(Math.toRadians(hue));
        double L = Math.pow(l + .3963377774 * a + .2158037573 * b, 3), M = Math.pow(l - .1055613458 * a - .0638541728 * b, 3), S = Math.pow(l - .0894841775 * a - 1.2914855480 * b, 3);
        return 0xFF000000 | to8(4.0767416621 * L - 3.3077115913 * M + .2309699292 * S) << 16 | to8(-1.2684380046 * L + 2.6097574011 * M - .3413193965 * S) << 8 | to8(-.0041960863 * L - .7034186147 * M + 1.7076147010 * S);
    }
    private static int to8(double v) { v = Math.max(0, Math.min(1, v)); return (int) Math.round(255 * (v <= .0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - .055)); }
}
