package com.phex.dotface;

import android.content.Context;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Locale;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Packs: add-ons the app downloads on their own (Settings › Packs in the
 * floater, src/app/packs.js). The workflow zips every folder of packs/ into
 * the repo's "packs" release, with a catalog (packs.json: id, title, icon,
 * version, bridge, kind, entry, file, sha256, size per pack). An installed
 * pack lives in files/packs/<id>/ and WebAssets serves it at
 * assets/web/packs/<id>/, where it sits in the repo, so its imports of the
 * app's own files work unchanged.
 *
 * Safety: only this repo's release over https; a zip must match the
 * catalog's size and SHA-256; no entry may leave the pack's folder; a pack
 * carries only web files (no Java), so it can do no more than the pages can.
 */
final class Packs {
    /** The bridge level of this app: a pack that needs more waits for an update (src/app/packs.js BRIDGE). */
    static final int BRIDGE = 1;
    static final String TAG = "packs";
    static final long MAX_ZIP = 64L << 20; // 64 MiB
    static final long MAX_FILES = 2000;

    private static volatile String busy = "";
    private static volatile JSONArray catalog; // null = not looked yet

    private Packs() { }

    /**
     * How an install goes, for the floater's speech bubble (the update one,
     * src/app/update-notice.js, through dotface.updating): one JSON step each time.
     */
    interface Progress { void step(String json); }

    /**
     * One step: {"stage":"check|download|install|ready|fail","pack":id,"title":..,"pct":P,"text":..}.
     * pct -1 = not known.
     */
    static String step(String stage, String id, String title, int pct, String text) {
        try {
            JSONObject o = new JSONObject().put("stage", stage).put("pack", id).put("title", title == null ? id : title).put("pct", pct);
            if (text != null) o.put("text", text);
            return o.toString();
        } catch (JSONException e) {
            return "{\"stage\":\"" + stage + "\"}";
        }
    }

    /** Whole percent of done out of total (-1 when total is not known). */
    static int percent(long done, long total) {
        if (total <= 0) return -1;
        return (int) Math.max(0, Math.min(100, done * 100 / total));
    }

    /** Where the installed packs are. */
    static File dir(Context c) { return new File(c.getFilesDir(), "packs"); }

    /** An id is a short folder name: lower-case letters, digits, - and _. */
    static boolean validId(String id) { return id != null && id.matches("[a-z0-9][a-z0-9_-]{0,39}"); }

    /**
     * A zip entry's path inside the pack, or null when it must not be
     * written: absolute, with .. or backslashes, empty, or a hidden name.
     */
    static String safeEntry(String name) {
        if (name == null || name.isEmpty() || name.startsWith("/") || name.contains("\\") || name.contains("\0")) return null;
        if (name.length() > 200) return null;
        for (String part : name.split("/", -1)) {
            if (part.equals("..") || part.equals(".")) return null;
        }
        if (name.endsWith("/")) return name; // a folder
        String last = name.substring(name.lastIndexOf('/') + 1);
        if (last.isEmpty() || last.startsWith(".")) return null;
        return name;
    }

    /** The file an installed pack's address asks for (assets path web/packs/<id>/...), or null. */
    static String packPath(String assetPath) {
        if (assetPath == null || !assetPath.startsWith("web/packs/")) return null;
        String rest = assetPath.substring("web/packs/".length());
        int slash = rest.indexOf('/');
        if (slash <= 0 || !validId(rest.substring(0, slash))) return null;
        String inside = safeEntry(rest.substring(slash + 1));
        if (inside == null || inside.endsWith("/")) return null;
        return rest.substring(0, slash) + "/" + inside;
    }

    /** Hex SHA-256 of bytes. */
    static String sha256(byte[] bytes) {
        try {
            byte[] d = MessageDigest.getInstance("SHA-256").digest(bytes);
            StringBuilder b = new StringBuilder();
            for (byte x : d) b.append(String.format(Locale.ROOT, "%02x", x));
            return b.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    /** The catalog, once its signature is checked: a pack is code (docs/resources.md, "The key"). */
    static JSONArray signedCatalog(byte[] list, String sig, String key) throws IOException, JSONException {
        try {
            if (!WebSet.signed(list, sig, WebSet.key(key))) throw new IOException("the list of packs is not signed by us");
        } catch (java.security.GeneralSecurityException e) {
            throw new IOException(e);
        }
        return parseCatalog(new String(list, StandardCharsets.UTF_8));
    }

    /** The catalog's packs that are well formed (id, file, sha256). */
    static JSONArray parseCatalog(String json) throws JSONException {
        JSONObject root = new JSONObject(json);
        JSONArray in = root.getJSONArray("packs"), out = new JSONArray();
        for (int i = 0; i < in.length(); i++) {
            JSONObject p = in.optJSONObject(i);
            if (p == null || !validId(p.optString("id")) || !p.optString("sha256").matches("[0-9a-f]{64}")) continue;
            String file = p.optString("file");
            if (!file.matches("[A-Za-z0-9._-]+\\.zip")) continue;
            out.put(p);
        }
        return out;
    }

    /** Can this app run it? */
    static boolean fits(JSONObject pack) { return pack.optInt("bridge", 1) <= BRIDGE; }

    /** Where a catalog file downloads from. */
    static String url(String file) { return ReleaseCheck.downloadUrl("packs", file); }

    // ---------- the page's view ----------

    /** {"bridge":1,"installed":[...],"catalog":[...]|null,"busy":"id"}: for Android.packs() and dotface.packs. */
    static String state(Context c) {
        try {
            JSONObject o = new JSONObject();
            o.put("bridge", BRIDGE);
            o.put("installed", installed(c));
            o.put("catalog", catalog == null ? JSONObject.NULL : catalog);
            o.put("busy", busy);
            return o.toString();
        } catch (JSONException e) {
            return "{\"bridge\":" + BRIDGE + ",\"installed\":[],\"catalog\":null,\"busy\":\"\"}";
        }
    }

    /** Each installed pack's pack.json (with the sha256 it was installed from). */
    static JSONArray installed(Context c) {
        JSONArray out = new JSONArray();
        File[] all = dir(c).listFiles();
        if (all == null) return out;
        for (File d : all) {
            if (!d.isDirectory() || !validId(d.getName())) continue;
            try {
                JSONObject p = new JSONObject(read(new File(d, "pack.json")));
                if (!d.getName().equals(p.optString("id"))) continue;
                File sha = new File(d, ".sha256");
                if (sha.isFile()) p.put("sha256", read(sha).trim());
                out.put(p);
            } catch (IOException | JSONException e) {
                // a half-written pack: left out
            }
        }
        return out;
    }

    // ---------- look, install, remove (off the main thread) ----------

    /** Reads the release's catalog. */
    static void look() throws IOException, JSONException {
        byte[] list = download(url("packs.json"), 1 << 20);
        String sig = new String(download(url("packs.json.sig"), 4096), StandardCharsets.US_ASCII);
        catalog = signedCatalog(list, sig, WebSet.KEY);
    }

    /** Downloads, checks and unpacks a pack, replacing the installed one. Returns what to tell the person. */
    static String install(Context c, String id) { return install(c, id, null); }

    /**
     * Downloads, checks and unpacks a pack. Says how it went; with a Progress,
     * each step goes there too, ending with "ready" or "fail" (Phex 2026-12-14:
     * packs come down with the update bubble and its scan).
     */
    static String install(Context c, String id, Progress progress) {
        if (!validId(id)) return "No such pack";
        if (!busy.isEmpty()) return "A pack is on its way already";
        busy = id;
        String title = id;
        Progress tell = (json) -> { if (progress != null) try { progress.step(json); } catch (RuntimeException e) { android.util.Log.w(TAG, "progress", e); } };
        try {
            tell.step(step("check", id, title, -1, null));
            String why = null;
            look();
            JSONObject p = null;
            for (int i = 0; i < catalog.length(); i++) if (id.equals(catalog.getJSONObject(i).optString("id"))) p = catalog.getJSONObject(i);
            if (p == null) why = "That pack is not offered any more";
            else {
                title = p.optString("title", id);
                if (!fits(p)) why = "That pack needs a newer Pointella: update it first";
            }
            if (why == null) why = put(c, id, p, title, tell);
            if (why == null) {
                tell.step(step("ready", id, title, 100, null));
                return title + " is ready";
            }
            tell.step(step("fail", id, title, -1, why));
            return why;
        } catch (Exception e) {
            android.util.Log.w(TAG, "install " + id, e);
            String why = "The pack was not installed: " + e.getMessage();
            tell.step(step("fail", id, title, -1, why));
            return why;
        } finally {
            busy = "";
        }
    }

    /** Download, check, unpack and swap in; null when it worked, else why not. */
    private static String put(Context c, String id, JSONObject p, String title, Progress tell) throws Exception {
        long size = p.optLong("size", -1);
        tell.step(step("download", id, title, percent(0, size), null));
        int[] told = { percent(0, size) };
        byte[] zip = download(url(p.getString("file")), MAX_ZIP, size, (done, total) -> {
            int pct = percent(done, total);
            if (pct != told[0]) { told[0] = pct; tell.step(step("download", id, title, pct, null)); }
        });
        if (size >= 0 && zip.length != size) return "The pack did not download whole, try again";
        tell.step(step("install", id, title, -1, null));
        String sha = sha256(zip);
        if (!sha.equals(p.getString("sha256"))) return "The pack failed its check and was not installed";
        File root = dir(c), tmp = new File(root, ".new-" + id), target = new File(root, id);
        deleteAll(tmp);
        unzip(zip, tmp);
        JSONObject meta = new JSONObject(read(new File(tmp, "pack.json")));
        if (!id.equals(meta.optString("id"))) { deleteAll(tmp); return "The pack is not what it says"; }
        write(new File(tmp, ".sha256"), sha);
        File old = new File(root, ".old-" + id);
        deleteAll(old);
        if (target.exists() && !target.renameTo(old)) { deleteAll(tmp); return "The old pack could not be replaced"; }
        if (!tmp.renameTo(target)) { old.renameTo(target); deleteAll(tmp); return "The pack could not be put in place"; }
        deleteAll(old);
        return null;
    }

    interface Bytes { void got(long done, long total); }

    /** Deletes an installed pack. */
    static String remove(Context c, String id) {
        if (!validId(id)) return "No such pack";
        File d = new File(dir(c), id);
        if (!d.exists()) return "That pack is not installed";
        String title = id;
        try { title = new JSONObject(read(new File(d, "pack.json"))).optString("title", id); } catch (IOException | JSONException e) { /* the id then */ }
        deleteAll(d);
        return d.exists() ? "The pack could not be removed" : title + " is removed";
    }

    /** Unpacks a zip into a new folder; refuses entries that would leave it, and too many files. */
    static void unzip(byte[] zip, File into) throws IOException {
        if (!into.mkdirs() && !into.isDirectory()) throw new IOException("no folder for the pack");
        String base = into.getCanonicalPath() + File.separator;
        long files = 0, total = 0;
        try (ZipInputStream in = new ZipInputStream(new java.io.ByteArrayInputStream(zip))) {
            for (ZipEntry e; (e = in.getNextEntry()) != null; ) {
                String name = safeEntry(e.getName());
                if (name == null) throw new IOException("the pack holds a file outside its folder: " + e.getName());
                File f = new File(into, name);
                if (!f.getCanonicalPath().startsWith(base)) throw new IOException("the pack holds a file outside its folder");
                if (e.isDirectory() || name.endsWith("/")) { f.mkdirs(); continue; }
                if (++files > MAX_FILES) throw new IOException("the pack has too many files");
                File parent = f.getParentFile();
                if (parent != null) parent.mkdirs();
                try (OutputStream out = new FileOutputStream(f)) {
                    byte[] buf = new byte[16384];
                    for (int n; (n = in.read(buf)) > 0; ) {
                        total += n;
                        if (total > MAX_ZIP * 2) throw new IOException("the pack is too big unpacked");
                        out.write(buf, 0, n);
                    }
                }
            }
        }
    }

    static void deleteAll(File f) {
        if (f == null || !f.exists()) return;
        File[] kids = f.listFiles();
        if (kids != null) for (File k : kids) deleteAll(k);
        f.delete();
    }

    private static byte[] download(String address, long max) throws IOException { return download(address, max, -1, null); }

    private static byte[] download(String address, long max, long expected, Bytes bytes) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(address).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(30000);
        c.setInstanceFollowRedirects(true);
        c.setRequestProperty("User-Agent", "Pointella-packs");
        try {
            if (c.getResponseCode() / 100 != 2) throw new IOException("HTTP " + c.getResponseCode());
            try (InputStream in = c.getInputStream()) {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buf = new byte[65536];
                for (int n; (n = in.read(buf)) > 0; ) {
                    out.write(buf, 0, n);
                    if (out.size() > max) throw new IOException("too big");
                    if (bytes != null) bytes.got(out.size(), expected > 0 ? expected : c.getContentLengthLong());
                }
                return out.toByteArray();
            }
        } finally {
            c.disconnect();
        }
    }

    static String read(File f) throws IOException {
        try (InputStream in = new FileInputStream(f)) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
            return out.toString(StandardCharsets.UTF_8.name());
        }
    }

    private static void write(File f, String text) throws IOException {
        try (OutputStream out = new FileOutputStream(f)) { out.write(text.getBytes(StandardCharsets.UTF_8)); }
    }
}
