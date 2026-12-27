package app.blackmoor.familyevents;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.drawable.Icon;
import android.net.Uri;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * The app's nudges (1.12): the next week's, worked out by the app (quiet hours and two a day at most are its rules), set here with
 * AlarmManager (inexact; 3.3: "Time to leave" exact when Android allows it, see exact()) and posted on the "Plans" channel. "Keep it empty" on an open-weekend nudge
 * marks a rest weekend without opening the app; the app takes it the next time it opens. 3.1: each kind has a switch in Settings, and what's
 * off, paused or in the quiet hours is never handed over. 3.3: one whose alarm comes late, into the quiet hours, waits for them to end
 * (only "Time to leave" comes in them), and "How was it?" comes silently once two have come that day.
 */
public class Nudge extends BroadcastReceiver {
    static final String FIRE = "app.blackmoor.familyevents.NUDGE", REST = "app.blackmoor.familyevents.REST", RATE = "app.blackmoor.familyevents.RATE", CHANNEL = "plans";
    private static final int MAX = 8, HELD = 99;   // HELD: the alarm of one waiting for the quiet hours to end
    private static final long LATE = 3 * 3_600_000L;   // the most one comes late
    private static final java.time.ZoneId LEX = java.time.ZoneId.of("America/New_York");

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("nudges", Context.MODE_PRIVATE); }

    /** The next week's nudges, from the app: [{k, at, title, text, page, rest?}]. Each call replaces the ones set before. */
    static void set(Context c, String json) {
        JSONArray a;
        try { a = new JSONArray(json); } catch (JSONException e) { return; }
        prefs(c).edit().putString("list", a.toString()).apply();
        AlarmManager am = c.getSystemService(AlarmManager.class);
        if (am == null) return;
        for (int i = 0; i < MAX; i++) {
            JSONObject n = a.optJSONObject(i);
            PendingIntent pi = PendingIntent.getBroadcast(c, 100 + i, new Intent(c, Nudge.class).setAction(FIRE).putExtra("k", n == null ? "" : n.optString("k")), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            if (n == null || n.optLong("at") <= System.currentTimeMillis()) am.cancel(pi);
            else if (n.optString("k").startsWith("ol")) exact(am, n.optLong("at"), pi);   // 3.3: "Time to leave" (its key: "ol", the plan, the minute) on the minute
            else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, n.optLong("at"), pi);
        }
        PendingIntent held = PendingIntent.getBroadcast(c, HELD, new Intent(c, Nudge.class).setAction(FIRE), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_NO_CREATE);
        if (held != null) am.cancel(held);   // 3.3: one waiting for the quiet hours goes too: the app's new list is the word (it never hands one over again once its time has passed)
    }

    /** 3.3: an alarm for what mustn't come late ("Time to leave", the countdown, the checks for leaving): exact when Android lets the app
     *  (always before Android 12; from 13 by USE_EXACT_ALARM; on 12 while the "Alarms and reminders" switch is on), else as before:
     *  inexact, which a sleeping phone can put off by up to about an hour */
    static void exact(AlarmManager am, long at, PendingIntent pi) {
        if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) {
            try { am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi); return; }
            catch (SecurityException ignored) { }   // the switch turned off in between
        }
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
    }

    /** 2.13.1: after the phone restarts (Restart.java): the ones kept go back in. A morning brief that came due while the phone was off, or
     *  restarted and not unlocked yet, comes now instead (up to 3 hours late, as any of them), once. */
    static void again(Context c) {
        String list = prefs(c).getString("list", "[]"), had = prefs(c).getString("brief", "");
        set(c, list);
        try {
            JSONArray a = new JSONArray(list);
            for (int i = 0; i < a.length(); i++) {
                JSONObject n = a.optJSONObject(i); String k = n == null ? "" : n.optString("k");
                if (k.startsWith("b") && n.optLong("at") <= System.currentTimeMillis() && !k.equals(had)) fire(c, k);
            }
        } catch (JSONException ignored) { }
    }

    /** "Keep it empty" from a notification: the Saturdays marked, for the app to take (then cleared). */
    static String takeRest(Context c) {
        String q = prefs(c).getString("rest", "[]");
        prefs(c).edit().remove("rest").apply();
        return q;
    }

    /** 1.13: "Loved it", "Fine" or "Not yet" from a notification (3.0's three answers): the answers, for the app to take (then cleared). */
    static String takeRates(Context c) {
        String q = prefs(c).getString("rates", "[]");
        prefs(c).edit().remove("rates").apply();
        return q;
    }

    static boolean allowed(Context c) {
        return Build.VERSION.SDK_INT < 33 || c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
    }

    @Override
    public void onReceive(Context c, Intent i) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (REST.equals(i.getAction())) {
            long sat = i.getLongExtra("sat", -1);
            if (sat > 0) {
                JSONArray q;
                try { q = new JSONArray(prefs(c).getString("rest", "[]")); } catch (JSONException e) { q = new JSONArray(); }
                q.put(sat);
                prefs(c).edit().putString("rest", q.toString()).apply();
            }
            if (nm != null) nm.cancel(i.getIntExtra("n", 0));
            return;
        }
        if (RATE.equals(i.getAction())) {
            String p = i.getStringExtra("p");
            if (p != null && p.length() <= 300) {
                try { JSONArray q = new JSONArray(prefs(c).getString("rates", "[]")); q.put(new JSONObject().put("p", p).put("v", i.getIntExtra("v", 0))); prefs(c).edit().putString("rates", q.toString()).apply(); } catch (JSONException ignored) { }
            }
            if (nm != null) nm.cancel(i.getIntExtra("n", 0));
            return;
        }
        if (FIRE.equals(i.getAction())) fire(c, i.getStringExtra("k"));
    }

    /** One that's due: posted once, if it's still wanted. 3.3: never in the quiet hours (its alarm can come late, into them): it waits for
     *  them to end, as the brief is planned, if it would still be on time then (3 hours late at most, as any); else it's dropped. Only
     *  "Time to leave", tied to a plan he made, comes in them. */
    private static void fire(Context c, String k) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (k == null || nm == null || !allowed(c)) return;
        JSONObject n = null;
        try {
            JSONArray a = new JSONArray(prefs(c).getString("list", "[]"));
            for (int j = 0; j < a.length() && n == null; j++) { JSONObject x = a.optJSONObject(j); if (x != null && x.optString("k").equals(k)) n = x; }
        } catch (JSONException e) { return; }
        if (n == null || Math.abs(System.currentTimeMillis() - n.optLong("at")) > LATE) return;   // taken back by the app, or long past
        if (k.equals(prefs(c).getString("last", ""))) return;   // once
        if (!k.startsWith("ol") && quietNow(c)) {
            long end = quietEnd(c);
            AlarmManager am = c.getSystemService(AlarmManager.class);
            if (am != null && end - n.optLong("at") <= LATE)
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, end, PendingIntent.getBroadcast(c, HELD, new Intent(c, Nudge.class).setAction(FIRE).putExtra("k", k), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
            return;
        }
        SharedPreferences.Editor e = prefs(c).edit().putString("last", k);
        if (k.startsWith("b")) e.putString("brief", k);   // 2.13.1: a restart later that day doesn't bring the brief again
        e.apply();
        post(c, nm, n, false);
    }

    /** 1.17: one notification now (he has left an outing: how was it?), on the same channel and terms. 3.1: not in the quiet hours: the app
     *  asks on its own page the next time it's opened. 3.3: when two have come today already, it comes silently (no sound, buzz or
     *  banner; Home asks too), so two a day stays the most that call for him. */
    static void show(Context c, JSONObject n) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm != null && allowed(c) && !quietNow(c)) post(c, nm, n, today(c) >= 2);
    }

    /** 3.3: how many came today (Lexington's day), from here: the nudges and "How was it?" */
    private static int today(Context c) { return prefs(c).getLong("day", -1) == java.time.LocalDate.now(LEX).toEpochDay() ? prefs(c).getInt("posted", 0) : 0; }

    /** 3.1: the quiet hours, from Settings: minutes of the day in Lexington, 9 PM to 8 AM until he moves them. The app keeps to them for
     *  everything it plans; this is for what comes by itself. */
    static void quiet(Context c, int from, int to) { prefs(c).edit().putInt("quietFrom", from).putInt("quietTo", to).apply(); }

    static boolean quietNow(Context c) {
        int a = prefs(c).getInt("quietFrom", 1260), b = prefs(c).getInt("quietTo", 480);
        java.time.LocalTime t = java.time.LocalTime.now(LEX);
        int m = t.getHour() * 60 + t.getMinute();
        return a > b ? m >= a || m < b : m >= a && m < b;
    }

    /** 3.3: when the quiet hours end next, on Lexington's clock */
    private static long quietEnd(Context c) {
        int b = Math.floorMod(prefs(c).getInt("quietTo", 480), 1440);
        java.time.ZonedDateTime now = java.time.ZonedDateTime.now(LEX), end = now.toLocalDate().atTime(b / 60, b % 60).atZone(LEX);
        if (!end.isAfter(now)) end = end.plusDays(1);
        return end.toInstant().toEpochMilli();
    }

    /** hush (3.3): no sound, buzz or banner, only a place in the notification shade. It's what Builder.setSilent does on Android 12 and up:
     *  one of a group that leaves the alerting to a summary it never has. */
    private static void post(Context c, NotificationManager nm, JSONObject n, boolean hush) {
        if (nm.getNotificationChannel(CHANNEL) == null) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, c.getString(R.string.nudge_channel), NotificationManager.IMPORTANCE_DEFAULT);
            ch.setDescription(c.getString(R.string.nudge_channel_desc));
            nm.createNotificationChannel(ch);
        }
        int id = n.optString("k").hashCode();
        String page = n.optString("page");
        Notification.Builder b = new Notification.Builder(c, CHANNEL)
                .setSmallIcon(R.drawable.wi_sunset).setColor(0xFF33469E)
                .setContentTitle(n.optString("title"))
                .setContentText(n.optString("text"))
                .setStyle(new Notification.BigTextStyle().bigText(n.optString("text")))
                .setAutoCancel(true)
                .setContentIntent(open(c, id, page));
        if (n.has("rest")) {
            b.addAction(new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.wi_calendar), "Plan it", open(c, id + 1, "weekend")).build());
            PendingIntent rest = PendingIntent.getBroadcast(c, id + 2, new Intent(c, Nudge.class).setAction(REST).putExtra("sat", n.optLong("rest")).putExtra("n", id), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            b.addAction(new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.wi_check), "Keep it empty", rest).build());
        }
        if (n.has("rate")) {   // 1.13: how was it? One tap, with the app closed
            String p = n.optString("rate");
            b.addAction(new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.wi_star), "Loved it", rate(c, id + 3, p, 2, id)).build());   // 3.0: three answers, as on the app's own page
            b.addAction(new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.wi_check), "Fine", rate(c, id + 4, p, 1, id)).build());
            b.addAction(new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.wi_calendar), "Not yet", rate(c, id + 5, p, 0, id)).build());
        }
        if (hush) b.setGroup("silent").setGroupAlertBehavior(Notification.GROUP_ALERT_SUMMARY);
        nm.notify(id, b.build());
        prefs(c).edit().putLong("day", java.time.LocalDate.now(LEX).toEpochDay()).putInt("posted", today(c) + 1).apply();   // 3.3: counted, for show()
    }

    private static PendingIntent rate(Context c, int code, String p, int v, int n) {
        return PendingIntent.getBroadcast(c, code, new Intent(c, Nudge.class).setAction(RATE).putExtra("p", p).putExtra("v", v).putExtra("n", n), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private static PendingIntent open(Context c, int code, String page) {
        Intent i = new Intent(c, MainActivity.class).setAction(EventsWidget.OPEN).setData(Uri.parse("fe-open://nudge/" + Uri.encode(page) + "/" + code)).putExtra("page", page).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, code, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }
}
