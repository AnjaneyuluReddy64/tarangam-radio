package com.tarangam.radio;

import android.content.Context;
import android.content.Intent;
import android.media.session.MediaSession;
import android.os.Build;
import android.os.Bundle;

/**
 * One MediaSession for the whole process, so Android Auto can browse and start stations even when
 * RadioService is not running. While the service is down the callbacks just start it with the matching action.
 */
final class RadioSession {
    private static MediaSession session;

    private RadioSession() { }

    static synchronized MediaSession get(Context c) {
        if (session == null) {
            session = new MediaSession(c.getApplicationContext(), "KVR");
            forward(c);
        }
        return session;
    }

    /** Callbacks used while RadioService is not running. */
    static synchronized void forward(Context c) {
        final Context app = c.getApplicationContext();
        get(app).setCallback(new MediaSession.Callback() {
            @Override public void onPlay() { send(app, RadioService.ACTION_W_TOGGLE, null); }
            @Override public void onSkipToNext() { send(app, RadioService.ACTION_W_NEXT, null); }
            @Override public void onSkipToPrevious() { send(app, RadioService.ACTION_W_PREV, null); }
            @Override public void onPlayFromMediaId(String mediaId, Bundle extras) { send(app, RadioService.ACTION_W_PLAYID, mediaId); }
            @Override public void onPlayFromSearch(String query, Bundle extras) {
                Intent i = new Intent(app, RadioService.class).setAction(RadioService.ACTION_W_SEARCH).putExtra("query", query);
                try { if (Build.VERSION.SDK_INT >= 26) app.startForegroundService(i); else app.startService(i); } catch (Exception ignored) { }
            }
        });
    }

    private static void send(Context app, String action, String id) {
        Intent i = new Intent(app, RadioService.class).setAction(action);
        if (id != null) i.putExtra("id", id);
        try {
            if (Build.VERSION.SDK_INT >= 26) app.startForegroundService(i); else app.startService(i);
        } catch (Exception ignored) { }
    }
}
