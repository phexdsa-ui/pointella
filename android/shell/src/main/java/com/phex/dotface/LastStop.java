package com.phex.dotface;

import android.app.ActivityManager;
import android.app.ApplicationExitInfo;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.os.Build;
import android.util.Log;
import android.webkit.WebView;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * Why the app stopped the last time (docs/app-updates.md, "When an app stops"). Phex 2026-12-30: "it froze and i got a button to close it".
 * Android 11 and newer keeps that for every app, for a freeze with what each thread was doing. The page offers it to be shared
 * (games/lms/last-stop.js); nothing is sent by itself. What the page was at (doing) is kept with it.
 */
final class LastStop {
    static final int MOST = 24000; // letters of a report: a share sheet and a chat still take it
    private static final String TAG = "LastStop", PREFS = "last-stop", SEEN = "seen", PAGE = "page", PAGE_AT = "pageAt", DOING = "doing";

    private LastStop() {}

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    /** The report of the newest stop nobody has seen yet, or "". */
    static String report(Context c) {
        SharedPreferences p = prefs(c);
        long seen = p.getLong(SEEN, 0), pageAt = p.getLong(PAGE_AT, 0);
        String page = pageAt > seen ? time(pageAt) + "\n" + p.getString(PAGE, "") + "\n" : "";
        String app = Build.VERSION.SDK_INT >= 30 ? fromAndroid(c, seen) : "";
        return page.isEmpty() && app.isEmpty() ? "" : cut(head(c) + page + app, MOST);
    }

    /** It was shown: not again. */
    static void seen(Context c) { prefs(c).edit().putLong(SEEN, System.currentTimeMillis()).apply(); }

    /** The page's own process ended while the app went on. */
    static void pageGone(Context c, boolean crashed) {
        prefs(c).edit().putLong(PAGE_AT, System.currentTimeMillis())
                .putString(PAGE, crashed ? "The page's process crashed" : "Android ended the page's process (memory)").apply();
    }

    /**
     * What the page is at now, on the disk at once: a freeze gives no time later. (Android keeps such a note with its record too, but the
     * WebView writes its own version there: the first real report, 2026-12-30.)
     */
    static void doing(Context c, String what) {
        if (what != null) prefs(c).edit().putString(DOING, time(System.currentTimeMillis()) + " " + cut(what, 200)).commit();
    }

    @android.annotation.TargetApi(30)
    private static String fromAndroid(Context c, long seen) {
        try {
            for (ApplicationExitInfo i : c.getSystemService(ActivityManager.class).getHistoricalProcessExitReasons(null, 0, 16)) { // the newest first
                if (i.getTimestamp() <= seen) break;
                String why = why(i.getReason(), i.getImportance() <= ActivityManager.RunningAppProcessInfo.IMPORTANCE_FOREGROUND);
                if (why == null) continue;
                String trace = "";
                if (i.getReason() == ApplicationExitInfo.REASON_ANR) try (InputStream in = i.getTraceInputStream()) { trace = in == null ? "no trace" : threads(read(in)); }
                return time(i.getTimestamp()) + "\n" + why + " (" + i.getReason() + ", " + i.getStatus() + ")\n" + "last at: " + prefs(c).getString(DOING, "?") + "\n"
                        + "memory: " + i.getPss() / 1024 + " MB pss, " + i.getRss() / 1024 + " MB rss\n" + i.getDescription() + "\n\n" + trace;
            }
        } catch (IOException | RuntimeException e) { Log.w(TAG, "no reason", e); }
        return "";
    }

    /** The reason in words; null for a stop nobody minds (closed by hand, an update, put away in the background). */
    static String why(int reason, boolean inFront) {
        switch (reason) {
            case 6: return "The app froze";
            case 4: return "The app crashed";
            case 5: return "The app crashed in native code";
            case 3: return inFront ? "Android needed the memory" : null;
            case 2: return inFront ? "The app was killed" : null;
            case 9: return "The app used too much";
            default: return null;
        }
    }

    /** From a freeze's trace: the main thread first, then those that draw, then the others that have code of ours or wait for a lock. */
    static String threads(String trace) {
        StringBuilder main = new StringBuilder(), draw = new StringBuilder(), rest = new StringBuilder();
        for (String block : trace.split("\\n\\s*\\n")) {
            String t = lean(block);
            if (t.isEmpty()) continue;
            String name = t.substring(1, Math.max(1, t.indexOf('"', 1)));
            StringBuilder to = name.equals("main") ? main : name.matches("(?i).*(gpu|render|chrome|viz|compositor|javabridge).*") ? draw
                    : t.contains("com.phex") || t.contains("waiting to lock") ? rest : null;
            if (to != null) to.append(t.length() > 5000 ? t.substring(0, 5000) : t).append("\n\n");
        }
        String all = main.toString() + draw + rest;
        return all.isEmpty() ? cut(trace, 6000) : all;
    }

    /** One thread's lines, shorter: from its name on (the main thread stands right under a heading), without the ids and paths of the libraries. */
    static String lean(String block) {
        int from = block.startsWith("\"") ? 0 : block.indexOf("\n\"") + 1;
        if (from == 0 && !block.startsWith("\"")) return "";
        return block.substring(from).trim().replaceAll(" \\(BuildId: \\w+\\)", "").replaceAll("/data/app/\\S*/", "").replaceAll("(?m)^  \\| (group|stack|held|schedstat).*\\n", "");
    }

    static String cut(String s, int most) { return s.length() <= most ? s : s.substring(0, most) + "\n(cut)"; }

    private static String read(InputStream in) throws IOException {
        StringBuilder s = new StringBuilder();
        try (BufferedReader r = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
            char[] b = new char[8192];
            for (int n; s.length() < 4_000_000 && (n = r.read(b)) > 0; ) s.append(b, 0, n);
        }
        return s.toString();
    }

    private static String head(Context c) {
        PackageInfo w = WebView.getCurrentWebViewPackage();
        String build = "?";
        try { build = "" + ReleaseCheck.versionCode(c); } catch (android.content.pm.PackageManager.NameNotFoundException e) { /* our own package is there */ }
        return c.getPackageName() + " " + build + ", Android " + Build.VERSION.RELEASE + ", " + Build.MANUFACTURER + " " + Build.MODEL
                + ", WebView " + (w == null ? "?" : w.versionName) + "\n";
    }

    private static String time(long at) { return new SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.ROOT).format(new Date(at)); }
}
