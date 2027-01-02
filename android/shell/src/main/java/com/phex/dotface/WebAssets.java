package com.phex.dotface;

import android.content.ContentUris;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.res.AssetFileDescriptor;
import android.net.Uri;
import android.provider.MediaStore;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;

import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * The app's own web files (copied into the APK's assets/web at build time),
 * served at https://appassets.androidplatform.net/assets/web/..., with the
 * types that modules and WebAssembly need, and with byte ranges, so a song's
 * position bar can jump around in a bundled song.
 *
 * Two more ways out for the music library (src/audio/library.js):
 *   /net/?u=<address>     a song or a catalog's answer from the web, read by
 *                         the app, so the page can read its bytes whatever
 *                         the site allows browsers (only the catalog sites
 *                         in NET_HOSTS)
 *   /phone/audio/<id>     a song on the phone, by its MediaStore id (needs
 *                         the music permission SingActivity asks for)
 *
 * Installed packs (Packs.java) are served from the app's files at
 * assets/web/packs/<id>/..., where they sit in the repo.
 *
 * The app's big files (3D models, music, the voice filter) are not in the APK:
 * open() downloads them once (ResFiles.java, docs/resources.md).
 *
 * And libraries a page imports from jsdelivr (the dice table's three.js and
 * cannon-es) come from the APK when the build put them there (assets
 * web/vendor/npm/..., fetched by android/tools/fetch-vendor.sh), so those
 * pages work offline; anything not bundled still comes from the web.
 */
final class WebAssets {
    static final String HOST = "appassets.androidplatform.net";
    static final String ROOT = "https://" + HOST + "/assets/web/";

    /** The sites /net/ may read: the music catalogs and where their songs are kept. */
    static final List<String> NET_HOSTS = Arrays.asList(
            "openverse.org", "jamendo.com", "ccmixter.org", "archive.org",
            "wikimedia.org", "freesound.org", "wikipedia.org");

    private WebAssets() { }

    /**
     * Keeps the app's WebViews on the app's own pages: a link to anywhere
     * else (a song's page, a licence, from the Library or the speech bubble)
     * opens in the phone's browser instead of replacing the page, which
     * left the app with no way back. For shouldOverrideUrlLoading.
     */
    static boolean openOutside(Context c, WebResourceRequest request) { return openOutside(c, request, HOST); }

    /** The same for a page that lives at another address of ours (a pack in Pointella Launcher). */
    static boolean openOutside(Context c, WebResourceRequest request, String host) {
        Uri url = request.getUrl();
        if (host.equals(url.getHost())) return false;
        String scheme = url.getScheme();
        if (!"http".equals(scheme) && !"https".equals(scheme)) return true; // nothing else is followed
        try {
            c.startActivity(new Intent(Intent.ACTION_VIEW, url).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (ActivityNotFoundException e) {
            Toasts.show(c, "No browser to open " + url.getHost());
        }
        return true;
    }

    /** A link a page hands over itself (the IG event's sheet, a setup doc): only https, in the browser. */
    static void openOutside(Context c, String address) {
        Uri url = address == null ? null : Uri.parse(address);
        if (url == null || !"https".equals(url.getScheme()) || HOST.equals(url.getHost())) return;
        try {
            c.startActivity(new Intent(Intent.ACTION_VIEW, url).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (ActivityNotFoundException e) {
            Toasts.show(c, "No browser to open " + url.getHost());
        }
    }

    /** The answer for a request to the app's files, or null to let the WebView fetch it from the web. */
    static WebResourceResponse respond(Context c, WebResourceRequest request) {
        Uri url = request.getUrl();
        String path = url.getPath();
        String vendor = vendorAsset(url.getHost(), path);
        if (vendor != null) return vendor(c, vendor);
        if (!HOST.equals(url.getHost()) || path == null) return null;
        if (path.equals("/net/") || path.equals("/net")) return net(url.getQueryParameter("u"), request);
        if (path.startsWith("/phone/audio/")) return phoneSong(c, path.substring("/phone/audio/".length()), request);
        if (!path.startsWith("/assets/")) return null;
        path = path.substring("/assets/".length());
        WebResourceResponse pack = packFile(c, path);
        if (pack != null) return pack;
        return serve(path, rangeOf(request), new Files() {
            @Override public InputStream open(String p) throws IOException { return WebAssets.open(c, p); }
            @Override public long length(String p) { return WebAssets.length(c, p); }
        });
    }

    /** Where a page's files come from: the app itself, or a pack (PackStore.Open). */
    interface Files {
        InputStream open(String path) throws IOException;
        /** The file's size, or -1 when nobody knows it cheaply. */
        long length(String path);
    }

    /** The answer for one of our files, with its type and in byte ranges. */
    static WebResourceResponse serve(String path, String range, Files files) {
        Map<String, String> headers = new HashMap<>();
        headers.put("Accept-Ranges", "bytes");
        headers.put("Cache-Control", "no-cache");
        String mime = mime(path);
        try {
            if (range != null && range.startsWith("bytes=")) {
                long length = files.length(path);
                if (length >= 0) return slice(files.open(path), mime, headers, range, length);
            }
            InputStream in = files.open(path);
            long length = files.length(path);
            if (length >= 0) headers.put("Content-Length", String.valueOf(length));
            return new WebResourceResponse(mime, null, 200, "OK", headers, in);
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", null, 404, "Not found", headers, null);
        }
    }

    /** The CDN host whose /npm/ files the APK may carry. */
    static final String CDN = "cdn.jsdelivr.net";

    /**
     * The asset that stands in for a CDN library file (web/vendor/npm/...),
     * or null when the address is not one: other hosts, other paths, or a
     * path that tries to climb out with "..".
     */
    /**
     * An installed pack's file (Packs.java): files/packs/<id>/..., served where it
     * sits in the repo (assets/web/packs/<id>/...). Null when the path is not a
     * pack's. Every WebView's asset handler asks this first: the floater's own
     * handler did not, so Herd Guard "did not load" there (Phex 2026-12-14).
     */
    static WebResourceResponse packFile(Context c, String assetPath) {
        String pack = Packs.packPath(assetPath);
        if (pack == null) return null;
        Map<String, String> headers = new HashMap<>();
        headers.put("Cache-Control", "no-cache");
        java.io.File f = new java.io.File(Packs.dir(c), pack);
        try {
            if (f.isFile()) {
                headers.put("Content-Length", String.valueOf(f.length()));
                return new WebResourceResponse(mime(assetPath), null, 200, "OK", headers, new java.io.FileInputStream(f));
            }
        } catch (IOException e) { /* then as any missing file */ }
        return new WebResourceResponse("text/plain", null, 404, "Not installed", headers, null);
    }

    static String vendorAsset(String host, String path) {
        if (host == null || path == null || !CDN.equals(host.toLowerCase(Locale.ROOT))) return null;
        if (!path.startsWith("/npm/") || path.contains("..") || path.contains("//") || path.contains("\\")) return null;
        return "web/vendor" + path;
    }

    /** A bundled library file, open to every page (module scripts load with CORS); null = fetch it from the web. */
    private static WebResourceResponse vendor(Context c, String asset) {
        try {
            return library(asset, own(c, asset));
        } catch (IOException e) {
            return null;
        }
    }

    /** A library file for every page that asks. */
    static WebResourceResponse library(String path, InputStream in) {
        Map<String, String> headers = new HashMap<>();
        headers.put("Access-Control-Allow-Origin", "*");
        headers.put("Cache-Control", "max-age=31536000");
        return new WebResourceResponse(mime(path), null, 200, "OK", headers, in);
    }

    /** The asked byte range of a stream of the given length. */
    private static WebResourceResponse slice(InputStream in, String mime, Map<String, String> headers,
                                             String range, long length) throws IOException {
        String[] ends = range.substring("bytes=".length()).split(",")[0].trim().split("-", -1);
        long from, to;
        if (ends[0].isEmpty()) { // the last N bytes
            long n = Long.parseLong(ends[1]);
            from = Math.max(0, length - n);
            to = length - 1;
        } else {
            from = Long.parseLong(ends[0]);
            to = ends.length > 1 && !ends[1].isEmpty() ? Math.min(Long.parseLong(ends[1]), length - 1) : length - 1;
        }
        if (from >= length || from > to) {
            in.close();
            headers.put("Content-Range", "bytes */" + length);
            return new WebResourceResponse(mime, null, 416, "Range Not Satisfiable", headers, null);
        }
        long skipped = 0;
        while (skipped < from) {
            long s = in.skip(from - skipped);
            if (s <= 0) break;
            skipped += s;
        }
        headers.put("Content-Range", "bytes " + from + "-" + to + "/" + length);
        headers.put("Content-Length", String.valueOf(to - from + 1));
        return new WebResourceResponse(mime, null, 206, "Partial Content", headers, new Limited(in, to - from + 1));
    }

    static String rangeOf(WebResourceRequest request) {
        String range = request.getRequestHeaders().get("Range");
        return range != null ? range : request.getRequestHeaders().get("range");
    }

    static boolean netAllowed(String address) {
        if (address == null) return false;
        Uri u = Uri.parse(address);
        String host = u.getHost();
        if (host == null || !("https".equals(u.getScheme()) || "http".equals(u.getScheme()))) return false;
        host = host.toLowerCase(Locale.ROOT);
        for (String h : NET_HOSTS) if (host.equals(h) || host.endsWith("." + h)) return true;
        return false;
    }

    /** A web address read by the app, with the byte range the page asked for. */
    private static WebResourceResponse net(String address, WebResourceRequest request) {
        Map<String, String> headers = new HashMap<>();
        headers.put("Access-Control-Allow-Origin", "*");
        if (!netAllowed(address)) {
            return new WebResourceResponse("text/plain", null, 403, "Not a music catalog", headers, null);
        }
        try {
            HttpURLConnection con = open(address, rangeOf(request), 0);
            int code = con.getResponseCode();
            String type = con.getContentType();
            String mime = type == null ? "application/octet-stream" : type.split(";")[0].trim();
            String charset = type != null && type.contains("charset=") ? type.substring(type.indexOf("charset=") + 8).trim() : null;
            for (String h : new String[] { "Content-Length", "Content-Range", "Accept-Ranges" }) {
                String v = con.getHeaderField(h);
                if (v != null) headers.put(h, v);
            }
            InputStream in = code >= 400 ? con.getErrorStream() : con.getInputStream();
            String reason = con.getResponseMessage();
            return new WebResourceResponse(mime, charset, code, reason == null || reason.isEmpty() ? "OK" : reason, headers, in);
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", null, 502, "Not reached", headers, null);
        }
    }

    /** Follows redirects (also http to https, which Java does not), but only to allowed sites. */
    private static HttpURLConnection open(String address, String range, int hops) throws IOException {
        if (hops > 5 || !netAllowed(address)) throw new IOException("redirected away");
        HttpURLConnection con = (HttpURLConnection) new URL(address).openConnection();
        con.setInstanceFollowRedirects(false);
        con.setConnectTimeout(15000);
        con.setReadTimeout(30000);
        con.setRequestProperty("User-Agent", "Pointella/1 (Android)");
        if (range != null) con.setRequestProperty("Range", range);
        int code = con.getResponseCode();
        String next = con.getHeaderField("Location");
        if (code >= 300 && code < 400 && next != null) {
            next = new URL(new URL(address), next).toString();
            con.disconnect();
            return open(next, range, hops + 1);
        }
        return con;
    }

    /** A song on the phone, by its MediaStore id, with byte ranges. */
    private static WebResourceResponse phoneSong(Context c, String id, WebResourceRequest request) {
        Map<String, String> headers = new HashMap<>();
        headers.put("Accept-Ranges", "bytes");
        try {
            Uri song = ContentUris.withAppendedId(MediaStore.Audio.Media.EXTERNAL_CONTENT_URI, Long.parseLong(id));
            String mime = c.getContentResolver().getType(song);
            if (mime == null) mime = "audio/mpeg";
            long length = -1;
            try (AssetFileDescriptor fd = c.getContentResolver().openAssetFileDescriptor(song, "r")) {
                if (fd != null) length = fd.getLength();
            }
            InputStream in = c.getContentResolver().openInputStream(song);
            if (in == null) throw new IOException("no song");
            String range = rangeOf(request);
            if (range != null && range.startsWith("bytes=") && length >= 0) return slice(in, mime, headers, range, length);
            if (length >= 0) headers.put("Content-Length", String.valueOf(length));
            return new WebResourceResponse(mime, null, 200, "OK", headers, in);
        } catch (IOException | NumberFormatException | SecurityException e) {
            return new WebResourceResponse("text/plain", null, 404, "Not found", headers, null);
        }
    }

    /**
     * One of the app's own files (web/...): from the APK, or a big one kept out
     * of it (ResFiles), which downloads on its first read when it is not on the
     * phone yet. Every reader of the app's files comes through here.
     */
    static InputStream open(Context c, String path) throws IOException {
        try {
            return own(c, path);
        } catch (IOException e) {
            ResFiles res = ResFiles.of(c);
            ResFiles.Entry big = res == null ? null : res.find(path);
            if (big == null) throw e;
            return res.open(big);
        }
    }

    /** A file of the set of pages and scripts in use (WebSet), or of the APK: never both mixed. */
    static InputStream own(Context c, String path) throws IOException {
        WebSet.Set set = path.startsWith("web/") ? WebSet.active(c) : null;
        if (set == null) return c.getAssets().open(path);
        WebSet.Item it = set.find(path);
        if (it == null) throw new java.io.FileNotFoundException(path);
        return it.stay ? c.getAssets().open(path) : new java.io.FileInputStream(set.file(path));
    }

    /** Does the app have this file, in the APK or to download? (Downloads nothing.) */
    static boolean has(Context c, String path) {
        try (InputStream in = own(c, path)) {
            return in.read() >= 0;
        } catch (IOException e) {
            ResFiles res = ResFiles.of(c);
            return res != null && res.find(path) != null;
        }
    }

    /** Is it on the phone now, so that opening it needs no download? */
    static boolean here(Context c, String path) {
        ResFiles res = ResFiles.of(c);
        ResFiles.Entry big = res == null ? null : res.find(path);
        return big == null || res.has(big);
    }

    /** The file's size, or -1 when the APK keeps it compressed (only stored files say it cheaply). */
    private static long length(Context c, String path) {
        WebSet.Set set = path.startsWith("web/") ? WebSet.active(c) : null;
        WebSet.Item it = set == null ? null : set.find(path);
        if (it != null) return it.size;
        try (AssetFileDescriptor fd = c.getAssets().openFd(path)) {
            return fd.getLength();
        } catch (IOException e) {
            ResFiles res = ResFiles.of(c);
            ResFiles.Entry big = res == null ? null : res.find(path);
            return big == null ? -1 : big.size;
        }
    }

    static String mime(String path) {
        String p = path.toLowerCase(Locale.ROOT);
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js") || p.endsWith(".mjs")) return "text/javascript";
        if (p.endsWith(".wasm")) return "application/wasm";
        if (p.endsWith(".mp3")) return "audio/mpeg";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".ttf")) return "font/ttf";
        if (p.endsWith(".jpg")) return "image/jpeg";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".svg")) return "image/svg+xml";
        return "application/octet-stream";
    }

    /** At most n bytes of a stream. */
    private static final class Limited extends InputStream {
        private final InputStream in;
        private long left;
        Limited(InputStream in, long n) { this.in = in; this.left = n; }
        @Override public int read() throws IOException {
            if (left <= 0) return -1;
            int b = in.read();
            if (b >= 0) left--;
            return b;
        }
        @Override public int read(byte[] b, int off, int len) throws IOException {
            if (left <= 0) return -1;
            int n = in.read(b, off, (int) Math.min(len, left));
            if (n > 0) left -= n;
            return n;
        }
        @Override public void close() throws IOException { in.close(); }
    }
}
