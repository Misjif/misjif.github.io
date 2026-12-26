package app.blackmoor.familyevents;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;

import java.util.Locale;

/**
 * 2.12: DIRECTIONS IN HIS APP (Settings, Your apps: "Directions", Waze for him). Every way the app gives directions (an event's or a
 * place's Directions, the outing's We're leaving, a parking spot; since 2.13.1 the lock screen countdown's too) comes here. Waze and
 * Google Maps get their own addresses so they start driving directions at once; any other maps app gets the usual geo: address. With
 * no pick, null (the page opens Google Maps on the web, as before).
 */
final class Nav {
    static final String WAZE = "com.waze", GMAPS = "com.google.android.apps.maps";

    private Nav() { }

    /** 3.2: home, for the widget's "Head back": Waze goes to its own saved Home (developers.google.com/waze/deeplinks). The app doesn't know
     *  where that is, and no other maps app is asked for it, so with those there's no button. */
    static Intent home(Context c) {
        if (!WAZE.equals(Taps.get(c, "gps")) || c.getPackageManager().getLaunchIntentForPackage(WAZE) == null) return null;
        return new Intent(Intent.ACTION_VIEW, Uri.parse("https://waze.com/ul?favorite=home&navigate=yes")).setPackage(WAZE).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    }

    /** To a point (lat, lon) when there is one, else to an address or a place's name (q). */
    static Intent intent(Context c, String q, double lat, double lon, boolean point, String label) {
        String pick = Taps.get(c, "gps");
        if (pick.isEmpty() || "app".equals(pick) || c.getPackageManager().getLaunchIntentForPackage(pick) == null) return null;
        String ll = String.format(Locale.US, "%.6f,%.6f", lat, lon), enc = Uri.encode(q == null ? "" : q);
        Uri u;
        if (WAZE.equals(pick)) u = Uri.parse(point ? "https://waze.com/ul?ll=" + ll + "&navigate=yes" : "https://waze.com/ul?q=" + enc + "&navigate=yes");
        else if (GMAPS.equals(pick)) u = Uri.parse("google.navigation:q=" + (point ? ll : enc) + "&mode=d");
        else u = Uri.parse(point ? "geo:" + ll + "?q=" + ll + (label == null || label.isEmpty() ? "" : "(" + Uri.encode(label) + ")") : "geo:0,0?q=" + enc);
        return new Intent(Intent.ACTION_VIEW, u).setPackage(pick).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    }
}
