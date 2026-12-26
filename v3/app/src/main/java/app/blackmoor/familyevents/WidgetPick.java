package app.blackmoor.familyevents;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;

/** 3.2: press and hold the widget on the Home screen, then its settings button (Android 12 on): this opens the app on that widget's page, where
 *  its design is picked, and says the widget is fine as it is. Adding one never stops here (configuration_optional, xml-v31/events_widget.xml). */
public class WidgetPick extends Activity {
    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        int id = getIntent().getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
        setResult(RESULT_OK, new Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id));
        startActivity(new Intent(this, MainActivity.class).setAction(EventsWidget.OPEN).setData(Uri.parse("fe-open://widget/" + id)).putExtra("page", "wtaps").putExtra("wid", id).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        finish();
    }
}
