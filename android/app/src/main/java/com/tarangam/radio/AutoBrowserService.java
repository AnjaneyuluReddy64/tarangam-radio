package com.tarangam.radio;

import android.content.Context;
import android.content.SharedPreferences;
import android.media.MediaDescription;
import android.media.browse.MediaBrowser;
import android.os.Bundle;
import android.service.media.MediaBrowserService;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * Lets Android Auto (and other media browsers) list the stations: Presets first, then all stations.
 * Playback itself still runs in RadioService through the shared MediaSession.
 */
public class AutoBrowserService extends MediaBrowserService {
    private static final String ROOT = "root";
    private static final String PRESETS = "presets";
    private static final String ALL = "all";

    @Override
    public void onCreate() {
        super.onCreate();
        setSessionToken(RadioSession.get(this).getSessionToken());
    }

    @Override
    public BrowserRoot onGetRoot(String clientPackageName, int clientUid, Bundle rootHints) {
        return new BrowserRoot(ROOT, null);
    }

    @Override
    public void onLoadChildren(String parentId, Result<List<MediaBrowser.MediaItem>> result) {
        List<MediaBrowser.MediaItem> out = new ArrayList<>();
        SharedPreferences prefs = getSharedPreferences(RadioService.PREFS, Context.MODE_PRIVATE);
        try {
            if (ROOT.equals(parentId)) {
                if (favoriteIds(prefs).size() > 0) out.add(folder(PRESETS, "Presets"));
                out.add(folder(ALL, "All stations"));
            } else {
                List<String> favs = PRESETS.equals(parentId) ? favoriteIds(prefs) : null;
                JSONArray q = new JSONArray(prefs.getString("queue", "[]"));
                if (favs == null) {
                    for (int i = 0; i < q.length(); i++) out.add(station(q.getJSONObject(i)));
                } else { // presets keep the user's own order
                    for (String id : favs) {
                        for (int i = 0; i < q.length(); i++) {
                            JSONObject o = q.getJSONObject(i);
                            if (id.equals(o.optString("id"))) { out.add(station(o)); break; }
                        }
                    }
                }
            }
        } catch (Exception ignored) { }
        result.sendResult(out);
    }

    private static List<String> favoriteIds(SharedPreferences prefs) {
        List<String> ids = new ArrayList<>();
        try {
            JSONArray a = new JSONArray(prefs.getString("favs", "[]"));
            for (int i = 0; i < a.length(); i++) ids.add(a.getString(i));
        } catch (Exception ignored) { }
        return ids;
    }

    private static MediaBrowser.MediaItem folder(String id, String title) {
        return new MediaBrowser.MediaItem(new MediaDescription.Builder().setMediaId(id).setTitle(title).build(),
                MediaBrowser.MediaItem.FLAG_BROWSABLE);
    }

    private static MediaBrowser.MediaItem station(JSONObject o) {
        return new MediaBrowser.MediaItem(new MediaDescription.Builder()
                .setMediaId(o.optString("id")).setTitle(o.optString("title")).setSubtitle(o.optString("subtitle")).build(),
                MediaBrowser.MediaItem.FLAG_PLAYABLE);
    }
}
