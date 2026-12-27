package app.blackmoor.familyevents;

import android.app.Activity;
import android.app.ActivityOptions;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;

/**
 * 2.12: a tap on an email on the widget. Shows nothing: it opens that email in the email app through the alert's own link while the
 * phone still has it, else the email app itself, and closes. 3.3: an email from Gmail itself (signed in) opens through Gmail's own
 * alert for it the same way, when there is one; else Gmail's inbox.
 */
public class MailOpen extends Activity {
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (getIntent().getBooleanExtra("go", false)) {   // 3.0: the answer on a short widget's cover: the app, at what it says
            Intent i = new Intent(this, MainActivity.class).setAction(EventsWidget.OPEN).setData(getIntent().getData()).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); Bundle x = getIntent().getExtras();
            if (x != null) { x.remove("go"); i.putExtras(x); }
            startActivity(i); finish(); return;
        }
        String key = getIntent().getStringExtra("k");
        PendingIntent pi;
        synchronized (MailListener.LINKS) { pi = key == null ? null : MailListener.LINKS.get(key); }
        if (pi == null && key != null) pi = key.startsWith("gm:") ? MailListener.gmailLink(this, key) : MailListener.linkOf(key);   // 2.12.1: after the app was closed, from the alert if it's still showing; 3.3: one from Gmail itself, by Gmail's own alert for it
        boolean done = false;
        if (pi != null) {
            try {
                if (Build.VERSION.SDK_INT >= 34) {
                    ActivityOptions o = ActivityOptions.makeBasic().setPendingIntentBackgroundActivityStartMode(ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED);
                    pi.send(this, 0, null, null, null, null, o.toBundle());
                } else pi.send();
                done = true;
            } catch (PendingIntent.CanceledException ignored) { }
        }
        if (!done) {
            Intent i = getPackageManager().getLaunchIntentForPackage(MailListener.app(this));
            if (i != null) try { startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (RuntimeException ignored) { }
        }
        // 3.2: he's looking, so the light behind the shutter goes out. 3.3: once the email is on its way, with the widgets drawn again off
        // the main thread (drawing them first made it open late)
        MailListener.prefs(this).edit().putLong("seenAt", System.currentTimeMillis()).apply();
        Context app = getApplicationContext();
        new Thread(() -> EventsWidget.updateAll(app), "mail-seen").start();
        finish();
    }
}
