package com.tarangam.radio;

import android.Manifest;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/** Bridge between the web app and the native ExoPlayer foreground service. */
@CapacitorPlugin(
        name = "RadioService",
        permissions = {@Permission(strings = {Manifest.permission.POST_NOTIFICATIONS}, alias = "notifications")}
)
public class RadioServicePlugin extends Plugin {
    private static RadioServicePlugin instance;

    @Override
    public void load() { instance = this; }

    static void emitAction(String action) {
        if (instance == null) return;
        JSObject o = new JSObject();
        o.put("action", action);
        instance.notifyListeners("action", o);
    }

    static void emitState(String state, String message) {
        if (instance == null) return;
        JSObject o = new JSObject();
        o.put("state", state);
        if (message != null) o.put("message", message);
        instance.notifyListeners("state", o);
    }

    static void emitStation(String id, String skippedFrom) {
        if (instance == null) return;
        JSObject o = new JSObject();
        o.put("id", id);
        if (skippedFrom != null) o.put("skippedFrom", skippedFrom);
        instance.notifyListeners("station", o);
    }

    static void emitLive(boolean canRewind, int behind) {
        if (instance == null) return;
        JSObject o = new JSObject();
        o.put("canRewind", canRewind);
        o.put("behind", behind);
        instance.notifyListeners("live", o);
    }

    static void emitTitle(String title, String artist) {
        if (instance == null) return;
        JSObject o = new JSObject();
        o.put("title", title);
        if (artist != null) o.put("artist", artist);
        instance.notifyListeners("title", o);
    }

    private void send(PluginCall call, Intent i, boolean foregroundStart) {
        Context ctx = getContext();
        try {
            if (foregroundStart) ContextCompat.startForegroundService(ctx, i);
            else ctx.startService(i);
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    private Intent intent(String action) {
        return new Intent(getContext(), RadioService.class).setAction(action);
    }

    @PluginMethod
    public void setQueue(PluginCall call) {
        Intent i = intent(RadioService.ACTION_QUEUE)
                .putExtra("queue", call.getArray("items").toString())
                .putExtra("autoSkip", Boolean.TRUE.equals(call.getBoolean("autoSkip", true)));
        if (call.getArray("favorites") != null) i.putExtra("favs", call.getArray("favorites").toString());
        send(call, i, false);
    }

    @PluginMethod
    public void load(PluginCall call) {
        Intent i = intent(RadioService.ACTION_LOAD)
                .putExtra("id", call.getString("id"))
                .putExtra("url", call.getString("url"))
                .putExtra("title", call.getString("title", "KVR"))
                .putExtra("subtitle", call.getString("subtitle", ""))
                .putExtra("volume", call.getFloat("volume", 1f));
        send(call, i, true);
    }

    @PluginMethod
    public void play(PluginCall call) { send(call, intent(RadioService.ACTION_PLAY), true); }

    @PluginMethod
    public void pause(PluginCall call) { send(call, intent(RadioService.ACTION_PAUSE), false); }

    @PluginMethod
    public void setVolume(PluginCall call) {
        send(call, intent(RadioService.ACTION_VOLUME).putExtra("volume", call.getFloat("volume", 1f)), false);
    }

    @PluginMethod
    public void update(PluginCall call) {
        send(call, intent(RadioService.ACTION_META)
                .putExtra("title", call.getString("title"))
                .putExtra("subtitle", call.getString("subtitle")), false);
    }

    @PluginMethod
    public void rewind(PluginCall call) {
        long ms = (long) (1000 * (call.getFloat("seconds", 15f)));
        send(call, intent(RadioService.ACTION_REWIND).putExtra("ms", ms), false);
    }

    @PluginMethod
    public void goLive(PluginCall call) { send(call, intent(RadioService.ACTION_GOLIVE), false); }

    @PluginMethod
    public void stop(PluginCall call) { send(call, intent(RadioService.ACTION_STOP), false); }

    /** What the native player is doing right now (it can be playing already if started from the widget). */
    @PluginMethod
    public void getState(PluginCall call) {
        JSObject o = new JSObject();
        String id = RadioService.sId;
        String st = RadioService.sState;
        o.put("active", id != null && !"idle".equals(st));
        o.put("state", st);
        o.put("id", id);
        call.resolve(o);
    }

    /** Asks the launcher to add the home-screen widget (Android 8+). */
    @PluginMethod
    public void pinWidget(PluginCall call) {
        boolean ok = false;
        try {
            AppWidgetManager m = AppWidgetManager.getInstance(getContext());
            if (Build.VERSION.SDK_INT >= 26 && m.isRequestPinAppWidgetSupported()) {
                ok = m.requestPinAppWidget(new ComponentName(getContext(), RadioWidgetProvider.class), null, null);
            }
        } catch (Exception ignored) { }
        JSObject o = new JSObject();
        o.put("supported", ok);
        call.resolve(o);
    }

    @PluginMethod
    public void requestNotifications(PluginCall call) {
        if (Build.VERSION.SDK_INT < 33 || getPermissionState("notifications") == PermissionState.GRANTED) {
            JSObject o = new JSObject();
            o.put("granted", true);
            call.resolve(o);
            return;
        }
        requestPermissionForAlias("notifications", call, "notificationsCallback");
    }

    @PermissionCallback
    private void notificationsCallback(PluginCall call) {
        JSObject o = new JSObject();
        o.put("granted", getPermissionState("notifications") == PermissionState.GRANTED);
        call.resolve(o);
    }
}
