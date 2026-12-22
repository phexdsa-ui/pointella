package com.phex.dotface;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.util.Log;
import java.io.IOException;

/**
 * Settings › Update in the floater: fetches the newest Pointella from the
 * repo's "app" release (built from main by .github/workflows/android-overlay.yml,
 * whose notes say "versionCode N") and installs it over this one. Android
 * asks once to allow installing from Pointella, then shows its Update question.
 * After the update the floater starts again by itself (Restarter).
 * check() only looks, quietly: the floater then shows a speech bubble
 * (src/app/update-notice.js) whose tap runs run().
 */
final class Updater {
    private static final String TAG = "PointellaUpdate";
    private static volatile boolean busy;

    /**
     * How an update goes, for the floater's bubble (src/app/update-notice.js,
     * dotface.updating): one JSON step each time (see step()). OverlayService
     * listens while it runs; null = nobody listens.
     */
    interface Progress { void step(String json); }
    static volatile Progress listener;

    private static void tell(String json) {
        Progress p = listener;
        if (p == null) return;
        try { p.step(json); } catch (RuntimeException e) { Log.w(TAG, "progress", e); }
    }

    /** One step for the page (SelfUpdate.step, shared with the standalone apps). */
    static String step(String stage, long build, int pct, String text) { return SelfUpdate.step(stage, build, pct, text); }

    /** Whole percent of done out of total, 0..100; -1 when the total is not known. */
    static int percent(long done, long total) { return SelfUpdate.percent(done, total); }

    /** A JSON string. */
    static String quote(String s) { return SelfUpdate.quote(s); }

    private Updater() { }

    /** Checks for a newer build and installs it; says what happens in toasts. */
    static void run(Context app) {
        Context ctx = app.getApplicationContext();
        if (busy) { toast(ctx, "The update is already on its way"); return; }
        busy = true;
        tell(step("check", 0, -1, null));
        new Thread(() -> {
            long latest = 0;
            try {
                long mine = WebSet.known(ctx, ReleaseCheck.versionCode(ctx));
                WebSet.Newest newest = WebSet.newest(ctx, "app");
                latest = newest.version;
                if (latest <= mine) {
                    toast(ctx, "Pointella is up to date (build " + build(versionCode(ctx)) + ")");
                    tell(step("uptodate", build(versionCode(ctx)), -1, null));
                    return;
                }
                if (WebSet.update(ctx, newest.tag, Updater::tell)) { // only pages changed: no install
                    toast(ctx, "Pointella is updated to build " + build(latest));
                    return;
                }
                if (Build.VERSION.SDK_INT >= 26 && !ctx.getPackageManager().canRequestPackageInstalls()) {
                    toast(ctx, "Allow Pointella to install apps, then tap Update again");
                    tell(step("ask", build(latest), -1, SelfUpdate.allowText("Pointella")));
                    ctx.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                            Uri.parse("package:" + ctx.getPackageName())).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                    return;
                }
                toast(ctx, "Downloading build " + build(latest) + "…");
                install(ctx, newest.tag, build(latest));
            } catch (Exception e) {
                Log.w(TAG, "update", e);
                toast(ctx, "Update failed: " + e.getMessage());
                tell(step("fail", latest > 0 ? build(latest) : 0, -1, String.valueOf(e.getMessage())));
            } finally {
                busy = false;
            }
        }, "update").start();
    }

    /** The newest build and this one (versionCodes), for the floater's bubble. */
    interface Found { void found(long latest, long mine); }

    /** Looks for a newer build without a word: no network, no answer. */
    static void check(Context app, Found then) {
        Context ctx = app.getApplicationContext();
        new Thread(() -> {
            try {
                then.found(WebSet.newest(ctx, "app").version, WebSet.known(ctx, ReleaseCheck.versionCode(ctx)));
            } catch (Exception e) {
                Log.i(TAG, "check: " + e);
            }
        }, "update-check").start();
    }

    /** The build number people see: the versionCode without its 10000 offset. */
    static long build(long versionCode) { return versionCode - 10000; }

    /**
     * Setup's build line (Phex: show the build somewhere): this build, and
     * the newest one when it is newer; latest -1 = not known (yet).
     */
    static String buildLine(long mine, long latest) {
        if (mine <= 0) return "Build unknown";
        String line = "Build " + build(mine);
        if (latest > mine) return line + " · build " + build(latest) + " is out, tap to update";
        if (latest > 0) return line + " · the newest";
        return line;
    }

    /** The page's message for dotface.update. */
    static String message(long latest, long mine) {
        return "{\"latest\":" + latest + ",\"mine\":" + mine + "}";
    }

    /** The build in use: its pages' (WebSet) when they are newer than the APK. */
    static long versionCode(Context ctx) throws PackageManager.NameNotFoundException {
        return WebSet.build(ctx, ReleaseCheck.versionCode(ctx));
    }

    /** "versionCode N" in the release's JSON (its notes), or -1. */
    static long parseLatest(String json) { return ReleaseCheck.parse(json); }

    /** Streams the APK into Android's installer (SelfUpdate.install); the floater comes back after it. */
    private static void install(Context ctx, String tag, long build) throws IOException {
        SelfUpdate.install(ctx, ReleaseCheck.downloadUrl(tag, "pointella.apk"), "pointella.apk", build, Updater::tell, Done.class,
                () -> new Prefs(ctx).restartAfterUpdate(true));
    }

    private static void toast(Context ctx, String text) {
        new Handler(Looper.getMainLooper()).post(() -> Toasts.show(ctx, text));
    }

    /** Android's answer to the install: ask the person, or say why it failed. */
    public static class Done extends BroadcastReceiver {
        @Override public void onReceive(Context ctx, Intent intent) {
            int status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent ask = intent.getParcelableExtra(Intent.EXTRA_INTENT);
                if (ask != null) ctx.startActivity(ask.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            } else if (status != PackageInstaller.STATUS_SUCCESS) {
                new Prefs(ctx).restartAfterUpdate(false);
                String msg = intent.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE);
                Toasts.show(ctx, "Update not installed" + (msg != null ? ": " + msg : ""));
                String step = SelfUpdate.answer(status, msg);
                if (step != null) tell(step);
            }
        }
    }

    /** The app was replaced: if Update did it, the floater comes back. */
    public static class Restarter extends BroadcastReceiver {
        @Override public void onReceive(Context ctx, Intent intent) {
            if (!Intent.ACTION_MY_PACKAGE_REPLACED.equals(intent.getAction())) return;
            Prefs prefs = new Prefs(ctx);
            if (!prefs.restartAfterUpdate()) return;
            prefs.restartAfterUpdate(false);
            try {
                ctx.startActivity(new Intent(ctx, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            } catch (RuntimeException e) {
                Log.w(TAG, "restart after update", e);
            }
        }
    }
}
