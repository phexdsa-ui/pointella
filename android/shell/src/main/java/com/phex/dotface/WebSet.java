package com.phex.dotface;

import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.View;
import android.webkit.WebView;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.MessageDigest;
import java.security.PublicKey;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.zip.GZIPInputStream;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * An app's pages and scripts as one set (docs/resources.md, "Pages and
 * scripts"): an update that changed nothing in the Android part downloads a
 * set of one or two megabytes in place of an APK, with no install.
 *
 * The three rules it is built on (Phex: "good. follow up plan"):
 *   all or nothing   a set is unpacked beside the one in use, every file's
 *                    hash checked, and only a whole one is switched to, for
 *                    all pages at once. A path the set does not name is not
 *                    there, so old and new never mix.
 *   a way back       the APK keeps its own pages. A set whose page does not
 *                    say it started (window.__started) is dropped, and the
 *                    app is back on its own pages.
 *   signed           the set's list carries a signature checked with KEY,
 *                    before anything in it is read.
 *
 * WebAssets.open asks active() for every file. An APK without web-list.json
 * (the dice apps) has no sets.
 */
final class WebSet {
    private static final String TAG = "PointellaWebSet";
    static final String INFO = "web/web-list.json";
    /** The public half of the workflow's WEB_SIGN_KEY (android/tools/sign-sets.mjs). */
    static final String KEY = "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE+bVm8a4eeXTcmQIYMDUOZ+Mkgnhc6uMOo4lARgvmaqQppGhrwxhcv8hT4av9PraEkPGr3M6ciZX9s+x5RpIPrQ==";
    static final int MAX_TRIES = 3;
    static final long MAX_LIST = 4 << 20, MAX_BUNDLE = 32 << 20, START_MS = 40_000, LOOK_MS = 1_000;

    static final class Item {
        final String sha;
        final long size;
        final boolean stay;
        Item(String sha, long size, boolean stay) { this.sha = sha; this.size = size; this.stay = stay; }
    }

    /** A set's list. */
    static final class Set {
        final String app, nativeId, bundleSha;
        final long build, bundleSize;
        final Map<String, Item> files = new LinkedHashMap<>();
        File dir; // where it is unpacked, once it is

        Set(String json) throws JSONException {
            JSONObject o = new JSONObject(json);
            if (o.getInt("v") != 1) throw new JSONException("a list of another kind");
            app = o.getString("app");
            build = o.getLong("build");
            nativeId = o.getString("native");
            bundleSha = o.getJSONObject("bundle").getString("sha");
            bundleSize = o.getJSONObject("bundle").getLong("size");
            JSONArray all = o.getJSONArray("files");
            for (int i = 0; i < all.length(); i++) {
                JSONObject f = all.getJSONObject(i);
                String path = Packs.safeEntry(f.getString("path"));
                if (path == null || path.endsWith("/") || f.getLong("size") < 0) throw new JSONException("a file outside the set");
                files.put(path, new Item(f.getString("sha"), f.getLong("size"), f.optBoolean("stay")));
            }
        }

        /** The set's entry of an assets path (web/...), or null. */
        Item find(String assetPath) { return assetPath.startsWith("web/") ? files.get(assetPath.substring(4)) : null; }

        File file(String assetPath) { return new File(dir, assetPath.substring(4)); }
    }

    private WebSet() { }

    // ---------- plain logic (WebSetTest) ----------

    static PublicKey key(String base64) throws GeneralSecurityException {
        return KeyFactory.getInstance("EC").generatePublic(new X509EncodedKeySpec(Base64.getDecoder().decode(base64)));
    }

    /** Is this list signed with the key's other half? */
    static boolean signed(byte[] list, String sig, PublicKey key) {
        try {
            Signature s = Signature.getInstance("SHA256withECDSA");
            s.initVerify(key);
            s.update(list);
            return s.verify(Base64.getDecoder().decode(sig.trim()));
        } catch (GeneralSecurityException | IllegalArgumentException e) {
            return false;
        }
    }

    /** Why a set is not for this app, or null when it fits. info: the APK's web-list.json. */
    static String why(Set s, JSONObject info, long have) {
        if (!s.app.equals(info.optString("app"))) return "for another app";
        if (s.build <= have) return "not newer";
        if (!s.nativeId.equals(info.optString("native"))) return "needs the new app";
        JSONObject stay = info.optJSONObject("stay");
        for (Map.Entry<String, Item> f : s.files.entrySet()) {
            if (f.getValue().stay && (stay == null || !f.getValue().sha.equals(stay.optString(f.getKey())))) return "needs the new app's " + f.getKey();
        }
        return null;
    }

    /** Unpacks a set's bundle into a new folder; every file must be whole and match its hash. */
    static void unpack(InputStream gz, Set s, File into) throws IOException {
        Packs.deleteAll(into);
        if (!into.mkdirs()) throw new IOException("no folder for the set");
        try (InputStream in = new GZIPInputStream(gz)) {
            byte[] buf = new byte[65536];
            for (Map.Entry<String, Item> f : s.files.entrySet()) {
                Item it = f.getValue();
                if (it.stay) continue;
                File to = new File(into, f.getKey()), parent = to.getParentFile();
                if (parent != null) parent.mkdirs();
                MessageDigest d = digest();
                try (OutputStream out = new FileOutputStream(to)) {
                    for (long left = it.size; left > 0; ) {
                        int n = in.read(buf, 0, (int) Math.min(buf.length, left));
                        if (n < 0) throw new IOException("the set ends early");
                        d.update(buf, 0, n);
                        out.write(buf, 0, n);
                        left -= n;
                    }
                }
                if (!hex(d).equals(it.sha)) throw new IOException(f.getKey() + " failed its check");
            }
            if (in.read() >= 0) throw new IOException("the set holds more than its list says");
        }
    }

    private static MessageDigest digest() {
        try { return MessageDigest.getInstance("SHA-256"); } catch (GeneralSecurityException e) { throw new IllegalStateException(e); }
    }

    private static String hex(MessageDigest d) {
        StringBuilder b = new StringBuilder();
        for (byte x : d.digest()) b.append(String.format(Locale.ROOT, "%02x", x));
        return b.toString();
    }

    /**
     * The sets on the phone: root/<build>/ with its files and its list
     * (.list), and root/state.json: { build: the one in use (0 = the APK's own
     * pages), ok: its page started once, tries: page loads without that,
     * bad: the last one that was dropped, from: the branch's preview release
     * it was tried from, empty for a regular one }.
     */
    static final class Store {
        private final File root;
        long build, bad;
        boolean ok;
        int tries;
        String from = "";

        Store(File root) {
            this.root = root;
            try {
                JSONObject o = new JSONObject(Packs.read(new File(root, "state.json")));
                build = o.optLong("build"); ok = o.optBoolean("ok"); tries = o.optInt("tries"); bad = o.optLong("bad"); from = o.optString("from");
            } catch (IOException | JSONException e) { /* none yet */ }
        }

        private void save() throws IOException {
            root.mkdirs();
            File to = new File(root, "state.json"), tmp = new File(root, "state.new");
            try (OutputStream out = new FileOutputStream(tmp)) {
                out.write(new JSONObject().put("build", build).put("ok", ok).put("tries", tries).put("bad", bad).put("from", from).toString().getBytes(StandardCharsets.UTF_8));
            } catch (JSONException e) { throw new IOException(e); }
            if (!tmp.renameTo(to)) throw new IOException("the state could not be kept");
        }

        private void trySave() { try { save(); } catch (IOException e) { /* asked again at the next start */ } }

        /** Has it a set that has not shown yet that it starts? */
        synchronized boolean trying() { return build > 0 && !ok; }

        /** The set in use, or null for the APK's own pages. An APK as new, or with another Android part, wins. */
        synchronized Set open(long apk, JSONObject info) {
            if (build <= 0) return null;
            File dir = new File(root, String.valueOf(build));
            try {
                Set s = new Set(Packs.read(new File(dir, ".list")));
                s.dir = dir;
                if (why(s, info, apk) == null) return s;
            } catch (IOException | JSONException e) { /* half gone: not used */ }
            build = 0; ok = false; tries = 0; from = "";
            trySave();
            return null;
        }

        /** Unpacks a set beside the one in use and makes it the one in use from the next open() on. */
        void put(Set s, String list, InputStream bundle) throws IOException { put(s, list, bundle, ""); }

        /** The same for a set of a branch (tag: its preview release). */
        void put(Set s, String list, InputStream bundle, String tag) throws IOException {
            File tmp = new File(root, ".new"), dir = new File(root, String.valueOf(s.build));
            try {
                unpack(bundle, s, tmp);
                try (OutputStream out = new FileOutputStream(new File(tmp, ".list"))) { out.write(list.getBytes(StandardCharsets.UTF_8)); }
                Packs.deleteAll(dir);
                if (!tmp.renameTo(dir)) throw new IOException("the set could not be put in place");
            } finally {
                Packs.deleteAll(tmp);
            }
            synchronized (this) {
                long was = build; boolean wasOk = ok; int wasTries = tries; String wasFrom = from;
                build = s.build; ok = false; tries = 0; from = tag;
                try { save(); } catch (IOException e) { build = was; ok = wasOk; tries = wasTries; from = wasFrom; throw e; }
            }
        }

        // Below, which = the build the page loaded from: a newer set may have come in since, and is not meant.

        /** Its page loads: false when it failed to start too often before, then it is dropped. */
        synchronized boolean loading(long which) {
            if (build != which || ok) return true;
            if (tries >= MAX_TRIES) { back(which); return false; }
            tries++;
            trySave();
            return true;
        }

        synchronized void started(long which) { if (build == which && !ok) { ok = true; tries = 0; trySave(); } }

        /** Closed before it could say so: that is no failed start. */
        synchronized void closed(long which) { if (build == which && !ok && tries > 0) { tries--; trySave(); } }

        /** Drops the set in use: the APK's own pages from the next open() on. */
        synchronized void back(long which) {
            if (build != which) return;
            bad = build; build = 0; ok = false; tries = 0; from = "";
            trySave();
        }

        /** Enough of a branch: the APK's own pages. Nothing is held against that build, so main's own comes next though it may be older. */
        synchronized boolean leave() {
            if (build <= 0 || from.isEmpty()) return false;
            build = 0; ok = false; tries = 0; from = "";
            trySave();
            return true;
        }

        /** Sets no longer in use go. */
        synchronized void clean() {
            File[] all = root.listFiles();
            if (all != null) for (File f : all) if (f.isDirectory() && !f.getName().equals(String.valueOf(build))) Packs.deleteAll(f);
        }
    }

    // ---------- in the app ----------

    private static boolean looked;
    private static Set used;
    private static Store store;
    private static JSONObject info;

    /** Every open page of the app adds how it loads again here (main thread), for when a set came or went. */
    static final CopyOnWriteArrayList<Runnable> pages = new CopyOnWriteArrayList<>();

    /** The set this app runs on, or null for the APK's own pages. Stays the same until switchNow. */
    static synchronized Set active(Context c) {
        if (looked) return used;
        looked = true;
        used = null;
        try (InputStream in = c.getAssets().open(INFO)) {
            info = new JSONObject(new String(all(in, MAX_LIST, null), StandardCharsets.UTF_8));
            store = new Store(new File(c.getFilesDir(), "web"));
            used = store.open(ReleaseCheck.versionCode(c), info);
        } catch (Exception e) {
            info = null; // an APK without sets
        }
        return used;
    }

    /** The build whose pages show: the set's, else the APK's. */
    static long build(Context c, long apk) { Set s = active(c); return s != null ? s.build : apk; }

    /** The newest build this phone has had: a set that was dropped is not offered again. */
    static synchronized long known(Context c, long apk) { long b = build(c, apk); return store != null ? Math.max(b, store.bad) : b; }

    /** The build that did not start and was dropped, or 0. */
    private static synchronized long dropped() { return store != null ? store.bad : 0; }

    /** The newest build there is, and the release that has it. */
    static final class Newest {
        final String tag;
        final long version;
        Newest(String tag, long version) { this.tag = tag; this.version = version; }
    }

    /**
     * The release to update from: the app's usual one. A preview APK takes its
     * own branch's preview first while that has something newer than the phone,
     * also when main's is newer still: main's whole app once replaced a preview
     * on Phex's phone before it was tried.
     */
    static Newest pick(String usual, long usualHas, String own, long ownHas, long have) {
        return own != null && ownHas > have ? new Newest(own, ownHas) : new Newest(usual, usualHas);
    }

    /** Looks for the newest build (see pick). Off the main thread. */
    static Newest newest(Context c, String usual) throws IOException {
        active(c);
        String own = !trial(c).isEmpty() ? trial(c) : info == null ? "" : info.optString("tag");
        if (own.startsWith("preview-")) {
            try {
                Newest n = pick(usual, -1, own, ReleaseCheck.latest(own), known(c, ReleaseCheck.versionCode(c)));
                if (n.tag.equals(own)) return n;
            } catch (IOException | android.content.pm.PackageManager.NameNotFoundException e) { /* the preview is gone: its branch is merged */ }
        }
        return new Newest(usual, ReleaseCheck.latest(usual));
    }

    /**
     * Gets the release's set when it fits this APK, and switches to it. False:
     * no set, or one that needs the new Android part, or it did not arrive
     * whole; the caller then takes the APK. Off the main thread.
     */
    static boolean update(Context c, String tag, SelfUpdate.Progress p) {
        active(c);
        if (info == null) return false;
        String file = "web-" + info.optString("app");
        try {
            String json = list(tag, file);
            Set s = new Set(json);
            // a branch is tried because somebody asked for it: it may be older than main's set here, not than the APK
            String why = why(s, info, isPreview(tag) && s.build != dropped() ? ReleaseCheck.versionCode(c) : known(c, ReleaseCheck.versionCode(c)));
            if (why != null) { Log.i(TAG, "set " + s.build + ": " + why); return false; }
            if (s.bundleSize > MAX_BUNDLE) throw new IOException("the set is too big");
            long shown = ReleaseCheck.build(s.build);
            int[] told = { -1 };
            p.step(SelfUpdate.step("download", shown, 0, null));
            byte[] bundle = get(tag, file + ".bin", s.bundleSize, (done, total) -> {
                int pct = SelfUpdate.percent(done, s.bundleSize);
                if (pct != told[0]) { told[0] = pct; p.step(SelfUpdate.step("download", shown, pct, null)); }
            });
            if (!Packs.sha256(bundle).equals(s.bundleSha)) throw new IOException("the set did not arrive whole");
            p.step(SelfUpdate.step("install", shown, -1, null));
            store.put(s, json, new java.io.ByteArrayInputStream(bundle), isPreview(tag) ? tag : "");
            p.step(SelfUpdate.step("uptodate", shown, -1, null));
            switchNow(c);
            return true;
        } catch (Exception e) {
            Log.w(TAG, "no set, the APK then", e);
            return false;
        }
    }

    /** A release's list, its signature checked. */
    private static String list(String tag, String file) throws IOException, GeneralSecurityException {
        byte[] list = get(tag, file + ".json", MAX_LIST, null);
        String sig = new String(get(tag, file + ".json.sig", 4096, null), StandardCharsets.US_ASCII);
        if (!signed(list, sig, key(KEY))) throw new IOException("the set's list is not signed by us");
        return new String(list, StandardCharsets.UTF_8);
    }

    /** Would update() do with the release's pages, or does it take the new APK? Off the main thread. */
    static boolean fits(Context c, String tag) {
        active(c);
        if (info == null) return false;
        try {
            return why(new Set(list(tag, "web-" + info.optString("app"))), info, known(c, ReleaseCheck.versionCode(c))) == null;
        } catch (Exception e) {
            return false;
        }
    }

    /** A branch's preview release, as the workflow names it. */
    static boolean isPreview(String tag) { return tag != null && tag.matches("preview-[A-Za-z0-9._-]{1,100}"); }

    /** The branch's preview release whose pages show (SelfUpdate.runBranch), or empty. */
    static synchronized String trial(Context c) { return active(c) != null && store != null ? store.from : ""; }

    /** Back from a branch to the app's own pages; main's newest is then an update like any other. */
    static void leave(Context c) {
        active(c);
        if (store != null && store.leave()) switchNow(c);
    }

    /** From now on every file comes from what the store says; the pages load again. */
    private static void switchNow(Context c) {
        new Handler(Looper.getMainLooper()).post(() -> {
            synchronized (WebSet.class) { looked = false; }
            ResFiles.again();
            active(c);
            for (Runnable r : pages) r.run();
            if (store != null) store.clean();
            ResFiles.tidy(c);
        });
    }

    /**
     * Watches a page that has just started to load from a set: it says
     * window.__started when its scripts ran to the end. If it never does, or
     * failed so before, the app goes back to its own pages. Main thread.
     */
    static void watch(Context c, WebView web) {
        Set s = active(c);
        watching = null;
        if (s == null || !trying(c)) return;
        if (!store.loading(s.build)) { Toasts.show(c, BACK); switchNow(c); return; }
        Handler h = new Handler(Looper.getMainLooper());
        watching = web;
        watched = s.build;
        long[] seen = { 0 };
        h.postDelayed(new Runnable() {
            @Override public void run() {
                if (watching != web) return;
                web.evaluateJavascript("!!window.__started", (v) -> {
                    if (watching != web) return;
                    if ("true".equals(v)) { watching = null; store.started(s.build); return; }
                    if (web.isShown() && web.getWindowVisibility() == View.VISIBLE) seen[0] += LOOK_MS; // a hidden page may stand still
                    if (seen[0] < START_MS) { h.postDelayed(this, LOOK_MS); return; }
                    watching = null;
                    store.back(s.build);
                    Toasts.show(c, BACK);
                    switchNow(c);
                });
            }
        }, LOOK_MS);
    }

    private static final String BACK = "The new pages did not start. The app is back on its own ones";
    private static WebView watching;
    private static long watched;

    /** Is the set in use still to show that it starts? Until then nothing of the APK's own pages is cleaned away. */
    static boolean trying(Context c) { return active(c) != null && store.trying(); }

    /** The person closed the page before it could say it started. Main thread. */
    static void unwatch(WebView web) {
        if (web == null || watching != web) return;
        watching = null;
        store.closed(watched);
    }

    private static byte[] get(String tag, String file, long max, Packs.Bytes bytes) throws IOException {
        HttpURLConnection c = SelfUpdate.open(ReleaseCheck.downloadUrl(tag, file), null);
        try (InputStream in = c.getInputStream()) { return all(in, max, bytes); } finally { c.disconnect(); }
    }

    private static byte[] all(InputStream in, long max, Packs.Bytes bytes) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buf = new byte[65536];
        for (int n; (n = in.read(buf)) > 0; ) {
            out.write(buf, 0, n);
            if (out.size() > max) throw new IOException("too big");
            if (bytes != null) bytes.got(out.size(), max);
        }
        return out.toByteArray();
    }
}
