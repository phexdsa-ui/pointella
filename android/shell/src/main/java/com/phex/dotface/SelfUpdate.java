package com.phex.dotface;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.util.Log;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * An app updates itself from a GitHub release of this repo, telling the page
 * each step for the update speech bubble (src/app/update-notice.js) and the
 * face's scan (src/app/update-scan.js). Pointella (Updater, android/app) and
 * the standalone apps (DiceActivity: Pointella Dice, Pointella Tower) share
 * it: the steps' JSON, the download into Android's installer, the answer.
 *
 * Every APK comes back by itself after its update (Phex 2026-12-16: "like
 * update check standard for all APKs"). Pointella has Updater.Restarter; the
 * standalone apps have Restarter here, listed in the shell's manifest so any
 * app built on the shell gets it.
 *
 * A step: {"stage":..., "build":N, "pct":P, "text":...}. stage: check
 * (looking), download (pct 0..100, -1 = size not known), install (handed to
 * Android), ask (the person must do something first, text says what), fail
 * (text says why), uptodate.
 */
final class SelfUpdate {
    private static final String TAG = "PointellaSelfUpdate";
    private static volatile boolean busy;

    /** Where the steps go: the page that shows the bubble. */
    interface Progress { void step(String json); }

    /** Who hears Done's answer (fail, cancelled); null = nobody listens. */
    static volatile Progress listener;

    private SelfUpdate() { }

    static String step(String stage, long build, int pct, String text) {
        StringBuilder b = new StringBuilder("{\"stage\":").append(quote(stage))
                .append(",\"build\":").append(Math.max(0, build))
                .append(",\"pct\":").append(pct);
        if (text != null) b.append(",\"text\":").append(quote(text));
        return b.append('}').toString();
    }

    /** Whole percent of done out of total, 0..100; -1 when the total is not known. */
    static int percent(long done, long total) {
        if (total <= 0) return -1;
        return (int) Math.max(0, Math.min(100, done * 100 / total));
    }

    /** A JSON string (no org.json: the JVM tests have no Android). */
    static String quote(String s) {
        StringBuilder b = new StringBuilder("\"");
        for (char c : s.toCharArray()) {
            if (c == '"' || c == '\\') b.append('\\').append(c);
            else if (c == '\n') b.append("\\n");
            else if (c < 0x20 || c == 0x2028 || c == 0x2029) b.append(String.format("\\u%04x", (int) c));
            else b.append(c);
        }
        return b.append('"').toString();
    }

    /** The words of the "ask" step and toast: the person allows installing first. */
    static String allowText(String name) { return "Allow " + name + " to install apps, then tap here again"; }

    private static void tell(Progress p, String json) {
        if (p == null) return;
        try { p.step(json); } catch (RuntimeException e) { Log.w(TAG, "progress", e); }
    }

    /**
     * A standalone app's whole update: the newest build of release tag, its
     * file apk, installed over this app. name is the app's name for the words.
     * Steps go to p (and Done's answer to listener).
     */
    static void run(Context app, String tag, String apk, String name, Progress p) {
        Context ctx = app.getApplicationContext();
        if (busy) return;
        busy = true;
        tell(p, step("check", 0, -1, null));
        new Thread(() -> {
            long latest = 0;
            try {
                long apkHas = ReleaseCheck.versionCode(ctx), mine = WebSet.known(ctx, apkHas);
                WebSet.Newest newest = WebSet.newest(ctx, tag);
                latest = newest.version;
                if (latest <= mine) {
                    tell(p, step("uptodate", ReleaseCheck.build(WebSet.build(ctx, apkHas)), -1, null));
                    return;
                }
                if (WebSet.update(ctx, newest.tag, p)) return; // only pages changed: no install
                if (Build.VERSION.SDK_INT >= 26 && !ctx.getPackageManager().canRequestPackageInstalls()) {
                    tell(p, step("ask", ReleaseCheck.build(latest), -1, allowText(name)));
                    ctx.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                            Uri.parse("package:" + ctx.getPackageName())).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                    return;
                }
                install(ctx, ReleaseCheck.downloadUrl(newest.tag, apk), apk, ReleaseCheck.build(latest), p, Done.class,
                        () -> restartAfterUpdate(ctx, true));
            } catch (Exception e) {
                Log.w(TAG, "update", e);
                tell(p, step("fail", latest > 0 ? ReleaseCheck.build(latest) : 0, -1, String.valueOf(e.getMessage())));
            } finally {
                busy = false;
            }
        }, "self-update").start();
    }

    /**
     * Tries a branch before it is merged: the signed pages of its preview
     * release (WebSet), nothing else of it, and never its APK. They must fit
     * this app and be newer than what it has. WebSet.leave goes back.
     */
    static void runBranch(Context app, String tag, Progress p) {
        Context ctx = app.getApplicationContext();
        if (busy || !WebSet.isPreview(tag)) return;
        busy = true;
        tell(p, step("check", 0, -1, null));
        new Thread(() -> {
            try {
                if (!WebSet.update(ctx, tag, p)) tell(p, step("fail", 0, -1, "This branch does not fit the app"));
            } finally {
                busy = false;
            }
        }, "self-update").start();
    }

    /** Connected, headers set first (they can't be set once it is connected). */
    static HttpURLConnection open(String url, String accept) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(30000);
        c.setInstanceFollowRedirects(true);
        c.setRequestProperty("User-Agent", "Pointella-updater");
        if (accept != null) c.setRequestProperty("Accept", accept);
        if (c.getResponseCode() / 100 != 2) throw new IOException("HTTP " + c.getResponseCode());
        return c;
    }

    /**
     * Streams the APK at url into a PackageInstaller session, telling the
     * download's percent, and commits it; done hears Android's answer.
     * beforeCommit (may be null) runs just before Android takes over.
     */
    static void install(Context ctx, String url, String file, long build, Progress p,
                        Class<? extends BroadcastReceiver> done, Runnable beforeCommit) throws IOException {
        PackageInstaller pi = ctx.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams params = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        params.setAppPackageName(ctx.getPackageName());
        if (Build.VERSION.SDK_INT >= 31) params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
        int id = pi.createSession(params);
        try (PackageInstaller.Session session = pi.openSession(id)) {
            HttpURLConnection c = open(url, null);
            long total = c.getContentLengthLong();
            try (InputStream in = c.getInputStream(); OutputStream out = session.openWrite(file, 0, total)) {
                byte[] buf = new byte[64 * 1024];
                long got = 0;
                int told = Integer.MIN_VALUE;
                tell(p, step("download", build, percent(0, total), null));
                for (int n; (n = in.read(buf)) > 0; ) {
                    out.write(buf, 0, n);
                    got += n;
                    int pct = percent(got, total);
                    if (pct != told) { tell(p, step("download", build, pct, null)); told = pct; }
                }
                session.fsync(out);
            } finally {
                c.disconnect();
            }
            if (beforeCommit != null) beforeCommit.run();
            Intent answer = new Intent(ctx, done);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
            tell(p, step("install", build, -1, null));
            session.commit(PendingIntent.getBroadcast(ctx, id, answer, flags).getIntentSender());
        } catch (IOException | RuntimeException e) {
            pi.abandonSession(id);
            throw e;
        }
    }

    /** Android's answer: the step for the bubble, or null when there is nothing to say. */
    static String answer(int status, String msg) {
        if (status == PackageInstaller.STATUS_SUCCESS || status == PackageInstaller.STATUS_PENDING_USER_ACTION) return null;
        return step("fail", 0, -1, status == PackageInstaller.STATUS_FAILURE_ABORTED
                ? "cancelled" : "not installed" + (msg != null ? ": " + msg : ""));
    }

    /** Android's answer to the install: ask the person, or say why it failed. */
    public static class Done extends BroadcastReceiver {
        @Override public void onReceive(Context ctx, Intent intent) {
            int status = intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent ask = intent.getParcelableExtra(Intent.EXTRA_INTENT);
                if (ask != null) ctx.startActivity(ask.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                return;
            }
            if (status != PackageInstaller.STATUS_SUCCESS) restartAfterUpdate(ctx, false);
            String step = answer(status, intent.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE));
            if (step != null) tell(listener, step);
        }
    }

    private static final String PREFS = "self-update", RESTART = "restartAfterUpdate";
    static final String CHANNEL = "updates";
    static final int NOTE = 0x5e1f;

    private static SharedPreferences prefs(Context ctx) {
        return ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    /** Set just before Android installs the update, cleared when it fails: the app comes back after it. */
    static void restartAfterUpdate(Context ctx, boolean on) {
        prefs(ctx).edit().putBoolean(RESTART, on).commit();
    }

    /** The broadcast is "this app was replaced" and the app's own update asked to come back. */
    static boolean restartNow(String action, boolean asked) {
        return asked && Intent.ACTION_MY_PACKAGE_REPLACED.equals(action);
    }

    /** The words of the "tap to open" note, when Android keeps the app from opening itself. */
    static String updatedText(String name, long build) {
        return name + " is updated" + (build > 0 ? " to build " + build : "") + ". Tap to open it.";
    }

    /** The app opened (by itself or from the note): the note goes away. */
    static void clearNote(Context ctx) {
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm != null) nm.cancel(NOTE);
    }

    /**
     * The app was replaced: if its own update did it, it opens again. Android
     * 10 and newer let an app open a screen from the background only in some
     * cases (Pointella may: it draws over other apps; the standalone apps
     * usually may not), so a note says it is updated too, and a tap on it
     * opens the app; the app takes the note away when it opens (clearNote).
     */
    public static class Restarter extends BroadcastReceiver {
        @Override public void onReceive(Context ctx, Intent intent) {
            if (!restartNow(intent.getAction(), prefs(ctx).getBoolean(RESTART, false))) return;
            restartAfterUpdate(ctx, false);
            Intent open = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
            if (open == null) return;
            open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            if (Build.VERSION.SDK_INT >= 29) note(ctx, open);
            try {
                ctx.startActivity(open);
            } catch (RuntimeException e) {
                Log.w(TAG, "restart after update", e);
            }
        }

        private static void note(Context ctx, Intent open) {
            try {
                NotificationManager nm = ctx.getSystemService(NotificationManager.class);
                if (nm == null) return;
                if (Build.VERSION.SDK_INT >= 33 && !nm.areNotificationsEnabled()) return;
                nm.createNotificationChannel(new NotificationChannel(CHANNEL, "Updates", NotificationManager.IMPORTANCE_HIGH));
                CharSequence label = ctx.getApplicationInfo().loadLabel(ctx.getPackageManager());
                String name = label != null ? label.toString() : "Pointella";
                long build = ReleaseCheck.build(ReleaseCheck.versionCode(ctx));
                PendingIntent tap = PendingIntent.getActivity(ctx, NOTE, open,
                        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                nm.notify(NOTE, new Notification.Builder(ctx, CHANNEL)
                        .setSmallIcon(android.R.drawable.stat_sys_download_done)
                        .setColor(Brand.DOT)
                        .setContentTitle(name)
                        .setContentText(updatedText(name, build))
                        .setContentIntent(tap)
                        .setAutoCancel(true)
                        .build());
            } catch (Exception e) {
                Log.w(TAG, "updated note", e);
            }
        }
    }
}
