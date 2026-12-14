package com.phex.dotface;

import android.content.Context;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.os.Build;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Which build a GitHub release of this repo holds: the workflow
 * (.github/workflows/android-overlay.yml) writes "versionCode N" into the
 * notes of every release ("app" = Pointella, "dice" = the dice app).
 */
final class ReleaseCheck {
    static final String REPO = "phexdsa-ui/pointella";
    private static final Pattern VERSION = Pattern.compile("versionCode (\\d+)");

    private ReleaseCheck() { }

    /** The release's JSON address on the GitHub API. */
    static String releaseUrl(String tag) { return "https://api.github.com/repos/" + REPO + "/releases/tags/" + tag; }

    /** Where a release's file downloads from. */
    static String downloadUrl(String tag, String file) { return "https://github.com/" + REPO + "/releases/download/" + tag + "/" + file; }

    /** "versionCode N" in the release's JSON (its notes), or -1. */
    static long parse(String json) {
        if (json == null) return -1;
        Matcher m = VERSION.matcher(json);
        if (!m.find()) return -1;
        try {
            return Long.parseLong(m.group(1));
        } catch (NumberFormatException e) {
            return -1;
        }
    }

    /** The build number people see: the versionCode without its 10000 offset. */
    static long build(long versionCode) { return versionCode - 10000; }

    /** Is there a newer build than this one? Unknown (-1) never is. */
    static boolean newer(long latest, long mine) { return mine > 0 && latest > mine; }

    /** The page's message: {"latest":N,"mine":N,"build":N}. */
    static String message(long latest, long mine) {
        return "{\"latest\":" + latest + ",\"mine\":" + mine + ",\"build\":" + build(latest) + "}";
    }

    /** The same with the app's name, for the update bubble's words ("A new Pointella Tower is out"). */
    static String message(long latest, long mine, String name) {
        String m = message(latest, mine);
        return m.substring(0, m.length() - 1) + ",\"name\":" + SelfUpdate.quote(name) + "}";
    }

    @SuppressWarnings("deprecation")
    static long versionCode(Context ctx) throws PackageManager.NameNotFoundException {
        PackageInfo info = ctx.getPackageManager().getPackageInfo(ctx.getPackageName(), 0);
        return Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : info.versionCode;
    }

    /** The release's versionCode, read from the web (call it off the main thread). */
    static long latest(String tag) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(releaseUrl(tag)).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(30000);
        c.setRequestProperty("User-Agent", "Pointella-updater");
        c.setRequestProperty("Accept", "application/vnd.github+json");
        try {
            if (c.getResponseCode() / 100 != 2) throw new IOException("HTTP " + c.getResponseCode());
            try (InputStream in = c.getInputStream()) {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buf = new byte[8192];
                for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
                long v = parse(out.toString(StandardCharsets.UTF_8.name()));
                if (v < 0) throw new IOException("the release names no version");
                return v;
            }
        } finally {
            c.disconnect();
        }
    }
}
