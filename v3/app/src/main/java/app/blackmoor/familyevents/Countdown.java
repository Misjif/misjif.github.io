package app.blackmoor.familyevents;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.drawable.Icon;
import android.net.Uri;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * 2.2: the countdown to leaving, on the lock screen. From an hour before leaving on an outing's day: a quiet notification that counts
 * down by itself (the phone's own timer), with the next step. On Android 16 it asks to be a Live Update, with the steps on its progress
 * bar. "10 min late" moves it all (the app takes the move the next time it opens); "Directions" opens his directions app (2.13.1: his pick in
 * Settings, Your apps, as everywhere else; before, always Google Maps). It goes away after the start.
 * The app sets it (or clears it, once he's left) each time it works the day out: {id, title, leave, start, where, steps: [{at, w}]}.
 */
public class Countdown extends BroadcastReceiver {
    static final String SHOW = "app.blackmoor.familyevents.COUNTDOWN", LATE = "app.blackmoor.familyevents.LATE", CHANNEL = "leave";
    private static final int ID = 4242, WINDOW = 60 * 60_000;
    private static final ZoneId LEX = ZoneId.of("America/New_York");   // the app's times are Lexington's, wherever the phone is
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("countdown", Context.MODE_PRIVATE); }

    static void set(Context c, String json) {
        JSONObject o = null;
        try { if (json != null && !"null".equals(json)) o = new JSONObject(json); } catch (JSONException ignored) { }
        if (o != null && prefs(c).getString("late:" + o.optString("id"), null) != null) {   // a "10 min late" the app hasn't taken yet still counts
            try { o = shift(o, prefs(c).getInt("lateby:" + o.optString("id"), 0)); } catch (JSONException ignored) { }
        }
        prefs(c).edit().putString("now", o == null ? "" : o.toString()).apply();
        schedule(c, o);
    }

    private static JSONObject kept(Context c) {
        try { String j = prefs(c).getString("now", ""); return j.isEmpty() ? null : new JSONObject(j); } catch (JSONException e) { return null; }
    }

    /** 2.13.1: the countdown kept goes back on: after the phone restarts (its alarm is gone then), or when his directions app changes. */
    static void again(Context c) { schedule(c, kept(c)); }

    private static void schedule(Context c, JSONObject o) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        PendingIntent pi = PendingIntent.getBroadcast(c, ID, new Intent(c, Countdown.class).setAction(SHOW), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        long now = System.currentTimeMillis();
        if (o == null || now > o.optLong("start") + 15 * 60_000L) { if (am != null) am.cancel(pi); if (nm != null) nm.cancel(ID); return; }
        long from = o.optLong("leave") - WINDOW;
        if (now >= from) post(c, o);
        else if (nm != null) nm.cancel(ID);
        // again in 5 minutes (the bar and the next step move on), or when the hour before leaving begins. 3.3: exact when Android lets
        // the app (Nudge.exact); inexact, a sleeping phone could bring it up to an hour late
        if (am != null) Nudge.exact(am, now >= from ? now + 5 * 60_000L : from, pi);
    }

    /** "10 min late" from the notification, with the app closed: the times move here at once; the app takes the minutes when it opens */
    static String takeLate(Context c) {
        SharedPreferences p = prefs(c); JSONArray q = new JSONArray();
        for (String k : p.getAll().keySet()) if (k.startsWith("lateby:")) { try { q.put(new JSONObject().put("p", k.substring(7)).put("m", p.getInt(k, 0))); } catch (JSONException ignored) { } }
        SharedPreferences.Editor e = p.edit(); for (String k : p.getAll().keySet()) if (k.startsWith("late")) e.remove(k); e.apply();
        return q.toString();
    }

    private static JSONObject shift(JSONObject o, int m) throws JSONException {
        if (m == 0) return o;
        JSONObject n = new JSONObject(o.toString()); long d = m * 60_000L;
        n.put("leave", o.optLong("leave") + d); if (o.optBoolean("moves")) n.put("start", o.optLong("start") + d);
        JSONArray s = o.optJSONArray("steps"), t = new JSONArray();
        for (int i = 0; s != null && i < s.length(); i++) { JSONObject x = s.optJSONObject(i); if (x != null) t.put(new JSONObject(x.toString()).put("at", x.optLong("at") + d)); }
        return n.put("steps", t);
    }

    @Override public void onReceive(Context c, Intent i) {
        JSONObject o = kept(c);
        if (LATE.equals(i.getAction()) && o != null) {
            String id = o.optString("id");
            try { o = shift(o, 10); } catch (JSONException e) { return; }
            int by = prefs(c).getInt("lateby:" + id, 0) + 10;
            prefs(c).edit().putString("now", o.toString()).putString("late:" + id, "1").putInt("lateby:" + id, by).apply();
        }
        schedule(c, o);
    }

    private static String hm(Context c, long ms) { return DateTimeFormatter.ofPattern(EventsWidget.h24(c) ? "HH:mm" : "h:mm a", Locale.US).format(Instant.ofEpochMilli(ms).atZone(LEX)); }

    private static void post(Context c, JSONObject o) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null || !Nudge.allowed(c)) return;
        if (nm.getNotificationChannel(CHANNEL) == null) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, c.getString(R.string.leave_channel), NotificationManager.IMPORTANCE_DEFAULT);
            ch.setDescription(c.getString(R.string.leave_channel_desc)); ch.setSound(null, null); ch.enableVibration(false);
            nm.createNotificationChannel(ch);
        }
        long now = System.currentTimeMillis(), leave = o.optLong("leave"), start = o.optLong("start");
        boolean before = now < leave;
        String next = "";
        JSONArray steps = o.optJSONArray("steps");
        for (int i = 0; steps != null && i < steps.length(); i++) { JSONObject s = steps.optJSONObject(i); if (s != null && s.optLong("at") + 5 * 60_000L > now) { next = "At " + hm(c, s.optLong("at")) + ": " + s.optString("w"); break; } }
        String text = o.optString("title") + ", there by " + hm(c, start) + "." + (next.isEmpty() || !before ? "" : "\n" + next + ".");
        Notification.Builder b = new Notification.Builder(c, CHANNEL)
                .setSmallIcon(R.drawable.wi_car).setColor(0xFF33469E)
                .setContentTitle(before ? "Leave at " + hm(c, leave) : "Time to leave")
                .setContentText(text.replace("\n", " "))
                .setStyle(new Notification.BigTextStyle().bigText(text))
                .setOngoing(true).setOnlyAlertOnce(true).setShowWhen(true)
                .setCategory(Notification.CATEGORY_EVENT)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setTimeoutAfter(Math.max(60_000L, start + 15 * 60_000L - now))
                .setContentIntent(PendingIntent.getActivity(c, ID, new Intent(c, MainActivity.class).setAction(EventsWidget.OPEN).setData(Uri.parse("fe-open://countdown/outing")).putExtra("page", "outing").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        if (before) b.setUsesChronometer(true).setChronometerCountDown(true).setWhen(leave);
        else b.setWhen(start);
        String where = o.optString("where");
        if (!where.isEmpty()) {
            Intent to = Nav.intent(c, where, 0, 0, false, null);   // 2.13.1: Waze for him
            if (to == null) to = new Intent(Intent.ACTION_VIEW, Uri.parse("https://www.google.com/maps/dir/?api=1&destination=" + Uri.encode(where))).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);   // no pick: Google Maps, as in the app
            b.addAction(new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.wi_car), "Directions",
                    PendingIntent.getActivity(c, ID + 1, to, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT)).build());
        }
        if (before) b.addAction(new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.wi_refresh), "10 min late",
                PendingIntent.getBroadcast(c, ID + 2, new Intent(c, Countdown.class).setAction(LATE), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT)).build());
        if (Build.VERSION.SDK_INT >= 36) live(b, o, now, before, leave, steps);
        try { nm.notify(ID, b.build()); } catch (RuntimeException ignored) { }
    }

    /** Android 16: a Live Update (a promoted notification, at the top of the lock screen and as a chip in the status bar), with the
     *  hour before leaving as its bar and each step as a point on it */
    @android.annotation.TargetApi(36)
    private static void live(Notification.Builder b, JSONObject o, long now, boolean before, long leave, JSONArray steps) {
        int total = 60, done = (int) Math.max(0, Math.min(total, total - (leave - now) / 60_000L));
        List<Notification.ProgressStyle.Point> pts = new ArrayList<>();
        for (int i = 0; steps != null && i < steps.length(); i++) { JSONObject s = steps.optJSONObject(i); if (s == null) continue; int at = (int) (total - (leave - s.optLong("at")) / 60_000L); if (at > 0 && at < total) pts.add(new Notification.ProgressStyle.Point(at).setColor(0xFFFFC75A)); }
        List<Notification.ProgressStyle.Segment> seg = new ArrayList<>(); seg.add(new Notification.ProgressStyle.Segment(total).setColor(0xFF33469E));
        b.setStyle(new Notification.ProgressStyle().setProgressSegments(seg).setProgressPoints(pts).setProgress(before ? done : total).setStyledByProgress(true));
        android.os.Bundle x = new android.os.Bundle(); x.putBoolean("android.requestPromotedOngoing", true); b.addExtras(x);   // the request (Builder.setRequestPromotedOngoing came in API 36.1; this extra is what it sets)
        if (before) { long m = Math.max(0, (leave - now + 59_999) / 60_000L); b.setShortCriticalText(m >= 60 ? (m / 60) + "h" + (m % 60 > 0 ? " " + (m % 60) + "m" : "") : m + "m"); }
        else b.setShortCriticalText("Go");
    }
}
