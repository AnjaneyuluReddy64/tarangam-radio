package com.tarangam.radio;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.widget.RemoteViews;

/** Home-screen widget: station name plus previous / play-pause / next. Works with the app closed. */
public class RadioWidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        manager.updateAppWidget(ids, build(context));
    }

    static void refreshAll(Context context) {
        try {
            AppWidgetManager m = AppWidgetManager.getInstance(context);
            int[] ids = m.getAppWidgetIds(new ComponentName(context, RadioWidgetProvider.class));
            if (ids != null && ids.length > 0) m.updateAppWidget(ids, build(context));
        } catch (Exception ignored) { }
    }

    private static PendingIntent service(Context c, String action, int code) {
        Intent i = new Intent(c, RadioService.class).setAction(action);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        return Build.VERSION.SDK_INT >= 26
                ? PendingIntent.getForegroundService(c, code, i, flags)
                : PendingIntent.getService(c, code, i, flags);
    }

    private static PendingIntent openApp(Context c) {
        Intent i = new Intent(c, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c, 20, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static RemoteViews build(Context c) {
        SharedPreferences p = c.getSharedPreferences(RadioService.PREFS, Context.MODE_PRIVATE);
        boolean hasStation = p.getString("lastUrl", null) != null;
        boolean playing = p.getBoolean("wPlaying", false);
        String title = p.getString("wTitle", null);
        if (title == null || title.isEmpty() || !hasStation) title = "KVR Radio";
        String sub = hasStation ? p.getString("wSub", "") : "Open the app and pick a channel";

        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_radio);
        v.setTextViewText(R.id.w_title, title);
        v.setTextViewText(R.id.w_sub, sub == null || sub.isEmpty() ? (playing ? "Playing" : "Tap play") : sub);
        v.setImageViewResource(R.id.w_play, playing ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play);
        v.setOnClickPendingIntent(R.id.w_root, openApp(c));
        v.setOnClickPendingIntent(R.id.w_icon, openApp(c));
        if (hasStation) {
            v.setOnClickPendingIntent(R.id.w_play, service(c, RadioService.ACTION_W_TOGGLE, 11));
            v.setOnClickPendingIntent(R.id.w_prev, service(c, RadioService.ACTION_W_PREV, 12));
            v.setOnClickPendingIntent(R.id.w_next, service(c, RadioService.ACTION_W_NEXT, 13));
        } else { // nothing played yet: the buttons just open the app
            v.setOnClickPendingIntent(R.id.w_play, openApp(c));
            v.setOnClickPendingIntent(R.id.w_prev, openApp(c));
            v.setOnClickPendingIntent(R.id.w_next, openApp(c));
        }
        return v;
    }
}
