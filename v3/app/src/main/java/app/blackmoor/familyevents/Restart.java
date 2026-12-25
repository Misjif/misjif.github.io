package app.blackmoor.familyevents;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * 2.13.1: AFTER THE PHONE RESTARTS. Android forgets every app's alarms then (a system update overnight, say), so the morning brief, "Leave
 * in 15 minutes", the countdown to leaving and How was it's look for whether he has left stayed off until the app opened, or the widget's
 * next refresh up to about 4 hours later. What each was last given is kept on the phone, so they all go back in here at once, with no page
 * and no connection. Android sends this after the restart, once the phone has been unlocked for the first time.
 */
public class Restart extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        if (!Intent.ACTION_BOOT_COMPLETED.equals(i.getAction())) return;
        Nudge.again(c);
        Countdown.again(c);
        Leave.schedule(c);
    }
}
