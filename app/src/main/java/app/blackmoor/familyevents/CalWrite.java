package app.blackmoor.familyevents;

import android.Manifest;
import android.accounts.Account;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.provider.CalendarContract;
import android.provider.CalendarContract.Calendars;
import android.provider.CalendarContract.Events;
import android.util.Log;

import org.json.JSONObject;

import java.util.Calendar;
import java.util.Collections;
import java.util.HashSet;
import java.util.Set;
import java.util.TimeZone;

/**
 * 1.16: a plan goes into his own calendar (his Google account's main one) the moment he commits to it, and comes off again with
 * "Not going after all". The app remembers which entries are its own: its own reading of his calendar skips them (they are the
 * plans themselves, not other things in his day), and it never deletes anything else.
 */
final class CalWrite {
    private static final String TAG = "CalWrite", PREFS = "calwrite";

    static boolean allowed(Context c) {
        return c.checkSelfPermission(Manifest.permission.WRITE_CALENDAR) == PackageManager.PERMISSION_GRANTED
                && c.checkSelfPermission(Manifest.permission.READ_CALENDAR) == PackageManager.PERMISSION_GRANTED;
    }

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    /** The entries the app put in his calendar (event ids). */
    static Set<String> ours(Context c) { return prefs(c).getStringSet("ids", Collections.emptySet()); }

    /** His main calendar: a Google account's own (primary) calendar first, else any calendar of his he can add to. -1 if none. */
    static long target(Context c) {
        String[] cols = {Calendars._ID, Calendars.ACCOUNT_TYPE, Calendars.IS_PRIMARY, Calendars.ACCOUNT_NAME, Calendars.OWNER_ACCOUNT};
        long best = -1; int top = -1;
        try (Cursor k = c.getContentResolver().query(Calendars.CONTENT_URI, cols, Calendars.VISIBLE + "=1 AND " + Calendars.CALENDAR_ACCESS_LEVEL + ">=" + Calendars.CAL_ACCESS_CONTRIBUTOR, null, null)) {
            while (k != null && k.moveToNext()) {
                String type = k.getString(1), name = k.getString(3), owner = k.getString(4);
                int s = ("com.google".equals(type) ? 4 : 0) + (!k.isNull(2) && k.getInt(2) == 1 ? 2 : 0) + (name != null && name.equals(owner) ? 1 : 0);
                if (s > top) { top = s; best = k.getLong(0); }
            }
        } catch (RuntimeException e) { Log.w(TAG, "no calendars: " + e); }
        return best;
    }

    /** The account the plans go to, for About ("" if none). */
    static String name(Context c) {
        long id = target(c); if (id < 0) return "";
        try (Cursor k = c.getContentResolver().query(ContentUris.withAppendedId(Calendars.CONTENT_URI, id), new String[]{Calendars.ACCOUNT_NAME, Calendars.CALENDAR_DISPLAY_NAME}, null, null, null)) {
            if (k != null && k.moveToFirst()) { String a = k.getString(0); return a != null && a.contains("@") ? a : k.getString(1) != null ? k.getString(1) : ""; }
        } catch (RuntimeException e) { Log.w(TAG, "name: " + e); }
        return "";
    }

    /** Adds a plan: {title, where, url, day (the app's day number), start and end (ms, or 0 for all day), plan (its id)}. The new entry's id, or -1. */
    static long add(Context c, JSONObject p) {
        if (!allowed(c)) return -1;
        long cal = target(c); if (cal < 0) return -1;
        ContentValues v = new ContentValues();
        v.put(Events.CALENDAR_ID, cal);
        v.put(Events.TITLE, p.optString("title"));
        String where = p.optString("where"), url = p.optString("url");
        if (!where.isEmpty()) v.put(Events.EVENT_LOCATION, where);
        v.put(Events.DESCRIPTION, "Planned in Lexington Family Events" + (url.startsWith("https://") ? "\n" + url : ""));
        long start = p.optLong("start"), end = p.optLong("end"), day = p.optLong("day");
        if (start > 0) { v.put(Events.DTSTART, start); v.put(Events.DTEND, Math.max(end, start + 30 * 60_000L)); v.put(Events.EVENT_TIMEZONE, "America/New_York"); }
        else { long u = day * 86_400_000L; v.put(Events.ALL_DAY, 1); v.put(Events.DTSTART, u); v.put(Events.DTEND, u + 86_400_000L); v.put(Events.EVENT_TIMEZONE, "UTC"); }
        v.put(Events.AVAILABILITY, Events.AVAILABILITY_BUSY);
        Uri u;
        try {
            ContentValues w = new ContentValues(v);
            w.put(Events.CUSTOM_APP_PACKAGE, c.getPackageName());
            w.put(Events.CUSTOM_APP_URI, "fe-plan://" + Uri.encode(p.optString("plan")));
            u = c.getContentResolver().insert(Events.CONTENT_URI, w);
        } catch (RuntimeException e) {   // a calendar that won't take the app's own fields still takes the plan
            try { u = c.getContentResolver().insert(Events.CONTENT_URI, v); } catch (RuntimeException f) { Log.w(TAG, "not added: " + f); return -1; }
        }
        if (u == null) return -1;
        long id = ContentUris.parseId(u);
        Set<String> s = new HashSet<>(ours(c)); s.add(String.valueOf(id));
        prefs(c).edit().putStringSet("ids", s).apply();
        sendSoon(c, cal);
        return id;
    }

    /** 2.10.1: asks for the new entry to go up to its account now (Google's calendar app only knows an entry once it's there).
     *  An ordinary sync request, at the front of the queue: it keeps to his sync settings. */
    private static void sendSoon(Context c, long cal) {
        try (Cursor k = c.getContentResolver().query(ContentUris.withAppendedId(Calendars.CONTENT_URI, cal), new String[]{Calendars.ACCOUNT_NAME, Calendars.ACCOUNT_TYPE}, null, null, null)) {
            if (k == null || !k.moveToFirst() || k.isNull(0) || k.isNull(1) || CalendarContract.ACCOUNT_TYPE_LOCAL.equals(k.getString(1))) return;
            Bundle b = new Bundle(); b.putBoolean(ContentResolver.SYNC_EXTRAS_EXPEDITED, true);
            ContentResolver.requestSync(new Account(k.getString(0), k.getString(1)), CalendarContract.AUTHORITY, b);
        } catch (RuntimeException e) { Log.w(TAG, "no sync asked: " + e); }
    }

    /** What "On your calendar" opens, and how: "event" (the entry itself), "day" (its day and hour), "gone" (it isn't in the calendar
     *  any more), or "" (nothing: not one of its own). */
    static final class Shown {
        final Intent intent; final String how;
        Shown(Intent intent, String how) { this.intent = intent; this.how = how; }
    }

    /** 1.18: shows one of its own entries in the calendar app. Never anything it didn't add.
     *  2.10.1: Google's calendar app says "The requested event was not found" for an entry that hasn't reached Google yet (one with
     *  no sync id: it was just added, or the phone is offline), so such an entry opens on its day and hour instead, where it shows
     *  once it has. One deleted in the calendar app comes back "gone", so the app can put it back. */
    static Shown view(Context c, long id) {
        if (id <= 0 || !ours(c).contains(String.valueOf(id))) return new Shown(null, "");
        Uri one = ContentUris.withAppendedId(Events.CONTENT_URI, id);
        if (!allowed(c)) return new Shown(new Intent(Intent.ACTION_VIEW, one), "event");   // can't look: as before
        String[] cols = {Events.DTSTART, Events.DTEND, Events.ALL_DAY, Events._SYNC_ID, Events.DELETED};
        try (Cursor k = c.getContentResolver().query(one, cols, null, null, null)) {
            if (k == null || !k.moveToFirst() || (!k.isNull(4) && k.getInt(4) == 1)) {   // deleted in the calendar app: no longer one of its own
                Set<String> s = new HashSet<>(ours(c)); s.remove(String.valueOf(id)); prefs(c).edit().putStringSet("ids", s).apply();
                return new Shown(null, "gone");
            }
            long start = k.getLong(0), end = k.isNull(1) ? start : k.getLong(1); boolean allDay = !k.isNull(2) && k.getInt(2) == 1;
            String sync = k.isNull(3) ? "" : k.getString(3);
            if (sync.isEmpty()) {
                Uri.Builder b = CalendarContract.CONTENT_URI.buildUpon().appendPath("time");
                ContentUris.appendId(b, allDay ? noonOf(start) : start);
                return new Shown(new Intent(Intent.ACTION_VIEW).setData(b.build()), "day");
            }
            return new Shown(new Intent(Intent.ACTION_VIEW, one).putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, start)
                    .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, end).putExtra(CalendarContract.EXTRA_EVENT_ALL_DAY, allDay), "event");
        } catch (RuntimeException e) { Log.w(TAG, "can't look: " + e); return new Shown(new Intent(Intent.ACTION_VIEW, one), "event"); }
    }

    /** An all-day entry is kept at midnight UTC of its date: that same date at noon, here. */
    private static long noonOf(long utcMidnight) {
        Calendar u = Calendar.getInstance(TimeZone.getTimeZone("UTC")); u.setTimeInMillis(utcMidnight);
        Calendar l = Calendar.getInstance(); l.clear(); l.set(u.get(Calendar.YEAR), u.get(Calendar.MONTH), u.get(Calendar.DAY_OF_MONTH), 12, 0);
        return l.getTimeInMillis();
    }

    /** Takes one of its own entries back out. Never anything it didn't add. */
    static boolean drop(Context c, long id) {
        if (id <= 0 || !allowed(c) || !ours(c).contains(String.valueOf(id))) return false;
        int n;
        try { n = c.getContentResolver().delete(ContentUris.withAppendedId(Events.CONTENT_URI, id), null, null); }
        catch (RuntimeException e) { Log.w(TAG, "not removed: " + e); return false; }
        Set<String> s = new HashSet<>(ours(c)); s.remove(String.valueOf(id));
        prefs(c).edit().putStringSet("ids", s).apply();
        return n > 0;
    }
}
