package app.blackmoor.familyevents;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.provider.AlarmClock;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;

/** 2.4: WHAT EACH SPOT ON THE WIDGET OPENS, his pick (Settings, The widget): the date, the time and the weather. "" is the usual
 *  (Nori or Google Calendar; the Clock's alarms; Pixel Weather), "app" is this app, "timer" the Clock's timers (3.3, the time only),
 *  anything else is an app's package. An app he picked and later removed falls back to the usual. The list he picks from is the
 *  phone's own launcher apps. */
final class Taps {
    static final String[] SPOTS = { "date", "clock", "wx", "gps", "mail", "tix" };   // 2.12: directions, the widget's email, ticket apps
    private static final Pattern PKG = Pattern.compile("[A-Za-z0-9_]+(\\.[A-Za-z0-9_]+)+");
    static final String TIMER = "timer";
    // the kind of app that fits each spot, by its name on the phone (so a calendar or weather app needn't be known ahead)
    private static final Pattern[] FITS = {
            Pattern.compile("calendar|cozi|skylight|nori|timetree|familywall|outlook|planner|agenda", Pattern.CASE_INSENSITIVE),
            Pattern.compile("clock|alarm|timer", Pattern.CASE_INSENSITIVE),
            Pattern.compile("weather|radar|forecast|accuweather|weatherbug|wunderground|storm", Pattern.CASE_INSENSITIVE),
            Pattern.compile("maps|waze|navigat|gps|osmand|sygic|magic earth|here we go|organic maps|copilot", Pattern.CASE_INSENSITIVE),
            Pattern.compile("mail|outlook|inbox|proton|yahoo|aol|spark|blue ?mail|thunderbird|k-9|fastmail|hey", Pattern.CASE_INSENSITIVE),
            Pattern.compile("ticket|wallet|seat|stubhub|eventbrite|axs|fandango|dice|tixr|etix|ballpark|live ?nation|resy|opentable|tock|universe|showclix|ludus|vivid|gametime|amc|regal|cinemark|disney|parkmobile|paybyphone|spothero|parkwhiz", Pattern.CASE_INSENSITIVE) };

    private Taps() { }

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("taps", Context.MODE_PRIVATE); }

    static String get(Context c, String spot) { return prefs(c).getString(spot, ""); }

    static boolean set(Context c, String spot, String pick) {
        if (index(spot) < 0 || pick == null || !(pick.isEmpty() || "app".equals(pick) || TIMER.equals(pick) && "clock".equals(spot) || PKG.matcher(pick).matches() && (launchable(c, pick) || "mail".equals(spot) && installed(c, pick)))) return false;
        boolean changed = !pick.equals(get(c, spot));
        prefs(c).edit().putString(spot, pick).apply();
        if ("mail".equals(spot) && changed) MailListener.restart(c);   // 2.12: another email app: its emails, not the last one's
        if ("gps".equals(spot) && changed) Countdown.again(c);   // 2.13.1: a countdown that's showing opens the new one
        EventsWidget.updateAll(c);
        return true;
    }

    /** What he picked for a spot, as something to tap; null for the usual. */
    static PendingIntent picked(Context c, String spot, int code) {
        String p = get(c, spot);
        if (p.isEmpty()) return null;
        if ("app".equals(p)) return null;   // the widget's own fallback opens the app
        if (TIMER.equals(p)) return "clock".equals(spot) ? PendingIntent.getActivity(c, code, new Intent(AlarmClock.ACTION_SHOW_TIMERS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT) : null;
        Intent i = c.getPackageManager().getLaunchIntentForPackage(p);
        if (i == null) return null;
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, code, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    /** The name of what a spot opens, for TalkBack and Settings; null for the usual. */
    static String label(Context c, String spot) {
        String p = get(c, spot);
        if (p.isEmpty()) return null;
        if ("app".equals(p)) return c.getString(R.string.name);
        if (TIMER.equals(p)) return "Timer";
        return nameOf(c, p);
    }

    /** Every launcher app, the ones that fit the spot first: [{p, n, fit}]. */
    static String apps(Context c, String spot) {
        int k = index(spot);
        PackageManager pm = c.getPackageManager();
        Set<String> fit = new HashSet<>();
        if (k == 0) for (ResolveInfo r : pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_APP_CALENDAR), 0)) fit.add(r.activityInfo.packageName);
        if (k == 1) for (ResolveInfo r : pm.queryIntentActivities(new Intent(AlarmClock.ACTION_SHOW_ALARMS), 0)) fit.add(r.activityInfo.packageName);
        if (k == 3) for (ResolveInfo r : pm.queryIntentActivities(new Intent(Intent.ACTION_VIEW, android.net.Uri.parse("geo:0,0?q=Lexington")), 0)) fit.add(r.activityInfo.packageName);
        if (k == 4) for (ResolveInfo r : pm.queryIntentActivities(new Intent(Intent.ACTION_SENDTO, android.net.Uri.parse("mailto:")), 0)) fit.add(r.activityInfo.packageName);
        List<JSONObject> top = new ArrayList<>(), rest = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        for (ResolveInfo r : pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)) {
            String p = r.activityInfo.packageName;
            if (p.equals(c.getPackageName()) || !seen.add(p)) continue;
            String n = String.valueOf(r.loadLabel(pm)).trim();
            boolean f = fit.contains(p) || k >= 0 && FITS[k].matcher(n).find();
            try { (f ? top : rest).add(new JSONObject().put("p", p).put("n", n).put("fit", f)); } catch (JSONException e) { /* skip it */ }
        }
        java.util.Comparator<JSONObject> byName = (a, b) -> a.optString("n").compareToIgnoreCase(b.optString("n"));
        top.sort(byName); rest.sort(byName);
        JSONArray out = new JSONArray();
        for (JSONObject o : top) out.put(o);
        for (JSONObject o : rest) out.put(o);
        return out.toString();
    }

    /** The picks with their names: {date: {p, n}, ...}. */
    static String all(Context c) {
        JSONObject o = new JSONObject();
        try { for (String s : SPOTS) { String p = get(c, s); o.put(s, new JSONObject().put("p", p).put("n", p.isEmpty() ? "" : String.valueOf(label(c, s)))); } }
        catch (JSONException e) { return "{}"; }
        return o.toString();
    }

    /** An app's icon as a small PNG, for Settings' list (only apps the phone can launch). */
    static byte[] icon(Context c, String p) {
        if (p == null || !PKG.matcher(p).matches() || !launchable(c, p)) return null;
        try {
            Drawable d = c.getPackageManager().getApplicationIcon(p);
            Bitmap b = Bitmap.createBitmap(96, 96, Bitmap.Config.ARGB_8888);
            d.setBounds(0, 0, 96, 96); d.draw(new Canvas(b));
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            b.compress(Bitmap.CompressFormat.PNG, 100, out);
            return out.toByteArray();
        } catch (PackageManager.NameNotFoundException | RuntimeException e) { return null; }
    }

    private static boolean launchable(Context c, String p) { return c.getPackageManager().getLaunchIntentForPackage(p) != null; }
    private static boolean installed(Context c, String p) { try { c.getPackageManager().getPackageInfo(p, 0); return true; } catch (PackageManager.NameNotFoundException e) { return false; } }

    private static String nameOf(Context c, String p) {
        try { PackageManager pm = c.getPackageManager(); ApplicationInfo a = pm.getApplicationInfo(p, 0); return String.valueOf(pm.getApplicationLabel(a)); }
        catch (PackageManager.NameNotFoundException e) { return p.substring(p.lastIndexOf('.') + 1); }
    }

    private static int index(String spot) { for (int i = 0; i < SPOTS.length; i++) if (SPOTS[i].equals(spot)) return i; return -1; }

}
