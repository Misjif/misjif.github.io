package app.blackmoor.repairhq;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * The jobs that the Home screen widget "Fix of the Day" goes through: 23 easy repairs of about half an hour and
 * 26 easy upkeep jobs, each with the short name, tip and colors that the Claude widget of the same name shows.
 * They come from res/raw/fix_catalog.json, which tools/widget-catalog.mjs writes from that widget's own lists.
 */
final class WidgetBook {
    /** An easy repair: its part of the house (cat), where it comes from (the inspection report or a chat), how long, what it costs. */
    static final class Fix {
        final String id, cat, from, name, tag, room, time, cost, tip;
        final boolean out;   // outdoors: it wants a dry day above 40°F

        Fix(JSONObject o) {
            id = o.optString("id"); cat = o.optString("cat"); from = o.optString("from"); name = o.optString("name"); tag = o.optString("tag");
            room = o.optString("room"); time = o.optString("time"); cost = o.optString("cost"); tip = o.optString("tip"); out = o.optBoolean("out");
        }
    }

    /** An easy upkeep job: how often (cad), the days between two rounds, and the months it belongs to (0 = January; none: all year). */
    static final class Up {
        final String id, cad, name, tag, time, mini;   // mini: a name for the narrowest widget, where a long word cannot fit
        final int every;
        final int[] months;
        final boolean out;

        Up(JSONObject o) {
            id = o.optString("id"); cad = o.optString("cad"); name = o.optString("name"); tag = o.optString("tag"); time = o.optString("time");
            mini = o.optString("mini"); every = o.optInt("int", 30); out = o.optBoolean("out");
            JSONArray a = o.optJSONArray("at");
            months = new int[a == null ? 0 : a.length()];
            for (int i = 0; i < months.length; i++) months[i] = a.optInt(i, 0);
        }

        boolean inSeason(int month) {   // its own months, and the month after each, so a job isn't gone the day its month ends
            if (months.length == 0) return true;
            for (int m : months) if (m == month || (m + 1) % 12 == month) return true;
            return false;
        }
    }

    /** A part of the house keeps the app's hue: a light box by day, a deep one by night. Each color is {day, night}. */
    static final class Tone {
        final String name, brief;
        final int[] box, ink, soft, band, onBand;

        Tone(JSONObject o) throws JSONException {
            name = o.optString("name"); brief = o.optString("short");
            box = pair(o, "box"); ink = pair(o, "ink"); soft = pair(o, "soft"); band = pair(o, "band"); onBand = pair(o, "onBand");
        }

        private static int[] pair(JSONObject o, String k) throws JSONException {
            JSONArray a = o.getJSONArray(k);
            return new int[]{rgb(a.getString(0)), rgb(a.getString(1))};
        }
    }

    final List<Fix> fixes;
    final List<Up> ups;
    final Map<String, Tone> tones;
    final Map<String, String> cadence;   // um: Monthly …

    WidgetBook(String json) throws JSONException {
        JSONObject o = new JSONObject(json);
        List<Fix> f = new ArrayList<>();
        JSONArray a = o.getJSONArray("fix");
        for (int i = 0; i < a.length(); i++) f.add(new Fix(a.getJSONObject(i)));
        List<Up> u = new ArrayList<>();
        JSONArray b = o.getJSONArray("up");
        for (int i = 0; i < b.length(); i++) u.add(new Up(b.getJSONObject(i)));
        Map<String, Tone> t = new HashMap<>();
        JSONObject c = o.getJSONObject("cat");
        for (java.util.Iterator<String> k = c.keys(); k.hasNext(); ) { String n = k.next(); t.put(n, new Tone(c.getJSONObject(n))); }
        Map<String, String> d = new HashMap<>();
        JSONObject e = o.getJSONObject("cad");
        for (java.util.Iterator<String> k = e.keys(); k.hasNext(); ) { String n = k.next(); d.put(n, e.optString(n)); }
        if (f.isEmpty() || u.isEmpty()) throw new JSONException("no jobs");
        for (Fix x : f) if (!t.containsKey(x.cat)) throw new JSONException("no colors for " + x.cat);
        fixes = Collections.unmodifiableList(f); ups = Collections.unmodifiableList(u); tones = t; cadence = d;
    }

    Fix fix(String id) { for (Fix x : fixes) if (x.id.equals(id)) return x; return null; }
    Up up(String id) { for (Up x : ups) if (x.id.equals(id)) return x; return null; }
    Tone tone(Fix x) { return tones.get(x.cat); }

    static int rgb(String hex) {
        if (hex == null || !hex.matches("#[0-9A-Fa-f]{6}")) throw new IllegalArgumentException("not a color: " + hex);
        return 0xFF000000 | Integer.parseInt(hex.substring(1), 16);
    }
}
