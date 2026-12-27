package app.blackmoor.familyevents;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.ArrayMap;
import android.util.Log;
import android.util.SizeF;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONObject;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.Locale;
import java.util.Map;

/** 2.4: THE SMALL WIDGETS, beside the big one: a search bar (Find, with the map a tap away), Pick for me (one tap, Decide for the
 *  next open stretch), and Next up (the next plan and when to leave, with a live countdown on the day). They draw from the big
 *  widget's data (EventsWidget.model), so they need nothing of their own, and redraw with it. 3.0: the same dark page, ink and gold as the big one.
 *  3.3: two more, pieces of the big one on their own (Designs draws them): the shutter over the emails, and the five buttons. And any of them
 *  keeps the refresh in the background going, as the big one does, until the last of the app's widgets is gone. */
final class SmallWidgets {
    private static final ZoneId ZONE = ZoneId.of("America/New_York");
    private static final long HOUR = 3_600_000L;

    private SmallWidgets() { }

    static void updateAll(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        for (int id : m.getAppWidgetIds(new ComponentName(c, Next.class))) next(c, m, id);
        for (int id : m.getAppWidgetIds(new ComponentName(c, Shut.class))) own(c, m, id, true);
        for (int id : m.getAppWidgetIds(new ComponentName(c, Five.class))) own(c, m, id, false);
    }

    /** 3.3: whether any of the app's widgets, of any kind, is on the Home screen. */
    static boolean any(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        for (Class<?> k : new Class<?>[]{EventsWidget.class, Next.class, Search.class, Pick.class, Shut.class, Five.class}) if (m.getAppWidgetIds(new ComponentName(c, k)).length > 0) return true;
        return false;
    }

    /** 3.3: what each small one does besides drawing: the refresh in the background goes on while it's there (placed, or after a restart), and
     *  stops only when the last of any kind goes. */
    abstract static class Small extends AppWidgetProvider {
        @Override public void onEnabled(Context c) { RefreshJob.keep(c); }
        @Override public void onDisabled(Context c) { if (!any(c)) RefreshJob.stop(c); }
    }

    /** The search bar: the bar opens Find with the keyboard up; the round map button opens Find's map. */
    public static final class Search extends Small {
        @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
            RefreshJob.keep(c);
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
    public static final class Pick extends Small {
        @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
            RefreshJob.keep(c);
            for (int id : ids) {
                RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_pickme);
                if (c.getResources().getConfiguration().fontScale > 1.15f) v.setViewVisibility(R.id.psub, View.GONE);
                v.setOnClickPendingIntent(R.id.pbtn, EventsWidget.openPage(c, "pick"));
                m.updateAppWidget(id, v);
            }
        }
    }

    /** Next up: the next plan in the week (the model's "next"), or Pick for me when nothing is planned. */
    public static final class Next extends Small {
        @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { for (int id : ids) next(c, m, id); RefreshJob.keep(c); }
    }

    /** 3.3: THE SHUTTER on its own, two by two: the emails' cover in his look, how many are new, and a tap to show them. */
    public static final class Shut extends Small {
        @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { for (int id : ids) own(c, m, id, true); RefreshJob.keep(c); GmailSync.keep(c); }
        @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) { own(c, m, id, true); }
        @Override public void onEnabled(Context c) { super.onEnabled(c); GmailSync.keep(c); }
    }

    /** 3.3: THE FIVE BUTTONS on their own, four by one: the calendar, the alarms, the weather, the emails under a round shutter, directions. */
    public static final class Five extends Small {
        @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { for (int id : ids) own(c, m, id, false); RefreshJob.keep(c); GmailSync.keep(c); }
        @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) { own(c, m, id, false); }
        @Override public void onEnabled(Context c) { super.onEnabled(c); GmailSync.keep(c); }
    }

    /** The shutter (shut) or the five buttons, drawn for the exact sizes the Home screen shows it at (Android 12 on), like the big one. Before the
     *  app has run, from nothing: the emails need no events, and the buttons go to their apps all the same. */
    static void own(Context c, AppWidgetManager m, int id, boolean shut) {
        try {
            JSONObject model = EventsWidget.model(c); if (model == null) model = new JSONObject();
            long today = LocalDate.now(ZONE).toEpochDay(); Bundle o = m.getAppWidgetOptions(id);
            if (Build.VERSION.SDK_INT >= 31) {
                Map<SizeF, RemoteViews> map = new ArrayMap<>();
                @SuppressWarnings("deprecation") ArrayList<SizeF> L = o == null ? null : o.getParcelableArrayList(AppWidgetManager.OPTION_APPWIDGET_SIZES);
                if (L != null) for (SizeF z : L) if (map.size() < 4 && z.getWidth() > 40 && z.getHeight() > 30) map.put(new SizeF(z.getWidth(), z.getHeight()), shut ? Designs.square(c, model, today, z.getWidth(), z.getHeight()) : Designs.buttons(c, model, today, z.getWidth(), z.getHeight()));
                if (!map.isEmpty()) { m.updateAppWidget(id, new RemoteViews(map)); return; }
            }
            int w = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0), h = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
            if (w <= 0) w = shut ? 160 : 330; if (h <= 0) h = shut ? 160 : 80;
            m.updateAppWidget(id, shut ? Designs.square(c, model, today, w, h) : Designs.buttons(c, model, today, w, h));
        } catch (Exception e) { Log.w("SmallWidgets", "drawing: " + e); }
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
        if (EventsWidget.h24(c)) return String.format(Locale.US, "%02d:%02d", h, mi);
        return (h % 12 == 0 ? 12 : h % 12) + (mi == 0 ? "" : String.format(Locale.US, ":%02d", mi)) + (h < 12 ? " AM" : " PM");
    }
}
