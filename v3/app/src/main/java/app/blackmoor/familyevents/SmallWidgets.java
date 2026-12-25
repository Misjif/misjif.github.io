package app.blackmoor.familyevents;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.os.SystemClock;
import android.text.format.DateFormat;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONObject;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.TextStyle;
import java.util.Locale;

/** 2.4: THE SMALL WIDGETS, beside the big one: a search bar (Find, with the map a tap away), Pick for me (one tap, Decide for the
 *  next open stretch), and Next up (the next plan and when to leave, with a live countdown on the day). They draw from the big
 *  widget's data (EventsWidget.model), so they need nothing of their own, and redraw with it. 3.0: the same dark page, ink and gold as the big one. */
final class SmallWidgets {
    private static final ZoneId ZONE = ZoneId.of("America/New_York");
    private static final long HOUR = 3_600_000L;

    private SmallWidgets() { }

    static void updateAll(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        for (int id : m.getAppWidgetIds(new ComponentName(c, Next.class))) next(c, m, id);
    }

    /** The search bar: the bar opens Find with the keyboard up; the round map button opens Find's map. */
    public static final class Search extends AppWidgetProvider {
        @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
            for (int id : ids) {
                RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_search);
                if (c.getResources().getConfiguration().fontScale > 1.15f) v.setTextViewText(R.id.stext, "Search events");   // big text: words that fit whole
                v.setOnClickPendingIntent(R.id.sbar, EventsWidget.openPage(c, "search"));
                v.setOnClickPendingIntent(R.id.smap, EventsWidget.openPage(c, "map"));
                m.updateAppWidget(id, v);
            }
        }
    }

    /** Pick for me: the same as the app icon's shortcut. */
    public static final class Pick extends AppWidgetProvider {
        @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
            for (int id : ids) {
                RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_pickme);
                if (c.getResources().getConfiguration().fontScale > 1.15f) v.setViewVisibility(R.id.psub, View.GONE);
                v.setOnClickPendingIntent(R.id.pbtn, EventsWidget.openPage(c, "pick"));
                m.updateAppWidget(id, v);
            }
        }
    }

    /** Next up: the next plan in the week (the model's "next"), or Pick for me when nothing is planned. */
    public static final class Next extends AppWidgetProvider {
        @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { for (int id : ids) next(c, m, id); }
    }

    static void next(Context c, AppWidgetManager m, int id) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_next);
        JSONObject model = EventsWidget.model(c), n = model == null ? null : model.optJSONObject("next");
        long now = System.currentTimeMillis(), today = LocalDate.now(ZONE).toEpochDay();
        if (n == null || n.optString("t").isEmpty()) {
            v.setTextViewText(R.id.ntitle, model == null ? "Open the app once" : "Nothing planned yet");
            v.setTextViewText(R.id.nwhen, model == null ? "To fill this in" : "The week is open");
            v.setViewVisibility(R.id.nleave, View.GONE);
            v.setViewVisibility(R.id.npick, model == null ? View.GONE : View.VISIBLE);
            v.setOnClickPendingIntent(R.id.nroot, model == null ? EventsWidget.openApp(c, "next", null, -1, null) : EventsWidget.openPage(c, "pick"));
            v.setContentDescription(R.id.nroot, "Next up: nothing planned yet. Opens Pick for me.");
            m.updateAppWidget(id, v);
            return;
        }
        long day = n.optLong("day"), at = n.optLong("at"), leave = n.optLong("leave");
        String title = n.optString("t"), where = n.optString("where");
        String when = (day == today ? "Today" : day == today + 1 ? "Tomorrow" : LocalDate.ofEpochDay(day).getDayOfWeek().getDisplayName(TextStyle.FULL, Locale.US))
                + (at > 0 ? " at " + time(c, at) : "") + (where.isEmpty() || title.contains(where) ? "" : ", " + where);
        v.setTextViewText(R.id.ntitle, title);
        v.setTextViewText(R.id.nwhen, when);
        v.setViewVisibility(R.id.npick, View.GONE);
        String say;
        if (day == today && leave > now && leave - now < 6 * HOUR) {   // the day of it: a countdown that runs by itself
            v.setViewVisibility(R.id.nleave, View.VISIBLE);
            v.setTextViewText(R.id.nleavet, "Leave in");
            v.setViewVisibility(R.id.ncount, View.VISIBLE);
            v.setChronometer(R.id.ncount, SystemClock.elapsedRealtime() + (leave - now), null, true);
            v.setChronometerCountDown(R.id.ncount, true);
            say = "Leave at " + time(c, leave);
        } else if (leave > now) {
            v.setViewVisibility(R.id.nleave, View.VISIBLE);
            v.setViewVisibility(R.id.ncount, View.GONE);
            v.setTextViewText(R.id.nleavet, "Leave at " + time(c, leave));
            say = "Leave at " + time(c, leave);
        } else if (day == today && leave > 0 && at > now) {
            v.setViewVisibility(R.id.nleave, View.VISIBLE);
            v.setViewVisibility(R.id.ncount, View.GONE);
            v.setTextViewText(R.id.nleavet, "Time to go");
            say = "Time to go";
        } else {
            v.setViewVisibility(R.id.nleave, View.GONE);
            say = "";
        }
        v.setOnClickPendingIntent(R.id.nroot, day == today ? EventsWidget.openPage(c, "outing") : EventsWidget.openApp(c, "next/" + day, null, day, null));
        v.setContentDescription(R.id.nroot, "Next up: " + title + ", " + when + (say.isEmpty() ? "" : ". " + say) + ". Opens it.");
        m.updateAppWidget(id, v);
    }

    private static String time(Context c, long ms) {
        ZonedDateTime z = Instant.ofEpochMilli(ms).atZone(ZONE);
        int h = z.getHour(), mi = z.getMinute();
        if (DateFormat.is24HourFormat(c)) return String.format(Locale.US, "%02d:%02d", h, mi);
        return (h % 12 == 0 ? 12 : h % 12) + (mi == 0 ? "" : String.format(Locale.US, ":%02d", mi)) + (h < 12 ? " AM" : " PM");
    }
}
