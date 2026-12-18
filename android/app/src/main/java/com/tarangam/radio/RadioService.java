package com.tarangam.radio;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.graphics.drawable.Icon;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.SystemClock;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

import androidx.media3.common.C;
import androidx.media3.common.AudioAttributes;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MimeTypes;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.common.Timeline;
import androidx.media3.exoplayer.DefaultLoadControl;
import androidx.media3.datasource.DefaultDataSource;
import androidx.media3.datasource.DefaultHttpDataSource;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory;

/**
 * Plays the radio natively (ExoPlayer) inside a foreground service, so audio keeps going with the
 * screen off or the app in the background. (Android's WebView suspends HTML audio when hidden.)
 */
public class RadioService extends Service {
    static final String CHANNEL = "playback";
    static final int ID = 4107;
    static final String ACTION_LOAD = "com.tarangam.radio.LOAD";
    static final String ACTION_PLAY = "com.tarangam.radio.PLAY";
    static final String ACTION_PAUSE = "com.tarangam.radio.PAUSE";
    static final String ACTION_VOLUME = "com.tarangam.radio.VOLUME";
    static final String ACTION_META = "com.tarangam.radio.META";
    static final String ACTION_STOP = "com.tarangam.radio.STOP";
    static final String ACTION_PREV = "prev";
    static final String ACTION_TOGGLE = "toggle";
    static final String ACTION_NEXT = "next";

    static final String ACTION_REWIND = "com.tarangam.radio.REWIND";
    static final String ACTION_GOLIVE = "com.tarangam.radio.GOLIVE";
    static final long LIVE_TARGET_OFFSET_MS = 12000;
    static final String ACTION_QUEUE = "com.tarangam.radio.QUEUE";
    // widget buttons: these always start foreground first (required when launched from a widget)
    static final String ACTION_W_TOGGLE = "com.tarangam.radio.W_TOGGLE";
    static final String ACTION_W_PREV = "com.tarangam.radio.W_PREV";
    static final String ACTION_W_NEXT = "com.tarangam.radio.W_NEXT";
    static final String ACTION_W_PLAYID = "com.tarangam.radio.W_PLAYID";
    static final String ACTION_W_SEARCH = "com.tarangam.radio.W_SEARCH";
    static final String PREFS = "kvr_radio";

    /** Mirrors of the playback state for the app (on launch) and the widget. */
    static volatile String sState = "idle";
    static volatile String sId = null;

    private static class Item {
        String id, url, title, subtitle;
        List<String> backups = new ArrayList<>();
    }

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final List<Item> queue = new ArrayList<>();
    private int index = -1;
    private int urlIdx = 0;
    private int failures = 0;
    private boolean autoSkip = true;
    private ExoPlayer player;
    private ConnectivityManager.NetworkCallback netCallback;
    private boolean waitingForNetwork = false;
    private String currentUrl = null;
    private boolean foreground = false;
    private String title = "KVR";
    private String subtitle = "";
    private String lastState = "";
    private String currentId = null;
    private float volume = 1f;
    private MediaSession session;
    private SharedPreferences prefs;

    @Override
    public void onCreate() {
        super.onCreate();
        prefs = getSharedPreferences(PREFS, MODE_PRIVATE);
        session = RadioSession.get(this);
        session.setCallback(new MediaSession.Callback() {
            @Override public void onPlay() { resumePlayback(); }
            @Override public void onPause() { pausePlayback(); }
            @Override public void onStop() { pausePlayback(); }
            @Override public void onRewind() { rewind(15000); }
            @Override public void onFastForward() { goLive(); }
            @Override public void onSkipToNext() { ensureRestored(); step(1, false); }
            @Override public void onSkipToPrevious() { ensureRestored(); step(-1, false); }
            @Override public void onPlayFromMediaId(String mediaId, android.os.Bundle extras) { ensureRestored(); playId(mediaId); }
            @Override public void onPlayFromSearch(String query, android.os.Bundle extras) { ensureRestored(); playSearch(query); }
        });
        session.setActive(true);
        updateSession("paused");
    }

    @Override
    public IBinder onBind(Intent intent) { return null; }

    private ExoPlayer player() {
        if (player == null) {
            DefaultHttpDataSource.Factory http = new DefaultHttpDataSource.Factory()
                    .setAllowCrossProtocolRedirects(true)
                    .setConnectTimeoutMs(15000)
                    .setReadTimeoutMs(15000);
            player = new ExoPlayer.Builder(this)
                    .setMediaSourceFactory(new DefaultMediaSourceFactory(new DefaultDataSource.Factory(this, http)))
                    .setAudioAttributes(new AudioAttributes.Builder().setUsage(C.USAGE_MEDIA).setContentType(C.AUDIO_CONTENT_TYPE_MUSIC).build(), true)
                    .setLoadControl(new DefaultLoadControl.Builder().setBackBuffer(120_000, true).build())
                    .setHandleAudioBecomingNoisy(true)
                    .setWakeMode(C.WAKE_MODE_NETWORK)
                    .build();
            player.setVolume(volume);
            player.addListener(new Player.Listener() {
                @Override public void onPlaybackStateChanged(int s) { publish(); }
                @Override public void onPlayWhenReadyChanged(boolean pw, int reason) {
                    if (!pw && reason == Player.PLAY_WHEN_READY_CHANGE_REASON_AUDIO_FOCUS_LOSS) {
                        focusLost = true; sawCall = false; focusLostAt = SystemClock.elapsedRealtime();
                        handler.removeCallbacks(focusPoll);
                        handler.postDelayed(focusPoll, 3000);
                    } else if (pw && focusLost) { // focus came back (e.g. the call ended): a paused live stream is stale, so rejoin live
                        long away = SystemClock.elapsedRealtime() - focusLostAt;
                        focusLost = false;
                        handler.removeCallbacks(focusPoll);
                        if (away > 20000 && currentUrl != null) handler.post(() -> startUrl(currentUrl));
                    } else if (!pw) {
                        focusLost = false;
                        handler.removeCallbacks(focusPoll);
                    }
                    publish();
                }
                @Override public void onIsPlayingChanged(boolean playing) { publish(); }
                @Override public void onMediaMetadataChanged(androidx.media3.common.MediaMetadata m) {
                    CharSequence t = m.title;
                    if (t != null && t.toString().replaceAll("[\\s\\-–—|_.]+", "").length() > 1) {
                        String artist = m.artist == null ? null : m.artist.toString();
                        RadioServicePlugin.emitTitle(t.toString(), artist);
                    }
                }
                @Override public void onPlayerError(PlaybackException e) { onStreamError(e.getErrorCodeName()); }
            });
        }
        return player;
    }

    private String currentState() {
        if (waitingForNetwork) return "offline";
        if (player == null) return "paused";
        if (player.isPlaying()) return "playing";
        if (player.getPlaybackState() == Player.STATE_BUFFERING && player.getPlayWhenReady()) return "loading";
        if (player.getPlaybackState() == Player.STATE_IDLE && player.getPlayWhenReady()) return "loading";
        return player.getPlayWhenReady() ? "loading" : "paused";
    }

    private void publish() {
        String st = currentState();
        sState = st;
        if ("playing".equals(st)) failures = 0;
        if (!st.equals(lastState)) {
            lastState = st;
            RadioServicePlugin.emitState(st, null);
        }
        refresh();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent == null ? null : intent.getAction();
        if (action == null) return START_NOT_STICKY;
        switch (action) {
            case ACTION_QUEUE: {
                String q = intent.getStringExtra("queue");
                parseQueue(q);
                autoSkip = intent.getBooleanExtra("autoSkip", true);
                SharedPreferences.Editor ed = prefs.edit().putString("queue", q).putBoolean("autoSkip", autoSkip);
                if (intent.hasExtra("favs")) ed.putString("favs", intent.getStringExtra("favs"));
                ed.apply();
                break;
            }
            case ACTION_LOAD: {
                title = nz(intent.getStringExtra("title"), "KVR");
                subtitle = nz(intent.getStringExtra("subtitle"), "");
                String id = intent.getStringExtra("id");
                index = -1;
                for (int i = 0; i < queue.size(); i++) if (queue.get(i).id.equals(id)) index = i;
                urlIdx = 0;
                failures = 0;
                float vol = intent.getFloatExtra("volume", 1f);
                volume = vol;
                player().setVolume(vol);
                currentId = id;
                sId = id;
                String url = intent.getStringExtra("url");
                prefs.edit().putString("lastId", id).putString("lastTitle", title).putString("lastSubtitle", subtitle)
                        .putString("lastUrl", url).putFloat("volume", vol).apply();
                startUrl(url);
                break;
            }
            case ACTION_PLAY:
                resumePlayback();
                break;
            case ACTION_PAUSE:
                pausePlayback();
                break;
            case ACTION_VOLUME:
                if (player != null) player.setVolume(intent.getFloatExtra("volume", 1f));
                break;
            case ACTION_META:
                title = nz(intent.getStringExtra("title"), title);
                subtitle = nz(intent.getStringExtra("subtitle"), subtitle);
                refresh();
                break;
            case ACTION_STOP:
                shutdown();
                break;
            case ACTION_TOGGLE:
                toggle();
                break;
            case ACTION_REWIND:
                rewind(intent.getLongExtra("ms", 15000));
                break;
            case ACTION_GOLIVE:
                goLive();
                break;
            case ACTION_W_TOGGLE:
                refresh(true); // a widget start must call startForeground straight away
                toggle();
                refresh();
                break;
            case ACTION_W_PREV:
                refresh(true);
                ensureRestored();
                step(-1, false);
                refresh();
                break;
            case ACTION_W_NEXT:
                refresh(true);
                ensureRestored();
                step(1, false);
                refresh();
                break;
            case ACTION_W_PLAYID:
                refresh(true);
                ensureRestored();
                playId(intent.getStringExtra("id"));
                refresh();
                break;
            case ACTION_W_SEARCH:
                refresh(true);
                ensureRestored();
                playSearch(intent.getStringExtra("query"));
                refresh();
                break;
            case ACTION_PREV:
                ensureRestored();
                step(-1, false);
                break;
            case ACTION_NEXT:
                ensureRestored();
                step(1, false);
                break;
        }
        return START_NOT_STICKY;
    }

    // Audio focus lost (a call, another app): ExoPlayer resumes by itself for short interruptions, but not when
    // a call takes focus for good. So after a call has been seen to start and end, start playing again.
    private boolean focusLost = false;
    private boolean sawCall = false;
    private long focusLostAt = 0;
    private final Runnable focusPoll = new Runnable() {
        @Override public void run() {
            if (!focusLost) return;
            android.media.AudioManager am = (android.media.AudioManager) getSystemService(Context.AUDIO_SERVICE);
            boolean inCall = am != null && am.getMode() != android.media.AudioManager.MODE_NORMAL;
            if (inCall) sawCall = true;
            if (sawCall && !inCall) {
                focusLost = false;
                if (currentUrl != null) startUrl(currentUrl);
                return;
            }
            if (SystemClock.elapsedRealtime() - focusLostAt < 30 * 60 * 1000L) handler.postDelayed(this, 3000);
        }
    };

    private long baselineGap = -1; // closest we have been to the live edge = the normal playback position
    private int lastBehind = -1;
    private boolean lastCanRewind = false;
    private final Runnable liveTicker = new Runnable() {
        @Override public void run() {
            publishLive();
            handler.postDelayed(this, 1000);
        }
    };

    private void startLiveTicker() {
        handler.removeCallbacks(liveTicker);
        lastBehind = -1;
        baselineGap = -1;
        handler.postDelayed(liveTicker, 1000);
    }

    /** Tells the app whether we can rewind and how far behind the live edge we are. */
    private void publishLive() {
        if (player == null) return;
        boolean can = false;
        int behind = 0;
        if (player.isCurrentMediaItemLive() && player.isCurrentMediaItemSeekable()) {
            long offset = player.getCurrentLiveOffset();
            long target = LIVE_TARGET_OFFSET_MS;
            Timeline tl = player.getCurrentTimeline();
            if (!tl.isEmpty()) {
                Timeline.Window w = tl.getWindow(player.getCurrentMediaItemIndex(), new Timeline.Window());
                if (w.liveConfiguration != null && w.liveConfiguration.targetOffsetMs != C.TIME_UNSET) target = w.liveConfiguration.targetOffsetMs;
            }
            if (offset != C.TIME_UNSET) {
                behind = (int) Math.max(0, (offset - target) / 1000);
            } else { // playlist has no timestamps: measure distance to the end of the live window instead
                long dur = player.getContentDuration();
                if (dur != C.TIME_UNSET) {
                    long gap = dur - player.getCurrentPosition();
                    if (baselineGap < 0 || gap < baselineGap) baselineGap = Math.max(0, gap);
                    behind = (int) Math.max(0, (gap - baselineGap) / 1000);
                }
            }
            can = player.getCurrentPosition() > 3000;
        }
        if (behind < 12) behind = 0; // streams add audio in ~8-10 s chunks, so smaller gaps are just jitter
        if (behind != lastBehind || can != lastCanRewind) {
            lastBehind = behind;
            lastCanRewind = can;
            RadioServicePlugin.emitLive(can, behind);
        }
    }

    private void rewind(long ms) {
        if (player == null || !player.isCurrentMediaItemSeekable()) return;
        long from = player.getCurrentPosition();
        player.seekTo(Math.max(0, from - ms));
        Log.d("KVR", "rewind " + ms + "ms: pos " + from + " -> " + player.getCurrentPosition() + " of " + player.getContentDuration());
        handler.postDelayed(this::publishLive, 400);
    }

    private void goLive() {
        if (player == null) return;
        long from = player.getCurrentPosition();
        player.seekToDefaultPosition();
        baselineGap = -1;
        Log.d("KVR", "goLive: pos " + from + " -> " + player.getCurrentPosition() + " of " + player.getContentDuration());
        handler.postDelayed(this::publishLive, 400);
    }

    private void toggle() {
        boolean on = waitingForNetwork || (player != null && player.getPlayWhenReady());
        if (on) pausePlayback(); else resumePlayback();
    }

    private void resumePlayback() {
        if (waitingForNetwork) {
            if (isOnline() && currentUrl != null) { cancelWaiting(); startUrl(currentUrl); }
            else refresh(true);
            return;
        }
        if (player == null || player.getMediaItemCount() == 0) { // nothing loaded yet (e.g. started from the widget)
            ensureRestored();
            if (currentUrl != null) startUrl(currentUrl);
            return;
        }
        player.setPlayWhenReady(true);
        if (player.getPlaybackState() == Player.STATE_IDLE) player.prepare();
        lastState = "";
        refresh(true);
        publish();
    }

    private void pausePlayback() {
        cancelWaiting();
        if (player != null) player.setPlayWhenReady(false);
        lastState = "";
        publish();
    }

    /** Loads the last station and queue saved by the app, so the widget and headset buttons work with the app closed. */
    private void ensureRestored() {
        if (!queue.isEmpty() && currentUrl != null) return;
        String q = prefs.getString("queue", null);
        if (queue.isEmpty() && q != null) parseQueue(q);
        String id = prefs.getString("lastId", null);
        index = -1;
        for (int i = 0; i < queue.size(); i++) if (queue.get(i).id.equals(id)) index = i;
        currentId = id;
        sId = id;
        title = nz(prefs.getString("lastTitle", null), "KVR");
        subtitle = nz(prefs.getString("lastSubtitle", null), "");
        currentUrl = prefs.getString("lastUrl", null);
        volume = 1f; // always full: the volume control is the phone's own
        autoSkip = prefs.getBoolean("autoSkip", true);
        urlIdx = 0;
        if (player != null) player.setVolume(volume);
    }

    private Bitmap artwork;

    private Bitmap artwork() {
        if (artwork == null) {
            try { artwork = BitmapFactory.decodeResource(getResources(), R.drawable.kvr_art); } catch (Exception ignored) { }
        }
        return artwork;
    }

    private void updateSession(String st) {
        if (session == null) return;
        int state;
        switch (st) {
            case "playing": state = PlaybackState.STATE_PLAYING; break;
            case "loading": case "offline": state = PlaybackState.STATE_BUFFERING; break;
            case "error": state = PlaybackState.STATE_ERROR; break;
            default: state = PlaybackState.STATE_PAUSED;
        }
        long actions = PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY_PAUSE
                | PlaybackState.ACTION_STOP | PlaybackState.ACTION_SKIP_TO_NEXT | PlaybackState.ACTION_SKIP_TO_PREVIOUS
                | PlaybackState.ACTION_REWIND | PlaybackState.ACTION_FAST_FORWARD
                | PlaybackState.ACTION_PLAY_FROM_SEARCH | PlaybackState.ACTION_PLAY_FROM_MEDIA_ID;
        session.setPlaybackState(new PlaybackState.Builder()
                .setActions(actions)
                .setState(state, PlaybackState.PLAYBACK_POSITION_UNKNOWN, 1f, SystemClock.elapsedRealtime())
                .build());
        MediaMetadata.Builder mb = new MediaMetadata.Builder()
                .putString(MediaMetadata.METADATA_KEY_TITLE, title)
                .putString(MediaMetadata.METADATA_KEY_ARTIST, waitingForNetwork ? "No internet — waiting for connection" : subtitle)
                .putString(MediaMetadata.METADATA_KEY_ALBUM, "KVR Radio");
        Bitmap art = artwork();
        if (art != null) mb.putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, art);
        session.setMetadata(mb.build());
    }

    private boolean isOnline() {
        ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
        if (cm == null) return true;
        Network n = cm.getActiveNetwork();
        if (n == null) return false;
        NetworkCapabilities c = cm.getNetworkCapabilities(n);
        return c != null && c.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                && c.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED);
    }

    /** Stay on the current station and wait for a connection instead of retrying or skipping. */
    private void goOffline() {
        waitingForNetwork = true;
        failures = 0;
        player().setPlayWhenReady(true);
        player().stop();
        lastState = "";
        refresh(true);
        publish();
        if (netCallback != null) return;
        ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
        if (cm == null) return;
        netCallback = new ConnectivityManager.NetworkCallback() {
            @Override public void onAvailable(Network network) {
                handler.postDelayed(() -> {
                    if (waitingForNetwork && isOnline()) {
                        stopWatchingNetwork();
                        waitingForNetwork = false;
                        if (currentUrl != null) startUrl(currentUrl);
                    }
                }, 1500); // give the connection a moment to settle
            }
        };
        try { cm.registerDefaultNetworkCallback(netCallback); } catch (Exception ignored) { netCallback = null; }
    }

    private void cancelWaiting() {
        waitingForNetwork = false;
        stopWatchingNetwork();
    }

    private void stopWatchingNetwork() {
        if (netCallback == null) return;
        ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
        try { if (cm != null) cm.unregisterNetworkCallback(netCallback); } catch (Exception ignored) { }
        netCallback = null;
    }

    private void parseQueue(String json) {
        queue.clear();
        try {
            JSONArray arr = new JSONArray(json == null ? "[]" : json);
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.getJSONObject(i);
                Item it = new Item();
                it.id = o.optString("id");
                it.url = o.optString("url");
                it.title = o.optString("title");
                it.subtitle = o.optString("subtitle");
                JSONArray b = o.optJSONArray("backups");
                if (b != null) for (int k = 0; k < b.length(); k++) it.backups.add(b.getString(k));
                queue.add(it);
            }
        } catch (Exception ignored) { }
        if (index >= queue.size()) index = -1;
    }

    private void startUrl(String url) {
        currentUrl = url;
        if (!isOnline()) { goOffline(); return; }
        waitingForNetwork = false;
        ExoPlayer p = player();
        MediaItem.Builder b = new MediaItem.Builder().setUri(url);
        if (url != null && url.contains(".m3u8")) b.setMimeType(MimeTypes.APPLICATION_M3U8);
        // sit close to the live edge (with no speed-ups) so there is more recent history to rewind into
        b.setLiveConfiguration(new MediaItem.LiveConfiguration.Builder()
                .setTargetOffsetMs(LIVE_TARGET_OFFSET_MS).setMinOffsetMs(8000).setMaxOffsetMs(60000)
                .setMinPlaybackSpeed(1f).setMaxPlaybackSpeed(1f).build());
        p.setMediaItem(b.build());
        p.prepare();
        p.setPlayWhenReady(true);
        lastState = "";
        refresh(true);
        publish();
        startLiveTicker();
    }

    /** Moves to the next/previous station in the queue entirely natively (works with the app in the background). */
    private void step(int dir, boolean skipped) {
        if (queue.isEmpty()) { RadioServicePlugin.emitAction(dir > 0 ? ACTION_NEXT : ACTION_PREV); return; }
        playIndex(((index < 0 ? 0 : index) + dir + queue.size()) % queue.size(), skipped);
    }

    /** Plays a station picked from the car display (Android Auto). */
    private void playId(String id) {
        for (int i = 0; i < queue.size(); i++) if (queue.get(i).id.equals(id)) { playIndex(i, false); return; }
    }

    private static final java.util.Set<String> FILLER = new java.util.HashSet<>(java.util.Arrays.asList(
            "play", "radio", "station", "channel", "fm", "on", "in", "at", "the", "a", "to", "some", "listen", "put", "start",
            "tune", "please", "kvr", "my", "open", "me", "for"));

    private static List<String> words(String s) {
        List<String> out = new ArrayList<>();
        for (String w : s.toLowerCase(java.util.Locale.ROOT).replaceAll("[^a-z0-9]+", " ").trim().split(" ")) {
            if (w.isEmpty()) continue;
            out.add(w.equals("akashvani") ? "air" : w.equals("vb") ? "vividh" : w);
        }
        return out;
    }

    /** Voice request such as "play Kadapa" or "SVBC": picks the best matching station by name. */
    private void playSearch(String query) {
        if (queue.isEmpty()) return;
        List<String> q = new ArrayList<>();
        for (String w : words(query == null ? "" : query)) if (!FILLER.contains(w)) q.add(w);
        if (q.isEmpty()) { // "play some radio": carry on with the last station, else the first preset
            String id = prefs.getString("lastId", null);
            if (id == null) {
                try { JSONArray f = new JSONArray(prefs.getString("favs", "[]")); if (f.length() > 0) id = f.getString(0); } catch (Exception ignored) { }
            }
            playId(id != null ? id : queue.get(0).id);
            return;
        }
        int best = -1, bestScore = 0;
        for (int i = 0; i < queue.size(); i++) {
            Item it = queue.get(i);
            List<String> t = words(it.title + " " + it.subtitle);
            int score = 0;
            for (String w : q) if (t.contains(w)) score++;
            if (score > bestScore) { bestScore = score; best = i; }
        }
        if (best >= 0) playIndex(best, false);
    }

    private void playIndex(int i, boolean skipped) {
        String prevTitle = title;
        index = i;
        Item it = queue.get(index);
        title = it.title;
        subtitle = it.subtitle;
        urlIdx = 0;
        currentId = it.id;
        sId = it.id;
        prefs.edit().putString("lastId", it.id).putString("lastTitle", it.title).putString("lastSubtitle", it.subtitle).putString("lastUrl", it.url).apply();
        RadioServicePlugin.emitStation(it.id, skipped ? prevTitle : null);
        startUrl(it.url);
    }

    private void onStreamError(String code) {
        if (!isOnline()) { goOffline(); return; } // no internet: don't try backups or skip stations
        Item it = index >= 0 && index < queue.size() ? queue.get(index) : null;
        if (it != null && urlIdx < it.backups.size()) {
            String next = it.backups.get(urlIdx++);
            startUrl(next);
            return;
        }
        failures++;
        if (it != null && autoSkip && failures < Math.min(queue.size(), 6)) {
            handler.postDelayed(() -> step(1, true), 1200);
            return;
        }
        failures = 0;
        lastState = "error";
        RadioServicePlugin.emitState("error", code);
        refresh();
    }

    private static String nz(String s, String d) { return s == null ? d : s; }

    private PendingIntent actionIntent(String action, int code) {
        Intent i = new Intent(this, RadioService.class).setAction(action);
        return PendingIntent.getService(this, code, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private void refresh() { refresh(false); }

    private void refresh(boolean forceForeground) {
        boolean active = forceForeground || (player != null && player.getPlayWhenReady() && !"error".equals(lastState));
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CHANNEL) == null) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Radio playback", NotificationManager.IMPORTANCE_LOW);
            ch.setShowBadge(false);
            nm.createNotificationChannel(ch);
        }
        Intent open = new Intent(this, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentIntent = PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        boolean playing = player != null && player.getPlayWhenReady();
        updateSession(currentState());
        prefs.edit().putBoolean("wPlaying", playing).putString("wTitle", title).putString("wSub", waitingForNetwork ? "No internet — waiting" : subtitle).apply();
        RadioWidgetProvider.refreshAll(this);

        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CHANNEL) : new Notification.Builder(this);
        b.setSmallIcon(playing ? android.R.drawable.ic_media_play : android.R.drawable.ic_media_pause)
                .setContentTitle(title)
                .setContentText(waitingForNetwork ? "No internet — waiting for connection" : subtitle)
                .setContentIntent(contentIntent)
                .setOnlyAlertOnce(true)
                .setShowWhen(false)
                .setOngoing(active)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .addAction(new Notification.Action.Builder(Icon.createWithResource(this, android.R.drawable.ic_media_previous), "Previous", actionIntent(ACTION_PREV, 1)).build())
                .addAction(new Notification.Action.Builder(Icon.createWithResource(this, playing ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play), playing ? "Pause" : "Play", actionIntent(ACTION_TOGGLE, 2)).build())
                .addAction(new Notification.Action.Builder(Icon.createWithResource(this, android.R.drawable.ic_media_next), "Next", actionIntent(ACTION_NEXT, 3)).build())
                .setStyle(new Notification.MediaStyle().setShowActionsInCompactView(0, 1, 2).setMediaSession(session.getSessionToken()));
        Notification n = b.build();

        if (active) {
            if (!foreground) {
                try {
                    if (Build.VERSION.SDK_INT >= 29) startForeground(ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
                    else startForeground(ID, n);
                    foreground = true;
                } catch (Exception e) { // background start not allowed: keep playing, just post the notification
                    nm.notify(ID, n);
                }
            } else {
                nm.notify(ID, n);
            }
        } else {
            if (foreground) {
                if (Build.VERSION.SDK_INT >= 24) stopForeground(Service.STOP_FOREGROUND_DETACH); else stopForeground(false);
                foreground = false;
            }
            nm.notify(ID, n);
        }
    }

    private void shutdown() {
        handler.removeCallbacks(liveTicker);
        handler.removeCallbacks(focusPoll);
        stopWatchingNetwork();
        waitingForNetwork = false;
        sState = "idle";
        sId = null;
        prefs.edit().putBoolean("wPlaying", false).apply();
        RadioWidgetProvider.refreshAll(this);
        if (player != null) { player.release(); player = null; }
        stopForeground(true);
        foreground = false;
        ((NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE)).cancel(ID);
        stopSelf();
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        shutdown();
        super.onTaskRemoved(rootIntent);
    }

    @Override
    public void onDestroy() {
        handler.removeCallbacks(liveTicker);
        stopWatchingNetwork();
        if (session != null) { session.setActive(false); RadioSession.forward(this); session = null; } // the session outlives this service so Android Auto can browse
        if (player != null) { player.release(); player = null; }
        super.onDestroy();
    }
}
