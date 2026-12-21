package app.blackmoor.familyevents;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;

/**
 * The widget's list can open only one screen per tap: this one, which shows nothing. A tap on a row's star is saved here and the Home
 * screen stays as it is; any other tap opens the app as before (same action, address and extras).
 */
public class TapActivity extends Activity {
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Intent in = getIntent();
        String star = in.getStringExtra("star");
        if (star != null) EventsWidget.star(this, star, in.getBooleanExtra("on", false));
        else {
            Intent i = new Intent(this, MainActivity.class).setAction(in.getAction()).setData(in.getData()).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            if (in.getExtras() != null) i.putExtras(in.getExtras());
            startActivity(i);
        }
        finish();
    }
}
